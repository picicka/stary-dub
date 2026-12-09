// Roční období zvířecího světa na obrázcích mapy. Stromy, řeky, hory, pole, drobnosti, stavby a sídla jsou v atlasu
// nakreslené jednou (v létě); jarní, podzimní a zimní podobu z nich hra vyrábí sama, až když ji potřebuje:
//  – jaro: listnáče kvetou, pole se zelenají;
//  – podzim: listnáče zezlátnou a zrudnou, tráva a pole zežloutnou;
//  – zima: jinovatka na listnáčích, sněhové čepice na jehličnanech, střechách, skalách a horách, led na řekách.
// Každé období má vlastní texturu `season_<období>` se snímky stejných jmen jako v atlasu.
import Phaser from 'phaser'
import { NATIONS } from '../game/data.ts'

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter'

const SIZE = 2048, PAD = 1
interface Sheet { tex: Phaser.Textures.CanvasTexture; x: number; y: number; row: number; dirty: boolean; miss: Set<string> }
const sheets = new Map<string, Sheet>()

type RGB = readonly [number, number, number]
const RIME: RGB[] = [[104, 120, 152], [146, 164, 196], [188, 204, 230], [224, 234, 248], [248, 250, 255]]
const AMBER: RGB[] = [[96, 58, 38], [152, 86, 30], [204, 124, 32], [242, 164, 44], [252, 208, 92]]
const RED: RGB[] = [[84, 30, 36], [138, 36, 51], [192, 58, 48], [228, 98, 50], [246, 152, 70]]
const ICE: RGB[] = [[150, 186, 224], [186, 210, 238], [214, 228, 246], [240, 246, 255]]
const GOLD: RGB = [226, 180, 80], SPROUT: RGB = [120, 214, 92], OCHRE: RGB = [196, 156, 66]

function hash(x: number, y: number, k: number): number {
  let v = (Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(k + 7, 1274126177)) | 0
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
const ramp = (r: RGB[], t: number): RGB => r[Math.max(0, Math.min(r.length - 1, Math.floor(t * r.length)))]

/** Jak se má snímek v daném období změnit; null = zůstává letní. */
function recipe(frame: string, season: SeasonId): string | null {
  if (season === 'summer') return null
  const n = frame.replace(/^h2_/, '')
  // Ručně kreslené zimní podoby (holé listnáče, zimní sídla) se už nepřebarvují.
  if (/^(trh?_r2?b|wkcity_)/.test(n)) return null
  if (/^trh?_r/.test(n)) return season === 'winter' ? 'rime' : season === 'autumn' ? (/_r2/.test(n) ? 'red' : 'amber') : (/_r2/.test(n) ? 'bloomW' : 'bloomP')
  if (/^trh?_p/.test(n)) return season === 'winter' ? 'pine' : null
  if (/^riverh?_/.test(n)) return season === 'winter' ? 'ice' : null
  if (/^fh?_mountain/.test(n)) return season === 'winter' ? 'peak' : null
  // Starý dub žije s lesem: na jaře kvete, na podzim zlátne, v zimě stojí pod sněhem (zlatý žalud zůstává). Houští na podzim rudne.
  if (/^f_oak_/.test(n)) return season === 'winter' ? 'cap' : season === 'autumn' ? 'amber' : 'bloomW'
  if (/^f_wild_/.test(n)) return season === 'winter' ? 'cap' : season === 'autumn' ? 'red' : null
  if (/^f_sling/.test(n)) return season === 'winter' ? 'cap' : null
  if (/^d_/.test(n)) return season === 'winter' ? 'frost' : season === 'autumn' ? 'dry' : null
  // Slunečnicové pole má všechna období nakreslená ručně.
  if (/^ih?_sunflower/.test(n)) return null
  if (/^ih?_farm/.test(n)) return season === 'winter' ? 'field' : season === 'autumn' ? 'stubble' : 'sprout'
  if (/^rh?_wheat/.test(n)) return season === 'winter' ? 'field' : null
  // Sídla zvířat stojí ve stromech a mezi nimi: jejich zeleň se mění s lesem.
  if (season !== 'winter' && /^kcity_/.test(n)) return season === 'autumn' ? 'amber' : 'bloomP'
  if (season === 'winter' && /^(ih?_|k?city_|f_hut|f_camp|f_ruins|f_wonder)/.test(n)) return 'cap'
  return null
}

/** Přebarví pixely jednoho snímku (RGBA) podle receptu. `hd` = snímek ve dvojnásobném rozlišení. */
function paint(d: Uint8ClampedArray, w: number, h: number, how: string, hd: boolean, keep: number[]): void {
  const at = (x: number, y: number): number => (y * w + x) * 4
  const solid = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && d[at(x, y) + 3] === 255
  const lum = (i: number): number => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11
  const dark = (i: number): boolean => lum(i) < 44
  const green = (i: number): boolean => d[i + 1] > d[i] + 10 && d[i + 1] > d[i + 2] + 10
  const set = (i: number, c: RGB): void => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2] }
  const mix = (i: number, c: RGB, t: number): void => { d[i] += (c[0] - d[i]) * t; d[i + 1] += (c[1] - d[i + 1]) * t; d[i + 2] += (c[2] - d[i + 2]) * t }
  const q = hd ? 2 : 1
  // Kde na obrázek „nasněží“: pixel, nad kterým je (přes nejvýš obrys) už jen vzduch.
  const depth = new Uint8Array(w * h)
  const capDepth = (how === 'pine' || how === 'cap' ? 3 : 2) * q
  if (how === 'cap' || how === 'pine' || how === 'frost' || how === 'peak') {
    for (let x = 0; x < w; x++) {
      let open = true, run = 0
      for (let y = 0; y < h; y++) {
        const i = at(x, y)
        if (!solid(x, y)) { open = true; run = 0; continue }
        if (dark(i)) { if (run > 0) open = false; continue }
        if (open && run < capDepth) depth[y * w + x] = ++run
        else open = false
      }
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y)
    if (d[i + 3] !== 255 || dark(i)) continue
    const L = lum(i), t = Math.max(0, Math.min(0.999, (L - 60) / 125)), cap = depth[y * w + x]
    const code = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]
    if (keep.includes(code)) continue
    const hx = Math.floor(x / q), hy = Math.floor(y / q)
    switch (how) {
      case 'rime': if (green(i)) set(i, ramp(RIME, t * 0.85 + 0.15)); break
      case 'amber': if (green(i)) set(i, ramp(AMBER, t)); break
      case 'red': if (green(i)) set(i, ramp(RED, t)); break
      case 'bloomP': case 'bloomW':
        if (green(i)) {
          mix(i, SPROUT, 0.22)
          if (t > 0.4 && hash(hx, hy, 5) < 0.2) set(i, how === 'bloomW' ? (hash(hx, hy, 6) < 0.6 ? [255, 255, 255] : [255, 240, 200]) : (hash(hx, hy, 6) < 0.65 ? [247, 183, 210] : [255, 236, 244]))
        }
        break
      case 'pine':
        if (!green(i)) break
        if (cap) set(i, cap <= q ? [248, 250, 255] : [214, 226, 244])
        else if (t > 0.62 && hash(hx, hy, 7) < 0.5) set(i, [226, 236, 248])
        else mix(i, [36, 70, 84], 0.3)
        break
      case 'ice': {
        const crack = hash(hx, hy, 8) < 0.07
        set(i, crack ? ICE[0] : ramp(ICE, Math.max(0, Math.min(0.999, (L - 90) / 130)) * 0.75 + 0.25))
        break
      }
      case 'peak': mix(i, L > 120 ? [250, 252, 255] : [196, 208, 232], cap ? 0.9 : L > 150 ? 0.8 : 0.5); break
      case 'frost':
        if (cap) set(i, cap <= q ? [246, 249, 255] : [208, 220, 240])
        else if (green(i)) set(i, ramp(RIME, t))
        else mix(i, [214, 224, 242], 0.3)
        break
      case 'dry': if (green(i)) mix(i, OCHRE, 0.62); break
      case 'field': set(i, ramp(RIME, Math.max(0, Math.min(0.999, (L - 70) / 140)) * 0.7 + 0.3)); break
      case 'stubble': mix(i, GOLD, green(i) ? 0.7 : 0.35); break
      case 'sprout': if (!green(i)) mix(i, SPROUT, 0.3); else mix(i, SPROUT, 0.25); break
      case 'cap':
        if (cap) set(i, cap <= q ? [246, 249, 255] : [206, 219, 240])
        else if (green(i)) set(i, ramp(RIME, t * 0.85 + 0.15))
        break
    }
  }
}

/** Barvy, které se nepřebarvují: prapory a štíty v barvách rodu (jinak by v zimě zbělely). */
function nationColors(frame: string): number[] {
  const m = /_([a-z]+)$/.exec(frame), def = m ? (NATIONS as Record<string, { color: number; colorDark: number } | undefined>)[m[1]] : undefined
  return def ? [def.color, def.colorDark] : []
}

function sheet(sc: Phaser.Scene, season: SeasonId): Sheet {
  const key = `season_${season}`
  let s = sheets.get(key)
  if (!s || !sc.textures.exists(key) || sc.textures.get(key) !== s.tex) {
    if (sc.textures.exists(key)) sc.textures.remove(key)
    s = { tex: sc.textures.createCanvas(key, SIZE, SIZE)!, x: PAD, y: PAD, row: 0, dirty: false, miss: new Set() }
    sheets.set(key, s)
  }
  return s
}

function add(sc: Phaser.Scene, s: Sheet, atlas: string, frame: string, how: string): boolean {
  const src = sc.textures.get(atlas)
  if (!src.has(frame)) return false
  const f = src.get(frame), w = f.cutWidth, h = f.cutHeight
  if (s.x + w + PAD > SIZE) { s.x = PAD; s.y += s.row + PAD; s.row = 0 }
  if (s.y + h + PAD > SIZE) return false
  const ctx = s.tex.getContext()
  ctx.clearRect(s.x, s.y, w, h)
  ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, w, h, s.x, s.y, w, h)
  const img = ctx.getImageData(s.x, s.y, w, h)
  paint(img.data, w, h, how, /^(h2_|trh_|riverh_|fh_|ih_|rh_)/.test(frame), nationColors(frame))
  ctx.putImageData(img, s.x, s.y)
  s.tex.add(frame, 0, s.x, s.y, w, h)
  s.x += w + PAD; s.row = Math.max(s.row, h); s.dirty = true
  return true
}

/**
 * Klíč textury, ze které se má snímek v daném období kreslit: sezónní, pokud se snímek s obdobím mění, jinak atlas.
 * Spolu se snímkem připraví i jeho pohyblivé podoby (vlnění ve větru `_w`, vlající prapor `_f`), protože ty se
 * střídají přes `setFrame` na téže textuře. Po sérii volání je třeba zavolat `seasonFlush`.
 */
export function seasonKey(sc: Phaser.Scene, atlas: string, season: SeasonId | null, frame: string): string {
  const how = season && recipe(frame, season)
  if (!season || !how) return atlas
  const s = sheet(sc, season)
  if (s.tex.has(frame)) return s.tex.key
  if (s.miss.has(frame)) return atlas
  if (!add(sc, s, atlas, frame, how)) { s.miss.add(frame); return atlas }
  for (const twin of [`${frame}_w`, frame.replace(/^((?:h2_)?w?k?city_(?:[a-z]+_)?\dh?)_/, '$1_f_')]) if (twin !== frame && !s.tex.has(twin)) add(sc, s, atlas, twin, how)
  return s.tex.key
}

/** Pošle nově vyrobené snímky do grafické karty. */
export function seasonFlush(): void {
  for (const s of sheets.values()) if (s.dirty) { s.tex.refresh(); s.dirty = false }
}
