// Obchodní cesty na mapě: čára od města k městu (jen v pohledu Obchodní stezky nebo při zakládání) a krosnář, který po ní chodí tam a zpět.
// Je to jen výjev – jednotka to není, nedá se vybrat ani napadnout (přepadá se sama trasa).
import Phaser from 'phaser'
import type { MapScene } from './MapScene.ts'
import { hexCenter } from '../game/hex.ts'
import { NATIONS } from '../game/data.ts'
import { cityById } from '../game/rules.ts'
import { routeYield } from '../game/trade.ts'
import { A } from './mapData.ts'
import { bonesOf, loopFrame, show } from './boneClips.ts'
import { unitBase } from './nationArt.ts'

interface Walker { spr: Phaser.GameObjects.Image; pts: [number, number][]; tiles: number[]; off: number; frame: string }
/** Zboží tekoucí po trase: světlé body, které jdou od výchozího sídla k cílovému. */
interface Flow { sprs: Phaser.GameObjects.Image[]; pts: [number, number][]; tiles: number[]; seg: number[]; total: number }
interface View { /** Čáry a tekoucí body jsou vidět jen v pohledu Obchodní stezky. */ on: boolean; sig: string; objs: Phaser.GameObjects.GameObject[]; walkers: Walker[]; flows: Flow[]; t: number; /** Úseky každé trasy v pořadí od výchozího sídla (pro výjev založení). */ lines: Map<string, Phaser.GameObjects.Graphics[]> }
const views = new WeakMap<MapScene, View>()
const routeKey = (r: { owner: number; from: number; to: number }): string => `${r.owner}:${r.from}:${r.to}`

/** Rychlost kupce v bodech obrazu za sekundu a délka jednoho kroku animace v ms. */
const SPEED = 9, STEP_MS = 190
/** Tekoucí body: rozestup a rychlost v bodech obrazu. */
const FLOW_GAP = 40, FLOW_SPEED = 16
/** Trasa leží o kousek pod středem pole, ať nevede přes jednotky. */
const DY = 5

/** Figurky kupců na stezkách (leporelo je staví jako ostatní vystřihovánky). */
export function routeWalkers(sc: MapScene): Phaser.GameObjects.Image[] { return views.get(sc)?.walkers.map(w => w.spr) ?? [] }

/** Překreslí trasy, když se cesty, jejich stav nebo prozkoumaná mapa změní. */
export function syncRoutes(sc: MapScene): void {
  const s = sc.host.state, me = s.players[sc.host.me]
  const shown = (s.routes ?? []).map(r => ({ r, idle: !!routeYield(s, r).idle, seen: r.path.filter(i => me.explored[i]).length }))
  const sig = shown.map(x => `${x.r.owner}:${x.r.from}:${x.r.to}:${x.idle ? 1 : 0}:${x.seen}`).join('|') + `#${sc.host.me}#${sc.fine ? 1 : 0}#${sc.lens === 'trade' ? 1 : 0}`
  let v = views.get(sc)
  if (v && v.sig === sig) return
  if (v) { sc.tweens.killTweensOf(v.objs); for (const o of v.objs) o.destroy(); for (const w of v.walkers) w.spr.destroy() }
  v = { on: sc.lens === 'trade', sig, objs: [], walkers: [], flows: [], t: v?.t ?? 0, lines: new Map() }
  views.set(sc, v)
  for (const { r, idle } of shown) {
    const mine = r.owner === sc.host.me
    // Vlastní stezka je zlatá, cizí má barvu svého rodu, stojící je šedá.
    const tint = idle ? 0x9aa0b0 : mine ? 0xffd23a : NATIONS[s.players[r.owner].nation].color
    const pts = r.path.map(i => { const [x, y] = hexCenter(i % s.W, (i / s.W) | 0); return [x, y + DY] as [number, number] })
    const line: Phaser.GameObjects.Graphics[] = []
    v.lines.set(routeKey(r), line)
    for (let k = 0; k + 1 < r.path.length; k++) {
      if (!me.explored[r.path[k]] || !me.explored[r.path[k + 1]]) continue
      const [x1, y1] = pts[k], [x2, y2] = pts[k + 1]
      // Úsek patří do řady spodnějšího z obou polí, takže ho stromy a hory pod ním zakryjí a ty nad ním ne.
      const row = Math.max((r.path[k] / s.W) | 0, (r.path[k + 1] / s.W) | 0)
      const g = sc.add.graphics().setDepth(row * 10 + 1.6).setAlpha(idle ? 0.6 : 1).setVisible(v.on)
      // Tmavý okraj, barevný střed; kolečka na koncích spojí úseky v zatáčkách.
      g.lineStyle(3.4, 0x1a1208, 0.8).lineBetween(x1, y1, x2, y2)
      g.fillStyle(0x1a1208, 0.8).fillCircle(x1, y1, 1.7).fillCircle(x2, y2, 1.7)
      g.lineStyle(1.6, tint, 1).lineBetween(x1, y1, x2, y2)
      g.fillStyle(tint, 1).fillCircle(x1, y1, 0.8).fillCircle(x2, y2, 0.8)
      v.objs.push(g); line.push(g)
    }
    if (idle || pts.length < 3) continue
    // Zboží teče od výchozího sídla k cílovému: světlé body po celé trase.
    const seg: number[] = []
    let total = 0
    for (let k = 0; k + 1 < pts.length; k++) { const d = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); seg.push(d); total += d }
    const sprs: Phaser.GameObjects.Image[] = []
    for (let n = Math.max(1, Math.round(total / FLOW_GAP)); n > 0; n--) { const d = sc.pic(0, 0, A, 'path_dot'); sprs.push(d.setScale(d.scale * 0.55).setTint(0xfff6c8).setVisible(false)) }
    v.objs.push(...sprs)
    v.flows.push({ sprs, pts, tiles: r.path, seg, total })
    const nation = s.players[r.owner].nation
    // V jemné grafice chodí jemná podoba krosnáře (dvojnásobná, zmenšená na polovinu), stejně jako u jednotek.
    const base = unitBase('trader', nation), hd = `${base}h_${nation}`, fine = sc.fine && sc.textures.get(A).has(hd)
    const frame = fine ? hd : `${base}_${nation}`
    if (!sc.textures.get(A).has(frame)) continue
    const spr = sc.add.image(pts[0][0], pts[0][1], A, frame).setOrigin(0.5, 0.8).setScale(fine ? 0.5 : 1).setVisible(false)
    // Každá cesta má kupce jinde, ať nechodí všichni v zákrytu.
    v.walkers.push({ spr, pts: pts.map(([x, y]) => [x, y - DY] as [number, number]), tiles: r.path, off: ((cityById(s, r.from)?.id ?? 0) * 37 + r.to * 11) % 97, frame })
  }
}

/** Posune kupce po trasách; vidět jsou jen na polích, která hráč právě vidí. */
export function moveWalkers(sc: MapScene, dt: number): void {
  const v = views.get(sc)
  if (!v || (!v.walkers.length && !v.flows.length)) return
  if (!sc.calm) v.t += dt
  const s = sc.host.state, me = s.players[sc.host.me]
  for (const f of v.flows) {
    const gap = f.total / f.sprs.length
    f.sprs.forEach((d, n) => {
      let pos = ((v.t / 1000) * FLOW_SPEED + n * gap) % f.total, k = 0
      while (k < f.seg.length - 1 && pos > f.seg[k]) { pos -= f.seg[k]; k++ }
      const q = f.seg[k] ? pos / f.seg[k] : 0, tile = f.tiles[q < 0.5 ? k : k + 1]
      // U sídel bod zhasíná a rozsvěcí se, ať na konci trasy neskáče.
      const edge = Math.min(1, ((v.t / 1000) * FLOW_SPEED + n * gap) % f.total / 12, (f.total - ((v.t / 1000) * FLOW_SPEED + n * gap) % f.total) / 12)
      d.setPosition(f.pts[k][0] + (f.pts[k + 1][0] - f.pts[k][0]) * q, f.pts[k][1] + (f.pts[k + 1][1] - f.pts[k][1]) * q)
        .setDepth(((tile / s.W) | 0) * 10 + 1.7).setAlpha(edge).setVisible(v.on && !!me.explored[tile])
    })
  }
  const tex = sc.textures.get(A)
  for (const w of v.walkers) {
    // Délky úseků trasy; krosnář jde tam a zpět.
    let total = 0
    const seg: number[] = []
    for (let k = 0; k + 1 < w.pts.length; k++) { const d = Math.hypot(w.pts[k + 1][0] - w.pts[k][0], w.pts[k + 1][1] - w.pts[k][1]); seg.push(d); total += d }
    let pos = ((v.t / 1000) * SPEED + w.off * 13) % (total * 2)
    const back = pos > total
    if (back) pos = total * 2 - pos
    let k = 0
    while (k < seg.length - 1 && pos > seg[k]) { pos -= seg[k]; k++ }
    const f = seg[k] ? Math.min(1, pos / seg[k]) : 0
    const x = w.pts[k][0] + (w.pts[k + 1][0] - w.pts[k][0]) * f, y = w.pts[k][1] + (w.pts[k + 1][1] - w.pts[k][1]) * f
    const tile = w.tiles[f < 0.5 ? k : k + 1]
    // U města krosnář mizí v bráně.
    const inCity = (k === 0 && f < 0.5) || (k === seg.length - 1 && f >= 0.5)
    const dir = (w.pts[k + 1][0] - w.pts[k][0]) * (back ? -1 : 1)
    const step = Math.floor(v.t / STEP_MS) % 4
    const cut = w.frame.lastIndexOf('_')
    const walk = step % 2 ? `${w.frame.slice(0, cut)}_w${step === 1 ? 1 : 2}${w.frame.slice(cut)}` : w.frame
    // Krosnář s klipy z kostí jde kreslenou chůzí; starý snímek kroku by k němu neseděl kresbou ani výřezem.
    const bones = bonesOf(sc, { key: w.frame }), clip = bones?.set.clips.chuze
    if (bones && clip) { show({ spr: w.spr }, bones, clip.f[loopFrame(clip, v.t)]); w.spr.setPosition(Math.round(x), Math.round(y - 9)) }
    else w.spr.setPosition(Math.round(x), Math.round(y + 4 - (step % 2 && !tex.has(walk) ? 1 : 0))).setFrame(tex.has(walk) ? walk : w.frame)
    w.spr.setFlipX(dir < 0).setDepth(((tile / s.W) | 0) * 10 + 5.5).setVisible(!!me.visible[tile] && !inCity)
  }
}

/**
 * Výjev založení stezky: čára se natáhne úsek po úseku od výchozího sídla k cílovému, jako by ji krosnář vyšlapal.
 * Vrací, jak dlouho to potrvá (ms); 0, když trasu hráč nevidí.
 */
export function playRoute(sc: MapScene, r: { owner: number; from: number; to: number }): number {
  syncRoutes(sc)
  const v = views.get(sc), line = v?.lines.get(routeKey(r))
  if (!v || !line?.length) return 0
  const step = Math.min(70, 1300 / line.length), ms = line.length * step + 200
  line.forEach((g, k) => {
    const alpha = g.alpha
    g.setAlpha(0).setVisible(true)
    sc.tweens.add({ targets: g, alpha, delay: k * step, duration: 200 })
    // Mimo pohled Obchodní stezky čára po chvíli zase zmizí.
    if (!v.on) sc.tweens.add({ targets: g, alpha: 0, delay: ms + 1500, duration: 600, onComplete: () => g.setVisible(false).setAlpha(alpha) })
  })
  return ms
}
