// Kurzor myši nad mapou: pixelová šipka a u ní ikona toho, co vybraná jednotka kliknutím udělá.

/** Záměr pod myší; prázdný řetězec = jen šipka. */
export type CursorKind = '' | 'select' | 'move' | 'attack' | 'shoot' | 'embark' | 'found' | 'work' | 'road' | 'swap' | 'no'

const ICON: Partial<Record<CursorKind, string>> = { move: 'move', attack: 'str', shoot: 'rng', embark: 'anchor', found: 'flag', work: 'work', road: 'road', swap: 'swap' }
const ARROW = ['X', 'XX', 'XWX', 'XWWX', 'XWWWX', 'XWWWWX', 'XWWWWWX', 'XWWWWWWX', 'XWWWWXXXX', 'XWWXWWX', 'XWX.XWWX', 'XX..XWWX', '.....XX']
const CROSS = ['RR....RR', 'RRR..RRR', '.RRRRRR.', '..RRRR..', '..RRRR..', '.RRRRRR.', 'RRR..RRR', 'RR....RR']
const SCALE = 2
const cache = new Map<CursorKind, string>()

function grid(ctx: CanvasRenderingContext2D, rows: string[], ox: number, oy: number, colors: Record<string, string>): void {
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (colors[ch]) { ctx.fillStyle = colors[ch]; ctx.fillRect((ox + x) * SCALE, (oy + y) * SCALE, SCALE, SCALE) } }))
}

function draw(kind: CursorKind, icon?: HTMLImageElement): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 24 * SCALE
  const ctx = cv.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  if (icon) ctx.drawImage(icon, 11 * SCALE, 11 * SCALE, icon.width * SCALE, icon.height * SCALE)
  if (kind === 'no') {
    // červený křížek s tmavým obrysem
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) grid(ctx, CROSS, 13 + dx, 13 + dy, { R: '#1a1426' })
    grid(ctx, CROSS, 13, 13, { R: '#e0453d' })
  }
  grid(ctx, ARROW, 0, 0, { X: '#1a1426', W: kind === 'select' ? '#f2c230' : '#ffffff' })
  return cv
}

/**
 * Dvojnásobné rozlišení pro displeje s dvojnásobnou hustotou: každý bod se rozdělí na čtyři a šikmé hrany se
 * vyhladí (Scale2x), takže šipka i ikona mají na takovém displeji jemné okraje místo schodů.
 */
function double(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width, h = src.height
  const a = new Uint32Array(src.getContext('2d')!.getImageData(0, 0, w, h).data.buffer)
  const out = document.createElement('canvas')
  out.width = w * 2; out.height = h * 2
  const img = new ImageData(w * 2, h * 2), b = new Uint32Array(img.data.buffer)
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), o = y * 2 * w * 2 + x * 2
    b[o] = C === A && C !== D && A !== B ? A : P
    b[o + 1] = A === B && A !== C && B !== D ? B : P
    b[o + w * 2] = D === C && D !== B && C !== A ? C : P
    b[o + w * 2 + 1] = B === D && B !== A && D !== C ? D : P
  }
  out.getContext('2d')!.putImageData(img, 0, 0)
  return out
}

/** Hodnoty CSS `cursor`: první funguje všude, druhá (když ji prohlížeč umí) přidá jemnou podobu pro husté displeje. */
function css(kind: CursorKind, icon?: HTMLImageElement): string {
  const base = draw(kind, icon), fall = kind === 'select' ? 'pointer' : 'default'
  // Dvakrát zdvojená kresba: body kurzoru jsou samy 2 × 2, takže hrany se vyhladí až druhým průchodem.
  const fine = double(double(base))
  return `url(${base.toDataURL()}) 1 1, ${fall}|image-set(url(${base.toDataURL()}) 1x, url(${fine.toDataURL()}) 4x) 1 1, ${fall}`
}

/**
 * Hodnoty CSS `cursor` pro daný záměr oddělené svislítkem (základní a jemná, viz `css`); `ready` se zavolá,
 * až se dočte ikona (pak se hodnota změní).
 */
export function cursorCss(kind: CursorKind, ready: () => void): string {
  const hit = cache.get(kind)
  if (hit) return hit
  const name = ICON[kind]
  if (!name) { const v = css(kind); cache.set(kind, v); return v }
  const img = new Image()
  img.onload = () => { cache.set(kind, css(kind, img)); ready() }
  img.src = `${import.meta.env.BASE_URL}assets/ui/ic_${name}.png`
  // Než se ikona načte, platí obyčejná šipka (do paměti se neukládá).
  return cursorCss('', ready)
}
