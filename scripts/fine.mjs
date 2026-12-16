// Jemná podoba obrázku rozhraní: PNG se zvětší na dvojnásobek s vyhlazením šikmých hran (Scale2x) a tmavý obrys,
// který by po zvětšení byl dva body silný, se ztenčí na jeden. Stejný postup jako u obrázků na mapě
// (art/hd2.px.js), jen bez stínování – ikony rozhraní mají zůstat ploché a čitelné.
import { inflateSync, deflateSync, crc32 } from 'node:zlib'

const OUTLINE = 0x1a1426ff // barva obrysu z palety (klíč k), jako RGBA

/** Přečte 8bitové PNG bez prokládání (paleta, RGB, RGBA, šedá) do pole RGBA čísel. */
export function decode(buf) {
  let w = 0, h = 0, type = 0, plte = null, trns = null
  const idat = []
  for (let p = 8; p < buf.length;) {
    const len = buf.readUInt32BE(p), id = buf.toString('latin1', p + 4, p + 8), body = buf.subarray(p + 8, p + 8 + len)
    if (id === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); type = body[9]; if (body[8] !== 8 || body[12] !== 0) throw new Error('nepodporované PNG') }
    else if (id === 'PLTE') plte = body
    else if (id === 'tRNS') trns = body
    else if (id === 'IDAT') idat.push(body)
    p += 12 + len
  }
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type]
  const raw = inflateSync(Buffer.concat(idat)), line = w * bpp, px = Buffer.alloc(line * h)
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
  const out = new Uint32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const s = i * bpp
    let r, g, b, a = 255
    if (type === 3) { const k = px[s] * 3; r = plte[k]; g = plte[k + 1]; b = plte[k + 2]; a = trns && px[s] < trns.length ? trns[px[s]] : 255 }
    else if (type === 2) { r = px[s]; g = px[s + 1]; b = px[s + 2] }
    else if (type === 6) { r = px[s]; g = px[s + 1]; b = px[s + 2]; a = px[s + 3] }
    else { r = g = b = px[s]; if (type === 4) a = px[s + 1] }
    out[i] = a === 0 ? 0 : ((r << 24) | (g << 16) | (b << 8) | a) >>> 0
  }
  return { w, h, px: out }
}

/** Zapíše pole RGBA čísel jako PNG. */
export function encode(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.writeUInt32BE(px[y * w + x], y * (w * 4 + 1) + 1 + x * 4)
  const chunk = (id, body) => { const b = Buffer.alloc(12 + body.length); b.writeUInt32BE(body.length, 0); b.write(id, 4, 'latin1'); body.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + body.length)), 8 + body.length); return b }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

/** PNG (Buffer) → PNG ve dvojnásobném rozlišení. */
export function fineCopy(buf) {
  const { w, h, px } = decode(buf)
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[y * w + x])
  const W = w * 2, H = h * 2, big = new Uint32Array(W * H)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), o = y * 2 * W + x * 2
    big[o] = C === A && C !== D && A !== B ? A : P
    big[o + 1] = A === B && A !== C && B !== D ? B : P
    big[o + W] = D === C && D !== B && C !== A ? C : P
    big[o + W + 1] = B === D && B !== A && D !== C ? D : P
  }
  // Má obrázek obrys? (většina okrajových bodů je v barvě obrysu)
  let edge = 0, edgeK = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const K = at(x, y)
    if (!K || (at(x, y - 1) && at(x, y + 1) && at(x - 1, y) && at(x + 1, y))) continue
    edge++; if (K === OUTLINE) edgeK++
  }
  if (!edge || edgeK / edge <= 0.6) return encode(W, H, big)
  const bat = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : big[y * W + x])
  const out = big.slice()
  // vnější bod dvoubodového obrysu odpadne…
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (big[y * W + x] !== OUTLINE) continue
    const up = bat(x, y - 1), down = bat(x, y + 1), left = bat(x - 1, y), right = bat(x + 1, y)
    if ((!up && down === OUTLINE) || (!down && up === OUTLINE) || (!left && right === OUTLINE) || (!right && left === OUTLINE)) out[y * W + x] = 0
  }
  // …a mezery, které tím na šikminách vzniknou, se doplní
  const oat = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : out[y * W + x])
  const fill = []
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (out[y * W + x]) continue
    if ([oat(x, y - 1), oat(x, y + 1), oat(x - 1, y), oat(x + 1, y)].some(n => n && n !== OUTLINE && (n & 255) === 255)) fill.push(y * W + x)
  }
  for (const i of fill) out[i] = OUTLINE
  return encode(W, H, out)
}
