// ---------------------------------------------------------------- Projekt Starý dub: strom ve čtyřech stupních, žaludový prak, houští, obří žalud
// Koruna listnáče z překrývajících se chomáčů: tmavý spodek, světlo zleva shora.
const oakCrown = (c, blobs) => {
  for (const [x, y, r] of blobs) c.circ(x, y, r, "J")
  for (const [x, y, r] of blobs) c.circ(x, y - 1, r - 1, "H")
  for (const [x, y, r] of blobs) if (r >= 3) c.circ(x - 1, y - 2, r - 2, "G")
  for (const [x, y, r] of blobs) if (r >= 4) c.circ(x - 2, y - 3, r - 3, "n")
  for (const [x, y, r] of blobs) if (r >= 5) { c.circ(x - 3, y - 4, r - 5, "g"); c.px(x - 3, y - r + 1, "m") }
}
// Obří žalud: čepička z hnědých šupin a zlatý plod. (x, y) = levý horní roh, w lichá.
const bigAcorn = (c, x, y, w = 7) => {
  const h = w + 2, m = w >> 1
  c.ellipse(x + m, y + m + 2, m, m + 1, "y"); c.ellipse(x + m - 1, y + m + 1, Math.max(1, m - 1), m, "x")
  c.px(x + m, y + h - 1, "Y"); c.vline(x + w - 1, y + m, m + 1, "Y")
  c.rect(x, y + 1, w, m, "b"); c.hline(x + 1, y, w - 2, "b"); c.hline(x, y + 1, w, "l")
  for (let i = 0; i < w; i += 2) c.px(x + i, y + 2, "B")
  c.hline(x, y + m, w, "B"); c.px(x + m, y - 1, "B")
  c.px(x + 1, y + m + 2, "w")
}

// Sazenice: okopaný záhon, kůl s úvazkem a pár lístků za plůtkem.
tall("f_oak_0", [shadowBlob(16, 41, 9, 2)], (c) => {
  c.ellipse(15, 38, 8, 3, "b"); c.ellipse(15, 37, 7, 2, "l"); c.hline(11, 37, 6, "L")
  c.vline(17, 27, 11, "L"); c.px(17, 27, "w"); c.vline(18, 28, 10, "b")
  c.vline(14, 30, 8, "B"); c.px(15, 32, "w"); c.px(16, 32, "w")
  c.px(13, 30, "g"); c.px(12, 29, "m"); c.px(15, 29, "g"); c.px(14, 28, "h"); c.px(13, 31, "G"); c.px(15, 31, "G"); c.px(14, 29, "n")
  for (const x of [6, 9, 21, 24]) { c.vline(x, 36, 4, "L"); c.px(x, 36, "w") }
  c.hline(6, 38, 4, "l"); c.hline(21, 38, 4, "l")
})
// Doubek: štíhlý kmen s první korunou, pořád za plůtkem.
tall("f_oak_1", [shadowBlob(16, 41, 10, 2)], (c) => {
  c.ellipse(15, 39, 7, 2, "l")
  c.vline(14, 27, 12, "B"); c.vline(15, 27, 12, "b"); c.px(13, 38, "B"); c.px(16, 38, "b")
  c.line(15, 30, 19, 26, "B"); c.line(14, 31, 10, 27, "B")
  oakCrown(c, [[10, 24, 4], [19, 23, 4], [14, 19, 6], [16, 25, 4]])
  for (const x of [5, 24]) { c.vline(x, 36, 4, "L"); c.px(x, 36, "w") }
})
// Dub: rozložitý strom přes celé pole.
tall("f_oak_2", [shadowBlob(16, 42, 13, 3)], (c) => {
  c.rect(13, 28, 4, 13, "b"); c.vline(13, 28, 13, "l"); c.vline(16, 28, 13, "B"); c.px(12, 40, "b"); c.px(17, 40, "B"); c.px(11, 41, "B"); c.px(18, 41, "B")
  c.line(15, 30, 22, 24, "B", 2); c.line(14, 31, 7, 25, "b", 2)
  oakCrown(c, [[7, 22, 6], [22, 21, 6], [14, 14, 8], [10, 15, 6], [20, 14, 6], [15, 24, 6]])
  c.px(21, 26, "Y"); c.px(21, 27, "y"); c.px(8, 27, "Y"); c.px(8, 28, "y")
})
// Starý dub: obr přesahující pole, s dutinou v kmeni a obřím žaludem na spodní větvi. Kreslí se z vlastního plátna 46×62.
sprite("_o_f_oak_3", { w: 46, h: 62, outline: "k" }, (c) => {
  // kořeny a kmen
  c.poly([17, 60, 19, 40, 27, 40, 30, 60], "b"); c.poly([17, 60, 19, 40, 21, 40, 20, 60], "l"); c.poly([26, 40, 27, 40, 30, 60, 27, 60], "B")
  c.line(17, 59, 11, 61, "b", 2); c.line(30, 59, 36, 61, "B", 2); c.px(22, 61, "B"); c.px(25, 61, "b")
  c.ellipse(23, 50, 2, 3, "E"); c.px(22, 48, "B")
  c.vline(22, 42, 5, "B"); c.vline(24, 54, 5, "B"); c.px(21, 55, "L"); c.px(20, 46, "L")
  // hlavní větve
  c.line(21, 42, 8, 30, "b", 3); c.line(26, 42, 39, 29, "B", 3); c.line(23, 41, 23, 26, "b", 3)
  c.line(34, 34, 40, 38, "B", 2)
  // koruna
  oakCrown(c, [[8, 28, 8], [38, 27, 8], [23, 12, 11], [12, 16, 9], [34, 15, 9], [23, 26, 9], [15, 32, 6], [31, 31, 6], [5, 21, 5], [41, 20, 5]])
  // žaludy v koruně
  for (const [x, y] of [[9, 35], [16, 37], [30, 36], [4, 27]]) { c.px(x, y, "b"); c.px(x, y + 1, "y") }
  // obří žalud
  c.vline(40, 38, 2, "B")
  bigAcorn(c, 36, 41, 9)
})
sprite("f_oak_3", { w: 48, h: 64 }, ellipse(24, 60, 19, 3, SHADOW), ellipse(24, 61, 12, 2, SHADOW), stamp("_o_f_oak_3", 0, 0))

// Velký žaludový prak: kozy z klád, dlouhé rameno, koš s kamením jako protiváha a kožená kapsa. `loaded` = v kapse leží obří žalud.
const slingArt = (loaded) => (c) => {
  // lyžiny
  c.rect(3, 40, 24, 2, "b"); c.hline(3, 40, 24, "l"); c.rect(3, 42, 3, 1, "B"); c.rect(24, 42, 3, 1, "B")
  // kozy
  c.line(7, 40, 14, 23, "l", 2); c.line(22, 40, 15, 23, "b", 2); c.hline(10, 34, 10, "B"); c.hline(10, 33, 10, "l")
  c.rect(13, 21, 4, 3, "u"); c.hline(13, 21, 4, "W"); c.px(16, 23, "t")
  if (loaded) {
    // rameno stažené dolů: kapsa se žaludem u země vlevo, protiváha nahoře vpravo
    c.line(4, 36, 25, 12, "L", 2); c.line(5, 37, 26, 13, "b")
    c.rect(22, 8, 7, 7, "t"); c.hline(22, 8, 7, "W"); c.vline(28, 9, 6, "T"); c.px(24, 10, "u"); c.px(26, 12, "u"); c.px(23, 13, "T")
    c.line(4, 36, 2, 30, "B"); c.line(4, 36, 8, 31, "B")
    bigAcorn(c, 1, 22, 7)
    c.hline(1, 31, 8, "B"); c.px(0, 30, "B"); c.px(8, 30, "B")
  } else {
    // po výstřelu: rameno vzhůru, prázdná kapsa vlaje, protiváha dole
    c.line(24, 34, 7, 8, "L", 2); c.line(25, 35, 8, 9, "b")
    c.rect(21, 33, 7, 7, "t"); c.hline(21, 33, 7, "W"); c.vline(27, 34, 6, "T"); c.px(23, 35, "u"); c.px(25, 37, "u")
    c.line(7, 8, 3, 13, "B"); c.line(7, 8, 9, 14, "B"); c.hline(3, 14, 7, "B")
  }
  // rumpál a lano
  c.rect(15, 37, 4, 3, "b"); c.px(15, 37, "L"); c.px(18, 39, "B")
}
tall("f_sling", [shadowBlob(16, 43, 13, 3)], slingArt(true))
tall("f_sling_0", [shadowBlob(16, 43, 13, 3)], slingArt(false))

// Zdivočelý hvozd po dopadu žaludu: trnité šlahouny, mladé výhony a tmavé listí přes celé pole. Dvě podoby.
const thicket = (name, seed) => tall(name, [shadowBlob(16, 41, 14, 4)], (c) => {
  let r = seed
  const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff }
  const R = (v) => Math.round(v)
  // keře: tmavé kopce se světlem zleva shora
  const mounds = [[7, 35, 6, 5], [22, 34, 7, 6], [14, 30, 8, 7], [10, 39, 8, 3], [21, 40, 7, 3]]
  for (const [x, y, rx, ry] of mounds) c.ellipse(x, y, rx, ry, "J")
  for (const [x, y, rx, ry] of mounds) c.ellipse(x, y - 1, rx - 1, ry - 1, "H")
  for (const [x, y, rx, ry] of mounds) if (ry > 3) c.ellipse(x - 1, y - 2, rx - 3, ry - 3, "G")
  // trnité šlahouny: oblouky od země k zemi přes keře, s trny po hřbetě
  for (let k = 0; k < 6; k++) {
    const x0 = 2 + rnd() * 12, x1 = x0 + 10 + rnd() * 8, base = 36 + rnd() * 5, top = 8 + rnd() * 8
    let px = x0, py = base
    for (let t = 1; t <= 12; t++) {
      const u = t / 12, x = x0 + (x1 - x0) * u, y = base - Math.sin(u * Math.PI) * top
      c.line(R(px), R(py), R(x), R(y), k % 2 ? "B" : "b")
      if (t % 2 === 0 && t < 12) c.px(R(x), R(y) - 1, "L")
      px = x; py = y
    }
  }
  // listy po dvojicích a mladé výhony
  for (let k = 0; k < 18; k++) { const x = R(3 + rnd() * 24), y = R(26 + rnd() * 14); c.px(x, y, "n"); c.px(x + 1, y, "G"); if (rnd() < 0.4) c.px(x, y - 1, "g") }
  for (let k = 0; k < 3; k++) { const x = R(6 + rnd() * 18), y = R(24 + rnd() * 6); c.vline(x, y, 5, "G"); c.px(x - 1, y + 1, "n"); c.px(x + 1, y, "g"); c.px(x, y - 1, "m") }
  // ostružiny
  for (let k = 0; k < 6; k++) { const x = R(4 + rnd() * 22), y = R(29 + rnd() * 10); c.px(x, y, "X"); c.px(x, y - 1, "V") }
})
thicket("f_wild_1", 7)
thicket("f_wild_2", 23)

// Letící obří žalud a ikony staveb.
sprite("fx_bigacorn", { w: 9, h: 11, outline: "k" }, (c) => bigAcorn(c, 0, 1, 9))
bicon("b_oak", (c) => {
  c.rect(7, 11, 4, 7, "b"); c.vline(7, 11, 7, "l"); c.vline(10, 11, 7, "B"); c.px(6, 17, "b"); c.px(11, 17, "B")
  oakCrown(c, [[4, 8, 4], [13, 8, 4], [9, 5, 6], [9, 10, 4]])
  bigAcorn(c, 11, 10, 5)
})
bicon("b_sling", (c) => {
  c.rect(1, 15, 16, 2, "b"); c.hline(1, 15, 16, "l")
  c.line(4, 15, 9, 7, "l", 2); c.line(14, 15, 10, 7, "b", 2)
  c.line(2, 13, 15, 3, "L", 2)
  c.rect(13, 0, 5, 5, "t"); c.hline(13, 0, 5, "W"); c.vline(17, 1, 4, "T")
  bigAcorn(c, 0, 5, 5)
})

// Kryt pod kořeny: vchod do nory pod kořeny stromu, zavřený kulatým poklopem.
bicon("b_shelter", (c) => {
  c.rect(6, 0, 6, 6, "b"); c.vline(6, 0, 6, "l"); c.vline(11, 0, 6, "B")
  c.line(6, 5, 1, 12, "b", 2); c.line(11, 5, 16, 12, "B", 2); c.line(8, 6, 5, 9, "l"); c.line(10, 6, 13, 9, "b")
  c.ellipse(9, 13, 8, 4, "J"); c.ellipse(9, 12, 7, 3, "H")
  c.ellipse(9, 12, 4, 4, "k"); c.ellipse(9, 12, 3, 3, "b"); c.ellipse(8, 11, 2, 2, "l")
  c.hline(6, 12, 7, "B"); c.px(9, 12, "W")
})
