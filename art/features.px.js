// ---------------------------------------------------------------- features & improvements (tall 32x48)
// Object art is drawn on a 30x46 canvas (outline adds 1px). Footprint there: y 15..46, centre (15, 31).
// Strom a jeho podoba ve větru ("_w"): koruna o pixel vpravo, kmen a spodek koruny stojí.
const tree = (name, art) => {
  const rows = art.trim().split("\n").map((r) => r.trim())
  sprite(name, rows.map((r) => r + ".").join("\n"))
  sprite(name + "_w", rows.map((r, i) => (i < rows.length - 4 ? "." + r : r + ".")).join("\n"))
}
// Les a jeho snímek ve větru.
const forest = (name, shadow, trees) => {
  tall(name, shadow, ...trees.map(([t, x, y]) => stamp(t, x, y)))
  tall(name + "_w", shadow, ...trees.map(([t, x, y]) => stamp(t + "_w", x, y)))
}
tree("_tree_r", `
  ...hgg...
  ..hgGGG..
  .hgGGGGH.
  .gGGGGGH.
  hgGGGGHHJ
  gGGGGGHHJ
  .GGGHHHJ.
  ..HHHJJ..
  ....B....
  ....b....`)
tree("_tree_r2", `
  ..hmg..
  .hmgGG.
  hmgGGGH
  mgGGGHH
  gGGGHHJ
  .GHHHJ.
  ...B...
  ...b...`)
tree("_tree_p", `
  ...h...
  ..hGH..
  ..gGH..
  .hgGHJ.
  .gGGHJ.
  ..gGH..
  .hgGHJ.
  hgGGHHJ
  gGGGHHJ
  .GGHHJ.
  ...B...
  ...b...`)
tree("_tree_p2", `
  ..h..
  .hGH.
  .gGH.
  hgGHJ
  .gGH.
  hgGHJ
  gGGHJ
  ..B..
  ..b..`)
// Zimní listnáče: holé větve se sněhem. Bez obrysu – tenké větve by se v něm slily.
tree("_tree_rb", `
  .w..w..w.
  .B..E..B.
  w.B.E.B.w
  B.wBEBw.B
  .B..E..B.
  ..B.E.B..
  ...BEB...
  ....E....
  ....B....
  ....b....`)
tree("_tree_r2b", `
  w..w..w
  B..E..B
  .B.E.B.
  w.BEB.w
  .B.E.B.
  ..BEB..
  ...B...
  ...b...`)
for (const [name, w, hgt] of [["rb", 9, 10], ["r2b", 7, 8]]) for (const wind of ["", "_w"])
  sprite(`tr_${name}${wind}`, { w: w + 5, h: hgt + 3 }, ellipse((w + 5) >> 1, hgt + 1, (w >> 1) + 1, 1, SHADOW), stamp(`_tree_${name}${wind}`, 2, 1))

const shadowBlob = (x, y, rx, ry = 2) => ellipse(x, y, rx, ry, SHADOW)

// Samostatné stromy: les se ve hře skládá strom po stromu (každé pole jinak), ne z hotového obrázku pole.
for (const [name, w, hgt] of [["r", 9, 10], ["r2", 7, 8], ["p", 7, 12], ["p2", 5, 9]]) for (const wind of ["", "_w"]) {
  sprite(`_o_tr_${name}${wind}`, { w: w + 1, h: hgt, outline: "k" }, stamp(`_tree_${name}${wind}`, 0, 0))
  sprite(`tr_${name}${wind}`, { w: w + 5, h: hgt + 3 }, ellipse((w + 5) >> 1, hgt + 1, (w >> 1) + 1, 1, SHADOW), stamp(`_o_tr_${name}${wind}`, 1, 0))
}

forest("f_forest_1", [shadowBlob(17, 41, 12, 3), shadowBlob(10, 34, 7, 2)],
  [["_tree_p", 3, 13], ["_tree_r", 11, 12], ["_tree_p2", 22, 18], ["_tree_r2", 1, 24], ["_tree_r", 9, 26], ["_tree_p", 20, 25]])
forest("f_forest_2", [shadowBlob(16, 41, 12, 3), shadowBlob(20, 33, 7, 2)],
  [["_tree_p", 11, 9], ["_tree_r2", 2, 17], ["_tree_p", 20, 14], ["_tree_p2", 6, 27], ["_tree_p", 13, 26], ["_tree_r2", 21, 28]])

// column: lit left, fluted, optional capital; yb = base row
const column = (c, x, yb, h, cap) => {
  c.rect(x, yb - h, 4, h, "W"); c.vline(x, yb - h, h, "w"); c.vline(x + 3, yb - h, h, "u"); c.vline(x + 2, yb - h, h, "u")
  c.rect(x - 1, yb, 6, 1, "u"); c.px(x - 1, yb, "W")
  if (cap) { c.rect(x - 1, yb - h - 1, 6, 1, "w"); c.px(x + 4, yb - h - 1, "u") }
  else { c.px(x, yb - h, "."); c.px(x + 3, yb - h - 1, "u"); c.px(x + 2, yb - h - 1, "W") }
}
tall("f_ruins", [shadowBlob(16, 42, 13, 3)], (c) => {
  // cracked floor slab
  c.poly([3, 37, 27, 37, 29, 41, 1, 41], "u"); c.hline(3, 37, 24, "W"); c.hline(1, 40, 28, "t")
  c.line(8, 38, 11, 40, "T"); c.line(19, 37, 17, 39, "T")
  // back lintel across two columns
  column(c, 4, 36, 17, true); column(c, 12, 36, 17, true)
  c.rect(3, 15, 15, 3, "W"); c.hline(3, 15, 15, "w"); c.hline(3, 17, 15, "u"); c.rect(16, 16, 2, 2, "u")
  c.px(17, 15, "_"); c.px(17, 16, "_"); c.px(16, 15, "_")
  // broken columns
  column(c, 21, 36, 9, false)
  // fallen drum + rubble in front
  c.rect(17, 39, 7, 3, "W"); c.hline(17, 39, 7, "w"); c.hline(17, 41, 7, "u"); c.vline(19, 39, 3, "u"); c.vline(22, 39, 3, "u")
  c.rect(5, 40, 3, 2, "u"); c.px(5, 40, "W"); c.px(10, 41, "t"); c.px(26, 39, "u")
  // ivy
  c.px(5, 22, "G"); c.px(4, 23, "g"); c.px(5, 24, "G"); c.px(4, 26, "G"); c.px(13, 30, "g"); c.px(14, 31, "G"); c.px(22, 33, "g"); c.px(21, 34, "G")
})

// Kupa se světlem zleva shora: `lite` na temeni vlevo, `dark` vpravo a u paty. Staví se z ní hromady, drny i klobouky hub.
const zDome = (c, cx, yb, rx, ry, lite, mid, dark) => {
  for (let y = Math.floor(yb - ry); y <= yb; y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - yb) / ry
    if (nx * nx + ny * ny > 1) continue
    const b = -nx * 0.62 - ny * 0.7
    c.px(x, y, b > 0.72 ? lite : nx > 0.5 || b < 0.18 ? dark : mid)
  }
}
// Sněhová čepice na kupě z `zDome`: temeno bílé, pravý bok a zubatý spodní okraj v modrém stínu.
const zSnowCap = (c, cx, yb, rx, ry, lim0 = -0.4) => {
  for (let y = Math.floor(yb - ry); y <= yb; y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - yb) / ry, lim = lim0 + Math.sin(x * 1.3) * 0.09
    if (nx * nx + ny * ny <= 1 && ny < lim) c.px(x, y, nx > 0.4 || ny > lim - 0.12 ? "W" : "w")
  }
}
// Krysí brloh: smetiště ve stylu krysího sídla (kin.px.js, `barb`) – hromady hlíny a haraburdí s trčícími prkny,
// zahrabané kolo, nora, ze které svítí rudé oči, kost, hadrový prapor s lebkou na křivé tyči a ohníček v plecháči.
// Dva snímky: oheň plápolá.
const camp = (name, flick) => tall(name, [shadowBlob(15, 43, 13, 3)], (c) => {
  const plank = (x0, y0, x1, y1) => { c.line(x0, y0, x1, y1, "l"); c.line(x0 + 1, y0, x1 + 1, y1, "b"); c.px(x1, y1, "L") }
  plank(21, 31, 25, 21); plank(14, 31, 12, 23); plank(24, 34, 28, 28)
  zDome(c, 17, 42, 11, 12, "l", "b", "B"); c.hline(7, 42, 21, "E")
  // zubatý vršek: hroudy a odpadky přes obrys
  for (const [x, y] of [[11, 32], [16, 29], [21, 31]]) { c.rect(x, y, 2, 2, "l"); c.px(x + 1, y, "L") }
  // zahrabané kolo od vozu
  c.ring(24, 37, 3, "B"); c.hline(22, 37, 5, "b"); c.vline(24, 35, 5, "b"); c.px(24, 37, "t"); c.px(22, 35, "l")
  // menší hromada vpředu vlevo
  zDome(c, 6, 43, 6, 6, "l", "b", "B"); c.hline(1, 43, 11, "E")
  // haraburdí: střepy, plech, hadr, kost
  for (const [x, y, k] of [[12, 36, "t"], [14, 34, "W"], [19, 33, "u"], [21, 35, "r"], [10, 39, "L"], [17, 31, "T"], [20, 37, "W"], [4, 40, "t"], [7, 39, "W"], [26, 40, "u"], [9, 41, "E"], [3, 42, "L"]]) c.px(x, y, k)
  c.hline(5, 41, 3, "w"); c.px(4, 40, "w"); c.px(8, 40, "w")
  // nora s očima
  c.rect(13, 37, 7, 6, "E"); c.px(13, 37, "b"); c.px(19, 37, "b"); c.px(14, 37, "B"); c.px(18, 37, "B"); c.hline(14, 36, 5, "l"); c.px(12, 42, "l"); c.px(20, 42, "B")
  c.px(15, 39, "r"); c.px(17, 39, "r"); c.px(15, 38, "x")
  // hadrový prapor s lebkou na křivé tyči
  c.line(8, 37, 9, 27, "B"); c.line(9, 27, 8, 16, "B"); c.px(8, 15, "b")
  c.rect(9, 17, 6, 5, "r"); c.hline(9, 21, 6, "R"); c.px(10, 21, "_"); c.px(13, 21, "_"); c.px(14, 17, "_")
  c.rect(11, 18, 2, 2, "w"); c.px(11, 20, "w"); c.px(12, 20, "R")
  // ohníček v otlučeném plecháči
  c.rect(22, 41, 5, 3, "T"); c.hline(21, 41, 7, "t"); c.px(22, 42, "u"); c.px(26, 43, "U")
  if (!flick) { c.rect(23, 38, 3, 3, "a"); c.px(24, 37, "a"); c.px(24, 36, "y"); c.rect(24, 39, 1, 2, "y"); c.px(24, 39, "x"); c.px(23, 38, "r") }
  else { c.rect(23, 38, 3, 3, "a"); c.px(23, 37, "a"); c.px(23, 36, "a"); c.px(23, 35, "y"); c.rect(24, 39, 1, 2, "y"); c.px(23, 39, "x"); c.px(25, 38, "r"); c.px(26, 36, "y") }
})
camp("f_camp", false)
camp("f_camp_w", true)

// Poustevna: jediný dutý pařez poustevníka – kulatá dvířka, okénko, ze kterého svítí, hubová stříška nad vchodem,
// roura komínku, lucerna na holi a pár hub u kořenů. Přátelské místo, žádná palisáda.
tall("f_hut", [shadowBlob(15, 43, 12, 3)], (c) => {
  // kmen: dole se rozšiřuje do kořenů
  for (let y = 22; y <= 43; y++) {
    const fl = y > 37 ? y - 37 : 0, x0 = 8 - Math.round(fl * 0.7), x1 = 21 + Math.round(fl * 0.55)
    for (let x = x0; x <= x1; x++) c.px(x, y, x < x0 + 3 ? "l" : x > x1 - 3 ? "B" : "b")
  }
  c.px(3, 43, "_"); c.px(4, 42, "_"); c.px(25, 43, "_")
  for (const [x, y0, n] of [[12, 26, 5], [18, 28, 6], [10, 34, 4], [19, 37, 5], [15, 24, 3]]) c.vline(x, y0, n, "B")
  c.vline(9, 25, 9, "L")
  // ulomený vršek: štěpiny a řez s letokruhy
  c.rect(8, 19, 2, 3, "l"); c.px(8, 18, "L"); c.rect(11, 20, 2, 2, "l"); c.rect(19, 18, 3, 4, "b"); c.px(21, 17, "b"); c.vline(21, 18, 4, "B")
  c.ellipse(14, 22, 6, 1, "L"); c.hline(11, 22, 7, "l"); c.px(14, 22, "b")
  // mladý výhonek z pařezu
  c.line(20, 17, 23, 12, "b"); c.rect(23, 10, 3, 2, "g"); c.px(23, 10, "h"); c.rect(20, 12, 2, 2, "G"); c.px(25, 12, "G")
  // komínek
  c.rect(11, 15, 2, 5, "t"); c.vline(11, 15, 5, "u"); c.hline(10, 14, 4, "T"); c.px(12, 12, "#cdd6e6b0"); c.px(13, 10, "#cdd6e690")
  // okénko
  c.rect(16, 27, 3, 3, "y"); c.px(16, 27, "x"); c.hline(15, 30, 5, "L"); c.px(17, 28, "B")
  // hubová stříška nad vchodem a dvířka
  c.rect(10, 33, 8, 2, "r"); c.hline(11, 32, 6, "r"); c.px(12, 32, "w"); c.px(15, 33, "w"); c.hline(10, 34, 8, "R")
  c.rect(11, 36, 6, 8, "E"); c.px(11, 36, "b"); c.px(16, 36, "b"); c.vline(10, 37, 7, "L"); c.vline(17, 37, 7, "B")
  c.rect(12, 38, 4, 6, "l"); c.vline(12, 38, 6, "L"); c.px(15, 40, "y"); c.hline(12, 41, 4, "b")
  // lucerna na holi
  c.vline(3, 30, 13, "B"); c.px(4, 29, "B"); c.rect(4, 30, 3, 3, "y"); c.px(5, 31, "x"); c.hline(4, 30, 3, "T"); c.px(5, 33, "T")
  // houby u kořenů
  c.rect(24, 39, 4, 2, "r"); c.px(25, 39, "w"); c.hline(24, 40, 4, "R"); c.rect(25, 41, 2, 2, "z")
  c.rect(27, 42, 2, 1, "a"); c.px(27, 43, "z")
})

// Sun Temple: golden stepped pyramid, stair, shrine and sun disc
tall("f_wonder", [shadowBlob(16, 43, 14, 3)], (c) => {
  const tiers = [[1, 36, 28, 6], [4, 30, 22, 6], [7, 24, 16, 6], [10, 19, 10, 5]]
  for (const [x, y, w, h] of tiers) {
    c.rect(x, y, w, h, "y"); c.hline(x, y, w, "x"); c.rect(x + w - 3, y + 1, 3, h - 1, "Y"); c.hline(x, y + h - 1, w, "Y")
    c.vline(x, y, h, "x")
    for (let k = x + 3; k < x + w - 4; k += 4) c.vline(k, y + 2, h - 3, "Y")     // pilasters
  }
  // central stair
  c.rect(12, 24, 6, 18, "z"); for (let y = 25; y < 42; y += 2) c.hline(12, y, 6, "S")
  c.vline(11, 24, 18, "Y"); c.vline(18, 24, 18, "Y")
  // shrine
  c.rect(11, 13, 8, 6, "w"); c.vline(11, 13, 6, "W"); c.vline(18, 13, 6, "u"); c.rect(14, 15, 2, 4, "E")
  c.rect(10, 12, 10, 1, "r"); c.hline(10, 12, 10, "r"); c.px(19, 12, "R")
  // sun disc with rays
  c.circ(15, 6, 3, "y"); c.circ(15, 6, 2, "x"); c.px(14, 5, "w")
  c.px(15, 1, "y"); c.px(15, 11, "y"); c.px(10, 6, "y"); c.px(20, 6, "y"); c.px(11, 2, "y"); c.px(19, 2, "y"); c.px(11, 10, "a"); c.px(19, 10, "a")
  // braziers
  c.px(2, 34, "a"); c.px(2, 35, "B"); c.px(27, 34, "a"); c.px(27, 35, "B"); c.px(2, 33, "y"); c.px(27, 33, "y")
})

// ---- improvements
// flat field patch (no outline): parallelogram with crop rows
const field = (x, y, w, h, a, b, vert) => (c) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.px(x + i, y + j, (vert ? i : j) % 2 ? b : a)
}
const hut = (c, x, y, roof = "l", roofD = "b") => {       // 9x8 hut, (x, y) = top-left
  c.rect(x + 1, y + 4, 7, 4, "L"); c.rect(x + 6, y + 4, 2, 4, "l"); c.rect(x + 3, y + 5, 2, 3, "E")
  c.poly([x + 4, y, x + 5, y, x + 9, y + 4, x, y + 4], roof); c.poly([x + 5, y, x + 9, y + 4, x + 6, y + 4], roofD)
  c.hline(x, y + 4, 9, roofD)
}
// Políčko farmy: ostře ohraničený záhon zkypřené hlíny přes většinu pole (stejná řeč jako slunečnicové pole) – tmavý
// okraj, vodorovné tmavé brázdy, vlevo řádky zlatého obilí, vpravo trsy zelené natě, mezi nimi vyšlapaná pěšina.
// Hnědá půda pod plodinami drží kontrast i na žluté rovině a na podzimní zemi. `S` = měřítko (2 = jemná grafika),
// `v` = podoba. `winter`: holé tmavé brázdy se sněhem v řádcích (pole musí být na bílé zemi vidět), pěšina do šeda.
const farmField = (S, v, winter = false) => (c) => {
  for (let Y = 25 * S; Y < 47 * S; Y++) for (let X = S; X < 31 * S; X++) {
    const x = (X + 0.5) / S, y = (Y + 0.5) / S
    const d = ((x - 16) / 14.2) ** 2 + ((y - 36.2) / 9.8) ** 2
    if (d > 1) continue
    if (d > 0.87) { c.px(X, Y, y > 36.2 ? "E" : "B"); continue }      // pevný okraj záhonu
    const side = (x - 15.5) + (y - 36) * (v === 2 ? -0.5 : 0.55)
    const Xf = Math.floor(X * 2 / S), Yf = Math.floor(Y * 2 / S), r = Yf % 4
    if (Math.abs(side) < 0.85) { c.px(X, Y, winter ? (hash2(X, Y, 8) < 0.3 ? "t" : "u") : hash2(X, Y, 8) < 0.25 ? "L" : "l"); continue }
    if (winter) {
      // sníh leží v brázdách, hřebeny hlíny z něj trčí; lán má vodorovné řádky, záhon šikmé jako v létě
      const col = (((Xf + (v === 2 ? -Yf : Yf) * 0.5) % 6) + 6) % 6 | 0
      c.px(X, Y, side < 0 ? (S === 1 ? (Y % 2 ? "B" : "W") : r === 0 ? "w" : r === 1 ? "b" : r === 2 ? "B" : "E") : col === 1 ? "w" : col === 2 ? "W" : col === 4 ? "E" : "B")
      continue
    }
    // brázda je jen o tón tmavší hlína (tmavá linka dělala z lánu cihlovou zeď)
    const furrow = S === 1 ? Y % 2 === 1 : r === 3, tuft = (Xf + (Yf >> 2) * 2) % 4
    if (furrow) c.px(X, Y, "B")
    else if (side < 0) c.px(X, Y, S === 1 ? (hash2(X, Y, 3) < 0.3 ? "q" : "y") : r === 0 ? (hash2(X >> 1, Yf, 3) < 0.35 ? "x" : "y") : r === 1 ? "y" : "Y")     // obilí: souvislé zlaté řádky
    else c.px(X, Y, S === 1 ? (X % 2 ? "g" : "b") : tuft < 2 && r < 2 ? (r === 0 ? "h" : "G") : "b")                              // nať: kulaté trsy v hlíně
  }
}
// Farma: drnová nora hospodáře na kraji pole a kupka sena. Jemná podoba (dvě varianty) je v hd.px.js.
sprite("_o_i_farm", { w: 30, h: 46, outline: "k" }, (c) => {
  zDome(c, 19, 31, 8, 7, "m", "g", "G"); c.rect(18, 27, 3, 5, "E"); c.hline(18, 26, 3, "l"); c.px(17, 27, "l"); c.px(21, 27, "l"); c.rect(13, 28, 2, 2, "y"); c.rect(23, 23, 2, 2, "t")
  c.rect(8, 28, 3, 3, "p"); c.rect(8, 28, 3, 1, "q"); c.px(10, 30, "P")      // kupka sena
})
sprite("i_farm", { w: 32, h: 48 }, clip((x, y) => inHexT(x, y), farmField(1, 1)), stamp("_o_i_farm", 0, 0))
// Zimní farma: nora pod sněhovou čepicí s tmavými dvířky a svítícím okénkem, kupka sena pod sněhem.
sprite("_o_i_farm_winter", { w: 30, h: 46, outline: "k" }, (c) => {
  zDome(c, 19, 31, 8, 7, "B", "B", "E"); zSnowCap(c, 19, 31, 8, 7)
  c.rect(18, 27, 3, 5, "E"); c.hline(18, 26, 3, "l"); c.px(17, 27, "l"); c.px(21, 27, "l"); c.rect(13, 28, 2, 2, "y"); c.rect(23, 23, 2, 2, "t"); c.hline(23, 22, 2, "w")
  c.rect(7, 29, 4, 2, "b"); c.hline(7, 28, 4, "w"); c.px(10, 30, "B")      // hranice dříví pod sněhem
})
sprite("i_farm_winter", { w: 32, h: 48 }, clip((x, y) => inHexT(x, y), farmField(1, 1, true)), stamp("_o_i_farm_winter", 0, 0))

// Vylepšení jsou schválně drobná (zhruba polovina pole kolem středu), ať krajina pod nimi zůstane čitelná.
// Důl: skalka se vstupem do štoly a hromádkou rudy.
tall("i_mine", [shadowBlob(16, 39, 8, 2)], (c) => {
  c.poly([8, 37, 10, 30, 14, 26, 18, 27, 21, 31, 22, 37], "t")
  c.poly([10, 30, 14, 26, 15, 29, 11, 33], "u")
  c.poly([18, 27, 21, 31, 22, 37, 19, 37, 19, 31], "T")
  c.px(13, 27, "W")
  c.rect(12, 31, 5, 7, "E")
  c.hline(11, 30, 7, "L"); c.vline(11, 31, 7, "l"); c.vline(17, 31, 7, "b")
  c.rect(20, 37, 3, 1, "T"); c.px(21, 36, "T"); c.px(21, 37, "y"); c.px(20, 36, "y")
})

// Ohrada: malý plot dokola a ovce.
tall("i_pasture", [ellipse(16, 34, 7, 4, "m"), px(13, 33, "h"), px(19, 35, "G")], (c) => {
  const pts = []
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; pts.push([Math.round(15 + Math.cos(a) * 7.5), Math.round(33 + Math.sin(a) * 4.5)]) }
  for (let i = 0; i < 8; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % 8]
    if (i === 1) continue                              // branka vepředu
    c.line(x0, y0 - 1, x1, y1 - 1, "L")
  }
  for (const [x, y] of pts) { c.vline(x, y - 2, 3, "b"); c.px(x, y - 2, "L") }
  c.rect(13, 32, 3, 2, "w"); c.hline(13, 33, 3, "W"); c.px(16, 32, "E"); c.px(13, 34, "E"); c.px(15, 34, "E")
})

// Zimní ohrada: kruh plotu na ušlapaném sněhu (plot bez obrysu, ať je vzdušný) a ovce s tmavým obrysem.
sprite("_o_i_pasture_winter", { w: 30, h: 46, outline: "k" }, (c) => { for (const [x, y] of [[10, 31], [16, 34]]) { c.rect(x, y, 4, 2, "w"); c.hline(x, y + 1, 4, "W"); c.px(x + 4, y, "E"); c.px(x, y + 2, "E"); c.px(x + 3, y + 2, "E") } })
sprite("i_pasture_winter", { w: 32, h: 48 }, clip(inHexT, (c) => {
  c.ellipse(16, 35, 10, 6, "u"); c.ellipse(15, 34, 6, 3, "W"); c.px(12, 37, "b"); c.px(20, 33, "b"); c.px(17, 38, "t")
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2, x = Math.round(16 + Math.cos(a) * 11), y = Math.round(35 + Math.sin(a) * 6.5), a2 = (i + 1.5) / 10 * Math.PI * 2; if (i !== 2) c.line(x, y - 1, Math.round(16 + Math.cos(a2) * 11), Math.round(35 + Math.sin(a2) * 6.5) - 1, "B"); c.vline(x, y - 2, 3, "E") }
}), stamp("_o_i_pasture_winter", 0, 0))
// Zimní loviště: bouda rybářů na ledě a vysekaná díra.
tall("i_fishery_winter", [ellipse(22, 39, 3, 1, "O")], (c) => {
  c.rect(9, 31, 8, 6, "b"); c.rect(15, 31, 2, 6, "B"); c.rect(11, 33, 2, 4, "E"); c.poly([7, 31, 12, 26, 18, 31], "w"); c.poly([12, 26, 18, 31, 13, 31], "W"); c.line(18, 34, 21, 37, "B")
})

// Pila: hranice klád a pařez se sekerou.
tall("i_lumber", [shadowBlob(16, 39, 8, 2)], (c) => {
  const log = (x, y) => { c.rect(x, y, 4, 4, "l"); c.px(x, y, "b"); c.px(x + 3, y, "b"); c.px(x, y + 3, "b"); c.px(x + 3, y + 3, "B"); c.px(x + 1, y + 1, "L"); c.px(x + 2, y + 2, "b") }
  log(8, 34); log(12, 34); log(10, 30)
  c.rect(19, 35, 3, 3, "b"); c.hline(19, 35, 3, "L"); c.vline(21, 36, 2, "B")
  c.line(22, 30, 20, 34, "B"); c.rect(21, 29, 3, 2, "u"); c.px(21, 29, "W")
  c.px(17, 38, "L"); c.px(23, 38, "l")
})

// Trhová ves: dva krámky pod klobouky hub (velký červený a menší hnědý) na ušlapaném plácku, bedna a košík.
tall("i_village", [ellipse(16, 38, 11, 5, "S"), ellipse(15, 37, 7, 3, "s")], (c) => {
  c.rect(8, 31, 5, 7, "z"); c.vline(12, 31, 7, "s"); c.rect(9, 33, 3, 3, "E"); c.px(10, 35, "y")
  zDome(c, 10.5, 31, 6, 5, "a", "r", "R"); c.px(8, 28, "w"); c.px(12, 29, "w"); c.px(10, 27, "w")
  c.rect(19, 33, 4, 5, "z"); c.vline(22, 33, 5, "s"); c.rect(20, 35, 2, 3, "E")
  zDome(c, 21, 33, 4.5, 3.5, "L", "l", "b"); c.px(20, 31, "z")
  c.rect(14, 36, 3, 3, "l"); c.hline(14, 36, 3, "L"); c.px(16, 38, "b"); c.px(25, 38, "a"); c.px(26, 38, "y")
})

// Loviště: malý rybářský člun a dva plováky.
tall("i_fishery", [], (c) => {
  c.poly([10, 34, 20, 34, 18, 37, 12, 37], "b"); c.hline(10, 34, 11, "L"); c.hline(12, 37, 7, "B")
  c.vline(15, 27, 7, "B"); c.poly([16, 28, 20, 33, 16, 33], "w"); c.vline(16, 29, 5, "W")
  c.px(7, 38, "r"); c.px(7, 39, "w"); c.px(23, 39, "r"); c.px(23, 40, "w")
})

// Vymýcení lesa (značka práce): pařez se zaseknutou sekerou.
tall("i_clear", [shadowBlob(16, 42, 10, 3)], (c) => {
  c.rect(10, 32, 9, 8, "b"); c.hline(10, 32, 9, "L"); c.hline(11, 33, 7, "l"); c.vline(18, 33, 7, "B"); c.px(13, 34, "B"); c.px(15, 33, "B")
  c.line(21, 21, 16, 31, "B"); c.line(22, 21, 17, 31, "b"); c.rect(20, 19, 5, 3, "u"); c.hline(20, 19, 5, "W"); c.px(24, 22, "t")
  c.px(6, 40, "L"); c.px(23, 39, "L"); c.px(8, 38, "l"); c.px(21, 41, "l")
})

// Rozdělaná práce hrabáčů: vytyčené kolíky s provázkem, praporek, hromádka hlíny a zapíchnutý rýč.
sprite("i_job", { w: 32, h: 48 }, (c) => {
  const stakes = [[8, 31], [23, 30], [11, 39], [22, 39]]
  for (const [a2, b2] of [[0, 1], [1, 3], [3, 2], [2, 0]]) c.line(stakes[a2][0], stakes[a2][1] - 3, stakes[b2][0], stakes[b2][1] - 3, "w")
  for (const [x, y] of stakes) { c.vline(x, y - 4, 5, "l"); c.px(x, y - 4, "L"); c.px(x + 1, y, "k") }
  c.vline(23, 22, 5, "l"); c.rect(24, 22, 3, 2, "r"); c.px(26, 23, "R")                    // praporek na zadním kolíku
  c.rect(13, 34, 5, 2, "b"); c.rect(14, 33, 3, 1, "l"); c.px(13, 35, "B"); c.px(17, 35, "B")   // hromádka hlíny
  c.line(19, 29, 18, 34, "l"); c.rect(17, 34, 3, 2, "u"); c.px(17, 34, "W")                 // rýč
})
// Vypleněné vylepšení: dým a doutnající trosky přes obrázek vylepšení.
sprite("i_ruin", { w: 32, h: 48 }, (c) => {
  for (const [x, y, r] of [[15, 24, 3], [18, 19, 3], [14, 15, 2], [20, 13, 2]]) c.circ(x, y, r, "#3c4058b0")
  for (const [x, y] of [[16, 21], [19, 16], [13, 25]]) c.px(x, y, "#5c6278c0")
  c.px(14, 34, "a"); c.px(15, 35, "r"); c.px(13, 35, "y"); c.px(17, 34, "a"); c.px(18, 35, "R"); c.px(16, 33, "y")
})

// Slunečnicové pole (jen na poušti): zkypřený záhon v písku a řady slunečnic. Rodí jen v létě a na podzim, a tak má
// čtyři podoby: na jaře klíčky, v létě žlutý lán, na podzim suché stonky se svěšenými hlavami, v zimě holé brázdy.
const sunSpots = [[9, 31], [14, 30], [19, 31], [24, 30], [7, 35], [12, 35], [17, 34], [22, 35], [26, 34], [10, 39], [15, 39], [20, 38], [24, 39]]
const sunSoil = (a, b) => (c) => {
  for (let y = 27; y < 43; y++) for (let x = 3; x < 30; x++) {
    const d = ((x - 16.5) / 13) ** 2 + ((y - 35) / 7.5) ** 2
    if (d > 1 || (d > 0.8 && hash2(x, y, 5) < 0.4) || !inHexT(x, y)) continue
    c.px(x, y, (y - 27) % 4 === 3 ? b : a)
  }
}
const sunField = (name, soil, plant) => sprite(name, { w: 32, h: 48 }, sunSoil(...soil), (c) => { for (const [x, y] of sunSpots) plant(c, x, y) })
sunField("i_sunflower", ["b", "B"], (c, x, y) => {
  c.vline(x, y + 1, 3, "H"); c.px(x + 1, y + 2, "g")
  c.rect(x - 1, y - 2, 3, 3, "y"); c.px(x - 1, y - 2, "x"); c.px(x, y - 2, "x"); c.px(x + 1, y, "Y"); c.px(x, y - 1, "B")
})
sunField("i_sunflower_spring", ["b", "B"], (c, x, y) => { c.px(x, y + 2, "G"); c.px(x, y + 1, "h"); c.px(x + 1, y + 1, "m") })
sunField("i_sunflower_autumn", ["l", "b"], (c, x, y) => {
  c.vline(x, y, 4, "Y"); c.px(x, y + 3, "B")
  c.rect(x + 1, y - 1, 2, 2, "B"); c.px(x + 1, y - 1, "b"); c.px(x + 2, y + 1, "E"); c.px(x - 1, y + 2, "Z")
})
sunField("i_sunflower_winter", ["B", "E"], (c, x, y) => { c.vline(x, y, 3, "b"); c.px(x, y - 1, (x + y) % 2 ? "w" : "l") })
