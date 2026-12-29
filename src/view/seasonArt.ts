// Roční období zvířecího světa na obrázcích mapy. Stromy, řeky, hory, pole, drobnosti, stavby a sídla jsou v atlasu
// nakreslené jednou (v létě); jarní, podzimní a zimní podobu z nich hra vyrábí sama, až když ji potřebuje:
//  – jaro: listnáče kvetou, pole se zelenají;
//  – podzim: listnáče zezlátnou a zrudnou, tráva a pole zežloutnou;
//  – zima: sněhové čepice na jehličnanech, střechách a skalách, led na řekách, ušlapaný sníh na stezkách. Co by
//    přebarvením na bílé zemi zmizelo (pole, ohrady, hory, obilí, Doubrava), má zimní podobu nakreslenou ručně
//    (`…_winter`, hory a pahorky `…_s`) a nepřebarvuje se.
// Každé období má vlastní texturu `season_<období>` se snímky stejných jmen jako v atlasu.
import Phaser from 'phaser'
import { NATIONS } from '../game/data.ts'

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter'

const SIZE = 4096, PAD = 1 // 4096: jemné snímky `h4_…` jsou 4× větší; co se nevejde, zůstane v letní podobě
interface Sheet { tex: Phaser.Textures.CanvasTexture; x: number; y: number; row: number; dirty: boolean; miss: Set<string> }
const sheets = new Map<string, Sheet>()

type RGB = readonly [number, number, number]
const RIME: RGB[] = [[104, 120, 152], [146, 164, 196], [188, 204, 230], [224, 234, 248], [248, 250, 255]]
const AMBER: RGB[] = [[96, 58, 38], [152, 86, 30], [204, 124, 32], [242, 164, 44], [252, 208, 92]]
const RED: RGB[] = [[84, 30, 36], [138, 36, 51], [192, 58, 48], [228, 98, 50], [246, 152, 70]]
// Led je o stupeň tmavší a modřejší než sníh (sníh světlý, led střední, předměty tmavé), břeh řeky tmavý.
const ICE: RGB[] = [[112, 150, 196], [134, 170, 210], [156, 188, 222], [196, 218, 240]], BANK: RGB = [58, 78, 116]
// Stezka v zimě: vyšlapaná až na hlínu – teplá a tmavá, zřetelně tmavší než stín lesa a mraků na sněhu.
const TRACK: RGB[] = [[58, 42, 38], [84, 62, 50], [110, 84, 66], [136, 108, 88]]
const GOLD: RGB = [226, 180, 80], SPROUT: RGB = [120, 214, 92], OCHRE: RGB = [196, 156, 66]

function hash(x: number, y: number, k: number): number {
  let v = (Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(k + 7, 1274126177)) | 0
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
const ramp = (r: RGB[], t: number): RGB => r[Math.max(0, Math.min(r.length - 1, Math.floor(t * r.length)))]

/** Zeleň světlejší než tohle je záře (světlušky na majáku), ne tráva: období ji nepřebarvuje. */
const GLOW = 150

/** Jak se má snímek v daném období změnit; null = zůstává letní. */
function recipe(frame: string, season: SeasonId): string | null {
  if (season === 'summer') return null
  const n = frame.replace(/^h[24]_/, '')
  // Ručně kreslené zimní podoby (holé listnáče, zimní sídla, pole, ohrady, suroviny, hory) se už nepřebarvují.
  if (/^(trh?_r2?b|wkcity_)|_winter(_\d)?$|^fh?_mountain_\d+_s$/.test(n)) return null
  if (/^trh?_r/.test(n)) return season === 'winter' ? 'rime' : season === 'autumn' ? (/_r2/.test(n) ? 'red' : 'amber') : (/_r2/.test(n) ? 'bloomW' : 'bloomP')
  if (/^trh?_p/.test(n)) return season === 'winter' ? 'pine' : null
  if (/^riverh?_/.test(n)) return season === 'winter' ? 'ice' : null
  // Pahorky na podzim žloutnou s krajinou (zimní podobu `_s` mají kreslenou).
  if (/^fh?_hills_\d+$/.test(n)) return season === 'autumn' ? 'dryH' : null
  if (/^road_b/.test(n)) return season === 'winter' ? 'cross' : null
  if (/^road_f/.test(n)) return season === 'winter' ? 'ford' : null
  if (/^road_/.test(n)) return season === 'winter' ? 'track' : null
  // Starý dub žije s lesem: na jaře kvete, na podzim zlátne, v zimě stojí pod sněhem (zlatý žalud zůstává). Houští na podzim rudne.
  if (/^f_oak_/.test(n)) return season === 'winter' ? 'oakW' : season === 'autumn' ? 'amber' : 'bloomW'
  if (/^f_wild_/.test(n)) return season === 'winter' ? 'cap' : season === 'autumn' ? 'red' : null
  if (/^f_sling/.test(n)) return season === 'winter' ? 'cap' : null
  if (/^d_/.test(n)) return season === 'winter' ? 'frost' : season === 'autumn' ? 'dry' : null
  // Slunečnicové pole má všechna období nakreslená ručně.
  if (/^ih?_sunflower/.test(n)) return null
  if (/^ih?_farm/.test(n)) return season === 'autumn' ? 'stubble' : 'sprout'
  // Suroviny: Doubrava na podzim zlátne; v zimě kámen a ruda pod sněhem ztmavnou, světlí kozli dostanou zimní srst.
  if (/^rh?_gold_b/.test(n)) return season === 'autumn' ? 'amber' : null
  if (season === 'winter' && /^rh?_(stone|iron|gold)/.test(n)) return 'rock'
  if (season === 'winter' && /^rh?_horses/.test(n)) return 'coat'
  // Sídla zvířat stojí ve stromech a mezi nimi: jejich zeleň se mění s lesem.
  if (season !== 'winter' && /^kcity_/.test(n)) return season === 'autumn' ? 'amber' : 'bloomP'
  // Divy hvozdu: sníh jen na rovné vršky, jinovatka a podzimní žloutnutí jen na trávu a břečťan (zářivá zeleň světlušek zůstává), hráz zamrzá.
  if (/^f_m_/.test(n)) return season === 'winter' ? (n === 'f_m_dam' ? 'capMw' : 'capM') : season === 'autumn' ? 'dryM' : null
  // Světlý kámen (zřícenina, skalka dolu) by pod sněhem splynul se zemí: ztmavne do šedomodra.
  if (season === 'winter' && /^(ih?_mine|f_ruins)/.test(n)) return 'rock'
  if (season === 'winter' && /^ih?_village/.test(n)) return 'market'
  if (season === 'winter' && /^(ih?_|k?city_|f_hut|f_camp|f_wonder)/.test(n)) return 'cap'
  return null
}

/** Přebarví pixely jednoho snímku (RGBA) podle receptu. `q` = kolikrát je snímek jemnější než hrubá kresba. */
function paint(d: Uint8ClampedArray, w: number, h: number, how: string, q: number, keep: number[]): void {
  const at = (x: number, y: number): number => (y * w + x) * 4
  const solid = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && d[at(x, y) + 3] === 255
  const lum = (i: number): number => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11
  const dark = (i: number): boolean => lum(i) < 44
  const green = (i: number): boolean => d[i + 1] > d[i] + 10 && d[i + 1] > d[i + 2] + 10
  const set = (i: number, c: RGB): void => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2] }
  const mix = (i: number, c: RGB, t: number): void => { d[i] += (c[0] - d[i]) * t; d[i + 1] += (c[1] - d[i + 1]) * t; d[i + 2] += (c[2] - d[i + 2]) * t }
  // Kde na obrázek „nasněží“: pixel, nad kterým je (přes nejvýš obrys) už jen vzduch.
  const depth = new Uint8Array(w * h)
  const capM = how === 'capM' || how === 'capMw'
  const capDepth = (how === 'pine' || how === 'cap' || how === 'oakW' || how === 'market' || capM ? 3 : 2) * q
  if (how === 'cap' || capM || how === 'pine' || how === 'frost' || how === 'rock' || how === 'cross' || how === 'oakW' || how === 'market') {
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
    if (capM) {
      // Na strmém svahu a na tenké tyči sníh nedrží: čepice jen tam, kde má sloupec vedle sebe vršek skoro stejně vysoko.
      const top = new Int16Array(w).fill(-99)
      for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (solid(x, y)) { top[x] = y; break }
      for (let x = 0; x < w; x++) {
        const flat = (o: number): boolean => x + o >= 0 && x + o < w && top[x + o] >= 0 && Math.abs(top[x + o] - top[x]) <= q
        if (!flat(-q) && !flat(q)) for (let y = 0; y < h; y++) depth[y * w + x] = 0
      }
    }
  }
  // Pole farmy se mění celé, stavby na něm (nora, seno, koš) jen jako tráva: stavba = co leží v řádku i sloupci mezi body obrysu.
  const built = new Uint8Array(w * h)
  if (how === 'stubble' || how === 'sprout') {
    const span = (n: number, m: number, px: (a: number, b: number) => number): Int16Array => {
      const r = new Int16Array(n * 2).fill(-1)
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const i = px(a, b); if (d[i + 3] === 255 && dark(i)) { if (r[a * 2] < 0) r[a * 2] = b; r[a * 2 + 1] = b } }
      return r
    }
    const rows = span(h, w, (y, x) => at(x, y)), cols = span(w, h, (x, y) => at(x, y))
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y * 2] >= 0 && x >= rows[y * 2] && x <= rows[y * 2 + 1] && cols[x * 2] >= 0 && y >= cols[x * 2] && y <= cols[x * 2 + 1]) built[y * w + x] = 1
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
        // tmavá čára břehu drží řeku ve sněhu; hladina je klidná, jen odlesky a sem tam prasklina
        if (L < 75) set(i, BANK)
        else set(i, hash(hx, hy, 8) < 0.025 ? ICE[0] : L > 150 ? ICE[3] : L > 112 ? ICE[2] : ICE[1])
        break
      }
      case 'track': if (d[i] > d[i + 2] + 20) set(i, ramp(TRACK, Math.max(0, Math.min(0.999, (L - 60) / 130)))); break
      case 'cross': if (cap) set(i, cap <= q ? [246, 249, 255] : [206, 219, 240]); break   // lávka: sníh na prknech
      case 'ford':
        // brod: přes led vede tmavý prošlapaný pruh a v něm tmavé kameny (bílé kameny na světlém ledu nebyly vidět)
        if (d[i + 2] > d[i] + 30) set(i, hash(hx, hy, 9) < 0.2 ? [86, 116, 160] : [62, 88, 132])
        else mix(i, [52, 56, 76], L > 150 ? 0.45 : 0.6)
        break
      case 'rock':
        if (cap) set(i, cap <= q ? [246, 249, 255] : [206, 219, 240])
        else if (green(i)) set(i, [96, 104, 126])   // břečťan v zimě není zelený
        else if (L > 120) mix(i, [84, 92, 118], 0.42)
        break
      case 'oakW':
        // Starý dub: sníh jen na temeni, pod ním tmavá spleť větví (spodek koruny nejtmavší) s hrstmi sněhu
        if (cap) set(i, cap <= q ? [246, 249, 255] : [206, 219, 240])
        else if (green(i)) set(i, t > 0.62 && hash(hx >> 1, hy >> 1, 7) < 0.3 ? [222, 232, 246] : t > 0.5 ? [124, 104, 96] : t > 0.25 ? [92, 72, 66] : [62, 46, 46])
        break
      case 'market':
        // trhová ves: písek plácku je v zimě ušlapaný sníh, klobouky hub pod čepicí
        if (cap) set(i, cap <= q ? [246, 249, 255] : [206, 219, 240])
        else if (d[i] > d[i + 2] + 60 && d[i + 1] > d[i + 2] + 40 && L > 140 && L < 215) set(i, L > 185 ? [196, 204, 222] : [168, 178, 202])
        break
      case 'coat': mix(i, L > 150 ? [150, 128, 110] : [96, 84, 80], L > 150 ? 0.8 : 0.35); break
      case 'frost':
        if (cap) set(i, cap <= q ? [246, 249, 255] : [208, 220, 240])
        else if (green(i)) set(i, ramp(RIME, t))
        else mix(i, [214, 224, 242], 0.3)
        break
      case 'dry': if (green(i)) mix(i, OCHRE, 0.62); break
      case 'dryH': mix(i, [166, 138, 74], 0.38); break   // stejný posun jako podzimní pahorkatina v ground.ts
      case 'stubble': if (built[y * w + x]) { if (green(i)) mix(i, OCHRE, 0.62) } else mix(i, GOLD, green(i) ? 0.7 : 0.35); break
      case 'sprout': if (!built[y * w + x] || green(i)) mix(i, SPROUT, green(i) ? 0.25 : 0.3); break
      case 'cap':
        if (cap) set(i, cap <= q ? [246, 249, 255] : [206, 219, 240])
        else if (green(i)) set(i, ramp(RIME, t * 0.85 + 0.15))
        break
      case 'capM': case 'capMw':
        if (cap) set(i, cap <= q ? [246, 249, 255] : [206, 219, 240])
        else if (green(i) && L < GLOW) set(i, ramp(RIME, t * 0.85 + 0.15))
        else if (how === 'capMw' && d[i + 2] > d[i] + 30 && d[i + 2] >= d[i + 1]) set(i, ramp(ICE, Math.max(0, Math.min(0.999, (L - 90) / 130)) * 0.75 + 0.25))
        break
      case 'dryM': if (green(i) && L < GLOW) mix(i, OCHRE, 0.62); break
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
  paint(img.data, w, h, how, frame.startsWith('h4_') ? 2 * ((src.customData as { h4?: number }).h4 ?? 2) : /^(h2_|trh_|riverh_|fh_|ih_|rh_)/.test(frame) ? 2 : 1, nationColors(frame))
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
  for (const twin of [`${frame}_w`, frame.replace(/^((?:h[24]_)?w?k?city_(?:[a-z]+_)?\dh?)_/, '$1_f_')]) if (twin !== frame && !s.tex.has(twin)) add(sc, s, atlas, twin, how)
  return s.tex.key
}

/** Pošle nově vyrobené snímky do grafické karty. */
export function seasonFlush(): void {
  for (const s of sheets.values()) if (s.dirty) { s.tex.refresh(); s.dirty = false }
}
