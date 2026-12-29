// ---------------------------------------------------------------- sídla rodů kreslená rovnou v jemném rozlišení (62 × 94 + obrys)
// Rody v KCITY_HD mají letní `h2_kcity_<rod>_<n>` vlastní kresbu místo zvětšeniny malého obrázku (hd2.px.js je přeskočí).
// Předlohou jsou listy z Gemini (shots/gemini/mesta.png): stejná stavba, ale kreslená po bodech v naší paletě.
// Světlo zleva shora; barvy rodu N/M dosadí hra. Zimní podoba zůstává zatím zvětšenina z kin.px.js.

// chomáč koruny: tmavý spodek, světlo posunuté vlevo nahoru
const hdLump = (c, cx, cy, rx, ry) => {
  c.ellipse(cx, cy + 1, rx, ry, "J"); c.ellipse(cx, cy - 1, rx - 1, ry - 1, "H")
  c.ellipse(cx - 2, cy - 3, rx - 3, ry - 3, "G"); if (rx > 8) c.ellipse(cx - 3, cy - 4, rx - 6, ry - 5, "n")
  c.hline(cx - 5, cy - ry + 2, 3, "g"); c.px(cx - 6, cy - ry + 3, "g")
  // trsy listí: světlé nahoře vlevo, tmavé u spodního okraje, ať chomáč není hladký ovál
  for (const [dx, dy] of [[-0.5, -0.1], [0.1, -0.45], [0.35, -0.05]]) { const x = Math.round(cx + dx * rx), y = Math.round(cy + dy * ry); c.hline(x, y, 2, "n"); c.px(x + 1, y + 1, "H") }
  for (let i = -rx + 3; i < rx - 2; i += 4) c.px(cx + i, cy + Math.round(ry * Math.sqrt(1 - (i / rx) ** 2)) - 2, "H")
}
// stan z kůry s lemem v barvě rodu
const hdTent = (c, x, yb, hw, h) => {
  c.poly([x, yb, x + hw, yb - h, x + hw * 2, yb], "L"); c.poly([x + hw, yb - h, x + hw * 2, yb, x + hw + 1, yb], "l")
  c.line(x + 1, yb - 1, x + hw, yb - h + 1, "z")
  c.hline(x + 2, yb - 2, hw - 2, "N"); c.hline(x + hw, yb - 2, hw - 2, "M"); c.hline(x + 3, yb - 3, hw - 3, "N"); c.hline(x + hw, yb - 3, hw - 3, "M")
  c.poly([x + hw - 2, yb, x + hw, yb - Math.round(h * 0.55), x + hw + 2, yb], "E")
  c.px(x + hw - 1, yb - h - 1, "B"); c.px(x + hw + 1, yb - h - 1, "B")
}
const hdBanner = (c, x, y, h, wave) => {
  c.vline(x, y, h, "B"); c.px(x, y - 1, "L")
  if (!wave) { c.rect(x + 1, y, 6, 5, "N"); c.hline(x + 1, y + 4, 6, "M"); c.vline(x + 6, y + 1, 3, "M"); c.px(x + 6, y + 2, "_") }
  else { c.rect(x + 1, y, 3, 5, "N"); c.hline(x + 1, y + 4, 3, "M"); c.rect(x + 4, y + 1, 3, 5, "N"); c.hline(x + 4, y + 5, 3, "M"); c.px(x + 4, y + 1, "M"); c.px(x + 6, y + 3, "_") }
}

const KCITY_HD = {
  // Lišky – nořiště: starý rozsochatý dub, nora mezi kořeny, stany z kůry; u největšího hláska s žebříkem.
  sylv: (n, wave) => (c) => {
    const tx = 29, d = n === 3 ? 0 : n === 2 ? 5 : 11   // osa kmene a o kolik je strom nižší
    // palouk
    c.ellipse(31, 86, 29, 6, "G"); c.ellipse(30, 85, 26, 4, "n"); c.ellipse(tx + 3, 88, 11, 2, "l"); c.hline(tx - 3, 89, 12, "b")
    for (const [x, y] of [[5, 85], [9, 89], [18, 90], [44, 90], [53, 88], [57, 85]]) { c.px(x, y, "g"); c.px(x + 1, y - 1, "g") }
    if (n === 3) hdTent(c, 11, 80, 5, 9)
    // kořeny
    c.poly([tx - 4, 84, tx - 16, 88, tx - 17, 86, tx - 9, 81, tx - 3, 74], "b"); c.line(tx - 16, 86, tx - 4, 76, "l")
    c.poly([tx + 9, 84, tx + 21, 88, tx + 22, 86, tx + 14, 81, tx + 7, 74], "B"); c.line(tx + 20, 86, tx + 9, 77, "b")
    // kmen: světlo vlevo, stín vpravo, spáry kůry
    c.poly([tx - 6, 86, tx - 4, 72, tx - 3, 58 + d, tx - 5, 48 + d, tx - 9, 41 + d, tx - 3, 40 + d, tx + 1, 46 + d, tx + 4, 40 + d, tx + 11, 38 + d, tx + 8, 47 + d, tx + 7, 58 + d, tx + 9, 72, tx + 12, 86], "b")
    c.poly([tx - 6, 86, tx - 4, 72, tx - 3, 58 + d, tx - 5, 48 + d, tx - 9, 41 + d, tx - 6, 41 + d, tx - 2, 48 + d, tx - 1, 58 + d, tx - 2, 72, tx - 3, 86], "l")
    c.poly([tx + 7, 86, tx + 6, 72, tx + 5, 58 + d, tx + 6, 48 + d, tx + 9, 40 + d, tx + 11, 38 + d, tx + 8, 47 + d, tx + 7, 58 + d, tx + 9, 72, tx + 12, 86], "B")
    c.poly([tx - 4, 40 + d, tx + 1, 47 + d, tx + 5, 40 + d, tx + 4, 34 + d, tx - 3, 34 + d], "B")
    c.line(tx + 1, 52 + d, tx, 66, "B"); c.line(tx + 3, 62 + d, tx + 4, 76, "E"); c.line(tx - 3, 60 + d, tx - 4, 70, "L"); c.px(tx - 4, 78, "L"); c.px(tx - 5, 82, "L")
    // nora mezi kořeny
    c.clip((x, y) => y <= 87, () => { c.ellipse(tx + 3, 86, 5, 7, "E"); c.ellipse(tx + 3, 87, 3, 5, "k") })
    c.line(tx - 3, 86, tx - 1, 79, "l"); c.line(tx + 9, 86, tx + 7, 79, "B")
    // okénko se světlem
    if (n >= 2) { c.rect(tx, 56 + d, 3, 4, "y"); c.px(tx, 56 + d, "x"); c.hline(tx - 1, 55 + d, 5, "E"); c.px(tx + 3, 59 + d, "Y") }
    // koruna: zadní chomáče, pak přední
    const lumps = n === 3 ? [[31, 14, 13, 10], [16, 23, 12, 9], [46, 22, 12, 9], [10, 34, 7, 5], [40, 31, 12, 8], [24, 30, 13, 9], [31, 22, 12, 9]]
      : n === 2 ? [[30, 20, 12, 9], [17, 28, 11, 8], [43, 28, 11, 8], [37, 36, 11, 7], [23, 35, 12, 8], [30, 28, 11, 8]]
      : [[29, 30, 11, 8], [19, 38, 9, 7], [40, 38, 9, 7], [30, 40, 11, 7]]
    for (const [x, y, rx, ry] of lumps) hdLump(c, x, y + (n === 1 ? 6 : 0), rx, ry)
    if (n === 3) {
      // hláska: plošina na větvi, zábradlí, žebřík a prapor
      c.line(tx + 8, 56, tx + 15, 51, "B"); c.hline(tx + 11, 50, 15, "L"); c.hline(tx + 11, 51, 15, "b"); c.px(tx + 25, 51, "B")
      for (const x of [tx + 12, tx + 18, tx + 24]) c.vline(x, 45, 5, "l")
      c.rect(tx + 13, 46, 11, 4, "E"); c.hline(tx + 12, 45, 13, "L")
      c.rect(tx + 15, 52, 3, 31, "E"); c.vline(tx + 14, 52, 31, "l"); c.vline(tx + 18, 52, 32, "b"); for (let y = 54; y < 83; y += 3) c.hline(tx + 15, y, 3, "L")
      hdBanner(c, tx + 25, 35, 15, wave)
    } else hdBanner(c, n === 2 ? 49 : 47, n === 2 ? 68 : 70, 17, wave)
    hdTent(c, 2, 89, 7, n === 1 ? 10 : 13)
    if (n >= 2) hdTent(c, 46, 90, 7, 12)
  },
}
for (const [kin, art] of Object.entries(KCITY_HD)) for (let i = 1; i <= 3; i++) for (const wave of [0, 1]) {
  const name = `h2_kcity_${kin}_${i}${wave ? "_f" : ""}`
  sprite("_o_" + name, { w: 62, h: 94, outline: "k" }, art(i, wave))
  sprite(name, { w: 64, h: 96 }, ellipse(32, 88, 28, 6, SHADOW), stamp("_o_" + name, 0, 0))
}
