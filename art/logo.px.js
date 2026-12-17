// ---------------------------------------------------------------- logo STARÝ DUB (úvodní obrazovka a spouštěcí animace)
// Písmena vyřezaná ze dřeva s kůrou do hloubky, která se sbíhá ke středu loga. Každé písmeno je samostatný obrázek
// `logo_0`–`logo_7` přes celou plochu loga: na stránce leží na sobě a v úvodní animaci se snášejí jedno po druhém.
// Místo čárky nad Ý je dubový list, v D visí žalud, v U sedí sova a z písmen rostou kořeny.
const LOGO_W = 248, LOGO_H = 70, LOGO_TOP = 17, LOGO_FACE = 33, LOGO_DEPTH = 9
// Tvar písmene: plné mnohoúhelníky a po nich díry (souřadnice od levého horního rohu písmene).
const LOGO_GLYPHS = [
  { x: 5, add: [[3, 0, 24, 0, 26, 2, 26, 10, 18, 10, 18, 8, 9, 8, 9, 12, 23, 12, 26, 15, 26, 30, 23, 33, 2, 33, 0, 31, 0, 23, 8, 23, 8, 25, 17, 25, 17, 21, 3, 21, 0, 18, 0, 3]] },
  { x: 33, add: [[0, 0, 26, 0, 26, 10, 22, 10, 20, 8, 18, 8, 18, 33, 8, 33, 8, 8, 6, 8, 4, 10, 0, 10]] },
  { x: 60, add: [[8, 0, 19, 0, 27, 33, 18, 33, 17, 27, 10, 27, 9, 33, 0, 33]], cut: [[12, 20, 13, 11, 14, 11, 15, 20]] },
  { x: 89, add: [[0, 0, 22, 0, 26, 4, 26, 16, 22, 20, 28, 33, 18, 33, 13, 22, 9, 22, 9, 33, 0, 33]], cut: [[9, 8, 17, 8, 17, 14, 9, 14]] },
  { x: 116, add: [[0, 0, 9, 0, 14, 12, 19, 0, 28, 0, 18, 21, 18, 33, 9, 33, 9, 21]] },
  { x: 157, add: [[0, 0, 22, 0, 28, 6, 28, 27, 22, 33, 0, 33]], cut: [[9, 8, 17, 8, 19, 10, 19, 23, 17, 25, 9, 25]] },
  { x: 187, add: [[0, 0, 9, 0, 9, 25, 18, 25, 18, 0, 27, 0, 27, 29, 23, 33, 4, 33, 0, 29]] },
  { x: 216, add: [[0, 0, 22, 0, 26, 4, 26, 13, 23, 16, 27, 19, 27, 29, 23, 33, 0, 33]], cut: [[9, 7, 17, 7, 17, 12, 9, 12], [9, 20, 18, 20, 18, 26, 9, 26]] },
]
// Praskliny ve dřevě: lomené čáry od hrany dovnitř písmene.
const LOGO_CRACKS = [
  [[12, 0, 12, 3, 15, 5], [26, 22, 22, 22, 20, 25], [0, 8, 4, 8, 5, 11]],
  [[8, 18, 12, 18, 13, 21, 13, 25], [20, 0, 20, 4, 22, 5]],
  [[21, 9, 18, 11, 18, 15], [3, 22, 7, 23, 7, 27], [11, 0, 12, 4]],
  [[0, 12, 4, 12, 6, 15, 6, 19], [26, 9, 22, 9, 20, 7], [23, 33, 21, 28]],
  [[9, 25, 13, 25, 14, 28], [5, 10, 8, 10, 9, 6], [22, 13, 20, 9]],
  [[0, 20, 4, 20, 5, 24], [28, 13, 24, 13, 23, 9], [14, 33, 14, 29]],
  [[0, 9, 4, 9, 5, 13], [27, 17, 23, 17, 22, 21], [10, 33, 11, 29]],
  [[0, 15, 5, 15, 6, 18], [26, 8, 22, 8], [14, 33, 14, 30, 17, 28]],
]
// Kořeny: [x v písmeni, délka, sklon]
const LOGO_ROOTS = [[[4, 6, -1], [20, 4, 1]], [[10, 8, -1], [15, 5, 1]], [[3, 5, -1], [23, 4, 0]], [[4, 7, -1], [24, 5, 1]], [[11, 4, 0], [15, 7, 1]], [[5, 6, -1], [17, 4, 1]], [[8, 4, -1], [18, 7, 1]], [[5, 4, 0], [21, 7, 1]]]

const logoInside = (poly, x, y) => {
  let hit = false
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const [ax, ay, bx, by] = [poly[i], poly[i + 1], poly[j], poly[j + 1]]
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit
  }
  return hit
}
// Dubový list s laloky: řapík v bodě [x, y], úhel ve stupních (0 = doprava, −90 = nahoru), délka v bodech.
const logoLeaf = (x, y, deg, len, cols = ["#b8dc62", "#7cb84a", "#3f8440"]) => (c) => {
  const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a)
  const half = (u) => u < 0 || u > 1 ? -1 : len * 0.34 * Math.sin(Math.PI * Math.pow(u, 0.75)) * (0.74 + 0.36 * Math.cos(u * 3 * 2 * Math.PI + 2.6)) + 0.6
  const cells = []
  for (let Y = -len - 2; Y <= len + 2; Y++) for (let X = -len - 2; X <= len + 2; X++) {
    const u = (X * ca + Y * sa) / len, v = -X * sa + Y * ca
    if (Math.abs(v) <= half(u)) cells.push([X, Y, u, v])
  }
  for (const [X, Y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.px(x + X + dx, y + Y + dy, "#1a1426")
  for (const [X, Y, u, v] of cells) {
    const up = ca >= 0 ? v < 0 : v > 0                                  // horní polovina listu je osvětlená
    c.px(x + X, y + Y, Math.abs(v) < 0.55 && u < 0.85 ? cols[2] : up ? (Math.abs(v) > half(u) - 1.6 ? cols[0] : cols[1]) : Math.abs(v) > half(u) - 1.4 ? cols[2] : cols[1])
  }
  c.px(x, y, "#5f3a26"); c.px(Math.round(x - ca), Math.round(y - sa), "#5f3a26")
}
const LOGO_DARKLEAF = ["#7cb84a", "#4f9444", "#2a6238"], LOGO_GOLDLEAF = ["#ffe070", "#f0a83c", "#b8641e"]
sprite("_logoacorn", { swap: { k: "#1a1426", b: "#a8703c", B: "#6a4228", l: "#dca860", y: "#ffd24a", o: "#f0a030", O: "#b8621c", w: "#fffbe0" } }, `
  ....b....
  ....b....
  ..lllbb..
  .lblblbB.
  .blblbBB.
  .yyyyooO.
  .ywyyooO.
  .ywyyooO.
  .yyyoooO.
  ..yyooO..
  ...ooO...
  ....O....`)
sprite("_logoowl", { swap: { k: "#1a1426", b: "#8c5a36", B: "#5f3a26", l: "#d8a468", y: "#ffd23c", w: "#fff4c8", a: "#f08a2c" } }, `
  b.......b
  bb.....bb
  blbbbbblb
  bwwwbwwwb
  bwkybykwb
  bwyylyywb
  bblwawlbb
  Bblllllbb
  Bblblblbb
  Bbllblbbb
  BBblblbBB
  .BBbbbBB.`)

LOGO_GLYPHS.forEach((g, i) => {
  // Obrys se přidá až kolem celku (o bod na každou stranu), proto je plocha o dva body menší.
  sprite(`logo_${i}`, { w: LOGO_W, h: LOGO_H, outline: "#1a1426" }, (c) => {
    const face = (x, y) => y >= 0 && y < LOGO_FACE && g.add.some((p) => logoInside(p, x + 0.5, y + 0.5)) && !(g.cut ?? []).some((p) => logoInside(p, x + 0.5, y + 0.5))
    const at = (x, d) => Math.round(g.x + x + (LOGO_W / 2 - g.x - x) * d * 0.006)
    const bark = ["#8a5634", "#74452c", "#5f3a26", "#4a2c22"]
    const r = c.rng(100 + i)
    for (const [x, len, lean] of LOGO_ROOTS[i]) for (let k = 0; k < len; k++) {
      const X = at(x, LOGO_DEPTH) + Math.round(lean * k * k / 14), w = k < len * 0.45 ? 3 : k < len * 0.8 ? 2 : 1
      c.hline(X, LOGO_TOP + LOGO_FACE + LOGO_DEPTH - 1 + k, w, "#4a2c22"); c.px(X, LOGO_TOP + LOGO_FACE + LOGO_DEPTH - 1 + k, "#74452c")
    }
    // kůra: od nejhlubší vrstvy k líci, svislé rýhy podle sloupce
    const groove = Array.from({ length: 32 }, () => r())
    for (let d = LOGO_DEPTH; d >= 1; d--) for (let y = 0; y < LOGO_FACE; y++) for (let x = 0; x < 30; x++) if (face(x, y)) {
      const t = Math.min(3, Math.floor((d - 1) / 3) + (groove[x] < 0.3 ? 1 : 0))
      c.px(at(x, d), LOGO_TOP + y + d, bark[t])
    }
    // dutina v D a U: tma, aby v ní byl vidět žalud a sova
    if (i === 5 || i === 6) for (let y = 0; y < LOGO_FACE; y++) for (let x = 9; x < 19; x++) if (!face(x, y) && (i === 5 ? y > 7 && y < 25 : y > 10)) c.px(g.x + x, LOGO_TOP + y, y < 11 || x < 11 ? "#3a2430" : "#2a1a2a")
    // líc: dřevo od světlého vršku po medový spodek, zkosená hrana podle světla zleva shora
    const wood = ["#fff6d2", "#ffecb0", "#fbdc8c", "#f2c668", "#e4ac4e"]
    for (let y = 0; y < LOGO_FACE; y++) for (let x = 0; x < 30; x++) if (face(x, y)) {
      const wave = Math.round(Math.sin((x + i * 5) / 5) * 1.2)
      let col = wood[Math.max(0, Math.min(4, Math.floor((y + wave) / LOGO_FACE * 5)))]
      if (!face(x, y + 1) || !face(x + 1, y)) col = y > 20 ? "#a8682c" : "#c88a40"
      else if (!face(x, y + 2) || !face(x + 2, y)) col = y > 20 ? "#c88a3c" : "#e4b05c"
      if ((!face(x, y - 1) && face(x + 1, y)) || (!face(x - 1, y) && face(x, y + 1))) col = "#fffdf0"
      c.px(g.x + x, LOGO_TOP + y, col)
    }
    for (const pts of LOGO_CRACKS[i]) for (let k = 0; k + 3 < pts.length; k += 2) {
      const n = Math.max(Math.abs(pts[k + 2] - pts[k]), Math.abs(pts[k + 3] - pts[k + 1]))
      for (let s = 0; s <= n; s++) {
        const x = Math.round(pts[k] + (pts[k + 2] - pts[k]) * s / n), y = Math.round(pts[k + 1] + (pts[k + 3] - pts[k + 1]) * s / n)
        if (face(x, y)) c.px(g.x + x, LOGO_TOP + y, "#9a5e30")
        if (face(x + 1, y + 1) && face(x + 2, y + 2)) c.px(g.x + x + 1, LOGO_TOP + y + 1, "#fff6d2")
      }
    }
  },
  ...(i === 0 ? [logoLeaf(8, 20, -165, 11, LOGO_DARKLEAF), logoLeaf(9, 19, -50, 16), logoLeaf(8, 19, -112, 15, LOGO_DARKLEAF), logoLeaf(8, 21, 120, 10)] : []),
  ...(i === 3 ? [logoLeaf(113, 51, 30, 9, LOGO_DARKLEAF), logoLeaf(113, 51, 110, 12, LOGO_GOLDLEAF)] : []),
  ...(i === 4 ? [logoLeaf(126, 14, -38, 19)] : []),
  ...(i === 5 ? [stamp("_logoacorn", 166, 27)] : []),
  ...(i === 6 ? [stamp("_logoowl", 196, 30)] : []),
  ...(i === 7 ? [logoLeaf(237, 20, -20, 11, LOGO_DARKLEAF), logoLeaf(236, 19, -135, 16), logoLeaf(237, 19, -75, 15, LOGO_GOLDLEAF), logoLeaf(238, 21, 60, 10)] : []))
})
