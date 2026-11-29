// Vykreslení mapy v Phaseru: terén, města, jednotky, mlha války, zvýraznění a animace událostí.
import Phaser from 'phaser'
import { NATIONS, TERRAIN, UNITS } from '../game/data.ts'
import { ROW_H, TILE_W, hexCenter, hexDist, neighborXY, pixelToHex } from '../game/hex.ts'
import { atWar, hasRoad, idx, inMap, isCivilian, isNaval, resourceVisible, isEmbarked, pendingPromos, upgradeBlock, upgradeTarget } from '../game/rules.ts'
import { barbId, type GameEvent, type GameState, type Unit } from '../game/types.ts'
import { sfx } from '../audio.ts'
import { addNationFrames } from './nationArt.ts'
import { cursorCss, type CursorKind } from './cursor.ts'
import { paintGrid, paintGround } from './ground.ts'

export interface MapHost {
  state: GameState
  /** Hráč, z jehož pohledu se mapa kreslí. */
  me: number
  onTileClick(x: number, y: number, right: boolean, shift: boolean): void
  onHover(x: number, y: number): void
  onCameraMove(): void
}

interface UnitView { foe?: Phaser.GameObjects.Ellipse; fort?: Phaser.GameObjects.Image; rank?: Phaser.GameObjects.Image; promo?: Phaser.GameObjects.Image; up?: Phaser.GameObjects.Image; extra?: Phaser.GameObjects.Image[]; c: Phaser.GameObjects.Container; spr: Phaser.GameObjects.Image; bar: Phaser.GameObjects.Rectangle; barBg: Phaser.GameObjects.Rectangle; key: string; /** Pluje (loď nebo naloděná jednotka): houpe se na vlnách. */ afloat?: boolean; work?: Phaser.Tweens.Tween; tool?: Phaser.GameObjects.Image; job?: string }

const A = 'atlas'
const D_FOG = 100000

/**
 * Barva hranice na vodě: národ, jehož barva s mořem splývá (modrá, tyrkysová), tam má hranici výrazně zesvětlenou.
 */
function seaBorder(col: number): number {
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]
  const [r, g, b] = rgb(col)
  const near = [0x3d7bd0, 0x4cc0cc, 0x2c5fb4].some(w => { const [wr, wg, wb] = rgb(w); return Math.hypot(r - wr, g - wg, b - wb) < 80 })
  if (!near) return col
  const up = (v: number) => Math.round(v + (255 - v) * 0.72)
  return (up(r) << 16) | (up(g) << 8) | up(b)
}

/** Stálý „náhodný“ zlomek 0–1 pro pole a pořadové číslo (stejný při každém vykreslení). */
function hash01(x: number, y: number, k: number): number {
  let n = (Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(k + 7, 1274126177)) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
/** Pořadí vod při přechodech: mělčí přerůstá přes hranu do hlubší. */
const WATER_RANK: Record<string, number> = { deep: 0, ocean: 1, coast: 2 }
/** Drobnosti na prázdných polích podle terénu. */
const DECALS: Record<string, string[]> = {
  grass: ['d_flowers_1', 'd_grass_1', 'd_bush_1', 'd_flowers_2', 'd_rock_1', 'd_grass_1', 'd_bush_2', 'd_stump', 'd_pebbles'],
  plains: ['d_grass_2', 'd_flowers_3', 'd_drybush', 'd_rock_1', 'd_grass_2', 'd_bush_1', 'd_pebbles'],
  desert: ['d_cactus', 'd_rock_s', 'd_drybush', 'd_bones', 'd_rock_s', 'd_pebbles'],
  hills: ['d_rock_1', 'd_rock_2', 'd_bush_1', 'd_pebbles', 'd_grass_1'],
}
/** Konce hrany hexu ve směru 0–5 (od levého horního rohu obrázku pole). */
const EDGE_ENDS: [number, number, number, number][] = [[31, 8, 31, 24], [31, 24, 16, 31], [16, 31, 1, 24], [1, 24, 1, 8], [1, 8, 16, 1], [16, 1, 31, 8]]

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
  private marks: Phaser.GameObjects.Image[] = []
  private pathDots: Phaser.GameObjects.Image[] = []
  private cursor!: Phaser.GameObjects.Sprite
  private selRing!: Phaser.GameObjects.Sprite
  private dragging = false
  private dragStart = { x: 0, y: 0, sx: 0, sy: 0 }
  private zoomAcc = 0
  private keys!: Record<string, Phaser.Input.Keyboard.Key>
  private playing = false
  /** Obrázky, které se hýbou samy: lesy a tábory (snímek „_w“), stíny mraků, čas a krok oživení mapy. */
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
  private riverEdges: [number, number, number, number, number][] = []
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
  grid = (() => { try { return localStorage.getItem('hex4x-grid') === '1' } catch { return false } })()
  private gridLayer?: Phaser.GameObjects.Image
  private gridKey = ''

  setGrid(on: boolean): void {
    this.grid = on
    try { localStorage.setItem('hex4x-grid', on ? '1' : '0') } catch { /* nic */ }
    if (this.ready && this.host?.state) this.syncGrid()
  }

  /** Vytvoří, ukáže nebo schová vrstvu mřížky. Maluje se jen jednou pro danou velikost mapy a hustotu krajiny. */
  private syncGrid(): void {
    if (!this.grid) { this.gridLayer?.setVisible(false); return }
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
  fine = (() => { try { return localStorage.getItem('hex4x-fine') !== '0' } catch { return true } })()

  /**
   * Kolik bodů plátna připadá na jeden bod okna: 2 v jemné grafice na displeji s dvojnásobnou hustotou (jemná
   * kresba je pak ostrá při každém přiblížení), jinak 1. Jiné hustoty displeje se nechávají na prohlížeči.
   */
  dpr = this.fine && window.devicePixelRatio === 2 ? 2 : 1
  /** Přiblížení mapy, jak ho vidí hráč (1–5); kamera má navíc násobek `dpr`. */
  private z = 2
  /** Nastaví hlavní soubor: přepočítá velikost plátna po změně `dpr`. */
  onResolution?: () => void

  /** Rám pod myší a rám výběru v podobě podle grafiky (volá se i při přepnutí). */
  private cursorArt(): void {
    const hd = this.fine && this.textures.get(A).has('h2_hex_cursor_0')
    this.cursor.setFrame(hd ? 'h2_hex_cursor_0' : 'hex_cursor_0').setScale(hd ? 0.5 : 1)
    this.selRing.setScale(hd ? 0.5 : 1).play(hd ? 'cursorh' : 'cursor')
  }

  private applyZoom(): void { this.cameras.main.setZoom(this.z * this.dpr); this.groundFilter() }

  setFine(on: boolean): void {
    this.fine = on
    const dpr = on && window.devicePixelRatio === 2 ? 2 : 1
    if (dpr !== this.dpr) {
      // Střed záběru zůstane na místě i po změně rozlišení plátna.
      const mid = this.ready ? this.viewRect : null
      this.dpr = dpr
      this.onResolution?.()
      if (this.ready) { this.applyZoom(); if (mid) this.cameras.main.centerOn(mid.centerX, mid.centerY) }
    }
    try { localStorage.setItem('hex4x-fine', on ? '1' : '0') } catch { /* nic */ }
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
    const smooth = this.groundScale > 1 && Math.round(this.cameras.main.zoom) % 2 === 1 // lichý počet bodů plátna na pixel kresby
    for (const key of ['ground', 'grid']) if (this.textures.exists(key)) this.textures.get(key).setFilter(smooth ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST)
  }
  /** Měkké okraje mlhy a zastínění na hranách polí a jejich otisk, ať se nepřestavují zbytečně. */
  private soft: Phaser.GameObjects.Image[][] = []
  private softSig: string[] = []
  private snowAt = 30
  private ambientAcc = 0
  private tick = 0
  private flockAt = 40
  private selId = -1
  private calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  private ready = false
  lastHover: [number, number] = [-1, -1]

  constructor() { super('map') }

  preload(): void {
    this.load.atlas(A, 'assets/atlas.png', 'assets/atlas.json')
  }

  create(): void {
    addNationFrames(this.textures, A) // u_<typ>_<národ>, city_<n>_<národ> přebarvené za běhu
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
    this.z = this.defaultZoom()
    this.applyZoom()
    this.input.mouse?.disableContextMenu()
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT', false) as Record<string, Phaser.Input.Keyboard.Key>

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.dragging = false
      this.dragStart = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY }
    })
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown && !p.rightButtonDown()) {
        const dx = p.x - this.dragStart.x, dy = p.y - this.dragStart.y
        if (!this.dragging && Math.hypot(dx, dy) > 6 * this.dpr) this.dragging = true
        if (this.dragging) {
          cam.setScroll(this.dragStart.sx - dx / cam.zoom, this.dragStart.sy - dy / cam.zoom)
          this.clampCamera()
          this.host.onCameraMove()
        }
      }
      this.updateHover(p)
    })
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.dragging) { this.dragging = false; return }
      if (!this.host?.state) return
      const [x, y] = pixelToHex(p.worldX, p.worldY)
      if (inMap(this.host.state, x, y)) this.host.onTileClick(x, y, p.button === 2, !!(p.event as MouseEvent | undefined)?.shiftKey)
    })
    this.input.on('wheel', (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      this.zoomAcc += dy
      if (Math.abs(this.zoomAcc) < 60) return
      const dir = this.zoomAcc > 0 ? -1 : 1
      this.zoomAcc = 0
      this.zoomBy(dir, p)
    })
    this.scale.on('resize', () => { this.clampCamera(); this.host?.onCameraMove() })
    this.ready = true
    this.events.emit('ready')
  }

  private defaultZoom(): number { return window.innerWidth >= 1200 && window.innerHeight >= 700 ? 3 : 2 }

  zoomBy(dir: number, p?: Phaser.Input.Pointer): void {
    const cam = this.cameras.main
    const z = Phaser.Math.Clamp(this.z + dir, 1, 5)
    if (z === this.z) return
    const wx = p ? p.worldX : cam.midPoint.x, wy = p ? p.worldY : cam.midPoint.y
    const px = p ? p.x : cam.width / 2, py = p ? p.y : cam.height / 2
    this.z = z
    this.applyZoom()
    // Bod pod kurzorem zůstane na místě.
    cam.centerOn(wx - (px - cam.width / 2) / cam.zoom, wy - (py - cam.height / 2) / cam.zoom)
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

  update(_t: number, dt: number): void {
    if (!this.host?.state) return
    this.ambient(dt)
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
    if (dx || dy) {
      const sp = (520 / this.z) * (dt / 1000)
      cam.setScroll(cam.scrollX + dx * sp, cam.scrollY + dy * sp)
      this.clampCamera()
      this.host.onCameraMove()
    }
  }

  private updateHover(p: Phaser.Input.Pointer): void {
    const s = this.host?.state
    if (!s) return
    const [x, y] = pixelToHex(p.worldX, p.worldY)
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
    const v = this.viewRect
    const m = margin / this.z
    return cx > v.x + m && cx < v.right - m && cy > v.y + m * 1.6 && cy < v.bottom - m * 2.4
  }

  worldToScreen(wx: number, wy: number): [number, number] {
    const cam = this.cameras.main
    const v = this.viewRect
    // Výsledek je v bodech okna (pro rozhraní), ne plátna.
    return [(wx - v.x) * this.z, (wy - v.y) * this.z]
  }

  get zoom(): number { return this.z }
  /** Viditelný výřez světa spočítaný přímo ze scrollu a zoomu (cam.worldView se obnovuje až při vykreslení a hned po posunu či zoomu je zastaralý). */
  get viewRect(): Phaser.Geom.Rectangle {
    const cam = this.cameras.main
    const w = cam.width / cam.zoom, h = cam.height / cam.zoom
    return new Phaser.Geom.Rectangle(cam.scrollX + cam.width / 2 - w / 2, cam.scrollY + cam.height / 2 - h / 2, w, h)
  }

  // ------------------------------------------------------------ stavba mapy

  /** Zahodí vše a připraví scénu na novou hru. */
  reset(): void {
    if (!this.ready) return
    for (const a of this.tileStatic) a?.forEach(o => o.destroy())
    for (const a of this.tileDyn) a?.forEach(o => o.destroy())
    for (const f of this.fog) f?.destroy()
    for (const f of this.dim) f?.destroy()
    for (const b of this.borders) b.destroy()
    for (const u of this.units.values()) { u.work?.stop(); u.c.destroy() }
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
    const sig = `${S}${this.fine ? 'f' : ''}:${st.W}x${st.H}:${st.tiles.map(t => t.t[0] + t.variant).join('')}`
    if (sig === this.groundSig && this.ground?.active) { this.syncGrid(); return }
    this.groundSig = sig
    this.groundScale = S
    for (const o of [this.ground, this.surf, this.sea, this.lightLayer, this.depthLayer, ...this.shimmer]) o?.destroy()
    this.shimmer = []
    if (this.anims.exists('surf')) this.anims.remove('surf')
    for (const key of ['ground', 'sea', 'light', 'depth', 'surf0', 'surf1', 'surf2', 'surf3']) if (this.textures.exists(key)) this.textures.remove(key)
    const art = paintGround(st, this.deep, S)
    const put = (key: string, img: ImageData, smooth = false) => {
      const tex = this.textures.createCanvas(key, img.width, img.height)!
      tex.getContext().putImageData(img, 0, 0)
      tex.refresh()
      if (smooth) tex.setFilter(Phaser.Textures.FilterMode.LINEAR)
    }
    put('ground', art.ground)
    put('sea', art.sea)
    art.shore.forEach((img, f) => put(`surf${f}`, img))
    // Odspodu: podklad moře (−40), animovaná vodní pole (−30), hloubka moře (−25), krajina (−20), příboj (−19), světlo (−18).
    this.sea = this.add.image(0, 0, 'sea').setOrigin(0, 0).setDepth(-40)
    this.ground = this.add.image(0, 0, 'ground').setOrigin(0, 0).setScale(1 / S).setDepth(-20)
    this.groundFilter()
    this.anims.create({ key: 'surf', frames: [0, 1, 2, 3].map(f => ({ key: `surf${f}` })), frameRate: 2.5, repeat: -1 })
    this.surf = this.add.sprite(0, 0, 'surf0').setOrigin(0, 0).setDepth(-19)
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

  /** Podoba vodního pole: vzdálený oceán je hlubina. */
  private waterLook(x: number, y: number): string {
    const s = this.host.state
    const i = idx(s, x, y)
    return s.tiles[i].t === 'ocean' && this.deep[i] ? 'deep' : s.tiles[i].t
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
      const sp = this.add.sprite(px, py, A, `t_${look}_0`).setOrigin(0, 0).setDepth(-30)
      sp.play({ key: look, startFrame: (x + y * 2) % 4 })
      objs.push(sp)
      for (let dir = 0; dir < 6; dir++) {
        const [nx, ny] = neighborXY(x, y, dir)
        if (!inMap(s, nx, ny) || TERRAIN[s.tiles[idx(s, nx, ny)].t].land) continue
        // Mělčí voda souseda přerůstá přes hranu sem.
        const other = this.waterLook(nx, ny)
        if (WATER_RANK[other] > WATER_RANK[look]) objs.push(this.pic(px, py, A, `blend_${other}_${look}_${dir}`).setOrigin(0, 0).setDepth(-29))
      }
    } else if (t.t === 'mountain') {
      const mv = 1 + ((t.variant + x * 7 + y * 13) % 2)
      const hd = this.fine && this.textures.get(A).has(`fh_mountain_${mv}`)
      objs.push(this.add.image(px, py - 16, A, hd ? `fh_mountain_${mv}` : `f_mountain_${mv}`).setOrigin(0, 0).setScale(hd ? 0.5 : 1).setDepth(d + 3))
    }
    // Řeky vedou po hranách pole; kreslí se nad hranicemi národů.
    if (t.river) for (let dir = 0; dir < 6; dir++) if (t.river & (1 << dir)) {
      const hd = this.fine && this.textures.get(A).has(`riverh_${dir}`)
      objs.push(this.add.image(px, py, A, hd ? `riverh_${dir}` : `river_${dir}`).setOrigin(0, 0).setScale(hd ? 0.5 : 1).setDepth(d + 2.5))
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
    let roads = 0
    if (t.road || city) {
      roads = 64
      for (let dir = 0; dir < 6; dir++) { const [nx, ny] = neighborXY(x, y, dir); if (inMap(s, nx, ny) && hasRoad(s, idx(s, nx, ny)) && (t.road || s.tiles[idx(s, nx, ny)].road)) roads |= 1 << dir }
    }
    const sig = `${roads}|${t.roadRuin ? 'x' : ''}|${t.forest ? 1 : 0}|${t.imp ?? ''}${t.ruin ? 'x' : ''}|${t.special ?? ''}|${res}|${city ? `${size}:${city.owner}` : ''}|${wonder ? 1 : 0}`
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
      const ff = fineFrame || `h2_${frame}`
      const hd = this.fine && this.textures.get(A).has(ff)
      const img = this.add.image(px, py - 16, A, hd ? ff : frame).setOrigin(0, 0).setScale(hd ? 0.5 : 1).setDepth(d + dd)
      objs.push(img); return img
    }
    // Jemná podoba vylepšení má dvě varianty; pole si vybere vždy stejnou.
    const impFine = (imp: string) => `ih_${imp}_${1 + Math.floor(hash01(x, y, 90) * 2)}`
    const sway = (frame: string, dd = 3) => { const img = tall(frame, dd); this.swaying.set(i, { imgs: [img], frames: [img.frame.name], camp: frame === 'f_camp', on: false }) }
    if (roads) {
      // Vypleněná cesta zůstává vidět, jen vybledlá.
      if (t.road) objs.push(this.pic(px, py, A, 'road_c').setOrigin(0, 0).setDepth(d + 1.4).setAlpha(t.roadRuin ? 0.4 : 1))
      for (let dir = 0; dir < 6; dir++) if (roads & (1 << dir)) objs.push(this.pic(px, py, A, `road_${dir}`).setOrigin(0, 0).setDepth(d + 1.5))
    }
    if (city) {
      const nation = city.state ? 'free' : s.players[city.owner].nation
      // Jemná grafika: město stojí na vyšlapané hlíně a vrhá měkký stín, aby do krajiny patřilo.
      if (this.fine) {
        objs.push(this.blob(px + 16, py + 22, 46 + size * 4, 30 + size * 2, 0xb99a64, 0.75, d + 0.3))
        objs.push(this.blob(px + 22, py + 25, 40 + size * 4, 22 + size * 2, 0x0a1024, 0.3, d + 0.35))
      }
      const cityImg = tall(`city_${size}_${nation}`, 4, `city_${size}h_${nation}`)
      this.flags.set(i, { img: cityImg, frame: cityImg.frame.name, on: false })
    } else {
      // Vypleněné vylepšení je ztmavlé a kouří se z něj.
      const ruined = (img: Phaser.GameObjects.Image) => { if (t.ruin) img.setTint(0x6a5a55) }
      if (t.imp === 'farm') ruined(tall('i_farm', 2, impFine('farm')))
      if (t.forest) this.plantForest(i, objs)
      if (res === 'deer') {
        // Jelen je samostatný obrázek: pase se a přechází (viz ambient).
        const img = this.pic(px + 9.5, py + 19, A, this.an('an_deer')).setScale(this.anScale()).setDepth(d + 4).setFlipX((x * 7 + y * 3) % 2 === 0)
        objs.push(img); this.deer.set(i, { img, home: px + 9.5, busy: 0 })
      } else if (res === 'fish') {
        // Ryba je samostatný obrázek nad čeřící se hladinou: občas vyskočí (viz ambient).
        const water = this.pic(px + 9.5, py + 19, A, this.an('an_ripple')).setScale(this.anScale()).setDepth(d + 4)
        const img = this.pic(px + 9.5, py + 19, A, this.an('an_fish')).setScale(this.anScale()).setDepth(d + 4)
        objs.push(water, img); this.fish.set(i, { img, water, busy: 0 })
      } else if (res === 'wheat') {
        // Klasy se v poryvech větru naklánějí (viz ambient).
        const img = this.pic(px, py, A, this.an('r_wheat')).setOrigin(0, 0).setScale(this.anScale()).setDepth(d + 4)
        objs.push(img); this.wheat.set(i, { img, on: false })
      } else if (res) objs.push(this.pic(px, py, A, this.an(`r_${res}`)).setOrigin(0, 0).setScale(this.anScale()).setDepth(d + 4))
      if (t.imp && t.imp !== 'farm') { if (this.fine) objs.push(this.blob(px + 20, py + 25, 30, 16, 0x0a1024, 0.28, d + 0.35)); ruined(tall(`i_${t.imp}`, 4, impFine(t.imp))) }
      if (t.imp && t.ruin) tall('i_ruin', 4.5)
      if (t.special === 'ruins') tall('f_ruins', 4)
      if (t.special === 'hut') tall('f_hut', 4)
      if (t.special === 'camp') sway('f_camp', 4)
      if (wonder) tall('f_wonder', 5)
      // Prázdné pole oživí pár drobností: kameny, keře, květy. Každé pole má jiné a vždy stejné.
      const list = DECALS[t.t]
      if (list && !roads && !t.imp && !t.forest && !t.res && !t.special && !wonder) {
        const r = hash01(x, y, 40 + t.variant)
        const n = r < 0.38 ? 0 : r < 0.8 ? 1 : 2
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
    // Jemná grafika: pod lesem tmavší lesní půda a stín, který z něj padá na jihovýchod. Skvrny sousedních polí splynou.
    if (this.fine) {
      objs.push(this.blob(px + 16, py + 20, 50, 38, 0x1d5230, 0.6, y * 10 + 0.2))
      objs.push(this.blob(px + 21, py + 24, 46, 32, 0x0a1024, 0.24, y * 10 + 0.25))
    }
    for (let k = 0; k < 12; k++) {
      // Vnější kruh šesti stromů sahá až k hraně pole (sousední lesy srostou), vnitřní kruh pěti a střed jej vyplní.
      // Sem tam strom chybí, ať les není všude stejně hustý.
      if (k > 0 && hash01(x, y, 100 + k) < 0.1) continue
      const outer = k >= 1 && k <= 6
      const ang = outer ? (k - 1) * Math.PI / 3 + 0.5 : (k - 7) * Math.PI * 0.4 + 1.1, rad = k === 0 ? 0 : outer ? 11 : 5.5
      const tx = Math.round(px + 16 + Math.cos(ang) * rad + (hash01(x, y, 110 + k) - 0.5) * 6)
      const ty = Math.round(py + 21 + Math.sin(ang) * rad * 0.72 + (hash01(x, y, 120 + k) - 0.5) * 5)
      const kind = KINDS[Math.floor(hash01(x, y, 130 + k) * KINDS.length)]
      // V jemné grafice strom ve dvojnásobném rozlišení (bez vlastního stínu – ten dělá měkká skvrna pod lesem).
      const hd = this.fine && this.textures.get(A).has(kind.replace('tr_', 'trh_'))
      const frame = hd ? kind.replace('tr_', 'trh_') : kind
      const img = this.add.image(tx, hd ? ty - 1 : ty, A, frame).setOrigin(0.5, 1).setScale(hd ? 0.5 : 1).setDepth(y * 10 + 3 + (ty - py) / 100)
      imgs.push(img); frames.push(frame); objs.push(img)
    }
    this.swaying.set(i, { imgs, frames, camp: false, on: false })
  }

  /** Jemná podoba obrázku převedená z hotového (`h2_<jméno>`, viz art/hd2.px.js), pokud je jemná grafika zapnutá a existuje. */
  private hd(frame: string): string { return this.fine && this.textures.get(A).has(`h2_${frame}`) ? `h2_${frame}` : frame }

  /** Obrázek z atlasu; v jemné grafice jeho jemná podoba zmenšená na polovinu, takže zabírá stejné místo. */
  private pic(x: number, y: number, key: string, frame: string): Phaser.GameObjects.Image {
    const f = key === A ? this.hd(frame) : frame
    return this.add.image(x, y, key, f).setScale(f.startsWith('h2_') ? 0.5 : 1)
  }

  /** Jméno snímku suroviny či zvěře: v jemné grafice jeho podoba ve dvojnásobném rozlišení (`rh_…`, `anh_…`). */
  private an(name: string): string {
    const hd = name.replace(/^an_/, 'anh_').replace(/^r_/, 'rh_')
    return this.fine && this.textures.get(A).has(hd) ? hd : name
  }
  /** Měřítko pro snímek z `an()`. */
  private anScale(): number { return this.fine && this.textures.get(A).has('anh_deer') ? 0.5 : 1 }

  /** Měkká barevná skvrna na zemi (stín, půda); roztahuje se s vyhlazením. */
  private blob(x: number, y: number, w: number, h: number, color: number, alpha: number, depth: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'blob').setDisplaySize(w, h).setTint(color).setAlpha(alpha).setDepth(depth)
  }

  private wonderTile = -1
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
    const me = s.players[this.host.me]
    this.wonderTile = this.findWonderTile()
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
    this.syncBorders()
    this.syncUnits()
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
      // Území městského státu (formálně barbarské) má vlastní neutrální barvu.
      const col = NATIONS[t.owner === barbId(s) ? 'free' : s.players[t.owner].nation].color
      for (let dir = 0; dir < 6; dir++) {
        const [nx, ny] = neighborXY(x, y, dir)
        const o = inMap(s, nx, ny) ? s.tiles[idx(s, nx, ny)].owner : -1
        if (o === t.owner) continue
        this.borders.push(this.pic(px, py, A, `border_${dir}`).setOrigin(0, 0).setTint(t.t === 'coast' || t.t === 'ocean' ? seaBorder(col) : col).setAlpha(0.9).setDepth(y * 10 + 2))
      }
    }
  }

  // ------------------------------------------------------------ život na mapě

  /** Drobné textury pro oživení mapy: pták ve dvou snímcích a stín mraku. */
  private makeAmbientTextures(): void {
    if (this.textures.exists('bird')) return
    const bird = this.textures.createCanvas('bird', 10, 3)!
    const b = bird.getContext()
    b.fillStyle = '#1a1426'
    // křídla nahoře, křídla dole
    for (const [x, y] of [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0], [5, 1], [6, 1], [7, 0], [8, 1], [9, 1]]) b.fillRect(x, y, 1, 1)
    bird.add('up', 0, 0, 0, 5, 3); bird.add('down', 0, 5, 0, 5, 3)
    bird.refresh()
    const cloud = this.textures.createCanvas('cloud', 40, 18)!
    const c = cloud.getContext()
    c.fillStyle = '#0a1024'
    for (const [cx, cy, rx, ry] of [[14, 10, 12, 6], [25, 8, 11, 6], [22, 12, 14, 5], [8, 12, 7, 4]]) {
      for (let y = 0; y < 18; y++) for (let x = 0; x < 40; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) c.fillRect(x, y, 1, 1)
    }
    cloud.refresh()
    // Měkký stín mraku pro jemnou grafiku: prolnuté kruhové přechody, roztahuje se s vyhlazením.
    const soft = this.textures.createCanvas('cloudSoft', 96, 48)!
    const g = soft.getContext()
    for (const [cx, cy, r] of [[34, 26, 22], [56, 22, 20], [50, 30, 24], [22, 30, 14], [72, 28, 16]]) {
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r)
      grad.addColorStop(0, 'rgba(10,16,36,0.55)'); grad.addColorStop(1, 'rgba(10,16,36,0)')
      g.fillStyle = grad; g.fillRect(0, 0, 96, 48)
    }
    soft.refresh()
    soft.setFilter(Phaser.Textures.FilterMode.LINEAR)
    // Měkká skvrna (bílá, hra ji barví): stín pod stavbami, lesní půda, hlína kolem měst.
    const blob = this.textures.createCanvas('blob', 64, 64)!
    const bg = blob.getContext()
    const rg = bg.createRadialGradient(32, 32, 0, 32, 32, 32)
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.55, 'rgba(255,255,255,0.72)'); rg.addColorStop(1, 'rgba(255,255,255,0)')
    bg.fillStyle = rg; bg.fillRect(0, 0, 64, 64)
    blob.refresh(); blob.setFilter(Phaser.Textures.FilterMode.LINEAR)
    // Vlny: světlé protáhlé hřebeny, které na sebe navazují přes okraje textury.
    const waves = this.textures.createCanvas('waves', 128, 128)!
    const wg = waves.getContext(), wi = wg.createImageData(128, 128)
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const u = x / 128 * Math.PI * 2, v = y / 128 * Math.PI * 2
      const a = Math.sin(u * 2 + Math.sin(v * 2) * 1.2) * Math.sin(v * 5 + Math.sin(u * 3) * 0.9)
      const i = (y * 128 + x) * 4
      wi.data[i] = 200; wi.data[i + 1] = 240; wi.data[i + 2] = 255; wi.data[i + 3] = Math.round(Math.max(0, a) ** 2.2 * 255)
    }
    wg.putImageData(wi, 0, 0)
    waves.refresh(); waves.setFilter(Phaser.Textures.FilterMode.LINEAR)
    if (!this.anims.exists('bird')) this.anims.create({ key: 'bird', frames: [{ key: 'bird', frame: 'up' }, { key: 'bird', frame: 'down' }], frameRate: 5, repeat: -1 })
  }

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
      if (on !== f.on) { f.on = on; f.img.setFrame(on ? f.frame.replace(/^(city_\dh?)_/, '$1_f_') : f.frame) }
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
    // Vybraná jednotka přešlapuje pořád, ostatní se jednou za čas zhoupnou; lodě se kolébají na vlnách.
    if (!this.playing) for (const [id, v] of this.units) {
      if (v.work) continue
      if (v.afloat) {
        const ph = (tick + id * 5) * 0.4
        v.spr.y = Math.sin(ph) > 0.3 ? -1 : 0
        v.spr.setAngle(Math.sin(ph - 0.8) * 2.5)
      } else v.spr.y = (id === this.selId ? tick % 6 : (tick + id * 7) % 41) < 2 ? -1 : 0
    }
    this.breeze(view, tick)
    // Kouř z komínů viditelných měst a jiskření Slunečního chrámu.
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
        const b = this.add.sprite(view.x - 20 - k * 9 - Math.random() * 4, y0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6, 'bird', 'up').setDepth(D_FOG + 3).setAlpha(0.85)
        b.play({ key: 'bird', startFrame: k % 2 })
        this.tweens.add({ targets: b, x: b.x + view.width + 120, y: b.y - 18, duration: dur, onComplete: () => b.destroy() })
      }
    }
  }

  /** Drobný život ve výřezu: poryvy větru v trávě, odlesky na řekách a motýli nad loukami. */
  private breeze(view: Phaser.Geom.Rectangle, tick: number): void {
    const s = this.host.state
    const me = s.players[this.host.me]
    const y0 = Math.max(0, Math.floor(view.y / ROW_H) - 1), y1 = Math.min(s.H - 1, Math.ceil(view.bottom / ROW_H))
    const x0 = Math.max(0, Math.floor(view.x / TILE_W) - 1), x1 = Math.min(s.W - 1, Math.ceil(view.right / TILE_W))
    // Čím větší výřez, tím menší šance na pole, ať se obraz nezahltí.
    const rate = Math.min(1, 220 / Math.max(1, (y1 - y0 + 1) * (x1 - x0 + 1)))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = idx(s, x, y), t = s.tiles[i]
      if (!me.explored[i] || (t.t !== 'grass' && t.t !== 'plains') || t.forest || t.imp || t.city >= 0) continue
      const px = x * TILE_W + (y & 1) * 16, py = y * ROW_H
      // Poryv větru (stejný jako u lesů a obilí) žene po trávě světlé proužky.
      const gust = Math.sin(x * 0.5 + y * 0.28 - tick * 0.22) + Math.sin(x * 1.7 - y * 1.3 + tick * 0.6) * 0.35
      if (gust > 0.6 && Math.random() < 0.1 * rate) {
        const r = this.add.rectangle(Math.round(px + 6 + Math.random() * 16), Math.round(py + 8 + Math.random() * 16), 3, 1, t.t === 'grass' ? 0x8ed65a : 0xe6dc78, 0).setDepth(y * 10 + 0.9)
        this.tweens.add({ targets: r, x: r.x + 7, duration: 620, ease: 'Linear', onComplete: () => r.destroy() })
        this.tweens.add({ targets: r, alpha: 0.85, duration: 200, yoyo: true, hold: 180 })
      }
      // Motýl: barevná tečka, která se třepotavě přenese o kus dál.
      if (t.t === 'grass' && me.visible[i] && Math.random() < 0.0035 * rate) {
        const bx = px + 8 + Math.random() * 16, by = py + 10 + Math.random() * 12, dir = Math.random() < 0.5 ? -1 : 1
        const b = this.add.rectangle(bx, by, 1, 1, [0xffffff, 0xfff0a0, 0xf08a2c, 0xf7b7d2][Math.floor(Math.random() * 4)]).setDepth(y * 10 + 8)
        this.tweens.addCounter({
          from: 0, to: 1, duration: 3600 + Math.random() * 1600,
          onUpdate: tw => {
            const p = tw.getValue() ?? 0
            b.setPosition(Math.round(bx + dir * p * 22 + Math.sin(p * 19) * 2), Math.round(by - Math.sin(p * Math.PI) * 6 + Math.cos(p * 31) * 1.5))
            b.setVisible(Math.sin(p * 140) > -0.5)
          },
          onComplete: () => b.destroy(),
        })
      }
    }
    // Odlesky plují po řekách.
    const edges = this.riverEdges
    for (let k = Math.min(4, edges.length); k > 0; k--) {
      const e = edges[Math.floor(Math.random() * edges.length)]
      if (!view.contains(e[0], e[1])) continue
      const g = this.add.rectangle(e[0], e[1], 2, 1, 0xdff6ff, 0).setDepth(e[4])
      this.tweens.add({ targets: g, x: e[2], y: e[3], duration: 900, ease: 'Linear', onComplete: () => g.destroy() })
      this.tweens.add({ targets: g, alpha: 0.9, duration: 300, yoyo: true, hold: 200 })
    }
  }

  /** Obláček prachu (na souši) nebo zpěněná brázda (na vodě) za jednotkou v pohybu. */
  private trail(x: number, y: number, water: boolean, back: number): void {
    if (this.calm) return
    for (let k = 0; k < 2; k++) {
      const r = this.add.rectangle(x - back * (2 + k * 2), y + 8 + (water ? k : -k), water ? 2 : 1, 1, water ? 0xe8f6ff : 0xd9c9a0, water ? 0.8 : 0.7).setDepth(D_FOG - 40)
      this.tweens.add({ targets: r, x: r.x - back * (water ? 4 : 2), y: r.y - (water ? 0 : 3), alpha: 0, duration: water ? 520 : 340, onComplete: () => r.destroy() })
    }
  }

  /**
   * Krok jednotky po dobu přesunu na sousední pole: pěší udělá dva krůčky, jízda jeden dlouhý skok s náklonem,
   * loď se houpe. Stín zůstává na zemi, zvedá se jen postava.
   */
  private stride(v: UnitView, dur: number, gait: 'walk' | 'ride' | 'sail'): void {
    if (this.calm) return
    const extra = v.extra ?? []
    // Snímky kroku (zvednutá levá a pravá noha) mají jen jednotky s nohama; ostatní se jen pohupují.
    const base = v.key, cut = base.lastIndexOf('_')
    const step = (i: number) => `${base.slice(0, cut)}_w${i}${base.slice(cut)}`
    // Běžec má tři snímky (nohy pod tělem, rozkrok, pod tělem, opačný rozkrok), cválající kůň jen jeden navíc.
    const has = (i: number) => this.textures.get(A).has(step(i))
    const steps = gait === 'sail' || !has(1) ? null : has(3) ? [step(1), base, step(1), step(3)] : [step(1), base, has(2) ? step(2) : step(1), base]
    // Pěší udělá na pole dva kroky, kůň jeden cval.
    const beats = gait === 'ride' ? 2 : 4
    let shown = base
    this.tweens.addCounter({
      from: 0, to: 1, duration: dur,
      onUpdate: tw => {
        const p = tw.getValue() ?? 0
        const hop = (q: number) => gait === 'walk' ? -Math.abs(Math.sin(q * Math.PI * 2)) * 1.6 : gait === 'ride' ? -Math.sin(Math.min(1, Math.max(0, q)) * Math.PI) * 2.6 : Math.sin(q * Math.PI * 2) * 0.6
        v.spr.y = hop(p)
        v.spr.setAngle(gait === 'ride' ? Math.sin(p * Math.PI * 2) * -5 * (v.spr.flipX ? -1 : 1) : gait === 'sail' ? Math.sin(p * Math.PI * 2) * 3 : 0)
        extra.forEach((im, k) => { im.y = -3 + hop((p + 0.3 + k * 0.2) % 1) })
        if (steps) {
          const fr = steps[Math.min(beats - 1, Math.floor(p * beats)) % 4]
          if (fr !== shown) { shown = fr; v.spr.setFrame(fr); extra.forEach((im, k) => im.setFrame(steps[(Math.floor(p * beats) + 2 * (k + 1)) % 4])) }
        }
      },
      onComplete: () => { v.spr.y = 0; v.spr.setAngle(0); extra.forEach(im => { im.y = -3 }); if (steps && v.spr.active) { v.spr.setFrame(v.key); extra.forEach(im => im.setFrame(v.key)) } },
    })
  }

  // ------------------------------------------------------------ jednotky

  private unitXY(u: Unit): [number, number] {
    const [cx, cy] = hexCenter(u.x, u.y)
    const s = this.host.state
    // Civilista sdílející pole s vojákem stojí kousek stranou.
    if (isCivilian(u) && s.units.some(o => o !== u && o.x === u.x && o.y === u.y && !isCivilian(o))) return [cx - 7, cy + 1]
    if (!isCivilian(u) && s.units.some(o => o !== u && o.x === u.x && o.y === u.y && isCivilian(o))) return [cx + 4, cy - 3]
    return [cx, cy - 2]
  }

  /** Naloděná pozemní jednotka se kreslí jako člun. */
  private frameOf(u: Unit): string {
    const s = this.host.state
    // Při práci drží dělník nářadí zvlášť (animuje se), proto tělo bez něj.
    return this.unitFrame(isEmbarked(s, u) ? 'boat' : u.type === 'worker' && u.work ? 'workerb' : u.type, s.players[u.owner].nation)
  }

  /** Snímek jednotky v barvách národa; v jemné grafice jeho podoba ve dvojnásobném rozlišení (`u_<typ>h_<národ>`). */
  private unitFrame(kind: string, nation: string): string {
    const hd = `u_${kind}h_${nation}`
    return this.fine && this.textures.get(A).has(hd) ? hd : `u_${kind}_${nation}`
  }

  /** Jemné snímky jednotek jsou dvojnásobné a kreslí se zmenšené na polovinu. */
  private unitScale(frame: string): number { return /^u_[a-z]+h_/.test(frame) ? 0.5 : 1 }

  /**
   * Animace práce dělníků podle toho, co stavějí: krumpáč (důl), motyka (farma), kladivo (ohrada),
   * pila (pila v lese) a lopata (cesta). Nářadí je samostatný obrázek, který se otáčí kolem ruky.
   */
  private animateWork(v: UnitView, job: string | null): void {
    if (job === (v.job ?? null)) return
    v.work?.stop(); v.tool?.destroy()
    v.work = undefined; v.tool = undefined; v.job = job ?? undefined
    v.spr.setY(0)
    if (!job) return
    const kind = job === 'mine' ? 'pick' : job === 'farm' ? 'hoe' : job === 'pasture' || job === 'village' || job === 'repair' || job === 'fishery' ? 'hammer' : job === 'lumber' || job === 'clear' ? 'saw' : 'shovel'
    const tool = this.pic(0, 0, A, `tool_${kind}`)
    v.c.addAt(tool, 2)
    v.tool = tool
    const dur = { pick: 950, hoe: 850, hammer: 1100, saw: 560, shovel: 1300 }[kind]
    const chip = { pick: [0xcdd6e6, 0x8a90a2], hoe: [0x8c5a36, 0x5f3a26], hammer: [0xe2b77c, 0xbd8752], saw: [0xe2b77c, 0xf8e6a4], shovel: [0x8c5a36, 0xb07f42] }[kind]
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
    const ease = (t: number) => t * t * (3 - 2 * t)
    let last = 0
    v.work = this.tweens.addCounter({
      from: 0, to: 1, duration: dur, repeat: -1,
      onUpdate: tw => {
        const t = tw.getValue() ?? 0
        const dir = v.spr.flipX ? -1 : 1
        let ang = 0, ox = 0, oy = 0, body = 0
        let hits: number[] = []
        if (kind === 'pick' || kind === 'hoe') {
          // Pomalý nápřah za hlavu, rychlý úder před sebe.
          const hi = kind === 'pick' ? -55 : -25, lo = kind === 'pick' ? 105 : 98
          ang = t < 0.5 ? lerp(lo, hi, ease(seg(t, 0.08, 0.5))) : t < 0.62 ? lerp(hi, lo, seg(t, 0.5, 0.62) ** 2) : lo
          body = t >= 0.58 && t < 0.78 ? 1 : 0
          hits = [0.62]
        } else if (kind === 'hammer') {
          // Tři rychlé údery a krátká pauza.
          const k = t < 0.75 ? (t / 0.25) % 1 : 0
          ang = t < 0.75 ? (k < 0.55 ? lerp(88, 30, ease(k / 0.55)) : lerp(30, 88, ((k - 0.55) / 0.45) ** 2)) : 60
          hits = [0.24, 0.49, 0.74]
        } else if (kind === 'saw') {
          // Tah pilou tam a zpět, tělo se pohupuje s ní.
          ang = 14
          ox = 3 * Math.sin(t * Math.PI * 2)
          body = ox > 1.5 ? 1 : 0
          hits = [0.2, 0.7]
        } else {
          // Lopata: zarazit do země, nabrat, odhodit hlínu, vrátit.
          if (t < 0.25) { ang = lerp(150, 172, ease(t / 0.25)); oy = lerp(0, 3, ease(t / 0.25)); body = 1 }
          else if (t < 0.5) { ang = lerp(172, 95, ease(seg(t, 0.25, 0.5))); oy = lerp(3, 0, seg(t, 0.25, 0.5)) }
          else if (t < 0.64) ang = lerp(95, 35, seg(t, 0.5, 0.64) ** 2)
          else ang = lerp(35, 150, ease(seg(t, 0.64, 1)))
          hits = [0.57]
        }
        if (kind === 'saw') tool.setOrigin(dir < 0 ? 0.88 : 0.12, 0.45)
        else tool.setOrigin(0.5, 0.92)
        tool.setFlipX(dir < 0).setAngle(ang * dir).setPosition((3.5 + ox) * dir, -0.5 + oy + body)
        v.spr.setY(body)
        // Odletující úlomky, hlína či piliny v okamžiku úderu.
        for (const h of hits) {
          if (!(last < h && t >= h) || !v.c.visible || this.playing) continue
          const far = kind === 'shovel' ? -9 : kind === 'saw' ? 7 : 10
          this.chips(v.c.x + far * dir * v.c.scaleX, v.c.y + (kind === 'shovel' ? -6 : 6), chip, kind === 'shovel' ? 5 : 3, kind === 'shovel' ? -dir : dir)
        }
        last = t
      },
    })
  }

  private chips(x: number, y: number, colors: number[], n: number, dir: number): void {
    for (let k = 0; k < n; k++) {
      const r = this.add.rectangle(x, y, 1, 1, colors[k % colors.length]).setDepth(D_FOG - 6)
      const dx = dir * (1 + Math.random() * 5) + (Math.random() - 0.5) * 3, up = 2 + Math.random() * 4
      this.tweens.add({ targets: r, x: x + dx, duration: 420, ease: 'Linear' })
      this.tweens.add({ targets: r, y: y - up, duration: 160, ease: 'Quad.easeOut', onComplete: () => { this.tweens.add({ targets: r, y: y + 3, alpha: 0.2, duration: 260, ease: 'Quad.easeIn', onComplete: () => r.destroy() }) } })
    }
  }

  /**
   * Střela po balistické křivce: `n` střel vyletí krátce po sobě, stoupají do výšky `arc` × vzdálenost a natáčejí se po směru letu.
   * Vrátí se, až dopadne první.
   */
  private lob(fx: number, fy: number, tx: number, ty: number, frame: string, n: number, dur: number, arc: number): Promise<void> {
    const dist = Math.hypot(tx - fx, ty - fy)
    const h = Math.max(6, dist * arc)
    return new Promise(done => {
      for (let k = 0; k < n; k++) {
        const ox = k ? (Math.random() - 0.5) * 6 : 0, oy = k ? (Math.random() - 0.5) * 4 : 0
        const pr = this.pic(fx, fy, A, frame).setDepth(D_FOG - 4).setVisible(false)
        let px = fx, py = fy
        this.tweens.addCounter({
          from: 0, to: 1, duration: dur, delay: k * 55, ease: 'Linear',
          onStart: () => pr.setVisible(true),
          onUpdate: tw => {
            const p = tw.getValue() ?? 0
            const x = fx + (tx + ox - fx) * p, y = fy + (ty + oy - fy) * p - 4 * h * p * (1 - p)
            pr.setPosition(x, y)
            if (x !== px || y !== py) pr.setRotation(Math.atan2(y - py, x - px))
            px = x; py = y
          },
          onComplete: () => { pr.destroy(); if (k === 0) done() },
        })
      }
    })
  }

  private unitVisible(u: Unit): boolean {
    const s = this.host.state
    return u.owner === this.host.me || !!s.players[this.host.me].visible[idx(s, u.x, u.y)]
  }

  private makeUnitView(u: Unit): UnitView {
    const s = this.host.state
    const shadow = this.add.ellipse(0, 9, 14, 5, 0x000000, 0.28)
    const spr = this.pic(0, 0, A, this.frameOf(u))
    spr.setScale(this.unitScale(spr.frame.name))
    const barBg = this.add.rectangle(0, 12, 16, 4, 0x10131f).setVisible(false)
    const bar = this.add.rectangle(-7, 12, 14, 2, 0x5fd35f).setOrigin(0, 0.5).setVisible(false)
    const c = this.add.container(0, 0, [shadow, spr, barBg, bar])
    const v: UnitView = { c, spr, bar, barBg, key: '' }
    this.units.set(u.id, v)
    return v
  }

  private placeUnit(u: Unit, v: UnitView): void {
    const s = this.host.state
    const [px, py] = this.unitXY(u)
    v.c.setPosition(px, py).setDepth(u.y * 10 + (isCivilian(u) ? 6 : 7)).setVisible(this.unitVisible(u))
    const inCity = s.cities.some(c => c.x === u.x && c.y === u.y)
    v.c.setScale(inCity ? 0.82 : 1)
    if (inCity) v.c.setPosition(px + 6, py + 5)
    const hurt = u.hp < 100
    v.bar.setVisible(hurt); v.barBg.setVisible(hurt)
    if (hurt) {
      v.bar.width = Math.max(1, Math.round(14 * u.hp / 100))
      v.bar.fillColor = u.hp > 60 ? 0x5fd35f : u.hp > 30 ? 0xf2c230 : 0xe0453d
    }
    const spent = u.owner === this.host.me && u.moves <= 0
    v.spr.setTint(spent ? 0xa9adbd : 0xffffff)
    // Šik a voj: za jednotkou stojí další postavy.
    const more = (u.size ?? 1) - 1
    const extra = (v.extra ??= [])
    while (extra.length < more) { const im = this.pic(0, 0, A, this.frameOf(u)); v.c.addAt(im, 1); extra.push(im) }
    while (extra.length > more) extra.pop()!.destroy()
    extra.forEach((im, k) => im.setFrame(this.frameOf(u)).setScale(this.unitScale(this.frameOf(u))).setPosition(k === 0 ? -6 : 6, -3).setFlipX(v.spr.flipX).setTint(spent ? 0x8f93a3 : 0xd8dbe6))
    v.spr.setAlpha(u.owner === this.host.me && (u.sleep || u.fortified) ? 0.88 : 1)
    const afloat = isNaval(u) || isEmbarked(s, u)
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
    if (rank) {
      if (!v.rank) { v.rank = this.pic(-11, 9, A, 'mk_rank1').setOrigin(0.5, 1); v.c.add(v.rank) }
      v.rank.setFrame(this.hd(`mk_rank${rank}`))
    }
    v.rank?.setVisible(rank > 0)
    const promo = mine && !civ && pendingPromos(u) > 0
    if (promo && !v.promo) {
      v.promo = this.pic(0, -13, A, 'mk_promo'); v.c.add(v.promo)
      this.tweens.add({ targets: v.promo, y: -15, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    }
    v.promo?.setVisible(promo)
    const up = mine && !civ && !!upgradeTarget(s, u)
    if (up) {
      if (!v.up) { v.up = this.pic(9, -7, A, 'mk_up'); v.c.add(v.up) }
      v.up.setTint(upgradeBlock(s, u) ? 0x8f96aa : 0xffffff)
    }
    v.up?.setVisible(up)
    // Nepřítel, se kterým hráč válčí (i barbaři a piráti), má pod sebou červený pulzující kruh, ať nezapadne do krajiny.
    const foe = !mine && atWar(s, this.host.me, u.owner)
    if (foe && !v.foe) {
      v.foe = this.add.ellipse(0, 9, 20, 8).setStrokeStyle(1.5, 0xff3b30, 1).setFillStyle(0xff3b30, 0.28)
      v.c.addAt(v.foe, 0)
      this.tweens.add({ targets: v.foe, alpha: 0.45, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    }
    v.foe?.setVisible(foe)
    // Opevněná jednotka má u nohou štít; šedý, dokud se teprve zakopává.
    const fort = !civ && u.fortified
    if (fort) {
      if (!v.fort) { v.fort = this.pic(10, 8, A, 'mk_fort'); v.c.add(v.fort) }
      v.fort.setTint(u.fortWait ? 0x8f96aa : 0xffffff)
    }
    v.fort?.setVisible(fort)
  }

  syncUnits(): void {
    const s = this.host.state
    const alive = new Set<number>()
    for (const u of s.units) {
      alive.add(u.id)
      const v = this.units.get(u.id) ?? this.makeUnitView(u)
      const frame = this.frameOf(u)
      if (v.key !== frame) { v.spr.setFrame(frame).setScale(this.unitScale(frame)); v.key = frame }
      this.placeUnit(u, v)
    }
    for (const [id, v] of this.units) if (!alive.has(id)) { v.work?.stop(); v.c.destroy(); this.units.delete(id) }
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

  clearMarks(): void {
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
    this.selRing.setVisible(true).setPosition(u.x * TILE_W + (u.y & 1) * 16, u.y * ROW_H)
    for (const i of reach) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_move').setOrigin(0, 0).setTint(0xbfe8ff).setAlpha(0.75).setDepth(y * 10 + 5))
    }
    for (const i of targets) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_attack').setOrigin(0, 0).setDepth(y * 10 + 9))
    }
  }

  /** Červené rámy cílů (střelba z hradeb otevřeného města); dosavadní značky nechává. */
  showTargets(targets: number[]): void {
    for (const i of targets) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_attack').setOrigin(0, 0).setDepth(y * 10 + 9))
    }
  }

  /** Cíle útoku za pochodu (jednotka k nim nejdřív dojde): stejný rám jako u útoku, jen oranžový a slabší. */
  showCharge(targets: number[]): void {
    for (const i of targets) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_attack').setOrigin(0, 0).setTint(0xffb35e).setAlpha(0.8).setDepth(y * 10 + 9))
    }
  }

  showCityRing(x: number, y: number): void {
    this.clearMarks()
    this.selRing.setVisible(true).setPosition(x * TILE_W + (y & 1) * 16, y * ROW_H)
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
  showBorder(options: number[], next: number): void {
    for (const i of options) {
      const [, y, px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_move').setOrigin(0, 0).setTint(0xb872ea).setAlpha(0.6).setDepth(y * 10 + 5))
      this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(0xb872ea).setAlpha(0.9).setDepth(D_FOG - 13))
    }
    if (next >= 0) {
      const [, , px, py] = this.tilePos(next)
      this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(0xd9a3ff).setDepth(D_FOG - 12))
    }
  }

  /** Zvýrazní pole, která město obdělává. */
  showWorked(tiles: number[], owned: number[]): void {
    this.clearMarks()
    for (const i of owned) {
      const [, y, px, py] = this.tilePos(i)
      if (tiles.includes(i)) {
        // Obdělávané pole: výrazný zlatý rám a hlava obyvatele.
        this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(0xffd23a).setDepth(D_FOG - 12))
        this.marks.push(this.pic(px, py, A, 'mark_worked').setOrigin(0, 0).setDepth(D_FOG - 11))
      } else {
        this.marks.push(this.pic(px, py, A, 'hex_mask').setOrigin(0, 0).setTint(0x0a1024).setAlpha(0.38).setDepth(y * 10 + 5))
      }
    }
  }

  /** Pole, kde mohou vybraní dělníci něco postavit: zelený rám a zmenšená ikona vylepšení. */
  private markTweens: Phaser.Tweens.Tween[] = []

  /** Žárovka na poli, které rádce doporučuje. */
  private tipIcon(i: number): void {
    const [, , px, py] = this.tilePos(i)
    this.marks.push(this.pic(px + 25, py + 7, A, 'ic_tip').setDepth(D_FOG - 9))
  }

  /** Šedobílé obrázky vylepšení a města pro návrhy na mapě (textura „ghost“). */
  private makeGhosts(): void {
    if (this.textures.exists('ghost')) return
    const names = ['i_farm', 'i_mine', 'i_pasture', 'i_lumber', 'city_1'].filter(n => this.textures.get(A).has(n))
    const frames = names.map(n => this.textures.getFrame(A, n))
    const tex = this.textures.createCanvas('ghost', frames.reduce((a, f) => a + f.cutWidth + 2, 0), Math.max(...frames.map(f => f.cutHeight)))!
    const ctx = tex.getContext()
    let x = 0
    frames.forEach((f, k) => {
      ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, x, 0, f.cutWidth, f.cutHeight)
      const img = ctx.getImageData(x, 0, f.cutWidth, f.cutHeight)
      const d = img.data
      for (let q = 0; q < d.length; q += 4) {
        // stín pod obrázkem (poloprůhledný) pryč, zbytek do světlé šedi
        if (d[q + 3] < 255) { d[q + 3] = 0; continue }
        const l = Math.round(105 + (0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]) * 0.59)
        d[q] = l; d[q + 1] = l; d[q + 2] = Math.min(255, l + 8)
      }
      ctx.putImageData(img, x, 0)
      tex.add(names[k], 0, x, 0, f.cutWidth, f.cutHeight)
      x += f.cutWidth + 2
    })
    tex.refresh()
  }

  /** Návrh na mapě: šedobílý obrázek, který pomalu bliká, aby nešel splést s hotovou stavbou. */
  private ghost(frame: string, x: number, y: number, scale: number, blink = true, alpha = 0.95): void {
    const has = this.textures.get('ghost').has(frame)
    const img = this.add.image(x, y, has ? 'ghost' : A, frame).setScale(scale).setAlpha(alpha).setDepth(D_FOG - 11)
    this.marks.push(img)
    if (blink) this.markTweens.push(this.tweens.add({ targets: img, alpha: 0.3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }))
  }

  /**
   * Návrhy pro dělníky: na každém poli malý, tlumený obrázek toho, co se tam hodí. Jen nejlepší návrh je větší,
   * bliká, má rám a žárovku – ostatní mapu nezahlcují.
   */
  showJobs(jobs: { i: number; job: string }[], best = -1): void {
    if (best >= 0) this.tipIcon(best)
    for (const { i, job } of jobs) {
      const [, y, px, py] = this.tilePos(i)
      const top = i === best
      if (top) this.marks.push(this.pic(px, py, A, 'hex_move').setOrigin(0, 0).setTint(0xe8ecf5).setAlpha(0.7).setDepth(y * 10 + 5))
      const imp = this.host.state.tiles[i].imp
      this.ghost(job === 'repair' ? (imp ? `i_${imp}` : 'road_c') : `i_${job}`, px + 16, py + 13, top ? 0.5 : 0.36, top, top ? 0.95 : 0.5)
    }
  }

  /** Doporučená místa pro město: světlý rám a blikající šedobílé město, nejlepší místo větší. */
  showSites(sites: { i: number; best: boolean }[], _nation: string): void {
    for (const { i, best } of sites) {
      if (best) this.tipIcon(i)
      const [, , px, py] = this.tilePos(i)
      this.marks.push(this.pic(px, py, A, 'hex_worked').setOrigin(0, 0).setTint(best ? 0xffffff : 0xcfd5e2).setAlpha(best ? 1 : 0.7).setDepth(D_FOG - 12))
      this.ghost('city_1', px + 16, py + 8, best ? 0.6 : 0.45)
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

  floater?: (wx: number, wy: number, text: string, color: string) => void

  get busy(): boolean { return this.playing }

  /** Přehraje události z pravidel. Stav hry už je změněný – po skončení se zobrazení srovná. */
  async play(events: GameEvent[], fast = false): Promise<void> {
    if (!this.ready) return
    this.playing = true
    const sp = fast ? 0.55 : 1
    try {
      for (let n = 0; n < events.length; n++) {
        const ev = events[n]
        if (ev.e === 'sound') { sfx(ev.id); continue }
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
            const water = !TERRAIN[s.tiles[idx(s, hx, hy)].t].land
            // Pozemní jednotka se při vstupu na vodu nalodí a na břehu zase vylodí už během cesty.
            if (u && !isNaval(u)) {
              const frame = this.unitFrame(water ? 'boat' : u.type, s.players[u.owner].nation)
              if (v.key !== frame) { const sc = this.unitScale(frame); v.spr.setFrame(frame).setScale(sc); v.key = frame; v.extra?.forEach(im => im.setFrame(frame).setScale(sc)) }
            }
            // Rozjezd a dojezd jsou pomalejší, uprostřed cesty jde jednotka plynule bez zastavování na každém poli.
            const first = k === 1, end = k === last
            const dur = (first && end ? 190 : first || end ? 160 : 115) * sp
            const mounted = !!u && !!UNITS[u.type].mounted
            this.stride(v, dur, water ? 'sail' : mounted ? 'ride' : 'walk')
            if (!fast || k % 2) this.trail(v.c.x, v.c.y, water, back)
            await this.tween({ targets: v.c, x: cx, y: cy - 2, duration: dur, ease: first && end ? 'Sine.easeInOut' : first ? 'Sine.easeIn' : end ? 'Sine.easeOut' : 'Linear' })
          }
        } else if (ev.e === 'attack') {
          const vis = this.seen(ev.to[0], ev.to[1]) || this.seen(ev.from[0], ev.from[1]) || ev.owner === this.host.me
          if (!vis) continue
          const v = this.units.get(ev.unit)
          const [fx, fy] = hexCenter(ev.from[0], ev.from[1])
          const [tx, ty] = hexCenter(ev.to[0], ev.to[1])
          if (ev.owner !== this.host.me && !this.inView(ev.to[0], ev.to[1], 10)) { this.centerOn(ev.to[0], ev.to[1]); await this.wait(280) }
          if (v) v.spr.setFlipX(tx < fx)
          if (ev.ranged) {
            sfx('shoot')
            // Střelec se při výstřelu zakloní a trhne sebou zpět.
            if (v && !this.calm) this.tweens.add({ targets: v.spr, angle: (tx < fx ? 1 : -1) * 9, x: (tx < fx ? 1 : -1) * 1.5, duration: 70 * sp, yoyo: true, hold: 60, ease: 'Quad.easeOut', onComplete: () => { if (v.spr.active) { v.spr.setAngle(0); v.spr.x = 0 } } })
            // Stroj vrhá jeden kámen vysokým obloukem, střelci salvu šípů.
            if (ev.siege) await this.lob(fx, fy - 4, tx, ty - 4, 'fx_rock', 1, 420 * sp, 0.5)
            else await this.lob(fx, fy - 4, tx, ty - 4, 'fx_arrow', 3, 300 * sp, 0.3)
          } else if (v) {
            const ox = v.c.x, oy = v.c.y, dir = tx < fx ? -1 : 1
            // Nápřah dozadu, výpad s náklonem do úderu a máchnutí zbraní před útočníkem.
            await this.tween({ targets: v.spr, angle: -14 * dir, duration: 80 * sp, ease: 'Quad.easeOut' })
            this.tweens.add({ targets: v.spr, angle: 20 * dir, duration: 90 * sp, ease: 'Quad.easeIn', onComplete: () => { this.tweens.add({ targets: v.spr, angle: 0, duration: 160 * sp, ease: 'Quad.easeOut' }) } })
            await this.tween({ targets: v.c, x: ox + (tx - fx) * 0.55, y: oy + (ty - fy) * 0.55, duration: 90 * sp, ease: 'Quad.easeIn' })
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
          if (ev.dmgDef) this.floater?.(tx, ty - 10, `−${ev.dmgDef}`, '#ff6b5e')
          if (ev.dmgAtt) this.floater?.(fx, fy - 10, `−${ev.dmgAtt}`, '#ffb35e')
          await this.wait(230 * sp)
        } else if (ev.e === 'cityShot') {
          if (!this.seen(ev.to[0], ev.to[1])) continue
          const [fx, fy] = hexCenter(ev.from[0], ev.from[1])
          const [tx, ty] = hexCenter(ev.to[0], ev.to[1])
          sfx('shoot')
          await this.lob(fx, fy - 10, tx, ty - 4, 'fx_arrow', 3, 320 * sp, 0.3)
          this.fx('hit', 'fx_hit_0', tx, ty - 3)
          this.floater?.(tx, ty - 10, `−${ev.dmg}`, '#ff6b5e')
          await this.wait(160 * sp)
        } else if (ev.e === 'die') {
          const v = this.units.get(ev.unit)
          if (!v) continue
          this.units.delete(ev.unit)
          v.work?.stop()
          if (v.c.visible && this.seen(ev.x, ev.y)) {
            sfx('die')
            this.fx('smoke', 'fx_smoke_0', v.c.x, v.c.y)
            await this.tween({ targets: v.c, alpha: 0, y: v.c.y + 3, duration: 220 * sp })
          }
          v.c.destroy()
        } else if (ev.e === 'found') {
          if (!this.seen(ev.x, ev.y)) continue
          const [cx, cy] = hexCenter(ev.x, ev.y)
          sfx('found')
          this.fx('smoke', 'fx_smoke_0', cx, cy - 4)
          this.syncAll()
          await this.wait(200 * sp)
        } else if (ev.e === 'capture') {
          if (!this.seen(ev.x, ev.y)) continue
          const [cx, cy] = hexCenter(ev.x, ev.y)
          sfx(ev.by === this.host.me ? 'fanfare' : 'war')
          this.fx('smoke', 'fx_smoke_0', cx, cy - 6)
          this.cameras.main.shake(200, 0.004)
          await this.wait(300 * sp)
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
  ensureUnitViews(): void {
    const s = this.host.state
    for (const u of s.units) if (!this.units.has(u.id)) { const v = this.makeUnitView(u); v.key = this.frameOf(u); this.placeUnit(u, v); v.c.setVisible(false) }
  }

  hostile(u: Unit): boolean { return atWar(this.host.state, this.host.me, u.owner) }
  unitName(u: Unit): string { return UNITS[u.type].name }
}
