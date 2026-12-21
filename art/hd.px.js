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
const hCrate = (c, x, y) => { c.rect(x, y, 6, 6, "l"); c.rect(x, y, 6, 2, "L"); c.vline(x + 5, y + 2, 4, "b"); c.hline(x + 1, y + 3, 4, "b") }
const hJar = (c, x, y) => { c.rect(x, y + 1, 4, 5, "b"); c.rect(x + 1, y, 2, 1, "l"); c.vline(x, y + 1, 4, "l"); c.px(x + 3, y + 5, "B") }
// kupka sena ve slámových barvách (jasně žlutá by vypadala jako zlato)
const hHay = (c, x, y) => { c.rect(x, y + 2, 7, 5, "p"); c.rect(x + 1, y, 5, 2, "p"); c.hline(x + 1, y, 4, "q"); c.vline(x, y + 2, 4, "q"); c.rect(x + 5, y + 3, 2, 4, "P"); c.px(x + 2, y + 4, "P"); c.px(x + 3, y + 2, "j") }
const hWell = (c, x, y) => { c.rect(x, y + 4, 8, 5, "u"); c.rect(x, y + 4, 8, 1, "W"); c.rect(x + 6, y + 5, 2, 4, "t"); c.rect(x + 2, y + 5, 4, 2, "O"); c.vline(x, y, 4, "b"); c.vline(x + 7, y, 4, "b"); c.rect(x - 1, y - 1, 10, 2, "l"); c.hline(x - 1, y - 1, 10, "L") }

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
// `winter`: tmavé mokré dřevo, jedna žerď a špetka sněhu na kůlech (víc bílé by se pletlo s ovcemi)
const hFence = (c, pts, gap, winter = false) => {
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]
    if (i !== gap) { c.line(x0, y0 - 2, x1, y1 - 2, winter ? "B" : "L"); if (!winter) c.line(x0, y0, x1, y1, "l") }
  }
  for (const [x, y] of pts) { c.rect(x, y - 4, 2, 6, winter ? "E" : "b"); c.px(x, y - 4, winter ? "W" : "L") }
}
// Sníh navrch: v každém sloupci výřezu zbělá prvních `n` bodů kresby odshora (poslední z nich do modrého stínu).
const snowTop = (c, x0, y0, x1, y1, n = 2) => {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (!c.is(x, y, ".")) { for (let k = 0; k < n; k++) c.px(x, y + k, k === n - 1 && n > 1 ? "W" : "w"); break }
}

// Farma: drnová nora hospodáře (travnatá kupa s kulatými dvířky, okénkem a komínkem) na kraji zoraného pole, které
// zabírá většinu políčka (`farmField` ve features.px.js). Obě podoby mají stejnou stavbu i obrys, liší se drobnostmi.
// `winter`: zmrzlý tmavý drn, na temeni sněhová čepice se zubatým okrajem (vpravo v modrém stínu), z komínku se kouří.
const hBurrow = (c, cx, yb, winter = false) => {
  const rx = 15, ry = 13   // nora je dominanta pole, ne drobnost vedle obilí
  zDome(c, cx, yb, rx, ry, ...(winter ? ["b", "B", "E"] : ["m", "g", "G"]))     // v zimě holá zmrzlá hlína, žádná zeleň
  if (winter) {
    zSnowCap(c, cx, yb, rx, ry)
    c.hline(cx + 5, yb - 19, 5, "w"); c.px(cx + 8, yb - 22, "#cdd6e6c0"); c.px(cx + 9, yb - 24, "#cdd6e6a0"); c.px(cx + 9, yb - 25, "#cdd6e680")
  } else for (const [x, y] of [[-7, -10], [-1, -13], [5, -11], [10, -7], [-11, -5]]) { c.px(cx + x, yb + y, "h"); c.px(cx + x + 1, yb + y - 1, "h") }
  c.rect(cx + 6, yb - 17, 3, 6, "t"); c.vline(cx + 6, yb - 17, 6, "u"); c.hline(cx + 5, yb - 18, 5, "T")              // komínek
  zDome(c, cx, yb, 6, 9, "L", "l", "b"); zDome(c, cx, yb, 4.5, 7.5, "E", "E", "E")                                   // dvířka v rámu
  c.rect(cx - 3, yb - 5, 6, 6, "l"); c.vline(cx - 3, yb - 5, 6, "L"); c.px(cx + 1, yb - 2, "y"); c.hline(cx - 3, yb, 6, "b")
  c.rect(cx - 12, yb - 6, 4, 4, "y"); c.px(cx - 12, yb - 6, "x"); c.vline(cx - 10, yb - 6, 4, "B"); c.hline(cx - 13, yb - 2, 6, "L")  // okénko
}
const hSack = (c, x, y) => { c.rect(x, y + 1, 5, 6, "s"); c.rect(x + 1, y, 3, 1, "S"); c.vline(x, y + 1, 5, "z"); c.rect(x + 3, y + 3, 2, 4, "S"); c.px(x + 2, y + 1, "b") }
const hBasket = (c, x, y, a, b) => { c.rect(x, y + 2, 7, 4, "l"); c.hline(x, y + 2, 7, "L"); c.rect(x + 5, y + 3, 2, 3, "b"); c.px(x + 1, y + 1, a); c.px(x + 3, y + 1, b); c.px(x + 5, y + 1, a); c.px(x + 2, y, b); c.px(x + 4, y, a) }
tallH("ih_farm_1", [farmField(2, 1)], (c) => { hBurrow(c, 40, 62); hHay(c, 15, 54) })
tallH("ih_farm_2", [farmField(2, 2)], (c) => { hBurrow(c, 40, 62); hSack(c, 14, 54); hSack(c, 19, 56) })
// Zima kreslená ručně (hra bere `<jméno>_winter`, když existuje): strniště pod sněhem, nora pod čepicí, zásoby pod sněhem.
tallH("ih_farm_winter_1", [farmField(2, 1, true)], (c) => { hBurrow(c, 40, 62, true); hLog(c, 7, 58); hLog(c, 15, 58); hLog(c, 11, 53); snowTop(c, 7, 50, 23, 60) })
tallH("ih_farm_winter_2", [farmField(2, 2, true)], (c) => { hBurrow(c, 40, 62, true); hLog(c, 8, 58); hCrate(c, 17, 57); snowTop(c, 8, 54, 23, 60) })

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

// Zimní ohrady: kruh plotu na ušlapaném sněhu. Plot je kreslený do země bez obrysu (tenký a vzdušný), obrys mají jen
// zvířata a krmelec – ohrada je tak na bílé zemi vidět jako ohrada, ne jako tmavá hrouda.
const hPenW = (pts, gap, mud) => (c) => {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length + 1, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length + 1
  c.poly(pts.flatMap(([x, y]) => [x + 1, y + 1]), "u"); c.ellipse(cx - 3, cy - 2, 11, 5, "W")
  for (const [x, y, k] of mud) { c.rect(x, y, 3, 2, k); c.px(x + 3, y + 1, k) }
  hFence(c, pts.map(([x, y]) => [x + 1, y + 1]), gap, true)
}
const hSheepW = (c, x, y, flip) => { c.rect(x, y, 8, 5, "w"); c.rect(x + 1, y - 1, 6, 1, "w"); c.hline(x, y + 4, 8, "W"); c.rect(flip ? x - 3 : x + 8, y, 3, 4, "E"); c.px(flip ? x - 3 : x + 10, y + 1, "w"); for (const lx of [x + 1, x + 6]) c.vline(lx, y + 5, 2, "E") }
{
  const ring = []
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; ring.push([Math.round(30 + Math.cos(a) * 22), Math.round(69 + Math.sin(a) * 13)]) }
  tallH("ih_pasture_winter_1", [hPenW(ring, 2, [[20, 74, "b"], [38, 64, "b"], [42, 76, "t"], [26, 62, "t"]])], (c) => { hSheepW(c, 18, 63, false); hSheepW(c, 34, 71, true); hLog(c, 40, 60); snowTop(c, 40, 58, 48, 64, 1) })
  tallH("ih_pasture_winter_2", [hPenW([[9, 58], [30, 56], [51, 58], [52, 69], [51, 81], [30, 83], [9, 81], [8, 69]], 5, [[24, 76, "b"], [40, 66, "b"], [16, 64, "t"]])], (c) => {
    c.rect(34, 60, 10, 4, "B"); c.hline(34, 60, 10, "b"); c.hline(35, 61, 8, "W")
    hSheepW(c, 16, 68, false); hSheepW(c, 36, 73, true)
  })
}
// Zimní loviště: po ledě se nepluje – bouda rybářů se sněhem na střeše, vysekaná díra s prutem, u druhé podoby sáně s úlovkem.
const hIceHut = (c, x, yb) => {
  c.rect(x, yb - 10, 16, 10, "b"); c.rect(x + 12, yb - 10, 4, 10, "B"); for (let k = 3; k < 12; k += 3) c.vline(x + k, yb - 10, 10, "B"); c.hline(x, yb - 1, 16, "E")
  c.rect(x + 5, yb - 7, 4, 7, "E"); c.vline(x + 5, yb - 7, 7, "l"); c.px(x + 8, yb - 4, "y")
  c.poly([x - 2, yb - 10, x + 8, yb - 18, x + 18, yb - 10], "w"); c.poly([x + 8, yb - 18, x + 18, yb - 10, x + 10, yb - 10], "W"); c.hline(x - 2, yb - 10, 20, "u")
  c.rect(x + 12, yb - 20, 2, 5, "T"); c.hline(x + 12, yb - 21, 2, "w"); c.px(x + 13, yb - 24, "#cdd6e6b0"); c.px(x + 14, yb - 26, "#cdd6e680")
}
const hIceHole = (x, y) => (c) => { c.ellipse(x, y, 7, 3, "#6485b0"); c.ellipse(x, y, 5, 2, "O"); c.hline(x - 2, y, 4, "7"); c.px(x - 7, y - 2, "#eef4fc"); c.px(x + 6, y + 2, "#eef4fc"); c.hline(x + 5, y - 3, 3, "#eef4fc") }
tallH("ih_fishery_winter_1", [hIceHole(45, 77)], (c) => { hIceHut(c, 14, 74); c.line(36, 62, 43, 70, "B"); c.vline(43, 70, 5, "u"); c.rect(33, 73, 5, 2, "a"); c.px(32, 73, "r"); c.px(36, 73, "y") })
tallH("ih_fishery_winter_2", [hIceHole(18, 79)], (c) => { hIceHut(c, 26, 72); c.rect(8, 66, 12, 3, "l"); c.hline(8, 66, 12, "L"); c.hline(7, 70, 14, "B"); c.px(6, 69, "B"); c.vline(10, 69, 1, "b"); c.vline(17, 69, 1, "b"); c.rect(10, 64, 4, 2, "a"); c.px(14, 64, "y"); c.rect(15, 63, 4, 3, "s") })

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

// Trhová ves: dva krámky pod klobouky hub – velký červený s pultem a menší hnědý – na ušlapaném plácku, mezi nimi
// šňůra praporků. Obě podoby mají stejnou stavbu i obrys, liší se zbožím (bedna a džbán, nebo košíky a pytel).
const hShroom = (c, cx, yb, sw, sh, rx, ry, lite, mid, dark, dots) => {
  c.rect(cx - sw / 2, yb - sh, sw, sh, "z"); c.rect(cx + sw / 2 - 2, yb - sh, 2, sh, "s"); c.hline(cx - sw / 2, yb - 1, sw, "S")
  zDome(c, cx, yb - sh + 1, rx, ry, lite, mid, dark); c.hline(Math.ceil(cx - rx + 1), yb - sh + 1, Math.floor(rx * 2 - 2), dark)
  for (const [x, y] of dots) { c.rect(cx + x, yb - sh + y, 2, 2, "w"); c.px(cx + x + 1, yb - sh + y + 1, "W") }
}
const hVillage = (v) => (c) => {
  hShroom(c, 21, 72, 10, 12, 13, 10, "a", "r", "R", [[-8, -4], [-2, -8], [5, -5], [1, -3]])
  c.rect(18, 64, 6, 4, "E"); c.hline(17, 68, 8, "L"); c.hline(17, 69, 8, "b"); c.px(19, 67, "y"); c.px(21, 67, "a"); c.px(22, 66, "g")   // pult se zbožím
  hShroom(c, 43, 68, 8, 9, 9, 7, "L", "l", "b", [[-5, -3], [2, -5]])
  c.rect(41, 62, 4, 6, "E"); c.px(42, 64, "y")
  // šňůra praporků mezi krámky
  c.line(31, 55, 36, 58, "E"); for (const [x, y, k] of [[32, 56, "y"], [34, 58, "d"], [36, 59, "r"]]) { c.px(x, y, k); c.px(x, y + 1, k) }
  if (v === 1) { hCrate(c, 30, 72); hJar(c, 50, 72); c.rect(8, 73, 4, 3, "l"); c.hline(8, 73, 4, "L") }
  else { hBasket(c, 29, 72, "y", "a"); hSack(c, 50, 70); hBasket(c, 6, 71, "r", "g") }
}
const hMarket = (c) => { c.ellipse(32, 76, 24, 11, "S"); c.ellipse(29, 75, 16, 6, "s"); for (const [x, y] of [[14, 78], [40, 82], [48, 73], [24, 84]]) c.px(x, y, "Z") }
tallH("ih_village_1", [hMarket], hVillage(1))
tallH("ih_village_2", [hMarket], hVillage(2))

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
    c.line(X1, Math.round(y), X2, Math.round(y2), d === 0 ? "B" : "E", d <= 1 ? 2 : 1)   // méně větví, zato silných: z dálky koruna, ne zrnění
    // sníh leží na horní straně šikmých větví a na jejich koncích
    if (d >= 1) snow.push([Math.round((X1 + X2) / 2), Math.round((y + y2) / 2) - 1, "W"])
    if (d >= 2) snow.push([X2, Math.round(y2) - 1, "w"], [X2 + (Math.cos(ang) < 0 ? 1 : -1), Math.round(y2) - 1, "w"], [X2 + (Math.cos(ang) < 0 ? 2 : -2), Math.round(y2), "W"])
    if (d >= 2 || len < 2.2) return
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

// Hory v jemné podobě (`fh_mountain_*`) vznikají spolu s hrubými v terrain.px.js z modelu v hory.px.js.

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

// Slunečnicové pole ve dvojnásobném rozlišení: dvě rozložení (řady, nebo lán s košem semínek) ve čtyřech ročních obdobích.
const hSunSpots = [
  [[16, 62], [26, 60], [36, 62], [46, 60], [12, 70], [22, 70], [32, 68], [42, 70], [51, 68], [18, 79], [28, 78], [38, 77], [47, 78]],
  [[20, 60], [30, 61], [41, 60], [14, 67], [25, 68], [36, 67], [47, 67], [11, 75], [21, 76], [31, 75], [42, 76], [26, 82], [37, 82]],
]
const hSunSoil = (a, b, hi) => (c) => {
  for (let y = 53; y < 92; y++) for (let x = 5; x < 60; x++) {
    const d = ((x - 32.5) / 26.5) ** 2 + ((y - 72) / 17.5) ** 2
    if (d > 1 || (d > 0.85 && hash2(x, y, 5) < 0.4)) continue
    const r = (y - 53) % 8
    c.px(x, y, r === 7 ? b : r === 0 && hi ? hi : a)
  }
}
const hSunPlants = {
  // léto: velká hlava natočená ke slunci (vlevo nahoře), světlé plátky na osvětlené straně
  "": (c, x, y) => {
    c.vline(x, y + 2, 7, "H"); c.vline(x + 1, y + 3, 6, "G")
    c.rect(x + 2, y + 5, 3, 2, "g"); c.px(x + 4, y + 5, "m"); c.rect(x - 3, y + 6, 3, 2, "G"); c.px(x - 3, y + 6, "g")
    c.circ(x, y - 1, 3, "y"); c.rect(x - 2, y - 4, 3, 1, "x"); c.vline(x - 3, y - 3, 3, "x"); c.px(x - 2, y - 3, "x")
    c.rect(x + 2, y, 2, 2, "Y"); c.px(x + 1, y + 2, "Y")
    c.rect(x - 1, y - 2, 3, 3, "B"); c.px(x - 1, y - 2, "b"); c.px(x + 1, y, "E")
  },
  // jaro: klíček se dvěma lístky
  _spring: (c, x, y) => { c.vline(x, y + 5, 3, "G"); c.rect(x - 2, y + 4, 2, 2, "h"); c.rect(x + 1, y + 3, 2, 2, "m"); c.px(x - 2, y + 5, "g"); c.px(x + 2, y + 4, "g") },
  // podzim: suchý stonek, hlava plná semínek svěšená dolů
  _autumn: (c, x, y) => {
    c.vline(x, y, 9, "Y"); c.vline(x + 1, y + 1, 8, "b"); c.px(x + 1, y - 1, "Y"); c.px(x + 2, y - 1, "Y")
    c.rect(x + 2, y, 4, 4, "B"); c.hline(x + 2, y, 3, "b"); c.px(x + 5, y, "Z"); c.rect(x + 4, y + 2, 2, 2, "E"); c.px(x + 3, y + 4, "Y")
    c.rect(x - 3, y + 5, 3, 1, "Z"); c.px(x - 3, y + 6, "Y")
  },
  // zima: jen pahýl po sklizni
  // zima: zlámaný suchý stonek se špetkou sněhu, sem tam i uschlá hlava
  _winter: (c, x, y) => { c.vline(x, y + 2, 6, "l"); c.vline(x + 1, y + 3, 5, "b"); c.px(x, y + 1, "w"); c.px(x + 1, y + 2, "W"); if ((x + y) % 3 === 0) { c.rect(x + 1, y, 3, 3, "B"); c.hline(x + 1, y - 1, 3, "w") } },
}
const hSunSoils = { "": ["b", "B", "l"], _spring: ["b", "B", "l"], _autumn: ["l", "b", "L"], _winter: ["B", "E", "B"] }
for (const sn of Object.keys(hSunPlants)) for (const v of [1, 2]) {
  sprite(`ih_sunflower${sn}_${v}`, { w: 64, h: 96 }, clip(inHexT2, hSunSoil(...hSunSoils[sn]),
    (c) => {
      for (const [x, y] of hSunSpots[v - 1]) hSunPlants[sn](c, x + 1, y + 1)
      // druhá podoba: na podzim koš semínek a džbán oleje u kraje pole
      if (v === 2 && sn === "_autumn") { hCrate(c, 46, 77); c.rect(47, 76, 4, 2, "E"); hJar(c, 53, 76) }
    }))
}
