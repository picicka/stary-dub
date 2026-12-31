// Vykreslení mapy v Phaseru: terén, města, jednotky, mlha války, zvýraznění a animace událostí.
import { marvelSites } from '../game/marvel.ts'
import Phaser from 'phaser'
import { ART, GEMINI } from './artMode.ts'
import { NATIONS, TERRAIN, UNITS, type UnitId } from '../game/data.ts'

import { ROW_H, TILE_W, hexCenter, hexDist, neighborXY, pixelToHex } from '../game/hex.ts'

import { tileYield, iceBound, atWar, engineCovered, slotOf, hasRoad, bridged, idx, inMap, isCivilian, isNaval, resourceVisible, isEmbarked, pendingPromos, upgradeBlock, upgradeTarget, kin, unitAsleep, seasonOf, isWinter, isIce, isOpenWater, recommendJob, pathMap, maxMoves, neighbors } from '../game/rules.ts'

import { barbId, type GameEvent, type GameState, type Unit } from '../game/types.ts'

import { elegy, sfx } from '../audio.ts'

import { addNationFrames, cityBase, unitBase } from './nationArt.ts'
import { moveWalkers, playRoute, routeWalkers, syncRoutes } from './routeArt.ts'
import { siteScore } from '../game/ai.ts'
import { routeYield, yieldText } from '../game/trade.ts'
import { kinUnitName } from '../game/world.ts'
import { roleOf } from '../game/roles.ts'
import { shotFor } from './shots.ts'

/** Druhy s drobnými výjevy a šance na výjev za jeden takt nečinné jednotky. */
const KIN_GAGS = ['aur', 'khar', 'thal', 'sylv', 'tark', 'zahi', 'morv', 'lume', 'barb', 'free']
/** Šance na výjev v jednom kroku oživení (170 ms): jedna jednotka ho předvede zhruba jednou za půl minuty. */
const GAG_CHANCE = 0.005
/** Šance na mrknutí v jednom kroku oživení: zhruba jednou za pět sekund. */
const BLINK_CHANCE = 0.035

import { cursorCss, type CursorKind } from './cursor.ts'

import * as ambient from './ambient.ts'
import { paintGrid, paintGround } from './ground.ts'
import { seasonFlush, seasonKey, type SeasonId } from './seasonArt.ts'

import * as textures from './textures.ts'
import * as unitAnim from './unitAnim.ts'
import * as boneClips from './boneClips.ts'
import { addTilt, type TiltFx } from './tilt.ts'
import { pad, rowMag, standScale, toScreen, toSource } from './tiltMath.ts'
import { A, D_FOG, seaBorder, hash01, WATER_RANK, DECALS, EDGE_ENDS } from './mapData.ts'


/** Pohled na mapu: práce pro hrabáče, pole ohrožená příští tah, území rodů. */
export type Lens = '' | 'work' | 'danger' | 'owner' | 'trade' | 'settle'

export interface MapHost {
  state: GameState
  /** Hráč, z jehož pohledu se mapa kreslí. */
  me: number
  onTileClick(x: number, y: number, right: boolean, shift: boolean): void
  onHover(x: number, y: number): void
  onCameraMove(): void
  /** Sídlo dostalo ránu: štítek ukáže, kolik životů a palisád zbylo, už během animace. */
  onCityHit?(x: number, y: number, hp: number, walls: number): void
  /** Jednotka dostala ránu: panel vybrané jednotky ukáže nové životy hned. */
  onUnitHit?(id: number, hp: number): void
}

export interface UnitView { /** Vločka u plavidla zamrzlého v ledu. */ ice?: Phaser.GameObjects.Image; /** Zimní spánek medvědů: tři stoupající „z“ a pomalý dech ležící jednotky. */ zzz?: Phaser.GameObjects.Image[]; nap?: Phaser.Time.TimerEvent; /** Odznak role a pod ním dostřel nebo rychlost. */ role?: Phaser.GameObjects.Image; pips?: Phaser.GameObjects.Image; /** O kolik je postava zvednutá nad zem (sova nad vodou). */ lift?: number; /** Zvířecí druh jednotky, která umí drobné výjevy (jen ve zvířecím světě). */ kin?: string; /** Právě běží drobný výjev. */ gagging?: boolean; /** Má na jeden krok zavřené oči (mrknutí). */ blink?: boolean; foe?: Phaser.GameObjects.Ellipse; fort?: Phaser.GameObjects.Image; rank?: Phaser.GameObjects.Image; promo?: Phaser.GameObjects.Image; up?: Phaser.GameObjects.Image; extra?: Phaser.GameObjects.Image[]; c: Phaser.GameObjects.Container; spr: Phaser.GameObjects.Image; /** Špejle pod figurkou, vidět jen v leporelu. */ stick: Phaser.GameObjects.Rectangle; bar: Phaser.GameObjects.Rectangle; barBg: Phaser.GameObjects.Rectangle; key: string; /** Pořadí klipu z kostí (nový klip starý přeruší) a čas chůze přenášený mezi poli. */ clip?: number; walkT?: number; /** Pluje (loď nebo naloděná jednotka): houpe se na vlnách. */ afloat?: boolean; work?: Phaser.Tweens.Tween; tool?: Phaser.GameObjects.Image; job?: string }

/** Kde má figurka nohy (a stín) pod středem pole. */
const FEET = 9
/** Posuny čtyř siluet bílého okraje. */
const EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1]]
/** Lampa nad stolem: kde v obrazu kamery stojí její pata (0–1, mimo rozsah = za okrajem obrazovky) a jak vysoko visí (ve výškách obrazovky). */
const LAMP = [0.36, -0.3, 0.5]
/** Nejdelší stín v násobcích výšky věci. */
const SHADOW_MAX = 1.25
const SHADOW_PX = 13
/** Tloušťka jedné vrstvy lepenky (země nad vodou, kopec nad zemí) v bodech světa. */
const LAYER = 3.5

export class MapScene extends Phaser.Scene {
  host!: MapHost
  private tileStatic: (Phaser.GameObjects.GameObject[] | null)[] = []
  private tileDyn: Phaser.GameObjects.GameObject[][] = []
  private tileSig: string[] = []
  private fog: (Phaser.GameObjects.Image | null)[] = []
  private dim: (Phaser.GameObjects.Image | null)[] = []
  private borders: Phaser.GameObjects.Image[] = []
  private borderSig = ''
  private units = new Map<number, UnitView>()
  /** Kdo naposled zasáhl kterou jednotku (druh útočníka): podle něj se vybírá drsná smrt. */
  private killers = new Map<number, UnitId>()
  /** Ostatky padlých: leží na poli pár tahů a blednou. Jen pohled, neukládají se. */
  private corpses: { im: Phaser.GameObjects.Image; turn: number }[] = []
  /** Snímky drsné smrti jednotky (okamžik a ostatky), nebo null: chybí kresba, nebo je v Nastavení vypnutá. */
  private gore(v: UnitView, id: number, x: number, y: number): { key: string; m: string; o: string } | null {
    const k = boneClips.bonesOf(this, v), key = k ? `smrt_${k.nation}` : ''
    if (!k || !this.textures.exists(key)) return null
    const s = this.host.state, tex = this.textures.get(key), by = this.killers.get(id), d = by ? UNITS[by] : undefined
    const mix = (a: string) => [...a].sort(() => Math.random() - 0.5).join('')
    // Druhy: A rozpůlen, B sťat, C nabodnut, D šípy, E balvan, F díra od kůlu, G ušlapán, H ohlodán; na vodě I utopen, J štika, K rozpůlen, L šípy.
    const first = isOpenWater(s, s.tiles[idx(s, x, y)]) ? (!d ? 'IJ' : d.ranged ? 'LI' : 'KJ')
      : !d || !by ? 'H' : d.ranged ? (d.siege ? (by === 'ballista' ? 'F' : 'E') : 'D') : d.mounted || by === 'ram' ? 'G' : /spear|hoplite|pike/.test(by) ? 'C' : /sword|axe|warrior|manatarms|templar/.test(by) ? 'AB' : 'H'
    const rest = isOpenWater(s, s.tiles[idx(s, x, y)]) ? 'IJKL' : 'ABCDEFGH'
    for (const c of mix(first) + mix(rest)) { const m = `${k.set.src}_${c}_m`, o = `${k.set.src}_${c}_o`; if (tex.has(m) && tex.has(o)) return { key, m, o } }
    return null
  }
  private portraits = new Map<string, { url: string; w: number; h: number }>()
  /** Velká podobizna jednotky pro panel: první snímek klidu z jemné kresby na mapě (data URL), nebo '' když ji jednotka nemá. */
  portrait(id: number): string { const v = this.units.get(id); return (v && this.body(v)?.url) || '' }
  /** Kresba jednotky v klidu oříznutá na figurku: obrázek a její rozměry na mapě (podle nich se měří i ostatky). */
  private body(v: UnitView): { url: string; w: number; h: number } | null {
    const k = boneClips.bonesOf(this, v), c = k && k.set.clips.klid
    if (!k || !c) return null
    const key = v.spr.texture.key, frame = `u_b${k.set.src}h_k${c.f[0]}_${k.nation}`
    let url = this.portraits.get(frame)
    if (url === undefined) {
      url = { url: '', w: 0, h: 0 }
      const f = this.textures.exists(key) && this.textures.get(key).has(frame) ? this.textures.getFrame(key, frame) : null
      const cv = document.createElement('canvas'), g = cv.getContext('2d')
      if (f && g && f.cutWidth && f.cutHeight) {
        cv.width = f.cutWidth; cv.height = f.cutHeight
        g.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight)
        // Rám klipu má kolem figurky místo na rozmach: podobizna se ořízne na kresbu.
        const d = g.getImageData(0, 0, cv.width, cv.height).data
        let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
        if (x1 >= x0) {
          const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1
          out.getContext('2d')!.drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height)
          const z = 0.5 / (k.set.d ?? 1)
          url = { url: out.toDataURL(), w: out.width * z, h: out.height * z }
        }
      }
      this.portraits.set(frame, url)
    }
    return url.w ? url : null
  }
  /** Je jednotka na mapě nakreslená (hráč ji vidí)? */
  showsUnit(id: number): boolean { return this.units.get(id)?.c.visible ?? false }
  /** Jednotky, které při posledním zobrazení patřily hráči (jejich smrt se ohlásí výrazněji). */
  private mineView = new Set<number>()
  private marks: Phaser.GameObjects.Image[] = []
  private pathDots: Phaser.GameObjects.Image[] = []
  private cursor!: Phaser.GameObjects.Sprite
  private selRing!: Phaser.GameObjects.Sprite
  private dragging = false
  private dragStart = { x: 0, y: 0, sx: 0, sy: 0 }
  private zoomAcc = 0
  private pinch = 0
  private hold = 0
  /** Pole, na které hráč klepl prstem poprvé; druhé klepnutí tamtéž rozkaz provede. */
  private armed: [number, number] = [-1, -1]
  private keys!: Record<string, Phaser.Input.Keyboard.Key>
  playing = false
  /** Obrázky, které se hýbou samy: lesy a brlohy (snímek „_w“), stíny mraků, čas a krok oživení mapy. */
  private swaying = new Map<number, { imgs: Phaser.GameObjects.Image[]; frames: string[]; camp: boolean; on: boolean }>()
  private clouds: Phaser.GameObjects.Image[] = []
  /** Zvěř na polích se surovinou: `home` = výchozí poloha, `busy` = do kterého kroku oživení se nerozhoduje znovu. */
  private deer = new Map<number, { img: Phaser.GameObjects.Image; home: number; busy: number }>()
  /** Hory, nad kterými právě sněží, a kolik kroků ještě bude. */
  private wheat = new Map<number, { img: Phaser.GameObjects.Image; on: boolean }>()
  private fish = new Map<number, { img: Phaser.GameObjects.Image; water: Phaser.GameObjects.Image; busy: number }>()
  private snowing = new Map<number, number>()
  /** Města s praporem, který vlaje (střídá dva snímky). */
  private flags = new Map<number, { img: Phaser.GameObjects.Image; frame: string; on: boolean }>()
  /** Oceán daleko od břehu se kreslí jako tmavší hlubina. */
  private deep: Uint8Array = new Uint8Array(0)
  /** Hrany s řekou (ve světových pixelech), po kterých běhají odlesky. */
  riverEdges: [number, number, number, number, number][] = []
  /** Souvislý povrch pevniny pod vším ostatním (viz ground.ts). */
  private ground?: Phaser.GameObjects.Image
  private groundSig = ''
  /** Příboj podél skutečné čáry břehu: čtyři snímky přes celou mapu. */
  private surf?: Phaser.GameObjects.Sprite
  /** Jednobarevný podklad pod vodními poli. */
  private sea?: Phaser.GameObjects.Image
  /** Hladké vrstvy jemné grafiky: světlo a stíny nad krajinou, hloubka moře nad vodou. */
  private lightLayer?: Phaser.GameObjects.Image
  private depthLayer?: Phaser.GameObjects.Image
  /** Dvě vrstvy měkkých vln, které se pomalu posouvají přes moře proti sobě. */
  private shimmer: Phaser.GameObjects.TileSprite[] = []
  /** Mřížka: orámování hexů přes celou mapu; zapíná se v nastavení. */
  tilted = (() => { try { return localStorage.getItem('stary-dub-tilt') === '1' } catch { return false } })()
  /** Síla náklonu 0–1, mezi krajními hodnotami jen během přepínání. */
  tilt = 0
  private tiltFx?: TiltFx
  private stood: [UnitView, number, number, number, number, number, boolean, number][] = []
  /** Otočení desky v radiánech (plynulé) a cíl, ke kterému se točí. */
  turn = 0
  private turnTo = 0
  private paper = new WeakMap<UnitView, { x: number; y: number; a: number; va: number; flip: boolean; turn: number }>()
  private pool: Phaser.GameObjects.Image[] = []
  private lent = 0
  private shades: { c: Phaser.GameObjects.Container; im: Phaser.GameObjects.Image }[] = []
  private shaded = 0
  private bases = new Map<string, { x: number; y: number }>()
  private baseCanvas?: HTMLCanvasElement
  private board?: Phaser.GameObjects.Graphics
  private table?: Phaser.GameObjects.TileSprite
  private boardSize: [number, number] = [0, 0]
  private seaEdge = 0x1b2c63
  private boardTurn = NaN
  /** Vrstva země v leporelu: stín na vodě, tmavý bok a světlá hrana lepenky. */
  private coast: Phaser.GameObjects.Image[] = []
  /** Kde na desce stojí pata lampy a jak vysoko lampa visí (v bodech světa); počítá se každý snímek. */
  private lamp = [0, 0, 1]
  private lastLook: [number, number] = [0, 0]
  private stoodArt: [Phaser.GameObjects.Image, number, number, number, number, number, number][] = []
  private swapped: [Phaser.GameObjects.Image, string, string, number, number][] = []
  grid = (() => { try { return localStorage.getItem('stary-dub-grid') === '1' } catch { return false } })()
  private gridLayer?: Phaser.GameObjects.Image
  private gridKey = ''

  /** Odznaky rolí u jednotek na mapě; vypínají se v nastavení. */
  badges = (() => { try { return localStorage.getItem('stary-dub-badges') !== '0' } catch { return true } })()
  setBadges(on: boolean): void {
    this.badges = on
    try { localStorage.setItem('stary-dub-badges', on ? '1' : '0') } catch { /* nic */ }
    if (this.ready && this.host?.state) this.syncUnits()
  }

  /** Výnosy polí: ikony jídla, výroby a žaludů přímo na mapě; zapíná se v nastavení nebo klávesou V. */
  yields = (() => { try { return localStorage.getItem('stary-dub-yields') === '1' } catch { return false } })()
  private yieldLayer?: Phaser.GameObjects.Image
  private yieldSig = ''
  setYields(on: boolean): void {
    this.yields = on
    try { localStorage.setItem('stary-dub-yields', on ? '1' : '0') } catch { /* nic */ }
    if (this.ready && this.host?.state) this.syncYields()
  }

  /**
   * Překreslí vrstvu výnosů, když se některý výnos změnil (vylepšení, roční období, nový výzkum, prozkoumaná pole).
   * Kreslí se do plátna ve dvojnásobné hustotě, takže ikona 12 bodů zabere na mapě 6 bodů a zůstane ostrá.
   * Každý druh výnosu má vlastní řádek s tolika ikonami, kolik dává; od čtyř kusů číslo a ikona. Obdělávaná pole mají žlutý rámeček.
   */
  private syncYields(): void {
    if (!this.yields) { this.yieldLayer?.setVisible(false); return }
    const s = this.host.state, me = s.players[this.host.me]
    const R = 2, cityTiles = new Set(s.cities.map(c => idx(s, c.x, c.y)))
    // Pole, která obdělávají hráčova sídla, dostanou žlutý rámeček.
    const worked = new Set(s.cities.filter(c => c.owner === this.host.me).flatMap(c => c.worked))
    const rows: number[][] = []
    let sig = `${s.W}x${s.H}:`
    for (let i = 0; i < s.tiles.length; i++) {
      if (!me.explored[i] || cityTiles.has(i)) { rows.push([]); sig += 'x'; continue }
      const y = tileYield(s, i, this.host.me)
      rows.push([y.food, y.prod, y.gold])
      sig += `${y.food}${y.prod}${y.gold}${worked.has(i) ? '*' : ''},`
    }
    if (sig !== this.yieldSig || !this.yieldLayer?.active) {
      this.yieldSig = sig
      const w = (s.W * TILE_W + 16) * R, h = (s.H * ROW_H + 8) * R
      let tex = this.textures.exists('yields') ? this.textures.get('yields') as Phaser.Textures.CanvasTexture : null
      if (tex && (tex.width !== w || tex.height !== h)) { this.yieldLayer?.destroy(); this.yieldLayer = undefined; this.textures.remove('yields'); tex = null }
      tex ??= this.textures.createCanvas('yields', w, h)!
      const ctx = tex.getContext()
      ctx.clearRect(0, 0, w, h)
      ctx.imageSmoothingEnabled = false
      const icons = ['yield_food', 'yield_prod', 'yield_gold'].map(k => this.textures.get(k).getSourceImage() as HTMLImageElement)
      const ICON = 12, ROW = 13, MANY = 4
      // Číslice 3 × 5 bodů (každý bod 2 × 2 v plátně), bílé s tmavým obrysem: od čtyř kusů se místo řady ikon píše číslo a ikona.
      const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111']
      const digitW = (n: number) => String(n).length * 8 - 2
      const digits = (n: number, x: number, y: number) => {
        for (const [pass, col] of [[1, '#1a1426'], [0, '#fff6d8']] as const) {
          ctx.fillStyle = col
          String(n).split('').forEach((ch, k) => {
            const g = DIGITS[+ch]
            for (let p = 0; p < 15; p++) if (g[p] === '1') {
              const dx = x + k * 8 + (p % 3) * 2, dy = y + Math.floor(p / 3) * 2
              if (pass) ctx.fillRect(dx - 1, dy - 1, 4, 4); else ctx.fillRect(dx, dy, 2, 2)
            }
          })
        }
      }
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i]
        const kinds = [0, 1, 2].filter(k => (r[k] ?? 0) > 0)
        if (!kinds.length) continue
        const [, , px, py] = this.tilePos(i)
        const cx = (px + 16) * R, top = (py + 16) * R - (kinds.length * ROW) / 2
        const lay = kinds.map(k => { const n = r[k]; return { k, n, w: n >= MANY ? digitW(n) + 2 + ICON : n * ICON } })
        // Tmavý průsvitný podklad, aby ikony nesplývaly s lesem, poli a jablky na mapě; obdělávané pole ho má žlutě orámovaný.
        const bw = Math.max(...lay.map(l => l.w)) + 4, bh = kinds.length * ROW + 3
        const bx = Math.round(cx - bw / 2), by = Math.round(top - 2)
        ctx.fillStyle = 'rgba(10, 16, 36, 0.55)'
        ctx.beginPath(); ctx.roundRect(bx, by, Math.round(bw), bh, 4); ctx.fill()
        if (worked.has(i)) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(bx - 1, by - 1, Math.round(bw) + 2, bh + 2, 5); ctx.stroke() }
        lay.forEach(({ k, n, w }, row) => {
          const x0 = Math.round(cx - w / 2), y0 = Math.round(top + row * ROW)
          if (n >= MANY) { digits(n, x0 + 1, y0 + 1); ctx.drawImage(icons[k], x0 + digitW(n) + 2, y0) }
          else for (let j = 0; j < n; j++) ctx.drawImage(icons[k], x0 + j * ICON, y0)
        })
      }
      tex.refresh()
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST)
      // Nad jednotkami a stavbami, aby byly výnosy vidět všude; pod mlhou a ztmavením nedohledných polí.
      if (!this.yieldLayer?.active) this.yieldLayer = this.add.image(0, 0, 'yields').setOrigin(0, 0).setScale(1 / R).setDepth(D_FOG - 14)
    }
    this.yieldLayer.setVisible(true)
  }

  /** Pohled na mapu: barevné podbarvení polí pod jednotkami; přepíná se klávesou O nebo tlačítky nad mapkou. */
  lens: Lens = ''
  private lensMarks: Phaser.GameObjects.Image[] = []
  setLens(l: Lens): void { this.lens = l; if (this.ready && this.host?.state) { this.syncLens(); syncRoutes(this) } }

  private syncLens(): void {
    for (const m of this.lensMarks) m.destroy()
    this.lensMarks = []
    // Obchodní stezky kreslí routeArt, tady se nepodbarvuje nic.
    if (!this.lens || this.lens === 'trade') return
    const s = this.host.state, my = this.host.me, me = s.players[my]
    const put = (i: number, tint: number, alpha: number, frame = 'hex_mask') => {
      const [, , px, py] = this.tilePos(i)
      this.lensMarks.push(this.pic(px, py, A, frame).setOrigin(0, 0).setTint(tint).setAlpha(alpha).setDepth(D_FOG - 16))
    }
    if (this.lens === 'work') {
      // Vlastní pole, kde mají hrabáči co dělat: zlatě surovina bez vylepšení, červeně oprava, zeleně ostatní práce.
      for (let i = 0; i < s.tiles.length; i++) {
        const t = s.tiles[i]
        if (t.owner !== my) continue
        const job = recommendJob(s, i, my)
        if (!job) continue
        const tint = job === 'repair' ? 0xff5a4a : t.res && resourceVisible(me, t.res) ? 0xffd23a : 0x7be08a
        put(i, tint, 0.55); put(i, tint, 1, 'hex_worked')
      }
    } else if (this.lens === 'danger') {
      // Kam příští tah dojde viditelné nepřátelské vojsko (sytě) a pole hned vedle, na která odtud zaútočí (slabě).
      const reach = new Set<number>()
      for (const u of s.units) {
        if (u.owner === my || isCivilian(u) || !atWar(s, my, u.owner) || !me.visible[idx(s, u.x, u.y)]) continue
        const mv = maxMoves(s, u), pm = pathMap(s, u, mv)
        reach.add(idx(s, u.x, u.y))
        for (let i = 0; i < s.tiles.length; i++) if (pm.dist[i] <= mv) reach.add(i)
      }
      const edge = new Set<number>()
      for (const i of reach) for (const [x, y] of neighbors(s, i % s.W, (i / s.W) | 0)) { const j = idx(s, x, y); if (!reach.has(j)) edge.add(j) }
      for (const i of reach) if (me.explored[i]) put(i, 0xff3b30, 0.5)
      for (const i of edge) if (me.explored[i]) put(i, 0xff3b30, 0.2)
    } else if (this.lens === 'settle') {
      // Kde by šlo založit sídlo a jak dobré to místo je: stejné hodnocení, jakým se řídí počítač. Zeleně nejlepší, žlutě slušná, oranžově slabá.
      const sites: [number, number][] = []
      for (let i = 0; i < s.tiles.length; i++) {
        if (!me.explored[i]) continue
        const v = siteScore(s, my, i % s.W, (i / s.W) | 0)
        if (v >= 0) sites.push([i, v])
      }
      // shortcut: barvy jsou poměrné mezi nejhorším a nejlepším místem na mapě (po třetinách), protože hodnocení bývá v úzkém pásmu; pevná stupnice by chtěla změřit rozložení hodnot.
      const vals = sites.map(x => x[1]), lo = Math.min(...vals), span = Math.max(...vals) - lo || 1
      for (const [i, v] of sites) { const q = (v - lo) / span; put(i, q >= 0.66 ? 0x5fe07a : q >= 0.33 ? 0xffd23a : 0xff8a3a, q >= 0.66 ? 0.6 : q >= 0.33 ? 0.45 : 0.3) }
      // Hodnocení místa číslem: jedno plátno přes celou mapu, ať nevznikají stovky textů.
      const R = 3
      const w = (s.W * TILE_W + 16) * R, h = (s.H * ROW_H + 8) * R
      let tex = this.textures.exists('sitenum') ? this.textures.get('sitenum') as Phaser.Textures.CanvasTexture : null
      if (tex && (tex.width !== w || tex.height !== h)) { this.textures.remove('sitenum'); tex = null }
      tex ??= this.textures.createCanvas('sitenum', w, h)!
      const ctx = tex.getContext()
      ctx.clearRect(0, 0, w, h)
      ctx.font = `bold ${7 * R}px ${getComputedStyle(document.body).fontFamily}`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
      ctx.lineWidth = R * 1.5; ctx.strokeStyle = '#1a1426'; ctx.fillStyle = '#fff6d8'
      for (const [i, v] of sites) { const [, , px, py] = this.tilePos(i), n = String(Math.round(v)); ctx.strokeText(n, (px + 16) * R, (py + 24) * R); ctx.fillText(n, (px + 16) * R, (py + 24) * R) }
      tex.refresh()
      this.lensMarks.push(this.add.image(0, 0, 'sitenum').setOrigin(0, 0).setScale(1 / R).setDepth(D_FOG - 15))
    } else {
      for (let i = 0; i < s.tiles.length; i++) {
        const t = s.tiles[i]
        if (t.owner < 0 || !me.explored[i]) continue
        const c = t.city >= 0 ? s.cities.find(o => o.id === t.city) : undefined
        const nat = c?.state || !s.players[t.owner] ? 'free' : s.players[t.owner].nation
        put(i, NATIONS[nat as keyof typeof NATIONS]?.color ?? 0xaaaaaa, 0.45)
      }
    }
  }

  /** Leporelo: deska se nakloní a figurky se na ní postaví. Přepnutí je plynulé. */
  setTilted(on: boolean): void {
    this.tilted = on
    if (this.ready && this.host?.state) this.syncGrid()
    try { localStorage.setItem('stary-dub-tilt', on ? '1' : '0') } catch { /* nic */ }
    this.tweens.add({ targets: this, tilt: on ? 1 : 0, duration: this.calm ? 0 : 900, ease: 'Sine.easeInOut' })
    if (!on) { this.turn = Phaser.Math.Angle.Wrap(this.turn); this.turnTo = 0; this.tweens.add({ targets: this, turn: 0, duration: this.calm ? 0 : 600, ease: 'Sine.easeInOut' }) }
  }

  /** Bod světa pod ukazatelem; v leporelu se nejdřív vrátí náklon a otočení obrazu. */
  /** Čtyři rohy obrazovky ve světě (vlevo nahoře, vpravo nahoře, vpravo dole, vlevo dole): v leporelu je záběr lichoběžník a může být otočený. Pro rámeček na minimapě. */
  viewQuad(): [number, number][] {
    const v = this.viewRect
    return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => {
      const [u, w] = toSource(x, y, this.tilt), [dx, dy] = this.panBy((u - 0.5) * v.width, (w - 0.5) * v.height)
      return [v.centerX + dx, v.centerY + dy]
    })
  }

  private worldOf(p: Phaser.Input.Pointer): [number, number] {
    if (!this.tilt && !this.turn) return [p.worldX, p.worldY]
    const v = this.viewRect, [u, w] = toSource(p.x / this.scale.width, p.y / this.scale.height, this.tilt)
    const [dx, dy] = this.panBy((u - 0.5) * v.width, (w - 0.5) * v.height)
    return [v.centerX + dx, v.centerY + dy]
  }

  /**
   * Kamera v leporelu přesahuje okraje obrazovky, aby náklon měl z čeho brát vzdálené řady. Střed záběru zůstává na místě:
   * se změnou velikosti kamery se o stejný kus posune i scroll.
   */
  private fitCamera(): void {
    const cam = this.cameras.main, W = this.scale.width, H = this.scale.height
    const [fx, fy] = this.tilt ? pad(1) : [0, 0], px = Math.ceil(fx * W), py = Math.ceil(fy * H)
    if (cam.x !== -px || cam.y !== -py || cam.width !== W + 2 * px || cam.height !== H + 2 * py) {
      const dx = -px - cam.x, dy = -py - cam.y
      cam.setViewport(-px, -py, W + 2 * px, H + 2 * py)
      cam.setScroll(cam.scrollX + dx, cam.scrollY + dy)
    }
    if (this.tiltFx) {
      this.tiltFx.rect = [px / cam.width, py / cam.height, W / cam.width, H / cam.height]
      this.tiltFx.texel = [1 / cam.width, 1 / cam.height]
    }
  }

  /** Otočí desku o šestinu kruhu (`dir` ±1); jen v leporelu, kde věci stojí a zůstávají čelem k oku. */
  setTurn(dir: number): void {
    if (!this.tilted) return
    this.turnTo += dir * Math.PI / 3
    this.tweens.add({ targets: this, turn: this.turnTo, duration: this.calm ? 0 : 450, ease: 'Sine.easeInOut' })
  }

  /** Bod světa → bod obrazu kamery před náklonem (0–1), včetně otočení desky. */
  private srcOf(wx: number, wy: number): [number, number] {
    const v = this.viewRect, c = Math.cos(this.turn), s = Math.sin(this.turn), dx = wx - v.centerX, dy = wy - v.centerY
    return [0.5 + (dx * c - dy * s) / v.width, 0.5 + (dx * s + dy * c) / v.height]
  }
  /** Posun po obrazovce → posun ve světě (deska může být otočená). */
  private panBy(dx: number, dy: number): [number, number] {
    const c = Math.cos(this.turn), s = Math.sin(this.turn)
    return [dx * c + dy * s, -dx * s + dy * c]
  }

  /**
   * Po kroku hry a před řazením a vykreslením postaví vše, co stojí, kolmo k oku (natáhne od paty proti zploštění desky,
   * otočí proti otočení desky, seřadí podle toho, co je vpředu); po vykreslení `unstand` všechno vrátí – animace ani pravidla o leporelu nevědí.
   */
  private stand(): void {
    this.unstand()
    if (this.tiltFx) { this.tiltFx.t = this.tilt; this.tiltFx.active = this.tilt > 0 }
    this.board?.setVisible(this.tilt > 0); this.table?.setVisible(this.tilt > 0); this.rim.forEach(r => r.setVisible(this.tilt > 0))
    for (const o of this.coast) o.setVisible(this.tilt > 0)
    this.cropFog()
    if (this.tilt > 0 && this.board && this.boardTurn !== this.turn) this.drawBoard()
    this.fitCamera()
    this.cameras.main.setRotation(this.turn)
    if (this.tilt !== this.lastLook[0] || this.turn !== this.lastLook[1]) { this.lastLook = [this.tilt, this.turn]; document.documentElement.style.setProperty('--turn', -this.turn + 'rad'); this.host?.onCameraMove() } // popisky sídel a táborů jedou s deskou
    if (!this.tilt || !this.host?.state) return
    // Výjimka před vykreslením by zastavila celou smyčku hry, proto se leporelo při chybě samo vypne.
    try { this.standAll() } catch (e) { console.error(e); this.tilt = this.turn = this.turnTo = 0; this.tilted = false }
  }
  private standAll(): void {
    const view = this.viewRect, t = this.tilt, turn = this.turn, dt = Math.min(50, this.game.loop.delta)
    const cs = Math.cos(turn), sn = Math.sin(turn)
    // hloubka podle toho, jak blízko oku věc stojí (jen na otočené desce; rovná si nechává řazení po řadách)
    // Rozkládání: při zapnutí se věci nezvednou naráz, vlna jde od vzdáleného okraje k oku a každá věc lehce přestřelí a dosedne.
    const py = pad(1)[1]
    const rise = (v: number) => 1 + (standScale(v, t) - 1) * Phaser.Math.Easing.Back.Out(Phaser.Math.Clamp(t * 1.7 - 0.7 * (v + py) / (1 + 2 * py), 0, 1))
    // Lampa visí pevně nad stolem za severním okrajem desky: stíny patří k desce a při jejím otáčení se otáčejí s ní
    // (z druhé strany stolu padají od oka pryč).
    const [bw, bh] = this.boardSize
    this.lamp = [bw * LAMP[0], bh * LAMP[1], bh * LAMP[2]]
    // směr od lampy v místě záběru: tam padá stín vrstev; světlo na obrazovce (filtr) leží směrem k lampě
    const adx = view.centerX - this.lamp[0], ady = view.centerY - this.lamp[1], al = Math.hypot(adx, ady) || 1, ax = adx / al, ay = ady / al
    if (this.tiltFx) this.tiltFx.light = [0.5 - (ax * cs - ay * sn) * 0.2, 0.42 - (ax * sn + ay * cs) * 0.16]
    // Vrstvy papíru: bok vrstvy je vidět směrem k oku, stín padá od lampy.
    const [nx, ny] = this.panBy(0, 1), [ex, ey] = this.panBy(1, 0)
    const [wx0, wy0, wx1, wy1] = [nx * LAYER + ax * 3, ny * LAYER + ay * 3, nx * LAYER, ny * LAYER].map(v => v * t)
    this.coast[0]?.setPosition(wx0, wy0); this.coast[2]?.setPosition(wx0, wy0); this.coast[1]?.setPosition(wx1, wy1); this.coast[3]?.setPosition(wx1, wy1)
    const feet: number[] = []
    const front = (v: number, frac: number) => 20000 + v * view.height * 10 / ROW_H + frac
    for (const v of this.units.values()) {
      if (!v.c.visible) continue
      const c = v.c, spr = v.spr
      this.stood.push([v, c.x, c.y, c.scaleX, c.scaleY, c.rotation, spr.flipX, c.depth])
      const [fdx, fdy] = this.panBy(0, FEET * c.scaleY), footX = c.x + fdx, foot = c.y + fdy, sv = this.srcOf(footX, foot)[1], s = rise(sv) // pata je na obrazovce vždy pod středem pole, i na otočené desce
      this.cast(spr, footX + spr.x * c.scaleX * cs, foot - spr.x * c.scaleX * sn, spr.scaleX * c.scaleX, spr.scaleY * c.scaleY, turn ? 19990 : Math.floor(c.depth / 10) * 10 + 2.6)
      feet.push(footX * cs - foot * sn, footX * sn + foot * cs)
      // Papír na špejli: při rozjezdu se zakloní, po zastavení dokývá, při změně směru se otočí kolem špejle.
      const k = this.paper.get(v) ?? { x: c.x, y: c.y, a: 0, va: 0, flip: spr.flipX, turn: 0 }
      this.paper.set(v, k)
      const lean = this.calm ? 0 : Phaser.Math.Clamp(((c.x - k.x) * cs - (c.y - k.y) * sn) / dt * 2.5, -0.25, 0.25)
      k.x = c.x; k.y = c.y
      k.va += ((lean - k.a) * 0.00012 - k.va * 0.008) * dt
      k.a = this.calm ? 0 : k.a + k.va * dt
      if (spr.flipX !== k.flip) { k.flip = spr.flipX; k.turn = this.calm ? 0 : 1 }
      if (cs < 0) spr.flipX = !spr.flipX // z druhé strany desky se figurka dívá opačně
      if (k.turn > 0) {
        k.turn -= dt / 240
        if (k.turn > 0.5) spr.flipX = !spr.flipX
        c.scaleX *= Math.max(0.08, Math.abs(Math.cos(Math.PI * k.turn)))
      }
      c.scaleY *= s // natažení proti zploštění desky
      // nohy zůstanou na místě: figurka se natahuje, naklání i otáčí kolem paty špejle
      const F = FEET * c.scaleY, a = k.a * t - turn
      c.rotation += a
      c.x = footX + F * Math.sin(a)
      c.y = foot - F * Math.cos(a)
      if (turn) c.depth = front(sv, c.depth % 10)
      v.stick.setVisible(true)
      const rc = Math.cos(c.rotation), rs = Math.sin(c.rotation), lx = spr.x * c.scaleX, ly = spr.y * c.scaleY
      this.edge(spr, c.x + lx * rc - ly * rs, c.y + lx * rs + ly * rc, spr.scaleX * c.scaleX, spr.scaleY * c.scaleY, c.rotation + spr.rotation, spr.originX, spr.originY, c.depth - 0.01, t)
    }
    // Všechno, co z pole trčí (stromy, hory, sídla, zvěř, obilí), se zvedne od paty pole; země, řeky a cesty zůstanou ležet.
    const w = this.host.state.W, rows = this.tileDyn.length / w
    const cam = this.cameras.main, hh = (cam.width * Math.abs(sn) + cam.height * Math.abs(cs)) / 2 / cam.zoom // kamera přesahuje obrazovku a může být otočená
    const y0 = Math.max(0, Math.floor((view.centerY - hh) / ROW_H) - 2), y1 = Math.min(rows, Math.ceil((view.centerY + hh) / ROW_H) + 2)
    const up = (o: Phaser.GameObjects.Image, i: number, y: number, plain: boolean): void => {
      this.stoodArt.push([o, o.x, o.y, o.scaleY, o.rotation, o.depth, o.alpha])
      // pata: střed nejnižších neprůhledných bodů kresby – odtud se věc zvedá, otáčí i vrhá stín
      const base = this.baseOf(o)
      const bx = o.x + o.displayWidth * ((o.flipX ? 1 - base.x : base.x) - o.originX), by = o.y + o.displayHeight * (base.y - o.originY)
      // na otočené desce věc drží vůči svému poli stejné místo na obrazovce (jinak by ujela na vzdálený okraj pole a popisky by neseděly)
      const tcx = (i - y * w) * 32 + (y & 1) * 16 + 16, tcy = y * ROW_H + 16, [px, py2] = this.panBy(bx - tcx, by - tcy), fx = tcx + px, fy = tcy + py2
      const sv = this.srcOf(fx, fy)[1], s = rise(sv)
      this.cast(o, fx, fy, o.scaleX, o.scaleY, turn ? 19990 : y * 10 + 2.6)
      // strom nebo hora těsně před figurkou zprůhlední, ať ji nezakryje
      if (feet.length && /^trh?_|(^|_)fh?_mountain/.test(o.frame.name)) {
        const ox = fx * cs - fy * sn, oy = fx * sn + fy * cs
        for (let k = 0; k < feet.length; k += 2) if (Math.abs(ox - feet[k]) < 13 && oy - feet[k + 1] > 1 && oy - feet[k + 1] < 30) { o.setAlpha(o.alpha * (1 - 0.65 * t)); break }
      }
      const rx = o.x - bx, ry = (o.y - by) * s
      o.setPosition(fx + rx * cs + ry * sn, fy - rx * sn + ry * cs)
      o.scaleY *= s
      o.rotation -= turn
      if (turn) o.depth = front(sv, o.depth - y * 10)
      this.edge(o, o.x, o.y, o.scaleX, o.scaleY, o.rotation, o.originX, o.originY, o.depth - 0.01, plain || /^trh?_|(^|_)fh?_mountain/.test(o.frame.name) ? 0 : t) // stromy, hory a kopce stojí v hustých shlucích, s okrajem by splývaly v šum
    }
    for (let y = y0; y < y1; y++) {
      for (let i = y * w; i < (y + 1) * w; i++) for (const list of [this.tileStatic[i], this.tileDyn[i]]) for (const o of (list ?? []) as Phaser.GameObjects.Image[]) {
        if (o.depth >= D_FOG || !o.visible || !o.frame) continue
        // Kopec má v leporelu vlastní kresbu (art/leporelo.px.js): tytéž kopule bez namalovaného stínu, které stojí jako ostatní
        // vystřihovánky a stín jim vrhá lampa. Na jeden snímek se vymění a `unstand` je vrátí.
        const hill = /^f(h?)_hills_(\d)(_s)?$/.exec(o.frame.name)
        if (hill) {
          this.swapped.push([o, o.texture.key, o.frame.name, o.y, o.depth])
          o.setTexture(`lep_hill${hill[1]}_${hill[2]}${hill[3] ?? ''}`).setDepth(y * 10 + 3)
        }
        if (o.depth < y * 10 + 3 || /^anh?_(fish|ripple)/.test(o.frame.name)) continue // ryby a kruhy leží na hladině
        up(o, i, y, !!hill)
      }
    }
    // Kupci na obchodních stezkách jsou figurky jako ostatní: zvednou se od paty na poli, po kterém právě jdou.
    for (const o of routeWalkers(this)) if (o.visible && o.frame) { const [hx, hy] = pixelToHex(o.x, o.y + 6); if (hy >= 0 && hy < rows && hx >= 0 && hx < w) up(o, hy * w + hx, hy, false) }
  }
  /** V leporelu mlha neprozkoumaných polí nesmí přetékat přes hranu desky na stůl: krajní obláčky se oříznou podle desky. */
  private fogCropped = false
  private fogEdge?: Phaser.GameObjects.Graphics
  private cropFog(): void {
    const on = this.tilt > 0
    if (!on && !this.fogCropped) return
    this.fogCropped = on
    const st = this.host?.state
    if (!st) return
    const [bw, bh] = this.boardSize, W = st.W, H = st.H
    // mezi krajními poli a rovnou hranou desky zůstávají zuby moře; pod mlhou je dokryje tmavý podklad
    const g = this.fogEdge = this.fogEdge?.active ? this.fogEdge : this.add.graphics().setDepth(D_FOG + 0.5)
    g.setVisible(on).clear().fillStyle(0x161c3a, this.tilt)
    const one = (i: number) => {
      const o = this.fog[i]
      if (!o?.active) return
      if (!on) { o.setCrop(); return }
      // jen mezera mezi šestiúhelníkem pole a hranou desky, ne obdélník přes sousední prozkoumaná pole
      const col = i % W, row = (i - col) / W, x = o.x, y = o.y
      const poly = (...p: number[]) => g.fillPoints(p.reduce((a, v, k) => (k % 2 ? a[a.length - 1].y = v : a.push({ x: v, y: 0 }), a), [] as { x: number; y: number }[]) as Phaser.Math.Vector2[], true)
      if (col === W - 1 && !(row & 1)) poly(x + 16, y - 8, bw, y - 16, bw, y + 16, x + 16, y + 8)
      if (col === 0 && (row & 1)) poly(x - 16, y - 8, 0, y - 16, 0, y + 16, x - 16, y + 8)
      if (row === 0) { poly(x - 16, y - 8, x - 16, 0, x, 0); poly(x, 0, x + 16, 0, x + 16, y - 8) }
      if (row === H - 1) { poly(x - 16, y + 8, x - 16, bh, x, bh); poly(x, bh, x + 16, bh, x + 16, y + 8) }
      const sx = Math.abs(o.scaleX), sy = Math.abs(o.scaleY), l = o.x - o.displayWidth * o.originX, top = o.y - o.displayHeight * o.originY
      const x0 = Math.max(0, -l) / sx, y0 = Math.max(0, -top) / sy, x1 = Math.min(o.displayWidth, bw - l) / sx, y1 = Math.min(o.displayHeight, bh - top) / sy
      o.setCrop(o.flipX ? o.width - x1 : x0, y0, x1 - x0, y1 - y0)
    }
    for (let x = 0; x < W; x++) for (const y of [0, 1, H - 2, H - 1]) one(y * W + x)
    for (let y = 2; y < H - 2; y++) for (const x of [0, 1, W - 2, W - 1]) one(y * W + x)
  }

  private unstand(): void {
    for (const [v, x, y, sx, sy, rot, flip, depth] of this.stood) { v.c.setPosition(x, y).setScale(sx, sy).setRotation(rot).setDepth(depth); v.spr.flipX = flip; v.stick.setVisible(false) }
    this.stood.length = 0
    for (const [o, x, y, sy, rot, depth, alpha] of this.stoodArt) { o.setPosition(x, y).setRotation(rot).setDepth(depth).setAlpha(alpha); o.scaleY = sy }
    this.stoodArt.length = 0
    for (const [o, key, frame, y, depth] of this.swapped) { o.setTexture(key, frame).setDepth(depth); o.y = y }
    this.swapped.length = 0
    for (let i = 0; i < this.lent; i++) this.pool[i].setVisible(false)
    this.lent = 0
    for (let i = 0; i < this.shaded; i++) this.shades[i].c.setVisible(false)
    this.shaded = 0
  }

  /** Bílý vystřižený okraj papíru: čtyři světlé siluety o bod vedle, těsně pod věcí samou. Mají ho figurky i vše, co na desce stojí. */
  private edge(src: Phaser.GameObjects.Image, x: number, y: number, sx: number, sy: number, rot: number, ox: number, oy: number, depth: number, alpha: number): void {
    if (alpha <= 0) return
    const c = Math.cos(rot), s = Math.sin(rot)
    for (const [dx, dy] of EDGE) this.lend(src).setTint(0xfff6e0).setAlpha(alpha).setFlip(src.flipX, src.flipY).setOrigin(ox, oy).setScale(sx, sy).setPosition(x + dx * c - dy * s, y + dx * s + dy * c).setRotation(rot).setDepth(depth)
  }

  /** Půjčí na jeden snímek jednobarevnou siluetu obrázku `src` (stín, papírový okraj); `unstand` ji zase schová. */
  private lend(src: Phaser.GameObjects.Image): Phaser.GameObjects.Image {
    let im = this.pool[this.lent]
    if (!im?.scene) im = this.pool[this.lent] = this.add.image(0, 0, src.texture.key, src.frame.name).setTintMode(Phaser.TintModes.FILL)
    this.lent++
    return im.setTexture(src.texture.key, src.frame.name).setVisible(true)
  }

  /** Kde kresba stojí: střed (x) a spodek (y) nejnižších neprůhledných bodů snímku, obojí jako podíl 0–1. Počítá se jednou na snímek. */
  private baseOf(o: Phaser.GameObjects.Image): { x: number; y: number } {
    const f = o.frame, key = o.texture.key + '/' + f.name
    let b = this.bases.get(key)
    if (b) return b
    b = { x: 0.5, y: 1 }
    const w = f.cutWidth, h = f.cutHeight, cv = this.baseCanvas ??= document.createElement('canvas')
    cv.width = w; cv.height = h
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, w, h, 0, 0, w, h)
    const px = ctx.getImageData(0, 0, w, h).data
    scan: for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 200) {
      // střed vezmeme ze spodních tří řádků, ať ho neurčí jediný vyčnívající bod
      let lo = w, hi = 0
      for (let yy = Math.max(0, y - 2); yy <= y; yy++) for (let xx = 0; xx < w; xx++) if (px[(yy * w + xx) * 4 + 3] > 200) { lo = Math.min(lo, xx); hi = Math.max(hi, xx) }
      b = { x: (lo + hi + 1) / 2 / w, y: (y + 1) / h }
      break scan
    }
    // Sídlo na ostrůvku trávy (pokusná kresba) se zvedá od středu ostrůvku, ne od jeho přední hrany: řádek dodává atlas (`foot`).
    const plain = f.name.replace(/_[a-z0-9]+$/, ''), foot = o.texture.has(plain) ? (o.texture.get(plain).customData as { foot?: number }).foot : undefined
    if (foot) b = { x: b.x, y: foot }
    this.bases.set(key, b)
    return b
  }

  /**
   * Vržený stín: tmavá silueta `src` promítnutá na zem z bodu (`x`, `y`), kde věc stojí. Světlo je lampa nad stolem (`LAMP`),
   * která má pevné místo nad stolem: stín míří od její paty, u paty věci se jí dotýká a otáčí se spolu s deskou. Zkosení obrázek neumí, proto je silueta ve schránce:
   * otočení schránky, její nestejné měřítko a otočení obrázku dají dohromady libovolné zkosení (rozklad matice).
   */
  private cast(src: Phaser.GameObjects.Image, x: number, y: number, sx: number, sy: number, depth: number): void {
    let sh = this.shades[this.shaded]
    if (!sh?.c.scene) {
      const im = this.add.image(0, 0, src.texture.key, src.frame.name).setTintMode(Phaser.TintModes.FILL).setTint(0x0a1024)
      sh = this.shades[this.shaded] = { c: this.add.container(0, 0, [im]), im }
    }
    this.shaded++
    const base = this.baseOf(src)
    // Průmět od lampy: bod ve výšce v nad patou padne na zem o v × (pata − pata lampy) / výška lampy. Šířka siluety běží
    // po obrazovce vodorovně. Matice se sloupci [směr šířky, směr stínu] se rozloží na otočení, měřítko a otočení.
    let kx = (x - this.lamp[0]) / this.lamp[2], ky = (y - this.lamp[1]) / this.lamp[2]
    // jedno pravidlo pro vše: stín nejvýš SHADOW_PX bodů dlouhý, ať vysoká hora či zřícenina nezatopí sousední pole a nízká zvěř má stín podobně silný
    const far = Math.hypot(kx, ky) || 1, cut = Math.min(1, SHADOW_MAX / far, SHADOW_PX / (far * src.frame.cutHeight * base.y * Math.abs(sy)))
    kx *= cut; ky *= cut
    const [m00, m10] = this.panBy(1, 0)
    const E = (m00 + ky) / 2, F = (m00 - ky) / 2, G = (m10 + kx) / 2, H = (m10 - kx) / 2
    const Q = Math.hypot(E, H), R = Math.hypot(F, G), a1 = Math.atan2(G, F), a2 = Math.atan2(H, E)
    sh.im.setTexture(src.texture.key, src.frame.name).setFlip(src.flipX, true).setOrigin(src.flipX ? 1 - base.x : base.x, 1 - base.y).setScale(sx, sy).setRotation((a2 - a1) / 2)
    sh.c.setPosition(x, y).setScale(Q + R, Q - R).setRotation((a2 + a1) / 2).setAlpha(0.6 * this.tilt).setDepth(depth).setVisible(true)
  }

  /** Deska z lepenky na stole: prkna stolu (art/leporelo.px.js) a kresba desky, kterou `drawBoard` překreslí při každém otočení. Vidět jen v leporelu. */
  private rim: Phaser.GameObjects.TileSprite[] = []
  private makeBoard(w: number, h: number): void {
    this.board?.destroy(); this.table?.destroy(); this.rim.forEach(r => r.destroy())
    const fine = this.textures.exists('lep_table4')
    this.table = this.add.tileSprite(-3000, -3000, w + 6000, h + 6000, fine ? 'lep_table4' : 'lep_table').setOrigin(0, 0).setDepth(-52).setVisible(false)
    if (fine) this.table.setTileScale(0.25)
    // Malovaný okraj desky: čtyři pruhy lepenky mezi linkami okraje (ty kreslí drawBoard pod nimi); vzor na sebe v rozích navazuje.
    const RIM = 10, a = -RIM + 2.5, b = -3, strips = [[a, a, w - 2 * a, b - a], [a, h - b, w - 2 * a, b - a], [a, b, b - a, h - 2 * b], [w - b, b, b - a, h - 2 * b]]
    this.rim = this.textures.exists('lep_rim4') ? strips.map(([x, y, sw, sh]) => this.add.tileSprite(x, y, sw, sh, 'lep_rim4').setOrigin(0, 0).setTileScale(0.125).setTilePosition(x * 8, y * 8).setDepth(-49.9).setVisible(false)) : []
    this.board = this.add.graphics().setDepth(-50).setVisible(false)
    this.boardSize = [w, h]
    this.boardTurn = NaN
  }

  /**
   * Deska z vlnité lepenky: kolem mapy světlý okraj (mapa je na lepence natištěná a její zubatý kraj na něm končí),
   * na stranách přivrácených k oku bok s vlnkou a pod deskou stín na stole. Bok se vytahuje směrem „dolů po obrazovce“,
   * takže sedí při každém otočení desky.
   */
  private drawBoard(): void {
    const g = this.board!, [w, h] = this.boardSize, RIM = 10, T = 12
    const [dx, dy] = this.panBy(0, 1), [ox, oy] = this.panBy(9, T + 7)
    const P = [[-RIM, -RIM], [w + RIM, -RIM], [w + RIM, h + RIM], [-RIM, h + RIM]]
    const quad = (color: number, pts: number[][], alpha = 1) => g.fillStyle(color, alpha).fillPoints(pts.map(([x, y]) => ({ x, y })) as Phaser.Math.Vector2[], true)
    const mix = (a: number, b: number, f: number) => [16, 8, 0].reduce((c, sh) => c | Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * f) << sh, 0)
    g.clear()
    quad(0x000000, P.map(([x, y]) => [x + ox, y + oy]), 0.38)
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % 4], len = Math.hypot(bx - ax, by - ay), ex = (bx - ax) / len, ey = (by - ay) / len
      const facing = ey * dx - ex * dy // jak moc se strana dívá k oku
      if (facing < 0.02) continue
      const at = (t: number, d: number) => [ax + ex * t + dx * d, ay + ey * t + dy * d]
      quad(mix(0x8f6f48, 0xc9a878, facing), [at(0, 0), at(len, 0), at(len, T), at(0, T)])
      // Vlnitá vrstva: každá vlna má stinný a osvětlený svah a tmavou dutinu pod hřbetem, ne plochý proužek.
      const dark = mix(0x5a4128, 0x8a6a44, facing), lit = mix(0xb08d5e, 0xe9d2a6, facing), hole = mix(0x3d2b1a, 0x5e452b, facing)
      for (let t = 0.5; t < len - 4; t += 4) {
        quad(dark, [at(t, T - 3), at(t + 2, 3), at(t + 2.6, 3), at(t + 0.9, T - 3)])
        quad(lit, [at(t + 2, 3), at(t + 2.6, 3), at(t + 4.6, T - 3), at(t + 4, T - 3)])
        quad(hole, [at(t + 1.3, T - 3), at(t + 2.3, 5.2), at(t + 3.6, T - 3)])
      }
      quad(mix(0xa98a5c, 0xe6cda0, facing), [at(0, 0), at(len, 0), at(len, 2), at(0, 2)])
      quad(mix(0x5e452b, 0x8a6a44, facing), [at(0, T - 2), at(len, T - 2), at(len, T), at(0, T)])
    }
    quad(0xd8bb8a, P)
    g.fillStyle(this.seaEdge).fillRect(0, 0, w, h) // zuby na kraji moře splynou s vodou a hrana tisku je rovná
    g.lineStyle(1, 0xb39468).strokeRect(-0.5, -0.5, w + 1, h + 1)
    g.lineStyle(1, 0xecd8ae).strokeRect(-RIM + 1.5, -RIM + 1.5, w + 2 * RIM - 3, h + 2 * RIM - 3)
    g.lineStyle(1, 0xc4a574).strokeRect(-2.5, -2.5, w + 5, h + 5)
    this.boardTurn = this.turn
  }


  setGrid(on: boolean): void {
    this.grid = on
    try { localStorage.setItem('stary-dub-grid', on ? '1' : '0') } catch { /* nic */ }
    if (this.ready && this.host?.state) this.syncGrid()
  }

  /** Vytvoří, ukáže nebo schová vrstvu mřížky. Maluje se jen jednou pro danou velikost mapy a hustotu krajiny. */
  private syncGrid(): void {
    if (!this.grid && !this.tilted) { this.gridLayer?.setVisible(false); return } // v leporelu je mřížka vždy: stojící věci zakrývají hranice polí
    const st = this.host.state, S = this.groundScale, key = `${st.W}x${st.H}:${S}`
    if (key !== this.gridKey || !this.gridLayer?.active) {
      this.gridLayer?.destroy()
      if (this.textures.exists('grid')) this.textures.remove('grid')
      const img = paintGrid(st.W, st.H, S)
      const tex = this.textures.createCanvas('grid', img.width, img.height)!
      tex.getContext().putImageData(img, 0, 0); tex.refresh()
      // Nad krajinou, vodou i světlem, pod cestami, řekami, stavbami a jednotkami.
      this.gridLayer = this.add.image(0, 0, 'grid').setOrigin(0, 0).setScale(1 / S).setDepth(-17)
      this.gridKey = key
      this.groundFilter()
    }
    this.gridLayer.setVisible(true)
  }

  /** Hustota namalované krajiny (1, nebo 2 v jemné grafice). */
  private groundScale = 1
  /**
   * Jemná grafika: krajina ve dvojnásobné hustotě a k ní hladké prvky v rozlišení obrazovky (měkké světlo a stíny,
   * plynulá hloubka moře, měkké stíny mraků). Pixelová kresba jednotek a staveb se nemění.
   */
  fine = (() => { try { return localStorage.getItem('stary-dub-fine') !== '0' } catch { return true } })()

  /**
   * Kolik bodů plátna připadá na jeden bod okna: 2 v jemné grafice na displeji s dvojnásobnou hustotou (jemná
   * kresba je pak ostrá při každém přiblížení), jinak 1. Jiné hustoty displeje se nechávají na prohlížeči.
   */
  dpr = this.fineDpr(this.fine)
  /**
   * Dvojnásobné plátno jen do 15 milionů bodů: na velkém displeji (6K = 25 milionů) by hra každý snímek kreslila
   * čtyřikrát víc bodů než na vestavěném a grafická karta jela naplno. Nad hranicí kreslí bod na bod a zvětší to prohlížeč.
   */
  private fineDpr(on: boolean): number { return on && window.devicePixelRatio === 2 && window.innerWidth * window.innerHeight * 4 <= 15e6 ? 2 : 1 }
  /** Přiblížení mapy, jak ho vidí hráč (1–5); kamera má navíc násobek `dpr`. */
  private z = 2
  /** Nastaví hlavní soubor: přepočítá velikost plátna po změně `dpr`. */
  onResolution?: () => void

  /** Rám pod myší a rám výběru v podobě podle grafiky (volá se i při přepnutí). */
  private cursorArt(): void {
    const f = this.hd('hex_cursor_0'), sc = this.fs(f)
    this.cursor.setFrame(f).setScale(sc)
    this.selRing.setScale(sc).play(f.startsWith('h4_') ? 'cursor4' : f.startsWith('h2_') ? 'cursorh' : 'cursor')
  }

  private applyZoom(): void { this.cameras.main.setZoom(this.z * this.dpr); this.groundFilter() }

  setFine(on: boolean): void {
    this.fine = on
    const dpr = this.fineDpr(on)
    if (dpr !== this.dpr) {
      // Střed záběru zůstane na místě i po změně rozlišení plátna.
      const mid = this.ready ? this.viewRect : null
      this.dpr = dpr
      this.onResolution?.()
      if (this.ready) { this.applyZoom(); if (mid) this.cameras.main.centerOn(mid.centerX, mid.centerY) }
    }
    try { localStorage.setItem('stary-dub-fine', on ? '1' : '0') } catch { /* nic */ }
    document.body.classList.toggle('fine', on)
    if (!this.ready || !this.host?.state) return
    this.groundSig = ''
    this.paintGround()
    this.placeClouds()
    this.cursorArt()
    this.borderSig = ''
    this.clearMarks()
    // Kresba polí (hory, řeky, lesy, města, vylepšení) má pro každou grafiku jinou podobu: přestavět ji.
    for (const a of this.tileStatic) a?.forEach(o => o.destroy())
    this.tileStatic.fill(null)
    this.riverEdges = []
    this.tileSig.fill('')
    this.syncAll()
  }

  /** Jemná krajina je při sudém přiblížení bod na bod (ostrá), při lichém se vyhlazuje, aby neměla nestejně velké body. */
  private groundFilter(): void {
    if (!this.textures.exists('ground')) return
    // V malované grafice je krajina, příboj i led vždy vyhlazený: hranaté body podkladu se vedle malovaných kreseb tloukly.
    const smooth = GEMINI || (this.groundScale > 1 && Math.round(this.cameras.main.zoom) % 2 === 1) // lichý počet bodů plátna na pixel kresby
    for (const key of ['ground', 'grid', ...(GEMINI ? ['surf0', 'surf1', 'surf2', 'surf3'] : [])]) if (this.textures.exists(key)) this.textures.get(key).setFilter(smooth ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST)
  }
  /** Měkké okraje mlhy a zastínění na hranách polí a jejich otisk, ať se nepřestavují zbytečně. */
  private soft: Phaser.GameObjects.Image[][] = []
  private softSig: string[] = []
  private snowAt = 30
  private ambientAcc = 0
  private tick = 0
  private flockAt = 40
  private selId = -1
  calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  private ready = false
  lastHover: [number, number] = [-1, -1]

  constructor() { super('map') }

  preload(): void {
    this.load.atlas(A, `${ART}atlas.png`, `${ART}atlas.json`)
    // Bez atlasu by mapa zůstala černá a bez vysvětlení.
    this.load.on('loaderror', (f: Phaser.Loader.File) => {
      if (f.key !== A || document.getElementById('loadfail')) return
      const el = Object.assign(document.createElement('div'), { id: 'loadfail', innerHTML: `<h2>Hru se nepodařilo načíst</h2><p>Nenačetly se obrázky mapy. Zkontrolujte připojení a načtěte stránku znovu.</p><button class="btn">Načíst znovu</button>` })
      el.setAttribute('role', 'alert')
      el.querySelector('button')!.onclick = () => location.reload()
      document.body.append(el)
    })
    this.load.image('lep_table', 'assets/leporelo/lep_table.png')
    // pokusná kresba: malovaný stůl a ptáci ve čtyřnásobné jemnosti (shots/asf/vse/drobne.cjs)
    if (GEMINI) { this.load.image('lep_table4', `${ART}stul.png`); this.load.image('lep_rim4', `${ART}karton.png`); this.load.spritesheet('bird4', `${ART}ptaci.png`, { frameWidth: 48, frameHeight: 56 }) }
    for (const h of ['', 'h']) for (const v of [1, 2, 3, 4, 5, 6]) for (const sn of ['', '_s']) this.load.image(`lep_hill${h}_${v}${sn}`, `assets/leporelo/lep_hill${h}_${v}${sn}.png`)
    // Ikony pro vrstvu výnosů polí (stejné jako v rozhraní).
    this.load.image('yield_food', 'assets/ui/ic_food.png')
    this.load.image('yield_prod', 'assets/ui/ic_prod.png')
    this.load.image('yield_gold', 'assets/ui/ic_acorn.png')
  }

  create(): void {
    addNationFrames(this.textures, A) // u_b…_<rod>, kcity_<rod>_<n>_<rod> přebarvené za běhu
    const mk = (key: string, prefix: string, n: number, rate: number, repeat = -1) => {
      if (this.anims.exists(key)) return
      this.anims.create({ key, frames: this.anims.generateFrameNames(A, { prefix, start: 0, end: n - 1 }), frameRate: rate, repeat })
    }
    mk('ocean', 't_ocean_', 4, 2.5)
    mk('coast', 't_coast_', 4, 2.5)
    mk('deep', 't_deep_', 4, 2)
    mk('cursor', 'hex_cursor_', 2, 3)
    mk('hit', 'fx_hit_', 5, 18, 0)
    mk('smoke', 'fx_smoke_', 4, 10, 0)
    mk('slash', 'fx_slash_', 4, 16, 0)
    // jemné podoby animací (viz art/hd2.px.js)
    mk('cursorh', 'h2_hex_cursor_', 2, 3)
    if (this.textures.get(A).has('h4_hex_cursor_0')) mk('cursor4', 'h4_hex_cursor_', 2, 3)
    mk('hith', 'h2_fx_hit_', 5, 18, 0)
    mk('smokeh', 'h2_fx_smoke_', 4, 10, 0)
    mk('slashh', 'h2_fx_slash_', 4, 16, 0)

    this.cursor = this.add.sprite(0, 0, A, 'hex_cursor_0').setOrigin(0, 0).setDepth(D_FOG + 5).setAlpha(0.55).setVisible(false)
    this.selRing = this.add.sprite(0, 0, A, 'hex_cursor_0').setOrigin(0, 0).setDepth(D_FOG - 10).setVisible(false)
    this.cursorArt()
    this.makeAmbientTextures()
    document.body.classList.toggle('fine', this.fine)
    this.makeGhosts()

    const cam = this.cameras.main
    cam.setRoundPixels(true)
    this.tiltFx = addTilt(this)
    this.tilt = this.tiltFx && this.tilted ? 1 : 0
    this.events.on('postupdate', this.stand, this)
    this.events.on('render', this.unstand, this)
    this.z = this.defaultZoom()
    this.applyZoom()
    this.input.mouse?.disableContextMenu()
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT', false) as Record<string, Phaser.Input.Keyboard.Key>

    // Dotyk: druhý prst pro zoom dvěma prsty (Phaser má v základu jen myš a jeden dotyk).
    this.input.addPointer(1)
    const p1 = this.input.pointer1, p2 = this.input.pointer2
    const tileOf = (p: Phaser.Input.Pointer): [number, number] => pixelToHex(...this.worldOf(p))
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      clearTimeout(this.hold)
      if (p1.isDown && p2.isDown) { this.dragging = true; this.pinch = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y); return }
      this.dragging = false
      this.dragStart = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY }
      // Dlouhý stisk prstem nahrazuje pravé tlačítko myši.
      if (p.wasTouch) this.hold = window.setTimeout(() => {
        if (this.dragging || !p.isDown || !this.host?.state) return
        this.dragging = true
        this.armed = [-1, -1]
        const [x, y] = tileOf(p)
        if (inMap(this.host.state, x, y)) this.host.onTileClick(x, y, true, false)
      }, 450)
    })
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p1.isDown && p2.isDown) {
        // Zoom má celé stupně: krok přijde, když se rozteč prstů změní zhruba o 40 %.
        const d = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y), k = d / (this.pinch || d)
        if (k > 1.4 || k < 0.7) { this.pinch = d; this.zoomBy(k > 1 ? 1 : -1, p1) }
        return
      }
      if (p.isDown && !p.rightButtonDown()) {
        const dx = p.x - this.dragStart.x, dy = p.y - this.dragStart.y
        if (!this.dragging && Math.hypot(dx, dy) > 6 * this.dpr) { this.dragging = true; clearTimeout(this.hold) }
        // Po dlouhém stisku je `dragging` jen zámek proti kliknutí – mapou hýbe až skutečný tah prstem.
        if (this.dragging && Math.hypot(dx, dy) > 6 * this.dpr) {
          { const [wx, wy] = this.panBy(dx, dy); cam.setScroll(this.dragStart.sx - wx / cam.zoom, this.dragStart.sy - wy / cam.zoom) }
          this.clampCamera()
          this.host.onCameraMove()
        }
      }
      this.updateHover(p)
    })
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      clearTimeout(this.hold)
      // Po zoomu dvěma prsty zbylý prst mapu posouvá dál od místa, kde právě je, a po zvednutí nekliká.
      const rest = p1.isDown ? p1 : p2.isDown ? p2 : null
      if (rest) { this.dragStart = { x: rest.x, y: rest.y, sx: cam.scrollX, sy: cam.scrollY }; return }
      if (this.dragging) { this.dragging = false; return }
      if (!this.host?.state) return
      const [x, y] = tileOf(p)
      if (!inMap(this.host.state, x, y)) return
      if (p.wasTouch) {
        // Prst nemá kurzor: první klepnutí ukáže, co se stane (cesta, odhad boje), druhé na stejné pole to provede.
        // Výběr vlastní jednotky či sídla nic nestojí, ten jde hned.
        const again = this.armed[0] === x && this.armed[1] === y
        this.updateHover(p)
        this.armed = [-1, -1]
        if (!again && this.cursorKind && this.cursorKind !== 'select' && this.cursorKind !== 'swap') { this.armed = [x, y]; return }
      }
      this.host.onTileClick(x, y, p.button === 2, !!(p.event as MouseEvent | undefined)?.shiftKey)
    })
    this.input.on('wheel', (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      this.zoomAcc += dy
      if (Math.abs(this.zoomAcc) < 60) return
      const dir = this.zoomAcc > 0 ? -1 : 1
      this.zoomAcc = 0
      this.zoomBy(dir, p)
    })
    // Střed záběru leží ve světě na scroll + půlka kamery, takže by se změnou okna ujel o půlku rozdílu (po zmenšení okna
    // na půlku až mimo mapu); scroll se proto posune proti tomu a střed zůstane na místě.
    this.scale.on('resize', (_g: unknown, base: Phaser.Structs.Size, _d: unknown, pw: number, ph: number) => {
      const cam = this.cameras.main
      this.fitCamera() // kameru s přesahem (leporelo) Phaser sám nezvětší a `clampCamera` by počítal se starou šířkou
      cam.setScroll(cam.scrollX - (base.width - pw) / 2, cam.scrollY - (base.height - ph) / 2)
      this.clampCamera(); this.host?.onCameraMove()
    })
    this.ready = true
    this.events.emit('ready')
  }

  private defaultZoom(): number { return window.innerWidth >= 1200 && window.innerHeight >= 700 ? 3 : 2 }

  zoomBy(dir: number, p?: Phaser.Input.Pointer): void {
    const cam = this.cameras.main
    // Na velkém monitoru jde přiblížit víc (pole má při největším přiblížení zabrat zhruba stejný díl okna jako na běžném).
    const z = Phaser.Math.Clamp(this.z + dir, 1, Math.max(5, Math.ceil(window.innerWidth / 420)))
    if (z === this.z) return
    const [wx, wy] = p ? this.worldOf(p) : [cam.midPoint.x, cam.midPoint.y]
    const px = p ? p.x : this.scale.width / 2, py = p ? p.y : this.scale.height / 2
    this.z = z
    this.applyZoom()
    // Bod pod kurzorem zůstane na místě.
    cam.centerOn(wx - (px - this.scale.width / 2) / cam.zoom, wy - (py - this.scale.height / 2) / cam.zoom)
    this.clampCamera()
    this.host.onCameraMove()
  }

  private clampCamera(): void {
    const s = this.host?.state
    if (!s) return
    const cam = this.cameras.main
    const w = s.W * TILE_W + 16, h = s.H * ROW_H + 8
    const vw = cam.width / cam.zoom, vh = cam.height / cam.zoom
    // Střed se počítá ze scrollu: cam.midPoint se obnovuje až při vykreslení a po setScroll by vracel starou polohu.
    const mx = cam.scrollX + cam.width / 2, my = cam.scrollY + cam.height / 2
    // Střed záběru smí kamkoli na mapu (kousek od kraje), aby šlo vycentrovat i pole u okraje
    // a při oddálení, kdy se mapa skoro vejde do okna. Za okrajem mapy je pak vidět prázdno.
    const mxm = Math.min(w / 2, 48), mym = Math.min(h / 2, 36)
    void vw; void vh
    const cx = Phaser.Math.Clamp(mx, mxm, w - mxm)
    const cy = Phaser.Math.Clamp(my, mym, h - mym)
    cam.centerOn(cx, cy)
  }

  private panV: [number, number] = [0, 0]
  update(_t: number, dt: number): void {
    if (!this.host?.state) return
    this.ambient(dt)
    if (this.shot) this.drawShot(dt)
    if (this.ready) moveWalkers(this, dt)
    if (!this.calm && this.shimmer.length) {
      this.shimmer[0].tilePositionX += dt * 0.006; this.shimmer[0].tilePositionY += dt * 0.0022
      this.shimmer[1].tilePositionX -= dt * 0.0035; this.shimmer[1].tilePositionY += dt * 0.0014
    }
    const k = this.keys
    const cam = this.cameras.main
    let dx = 0, dy = 0
    const typing = document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
    if (!typing) {
      if (k.A.isDown || k.LEFT.isDown) dx -= 1
      if (k.D.isDown || k.RIGHT.isDown) dx += 1
      if (k.W.isDown || k.UP.isDown) dy -= 1
      if (k.S.isDown || k.DOWN.isDown) dy += 1
    }
    // Posun klávesami se rozjíždí a dojíždí (asi desetina vteřiny), skok na plnou rychlost a zpět působil trhaně.
    const ease = Math.min(1, dt / 90), pv = this.panV
    pv[0] += (dx - pv[0]) * ease; pv[1] += (dy - pv[1]) * ease
    if (!dx && !dy && Math.abs(pv[0]) + Math.abs(pv[1]) < 0.02) pv[0] = pv[1] = 0
    if (pv[0] || pv[1]) {
      const sp = (520 / this.z) * (Math.min(dt, 50) / 1000)
      const [wx, wy] = this.panBy(pv[0], pv[1])
      cam.setScroll(cam.scrollX + wx * sp, cam.scrollY + wy * sp)
      this.clampCamera()
      this.host.onCameraMove()
    }
  }

  private updateHover(p: Phaser.Input.Pointer): void {
    const s = this.host?.state
    if (!s) return
    const [x, y] = pixelToHex(...this.worldOf(p))
    if (x === this.lastHover[0] && y === this.lastHover[1]) return
    this.lastHover = [x, y]
    if (inMap(s, x, y)) {
      this.cursor.setVisible(true).setPosition(x * TILE_W + (y & 1) * 16, y * ROW_H)
      this.host.onHover(x, y)
    } else {
      this.cursor.setVisible(false)
      this.host.onHover(-1, -1)
    }
  }

  private cursorKind: CursorKind = ''
  /** Kurzor myši nad mapou podle toho, co kliknutí udělá. */
  setCursor(kind: CursorKind): void {
    this.cursorKind = kind
    // Nejdřív základní podoba; jemnou prohlížeč přijme, jen když ji umí (jinak druhé přiřazení ignoruje).
    const [plain, fine] = cursorCss(kind, () => this.setCursor(this.cursorKind)).split('|')
    this.game.canvas.style.cursor = plain
    if (this.fine) this.game.canvas.style.cursor = fine
  }

  // ------------------------------------------------------------ kamera

  centerOn(x: number, y: number, smooth = true): void {
    const [cx, cy] = hexCenter(x, y)
    const cam = this.cameras.main
    if (smooth) cam.pan(cx, cy, 260, 'Sine.easeInOut', true, (_c, prog) => { this.host.onCameraMove(); if (prog === 1) { this.clampCamera(); this.host.onCameraMove() } })
    else { cam.centerOn(cx, cy); this.clampCamera(); this.host.onCameraMove() }
  }

  /** Ukazatel zdraví nad jednotkou; zdravá jednotka ho nemá. */
  private showHp(v: UnitView, hp: number): void {
    const hurt = hp < 100
    v.bar.setVisible(hurt); v.barBg.setVisible(hurt)
    if (!hurt) return
    v.bar.width = Math.max(1, Math.round(14 * hp / 100))
    v.bar.fillColor = hp > 60 ? 0x5fd35f : hp > 30 ? 0xf2c230 : 0xe0453d
  }
  /** Jednotka dostala ránu: ukazatel nad ní i panel jednotky ukážou nové životy hned, ne až po skončení animací. */
  private hitHp(id: number | undefined, hp: number | undefined): void {
    if (id === undefined || hp === undefined || hp < 0) return
    const v = this.units.get(id)
    if (v) this.showHp(v, hp)
    this.host.onUnitHit?.(id, hp)
  }

  /** Krátké zablikání rámu na poli, aby bylo vidět, kam mapa skočila. */
  ping(x: number, y: number): void {
    const ring = this.pic(x * TILE_W + (y & 1) * 16 + 16, y * ROW_H + 16, A, 'hex_worked').setTint(0xffffff).setDepth(D_FOG + 6).setAlpha(0)
    // (jemný obrázek má základní měřítko 0,5)
    const rs = ring.scale; ring.setScale(rs * 1.9)
    this.tweens.add({ targets: ring, scale: rs, alpha: 1, duration: 320, ease: 'Quad.easeOut', onComplete: () => { this.tweens.add({ targets: ring, alpha: 0.15, duration: 260, yoyo: true, repeat: 2, onComplete: () => ring.destroy() }) } })
  }

  /** Je pole pohodlně v záběru? */
  inView(x: number, y: number, margin = 48): boolean {
    const [cx, cy] = hexCenter(x, y)
    const v = this.viewRect, [u, w] = this.srcOf(cx, cy)
    const mu = margin / this.z / v.width, mw = margin / this.z / v.height
    return u > mu && u < 1 - mu && w > mw * 1.6 && w < 1 - mw * 2.4
  }

  /** Bod světa → bod okna (pro rozhraní, ne plátna). `dy` posune výsledek svisle až na obrazovce (v bodech světa), takže popisek drží pod či nad věcí i na nakloněné a otočené desce. */
  worldToScreen(wx: number, wy: number, dy = 0): [number, number] {
    const v = this.viewRect, src = this.srcOf(wx, wy)
    const [x, y] = toScreen(...src, this.tilt)
    return [x * v.width * this.z, y * v.height * this.z + dy * this.z * rowMag(src[1], this.tilt)]
  }

  get zoom(): number { return this.z }
  /** Viditelný výřez světa spočítaný přímo ze scrollu a zoomu (cam.worldView se obnovuje až při vykreslení a hned po posunu či zoomu je zastaralý). */
  get viewRect(): Phaser.Geom.Rectangle {
    const cam = this.cameras.main
    const w = this.scale.width / cam.zoom, h = this.scale.height / cam.zoom // kamera může v leporelu přesahovat obrazovku
    return new Phaser.Geom.Rectangle(cam.scrollX + cam.width / 2 - w / 2, cam.scrollY + cam.height / 2 - h / 2, w, h)
  }

  // ------------------------------------------------------------ stavba mapy

  /** Zahodí vše a připraví scénu na novou hru. */
  /** Zruší obrázek jednotky i s tím, co na něm běží donekonečna (Phaser tweeny zničených objektů sám neuklízí). */
  private dropView(v: UnitView): void {
    this.tweens.killTweensOf([v.promo, v.foe, ...(v.zzz ?? [])].filter(o => !!o))
    v.nap?.remove(); v.work?.stop(); v.c.destroy()
  }

  /** Pořadí hry na scéně: `reset()` ho zvedne a rozehraná animace minulé hry podle něj skončí. */
  private gen = 0

  reset(): void {
    this.gen++
    // Svět se mohl změnit (lidé ↔ zvířata): doplní se přebarvené snímky, které ještě chybějí.
    addNationFrames(this.textures, A)
    if (!this.ready) return
    for (const a of this.tileStatic) a?.forEach(o => o.destroy())
    for (const a of this.tileDyn) a?.forEach(o => o.destroy())
    for (const f of this.fog) f?.destroy()
    for (const f of this.dim) f?.destroy()
    for (const b of this.borders) b.destroy()
    for (const c of this.corpses) c.im.destroy()
    this.corpses = []; this.killers.clear()
    for (const u of this.units.values()) this.dropView(u)
    this.clearMarks()
    const n = this.host.state.W * this.host.state.H
    this.tileStatic = new Array(n).fill(null)
    this.tileDyn = Array.from({ length: n }, () => [])
    this.tileSig = new Array(n).fill('')
    this.fog = new Array(n).fill(null)
    this.dim = new Array(n).fill(null)
    this.borders = []
    this.borderSig = ''
    this.units.clear()
    this.swaying.clear(); this.flags.clear(); this.deer.clear(); this.fish.clear(); this.wheat.clear(); this.snowing.clear()
    this.riverEdges = []
    for (const a of this.soft) a?.forEach(o => o.destroy())
    this.soft = Array.from({ length: n }, () => [])
    this.softSig = new Array(n).fill('')
    this.findDeep()
    this.season = seasonOf(this.host.state)
    this.paintGround()
    this.placeClouds()
    this.selRing.setVisible(false)
    this.z = this.defaultZoom()
    this.applyZoom()
    this.syncAll()
  }

  private tilePos(i: number): [number, number, number, number] {
    const s = this.host.state
    const x = i % s.W, y = (i / s.W) | 0
    return [x, y, x * TILE_W + (y & 1) * 16, y * ROW_H]
  }

  /** Hlubina = oceán, který má do vzdálenosti dvou polí zase jen oceán. */
  private findDeep(): void {
    const s = this.host.state
    this.deep = new Uint8Array(s.W * s.H)
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      if (s.tiles[idx(s, x, y)].t !== 'ocean') continue
      let far = true
      for (let dy = -2; dy <= 2 && far; dy++) for (let dx = -3; dx <= 3; dx++) {
        const nx = x + dx, ny = y + dy
        if (!inMap(s, nx, ny) || hexDist(x, y, nx, ny) > 2) continue
        if (s.tiles[idx(s, nx, ny)].t !== 'ocean') { far = false; break }
      }
      if (far) this.deep[idx(s, x, y)] = 1
    }
  }

  /** Namaluje povrch pevniny do jedné textury přes celou mapu. */
  private paintGround(): void {
    // Stejná mapa (například při střídání hráčů u jednoho počítače) se nemaluje znovu.
    const st = this.host.state
    // Dvojnásobná hustota jen tam, kde se textura vejde do limitu grafické karty.
    const max = (this.renderer as { getMaxTextureSize?: () => number }).getMaxTextureSize?.() ?? 4096
    const S = this.fine && (st.W * TILE_W + 16) * 2 <= max && (st.H * ROW_H + 8) * 2 <= max ? 2 : 1
    const season = seasonOf(st)
    const sig = `${S}${this.fine ? 'f' : ''}:${season ?? ''}:${st.W}x${st.H}:${st.tiles.map(t => t.t[0] + t.variant).join('')}`
    if (sig === this.groundSig && this.ground?.active) { this.syncGrid(); return }
    // Změna ročního období na stejné mapě: stará krajina se do nové plynule rozplyne.
    const fade = this.ground?.active && sig.replace(/:[a-z]*:/, '::') === this.groundSig.replace(/:[a-z]*:/, '::') && !this.calm
    if (fade) this.fadeGround()
    this.groundSig = sig
    this.groundScale = S
    for (const o of [this.ground, this.surf, this.sea, this.lightLayer, this.depthLayer, ...this.shimmer, ...this.coast]) o?.destroy()
    this.coast = []
    this.shimmer = []
    if (this.anims.exists('surf')) this.anims.remove('surf')
    for (const key of ['ground', 'sea', 'light', 'depth', 'surf0', 'surf1', 'surf2', 'surf3', 'surfSolid']) if (this.textures.exists(key)) this.textures.remove(key)
    // Malovaná grafika: příboj a led ve stejné hustotě jako krajina (jinak bod na bod jako hrubá voda pod nimi).
    const Q = GEMINI ? S : 1
    const art = paintGround(st, this.deep, S, season, Q)
    const put = (key: string, img: ImageData, smooth = false) => {
      const tex = this.textures.createCanvas(key, img.width, img.height)!
      tex.getContext().putImageData(img, 0, 0)
      tex.refresh()
      if (smooth) tex.setFilter(Phaser.Textures.FilterMode.LINEAR)
    }
    put('ground', art.ground)
    put('sea', art.sea)
    art.shore.forEach((img, f) => put(`surf${f}`, img))
    {
      // silueta pláže pro bok břehu v leporelu: jen souvislý plný písek a pěna, osamělé vlnky a průsvitná mělčina by dělaly tečkovaný pruh
      const src = art.shore[0], sw = src.width, sh = src.height, a = src.data, solid = new ImageData(sw, sh), o = new Uint32Array(solid.data.buffer)
      const full = (x: number, y: number) => x >= 0 && y >= 0 && x < sw && y < sh && a[(y * sw + x) * 4 + 3] === 255
      for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
        if (!full(x, y)) continue
        let n = 0
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (full(x + dx, y + dy)) n++
        if (n >= 6) o[y * sw + x] = 0xffffffff
      }
      put('surfSolid', solid)
    }
    // Odspodu: podklad moře (−40), animovaná vodní pole (−30), hloubka moře (−25), krajina (−20), příboj (−19), světlo (−18).
    this.sea = this.add.image(0, 0, 'sea').setOrigin(0, 0).setDepth(-40)
    // Zimní moře: šedý závoj nad vodou (pod krajinou a ledem) ubere letní sytost, aby otevřená voda ladila se sněhem.
    this.seaVeil?.destroy()
    this.seaVeil = season === 'winter' ? this.add.rectangle(0, 0, this.sea.width, this.sea.height, 0x7c8ea6, 0.34).setOrigin(0, 0).setDepth(-24.5) : undefined
    this.makeBoard(this.sea.width, this.sea.height)
    this.ground = this.add.image(0, 0, 'ground').setOrigin(0, 0).setScale(1 / S).setDepth(-20)
    // Leporelo: země je vrstva lepenky položená na vodě – pod ní stín na hladině a hnědý bok vrstvy (posouvá je `standAll`).
    // Pláž a pěna jsou v kresbě příboje, proto má bok i stín druhou kopii z ní: bez ní by bok zmizel pod pískem.
    this.coast = ([[0x0a1024, 0.4, -20.6, 'ground'], [0x4a3524, 1, -20.4, 'ground'], [0x0a1024, 0.4, -20.5, 'surfSolid'], [0x4a3524, 1, -20.3, 'surfSolid']] as [number, number, number, string][]).map(([tint, alpha, depth, key]) =>
      this.add.image(0, 0, key).setOrigin(0, 0).setScale(key === 'ground' ? 1 / S : 1 / Q).setDepth(depth).setTintMode(Phaser.TintModes.FILL).setTint(tint).setAlpha(alpha).setVisible(false))
    this.groundFilter()
    this.anims.create({ key: 'surf', frames: [0, 1, 2, 3].map(f => ({ key: `surf${f}` })), frameRate: 2.5, repeat: -1 })
    this.surf = this.add.sprite(0, 0, 'surf0').setOrigin(0, 0).setScale(1 / Q).setDepth(-19)
    if (!this.calm) this.surf.play('surf')
    if (this.fine) {
      put('light', art.light, true)
      put('depth', art.depth, true)
      this.depthLayer = this.add.image(0, 0, 'depth').setOrigin(0, 0).setScale(4).setDepth(-25)
      this.lightLayer = this.add.image(0, 0, 'light').setOrigin(0, 0).setScale(4).setDepth(-18)
      // Vlnění: nad vodou, pod krajinou, takže je vidět jen na moři.
      const w = st.W * TILE_W + 16, h = st.H * ROW_H + 8
      this.shimmer = [0, 1].map(k => this.add.tileSprite(0, 0, w, h, 'waves').setOrigin(0, 0).setDepth(-24 + k * 0.1).setAlpha(k ? 0.1 : 0.14).setTileScale(k ? 1.6 : 1, k ? 1.3 : 1).setBlendMode(Phaser.BlendModes.ADD))
    }
    this.syncGrid()
  }

  /** Otisk dosavadní krajiny (souš i příboj), který nad nově namalovanou během chvíle vybledne. */
  private fadeGround(): void {
    const src = this.textures.get('ground').getSourceImage() as HTMLCanvasElement
    const surf = this.textures.exists('surf0') ? this.textures.get('surf0').getSourceImage() as HTMLCanvasElement : null
    const key = `groundOld${++this.fadeN}`
    const tex = this.textures.createCanvas(key, src.width, src.height)!
    const ctx = tex.getContext()
    ctx.imageSmoothingEnabled = false
    if (surf) ctx.drawImage(surf, 0, 0, src.width, src.height)
    ctx.drawImage(src, 0, 0)
    tex.refresh()
    const img = this.add.image(0, 0, key).setOrigin(0, 0).setScale(1 / this.groundScale).setDepth(-18.5)
    this.tweens.add({ targets: img, alpha: 0, duration: 1600, ease: 'Sine.easeInOut', onComplete: () => { img.destroy(); this.textures.remove(key) } })
  }
  private fadeN = 0
  private seaVeil?: Phaser.GameObjects.Rectangle

  /** Roční období, ve kterém je mapa právě nakreslená (jen zvířecí svět). */
  season: SeasonId | null = null
  /** Textura, ze které se snímek kreslí: v jiném období než v létě má řada obrázků sezónní podobu (viz seasonArt.ts). */
  private sk(frame: string): string { return seasonKey(this, A, this.season, frame) }

  /** Podoba vodního pole: vzdálený oceán je hlubina. */
  private waterLook(x: number, y: number): string {
    const s = this.host.state
    const i = idx(s, x, y)
    return s.tiles[i].t === 'ocean' && this.deep[i] ? 'deep' : s.tiles[i].t
  }

  /** Kolik podob obrázku `<prefix>1…N` je v atlasu (hory, pahorky). */
  private variantN = new Map<string, number>()
  private variants(prefix: string): number {
    let n = this.variantN.get(prefix)
    if (n === undefined) { n = 0; while (this.textures.get(A).has(`${prefix}${n + 1}`)) n++; this.variantN.set(prefix, n = Math.max(1, n)) }
    return n
  }

  private buildStatic(i: number): void {
    const s = this.host.state
    const t = s.tiles[i]
    const [x, y, px, py] = this.tilePos(i)
    const objs: Phaser.GameObjects.GameObject[] = []
    const d = y * 10
    const water = !TERRAIN[t.t].land
    // Souš je namalovaná v souvislém povrchu; pole přidává jen vodu (pod něj), hory a řeky.
    if (water) {
      const look = this.waterLook(x, y)
      // pokusná kresba má hladinu v jemnosti klipů a v osmi snímcích (`h4_t_…`, scripts/gemini-atlas.mjs)
      const w4 = this.fine && this.textures.get(A).has(`h4_t_${look}_0`)
      const sp = this.add.sprite(px, py, A, `${w4 ? 'h4_' : ''}t_${look}_0`).setOrigin(0, 0).setDepth(-30)
      if (w4) {
        if (!this.anims.exists(`${look}4`)) this.anims.create({ key: `${look}4`, frames: this.anims.generateFrameNames(A, { prefix: `h4_t_${look}_`, start: 0, end: 7 }), frameRate: 4, repeat: -1 })
        sp.setScale(this.fs('h4_')).play({ key: `${look}4`, startFrame: (x * 3 + y * 5) % 8 })
      } else sp.play({ key: look, startFrame: (x + y * 2) % 4 })
      objs.push(sp)
      for (let dir = 0; dir < 6; dir++) {
        const [nx, ny] = neighborXY(x, y, dir)
        if (!inMap(s, nx, ny) || TERRAIN[s.tiles[idx(s, nx, ny)].t].land) continue
        // Mělčí voda souseda přerůstá přes hranu sem.
        const other = this.waterLook(nx, ny)
        if (WATER_RANK[other] > WATER_RANK[look]) objs.push(this.pic(px, py, A, `blend_${other}_${look}_${dir}`).setOrigin(0, 0).setDepth(-29))
      }
    } else if (t.t === 'mountain') {
      // Podobu, drobný posun a tím i obrys hřebene volí pole samo (vždy stejně), aby pohoří nestálo v řadách jako hřeben.
      // Zrcadlit nejde – světlo by přišlo zprava; místo toho je podob víc.
      const mv = 1 + Math.floor(hash01(x, y, 31 + t.variant) * this.variants('f_mountain_'))
      // V zimě má masiv vlastní kresbu (`_s`): sníh na osvětlených stěnách, stinná strana zůstává skála.
      const ms = this.season === 'winter' && this.textures.get(A).has(`f_mountain_${mv}_s`) ? '_s' : ''
      const [mf, msc] = this.fine2(`fh_mountain_${mv}${ms}`, `f_mountain_${mv}${ms}`), hd = msc !== 1
      // Sousedé: voda (hora se od břehu odtáhne, ať nepřečnívá přes písek a hladinu) a další hory (spojí je sedlo).
      const wet: boolean[] = [], rock: boolean[] = []
      for (let dir = 0; dir < 6; dir++) { const [nx, ny] = neighborXY(x, y, dir); const nt = inMap(s, nx, ny) ? s.tiles[idx(s, nx, ny)].t : ''; wet.push(nt !== '' && !TERRAIN[nt].land); rock.push(nt === 'mountain') }
      const jx = wet[0] ? -3 : wet[3] ? 3 : Math.round((hash01(x, y, 32) - 0.5) * 6)
      const jy = wet[1] || wet[2] ? -5 : Math.round((hash01(x, y, 33) - 0.5) * 4)
      objs.push(this.add.image(px + jx, py - 16 + jy, this.sk(mf), mf).setOrigin(0, 0).setScale(msc).setDepth(d + 3))
      // Sedlo na společné hraně se sousední horou (kreslí ho jen jedno z obou polí: směry V, JV, JZ). Východní leží za oběma
      // vrcholy, šikmá mezi řadami: před horou nahoře, za horou dole.
      for (let dir = 0; dir < 3; dir++) if (rock[dir]) {
        const ln = `_mountain_1${dir}${Math.floor(hash01(x, y, 37 + dir) * 2)}${ms}`, [lf, lsc] = hd ? this.fine2(`fh${ln}`, `f${ln}`) : [`f${ln}`, 1]
        if (!this.textures.get(A).has(lf)) continue
        const m = [[32, 16], [24, 28], [8, 28]][dir]
        objs.push(this.add.image(px + m[0] - 16, py + m[1] - 26, this.sk(lf), lf).setOrigin(0, 0).setScale(lsc).setDepth(d + (dir ? 8 : 2.95)))
      }
    } else if (t.t === 'hills') {
      // Pahorky: kopule se stínem, aby pahorkatina byla poznat i pod jednotkou a lesem.
      // Podobu volí pole samo; zrcadlit nejde (kopec má osvětlený levý bok), proto je podob víc.
      const hv = 1 + Math.floor(hash01(x, y, 34 + t.variant) * this.variants('f_hills_'))
      // V zimě jsou kopce zasněžené (`_s`), jinak by z bílé země trčely zelené.
      const hs = this.season === 'winter' && this.textures.get(A).has(`f_hills_${hv}_s`) ? '_s' : ''
      const [hf, hsc] = this.fine2(`fh_hills_${hv}${hs}`, `f_hills_${hv}${hs}`)
      const jx = Math.round((hash01(x, y, 35) - 0.5) * 4), jy = Math.round((hash01(x, y, 36) - 0.5) * 3)
      objs.push(this.add.image(px + jx, py + jy, this.sk(hf), hf).setOrigin(0, 0).setScale(hsc).setDepth(d + 1))
    }
    // Řeky vedou po hranách pole; kreslí se nad hranicemi rodů.
    if (t.river) for (let dir = 0; dir < 6; dir++) if (t.river & (1 << dir)) {
      const [rf, rsc] = this.fine2(`riverh_${dir}`, `river_${dir}`)
      objs.push(this.add.image(px, py, this.sk(rf), rf).setOrigin(0, 0).setScale(rsc).setDepth(d + 2.5))
      const e = EDGE_ENDS[dir]
      this.riverEdges.push([px + e[0], py + e[1], px + e[2], py + e[3], d + 2.6])
    }
    this.tileStatic[i] = objs
  }

  /**
   * Měkký okraj neznáma a zastínění: z pole, které hráč nezná nebo právě nevidí, přesahuje přes hranu
   * roztřepený pruh do sousedního pole, takže okraj viditelného světa nekopíruje přesně hexy.
   */
  private syncSoft(i: number): void {
    const s = this.host.state
    const me = s.players[this.host.me]
    const [x, y, px, py] = this.tilePos(i)
    let sig = ''
    for (let dir = 0; dir < 6; dir++) {
      const [nx, ny] = neighborXY(x, y, dir)
      const ni = inMap(s, nx, ny) ? idx(s, nx, ny) : -1
      sig += ni < 0 ? '0' : !me.explored[ni] ? 'f' : me.visible[i] && !me.visible[ni] ? 'd' : '0'
    }
    if (sig === this.softSig[i]) return
    this.softSig[i] = sig
    for (const o of this.soft[i]) o.destroy()
    const objs: Phaser.GameObjects.Image[] = []
    for (let dir = 0; dir < 6; dir++) {
      if (sig[dir] === '0') continue
      const img = this.pic(px, py, A, `soft_${dir}`).setOrigin(0, 0)
      if (sig[dir] === 'f') img.setTint(0x161c3a).setDepth(D_FOG + 1)
      else img.setTint(0x0a1024).setAlpha(0.5).setDepth(D_FOG)
      objs.push(img)
    }
    this.soft[i] = objs
  }

  private syncTile(i: number): void {
    const s = this.host.state
    const me = s.players[this.host.me]
    const t = s.tiles[i]
    const [x, y, px, py] = this.tilePos(i)
    const city = s.cities.find(c => c.x === x && c.y === y)
    const size = city ? (city.pop < 4 ? 1 : city.pop < 8 ? 2 : 3) : 0
    const res = t.res && resourceVisible(me, t.res) ? t.res : ''
    const wonder = this.wonderTile === i
    // Div hvozdu na poli (hotový, vypleněný), nebo jeho staveniště.
    const marvel = this.marvelTiles.get(i) ?? ''
    const oak = s.oaks?.find(o => o.tile === i && (o.owner === me.id || !o.known || o.known.includes(me.id))), sling = s.slings?.find(o => o.tile === i)
    const wild = (t.wild ?? 0) >= s.turn
    // Prak s žaludem v kapse: nabitý a rod má dospělý dub.
    const loaded = !!sling && sling.ready <= s.turn && !!s.oaks?.some(o => o.owner === sling.owner && o.stage >= 3)
    let roads = 0, cross = ''
    if (t.road || city) {
      roads = 64
      // Sousedé, ke kterým odsud stezka vede (−1 = nevede).
      const nb: number[] = []
      for (let dir = 0; dir < 6; dir++) { const [nx, ny] = neighborXY(x, y, dir); const ni = inMap(s, nx, ny) ? idx(s, nx, ny) : -1; nb.push(ni >= 0 && hasRoad(s, ni) && (t.road || s.tiles[ni].road) ? ni : -1) }
      for (let dir = 0; dir < 6; dir++) {
        const b = nb[dir]
        if (b < 0) continue
        // Tři navzájem sousedící pole se stezkou by dala trojúhelník (a plocha stezek mříž): spojnice dvou polí se nekreslí,
        // když jsou už spojená přes společného souseda s nižším číslem pole. Pravidlo vidí obě pole stejně a síť nerozpojí.
        const pruned = [nb[(dir + 1) % 6], nb[(dir + 5) % 6]].some(c => c >= 0 && c < i && c < b && (s.tiles[b].road || s.tiles[c].road))
        if (pruned) continue
        roads |= 1 << dir
        // Stezka přes řeku: lávka, kde ji rod umí, jinak brod. Kreslí ji jen jedno z obou polí (směry V, JV, JZ).
        if (dir < 3 && (t.river ?? 0) & (1 << dir)) cross += `${dir}${bridged(s, i, b) ? 'b' : 'f'}`
      }
    }
    const sig = `${roads}${cross}|${t.roadRuin ? 'x' : ''}|${t.forest ? 1 : 0}|${t.imp ?? ''}${t.ruin ? 'x' : ''}|${t.special ?? ''}|${res}|${city ? `${size}:${city.owner}:${city.state?.guard?.join(',') ?? ''}` : ''}|${wonder ? 1 : 0}|${marvel}|${oak ? oak.stage : ''}|${sling ? (loaded ? 'l' : 'e') : ''}|${wild ? 1 : 0}|${t.job && t.jobLeft ? 'j' : ''}`
    if (sig === this.tileSig[i]) return
    this.tileSig[i] = sig
    for (const o of this.tileDyn[i]) o.destroy()
    this.swaying.delete(i)
    this.flags.delete(i)
    this.deer.delete(i)
    this.fish.delete(i)
    this.wheat.delete(i)
    const objs: Phaser.GameObjects.GameObject[] = []
    const d = y * 10
    // Vysoký obrázek pole. `fineFrame` je jeho podoba ve dvojnásobném rozlišení (zmenšená na polovinu), použije se v jemné grafice.
    const tall = (frame: string, dd = 3, fineFrame = '') => {
      const f2 = fineFrame || `h2_${frame}`, f4 = f2.startsWith('h2_') ? f2.replace('h2_', 'h4_') : `h4_${f2}` // h4_: sídla a vylepšení v jemnosti jednotek (pokusná kresba)
      const ff = this.textures.get(A).has(f4) ? f4 : f2
      const hd = this.fine && this.textures.get(A).has(ff)
      const img = this.add.image(px, py - 16, this.sk(hd ? ff : frame), hd ? ff : frame).setOrigin(0, 0).setScale(!hd ? 1 : ff.startsWith('h4_') ? this.fs(ff) : 0.5).setDepth(d + dd)
      objs.push(img); return img
    }
    // Jemná podoba vylepšení má dvě varianty; pole si vybere vždy stejnou.
    // Ohrada podle suroviny: na zvěři lesní (šestiúhelníková, kolouši), jinak luční (kulatá, kozel a ovce).
    const impFine = (imp: string) => `ih_${imp}_${imp.startsWith('pasture') ? (t.res === 'deer' ? 2 : 1) : 1 + Math.floor(hash01(x, y, 90) * 2)}`
    const sway = (frame: string, dd = 3) => { const img = tall(frame, dd); this.swaying.set(i, { imgs: [img], frames: [img.frame.name], camp: frame === 'f_camp', on: false }) }
    if (roads) {
      // Vypleněná cesta zůstává vidět, jen vybledlá.
      // Kus stezky podle toho, kterými hranami z pole vychází (oblouk, výhybka, slepý konec); v sídle jen krátké pahýly k bráně.
      // Na pahorcích je průsvitnější, ať pod ní kopec nezmizí.
      const a = (t.roadRuin ? 0.4 : 1) * (t.t === 'hills' ? 0.8 : 1), m = roads & 63
      if (city) { for (let dir = 0; dir < 6; dir++) if (m & (1 << dir)) objs.push(this.pic(px, py, A, `road_g${dir}`).setOrigin(0, 0).setDepth(d + 1.5).setAlpha(a)) }
      else objs.push(this.pic(px, py, A, `road_m${m}`).setOrigin(0, 0).setDepth(d + 1.5).setAlpha(a))
      // Lávka nebo brod leží na hraně pole nad řekou (řeku souseda o řadu níž kreslí až jeho řada, proto hloubka podle ní).
      for (let k = 0; k < cross.length; k += 2) {
        const dir = +cross[k], m = [[32, 16], [24, 28], [8, 28]][dir]
        objs.push(this.pic(px + m[0], py + m[1], A, `road_${cross[k + 1]}${dir}`).setDepth(d + (dir ? 12.7 : 2.7)))
      }
    }
    if (city) {
      const nation = city.state || (city.throne && city.owner === barbId(s)) ? 'free' : s.players[city.owner].nation
      // Jemná grafika: město stojí na vyšlapané hlíně a vrhá měkký stín, aby do krajiny patřilo.
      if (this.fine) {
        objs.push(this.blob(px + 16, py + 22, 46 + size * 4, 30 + size * 2, this.season === 'winter' ? 0x8496b8 : 0xb99a64, this.season === 'winter' ? 0.55 : 0.75, d + 0.3))
        objs.push(this.blob(px + 22, py + 25, 40 + size * 4, 22 + size * 2, 0x0a1024, 0.3, d + 0.35))
      }
      // Každý rod staví po svém (hradiště, sklepení, hnízdo, veverčí pařez, krysí smetiště…).
      // V zimě má sídlo druhu vlastní zimní kresbu (`wkcity_…`: sníh, led, holé stromy).
      const cb0 = cityBase(size, nation)
      const cb = this.season === 'winter' && cb0.startsWith('kcity_') && this.textures.get(A).has(`w${cb0}_${nation}`) ? `w${cb0}` : cb0
      const cityImg = tall(`${cb}_${nation}`, 4, `h2_${cb}_${nation}`)
      this.flags.set(i, { img: cityImg, frame: cityImg.frame.name, on: false })
      // Posádka svobodného kmene: bývalí nájezdníci z brlohu stojí na stráži před městem (nejvýš dva, nejsilnější vlevo).
      ;(city.state?.guard ?? []).slice(0, 2).forEach((type, k) => {
        const frame = this.unitFrame(type, 'free')
        if (!this.textures.get(A).has(frame)) return
        // V plné velikosti jako jednotky kolem (dřív zmenšené na 80 %, tedy s jinak velkými body), proto stojí dál od středu.
        objs.push(this.pic(px + (k ? 33 : -1), py + (k ? 24 : 23), A, frame).setScale(this.unitScale(frame)).setFlipX(!k).setDepth(d + 4.6))
      })
    } else {
      // Vypleněné vylepšení je ztmavlé a kouří se z něj.
      const ruined = (img: Phaser.GameObjects.Image) => { if (t.ruin) img.setTint(0x6a5a55) }
      // Zimní podoba kreslená ručně (`<jméno>_winter`), pokud ji obrázek má: pole, ohrada, obilí, Doubrava.
      const wn = (name: string) => this.season === 'winter' && this.textures.get(A).has(`${name}_winter`) ? `${name}_winter` : name
      if (t.imp === 'farm') { const f = wn('i_farm').slice(2); ruined(tall(`i_${f}`, 2, impFine(f))) }
      // Slunečnice mají pro každé roční období vlastní kresbu: klíčky, žlutý lán, suché stonky, holé brázdy.
      if (t.imp === 'sunflower') { const sf = `sunflower${this.season && this.season !== 'summer' ? `_${this.season}` : ''}`; ruined(tall(`i_${sf}`, 2, impFine(sf))) }
      // Starý dub stojí na mýtině: běžný les se pod ním nekreslí.
      if (t.forest && !oak) this.plantForest(i, objs)
      if (res === 'deer') {
        // Jelen je samostatný obrázek: pase se a přechází (viz ambient).
        const img = this.pic(px + 9.5, py + 19, A, this.an('an_deer')).setScale(this.anScale()).setDepth(d + 4).setFlipX((x * 7 + y * 3) % 2 === 0)
        objs.push(img); this.deer.set(i, { img, home: px + 9.5, busy: 0 })
      } else if (res === 'fish' && isIce(s, t)) {
        // Pod ledem ryby neskáčou: zbyde vysekaná díra.
        objs.push(this.pic(px + 9.5, py + 19, A, this.an('an_icehole')).setScale(this.anScale()).setDepth(d + 4))
      } else if (res === 'fish') {
        // Ryba je samostatný obrázek nad čeřící se hladinou: občas vyskočí (viz ambient).
        const water = this.pic(px + 9.5, py + 19, A, this.an('an_ripple')).setScale(this.anScale()).setDepth(d + 4)
        const img = this.pic(px + 9.5, py + 19, A, this.an('an_fish')).setScale(this.anScale()).setDepth(d + 4)
        objs.push(water, img); this.fish.set(i, { img, water, busy: 0 })
      } else if (res === 'wheat' && this.season !== 'winter') {
        // Klasy se v poryvech větru naklánějí (viz ambient).
        const img = this.pic(px, py, A, this.an('r_wheat')).setOrigin(0, 0).setScale(this.anScale()).setDepth(d + 4)
        objs.push(img); this.wheat.set(i, { img, on: false })
      } else if (res) {
        // Ve zvířecím světě má surovina vlastní kresbu, pokud ji má (Doubrava místo žaludů).
        const rb = `r_${res}_b`, rf = wn(this.textures.get(A).has(rb) ? rb : `r_${res}`)
        objs.push(this.pic(px, py, A, this.an(rf)).setOrigin(0, 0).setScale(this.anScale()).setDepth(d + 4))
      }
      if (t.imp && t.imp !== 'farm' && t.imp !== 'sunflower') { if (this.fine) objs.push(this.blob(px + 20, py + 25, 30, 16, 0x0a1024, 0.28, d + 0.35)); const f = wn(`i_${t.imp}`).slice(2); ruined(tall(`i_${f}`, 4, impFine(f))) }
      if (t.imp && t.ruin) tall('i_ruin', 4.5)
      // Rozdělaná práce hrabáčů zůstává na poli vidět, i když od ní odešli.
      if (t.job && t.jobLeft) tall('i_job', 4.6)
      if (t.special === 'ruins') tall('f_ruins', 4)
      if (t.special === 'hut') tall('f_hut', 4)
      if (t.special === 'camp') sway('f_camp', 4)
      if (wonder) tall('f_wonder', 5)
      if (marvel) {
        // Staveniště, hotový div, vypleněný div (ztmavený, se značkou vyplenění). Bez vlastní kresby zaskočí obecný div.
        const [mid, state] = marvel.split(':'), fr = state === 's' ? 'f_m_site' : `f_m_${mid}`
        if (this.fine) objs.push(this.blob(px + 20, py + 26, 34, 16, 0x0a1024, 0.28, d + 0.35))
        const img = tall(this.textures.get(A).has(fr) ? fr : 'f_wonder', 4.3)
        if (state === 'r') { img.setTint(0x8a8a9a); tall('i_ruin', 4.6) }
      }
      // Zdivočelý hvozd po dopadu žaludu, žaludový prak a Starý dub (dospělý přesahuje pole, proto má vlastní umístění).
      if (wild) tall(`f_wild_${1 + Math.floor(hash01(x, y, 91) * 2)}`, 3.6)
      if (sling) { if (this.fine) objs.push(this.blob(px + 20, py + 26, 34, 16, 0x0a1024, 0.28, d + 0.35)); tall(loaded ? 'f_sling' : 'f_sling_0', 4.1) }
      if (oak && oak.stage < 3) tall(`f_oak_${oak.stage}`, 4.2)
      else if (oak) {
        const hd = this.fine && this.textures.get(A).has('h2_f_oak_3')
        if (this.fine) objs.push(this.blob(px + 22, py + 27, 52, 22, 0x0a1024, 0.34, d + 0.35))
        const img = this.add.image(px - 8, py - 36, this.sk(hd ? 'h2_f_oak_3' : 'f_oak_3'), hd ? 'h2_f_oak_3' : 'f_oak_3').setOrigin(0, 0).setScale(hd ? 0.5 : 1).setDepth(d + 5.2)
        objs.push(img)
      }
      // Prázdné pole oživí pár drobností: kameny, keře, květy. Každé pole má jiné a vždy stejné.
      const list = DECALS[t.t]
      if (list && !roads && !t.imp && !t.forest && !t.res && !t.special && !wonder && !marvel && !oak && !sling && !wild) {
        const r = hash01(x, y, 40 + t.variant)
        // V zimě jen třetina drobností: zasněžené keříky s obrysem by jinak soupeřily se surovinami.
        const n = this.season === 'winter' && hash01(x, y, 41) < 0.67 ? 0 : r < 0.38 ? 0 : r < 0.8 ? 1 : 2
        for (let k = 0; k < n; k++) {
          const frame = list[Math.floor(hash01(x, y, 50 + k) * list.length)]
          // Kolem středu pole, ale ne přímo pod jednotkou.
          const ang = hash01(x, y, 60 + k) * Math.PI * 2, rad = 6 + hash01(x, y, 70 + k) * 5
          const img = this.pic(Math.round(px + 16 + Math.cos(ang) * rad), Math.round(py + 17 + Math.sin(ang) * rad * 0.7), A, frame).setDepth(d + 1.2).setFlipX(hash01(x, y, 80 + k) < 0.5)
          objs.push(img)
        }
      }
    }
    this.tileDyn[i] = objs
  }

  /**
   * Les strom po stromu: až dvanáct míst v poli, každé trochu posunuté, s náhodným druhem stromu.
   * Stromy řadí hloubka podle toho, jak nízko stojí, takže se přirozeně překrývají, a žádná dvě pole nejsou stejná.
   */
  private plantForest(i: number, objs: Phaser.GameObjects.GameObject[]): void {
    const [x, y, px, py] = this.tilePos(i)
    const KINDS = ['tr_p', 'tr_r', 'tr_p', 'tr_r2', 'tr_p2', 'tr_r']
    const imgs: Phaser.GameObjects.Image[] = [], frames: string[] = []
    const hilly = this.host.state.tiles[i].t === 'hills'
    // Jemná grafika: pod lesem tmavší lesní půda a stín, který z něj padá na jihovýchod. Skvrny sousedních polí splynou.
    if (this.fine) {
      // Lesní půda: v zimě modrý stín na sněhu, na podzim spadané listí.
      const [floor, fa] = this.season === 'winter' ? [0xa9b8d4, 0.3] : this.season === 'autumn' ? [0x7a4f22, 0.55] : [0x1d5230, 0.6]
      // Na pahorcích je les řidší, půda pod ním světlejší a stromy stojí na kopcích různě vysoko, aby pahorkatina zůstala vidět.
      objs.push(this.blob(px + 16, py + 20, 50, 38, floor, hilly ? fa * 0.4 : fa, y * 10 + 0.2))
      // (v zimě slabší: sníh ve stínu lesa musí zůstat světlejší než led)
      objs.push(this.blob(px + 21, py + 24, 46, 32, 0x0a1024, this.season === 'winter' ? 0.1 : 0.24, y * 10 + 0.25))
    }
    for (let k = 0; k < 12; k++) {
      // Vnější kruh šesti stromů sahá až k hraně pole (sousední lesy srostou), vnitřní kruh pěti a střed jej vyplní.
      // Sem tam strom chybí, ať les není všude stejně hustý.
      if (k > 0 && hash01(x, y, 100 + k) < (hilly ? 0.45 : 0.1)) continue
      const outer = k >= 1 && k <= 6
      const ang = outer ? (k - 1) * Math.PI / 3 + 0.5 : (k - 7) * Math.PI * 0.4 + 1.1, rad = k === 0 ? 0 : outer ? 11 : 5.5
      const tx = Math.round(px + 16 + Math.cos(ang) * rad + (hash01(x, y, 110 + k) - 0.5) * 6)
      const ty = Math.round(py + 21 + Math.sin(ang) * rad * 0.72 + (hash01(x, y, 120 + k) - 0.5) * 5) - (hilly ? 1 + Math.round(hash01(x, y, 140 + k) * 4) : 0)
      // V zimě stojí listnáče holé (`tr_rb`, `tr_r2b`), jehličnany dostanou sněhové čepice přebarvením.
      const kind = KINDS[Math.floor(hash01(x, y, 130 + k) * KINDS.length)].replace(/^(tr_r2?)$/, this.season === 'winter' ? '$1b' : '$1')
      // V jemné grafice strom ve dvojnásobném rozlišení (bez vlastního stínu – ten dělá měkká skvrna pod lesem).
      const [frame, tsc] = this.fine2(kind.replace('tr_', 'trh_'), kind)
      const img = this.add.image(tx, tsc !== 1 ? ty - 1 : ty, this.sk(frame), frame).setOrigin(0.5, 1).setScale(tsc).setDepth(y * 10 + 3 + (ty - py) / 100)
      imgs.push(img); frames.push(frame); objs.push(img)
    }
    this.swaying.set(i, { imgs, frames, camp: false, on: false })
  }

  /** Jemná podoba obrázku převedená z hotového (`h2_<jméno>`, viz art/hd2.px.js), pokud je jemná grafika zapnutá a existuje. */
  /**
   * Hloubka obrysů pole (hranice rodů, dosah, cíle, výběr): leží na zemi. Jsou nad krajinou řady nad sebou, která do pole
   * přesahuje, ale pod všemi figurkami – i pod těmi o řadu výš, kterým by jinak horní hrana pole vedla přes nohy.
   */
  private gd(py: number): number { return Math.max(2.96, (py / ROW_H) * 10 - 6.05) }

  hd(frame: string): string {
    const t = this.textures.get(A)
    // pokusná kresba má překryvy (odznaky, značky, rámečky polí) i v jemnosti klipů z kostí (`h4_…`, scripts/gemini-atlas.mjs)
    return !this.fine ? frame : t.has(`h4_${frame}`) ? `h4_${frame}` : t.has(`h2_${frame}`) ? `h2_${frame}` : frame
  }
  /** Snímek, který má jemnou podobu pod vlastním jménem (`fh_…`, `trh_…`): nejjemnější dostupná a její měřítko. */
  private fine2(fine: string, coarse: string): [string, number] {
    const t = this.textures.get(A)
    return !this.fine ? [coarse, 1] : t.has(`h4_${fine}`) ? [`h4_${fine}`, this.fs('h4_')] : t.has(fine) ? [fine, 0.5] : [coarse, 1]
  }
  /** Měřítko, ve kterém jemný snímek zabere stejné místo jako hrubý. */
  fs(frame: string): number {
    return frame.startsWith('h4_') ? 0.5 / ((this.textures.get(A).customData as { h4?: number }).h4 ?? 2) : frame.startsWith('h2_') ? 0.5 : 1
  }

  /** Obrázek z atlasu; v jemné grafice jeho jemná podoba zmenšená na polovinu, takže zabírá stejné místo. */
  pic(x: number, y: number, key: string, frame: string): Phaser.GameObjects.Image {
    const f = key === A ? this.hd(frame) : frame
    return this.add.image(x, y, key === A ? this.sk(f) : key, f).setScale(this.fs(f))
  }

  /** Jméno snímku suroviny či zvěře: v jemné grafice jeho podoba ve dvojnásobném rozlišení (`rh_…`, `anh_…`). */
  private an(name: string): string {
    const hd = name.replace(/^an_/, 'anh_').replace(/^r_/, 'rh_'), t = this.textures.get(A)
    return !this.fine ? name : t.has(`h4_${hd}`) ? `h4_${hd}` : t.has(hd) ? hd : name
  }
  /** Měřítko pro snímek z `an()`. */
  private anScale(): number { const f = this.an('an_deer'); return f.startsWith('h4_') ? this.fs(f) : f === 'anh_deer' ? 0.5 : 1 }

  /** Měkká barevná skvrna na zemi (stín, půda); roztahuje se s vyhlazením. */
  private blob(x: number, y: number, w: number, h: number, color: number, alpha: number, depth: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'blob').setDisplaySize(w, h).setTint(color).setAlpha(alpha).setDepth(depth)
  }

  private wonderTile = -1
  /** Divy hvozdu a staveniště podle pole: `<id>:d` hotový, `:r` vypleněný, `:s` staveniště. Přepočítá se při každém překreslení mapy. */
  private marvelTiles = new Map<number, string>()
  /** Div se kreslí na sousední pole města, které jej postavilo. */
  private findWonderTile(): number {
    const s = this.host.state
    const c = s.cities.find(ct => ct.buildings.includes('wonder'))
    if (!c) return -1
    let best = -1, bv = -1
    for (let dir = 0; dir < 6; dir++) {
      const [nx, ny] = neighborXY(c.x, c.y, dir)
      if (!inMap(s, nx, ny)) continue
      const t = s.tiles[idx(s, nx, ny)]
      if (!TERRAIN[t.t].passable || t.special) continue
      const v = (t.imp ? 0 : 2) + (t.forest ? 0 : 2) + (t.res ? 0 : 1) + (dir === 5 || dir === 4 ? 0 : 1)
      if (v > bv) { bv = v; best = idx(s, nx, ny) }
    }
    return best
  }

  /** Srovná celé zobrazení se stavem hry. */
  syncAll(): void {
    if (!this.ready || !this.host?.state) return
    const s = this.host.state
    // Ostatky padlých leží tři tahy a blednou.
    this.corpses = this.corpses.filter(c => { const age = s.turn - c.turn; if (age < 0 || age >= 3) { c.im.destroy(); return false } c.im.setAlpha(1 - age * 0.3); return true })
    const me = s.players[this.host.me]
    this.wonderTile = this.findWonderTile()
    this.marvelTiles.clear()
    for (const o of marvelSites(this.host.state)) this.marvelTiles.set(o.tile, `${o.id}:s`)
    for (const m of this.host.state.marvels ?? []) this.marvelTiles.set(m.tile, `${m.id}:${m.ruin ? 'r' : 'd'}`)
    // Nové roční období: krajina se přemaluje a pole dostanou sezónní obrázky.
    const sn = seasonOf(s)
    if (sn !== this.season) {
      this.season = sn
      this.paintGround()
      for (let i = 0; i < this.tileStatic.length; i++) { this.tileStatic[i]?.forEach(o => o.destroy()); this.tileStatic[i] = null }
      this.tileSig.fill('')
      this.riverEdges = []
      this.snowing.clear()
    }
    for (let i = 0; i < s.tiles.length; i++) {
      const [x, y, px, py] = this.tilePos(i)
      if (!me.explored[i]) {
        if (!this.fog[i]) this.fog[i] = this.pic(px + 16, py + 16, A, 'fog').setDepth(D_FOG + 1).setFlipX(((x * 5 + y * 3) & 1) === 1)
        continue
      }
      if (this.fog[i]) {
        const f = this.fog[i]!
        this.fog[i] = null
        this.tweens.add({ targets: f, alpha: 0, duration: 350, onComplete: () => f.destroy() })
      }
      if (!this.tileStatic[i]) this.buildStatic(i)
      this.syncSoft(i)
      if (me.visible[i]) {
        this.syncTile(i)
        if (this.dim[i]) this.dim[i]!.setVisible(false)
      } else {
        if (this.tileSig[i] === '') this.syncTile(i)
        if (!this.dim[i]) this.dim[i] = this.pic(px, py, A, 'hex_mask').setOrigin(0, 0).setTint(0x0a1024).setAlpha(0.5).setDepth(D_FOG)
        this.dim[i]!.setVisible(true)
      }
    }
    seasonFlush()
    this.syncBorders()
    this.syncUnits()
    this.syncYields()
    this.syncLens()
  }

  private syncBorders(): void {
    const s = this.host.state
    const me = s.players[this.host.me]
    let sig = ''
    for (let i = 0; i < s.tiles.length; i++) sig += me.explored[i] ? s.tiles[i].owner + 1 : 'x'
    if (sig === this.borderSig) return
    this.borderSig = sig
    for (const b of this.borders) b.destroy()
    this.borders = []
    for (let i = 0; i < s.tiles.length; i++) {
      const t = s.tiles[i]
      if (t.owner < 0 || !me.explored[i]) continue
      const [x, y, px, py] = this.tilePos(i)
      // Území svobodného kmene (formálně krysí) má vlastní neutrální barvu.
      const col = NATIONS[t.owner === barbId(s) ? 'free' : s.players[t.owner].nation].color
      for (let dir = 0; dir < 6; dir++) {
        const [nx, ny] = neighborXY(x, y, dir)
        const o = inMap(s, nx, ny) ? s.tiles[idx(s, nx, ny)].owner : -1
        if (o === t.owner) continue
        this.borders.push(this.pic(px, py, A, `border_${dir}`).setOrigin(0, 0).setTint(t.t === 'coast' || t.t === 'ocean' ? seaBorder(col) : col).setAlpha(0.7).setDepth(this.gd(py) - 0.01))
      }
    }
  }

  // ------------------------------------------------------------ život na mapě

  /** Drobné textury pro oživení mapy: pták ve dvou snímcích a stín mraku. */
  makeAmbientTextures(): void { textures.makeAmbientTextures(this) }

  /** Stíny mraků rozmístí po nové mapě; dál už jen plují po větru. */
  private placeClouds(): void {
    for (const c of this.clouds) c.destroy()
    this.clouds = []
    if (this.calm) return
    const s = this.host.state
    const w = s.W * TILE_W, h = s.H * ROW_H
    const n = Math.max(2, Math.round((s.W * s.H) / 260))
    for (let i = 0; i < n; i++) {
      const sc = 3 + (i % 3)
      const img = this.fine ? this.add.image(0, 0, 'cloudSoft').setScale(sc * 0.55).setAlpha(0.3) : this.add.image(0, 0, 'cloud').setScale(sc).setAlpha(0.1)
      this.clouds.push(img.setPosition(((i * 0.618 + 0.2) % 1) * w, ((i * 0.381 + 0.15) % 1) * h).setDepth(D_FOG - 30).setData('v', 5 + (i % 3) * 1.5))
    }
  }

  /** Mapa žije i mezi tahy: vítr v lesích, ohně táborů, kouř nad městy, ptáci, stíny mraků a přešlapující vybraná jednotka. */
  private ambient(dt: number): void {
    if (this.calm) return
    const s = this.host.state
    const mapW = s.W * TILE_W
    for (const c of this.clouds) {
      c.x += (c.getData('v') as number) * (dt / 1000)
      if (c.x - c.displayWidth / 2 > mapW + 40) c.x = -c.displayWidth / 2 - 40
    }
    this.ambientAcc += dt
    if (this.ambientAcc < 170) return
    this.ambientAcc = Math.min(this.ambientAcc - 170, 170)
    const tick = ++this.tick
    const view = this.cameras.main.worldView
    const me = s.players[this.host.me]
    // Poryvy větru běží přes mapu zleva doprava; oheň v táboře plápolá nahodile.
    for (const [i, f] of this.swaying) {
      const x = i % s.W, y = (i / s.W) | 0
      const on = f.camp ? Math.random() < 0.5 : Math.sin(x * 0.5 + y * 0.28 - tick * 0.22) + Math.sin(x * 1.7 - y * 1.3 + tick * 0.6) * 0.35 > 0.72
      if (on !== f.on) { f.on = on; f.imgs.forEach((img, k) => img.setFrame(on ? `${f.frames[k]}_w` : f.frames[k])) }
    }
    // Prapory nad městy se třepotají, každý ve svém rytmu.
    for (const [i, f] of this.flags) {
      const on = (tick + (i % 5)) % 6 < 3
      if (on !== f.on) { f.on = on; f.img.setFrame(on ? f.frame.replace(/^((?:h[24]_)?w?k?city_(?:[a-z]+_)?\dh?)_/, '$1_f_') : f.frame) }
    }
    // Obilí se vlní ve stejných poryvech jako lesy, jen o něco ochotněji.
    for (const [i, w] of this.wheat) {
      const x = i % s.W, y = (i / s.W) | 0
      const on = Math.sin(x * 0.5 + y * 0.28 - tick * 0.22) + Math.sin(x * 1.7 - y * 1.3 + tick * 0.6) * 0.35 > 0.55
      if (on !== w.on) { w.on = on; w.img.setFrame(this.an(on ? 'r_wheat_w' : 'r_wheat')) }
    }
    // Ryby: jednou za čas vyskočí, ve vzduchu udělají salto, žbluňknou pod hladinu a po chvíli se zase vynoří.
    for (const [, f] of this.fish) {
      if (tick < f.busy || !view.contains(f.img.x, f.img.y) || Math.random() > 0.012) continue
      f.busy = tick + 24
      const img = f.img, y0 = img.y, turn = img.flipX ? 360 : -360
      const alive = () => img.active && f.water.active
      this.tweens.add({ targets: img, angle: turn, duration: 560, ease: 'Sine.easeInOut' })
      this.tweens.add({
        targets: img, y: y0 - 8, duration: 280, ease: 'Quad.easeOut', yoyo: true,
        onComplete: () => {
          if (!alive()) return
          // Žbluňk: ryba zmizí pod hladinou, zůstane po ní cákanec.
          img.setVisible(false).setAngle(0); img.y = y0
          f.water.setFrame(this.an('an_splash'))
          this.time.delayedCall(300, () => { if (alive()) f.water.setFrame(this.an('an_ripple')) })
          this.time.delayedCall(1100, () => {
            if (!alive()) return
            img.setVisible(true).setAlpha(0); img.y = y0 + 2
            this.tweens.add({ targets: img, y: y0, alpha: 1, duration: 320, ease: 'Quad.easeOut' })
          })
        },
      })
    }
    // Zvěř: většinu času stojí, občas skloní hlavu k pastvě, otočí se nebo popojde.
    for (const [, dr] of this.deer) {
      if (tick < dr.busy || !view.contains(dr.img.x, dr.img.y)) continue
      const r = Math.random()
      if (dr.img.frame.name === this.an('an_deer_g')) { if (r < 0.12) dr.img.setFrame(this.an('an_deer')) ; continue }
      if (r < 0.03) { dr.img.setFrame(this.an('an_deer_g')); dr.busy = tick + 12 }
      else if (r < 0.04) { dr.img.setFlipX(!dr.img.flipX); dr.busy = tick + 10 }
      else if (r < 0.055) {
        // Pár kroků směrem, kterým se dívá (obrázek hledí doprava, převrácený doleva); od svého místa se nevzdálí.
        const to = Phaser.Math.Clamp(Math.round(dr.img.x + (dr.img.flipX ? -1 : 1) * (2 + Math.floor(Math.random() * 3)) - dr.home), -3, 5) + dr.home
        if (to === dr.img.x) { dr.img.setFlipX(!dr.img.flipX); continue }
        dr.busy = tick + 8
        const y0 = dr.img.y
        this.tweens.add({ targets: dr.img, x: to, duration: 900, ease: 'Linear' })
        this.tweens.add({ targets: dr.img, y: y0 - 1, duration: 150, yoyo: true, repeat: 2, onComplete: () => { if (dr.img.active) dr.img.y = y0 } })
      }
    }
    // Sněžení v horách: čas od času se nad některým pohořím ve výřezu spustí přeháňka.
    if (--this.snowAt <= 0) {
      this.snowAt = 50 + Math.floor(Math.random() * 90)
      const peaks: number[] = []
      for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i].t === 'mountain' && me.explored[i]) { const [cx, cy] = hexCenter(i % s.W, (i / s.W) | 0); if (view.contains(cx, cy)) peaks.push(i) }
      if (peaks.length) {
        const c = peaks[Math.floor(Math.random() * peaks.length)], len = 45 + Math.floor(Math.random() * 60)
        for (const i of peaks) if (hexDist(i % s.W, (i / s.W) | 0, c % s.W, (c / s.W) | 0) <= 2) this.snowing.set(i, len - Math.floor(Math.random() * 12))
      }
    }
    for (const [i, left] of this.snowing) {
      if (left <= 0) { this.snowing.delete(i); continue }
      this.snowing.set(i, left - 1)
      const [, y, px, py] = this.tilePos(i)
      if (!view.contains(px + 16, py)) continue
      // Na začátku a na konci přeháňky padá vloček méně.
      const n = left < 8 ? 2 : 6 + (tick % 2)
      for (let k = 0; k < n; k++) {
        const f = this.add.rectangle(Math.round(px + 1 + Math.random() * 28), Math.round(py - 18 + Math.random() * 34), 1, 1, 0xffffff, 1).setDepth(y * 10 + 3.5)
        const dur = 1300 + Math.random() * 600
        this.tweens.add({ targets: f, x: f.x + 3 + Math.random() * 3, y: f.y + 12 + Math.random() * 6, duration: dur, ease: 'Linear', onComplete: () => f.destroy() })
        this.tweens.add({ targets: f, alpha: 0, duration: dur, ease: 'Cubic.easeIn' })
      }
    }
    // Vybraná jednotka přešlapuje pořád, ostatní se jednou za čas zhoupnou; plavidla se kolébají na vlnách.
    if (!this.playing) for (const [id, v] of this.units) {
      // Mrknutí trvá jeden krok: oči se zase otevřou, i kdyby jednotka mezitím začala pracovat.
      if (v.blink) { v.blink = false; if (!v.gagging && v.spr.frame.name === this.poseFrame(v.key, 'b')) v.spr.setFrame(v.key) }
      if (v.work || v.gagging) continue
      // Jednotka s klipy z kostí: klidový klip (dech, čenichání, mrknutí) a občas vtípek místo pohupování obrázku.
      if (!v.afloat && boneClips.bonesOf(this, v)) {
        if (!this.calm && v.c.visible && Math.random() < 0.05 && view.contains(v.c.x, v.c.y)) void boneClips.play(this, v, [id !== this.selId && Math.random() < 0.12 ? 'vtipek' : 'klid'])
        continue
      }
      // Čas od času si zvíře, které zrovna nic nedělá, uleví po svém (asi jednou za půl minuty).
      if (v.kin && id !== this.selId && v.c.visible && Math.random() < GAG_CHANCE && view.contains(v.c.x, v.c.y)) { unitAnim.gag(this, v, v.kin); continue }
      // Mrknutí: snímek se zavřenýma očima na jeden krok. Má ho každé zvíře, kterému jsou oči vidět.
      if (!v.lift && v.c.visible && Math.random() < BLINK_CHANCE && view.contains(v.c.x, v.c.y)) {
        const shut = this.poseFrame(v.key, 'b')
        if (v.spr.frame.name === v.key && this.textures.get(A).has(shut)) { v.spr.setFrame(shut); v.blink = true }
      }
      if (v.lift) {
        // Sova nad vodou visí ve vzduchu a mává křídly.
        const cut = v.key.lastIndexOf('_'), fr = `${v.key.slice(0, cut)}_w${tick % 2 ? 1 : 2}${v.key.slice(cut)}`
        v.spr.y = v.lift + (tick % 4 < 2 ? 0 : -1)
        if (this.textures.get(A).has(fr)) v.spr.setFrame(fr)
      } else if (v.afloat) {
        const ph = (tick + id * 5) * 0.4
        v.spr.y = Math.sin(ph) > 0.3 ? -1 : 0
        v.spr.setAngle(Math.sin(ph - 0.8) * 2.5)
      } else v.spr.y = (id === this.selId ? tick % 6 : (tick + id * 7) % 41) < 2 ? -1 : 0
    }
    this.breeze(view, tick)
    // Kouř z komínů viditelných měst a jiskření Velkého sněmu.
    for (const c of s.cities) {
      if (!me.visible[idx(s, c.x, c.y)] || Math.random() > 0.22) continue
      const [cx, cy] = hexCenter(c.x, c.y)
      if (!view.contains(cx, cy)) continue
      const size = c.pop < 4 ? 1 : c.pop < 8 ? 2 : 3
      const puff = this.add.rectangle(cx - 5 + Math.floor(Math.random() * 3) * 5, cy - 9 - size * 3, 2, 2, 0xdfe2ee, 0.75).setDepth(c.y * 10 + 5)
      this.tweens.add({ targets: puff, x: puff.x + 5 + Math.random() * 4, y: puff.y - 11, alpha: 0, duration: 1900, onComplete: () => puff.destroy() })
    }
    if (this.wonderTile >= 0 && me.visible[this.wonderTile] && Math.random() < 0.5) {
      const [, wy, px, py] = this.tilePos(this.wonderTile)
      const sp = this.add.rectangle(px + 7 + Math.random() * 18, py - 10 + Math.random() * 22, 1, 1, Math.random() < 0.5 ? 0xfff6c8 : 0xf2c230).setDepth(wy * 10 + 6)
      this.tweens.add({ targets: sp, alpha: 0, y: sp.y - 3, duration: 650, onComplete: () => sp.destroy() })
    }
    // Čas od času přeletí přes výřez hejno ptáků.
    if (--this.flockAt <= 0) {
      this.flockAt = 110 + Math.floor(Math.random() * 140)
      const n = 3 + Math.floor(Math.random() * 3)
      const y0 = view.y + view.height * (0.15 + Math.random() * 0.6)
      const dur = (view.width + 120) / 26 * 1000
      for (let k = 0; k < n; k++) {
        const b4 = this.textures.exists('bird4')
        const b = this.add.sprite(view.x - 20 - k * 9 - Math.random() * 4, y0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6, b4 ? 'bird4' : 'bird', b4 ? 0 : 'up').setDepth(D_FOG + 3).setAlpha(0.85)
        if (b4) { if (!this.anims.exists('bird4')) this.anims.create({ key: 'bird4', frames: this.anims.generateFrameNumbers('bird4', { start: 0, end: 3 }), frameRate: 9, repeat: -1 }); b.setScale(0.25) }
        b.play({ key: b4 ? 'bird4' : 'bird', startFrame: k % 2 })
        this.tweens.add({ targets: b, x: b.x + view.width + 120, y: b.y - 18, duration: dur, onComplete: () => b.destroy() })
      }
    }
  }

  /** Drobný život ve výřezu: poryvy větru v trávě, odlesky na řekách a motýli nad loukami. */
  breeze(view: Phaser.Geom.Rectangle, tick: number): void { ambient.breeze(this, view, tick) }

  /** Obláček prachu (na souši) nebo zpěněná brázda (na vodě) za jednotkou v pohybu. */
  trail(x: number, y: number, water: boolean, back: number): void { unitAnim.trail(this, x, y, water, back) }

  /**
   * Krok jednotky po dobu přesunu na sousední pole: pěší udělá dva krůčky, rychlí útočníci jeden dlouhý skok s náklonem,
   * loď se houpe. Stín zůstává na zemi, zvedá se jen postava.
   */
  stride(v: UnitView, dur: number, gait: unitAnim.Gait): void { unitAnim.stride(this, v, dur, gait) }
  /** Snímek pózy téže jednotky (`b` mrknutí, `g1`/`g2` výjev): značka patří před příponu rodu. */
  private poseFrame(key: string, tag: string): string { const cut = key.lastIndexOf('_'); return `${key.slice(0, cut)}_${tag}${key.slice(cut)}` }
  /** Spustí výjev jednotky hned (náhledy a zkoušení); `kin` = čí výjev, jinak podle jejího rodu. */
  gagNow(id: number, kin?: string): void { const v = this.units.get(id); if (!v) return; if (boneClips.bonesOf(this, v)) void boneClips.play(this, v, ['vtipek']); else unitAnim.gag(this, v, kin ?? v.kin ?? '') }

  // ------------------------------------------------------------ jednotky

  private unitXY(u: Unit): [number, number] {
    const [cx, cy] = hexCenter(u.x, u.y)
    const s = this.host.state
    // Na poli se sejde až voják, stroj a civilista: stroj stojí vzadu, voják vpředu vpravo, civilista stranou vlevo.
    // Obsazená věž stojí uprostřed a voják je schovaný uvnitř (kreslí se za ní, z okna kouká posádka).
    const here = new Set(s.units.filter(o => o !== u && o.x === u.x && o.y === u.y).map(slotOf))
    const slot = slotOf(u)
    if (slot === 'civ') return here.size ? [cx - 7, cy + 1] : [cx, cy - 2]
    if (slot === 'eng') return here.has('mil') ? (UNITS[u.type].tower ? [cx + 2, cy - 2] : [cx - 4, cy - 5]) : here.has('civ') ? [cx + 4, cy - 3] : [cx, cy - 2]
    if (this.inTower(u)) return [cx + 2, cy - 3]
    if (here.has('eng')) return [cx + 5, cy]
    return here.has('civ') ? [cx + 4, cy - 3] : [cx, cy - 2]
  }

  /** Stojí bojová jednotka na poli s vlastní jednotkou Posed? Pak je „uvnitř“: kreslí se za věží. */
  private inTower(u: Unit): boolean {
    return slotOf(u) === 'mil' && this.host.state.units.some(o => o.owner === u.owner && o.x === u.x && o.y === u.y && !!UNITS[o.type].tower)
  }

  /** Leží jednotka v zimním spánku? Medvědi na souši, kromě strojů. */
  private sleeps(u: Unit): boolean {
    const s = this.host.state
    return unitAsleep(s, u) && !isNaval(u) && !isEmbarked(s, u) && !UNITS[u.type].siege
  }

  /** Naloděná pozemní jednotka se kreslí jako člun. */
  private frameOf(u: Unit): string {
    const s = this.host.state
    // Při práci drží dělník nářadí zvlášť (animuje se), proto tělo bez něj.
    const p = s.players[u.owner]
    // Medvědi v zimním spánku leží: všechny živé jednotky na souši mají společnou podobu spáče (stroje a plavidla stojí, jak jsou).
    if (this.sleeps(u)) return this.unitFrame('sleep', p.nation)
    // Veverka patří k havěti (hráči krysáků), ale kreslí se jako veverka.
    // Se žaludem v tlapkách, jakmile něco ukradla; do té doby s prázdnýma.
    // Na vodě veze veverku labuť stejně jako krysáky.
    if (UNITS[u.type].thief) return isEmbarked(s, u) ? this.unitFrame('boat', p.nation) : this.unitFrame(u.loot ? u.type : `${u.type}_0`, 'free')
    if (isEmbarked(s, u)) {
      // Bobři a vydry ve vodě plavou (z vody kouká hlava), sovy letí nad ní; ostatní sedí na voru.
      if (kin(p, 'aur') || kin(p, 'thal')) { const sw = this.unitFrame(`${u.type}_s`, p.nation); if (this.textures.get(A).has(sw)) return sw }
      if (kin(p, 'lume')) return this.unitFrame(u.type, p.nation)
      return this.unitFrame('boat', p.nation)
    }
    // Obsazená posed (posed): z ochozu vykukuje posádka. Kreslí se, když na poli stojí vlastní bojová jednotka.
    if (UNITS[u.type].tower && engineCovered(s, u)) { const f = this.unitFrame(`${u.type}_o`, p.nation); if (this.textures.get(A).has(f)) return f }
    return this.unitFrame(u.type === 'worker' && u.work ? 'workerb' : u.type, p.nation)
  }

  /** Snímek jednotky v barvách rodu; v jemné grafice jeho podoba ve dvojnásobném rozlišení (`u_<typ>h_<národ>`). */
  private unitFrame(kind: string, nation: string): string {
    // Ve zvířecím světě má jednotka zvířecí podobu (`u_b<typ>`), pokud je nakreslená.
    // Přípona za typem (`_s` = plavání) patří až za značku jemné podoby: `u_b<druh><typ>h_s_<národ>`.
    const cut = kind.indexOf('_'), type = cut < 0 ? kind : kind.slice(0, cut), tail = cut < 0 ? '' : kind.slice(cut)
    const base = unitBase(type, nation)
    if (tail) { const hdT = `${base}h${tail}_${nation}`; return this.fine && this.textures.get(A).has(hdT) ? hdT : `${base}${tail}_${nation}` }
    const hd = `${base}h_${nation}`
    return this.fine && this.textures.get(A).has(hd) ? hd : `${base}_${nation}`
  }

  /** Jemné snímky jednotek jsou dvojnásobné a kreslí se zmenšené na polovinu. */
  private unitScale(frame: string): number { return /^u_[a-z]+h_/.test(frame) ? 0.5 : 1 }

  /**
   * Animace práce hrabáčů podle toho, co stavějí: krumpáč (lom), motyka (záhon), kladivo (ohrada),
   * dřevárna (dřevárna v lese) a lopata (cesta). Nářadí je samostatný obrázek, který se otáčí kolem ruky.
   */
  animateWork(v: UnitView, job: string | null): void { unitAnim.animateWork(this, v, job) }

  chips(x: number, y: number, colors: number[], n: number, dir: number): void { unitAnim.chips(this, x, y, colors, n, dir) }

  /**
   * Střela po balistické křivce: `n` střel vyletí krátce po sobě, stoupají do výšky `arc` × vzdálenost a natáčejí se po směru letu.
   * Vrátí se, až dopadne první.
   */
  lob(fx: number, fy: number, tx: number, ty: number, frame: string, n: number, dur: number, arc: number, spin = false): Promise<void> { return unitAnim.lob(this, fx, fy, tx, ty, frame, n, dur, arc, spin) }

  unitVisible(u: Unit): boolean {
    const s = this.host.state
    if (u.owner === this.host.me) return true
    if (!s.players[this.host.me].visible[idx(s, u.x, u.y)]) return false
    // Lišky v lese: soupeř je uvidí, až když s nimi některá jeho jednotka nebo město sousedí.
    // V zimě je prozradí stopy ve sněhu.
    if (kin(s.players[u.owner], 'sylv') && s.tiles[idx(s, u.x, u.y)].forest && !isWinter(s)) {
      const me = this.host.me
      return s.units.some(o => o.owner === me && hexDist(o.x, o.y, u.x, u.y) <= 1) || s.cities.some(c => c.owner === me && hexDist(c.x, c.y, u.x, u.y) <= 1)
    }
    return true
  }

  private makeUnitView(u: Unit): UnitView {
    const s = this.host.state
    const shadow = this.add.ellipse(0, FEET, 14, 5, 0x000000, 0.28)
    const stick = this.add.rectangle(0, FEET + 2, 1, 5, 0xd9b77c).setVisible(false)
    const spr = this.pic(0, 0, A, this.frameOf(u))
    spr.setScale(this.unitScale(spr.frame.name))
    const barBg = this.add.rectangle(0, 12, 16, 4, 0x10131f).setVisible(false)
    const bar = this.add.rectangle(-7, 12, 14, 2, 0x5fd35f).setOrigin(0, 0.5).setVisible(false)
    const c = this.add.container(0, 0, [shadow, stick, spr, barBg, bar])
    const v: UnitView = { c, spr, stick, bar, barBg, key: '' }
    this.units.set(u.id, v)
    return v
  }

  private placeUnit(u: Unit, v: UnitView): void {
    const s = this.host.state
    if (u.owner === this.host.me) this.mineView.add(u.id); else this.mineView.delete(u.id)
    const [px, py] = this.unitXY(u)
    v.c.setPosition(px, py).setDepth(u.y * 10 + (this.inTower(u) ? 4 : ({ eng: 5, civ: 6, mil: 7 } as const)[slotOf(u)])).setVisible(this.unitVisible(u))
    const inCity = s.cities.some(c => c.x === u.x && c.y === u.y)
    // Jednotka v sídle se nezmenšuje (měla by jinak velké body než sídlo), jen stojí stranou před ním.
    if (inCity) v.c.setPosition(px + 9, py + 6)
    this.showHp(v, u.hp)
    // Sova nad vodou zůstává ve vzduchu; jinde po doletu dosedne.
    v.lift = kin(s.players[u.owner], 'lume') && isEmbarked(s, u) ? -7 : 0
    // Drobné výjevy mají jen živá zvířata na souši: ne stroje, vory ani plavci.
    // Veverka zlodějka patří k havěti, ale je to veverka: má výjev svobodných kmenů (zahrabává žalud).
    const pn = UNITS[u.type].thief ? 'free' : s.players[u.owner].nation
    v.kin = KIN_GAGS.includes(pn) && !isNaval(u) && !isEmbarked(s, u) && !UNITS[u.type].siege ? pn : undefined
    v.spr.y = v.lift
    const spent = u.owner === this.host.me && u.moves <= 0
    v.spr.setTint(spent ? 0xa9adbd : 0xffffff)
    // Šik a voj: za jednotkou stojí další postavy.
    const more = (u.size ?? 1) - 1
    const extra = (v.extra ??= [])
    while (extra.length < more) { const im = this.pic(0, 0, A, this.frameOf(u)); v.c.addAt(im, 1); extra.push(im) }
    while (extra.length > more) extra.pop()!.destroy()
    // Jednotka s klipy stojí na snímku klidu, ne na základním (ten je výřez 42 × 42 a ořízl by ji); postavy šiku ji kopírují.
    if (v.spr.frame.name === v.key && boneClips.bonesOf(this, v)) boneClips.rest(this, v)
    extra.forEach((im, k) => im.setFrame(v.spr.frame.name).setOrigin(v.spr.originX, v.spr.originY).setScale(v.spr.scaleX, v.spr.scaleY).setPosition(k === 0 ? -6 : 6, -3).setFlipX(v.spr.flipX).setTint(spent ? 0x8f93a3 : 0xd8dbe6))
    v.spr.setAlpha(u.owner === this.host.me && (u.sleep || u.fortified) ? 0.88 : 1)
    // Plavidlo zamrzlé v ledu se nehoupe.
    const afloat = (isNaval(u) && !isIce(s, s.tiles[idx(s, u.x, u.y)])) || isEmbarked(s, u)
    if (v.afloat && !afloat) v.spr.setAngle(0)
    v.afloat = afloat
    this.unitMarks(u, v)
    this.animateWork(v, u.work && v.c.visible ? u.work : null)
  }

  /** Značky u jednotky: hodnost podle počtu povýšení (u všech), u vlastních navíc čekající povýšení a možnost přezbrojit. */
  private unitMarks(u: Unit, v: UnitView): void {
    const s = this.host.state
    const mine = u.owner === this.host.me, civ = isCivilian(u)
    const rank = civ ? 0 : Math.min(3, u.promos.length)
    const promo = mine && !civ && pendingPromos(u) > 0
    if (promo && !v.promo) {
      v.promo = this.pic(0, -13, A, 'mk_promo'); v.c.add(v.promo)
      if (!this.calm) this.tweens.add({ targets: v.promo, y: -15, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    }
    v.promo?.setVisible(promo)
    const up = mine && !civ && !!upgradeTarget(s, u)
    if (up) {
      if (!v.up) { v.up = this.pic(9, -7, A, 'mk_up'); v.c.add(v.up) }
      v.up.setTint(upgradeBlock(s, u) ? 0x8f96aa : 0xffffff)
    }
    v.up?.setVisible(up)
    // Nepřítel, se kterým hráč válčí (i krysáci a krysí piráti), má pod sebou červený pulzující kruh, ať nezapadne do krajiny.
    const foe = !mine && atWar(s, this.host.me, u.owner)
    if (foe && !v.foe) {
      v.foe = this.add.ellipse(0, 9, 20, 8).setStrokeStyle(1.5, 0xff3b30, 1).setFillStyle(0xff3b30, 0.28)
      v.c.addAt(v.foe, 0)
      if (!this.calm) this.tweens.add({ targets: v.foe, alpha: 0.45, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    }
    v.foe?.setVisible(foe)
    // Odznak role vlevo nahoře je zmenšený a ostatní značky sedí na jeho obvodu: dole dostřel (tečky) nebo rychlost (šipky),
    // vpravo nahoře hodnost, vpravo dole štít opevnění a vločka ledu. Bez odznaku (vypnuté odznaky, zloděj) zůstávají u nohou.
    const role = this.badges && !UNITS[u.type].thief ? roleOf(u.type) : null
    const BX = -11, BY = -8, BK = 0.72, mk = role ? 0.7 : 1
    const mark = (o: Phaser.GameObjects.Image, frame: string, x: number, y: number, k = mk): void => { const f = this.hd(frame); o.setFrame(f).setScale(this.fs(f) * k).setPosition(x, y); v.c.bringToTop(o) }
    if (role) {
      const d = UNITS[u.type], f = this.hd(`role_${role}`) + `_${s.players[u.owner].nation}`
      if (!v.role) { v.role = this.pic(BX, BY, A, 'mk_fort'); v.c.add(v.role) }
      if (v.role.frame.name !== f) v.role.setFrame(f)
      v.role.setScale(this.fs(f) * BK)
      const pips = d.ranged ? `mk_range${Math.min(3, d.range!)}` : !d.mounted && !d.naval && d.move >= 3 ? 'mk_fast' : ''
      if (pips) { if (!v.pips) { v.pips = this.pic(BX, BY + 4, A, pips); v.c.add(v.pips) } mark(v.pips, pips, BX, BY + 4) }
      v.pips?.setVisible(!!pips)
    } else v.pips?.setVisible(false)
    v.role?.setVisible(!!role)
    if (rank) {
      if (!v.rank) { v.rank = this.pic(0, 0, A, 'mk_rank1'); v.c.add(v.rank) }
      mark(v.rank, `mk_rank${rank}`, role ? BX + 4.5 : -11, role ? BY - 2.5 : 6)
    }
    v.rank?.setVisible(rank > 0)
    // Opevněná jednotka má štít; šedý, dokud se teprve zakopává.
    const fort = !civ && u.fortified
    if (fort) {
      if (!v.fort) { v.fort = this.pic(10, 8, A, 'mk_fort'); v.c.add(v.fort) }
      v.fort.setTint(u.fortWait ? 0x8f96aa : 0xffffff)
    }
    v.fort?.setVisible(fort)
    // Plavidlo zamrzlé v ledu má vločku, dokud led nepovolí.
    const ice = iceBound(s, u)
    if (ice && !v.ice) { v.ice = this.pic(11, 7, A, 'mk_ice'); v.c.add(v.ice) }
    v.ice?.setVisible(ice)
    if (fort) mark(v.fort!, 'mk_fort', role ? BX + 4 : 10, role ? BY + 3.5 : 8, role ? 0.5 : 1)
    if (ice) mark(v.ice!, 'mk_ice', role ? BX - 4 : 11, role ? BY + 3.5 : 7, role ? 0.5 : 1)
    // Medvědi v zimním spánku: nad každou spící jednotkou stoupají „z“ (civilní jednotky nespí).
    const zzz = unitAsleep(s, u)
    // Spáč leží a pomalu oddychuje (viz frameOf); po probuzení se dech zastaví.
    const lying = zzz && this.sleeps(u)
    // Dech jsou dva kreslené snímky (nádech `_n` zvedne hřbet o bod), ne roztahování obrázku.
    if (lying && !v.nap && !this.calm) v.nap = this.time.addEvent({ delay: 1500, loop: true, callback: () => {
      // Spáč s klipy z kostí dýchá svým klipem; starý snímek nádechu je jiná kresba.
      if (boneClips.bonesOf(this, v)) { if (v.spr.active && !v.gagging) void boneClips.play(this, v, ['klid']); return }
      const breath = this.poseFrame(v.key, 'n')
      if (!v.spr.active || !this.textures.get(A).has(breath)) return
      v.spr.setFrame(v.spr.frame.name === breath ? v.key : breath)
    } })
    if (!lying && v.nap) { v.nap.remove(); v.nap = undefined; if (v.spr.active && !boneClips.bonesOf(this, v)) v.spr.setFrame(v.key) }
    if (zzz && !v.zzz) {
      v.zzz = [0, 1, 2].map(k => {
        const z = this.pic(5 + k * 3, -9 - k * 5, A, 'mk_z'), base = z.scaleX
        v.c.add(z)
        if (!this.calm) {
          z.setAlpha(0)
          this.tweens.add({ targets: z, x: { from: 4, to: 12 }, y: { from: -8, to: -22 }, alpha: { from: 1, to: 0 }, scale: { from: base * 0.6, to: base * 1.15 }, duration: 1800, delay: k * 600, repeat: -1, ease: 'Sine.easeOut' })
        } else z.setScale(base * (0.6 + k * 0.25))
        return z
      })
    }
    v.zzz?.forEach(z => z.setVisible(zzz))
  }

  syncUnits(): void {
    const s = this.host.state
    syncRoutes(this)
    const alive = new Set<number>()
    for (const u of s.units) {
      alive.add(u.id)
      const v = this.units.get(u.id) ?? this.makeUnitView(u)
      const frame = this.frameOf(u)
      if (v.key !== frame) { v.spr.setFrame(frame).setScale(this.unitScale(frame)).setOrigin(0.5, 0.5); v.key = frame; if (boneClips.bonesOf(this, v)) boneClips.rest(this, v) }
      this.placeUnit(u, v)
    }
    for (const [id, v] of this.units) if (!alive.has(id)) { this.dropView(v); this.units.delete(id) }
  }

  // ------------------------------------------------------------ zvýraznění

  private routeDots: Phaser.GameObjects.Image[] = []

  /** Naplánovaná cesta vybrané jednotky: tečky po trase a značky v cíli a průjezdních bodech. */
  showRoute(path: [number, number][], stops: [number, number][]): void {
    for (const [x, y] of path) {
      const [cx, cy] = hexCenter(x, y)
      this.routeDots.push(this.pic(cx, cy, A, 'path_dot').setDepth(D_FOG + 3).setAlpha(0.7).setTint(0x8dffb0)); { const dot = this.routeDots[this.routeDots.length - 1]; dot.setScale(dot.scale * 0.75) }
    }
    for (const [x, y] of stops) {
      this.routeDots.push(this.pic(x * TILE_W + (y & 1) * 16, y * ROW_H, A, 'hex_move').setOrigin(0, 0).setTint(0x8dffb0).setDepth(D_FOG + 3))
    }
  }

  private reachMarks: Phaser.GameObjects.Image[] = []
  /** Dosah jednotky pod kurzorem: kam za tah dojde (modře, u cizí oranžově) a kam z místa dostřelí (červeně). */
  showReach(r: { move: number[]; fire: number[] } | null, own = true): void {
    for (const m of this.reachMarks) m.destroy()
    this.reachMarks = []
    if (!r) return
    const put = (i: number, frame: string, tint: number, alpha: number) => {
      const [, y, px, py] = this.tilePos(i)
      this.reachMarks.push(this.pic(px, py, A, frame).setOrigin(0, 0).setTint(tint).setAlpha(alpha).setDepth(this.gd(py)))
    }
    for (const i of r.move) put(i, 'hex_move', own ? 0xbfe8ff : 0xff7a2a, own ? 0.6 : 0.9)
    for (const i of r.fire) put(i, 'hex_worked', 0xff5a4a, 0.35)
  }

  /** Míření střelbou: tečkovaný oblouk letu od střelce k cíli pod kurzorem, po kterém opakovaně letí šíp. */
  private shot: { f: [number, number]; t: [number, number]; ph: number; dots: Phaser.GameObjects.Image[]; arrow: Phaser.GameObjects.Image } | null = null
  showShot(from: [number, number] | null, to: [number, number] = [0, 0]): void {
    const sh = this.shot
    if (from && sh && sh.f[0] === from[0] && sh.f[1] === from[1] && sh.t[0] === to[0] && sh.t[1] === to[1]) return
    if (sh) { for (const d of sh.dots) d.destroy(); sh.arrow.destroy() }
    this.shot = null
    if (!from) return
    const [fx, fy] = hexCenter(from[0], from[1]), [tx, ty] = hexCenter(to[0], to[1])
    const n = Math.max(6, Math.round(Math.hypot(tx - fx, ty - fy) / 3.5))
    this.shot = {
      f: from, t: to, ph: 0,
      dots: Array.from({ length: n }, () => (d => d.setScale(d.scale * 0.6))(this.pic(fx, fy, A, 'path_dot').setDepth(D_FOG + 4).setTint(0xffb08a))),
      arrow: (a => a.setScale(a.scale * 1.5))(this.pic(fx, fy, A, 'fx_arrow').setDepth(D_FOG + 5)),
    }
    this.drawShot(0)
  }
  private drawShot(dt: number): void {
    const sh = this.shot!
    if (!this.calm) sh.ph += dt / 1000
    const [fx, fy0] = hexCenter(sh.f[0], sh.f[1]), [tx, ty0] = hexCenter(sh.t[0], sh.t[1])
    const fy = fy0 - 8, ty = ty0 + 2, len = Math.hypot(tx - fx, ty - fy)
    // Let: přímka od střelce k cíli zvednutá do oblouku, takže střela dopadá shora; skoro svislá se navíc prohne do strany.
    const lift = 8 + len * 0.22, bow = Math.pow(Math.abs(ty - fy) / Math.max(len, 1), 2) * len * 0.14 * (tx >= fx ? 1 : -1)
    const at = (k: number): [number, number] => { const h = 4 * k * (1 - k); return [fx + (tx - fx) * k + bow * h, fy + (ty - fy) * k - lift * h] }
    // Tečky tečou od střelce k cíli a na obou koncích se ztrácejí.
    const n = sh.dots.length, run = (sh.ph * 1.5) % 1
    sh.dots.forEach((d, i) => { const k = (i + run) / n, [x, y] = at(k); d.setPosition(x, y).setAlpha(Math.min(1, k * 6, (1 - k) * 6)) })
    // Šíp letí po oblouku špičkou napřed; v klidném režimu stojí těsně před cílem.
    const k = this.calm ? 0.9 : (sh.ph * 1.1) % 1, [ax, ay] = at(k), [bx, by] = at(Math.min(1, k + 0.04))
    sh.arrow.setPosition(ax, ay).setRotation(Math.atan2(by - ay, bx - ax)).setAlpha(Math.min(1, k * 8, (1 - k) * 8 + 0.35))
  }

  clearMarks(): void {
    this.showShot(null)
    this.showReach(null)
    for (const m of this.marks) m.destroy()
    this.marks = []
    for (const m of this.routeDots) m.destroy()
    this.routeDots = []
    for (const t of this.markTweens) t.stop()
    this.markTweens = []
    this.clearPath()
  }

  clearPath(): void {
    for (const m of this.pathDots) m.destroy()
    this.pathDots = []
  }

  showSelection(u: Unit | null, reach: number[], targets: number[]): void {
    this.selId = u?.id ?? -1
    this.clearMarks()
    if (!u) { this.selRing.setVisible(false); return }
    this.selRing.setVisible(true).setPosition(u.x * TILE_W + (u.y & 1) * 16, u.y * ROW_H).setDepth(this.gd(u.y * ROW_H) + 0.01)
    for (const i of reach) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_move').setOrigin(0, 0).setTint(0xbfe8ff).setAlpha(0.75).setDepth(this.gd(py)))
    }
    for (const i of targets) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_attack').setOrigin(0, 0).setAlpha(0.6).setDepth(this.gd(py)))
    }
  }

  /** Červené rámy cílů (střelba z palisád otevřeného města); dosavadní značky nechává. */
  showTargets(targets: number[]): void {
    for (const i of targets) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_attack').setOrigin(0, 0).setAlpha(0.6).setDepth(this.gd(py)))
    }
  }

  /** Cíle útoku za pochodu (jednotka k nim nejdřív dojde): stejný rám jako u útoku, jen oranžový a slabší. */
  showCharge(targets: number[]): void {
    for (const i of targets) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_attack').setOrigin(0, 0).setTint(0xffb35e).setAlpha(0.5).setDepth(this.gd(py)))
    }
  }

  showCityRing(x: number, y: number): void {
    this.clearMarks()
    this.selRing.setVisible(true).setPosition(x * TILE_W + (y & 1) * 16, y * ROW_H).setDepth(this.gd(y * ROW_H) + 0.01)
  }

  showPath(path: [number, number][], reachNow: (i: number) => boolean): void {
    this.clearPath()
    const s = this.host.state
    for (const [x, y] of path) {
      const [cx, cy] = hexCenter(x, y)
      const now = reachNow(idx(s, x, y))
      this.pathDots.push(this.pic(cx, cy, A, 'path_dot').setDepth(D_FOG + 4).setAlpha(now ? 1 : 0.55).setTint(now ? 0xffffff : 0xffd98a))
    }
  }

  /** Růst hranic otevřeného města: pole na výběr (fialově) a to, které přijde příště (výrazný rám). */
  /** Míření obřím žaludem: pole zásahu a tlakové vlny pod kurzorem. */
  private aimMarks: Phaser.GameObjects.Image[] = []
  showAim(tiles: number[]): void {
    for (const m of this.aimMarks) m.destroy()
    this.aimMarks = tiles.map((i, k) => {
      const [, y, px, py] = this.tilePos(i)
      return this.pic(px, py, A, 'hex_attack').setOrigin(0, 0).setDepth(this.gd(py)).setAlpha(k ? 0.4 : 0.6).setTint(k ? 0xffb35e : 0xffffff)
    })
  }

  /** Odpal obřího žaludu: vzlet z praku, pád na cíl, záblesk, otřes a dým přes zasažená pole. */
  private async playAcorn(ev: Extract<GameEvent, { e: 'acorn' }>, sp: number): Promise<void> {
    const mine = ev.by === this.host.me
    const seeFrom = mine || this.seen(ev.from[0], ev.from[1]), seeTo = mine || this.seen(ev.to[0], ev.to[1])
    if (!seeFrom && !seeTo) return
    const frame = this.hd('fx_bigacorn'), sc = frame.startsWith('h2_') ? 0.5 : 1
    const [fx, fy] = hexCenter(ev.from[0], ev.from[1]), [tx, ty] = hexCenter(ev.to[0], ev.to[1])
    if (seeFrom) {
      if (!this.inView(ev.from[0], ev.from[1], 60)) { this.centerOn(ev.from[0], ev.from[1]); await this.wait(320) }
      sfx('launch')
      this.cameras.main.shake(160, 0.004)
      const up = this.pic(fx - 8, fy - 8, A, frame).setScale(sc).setDepth(D_FOG + 20)
      this.fx('smoke', 'fx_smoke_0', fx, fy - 4)
      this.tweens.add({ targets: up, angle: 540, duration: 620 * sp })
      await this.tween({ targets: up, x: fx + Math.sign(tx - fx || 1) * 70, y: fy - 260, scale: sc * 1.8, duration: 620 * sp, ease: 'Quad.easeOut' })
      up.destroy()
    }
    if (!seeTo) return
    if (!this.inView(ev.to[0], ev.to[1], 80)) { this.centerOn(ev.to[0], ev.to[1]); await this.wait(360) }
    const shadow = this.blob(tx, ty + 6, 10, 5, 0x0a1024, 0.5, D_FOG + 19)
    const down = this.pic(tx - Math.sign(tx - fx || 1) * 60, ty - 280, A, frame).setScale(sc * 2.2).setDepth(D_FOG + 20)
    sfx('whistle')
    this.tweens.add({ targets: down, angle: 400, duration: 520 * sp })
    this.tweens.add({ targets: shadow, scaleX: shadow.scaleX * 5, scaleY: shadow.scaleY * 5, duration: 520 * sp, ease: 'Quad.easeIn' })
    await this.tween({ targets: down, x: tx, y: ty, duration: 520 * sp, ease: 'Quad.easeIn' })
    down.destroy(); shadow.destroy()
    sfx('blast')
    elegy()
    if (!this.calm) { this.cameras.main.flash(260, 255, 244, 200); this.cameras.main.shake(ev.razed ? 700 : 480, ev.razed ? 0.016 : 0.011) }
    // Rázová vlna: dva prstence a dým na všech zasažených polích.
    for (const [r, delay, col] of [[90, 0, 0xfff0a0], [130, 110, 0xf08a2c]] as [number, number, number][]) {
      const ring = this.blob(tx, ty, 12, 8, col, 0.75, D_FOG + 18)
      this.tweens.add({ targets: ring, scaleX: ring.scaleX * r / 12, scaleY: ring.scaleY * r / 12, alpha: 0, delay, duration: 520, ease: 'Quad.easeOut', onComplete: () => ring.destroy() })
    }
    this.fx('hit', 'fx_hit_0', tx, ty - 3, 2)
    for (let dir = 0; dir < 6; dir++) {
      const [nx, ny] = neighborXY(ev.to[0], ev.to[1], dir)
      const [cx, cy] = hexCenter(nx, ny)
      this.time.delayedCall(60 + dir * 45, () => this.fx('smoke', 'fx_smoke_0', cx, cy - 2, 1.5))
    }
    this.fx('smoke', 'fx_smoke_0', tx, ty - 6, 2.5)
    this.floater?.(tx, ty - 18, ev.razed ? 'sídlo zničeno' : 'zásah', '#ff6b5e')
    await this.wait(620)
  }

  showBorder(options: number[], next: number): void {
    for (const i of options) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_move').setOrigin(0, 0).setTint(0xb872ea).setAlpha(0.6).setDepth(this.gd(py)))
      this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(0xb872ea).setAlpha(0.7).setDepth(this.gd(py) - 0.01))
    }
    if (next >= 0) {
      const [, , px, py] = this.tilePos(next)
      this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(0xd9a3ff).setDepth(this.gd(py)))
    }
  }

  /** Zvýrazní pole, která město rodu `nation` obdělává. Ve zvířecím světě je na nich hlava příslušného druhu. */
  showWorked(tiles: number[], owned: number[], nation: string): void {
    this.clearMarks()
    const own = `mark_worked_${nation}`
    const head = this.textures.get(A).has(own) ? own : 'mark_worked'
    for (const i of owned) {
      const [, y, px, py] = this.tilePos(i)
      if (tiles.includes(i)) {
        // Obdělávané pole: výrazný zlatý rám a hlava obyvatele.
        this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(0xffd23a).setDepth(this.gd(py)))
        this.marks.push(this.pic(px, py, A, head).setOrigin(0, 0).setDepth(D_FOG - 11))
      } else {
        this.marks.push(this.pic(px, py, A, 'hex_mask').setOrigin(0, 0).setTint(0x0a1024).setAlpha(0.38).setDepth(y * 10 + 5))
      }
    }
  }

  /** Pole, kde mohou vybraní hrabáči něco postavit: zelený rám a zmenšená ikona vylepšení. */
  private markTweens: Phaser.Tweens.Tween[] = []

  /** Žárovka na poli, které rádce doporučuje. */
  private tipIcon(i: number): void {
    const [, , px, py] = this.tilePos(i)
    this.marks.push(this.pic(px + 25, py + 7, A, 'ic_tip').setDepth(D_FOG - 9))
  }

  /** Šedobílé obrázky vylepšení a města pro návrhy na mapě (textura „ghost“). */
  makeGhosts(): void { textures.makeGhosts(this) }

  /** Návrh na mapě: šedobílý obrázek, který pomalu bliká, aby nešel splést s hotovou stavbou. */
  private ghost(frame: string, x: number, y: number, scale: number, blink = true, alpha = 0.95): void {
    const has = this.textures.get('ghost').has(frame)
    const img = this.add.image(x, y, has ? 'ghost' : A, frame).setScale(scale).setAlpha(alpha).setDepth(D_FOG - 11)
    this.marks.push(img)
    if (blink && !this.calm) this.markTweens.push(this.tweens.add({ targets: img, alpha: 0.3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }))
  }

  /**
   * Návrhy pro hrabáče: na každém poli malý, tlumený obrázek toho, co se tam hodí. Jen nejlepší návrh je větší,
   * bliká, má rám a žárovku – ostatní mapu nezahlcují.
   */
  showJobs(jobs: { i: number; job: string }[], best = -1): void {
    if (best >= 0) this.tipIcon(best)
    for (const { i, job } of jobs) {
      const [, y, px, py] = this.tilePos(i)
      const top = i === best
      if (top) this.marks.push(this.pic(px, py, A, 'hex_move').setOrigin(0, 0).setTint(0xe8ecf5).setAlpha(0.7).setDepth(this.gd(py)))
      const imp = this.host.state.tiles[i].imp
      this.ghost(job === 'repair' ? (imp ? `i_${imp}` : 'road_c') : `i_${job}`, px + 16, py + 13, top ? 0.5 : 0.36, top, top ? 0.95 : 0.5)
    }
  }

  /** Doporučená místa pro sídlo: světlý rám a blikající šedobílé sídlo hráčova rodu, nejlepší místo větší. */
  showSites(sites: { i: number; best: boolean }[], nation: string): void {
    for (const { i, best } of sites) {
      if (best) this.tipIcon(i)
      const [, , px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(best ? 0xffffff : 0xcfd5e2).setAlpha(best ? 1 : 0.7).setDepth(this.gd(py)))
      this.ghost(`kcity_${nation}_1`, px + 16, py + 8, best ? 0.6 : 0.45)
    }
  }

  // ------------------------------------------------------------ animace událostí

  private wait(ms: number): Promise<void> { return new Promise(r => this.time.delayedCall(ms, () => r())) }
  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise(r => this.tweens.add({ ...cfg, onComplete: () => r() }))
  }

  private seen(x: number, y: number): boolean {
    const s = this.host.state
    return !!s.players[this.host.me].visible[idx(s, x, y)]
  }

  private fx(key: string, frame: string, x: number, y: number, scale = 1): void {
    const hd = this.fine && this.anims.exists(`${key}h`) && this.textures.get(A).has(`h2_${frame}`)
    const sp = this.add.sprite(x, y, A, hd ? `h2_${frame}` : frame).setDepth(D_FOG - 5).setScale(hd ? scale * 0.5 : scale).setAlpha(scale < 1 ? 0.7 : 1)
    sp.play(hd ? `${key}h` : key)
    sp.once('animationcomplete', () => sp.destroy())
  }

  /** Cákance: `n` kapek vyletí obloukem z bodu a dopadnou kolem. */
  private splat(x: number, y: number, colors: number[], n: number): void {
    for (let i = 0; i < n; i++) {
      const dx = (Math.random() - 0.5) * 26, up = 5 + Math.random() * 11, r = this.add.rectangle(x, y, 1 + (i % 2), 1 + (i % 3 === 0 ? 1 : 0), colors[i % colors.length]).setDepth(D_FOG - 5)
      this.tweens.add({ targets: r, x: x + dx, duration: 420, ease: 'Linear' })
      this.tweens.add({ targets: r, y: y - up, duration: 160, ease: 'Quad.easeOut', onComplete: () => this.tweens.add({ targets: r, y: y + FEET - 2 + Math.random() * 5, duration: 260, ease: 'Quad.easeIn', onComplete: () => this.tweens.add({ targets: r, alpha: 0, delay: 500, duration: 300, onComplete: () => r.destroy() }) }) })
    }
  }

  floater?: (wx: number, wy: number, text: string, color: string) => void

  get busy(): boolean { return this.playing }

  /** Přehraje události z pravidel. Stav hry už je změněný – po skončení se zobrazení srovná. */
  async play(events: GameEvent[], fast = false): Promise<void> {
    if (!this.ready) return
    this.playing = true
    const spAll = fast ? 0.55 : 1
    const sp = spAll
    const gen = this.gen
    try {
      for (let n = 0; n < events.length; n++) {
        // Mezitím začala jiná hra: zbytek událostí patří té minulé.
        if (gen !== this.gen) break
        const ev = events[n]
        if (ev.e === 'sound') { sfx(ev.id); continue }
        if (ev.e === 'season') continue
        // Prohození dvou jednotek: druhá vyrazí zároveň s první, jinak by na chvíli stály na sobě.
        const nx = events[n + 1]
        if (ev.e === 'move' && nx?.e === 'move' && ev.path.length === 2 && nx.path.length === 2 && ev.path[0][0] === nx.path[1][0] && ev.path[0][1] === nx.path[1][1] && ev.path[1][0] === nx.path[0][0] && ev.path[1][1] === nx.path[0][1]) {
          const other = this.units.get(nx.unit)
          if (other && (nx.owner === this.host.me || this.seen(nx.path[0][0], nx.path[0][1]))) {
            const [cx, cy] = hexCenter(nx.path[1][0], nx.path[1][1])
            other.c.setVisible(true)
            other.spr.setFlipX(cx < other.c.x - 1)
            this.stride(other, 190 * sp, 'walk')
            this.tweens.add({ targets: other.c, x: cx, y: cy - 2, duration: 190 * sp, ease: 'Sine.easeInOut' })
          }
          events.splice(n + 1, 1)
        }
        if (ev.e === 'move') {
          const v = this.units.get(ev.unit)
          const vis = ev.owner === this.host.me || ev.path.some(p => this.seen(p[0], p[1]))
          if (!v || !vis) continue
          if (ev.owner === this.host.me) sfx('move')
          v.c.setVisible(true)
          const s = this.host.state
          const u = s.units.find(o => o.id === ev.unit)
          const last = ev.path.length - 1
          for (let k = 1; k <= last; k++) {
            const [hx, hy] = ev.path[k]
            const [cx, cy] = hexCenter(hx, hy)
            const back = cx < v.c.x - 1 ? -1 : cx > v.c.x + 1 ? 1 : v.spr.flipX ? -1 : 1
            v.spr.setFlipX(back < 0)
            v.extra?.forEach(im => im.setFlipX(back < 0))
            v.c.setDepth(Math.max(hy, ev.path[k - 1][1]) * 10 + 8)
            const water = isOpenWater(s, s.tiles[idx(s, hx, hy)])
            // Pozemní jednotka se při vstupu na vodu nalodí a na břehu zase vylodí už během cesty.
            if (u && !isNaval(u) && !UNITS[u.type].thief) {
              const own = s.players[u.owner]
              const swims = kin(own, 'aur') || kin(own, 'thal')
              let frame = this.unitFrame(water ? (kin(own, 'lume') ? u.type : swims ? `${u.type}_s` : 'boat') : u.type, own.nation)
              if (!this.textures.get(A).has(frame)) frame = this.unitFrame(water ? 'boat' : u.type, own.nation)
              if (v.key !== frame) { const sc = this.unitScale(frame); v.spr.setFrame(frame).setScale(sc).setOrigin(0.5, 0.5); v.key = frame; v.extra?.forEach(im => im.setFrame(frame).setScale(sc).setOrigin(0.5, 0.5)); if (boneClips.bonesOf(this, v)) boneClips.rest(this, v) }
            }
            // Rozjezd a dojezd jsou pomalejší, uprostřed cesty jde jednotka plynule bez zastavování na každém poli.
            const first = k === 1, end = k === last
            // Kreslená chůze z kostí má svůj krok: pole trvá déle, aby z ní nebyl běh.
            const dur = (first && end ? 190 : first || end ? 160 : 115) * sp * (boneClips.bonesOf(this, v)?.set.clips.chuze ? 2.4 : 1)
            const mounted = !!u && !!UNITS[u.type].mounted
            // Zvířata se hýbou po svém: sovy letí, bobři a vydry ve vodě plavou, vlci a lišky skáčou, medvědi se kolébají…
            const pl = u ? s.players[u.owner] : undefined
            const style = kin(pl, 'lume') ? 'fly' : water && (kin(pl, 'aur') || kin(pl, 'thal')) ? 'swim' : water || mounted ? null
              : kin(pl, 'tark') ? 'bound' : kin(pl, 'sylv') ? 'trot' : kin(pl, 'zahi') ? 'scurry' : kin(pl, 'morv') ? 'lumber' : kin(pl, 'khar') || kin(pl, 'aur') || kin(pl, 'thal') ? 'waddle' : null
            this.stride(v, dur, style ?? (water ? 'sail' : mounted ? 'ride' : 'walk'))
            if (!fast || k % 2) this.trail(v.c.x, v.c.y, water, back)
            await this.tween({ targets: v.c, x: cx, y: cy - 2, duration: dur, ease: first && end ? 'Sine.easeInOut' : first ? 'Sine.easeIn' : end ? 'Sine.easeOut' : 'Linear' })
          }
        } else if (ev.e === 'attack') {
          if (ev.target !== undefined) { const by = ev.kind ?? this.host.state.units.find(u => u.id === ev.unit)?.type; if (by) this.killers.set(ev.target, by) }
          // Viditelnost se počítá ze stavu po tahu: padla-li hráčova jednotka, pole už nevidí. Proto stačí i to,
          // že na cílovém poli ještě stojí zobrazená jednotka (hráčova vlastní nebo ta, kterou před tahem viděl).
          // Útok na hráče (jeho jednotku nebo sídlo) se ukáže vždy, i když pole po tahu už nevidí, a v plné délce:
          // kamera na místo dojede, útočník se odkryje a po ráně zůstane chvíle na přečtení škody.
          const onMe = ev.vs === this.host.me && ev.owner !== this.host.me
          const vis = onMe || this.seen(ev.to[0], ev.to[1]) || this.seen(ev.from[0], ev.from[1]) || ev.owner === this.host.me || this.shownAt(ev.to[0], ev.to[1])
          if (!vis) continue
          const v = this.units.get(ev.unit)
          const [fx, fy] = hexCenter(ev.from[0], ev.from[1])
          const [tx, ty] = hexCenter(ev.to[0], ev.to[1])
          const sp = onMe ? 1 : spAll
          if (onMe) {
            v?.c.setVisible(true)
            if (!this.inView(ev.to[0], ev.to[1], 60)) { this.centerOn(ev.to[0], ev.to[1]); await this.wait(420) }
            this.ping(ev.to[0], ev.to[1])
            await this.wait(180)
          } else if (ev.owner !== this.host.me && !this.inView(ev.to[0], ev.to[1], 10)) { this.centerOn(ev.to[0], ev.to[1]); await this.wait(280) }
          if (v) v.spr.setFlipX(tx < fx)
          // Klipy z kostí: postaví se, vezme nástroj do tlapky a udeří; do snímku zásahu se čeká, návrat na čtyři doběhne sám.
          const b0 = v && !this.calm ? boneClips.bonesOf(this, v) : null, bones = b0?.set.clips.utok ? b0 : null
          // Cíl šikmo nahoře nebo dole: útok s nakloněným mířením (`utok_n`, `utok_d`), se zrcadlením šest směrů.
          const slope = Math.atan2(ty - fy, Math.abs(tx - fx)), aimed = slope < -0.3 && bones?.set.clips.utok_n ? 'utok_n' : slope > 0.3 && bones?.set.clips.utok_d ? 'utok_d' : 'utok'
          if (v && bones) await new Promise<void>(hit => { void boneClips.play(this, v, ['vztyceni', 'taseni', aimed, 'navrat'], sp, hit).then(hit) })
          if (ev.ranged) {
            sfx('shoot')
            // Střelec se při výstřelu zakloní a trhne sebou zpět.
            if (v && !this.calm && !bones) this.tweens.add({ targets: v.spr, angle: (tx < fx ? 1 : -1) * 9, x: (tx < fx ? 1 : -1) * 1.5, duration: 70 * sp, yoyo: true, hold: 60, ease: 'Quad.easeOut', onComplete: () => { if (v.spr.active) { v.spr.setAngle(0); v.spr.x = 0 } } })
            // Stroj vrhá jeden kámen vysokým obloukem, střelci salvu šípů; zvířecí střelci to, co mají v tlapě.
            const shot = shotFor(this.host.state.players[ev.owner]?.nation, ev.kind, !!ev.siege)
            await this.lob(fx, fy - 4, tx, ty - 4, shot.frame, shot.n, (shot.n === 1 ? 420 : 300) * sp, shot.arc, shot.spin)
          } else if (v) {
            const ox = v.c.x, oy = v.c.y, dir = tx < fx ? -1 : 1
            // Nápřah a výpad jsou kreslené pózy (`_a1` přikrčení či záklon, `_a2` skok či předklon; sova a jezdec mají
            // místo výpadu snímek křídel či cvalu). Kdo je nemá, nakloní se postaru natočením obrázku.
            const hasF = (f: string) => this.textures.get(A).has(f)
            const windup = this.poseFrame(v.key, 'a1'), lunge = [this.poseFrame(v.key, 'a2'), this.poseFrame(v.key, 'w1')].find(hasF)
            if (bones) { /* pózy hraje klip */ } else if (!this.calm && !v.gagging && lunge) {
              if (hasF(windup)) v.spr.setFrame(windup)
              await this.tween({ targets: v.spr, x: -2 * dir, duration: 90 * sp, ease: 'Quad.easeOut' })
              v.spr.setFrame(lunge); v.spr.x = 0
              this.time.delayedCall(230 * sp, () => { if (v.spr.active && v.spr.frame.name === lunge) v.spr.setFrame(v.key) })
            } else {
              await this.tween({ targets: v.spr, angle: -14 * dir, duration: 80 * sp, ease: 'Quad.easeOut' })
              this.tweens.add({ targets: v.spr, angle: 20 * dir, duration: 90 * sp, ease: 'Quad.easeIn', onComplete: () => { this.tweens.add({ targets: v.spr, angle: 0, duration: 160 * sp, ease: 'Quad.easeOut' }) } })
            }
            const reach = bones ? 0.25 : 0.55 // kreslený výpad už vpřed vede sám
            await this.tween({ targets: v.c, x: ox + (tx - fx) * reach, y: oy + (ty - fy) * reach, duration: 90 * sp, ease: 'Quad.easeIn' })
            if (!this.calm) {
              const hd = this.fine && this.textures.get(A).has('h2_fx_slash_0')
              const sl = this.add.sprite(ox + (tx - fx) * 0.78, oy + (ty - fy) * 0.78 - 2, A, hd ? 'h2_fx_slash_0' : 'fx_slash_0').setScale(hd ? 0.5 : 1).setDepth(D_FOG - 4).setFlipX(dir < 0)
              sl.play(hd ? 'slashh' : 'slash'); sl.once('animationcomplete', () => sl.destroy())
            }
            this.tweens.add({ targets: v.c, x: ox, y: oy, duration: 130 * sp, ease: 'Quad.easeOut' })
          }
          sfx('hit')
          this.fx('hit', 'fx_hit_0', tx, ty - 3)
          this.cameras.main.shake(90, 0.0025)
          // Zasažený sebou trhne od útočníka a krátce zčervená.
          for (const [id, d] of this.units) {
            if (id === ev.unit || !d.c.visible || Math.hypot(d.c.x - tx, d.c.y - (ty - 2)) > 9) continue
            const len = Math.hypot(tx - fx, ty - fy) || 1
            d.spr.setTint(0xff8a80)
            this.tweens.add({ targets: d.spr, x: (tx - fx) / len * 3, y: (ty - fy) / len * 2, duration: 70 * sp, yoyo: true, ease: 'Quad.easeOut', onComplete: () => { if (d.spr.active) { d.spr.setPosition(0, 0); d.spr.clearTint() } } })
          }
          if (ev.city && ev.left) this.host.onCityHit?.(ev.to[0], ev.to[1], ev.left[0], ev.left[1])
          if (ev.hp) { this.hitHp(ev.target, ev.hp[0]); this.hitHp(ev.unit, ev.hp[1]) }
          if (ev.dmgDef) this.floater?.(tx, ty - 10, `−${ev.dmgDef}`, '#ff6b5e')
          if (ev.dmgAtt) this.floater?.(fx, fy - 10, `−${ev.dmgAtt}`, '#ffb35e')
          await this.wait((onMe ? 520 : 230) * sp)
        } else if (ev.e === 'shrink') {
          // Úbytek obyvatel ve vlastním městě: číslo vyletí nad město, ať ho hráč nepřehlédne.
          const c = this.host.state.cities.find(o => o.id === ev.city)
          if (!c || c.owner !== this.host.me || ev.why === 'settler') continue
          const [tx, ty] = hexCenter(ev.x, ev.y)
          sfx('steal')
          this.cameras.main.shake(120, 0.003)
          this.floater?.(tx, ty - 16, `−${ev.n} obyvatel`, '#ff6b5e')
          await this.wait(420 * sp)
        } else if (ev.e === 'cityShot') {
          if (ev.target !== undefined) this.killers.set(ev.target, 'archer')
          if (!this.seen(ev.to[0], ev.to[1]) && !this.shownAt(ev.to[0], ev.to[1])) continue
          const [fx, fy] = hexCenter(ev.from[0], ev.from[1])
          const [tx, ty] = hexCenter(ev.to[0], ev.to[1])
          sfx('shoot')
          await this.lob(fx, fy - 10, tx, ty - 4, 'fx_arrow', 3, 320 * sp, 0.3)
          this.fx('hit', 'fx_hit_0', tx, ty - 3)
          this.hitHp(ev.target, ev.hp)
          this.floater?.(tx, ty - 10, `−${ev.dmg}`, '#ff6b5e')
          await this.wait(160 * sp)
        } else if (ev.e === 'die') {
          const v = this.units.get(ev.unit)
          if (!v) continue
          this.units.delete(ev.unit)
          v.work?.stop()
          // Jednotka, kterou hráč před tahem viděl (vlastní vždy), padne viditelně – i když pole po její smrti zmizelo v mlze.
          if (v.c.visible) {
            const mine = this.mineView.has(ev.unit)
            let g: ReturnType<MapScene['gore']> = null
            if (mine && !this.inView(ev.x, ev.y, 6)) { this.centerOn(ev.x, ev.y); await this.wait(260) }
            if (!ev.leave) sfx('die')
            v.bar.setVisible(false); v.barBg.setVisible(false)
            v.rank?.setVisible(false); v.promo?.setVisible(false); v.up?.setVisible(false); v.fort?.setVisible(false)
            if (this.calm) await this.tween({ targets: v.c, alpha: 0, duration: 300 })
            else if (ev.leave) {
              // Odchod, ne smrt (veverka s lupem, odplouvající piráti, rozpuštěná či darovaná jednotka): poskočí, odběhne směrem, kam se dívá, a ztratí se.
              const dir = v.spr.flipX ? -1 : 1
              await this.tween({ targets: v.c, y: v.c.y - 4, duration: 90, ease: 'Quad.easeOut' })
              await this.tween({ targets: v.c, x: v.c.x + 14 * dir, y: v.c.y + 4, alpha: 0, duration: 340, ease: 'Quad.easeIn' })
            } else if ((g = this.gore(v, ev.unit, ev.x, ev.y))) {
              // Drsná smrt: malovaný okamžik smrti místo figurky, po chvíli ostatky, které na poli zůstanou ležet.
              // Nic nepřeroste živou figurku: okamžik smí být o něco vyšší (výskok, krev), ostatky o něco širší (louže).
              const b = this.body(v), fm = this.textures.getFrame(g.key, g.m), fo = this.textures.getFrame(g.key, g.o)
              const sm = b ? Math.min(0.25, b.w * 1.3 / fm.width, b.h * 1.15 / fm.height) : 0.25, so = b ? Math.min(0.25, b.w * 1.15 / fo.width, b.h * 1.1 / fo.height) : 0.25
              const c = v.c, at = this.add.image(0, FEET, g.key, g.m).setOrigin(0.5, 1).setScale(sm * 0.6).setFlipX(v.spr.flipX)
              for (const o of c.list as unknown as Phaser.GameObjects.Components.Visible[]) o.setVisible?.(false)
              c.add(at)
              this.cameras.main.shake(mine ? 160 : 90, 0.004)
              // Zásah: figurka vyskočí, splácne se a chvěje; od ní cáká krev (na vodě voda).
              const wet = isOpenWater(this.host.state, this.host.state.tiles[idx(this.host.state, ev.x, ev.y)])
              this.splat(c.x, c.y, wet ? [0x6fc3e8, 0xbfe6f7] : [0xc8141e, 0x8a0d14], 16)
              await this.tween({ targets: at, scaleX: sm * 0.88, scaleY: sm * 1.2, duration: 140, ease: 'Quad.easeOut' })
              await this.tween({ targets: at, scaleX: sm, scaleY: sm, duration: 260, ease: 'Back.easeOut' })
              this.tweens.add({ targets: at, x: 0.7, duration: 60, yoyo: true, repeat: 30 })
              if (mine) this.floater?.(c.x, c.y - 22, 'padl', '#ff6b5e')
              await this.wait(mine ? 1900 : 1600)
              this.tweens.killTweensOf(at)
              // Ostatky žuchnou na zem a louže se pod nimi rozlije.
              this.splat(c.x, c.y + 4, wet ? [0x6fc3e8, 0xbfe6f7] : [0xc8141e, 0x8a0d14], 8)
              const im = this.add.image(c.x, c.y + FEET, g.key, g.o).setOrigin(0.5, 0.8).setScale(so * 0.6, so * 1.32).setFlipX(v.spr.flipX).setDepth(ev.y * 10 + 3.9)
              this.tweens.add({ targets: im, scaleX: so, scaleY: so, duration: 420, ease: 'Bounce.easeOut' })
              this.corpses.push({ im, turn: this.host.state.turn })
            } else {
              // Zásah zčervená, jednotka se skácí na bok, chvíli leží a rozplyne se v prachu. Smrt se nezrychluje ani v rychlém přehrávání tahu soupeřů.
              const dir = v.spr.flipX ? 1 : -1
              v.spr.setTint(0xff6b5e)
              v.extra?.forEach(im => im.setTint(0xff6b5e))
              if (boneClips.bonesOf(this, v)?.set.clips.smrt) {
                // Kreslený pád na záda; zčervenání jen na okamžik zásahu.
                this.time.delayedCall(120, () => { if (v.spr.active) v.spr.clearTint() })
                await boneClips.play(this, v, ['smrt'], 1, undefined, true)
              } else {
                await this.tween({ targets: v.c, y: v.c.y - 3, duration: 90, ease: 'Quad.easeOut' })
                this.tweens.add({ targets: [v.spr, ...(v.extra ?? [])], angle: 82 * dir, duration: 230, ease: 'Quad.easeIn' })
                await this.tween({ targets: v.c, y: v.c.y + 7, duration: 230, ease: 'Bounce.easeOut' })
              }
              this.fx('smoke', 'fx_smoke_0', v.c.x, v.c.y + 2)
              if (mine) { this.cameras.main.shake(140, 0.004); this.floater?.(v.c.x, v.c.y - 14, 'padl', '#ff6b5e') }
              await this.wait(mine ? 260 : 120)
              await this.tween({ targets: v.c, alpha: 0, duration: 320, ease: 'Quad.easeIn' })
            }
          }
          this.killers.delete(ev.unit)
          this.dropView(v)
        } else if (ev.e === 'settle') {
          // Krysák z brlohu odchází za palisády nového svobodného kmene: dojde k městu a zmizí v něm (nepadá).
          const v = this.units.get(ev.unit)
          if (!v) continue
          this.units.delete(ev.unit)
          v.work?.stop()
          if (v.c.visible) {
            v.bar.setVisible(false); v.barBg.setVisible(false)
            v.rank?.setVisible(false); v.promo?.setVisible(false); v.up?.setVisible(false); v.fort?.setVisible(false)
            const [cx, cy] = hexCenter(ev.to[0], ev.to[1])
            // Všichni z brlohu jdou naráz, na doběhnutí se nečeká.
            this.tweens.add({ targets: v.c, x: cx, y: cy, alpha: 0, duration: 520, ease: 'Quad.easeIn', onComplete: () => this.dropView(v) })
          } else this.dropView(v)
        } else if (ev.e === 'route') {
          // Nová obchodní stezka: vidí ji majitel, majitel cíle a kdo na cíl dohlédne.
          const s = this.host.state
          const to = s.cities.find(c => c.id === ev.to), r = s.routes.find(o => o.owner === ev.owner && o.from === ev.from && o.to === ev.to)
          if (!to || !r || !(ev.owner === this.host.me || to.owner === this.host.me || this.seen(to.x, to.y))) continue
          const ms = playRoute(this, ev)
          if (!ms) continue
          await this.wait(ms * sp)
          const [cx, cy] = hexCenter(to.x, to.y)
          this.fx('smoke', 'fx_smoke_0', cx, cy - 4)
          if (ev.owner === this.host.me) this.floater?.(cx, cy - 16, `${yieldText(routeYield(s, r))} za tah`, '#ffd23a')
        } else if (ev.e === 'found') {
          if (!this.seen(ev.x, ev.y)) continue
          const [cx, cy] = hexCenter(ev.x, ev.y)
          sfx('found')
          this.fx('smoke', 'fx_smoke_0', cx, cy - 4)
          this.syncAll()
          await this.wait(200 * sp)
        } else if (ev.e === 'acorn') {
          await this.playAcorn(ev, sp)
        } else if (ev.e === 'capture') {
          // Pád vlastního sídla hráč uvidí vždy: kamera na místo, kouř, nápis a chvíle na vstřebání.
          const lost = ev.from === this.host.me && ev.by !== this.host.me
          if (!lost && !this.seen(ev.x, ev.y)) continue
          const [cx, cy] = hexCenter(ev.x, ev.y)
          if (lost && !this.inView(ev.x, ev.y, 60)) { this.centerOn(ev.x, ev.y); await this.wait(420) }
          sfx(ev.by === this.host.me ? 'fanfare' : 'war')
          this.fx('smoke', 'fx_smoke_0', cx, cy - 6)
          this.cameras.main.shake(lost ? 420 : 200, lost ? 0.007 : 0.004)
          if (lost) {
            const c = this.host.state.cities.find(o => o.id === ev.city)
            this.floater?.(cx, cy - 18, c ? `${c.name} padlo!` : 'Sídlo padlo!', '#ff6b5e')
            await this.wait(1100)
          } else await this.wait(300 * sp)
        } else if (ev.e === 'spawn') {
          const s = this.host.state
          const u = s.units.find(o => o.id === ev.unit)
          if (!u || this.units.has(u.id)) continue
          const v = this.makeUnitView(u)
          v.key = this.frameOf(u)
          this.placeUnit(u, v)
          // Nová jednotka „vyskočí“ ze země, místo aby se jen objevila.
          if (v.c.visible) {
            const sc = v.c.scale
            v.c.setScale(sc * 0.4).setAlpha(0)
            this.tweens.add({ targets: v.c, scale: sc, alpha: 1, duration: 200 * sp, ease: 'Back.easeOut' })
          }
        }
      }
    } finally {
      this.playing = false
      this.syncAll()
    }
  }

  /** Jednotky, které se mají objevit ještě před animací (aby šly rozpohybovat). */
  /** Stojí na poli zobrazená jednotka? (Podle toho, co hráč viděl naposledy, ne podle stavu po tahu.) */
  private shownAt(hx: number, hy: number): boolean {
    const [cx, cy] = hexCenter(hx, hy)
    for (const v of this.units.values()) if (v.c.visible && Math.hypot(v.c.x - cx, v.c.y - (cy - 2)) < 12) return true
    return false
  }

  ensureUnitViews(): void {
    const s = this.host.state
    for (const u of s.units) if (!this.units.has(u.id)) { const v = this.makeUnitView(u); v.key = this.frameOf(u); this.placeUnit(u, v); v.c.setVisible(false) }
  }

  hostile(u: Unit): boolean { return atWar(this.host.state, this.host.me, u.owner) }
  /** Jméno jednotky tak, jak jí říká druh, kterému patří (ve zvířecím světě). */
  unitName(u: Unit): string { return kinUnitName(this.host.state.players[u.owner].nation, u.type) }
}
