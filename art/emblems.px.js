// ---------------------------------------------------------------- erby rodů
// Štít 22 × 22 (+ obrys 24 × 24) v barvách rodu a na něm zvíře rodu. Tvary jsou zadané ve spojitých souřadnicích štítu
// a kreslí se dvakrát: `em_<rod>` v 22 bodech a jemná podoba `emh_<rod>` ve dvojnásobném rozlišení (44 bodů, poloviční
// obrys; scripts/copy-art.mjs ji uloží jako ui2/em_<rod>.png). Hlavy jsou zepředu, aby se poznaly i v 18 bodech.

// Malíř: plní body, jejichž střed (v souřadnicích štítu) leží uvnitř tvaru. `s` = měřítko, `o` = okraj plátna v bodech.
const emPainter = (c, s, o, clipTo) => {
  const at = (x, y) => [(x - o + 0.5) / s, (y - o + 0.5) / s]
  const fill = (pred, col) => {
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
      const [u, v] = at(x, y)
      if ((!clipTo || clipTo(u, v)) && pred(u, v)) c.px(x, y, col)
    }
  }
  const E = (cx, cy, rx, ry = rx) => (u, v) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1
  const P = (pts) => (u, v) => {
    let inside = false
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1]
      if ((yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside
    }
    return inside
  }
  const R = (x, y, w, h) => (u, v) => u >= x && u < x + w && v >= y && v < y + h
  // úsečka dané tloušťky (v bodech štítu)
  const L = (x0, y0, x1, y1, w = 1) => (u, v) => {
    const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(u - x0 - t * dx, v - y0 - t * dy) <= w / 2
  }
  const U = (...ps) => (u, v) => ps.some((p) => p(u, v))
  const minus = (a, b) => (u, v) => a(u, v) && !b(u, v)
  // tvar s obrysem jednoho bodu plátna (v jemné podobě je obrys tenčí – stejně jako u jednotek)
  const grow = (p, d = 1 / s) => (u, v) => p(u, v) || p(u - d, v) || p(u + d, v) || p(u, v - d) || p(u, v + d)
  const lined = (p, col, line = "k") => { fill(grow(p), line); fill(p, col) }
  return { fill, E, P, R, L, U, minus, grow, lined, s }
}

// Štít: rovný vršek, boky se ke špičce sbíhají.
const emHW = (v) => (v < 11 ? 11 : Math.max(0.6, 11 * (1 - Math.pow((v - 10.5) / 11.5, 1.8))))
const emIn = (u, v) => v >= 0 && v < 22 && Math.abs(u - 11) < emHW(v) && !(v < 1 && (u < 1 || u > 21))
const emInner = (u, v) => emIn(u - 2, v) && emIn(u + 2, v) && emIn(u, v - 2) && emIn(u, v + 2) && emIn(u - 1, v + 1) && emIn(u + 1, v + 1)

const kinEmblem = (id, lite, dark, hi, draw) => {
  for (const [name, s, o] of [[`em_${id}`, 1, 0], [`emh_${id}`, 2, 1]]) {
    sprite(name, { w: 22 * s + 2 * o, h: 22 * s + 2 * o, outline: "k" }, (c) => {
      const p = emPainter(c, s, o)
      p.fill(emIn, dark)
      p.fill(emInner, lite)
      // odlesk vlevo nahoře
      p.fill((u, v) => emInner(u, v) && (p.R(2, 2, 1, 11)(u, v) || p.R(2, 2, 8, 1)(u, v)), hi)
      draw(emPainter(c, s, o, emInner))
      // osvětlená hrana štítu vlevo nahoře
      p.fill((u, v) => emIn(u, v) && !emIn(u - 1 / s, v - 1 / s), lite)
    })
  }
}

// Bobři: hlava s hlodáky nad vlnami řeky.
kinEmblem("aur", "y", "Y", "x", (p) => {
  const ears = p.U(p.E(6.4, 5.6, 1.7), p.E(15.6, 5.6, 1.7)), head = p.E(11, 10.2, 6, 5.1)
  p.lined(p.U(ears, head), "b", "E")
  p.fill(p.U(p.E(6.4, 5.6, 0.8), p.E(15.6, 5.6, 0.8)), "B")
  p.fill(p.E(11, 12.6, 3.7, 2.4), "l")
  p.fill(p.E(11, 11.2, 1.4, 0.8), "E")
  p.fill(p.U(p.R(7.5, 8.2, 1, 1), p.R(13.5, 8.2, 1, 1)), "k")
  p.lined(p.R(9.6, 13.4, 2.8, 2.6), "w", "E")
  p.fill(p.R(10.9, 13.4, 0.25, 2.6), "W")
  // vlny
  p.fill((u, v) => v > 16.4 + Math.sin(u / 1.6) * 0.6, "d")
  p.fill((u, v) => Math.abs(v - (16.4 + Math.sin(u / 1.6) * 0.6)) < 0.5, "I")
  p.fill((u, v) => v > 18.6, "D")
})

// Jezevci: bílá hlava s černými pruhy přes oči.
kinEmblem("khar", "r", "R", "a", (p) => {
  const head = p.U(p.E(11, 9.6, 6.2, 5.2), p.P([5.2, 10, 16.8, 10, 12.6, 17.2, 9.4, 17.2]))
  const ears = p.U(p.E(5.4, 5.6, 1.5, 1.4), p.E(16.6, 5.6, 1.5, 1.4))
  p.lined(p.U(head, ears), "w")
  p.fill(ears, "U")
  const stripe = (m) => p.P([11 + m * 1, 4.2, 11 + m * 3.8, 4.6, 11 + m * 2.3, 14.4, 11 + m * 1.2, 15.6])
  p.fill(p.U(stripe(-1), stripe(1)), "U")
  // šedý lem dole po stranách tlamy
  p.fill(p.minus(p.U(p.P([5.2, 10.6, 7.6, 10.6, 9.6, 16.6, 9.4, 17.2]), p.P([16.8, 10.6, 14.4, 10.6, 12.4, 16.6, 12.6, 17.2])), p.U(stripe(-1), stripe(1))), "W")
  p.fill(p.U(p.R(8.2, 9.2, 1, 1), p.R(12.8, 9.2, 1, 1)), "w")
  p.fill(p.E(11, 16.3, 1.3, 0.8), "k")
})

// Vydry: hlava s vousky vynořená z vody.
kinEmblem("thal", "d", "D", "I", (p) => {
  const head = p.U(p.E(11, 10.4, 6, 4.8), p.E(5.6, 7.4, 1.3), p.E(16.4, 7.4, 1.3))
  p.lined(head, "b", "E")
  p.fill(p.E(11, 12.4, 3.8, 2.3), "L")
  p.fill(p.E(11, 11.4, 1.5, 0.9), "E")
  p.fill(p.U(p.R(8, 8.8, 1, 1), p.R(13, 8.8, 1, 1)), "k")
  for (const m of [-1, 1]) for (const [y0, y1] of [[12.2, 11.4], [13, 13.6]]) p.fill(p.L(11 + m * 2.4, y0, 11 + m * 7, y1, 0.5), "w")
  // voda zakrývá krk, kolem hlavy se čeří
  p.fill((u, v) => v > 15.2 + Math.sin(u / 1.3) * 0.5, "i")
  p.fill((u, v) => Math.abs(v - (15.2 + Math.sin(u / 1.3) * 0.5)) < 0.5, "v")
  p.fill(p.U(p.R(4, 17.4, 3, 0.6), p.R(14.5, 17.6, 3.5, 0.6), p.R(9, 19, 4, 0.6)), "I")
})

// Lišky: liščí tvář s bílými lícemi a černými špičkami uší.
kinEmblem("sylv", "V", "X", "#c58cf0", (p) => {
  const earL = p.P([3.6, 2.4, 9, 5.8, 4.6, 9.6]), earR = p.P([18.4, 2.4, 13, 5.8, 17.4, 9.6])
  const face = p.U(p.P([3.8, 7, 18.2, 7, 11.9, 17.6, 10.1, 17.6]), p.E(11, 8.4, 6.6, 3.8))
  p.lined(p.U(earL, earR, face), "a", "E")
  p.fill(p.U(p.P([4.6, 4, 7.4, 6.2, 5, 8.2]), p.P([17.4, 4, 14.6, 6.2, 17, 8.2])), "B")
  p.fill(p.U(p.P([3.6, 2.4, 5.6, 3.6, 4, 5]), p.P([18.4, 2.4, 16.4, 3.6, 18, 5])), "k")
  p.fill(p.U(p.P([4.2, 9.2, 9.4, 12.2, 10.6, 17.6, 10.1, 17.6]), p.P([17.8, 9.2, 12.6, 12.2, 11.4, 17.6, 11.9, 17.6])), "w")
  p.fill(p.U(p.P([7, 9.6, 9.4, 10.2, 8.2, 11]), p.P([15, 9.6, 12.6, 10.2, 13.8, 11])), "k")
  p.fill(p.E(11, 16.6, 1.2, 0.9), "k")
})

// Vlci: vyjící vlk před úplňkem.
kinEmblem("tark", "a", "#a8551a", "#f8b060", (p) => {
  p.lined(p.E(13, 8.6, 5.8), "x", "#a8551a")
  p.fill(p.U(p.E(15.6, 6.4, 1.1, 0.9), p.E(16.4, 11.4, 0.8, 0.7), p.E(11.6, 12.6, 0.9, 0.7)), "#f6d890")
  const wolf = p.P([3.6, 19.8, 4.2, 15.6, 5.2, 12.4, 6.2, 10, 6.8, 8.2, 6.6, 5.4, 7.4, 3, 8.8, 5.2, 10.2, 5, 14, 2.4, 14.8, 3,
    13.4, 4.8, 12.4, 5.8, 14.2, 5.6, 12.2, 7.6, 11, 9, 11.6, 11.2, 10.8, 12.4, 12, 14, 11.2, 15.4, 12.4, 17.2, 12, 19.8])
  p.fill(p.U(wolf, p.E(10, 24.6, 12, 5)), "U")
  // odlesk měsíce na hraně, která k němu hledí
  const d = 0.9 / p.s
  p.fill((u, v) => wolf(u, v) && !wolf(u + d, v) && v < 17, "T")
  p.fill(p.R(9.4, 5.8, 0.9, 0.6), "x")
})

// Křečci: tvář s nacpanými lícemi a semínkem v tlapkách.
kinEmblem("zahi", "#2fc7a8", "#1a7f74", "#8eecd6", (p) => {
  const ears = p.U(p.E(5.8, 5.8, 2), p.E(16.2, 5.8, 2))
  const head = p.U(p.E(11, 10.6, 6.4, 5.4), p.E(5.6, 13, 3.2, 2.9), p.E(16.4, 13, 3.2, 2.9))
  p.lined(p.U(ears, head), "L", "Z")
  p.fill(p.U(p.E(5.8, 5.8, 1), p.E(16.2, 5.8, 1)), "f")
  p.fill(p.E(11, 7.4, 3.2, 2), "s")
  p.fill(p.U(p.E(5.8, 13.4, 2.6, 2.2), p.E(16.2, 13.4, 2.6, 2.2), p.E(11, 13.6, 2.4, 1.8)), "w")
  p.fill(p.U(p.R(8, 9.4, 1, 1), p.R(13, 9.4, 1, 1)), "k")
  p.fill(p.E(11, 11.8, 0.9, 0.6), "F")
  p.lined(p.E(11, 16.8, 1.5, 2), "y", "Z")
  p.fill(p.L(11, 15.2, 11, 18.4, 0.5), "Y")
  p.lined(p.U(p.E(9.1, 16.4, 0.9), p.E(12.9, 16.4, 0.9)), "f", "Z")
})

// Medvědi: otisk tlapy s drápy.
kinEmblem("morv", "#e8e6d8", "#9a9788", "w", (p) => {
  const pad = p.U(p.E(11, 14.4, 4, 3), p.E(8.8, 15.8, 2, 1.6), p.E(13.2, 15.8, 2, 1.6))
  const toes = [[5.6, 9.8], [8.7, 6.9], [13.3, 6.9], [16.4, 9.8]]
  // drápy jen v jemné podobě; v 22 bodech by se slily s prsty
  if (p.s > 1) for (const [x, y] of toes) p.fill(p.P([x - 0.5, y - 1.4, x + 0.5, y - 1.4, x, y - 2.9]), "E")
  // v 22 bodech bez obrysu (prsty by se slily), tmavší hnědou
  if (p.s > 1) p.lined(p.U(pad, ...toes.map(([x, y]) => p.E(x, y, 1.35, 1.7))), "B", "E")
  else p.fill(p.U(pad, ...toes.map(([x, y]) => p.E(x, y, 1.2, 1.6))), "E")
  p.fill(p.U(p.E(10, 13.2, 1.6, 0.8), ...toes.map(([x, y]) => p.E(x - 0.4, y - 0.6, 0.5, 0.6))), p.s > 1 ? "b" : "B")
})

// Sovy: sova zepředu s velkýma očima a péřovými oušky.
kinEmblem("lume", "#f06aa8", "#a83a70", "#f8a8cc", (p) => {
  const body = p.U(p.E(11, 11.4, 6.2, 6.4), p.P([4.6, 3, 8.6, 6, 5, 8.4]), p.P([17.4, 3, 13.4, 6, 17, 8.4]))
  p.lined(body, "l", "E")
  p.fill(p.E(11, 16, 3.8, 2.6), "L")
  for (const y of [14.6, 16.4]) for (const x of [9.6, 12.4]) p.fill(p.P([x - 0.8, y, x + 0.8, y, x, y + 0.8]), "b")
  for (const m of [-1, 1]) {
    p.lined(p.E(11 + m * 2.9, 10.2, 2.6), "z", "b")
    p.fill(p.E(11 + m * 2.9, 10.2, 1.6), "y")
    p.fill(p.E(11 + m * 2.9, 10.2, 0.8), "k")
  }
  p.fill(p.U(p.L(7.2, 7, 10.4, 8.4, 0.7), p.L(14.8, 7, 11.6, 8.4, 0.7)), "B")
  p.lined(p.P([10, 11.8, 12, 11.8, 11, 14.2]), "Y", "E")
})

// Krysáci: krysí hlava z profilu s rudým okem.
kinEmblem("barb", "1", "2", "t", (p) => {
  const head = p.P([3.2, 12.6, 6, 10.4, 9.4, 8.2, 13.4, 7.4, 17, 8.6, 18.6, 11.6, 17.2, 14.6, 13, 15.8, 8, 14.8, 4.4, 13.8])
  p.lined(head, "u")
  p.lined(p.E(14.4, 6.6, 2.3, 2.7), "u")
  p.fill(p.E(14.4, 6.8, 1.3, 1.7), "f")
  p.fill(p.minus(head, p.P([3.2, 12.6, 18.6, 12.4, 17.2, 14.6, 13, 15.8, 8, 14.8, 4.4, 13.8])), "W")
  p.fill(p.E(9.6, 10.2, 0.9, 0.8), "r")
  p.fill(p.E(3.6, 12.6, 0.7), "f")
  p.fill(p.R(5, 13.8, 0.8, 1.4), "w")
  for (const [y0, y1] of [[11.8, 10.4], [12.6, 12.8]]) p.fill(p.L(5.4, y0, 1.6, y1, 0.4), "W")
  // lysý ocas stočený pod hlavou
  p.fill(p.U(p.L(15.4, 15.2, 15.6, 17.4, 0.8), p.L(15.6, 17.4, 13.2, 18.6, 0.8), p.L(13.2, 18.6, 11.4, 18, 0.7)), "f")
})
