// Obchodní cesty na mapě: tečkovaná trasa od města k městu a krosnář, který po ní chodí tam a zpět.
// Je to jen výjev – jednotka to není, nedá se vybrat ani napadnout (přepadá se sama trasa).
import Phaser from 'phaser'
import type { MapScene } from './MapScene.ts'
import { hexCenter } from '../game/hex.ts'
import { cityById } from '../game/rules.ts'
import { routeYield } from '../game/trade.ts'
import { A } from './mapData.ts'
import { unitBase } from './nationArt.ts'

interface Walker { spr: Phaser.GameObjects.Image; pts: [number, number][]; tiles: number[]; off: number; frame: string }
interface View { sig: string; objs: Phaser.GameObjects.Image[]; walkers: Walker[]; t: number }
const views = new WeakMap<MapScene, View>()

/** Rychlost kupce v bodech obrazu za sekundu a délka jednoho kroku animace v ms. */
const SPEED = 9, STEP_MS = 190

/** Překreslí trasy, když se cesty, jejich stav nebo prozkoumaná mapa změní. */
export function syncRoutes(sc: MapScene): void {
  const s = sc.host.state, me = s.players[sc.host.me]
  const shown = (s.routes ?? []).map(r => ({ r, idle: !!routeYield(s, r).idle, seen: r.path.filter(i => me.explored[i]).length }))
  const sig = shown.map(x => `${x.r.owner}:${x.r.from}:${x.r.to}:${x.idle ? 1 : 0}:${x.seen}`).join('|') + `#${sc.host.me}`
  let v = views.get(sc)
  if (v && v.sig === sig) return
  if (v) { for (const o of v.objs) o.destroy(); for (const w of v.walkers) w.spr.destroy() }
  v = { sig, objs: [], walkers: [], t: v?.t ?? 0 }
  views.set(sc, v)
  for (const { r, idle } of shown) {
    const mine = r.owner === sc.host.me
    const pts = r.path.map(i => hexCenter(i % s.W, (i / s.W) | 0) as [number, number])
    for (let k = 0; k < r.path.length; k++) {
      const i = r.path[k], y = (i / s.W) | 0
      if (!me.explored[i] || k === 0 || k === r.path.length - 1) continue
      // Tečka na poli a jedna mezi poli, ať je trasa souvislá.
      const dots: [number, number][] = [pts[k]]
      if (k + 1 < pts.length - 1) dots.push([(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2])
      for (const [px, py] of dots) {
        const dot = sc.pic(Math.round(px), Math.round(py + 5), A, 'path_dot')
        v.objs.push(dot.setScale(dot.scale * 0.6).setDepth(y * 10 + 4.5).setTint(idle ? 0x9aa0b0 : mine ? 0xffd23a : 0xf7f5ee).setAlpha(idle ? 0.5 : mine ? 0.85 : 0.6))
      }
    }
    if (idle || pts.length < 3) continue
    const nation = s.players[r.owner].nation
    const frame = `${unitBase('trader', nation)}_${nation}`
    if (!sc.textures.get(A).has(frame)) continue
    const spr = sc.add.image(pts[0][0], pts[0][1], A, frame).setOrigin(0.5, 0.8).setVisible(false)
    // Každá cesta má kupce jinde, ať nechodí všichni v zákrytu.
    v.walkers.push({ spr, pts, tiles: r.path, off: ((cityById(s, r.from)?.id ?? 0) * 37 + r.to * 11) % 97, frame })
  }
}

/** Posune kupce po trasách; vidět jsou jen na polích, která hráč právě vidí. */
export function moveWalkers(sc: MapScene, dt: number): void {
  const v = views.get(sc)
  if (!v || !v.walkers.length) return
  if (!sc.calm) v.t += dt
  const s = sc.host.state, me = s.players[sc.host.me]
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
    w.spr.setPosition(Math.round(x), Math.round(y + 4 - (step % 2 && !tex.has(walk) ? 1 : 0)))
      .setFrame(tex.has(walk) ? walk : w.frame).setFlipX(dir < 0).setDepth(((tile / s.W) | 0) * 10 + 5.5)
      .setVisible(!!me.visible[tile] && !inCity)
  }
}
