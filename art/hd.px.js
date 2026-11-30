// ---------------------------------------------------------------- jemná grafika: kresba ve dvojnásobném rozlišení
// Hra tyhle obrázky zmenšuje na polovinu, takže zabírají stejné místo jako původní, ale mají dvakrát jemnější
// kresbu a poloviční obrys – ladí s krajinou malovanou ve dvojnásobné hustotě (src/view/ground.ts).
// Rozměry: vysoký obrázek pole 64×96 (původně 32×48), kresba na plátně 60×92 s obrysem 1 bod.
// Co leží na zemi (záhony, pěšiny, ohrady), obrys nemá, aby splynulo s krajinou; obrys mají jen stavby a předměty.
const inHexT2 = (x, y) => inHexT(x >> 1, y >> 1)
// vysoký obrázek: `ground` se kreslí bez obrysu a ořízne se na pole, `items` s obrysem navrch
const tallH = (name, ground, ...items) => {
  sprite("_oh_" + name, { w: 60, h: 92, outline: "k" }, ...items)
  sprite(name, { w: 64, h: 96 }, clip(inHexT2, ...(ground.length ? ground : [rect(0, 0, 0, 0, "k")])), stamp("_oh_" + name, 1, 1))
}

// ---- stavební díly (souřadnice na plátně 60×92)
// dům: (x, yb) = levý dolní roh zdi; sedlová střecha v barvě národa nebo v zadané barvě
const hHouse = (c, x, yb, w, wh, rh, roof = "N", roofD = "M") => {
  c.rect(x, yb - wh, w, wh, "z"); c.rect(x + w - 4, yb - wh, 4, wh, "s"); c.rect(x, yb - 2, w, 2, "S")
  const dh = Math.min(7, wh - 2), dx = x + ((w - 4) >> 1)
  c.rect(dx, yb - dh, 4, dh, "E"); c.vline(dx, yb - dh, dh, "B"); c.px(dx + 3, yb - (dh >> 1), "y")
  if (w >= 14 && wh >= 9) { c.rect(x + 2, yb - wh + 3, 3, 3, "E"); c.px(x + 2, yb - wh + 3, "y"); c.rect(x + w - 8, yb - wh + 3, 3, 3, "E") }
  const ty = yb - wh, ax = x + w / 2
  c.poly([x - 2, ty, ax, ty - rh, x + w + 2, ty], roof)
  c.poly([ax, ty - rh, x + w + 2, ty, ax + 2, ty], roofD)
  // řady tašek na osvětlené půlce střechy
  for (let r = 3; r < rh - 1; r += 3) { const half = (rh - r) / rh * (w / 2 + 2); for (let xx = Math.round(ax - half) + 2; xx < ax - 1; xx += 2) c.px(xx, ty - r, roofD) }
  c.hline(x - 2, ty, w + 4, roofD); c.hline(x - 1, ty + 1, w + 2, "S")
}
// dům s plochou střechou, markýzou v barvě národa a řadou oken
const hBlock = (c, x, yb, w, h) => {
  c.rect(x, yb - h, w, h, "z"); c.rect(x + w - 4, yb - h, 4, h, "s"); c.rect(x, yb - h, w, 2, "w")
  c.rect(x, yb - h + 4, w, 2, "N"); c.rect(x + w - 4, yb - h + 4, 4, 2, "M"); c.hline(x, yb - h + 6, w, "S")
  for (let wx = x + 2; wx + 2 <= x + w - 4; wx += 5) { c.rect(wx, yb - h + 9, 2, 3, "E"); c.px(wx, yb - h + 9, "y") }
  c.rect(x, yb - 2, w, 2, "S")
}
// prapor; `wave` = druhý snímek s prohnutým cípem
const hBanner = (c, x, y, h, wave) => {
  c.rect(x, y, 2, h, "B"); c.vline(x, y, h, "b"); c.rect(x, y - 2, 2, 2, "y")
  if (!wave) { c.rect(x + 2, y, 8, 6, "N"); c.rect(x + 2, y + 4, 8, 2, "M"); c.rect(x + 8, y + 2, 2, 2, "M") }
  else { c.rect(x + 2, y, 4, 6, "N"); c.rect(x + 2, y + 4, 4, 2, "M"); c.rect(x + 6, y + 2, 4, 6, "N"); c.rect(x + 6, y + 6, 4, 2, "M"); c.vline(x + 6, y + 2, 4, "M") }
}
const hWall = (c, x, y, w, h) => {
  c.rect(x, y, w, h, "u"); c.rect(x, y, w, 2, "W"); c.rect(x, y + h - 4, w, 4, "t")
  for (let i = x; i < x + w; i += 4) c.rect(i, y - 2, 2, 2, "W")                                     // cimbuří
  for (let r = 0; r * 4 + 5 < h - 4; r++) for (let i = x + (r % 2 ? 4 : 1); i < x + w - 3; i += 7) c.hline(i, y + 5 + r * 4, 3, "t")   // spáry
}
const hTower = (c, x, y, w, h, roof) => {
  c.rect(x, y, w, h, "W"); c.rect(x, y, 2, h, "w"); c.rect(x + w - 4, y, 4, h, "u"); c.rect(x, y + h - 2, w, 2, "t")
  c.rect(x + (w >> 1) - 1, y + 6, 2, 5, "E")
  for (let r = 14; r < h - 4; r += 6) c.hline(x + 3 + (r % 12 ? 0 : 2), y + r, 3, "u")
  if (roof) { c.poly([x - 2, y, x + w / 2, y - roof, x + w + 2, y], "N"); c.poly([x + w / 2, y - roof, x + w + 2, y, x + w / 2 + 2, y], "M"); c.hline(x - 2, y, w + 4, "M") }
  else for (let i = x; i < x + w; i += 4) c.rect(i, y - 2, 2, 2, "w")
}
// bedna, džbán, kupka sena, studna – drobnosti, které městu a vsi dodají život
const hCrate = (c, x, y) => { c.rect(x, y, 6, 6, "l"); c.rect(x, y, 6, 2, "L"); c.vline(x + 5, y + 2, 4, "b"); c.hline(x + 1, y + 3, 4, "b") }
const hJar = (c, x, y) => { c.rect(x, y + 1, 4, 5, "b"); c.rect(x + 1, y, 2, 1, "l"); c.vline(x, y + 1, 4, "l"); c.px(x + 3, y + 5, "B") }
// kupka sena ve slámových barvách (jasně žlutá by vypadala jako zlato)
const hHay = (c, x, y) => { c.rect(x, y + 2, 7, 5, "p"); c.rect(x + 1, y, 5, 2, "p"); c.hline(x + 1, y, 4, "q"); c.vline(x, y + 2, 4, "q"); c.rect(x + 5, y + 3, 2, 4, "P"); c.px(x + 2, y + 4, "P"); c.px(x + 3, y + 2, "j") }
const hWell = (c, x, y) => { c.rect(x, y + 4, 8, 5, "u"); c.rect(x, y + 4, 8, 1, "W"); c.rect(x + 6, y + 5, 2, 4, "t"); c.rect(x + 2, y + 5, 4, 2, "O"); c.vline(x, y, 4, "b"); c.vline(x + 7, y, 4, "b"); c.rect(x - 1, y - 1, 10, 2, "l"); c.hline(x - 1, y - 1, 10, "L") }

// ---- města
const hCity1 = (wave) => (c) => {
  hHouse(c, 8, 68, 16, 10, 10)
  hHouse(c, 34, 66, 18, 10, 10)
  hBanner(c, 28, 38, 28, wave)
  hHouse(c, 20, 82, 18, 12, 10)
  hCrate(c, 44, 76); hJar(c, 8, 76); hHay(c, 46, 84)
}
const hCity2 = (wave) => (c) => {
  hBlock(c, 10, 66, 14, 18)
  hHouse(c, 26, 62, 18, 14, 12)
  hBanner(c, 34, 24, 16, wave)
  hBlock(c, 44, 68, 12, 14)
  hHouse(c, 4, 76, 16, 10, 10)
  hHouse(c, 38, 80, 18, 12, 10)
  hWall(c, 2, 76, 22, 10); hWall(c, 34, 80, 24, 8)
  hHouse(c, 18, 84, 18, 12, 10)
  hTower(c, 0, 66, 10, 20, 0)
}
const hCity3 = (wave) => (c) => {
  // palác s kupolí a sloupovím
  c.rect(20, 32, 22, 40, "z"); c.rect(36, 32, 6, 40, "s"); c.rect(20, 32, 2, 40, "w")
  c.rect(18, 32, 26, 2, "w"); c.rect(18, 34, 26, 2, "S")
  for (const x of [24, 30, 36]) { c.rect(x, 40, 2, 9, "E"); c.px(x, 40, "y") }
  for (const x of [22, 28, 34, 40]) c.vline(x, 52, 20, "s")
  c.clip((x, y) => y < 32, () => { c.ellipse(30, 32, 10, 12, "N"); c.clip((x, y) => x > 33, () => c.ellipse(30, 32, 10, 12, "M")); c.rect(25, 24, 2, 3, "w"); c.px(27, 23, "w") })
  hBanner(c, 30, 6, 14, wave)
  // čtvrti po stranách
  hHouse(c, 4, 64, 14, 12, 10); hHouse(c, 42, 62, 14, 12, 10)
  hBlock(c, 12, 72, 12, 16); hBlock(c, 38, 72, 12, 14)
  hHouse(c, 22, 72, 16, 10, 8)
  // hradba s bránou a věžemi
  hWall(c, 6, 72, 48, 14)
  c.rect(26, 76, 8, 10, "E"); c.rect(26, 76, 8, 1, "t"); c.vline(30, 77, 9, "B"); c.rect(24, 74, 12, 2, "W")
  c.rect(26, 72, 8, 2, "N")
  hTower(c, 0, 62, 12, 26, 8); hTower(c, 48, 62, 12, 26, 8)
}
// `city_Nh` a `city_Nh_f` (prohnutý prapor); barvy národů dosazuje hra stejně jako u původních měst.
;[hCity1, hCity2, hCity3].forEach((art, k) => {
  for (const wave of [0, 1]) {
    const o = `_oh_city_${k + 1}${wave ? "_f" : ""}`
    sprite(o, { w: 60, h: 92, outline: "k" }, art(wave))
    sprite(`city_${k + 1}h${wave ? "_f" : ""}`, { w: 64, h: 96 }, stamp(o, 1, 1))
  }
})

// ---- vylepšení polí: každé ve dvou podobách, hra mezi nimi vybírá podle pole
// záhon bez obrysu: řádky v jednom směru a tmavší hrana dole, ať působí jako zoraná půda, ne nálepka
const hField = (x, y, w, h, a, b, vertical) => (c) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    // nerovný okraj: rohy a sem tam pixel na hraně chybí
    const edge = (i === 0 || i === w - 1) && (j === 0 || j === h - 1)
    if (edge || ((i === 0 || i === w - 1 || j === 0) && hash2(x + i, y + j, 3) < 0.25)) continue
    c.px(x + i, y + j, (vertical ? i : j) % 3 === 0 ? b : a)
  }
  c.hline(x + 1, y + h, w - 2, "#1a142640")
}
const hHut = (c, x, y, roof, roofD) => hHouse(c, x, y, 14, 8, 8, roof, roofD)
const hSheep = (c, x, y, flip) => { c.rect(x, y, 6, 4, "w"); c.rect(x + 1, y - 1, 4, 1, "w"); c.hline(x, y + 3, 6, "W"); c.rect(flip ? x - 2 : x + 6, y, 2, 3, "E"); c.px(x + 1, y + 4, "E"); c.px(x + 4, y + 4, "E") }
const hLog = (c, x, y) => { c.rect(x, y, 8, 5, "l"); c.hline(x, y, 8, "L"); c.hline(x, y + 4, 8, "b"); c.rect(x + 6, y + 1, 2, 3, "L"); c.px(x + 7, y + 2, "b") }
const hFence = (c, pts, gap) => {
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]
    if (i !== gap) { c.line(x0, y0 - 2, x1, y1 - 2, "L"); c.line(x0, y0, x1, y1, "l") }
  }
  for (const [x, y] of pts) { c.rect(x, y - 4, 2, 6, "b"); c.px(x, y - 4, "L") }
}

// Farma 1: chalupa, kupka sena a tři záhony.
tallH("ih_farm_1",
  [hField(14, 66, 18, 12, "q", "p", false), hField(34, 64, 18, 10, "m", "G", true), hField(24, 80, 20, 8, "p", "P", false)],
  (c) => { hHut(c, 24, 58, "s", "Z"); hHay(c, 14, 56) })
// Farma 2: dlouhý lán, zelinářská zahrada a stodola stranou.
tallH("ih_farm_2",
  [hField(10, 70, 26, 8, "p", "P", false), hField(12, 80, 18, 7, "q", "j", false), hField(38, 72, 12, 14, "m", "n", true),
    (c) => { for (const [x, y] of [[40, 60], [46, 62], [43, 66]]) { c.rect(x, y, 3, 3, "G"); c.px(x, y, "h"); c.px(x + 2, y + 2, "H") } }],
  (c) => { hHut(c, 12, 62, "l", "b"); hHay(c, 30, 60); hHay(c, 34, 56) })

// Důl 1: skalka se vstupem do štoly, výdřevou a vozíkem rudy.
tallH("ih_mine_1", [], (c) => {
  c.poly([16, 76, 20, 60, 28, 52, 36, 54, 42, 62, 46, 76], "t")
  c.poly([20, 60, 28, 52, 30, 58, 22, 66], "u"); c.poly([36, 54, 42, 62, 46, 76, 40, 76, 38, 62], "T")
  c.rect(26, 54, 3, 2, "W"); c.line(22, 68, 25, 72, "T"); c.line(40, 66, 42, 70, "U")
  c.rect(24, 62, 10, 14, "E"); c.rect(26, 66, 6, 10, "k")
  c.rect(22, 60, 14, 2, "L"); c.rect(22, 62, 2, 14, "l"); c.rect(34, 62, 2, 14, "b")
  // koleje a vozík
  c.hline(30, 78, 18, "T"); c.hline(30, 80, 18, "T"); for (let x = 31; x < 48; x += 4) c.vline(x, 78, 3, "b")
  c.rect(40, 72, 8, 5, "b"); c.hline(40, 72, 8, "l"); c.rect(41, 70, 6, 2, "y"); c.px(42, 70, "x"); c.px(41, 77, "U"); c.px(46, 77, "U")
})
// Důl 2: otevřená jáma s rumpálem a haldou hlušiny.
tallH("ih_mine_2", [(c) => { c.ellipse(30, 72, 15, 8, "Z"); c.ellipse(30, 72, 13, 6, "b"); c.ellipse(30, 73, 10, 4, "E"); c.ellipse(31, 74, 7, 2, "k") }], (c) => {
  c.rect(20, 54, 2, 16, "b"); c.rect(38, 54, 2, 16, "b"); c.vline(20, 54, 16, "l"); c.rect(18, 52, 24, 3, "l"); c.hline(18, 52, 24, "L")
  c.rect(27, 55, 6, 4, "B"); c.vline(30, 59, 9, "L"); c.rect(28, 68, 5, 4, "l"); c.hline(28, 68, 5, "L")
  c.poly([42, 82, 46, 74, 52, 76, 54, 82], "t"); c.poly([46, 74, 49, 75, 47, 79], "u"); c.px(50, 80, "y")
})

// Ohrada 1: oválný plot s brankou a dvě ovce.
tallH("ih_pasture_1", [(c) => { c.ellipse(30, 66, 15, 9, "m"); c.ellipse(27, 64, 8, 4, "h") }], (c) => {
  const pts = []
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2; pts.push([Math.round(30 + Math.cos(a) * 16), Math.round(67 + Math.sin(a) * 10)]) }
  hFence(c, pts, 2)
  hSheep(c, 24, 62, false); hSheep(c, 33, 68, true)
})
// Ohrada 2: hranatý výběh s korytem, senem a jednou ovcí.
tallH("ih_pasture_2", [(c) => { c.rect(15, 58, 30, 20, "m"); c.rect(17, 60, 12, 6, "h") }], (c) => {
  hFence(c, [[14, 58], [30, 57], [46, 58], [46, 68], [46, 79], [30, 80], [14, 79], [14, 68]], 5)
  c.rect(34, 62, 8, 3, "b"); c.hline(34, 62, 8, "l"); c.hline(35, 63, 6, "i")
  hHay(c, 18, 68); hSheep(c, 30, 70, false)
})

// Pila 1: hranice klád, pařez se sekerou a štípané dříví.
tallH("ih_lumber_1", [(c) => { c.ellipse(30, 78, 14, 4, "#1a142630") }], (c) => {
  hLog(c, 16, 70); hLog(c, 25, 70); hLog(c, 20, 64)
  c.rect(38, 70, 6, 6, "b"); c.rect(38, 70, 6, 2, "L"); c.rect(42, 72, 2, 4, "B")
  c.line(45, 60, 41, 68, "B"); c.line(46, 60, 42, 68, "b"); c.rect(42, 58, 6, 4, "u"); c.hline(42, 58, 6, "W")
  c.rect(34, 80, 3, 2, "L"); c.rect(46, 78, 3, 2, "l")
})
// Pila 2: otevřený přístřešek se složenými prkny a kozou na řezání.
tallH("ih_lumber_2", [(c) => { c.ellipse(30, 80, 15, 4, "#1a142630") }], (c) => {
  c.rect(16, 60, 2, 18, "b"); c.rect(34, 60, 2, 18, "B")
  c.poly([12, 60, 26, 50, 40, 60], "l"); c.poly([26, 50, 40, 60, 28, 60], "b"); c.hline(12, 60, 28, "B")
  for (let k = 0; k < 4; k++) { c.rect(19, 74 - k * 3, 13, 2, k % 2 ? "L" : "l"); c.px(31, 74 - k * 3, "b") }
  c.line(40, 70, 44, 78, "b"); c.line(48, 70, 44, 78, "b"); hLog(c, 39, 66)
})

// Trhová ves 1: domek a krám s pruhovanou plachtou.
tallH("ih_village_1", [(c) => { c.ellipse(30, 78, 16, 6, "S"); c.ellipse(28, 77, 10, 3, "s") }], (c) => {
  hHut(c, 28, 66, "r", "R")
  c.rect(14, 62, 12, 4, "r"); for (let x = 15; x < 26; x += 4) c.rect(x, 62, 2, 4, "w")
  c.rect(14, 66, 2, 9, "b"); c.rect(24, 66, 2, 9, "b"); c.rect(16, 70, 8, 4, "y"); c.hline(16, 70, 8, "x"); c.px(18, 71, "r"); c.px(21, 72, "g")
  hCrate(c, 38, 72); hJar(c, 46, 74)
})
// Trhová ves 2: dva domky kolem studny.
tallH("ih_village_2", [(c) => { c.ellipse(30, 78, 17, 6, "S"); c.ellipse(32, 78, 9, 3, "s") }], (c) => {
  hHut(c, 12, 68, "r", "R"); hHut(c, 34, 64, "a", "r")
  hWell(c, 26, 72); hJar(c, 44, 78)
})

// Loviště 1: rybářský člun s plachtou a plováky sítě.
tallH("ih_fishery_1", [], (c) => {
  c.poly([20, 68, 40, 68, 36, 74, 24, 74], "b"); c.rect(20, 68, 21, 2, "L"); c.hline(24, 74, 13, "B")
  c.rect(30, 54, 2, 14, "B"); c.poly([32, 56, 40, 66, 32, 66], "w"); c.vline(32, 58, 8, "W")
  for (const [x, y] of [[14, 76], [22, 80], [46, 78]]) { c.rect(x, y, 2, 2, "r"); c.rect(x, y + 2, 2, 1, "w") }
})
// Loviště 2: dřevěné molo s kůly, sušáky sítí a loďkou u boku.
tallH("ih_fishery_2", [], (c) => {
  c.rect(18, 66, 22, 5, "l"); c.hline(18, 66, 22, "L"); c.hline(18, 70, 22, "b"); for (let x = 22; x < 40; x += 5) c.vline(x, 66, 5, "b")
  for (const x of [18, 28, 38]) c.rect(x, 71, 2, 6, "B")
  c.vline(22, 54, 12, "b"); c.vline(34, 54, 12, "b"); c.hline(22, 55, 13, "L"); for (let x = 24; x < 34; x += 2) c.vline(x, 56, 5 + (x % 4), "u")
  c.poly([40, 76, 52, 76, 50, 80, 42, 80], "b"); c.hline(40, 76, 13, "L")
})

// ---- stromy (dvojnásobek původních rozměrů; `wind` = koruna o dva body po větru, kmen stojí)
// listnáč: koruna ze dvou až tří překrytých koulí, světlo zleva shora
const hLeafy = (w, h, wind) => (c) => {
  const cx = w / 2 + (wind ? 2 : 0), top = h - 6, r = w / 2 - 1
  c.rect(w / 2 - 1, h - 7, 3, 7, "B"); c.vline(w / 2 - 1, h - 7, 7, "b")
  c.ellipse(cx, top - r * 0.75, r, r * 0.9, "G")
  c.ellipse(cx + 2, top - r * 0.55, r - 2, r * 0.7, "H")
  c.ellipse(cx - 1, top - r * 0.9, r - 2, r * 0.75, "G")
  c.ellipse(cx - 2, top - r * 1.05, r - 4, r * 0.5, "g")
  // listové trsy: světlé nahoře vlevo, tmavé dole vpravo
  for (let k = 0; k < r * 2; k++) {
    const a = hash2(k, w, 1) * Math.PI * 2, d = hash2(k, h, 2) * (r - 2), x = Math.round(cx + Math.cos(a) * d), y = Math.round(top - r * 0.8 + Math.sin(a) * d * 0.8)
    if (x - cx + (y - (top - r * 0.8)) < -1) { c.px(x, y, "h"); c.px(x + 1, y, "g") } else { c.px(x, y, "J"); c.px(x - 1, y, "H") }
  }
}
// jehličnan: patra větví, každé užší než to pod ním
const hPine = (w, h, wind) => (c) => {
  const cx = w / 2, tiers = Math.max(3, Math.round(h / 6))
  c.rect(cx - 1, h - 5, 3, 5, "B"); c.vline(cx - 1, h - 5, 5, "b")
  for (let t = 0; t < tiers; t++) {
    const yb = h - 5 - t * ((h - 6) / tiers) * 0.82, half = (w / 2) * (1 - t / (tiers + 0.6)), th = (h - 6) / tiers + 3
    const sway = wind ? Math.round((t + 1) / tiers * 2) : 0
    c.poly([cx - half + sway, yb, cx + sway, yb - th, cx + half + sway, yb], "G")
    c.poly([cx + sway, yb - th, cx + half + sway, yb, cx + 1 + sway, yb], "H")
    c.line(Math.round(cx - half + sway + 1), Math.round(yb - 1), Math.round(cx + sway - 1), Math.round(yb - th + 2), "g")
    c.hline(Math.round(cx + sway), Math.round(yb), Math.round(half), "J")
  }
  c.px(cx + (wind ? 2 : 0), 0, "h")
}
for (const [name, w, h, art] of [["r", 18, 20, hLeafy], ["r2", 14, 16, hLeafy], ["p", 14, 24, hPine], ["p2", 10, 18, hPine]]) for (const wind of [0, 1])
  sprite(`trh_${name}${wind ? "_w" : ""}`, { w: w + 2, h, outline: "k" }, art(w, h, wind))

// zimní listnáč: kmen, větve, které se dvakrát až třikrát větví, a na každé z nich shora sníh; ve větru se konce ohnou
const hBare = (w, h, wind) => (c) => {
  const cx = Math.round(w / 2) + 1, base = h + 1
  const sway = (y) => (wind ? Math.round(Math.max(0, base - 7 - y) / h * 2.6) : 0)
  c.rect(cx - 1, base - 7, 3, 7, "B"); c.vline(cx - 1, base - 7, 7, "b"); c.px(cx - 2, base - 1, "B"); c.px(cx + 2, base - 1, "E")
  const snow = []
  const br = (x, y, ang, len, d, id) => {
    const x2 = x + Math.cos(ang) * len, y2 = y - Math.sin(ang) * len
    const X1 = Math.round(x) + sway(y), X2 = Math.round(x2) + sway(y2)
    c.line(X1, Math.round(y), X2, Math.round(y2), d === 0 ? "B" : "E", d === 0 ? 2 : 1)
    // sníh leží na horní straně šikmých větví a na jejich koncích
    if (d >= 1) snow.push([Math.round((X1 + X2) / 2), Math.round((y + y2) / 2) - 1, "W"])
    if (d >= 2) snow.push([X2, Math.round(y2) - 1, "w"], [X2 + (Math.cos(ang) < 0 ? 1 : -1), Math.round(y2) - 1, "w"])
    if (d >= 3 || len < 2.2) return
    const spread = 0.5 + hash2(id, w, 3) * 0.22
    br(x2, y2, ang + spread, len * 0.74, d + 1, id * 3 + 1)
    br(x2, y2, ang - spread * 0.95, len * 0.72, d + 1, id * 3 + 2)
    if (d === 0) br(x2, y2, ang + (hash2(id, h, 4) - 0.5) * 0.3, len * 0.8, d + 1, id * 3 + 3)
  }
  br(cx, base - 7, Math.PI / 2, h * 0.2, 0, 1)
  br(cx, base - 8, Math.PI * 0.8, h * 0.3, 1, 40)
  br(cx, base - 9, Math.PI * 0.22, h * 0.3, 1, 50)
  for (const [x, y, k] of snow) c.px(x, y, k)
  c.px(cx - 1, base - 8, "w")
}
for (const [name, w, h] of [["rb", 18, 20], ["r2b", 14, 16]]) for (const wind of [0, 1])
  sprite(`trh_${name}${wind ? "_w" : ""}`, { w: w + 4, h: h + 2 }, hBare(w, h, wind))

// ---- hory: stejná stavba štítu jako u původních, jen na dvojnásobné mřížce – hrany, sníh a vrstvy skály vyjdou jemnější
tallH("fh_mountain_1", [], (c) => {
  peak(c, 42, 30, 28, 58, 80, 12)
  peak(c, 22, 6, 0, 48, 84, 24)
  c.rect(6, 82, 6, 4, "t"); c.rect(6, 82, 3, 1, "u"); c.rect(46, 82, 8, 4, "T"); c.rect(46, 82, 4, 1, "t")
})
tallH("fh_mountain_2", [], (c) => {
  peak(c, 12, 32, 0, 26, 78, 12)
  peak(c, 38, 4, 12, 58, 82, 24)
  peak(c, 18, 52, 6, 34, 86, 8)
})

// ---- řeky: stejný vzorec jako u původních (art/overlays.px.js), jen vzorkovaný po půl bodu – břehy a odlesky vyjdou hladší
for (let i = 0; i < 6; i++) {
  sprite("riverh_" + i, { w: 64, h: 64 }, (c) => {
    const a = (i + 1) % 6, b = (i + 5) % 6
    for (let Y = 0; Y < 64; Y++) for (let X = 0; X < 64; X++) {
      if (!inHex(X >> 1, Y >> 1)) continue
      const x = (X + 0.5) / 2 - 0.5, y = (Y + 0.5) / 2 - 0.5
      const d = edgeDist(i, x, y), t = edgeAlong(i, x, y)
      const wv = Math.sin(t * 0.8 + i * 1.7) * 0.55
      const bank = 2.35 + wv
      if (d < bank) {
        const glint = Math.abs(d - (0.9 + wv * 0.9)) < 0.4 && ((Math.round(t * 2) + 128) % 14) < 7
        c.px(X, Y, glint ? ((Math.round(t * 2) + 128) % 14 < 2 ? "v" : "I") : d < 0.9 ? "o" : "i")
      } else if (d < bank + 0.6 && Math.min(edgeDist(a, x, y), edgeDist(b, x, y)) > 3.4) c.px(X, Y, "O")
    }
  })
}
