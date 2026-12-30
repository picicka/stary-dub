// Barvy rodů až v prohlížeči. Jednotky (u_b…) a sídla (kcity_<rod>_<n>) jsou v atlasu jen jednou se dvěma
// zástupnými barvami; pro každý rod z NATIONS z nich tady vzniká varianta `<snímek>_<národ>`:
//  – pro mapu jako další snímky textury atlasu (addNationFrames),
//  – pro HTML rozhraní jako data URL (unitIconUrl, cityIconUrl).
// Rody i snímky se berou z dat a z atlasu, nic se tu nevypisuje ručně.
import Phaser from 'phaser'
import { NATIONS, type NationId } from '../game/data.ts'
import { kinFur } from '../game/world.ts'
import { ART } from './artMode.ts'

/** Zástupné barvy z palety grafiky (art/art.px.js, klíče N a M). */
const LIGHT = [255, 0, 255] as const
const DARK = [160, 0, 160] as const
/** Zástupné barvy srsti zvířecích jednotek (klíče $ a !): přebarvují se podle druhu. */
const FUR = [0, 255, 255] as const
const FUR_DARK = [0, 160, 160] as const
/** Snímky, které se přebarvují. */
const RECOLORED = /^(u|kcity|h2_kcity|wkcity|h2_wkcity|role|h2_role|h4_role|h4_kcity|h4_wkcity)_/
const PAD = 2
const SHEET_W = 2048
// Šířka listu národních snímků: při 1024 px vycházel list zvířecího světa přes 4096 px na výšku (limit slabších karet), při 2048 px má zhruba 2300.
const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

interface Rect { x: number; y: number; w: number; h: number }
interface Atlas { w: number; h: number; rgba: Uint8Array | Uint8ClampedArray; frames: Map<string, Rect> }

/** Stránka klipů jednoho rodu (scripts/gemini-atlas.mjs, `kosti-<rod>.png`): pixely už v barvách rodu. */
interface Page { w: number; h: number; canvas: HTMLCanvasElement; frames: Record<string, Rect>; kosti: Record<string, unknown> }

let atlas: Atlas | null = null
const pages = new Map<string, Page>()
let loading: Promise<void> | null = null

/** Drsné smrti (stránky rodů z scripts/smrt-atlas.py v assets/smrt): vypínač v Nastavení; stránky se čtou jen při zapnutém. */
const GORE_KEY = 'stary-dub-drsne'
export const GORE = (() => { try { return localStorage.getItem(GORE_KEY) !== '0' } catch { return true } })()
export function setGore(on: boolean): void {
  try { localStorage.setItem(GORE_KEY, on ? '1' : '0') } catch { return }
  location.reload()
}
const deaths = new Map<string, { canvas: HTMLCanvasElement; frames: Record<string, Rect> }>()
const urls = new Map<string, string>()

/** Načte atlas a připraví přebarvování. Volá se jednou při startu, dřív než vznikne rozhraní i mapa. */
export function loadNationArt(base = `${import.meta.env.BASE_URL}${ART}`): Promise<void> {
  loading ??= (async () => {
    const [json, bytes] = await Promise.all([
      fetch(`${base}atlas.json`).then(r => r.json()) as Promise<{ frames: Record<string, { frame: Rect }>; kostiPages?: string[] }>,
      fetch(`${base}atlas.png`).then(r => r.arrayBuffer()),
    ])
    const read = async (bytes: ArrayBuffer): Promise<{ w: number; h: number; rgba: Uint8Array | Uint8ClampedArray }> => {
      try { return await decodePng(new Uint8Array(bytes)) } catch (e) {
        console.warn('nationArt: vlastní čtení PNG selhalo, zkouším canvas', e)
        return decodeViaCanvas(bytes)
      }
    }
    const img = await read(bytes)
    await Promise.all((json.kostiPages ?? []).filter(kin => kin in NATIONS).map(async kin => {
      const [meta, png] = await Promise.all([
        fetch(`${base}kosti-${kin}.json`).then(r => r.json()) as Promise<Pick<Page, 'frames' | 'kosti'>>,
        fetch(`${base}kosti-${kin}.png`).then(r => r.arrayBuffer()),
      ])
      const im = await read(png)
      recolour(im.rgba, kin as NationId) // stránka patří jednomu rodu, přebarví se celá a jednou
      // Rovnou na plátno, ze kterého si ji vezme textura; pole pixelů (40 MB na rod) se tím uvolní.
      const canvas = document.createElement('canvas')
      canvas.width = im.w; canvas.height = im.h
      canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(im.rgba.buffer as ArrayBuffer, im.rgba.byteOffset, im.rgba.length), im.w, im.h), 0, 0)
      pages.set(kin, { w: im.w, h: im.h, canvas, ...meta })
    }))
    if (GORE) try {
      const dir = `${import.meta.env.BASE_URL}assets/smrt/`
      const kins = await fetch(`${dir}index.json`).then(r => r.json()) as string[]
      await Promise.all(kins.filter(kin => kin in NATIONS).map(async kin => {
        const [meta, png] = await Promise.all([fetch(`${dir}${kin}.json`).then(r => r.json()) as Promise<{ frames: Record<string, Rect> }>, fetch(`${dir}${kin}.png`).then(r => r.arrayBuffer())])
        const im = await read(png)
        recolour(im.rgba, kin as NationId)
        const canvas = document.createElement('canvas')
        canvas.width = im.w; canvas.height = im.h
        canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(im.rgba.buffer as ArrayBuffer, im.rgba.byteOffset, im.rgba.length), im.w, im.h), 0, 0)
        deaths.set(kin, { canvas, frames: meta.frames })
      }))
    } catch (e) { console.warn('nationArt: kresby smrtí se nenačetly, jednotky padnou postaru', e) }
    const frames = new Map<string, Rect>()
    for (const [name, f] of Object.entries(json.frames)) if (RECOLORED.test(name)) frames.set(name, f.frame)
    atlas = { ...img, frames }
  })()
  return loading
}

/** Názvy snímků se zástupnými barvami (např. `u_bwarrior`, `kcity_aur_2`). */
export function nationBaseFrames(): string[] { return atlas ? [...atlas.frames.keys()] : [] }

const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]

/** Pixely jednoho snímku (RGBA, nepřednásobené) v barvách rodu. */
export function nationPixels(frame: string, nation: NationId): { w: number; h: number; data: Uint8ClampedArray } | null {
  const f = atlas?.frames.get(frame), def = NATIONS[nation]
  if (!atlas || !f || !def) return null
  const out = new Uint8ClampedArray(f.w * f.h * 4), src = atlas.rgba
  for (let y = 0; y < f.h; y++) {
    const s = ((f.y + y) * atlas.w + f.x) * 4
    out.set(src.subarray(s, s + f.w * 4), y * f.w * 4)
  }
  recolour(out, nation)
  return { w: f.w, h: f.h, data: out }
}

/** Nahradí zástupné barvy v pixelech (RGBA) barvami rodu. */
function recolour(out: Uint8Array | Uint8ClampedArray, nation: NationId): void {
  const def = NATIONS[nation]
  const light = rgb(def.color), dark = rgb(def.colorDark)
  const fur = kinFur(nation), furL = fur ? rgb(fur[0]) : light, furD = fur ? rgb(fur[1]) : dark
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] !== 255) continue
    const r = out[i], g = out[i + 1], b = out[i + 2]
    const to = g === 0 ? (r === LIGHT[0] && b === LIGHT[2] ? light : r === DARK[0] && b === DARK[2] ? dark : null)
      : r === 0 ? (g === FUR[1] && b === FUR[2] ? furL : g === FUR_DARK[1] && b === FUR_DARK[2] ? furD : null) : null
    if (to) { out[i] = to[0]; out[i + 1] = to[1]; out[i + 2] = to[2] }
  }
}

/** Adresa (data URL) snímku v barvách rodu; vyrobí se jednou a pamatuje se. */
export function nationIconUrl(frame: string, nation: NationId): string {
  const key = `${frame}_${nation}`
  let url = urls.get(key)
  if (url) return url
  const px = nationPixels(frame, nation)
  if (!px) { console.warn(`nationArt: chybí snímek ${key}${atlas ? '' : ' (atlas ještě není načtený)'}`); return EMPTY }
  url = encodePngUrl(px.w, px.h, px.data)
  urls.set(key, url)
  return url
}
/** Jemná grafika: ikony jednotek a sídel v rozhraní se berou z podob ve dvojnásobném rozlišení (`u_…h`, `h2_kcity_…`). */
let fineIcons = false
export function setFineIcons(on: boolean): void { fineIcons = on }
const fineFrame = (frame: string): string => (fineIcons && atlas?.frames.has(`${frame}h`) ? `${frame}h` : frame)
/** Ikona jednotky (i `boat`, `workerb`) v barvách rodu. */
export const unitIconUrl = (type: string, nation: NationId): string => nationIconUrl(fineFrame(unitBase(type, nation)), nation)
/** Dva snímky kroku jednotky pro filmečky (zvednutá jedna a druhá noha, u sov křídla); null, když je kresba nemá (stroje, vory). */
export const unitStepUrls = (type: string, nation: NationId): [string, string] | null => {
  const base = fineFrame(unitBase(type, nation)), w1 = `${base}_w1`, w2 = `${base}_w2`
  if (!atlas?.frames.has(w1)) return null
  return [nationIconUrl(w1, nation), nationIconUrl(atlas.frames.has(w2) ? w2 : base, nation)]
}
/** Jsou ikony rozhraní v jemné podobě (dvojnásobné rozlišení)? */
export const fineIconsOn = (): boolean => fineIcons
/** Odznak role jednotky v barvách rodu (art/roles.px.js). */
export const roleIconUrl = (role: string, nation: NationId): string => nationIconUrl(`${fineIcons ? 'h2_' : ''}role_${role}`, nation)
/** Základní snímek jednotky: vlastní podoba rodu (`u_b<rod><typ>`), jinak obecné zvíře (`u_b<typ>`, krysáci a svobodné kmeny). */
export const unitBase = (type: string, nation = ''): string => (atlas?.frames.has(`u_b${nation}${type}`) ? `u_b${nation}${type}` : `u_b${type}`)
/** Druhy s vlastní kresbou jednotek (snímky `u_b<druh>…`), včetně krysáků (`barb`) a veverek svobodných kmenů (`free`). */
const KIN_UNIT = /^u_b(aur|khar|thal|sylv|tark|zahi|morv|lume|barb|free)/
/** Obrázek sídla velikosti 1–3 v barvách rodu. */
export const cityIconUrl = (size: number, nation: NationId): string => {
  const k = cityBase(size, nation)
  return nationIconUrl(!fineIcons ? k : atlas?.frames.has(`h4_${k}`) ? `h4_${k}` : atlas?.frames.has(`h2_${k}`) ? `h2_${k}` : k, nation)
}
/** Základní snímek sídla: každý rod (i krysáci a svobodné kmeny) staví po svém (`kcity_<rod>_<n>`). */
export const cityBase = (size: number, nation: string): string => `kcity_${nation}_${size}`

/** Přidá do textury atlasu snímky `<snímek>_<národ>` pro všechny rody (druhý zdroj textury, ostré pixely). */
export function addNationFrames(textures: Phaser.Textures.TextureManager, key: string): void {
  if (!atlas) { console.warn('nationArt: atlas není načtený, snímky rodů chybí'); return }
  // Drsné smrti: vlastní textura `smrt_<rod>` se snímky `<rod><jednotka>_<druh>_<m|o>`.
  for (const [kin, d] of deaths) {
    if (textures.exists(`smrt_${kin}`)) continue
    const dt = textures.addCanvas(`smrt_${kin}`, d.canvas)
    if (dt) for (const [n, r] of Object.entries(d.frames)) dt.add(n, 0, r.x, r.y, r.w, r.h)
  }
  const tex = textures.get(key)
  const nations = Object.keys(NATIONS) as NationId[]
  const todo: { name: string; frame: string; nation: NationId; r: Rect }[] = []
  // Klipy z kostí: stránka každého rodu je další zdroj textury, snímky `<snímek>_<rod>` a popis klipů do `customData.kosti`.
  for (const [kin, p] of pages) {
    const names = Object.keys(p.frames)
    if (!names.length || tex.has(`${names[0]}_${kin}`)) continue
    const si = tex.source.push(new Phaser.Textures.TextureSource(tex, p.canvas)) - 1
    for (const n of names) { const r = p.frames[n]; tex.add(`${n}_${kin}`, si, r.x, r.y, r.w, r.h) }
    const data = tex.customData as { kosti?: Record<string, unknown> }
    Object.assign(data.kosti ??= {}, p.kosti)
  }
  let x = PAD, y = PAD, rowH = 0
  for (const nation of nations) for (const [frame, f] of atlas.frames) {
    const name = `${frame}_${nation}`
    if (tex.has(name)) continue
    // Sídlo druhu se kreslí jen v barvách toho druhu; pro ostatní rody by textura zbytečně narostla přes limit karty.
    const kc = /^(?:h[24]_)?w?kcity_([a-z]+)_/.exec(frame)
    if (kc && kc[1] !== nation) continue
    // Jednotky rodu jen v jeho barvách; obecné zvíře (`u_b<typ>`) jen pro ty, kdo vlastní podobu nemají (krysáci, svobodné kmeny).
    const ku = KIN_UNIT.exec(frame)
    if (ku && ku[1] !== nation) continue
    if (!ku && frame.startsWith('u_b') && atlas.frames.has(`u_b${nation}${frame.slice(3)}`)) continue
    if (x + f.w + PAD > SHEET_W) { x = PAD; y += rowH + PAD; rowH = 0 }
    todo.push({ name, frame, nation, r: { x, y, w: f.w, h: f.h } })
    x += f.w + PAD; rowH = Math.max(rowH, f.h)
  }
  if (!todo.length) return
  const canvas = document.createElement('canvas')
  canvas.width = SHEET_W; canvas.height = y + rowH + PAD
  if (canvas.height > 4096) console.warn(`nationArt: list snímků rodů je vysoký ${canvas.height} px, na některých kartách se nemusí vejít`)
  const ctx = canvas.getContext('2d')!
  for (const t of todo) {
    const px = nationPixels(t.frame, t.nation)!
    ctx.putImageData(new ImageData(px.data as Uint8ClampedArray<ArrayBuffer>, px.w, px.h), t.r.x, t.r.y)
  }
  // Filtr „nearest“ nastaví TextureSource sám podle pixelArt (config.antialias = false).
  const si = tex.source.push(new Phaser.Textures.TextureSource(tex, canvas)) - 1
  for (const t of todo) tex.add(t.name, si, t.r.x, t.r.y, t.r.w, t.r.h)
}

// ---------------------------------------------------------------- PNG
// Vlastní čtení i zápis PNG: canvas barvy s poloprůhledností (stín města) zaokrouhluje přednásobením alfou
// a některé prohlížeče do getImageData/toDataURL přidávají šum proti otiskům – tady jsou pixely bit po bitu.

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** 8bitové PNG bez prokládání: paleta (typ 3, s tRNS), RGB (2), RGBA (6), šedá (0, 4). */
export async function decodePng(b: Uint8Array): Promise<{ w: number; h: number; rgba: Uint8Array }> {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  if (dv.getUint32(0) !== 0x89504e47) throw new Error('není PNG')
  let w = 0, h = 0, type = 0, plte: Uint8Array | null = null, trns: Uint8Array | null = null
  const idat: Uint8Array[] = []
  for (let p = 8; p < b.length;) {
    const len = dv.getUint32(p), id = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]), body = b.subarray(p + 8, p + 8 + len)
    if (id === 'IHDR') {
      w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); type = body[9]
      if (body[8] !== 8 || body[12] !== 0) throw new Error(`nepodporované PNG (hloubka ${body[8]}, prokládání ${body[12]})`)
    } else if (id === 'PLTE') plte = body
    else if (id === 'tRNS') trns = body
    else if (id === 'IDAT') idat.push(body)
    else if (id === 'IEND') break
    p += 12 + len
  }
  const bpp = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[type]
  if (!bpp || (type === 3 && !plte)) throw new Error(`nepodporované PNG (typ ${type})`)
  const all = new Uint8Array(idat.reduce((n, c) => n + c.length, 0))
  let o = 0
  for (const c of idat) { all.set(c, o); o += c.length }
  const raw = await inflate(all), line = w * bpp
  if (raw.length < (line + 1) * h) throw new Error('PNG je useknuté')
  const px = new Uint8Array(line * h)
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (line + 1)], src = y * (line + 1) + 1, dst = y * line
    for (let i = 0; i < line; i++) {
      const a = i >= bpp ? px[dst + i - bpp] : 0, up = y ? px[dst + i - line] : 0, c = i >= bpp && y ? px[dst + i - line - bpp] : 0
      let pred = 0
      if (ft === 1) pred = a
      else if (ft === 2) pred = up
      else if (ft === 3) pred = (a + up) >> 1
      else if (ft === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); pred = pa <= pb && pa <= pc ? a : pb <= pc ? up : c }
      px[dst + i] = (raw[src + i] + pred) & 255
    }
  }
  const rgba = new Uint8Array(w * h * 4)
  for (let i = 0, j = 0; i < w * h; i++, j += 4) {
    const s = i * bpp
    if (type === 3) { const k = px[s] * 3; rgba[j] = plte![k]; rgba[j + 1] = plte![k + 1]; rgba[j + 2] = plte![k + 2]; rgba[j + 3] = trns && px[s] < trns.length ? trns[px[s]] : 255 }
    else if (type === 6) { rgba[j] = px[s]; rgba[j + 1] = px[s + 1]; rgba[j + 2] = px[s + 2]; rgba[j + 3] = px[s + 3] }
    else if (type === 2) { rgba[j] = px[s]; rgba[j + 1] = px[s + 1]; rgba[j + 2] = px[s + 2]; rgba[j + 3] = 255 }
    else { rgba[j] = rgba[j + 1] = rgba[j + 2] = px[s]; rgba[j + 3] = type === 4 ? px[s + 1] : 255 }
  }
  return { w, h, rgba }
}

/** Záloha pro neobvyklá PNG: dekóduje prohlížeč (poloprůhledné pixely mohou vyjít o jedničku jinak). */
async function decodeViaCanvas(bytes: ArrayBuffer): Promise<{ w: number; h: number; rgba: Uint8ClampedArray }> {
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
  const c = document.createElement('canvas')
  c.width = bmp.width; c.height = bmp.height
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bmp, 0, 0)
  return { w: c.width, h: c.height, rgba: ctx.getImageData(0, 0, c.width, c.height).data }
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })

/** RGBA → PNG (typ 6, bez komprese – ikony mají pár set bajtů) jako data URL. */
export function encodePngUrl(w: number, h: number, rgba: Uint8ClampedArray | Uint8Array): string {
  const line = w * 4 + 1, raw = new Uint8Array(line * h)
  for (let y = 0; y < h; y++) raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * line + 1)
  // zlib: hlavička, uložené bloky po nejvýš 65 535 bajtech, Adler-32
  const blocks = Math.max(1, Math.ceil(raw.length / 65535)), z = new Uint8Array(2 + raw.length + blocks * 5 + 4)
  let p = 0, a = 1, s = 0
  z[p++] = 0x78; z[p++] = 0x01
  for (let i = 0; i < blocks; i++) {
    const part = raw.subarray(i * 65535, (i + 1) * 65535), n = part.length
    z[p++] = i === blocks - 1 ? 1 : 0; z[p++] = n & 255; z[p++] = n >> 8; z[p++] = ~n & 255; z[p++] = (~n >> 8) & 255
    z.set(part, p); p += n
  }
  for (let i = 0; i < raw.length; i++) { a = (a + raw[i]) % 65521; s = (s + a) % 65521 }
  z[p++] = s >> 8; z[p++] = s & 255; z[p++] = a >> 8; z[p++] = a & 255
  const ihdr = new Uint8Array(13), hv = new DataView(ihdr.buffer)
  hv.setUint32(0, w); hv.setUint32(4, h); ihdr[8] = 8; ihdr[9] = 6
  const chunks: [string, Uint8Array][] = [['IHDR', ihdr], ['IDAT', z], ['IEND', new Uint8Array(0)]]
  const out = new Uint8Array(8 + chunks.reduce((n, c) => n + 12 + c[1].length, 0)), ov = new DataView(out.buffer)
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  let o = 8
  for (const [id, body] of chunks) {
    ov.setUint32(o, body.length)
    for (let i = 0; i < 4; i++) out[o + 4 + i] = id.charCodeAt(i)
    out.set(body, o + 8)
    let c = 0xffffffff
    for (let i = o + 4; i < o + 8 + body.length; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8)
    ov.setUint32(o + 8 + body.length, (c ^ 0xffffffff) >>> 0)
    o += 12 + body.length
  }
  let bin = ''
  for (let i = 0; i < out.length; i += 0x8000) bin += String.fromCharCode(...out.subarray(i, i + 0x8000))
  return `data:image/png;base64,${btoa(bin)}`
}
