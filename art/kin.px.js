// ---------------------------------------------------------------- zvířecí svět: sídla druhů (30x46 + obrys, ve hře 32x48)
// Každý druh staví po svém: bobři hradiště z klád na vodě, jezevci sklepení v kopci, vydry kotviště na kůlech,
// lišky nořiště pod kořeny, vlci ležení ze stanů, křečci skladiště se sily, medvědi zimoviště ve skále, sovy hnízdo ve stromě.
// `n` = velikost 1–3, `wave` = snímek s prohnutým praporem. Barvy druhu (N/M) dosadí hra za běhu jako u měst.
const kWater = (c, x, y, w, h) => { c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, "i"); c.hline(x + 3, y + 1, w - 7, "I"); c.px(x + 5, y + h - 2, "v"); c.px(x + w - 6, y + 2, "v") }
const kLogs = (c, x, y, w, h) => { for (let i = 0; i < w; i += 2) { c.vline(x + i, y, h, "l"); c.vline(x + i + 1, y, h, "b"); c.px(x + i, y - 1, "L"); c.px(x + i, y, "L") } c.hline(x, y + h - 1, w, "B") }
const kDome = (c, cx, yb, rx, ry, a, b) => { c.clip((x, y) => y <= yb, () => { c.ellipse(cx, yb, rx, ry, a); c.clip((x) => x > cx + 1, () => c.ellipse(cx, yb, rx, ry, b)) }) }

const KCITY = {
  // Bobři – hradiště: kupy klád a větví na vodě, palisáda, u největšího věž.
  aur: (n, wave) => (c) => {
    kWater(c, 0, 36, 30, 9)
    const lodge = (cx, yb, r) => { kDome(c, cx, yb, r, r - 1, "l", "b"); for (let k = -r + 2; k < r - 1; k += 2) c.line(cx + k, yb - 1, cx + Math.round(k * 0.4), yb - r + 2, "B"); c.rect(cx - 1, yb - 3, 3, 3, "E"); c.px(cx - r + 2, yb - 2, "L") }
    if (n >= 2) lodge(8, 37, 6)
    if (n >= 3) { lodge(23, 36, 6); c.rect(12, 14, 7, 20, "l"); c.rect(17, 14, 2, 20, "b"); for (const y of [17, 21, 25, 29]) c.hline(12, y, 7, "B"); c.poly([10, 14, 15, 8, 21, 14], "N"); c.poly([15, 8, 21, 14, 16, 14], "M"); c.px(15, 19, "E"); c.px(15, 24, "E") }
    lodge(n >= 3 ? 15 : n === 2 ? 20 : 14, 40, n === 1 ? 8 : 7)
    if (n >= 2) { kLogs(c, 1, 38, 8, 5); kLogs(c, 22, 39, 7, 4) }
    banner(c, n >= 3 ? 15 : 14, n >= 3 ? 1 : n === 2 ? 22 : 24, n >= 3 ? 7 : 10, wave)
  },
  // Jezevci – sklepení: travnatý pahorek s kulatými dvířky v kameni, komíny, u největšího kamenná hláska.
  khar: (n, wave) => (c) => {
    const hill = (cx, yb, rx, ry) => { kDome(c, cx, yb, rx, ry, "g", "G"); c.hline(cx - rx + 2, yb, rx * 2 - 3, "H"); c.px(cx - 3, yb - ry + 2, "h"); c.px(cx - 5, yb - ry + 4, "m") }
    const door = (x, y) => { c.circ(x, y, 2, "u"); c.rect(x - 1, y - 1, 3, 3, "E"); c.px(x - 2, y - 2, "W"); c.px(x + 1, y, "y") }
    hill(15, 42, n === 1 ? 10 : 14, n === 1 ? 9 : n === 2 ? 12 : 15)
    if (n >= 2) hill(6, 43, 6, 7)
    door(15, 39); if (n >= 2) { door(7, 40); door(23, 39) } if (n >= 3) { door(11, 33); door(20, 33) }
    c.rect(19, n === 1 ? 31 : n === 2 ? 28 : 25, 2, 4, "t"); c.px(19, n === 1 ? 29 : n === 2 ? 26 : 23, "W"); c.px(20, n === 1 ? 27 : n === 2 ? 24 : 21, "w")
    if (n >= 3) { c.rect(12, 14, 6, 14, "u"); c.vline(12, 14, 14, "W"); c.rect(16, 14, 2, 14, "t"); for (let x = 12; x < 18; x += 2) c.px(x, 13, "W"); c.px(14, 18, "E"); c.px(14, 19, "E"); c.hline(11, 14, 8, "N") }
    banner(c, n >= 3 ? 14 : 12, n >= 3 ? 5 : n === 2 ? 20 : 24, n >= 3 ? 8 : 9, wave)
  },
  // Vydry – kotviště: chýše s rákosovou střechou na kůlech nad vodou, lávky a loďka.
  thal: (n, wave) => (c) => {
    kWater(c, 0, 34, 30, 11)
    const hut = (x, yb, w) => { c.rect(x, yb, w, 2, "L"); c.hline(x, yb + 1, w, "l"); for (const px of [x + 1, x + w - 2]) c.vline(px, yb + 2, 4, "b"); c.rect(x + 1, yb - 4, w - 2, 4, "z"); c.rect(x + w - 3, yb - 4, 2, 4, "s"); c.px(x + (w >> 1), yb - 2, "E"); c.px(x + (w >> 1), yb - 1, "E"); c.poly([x - 1, yb - 4, x + w / 2, yb - 9, x + w, yb - 4], "N"); c.poly([x + w / 2, yb - 9, x + w, yb - 4, x + w / 2 + 1, yb - 4], "M") }
    if (n >= 2) hut(1, 34, 9)
    if (n >= 3) { hut(20, 33, 9); c.rect(12, 18, 6, 14, "z"); c.rect(16, 18, 2, 14, "s"); c.poly([10, 18, 15, 11, 20, 18], "N"); c.poly([15, 11, 20, 18, 16, 18], "M"); c.px(14, 22, "E"); c.px(14, 27, "E"); for (const px of [12, 17]) c.vline(px, 32, 6, "b") }
    hut(n === 1 ? 10 : n === 2 ? 15 : 10, n === 3 ? 39 : 37, 10)
    c.hline(n === 1 ? 4 : 1, 41, 7, "l"); c.px(n === 1 ? 4 : 1, 42, "b"); c.px(n === 1 ? 10 : 7, 42, "b")
    c.rect(22, 42, 6, 2, "B"); c.hline(22, 42, 6, "l"); c.px(21, 42, "B"); c.px(28, 42, "B")
    banner(c, n >= 3 ? 15 : n === 2 ? 20 : 15, n >= 3 ? 4 : n === 2 ? 20 : 20, 8, wave)
  },
  // Lišky – nořiště: starý strom s norou pod kořeny, kolem stany z kůry; u největšího strom-hláska.
  sylv: (n, wave) => (c) => {
    const tree = (x, yb, h, r) => { c.rect(x - 1, yb - h, 3, h, "b"); c.vline(x - 1, yb - h, h, "l"); c.px(x - 2, yb - 1, "b"); c.px(x + 2, yb - 1, "B"); c.ellipse(x, yb - h - r + 2, r + 1, r, "G"); c.ellipse(x - 1, yb - h - r + 1, r - 1, r - 2, "g"); c.px(x - 2, yb - h - r, "m") }
    const den = (cx, yb, rx) => { kDome(c, cx, yb, rx, rx - 2, "b", "B"); c.rect(cx - 1, yb - 3, 3, 3, "E"); c.hline(cx - rx + 2, yb - rx + 3, 3, "g"); c.px(cx + 2, yb - rx + 3, "G") }
    const tent = (x, yb) => { c.poly([x, yb, x + 3, yb - 6, x + 7, yb], "N"); c.poly([x + 3, yb - 6, x + 7, yb, x + 4, yb], "M"); c.px(x + 3, yb - 1, "E"); c.px(x + 3, yb - 2, "E") }
    tree(15, 36, n === 1 ? 10 : n === 2 ? 13 : 17, n === 1 ? 6 : 7)
    if (n >= 2) { tree(5, 38, 8, 5); tent(20, 41) }
    if (n >= 3) { tree(25, 37, 9, 5); tent(1, 43); c.rect(13, 22, 5, 3, "l"); c.hline(13, 22, 5, "L"); c.px(15, 23, "y") }
    den(15, 42, n === 1 ? 6 : 7)
    banner(c, n >= 2 ? 21 : 22, n >= 3 ? 22 : 26, 8, wave)
  },
  // Vlci – ležení: kožené stany s pruhem v barvě smečky, ohniště, kůl s lebkou; u největšího palisáda z kůlů.
  tark: (n, wave) => (c) => {
    const tent = (x, yb, w, h) => { c.poly([x, yb, x + w / 2, yb - h, x + w, yb], "s"); c.poly([x + w / 2, yb - h, x + w, yb, x + w / 2 + 1, yb], "S"); c.line(x + 2, yb - 2, x + w - 2, yb - 2, "N"); c.px(x + w - 3, yb - 2, "M"); c.poly([x + w / 2 - 1, yb, x + w / 2, yb - 4, x + w / 2 + 1, yb], "E"); c.px(x + Math.round(w / 2), yb - h - 1, "b"); c.px(x + Math.round(w / 2) - 1, yb - h - 2, "b"); c.px(x + Math.round(w / 2) + 1, yb - h - 2, "b") }
    if (n >= 2) tent(0, 38, 13, 12)
    if (n >= 3) { tent(17, 37, 13, 12); tent(7, 32, 15, 17) }
    tent(n === 1 ? 7 : n === 2 ? 12 : 2, n === 3 ? 43 : 42, n === 1 ? 15 : 14, n === 1 ? 14 : 12)
    c.px(n === 3 ? 19 : 6, 42, "a"); c.px(n === 3 ? 20 : 7, 41, "y"); c.px(n === 3 ? 20 : 7, 42, "r"); c.px(n === 3 ? 21 : 8, 42, "a"); c.hline(n === 3 ? 18 : 5, 43, 5, "T")
    c.vline(25, 30, 12, "b"); c.rect(24, 28, 3, 2, "w"); c.px(25, 30, "W")
    if (n >= 3) for (let x = 0; x < 30; x += 3) { if (x > 11 && x < 18) continue; c.vline(x, 40, 5, "b"); c.px(x, 39, "l") }
    banner(c, n >= 3 ? 15 : n === 2 ? 20 : 15, n >= 3 ? 9 : n === 2 ? 22 : 21, 8, wave)
  },
  // Křečci – skladiště: kulatá sila se slaměnou čepicí, pytle a snopy; u největšího velká sýpka s vlaječkou.
  zahi: (n, wave) => (c) => {
    const silo = (x, yb, w, h) => { c.rect(x, yb - h, w, h, "z"); c.rect(x + w - 2, yb - h, 2, h, "s"); c.hline(x, yb - 1, w, "S"); c.hline(x, yb - h + 2, w, "N"); c.px(x + w - 1, yb - h + 2, "M"); c.px(x + (w >> 1), yb - 2, "E"); c.px(x + (w >> 1), yb - 3, "E"); c.poly([x - 1, yb - h, x + w / 2, yb - h - 5, x + w, yb - h], "y"); c.poly([x + w / 2, yb - h - 5, x + w, yb - h, x + w / 2 + 1, yb - h], "Y"); c.px(x + (w >> 1), yb - h - 6, "x") }
    const sack = (x, y) => { c.rect(x, y, 3, 3, "L"); c.px(x + 1, y - 1, "l"); c.px(x + 2, y + 2, "l") }
    if (n >= 2) silo(2, 36, 7, 9)
    if (n >= 3) { silo(21, 35, 7, 10); silo(10, 30, 10, 15) }
    silo(n === 1 ? 10 : n === 2 ? 14 : 5, n === 3 ? 43 : 41, n === 1 ? 9 : 8, n === 1 ? 10 : 8)
    sack(n === 3 ? 16 : 3, 40); sack(n === 3 ? 20 : 6, 41); if (n >= 2) sack(24, 41)
    for (const x of n === 1 ? [22, 25] : [1]) { c.vline(x, 38, 5, "Y"); c.px(x - 1, 39, "y"); c.px(x + 1, 40, "y"); c.px(x, 37, "x") }
    banner(c, n >= 3 ? 15 : n === 2 ? 18 : 14, n >= 3 ? 2 : n === 2 ? 21 : 18, 8, wave)
  },
  // Medvědi – zimoviště: skalní masiv s jeskyní, srub z klád, stojící kameny; u největšího více jeskyní a strážní balvan.
  morv: (n, wave) => (c) => {
    const rock = (x, yb, w, h) => { c.poly([x, yb, x + 2, yb - h + 3, x + w / 2, yb - h, x + w - 3, yb - h + 2, x + w, yb], "u"); c.poly([x + w / 2, yb - h, x + w - 3, yb - h + 2, x + w, yb, x + w / 2 + 2, yb], "t"); c.line(x + 3, yb - h + 4, x + w / 2 - 1, yb - h + 1, "W"); c.px(x + 4, yb - 3, "T") }
    const cave = (cx, yb, r) => { kDome(c, cx, yb, r, r + 1, "E", "E"); c.px(cx - r, yb - r, "W"); c.px(cx + r, yb - 1, "T") }
    rock(n === 1 ? 5 : 2, 42, n === 1 ? 20 : 26, n === 1 ? 16 : n === 2 ? 22 : 28)
    cave(n === 1 ? 15 : 15, 42, n === 1 ? 4 : 5)
    if (n >= 2) { c.rect(1, 37, 9, 6, "l"); c.rect(8, 37, 2, 6, "b"); for (const y of [39, 41]) c.hline(1, y, 9, "B"); c.poly([0, 37, 5, 32, 11, 37], "N"); c.poly([5, 32, 11, 37, 6, 37], "M"); c.px(4, 40, "E"); c.px(4, 41, "E") }
    if (n >= 3) { cave(9, 30, 3); cave(21, 31, 3); c.rect(24, 37, 3, 6, "W"); c.vline(26, 37, 6, "u"); c.px(25, 36, "w"); c.hline(13, 27, 5, "N") }
    c.px(n === 1 ? 9 : 20, n === 1 ? 31 : 28, "w"); c.px(n === 1 ? 10 : 21, n === 1 ? 30 : 27, "w")
    banner(c, 15, n === 1 ? 17 : n === 2 ? 11 : 5, 8, wave)
  },
  // Sovy – hnízdo: vysoký dutý strom s kulatými okny a plošinami hnízd, lucerny; u největšího knihovní věž v koruně.
  lume: (n, wave) => (c) => {
    const h = n === 1 ? 20 : n === 2 ? 26 : 32
    c.rect(12, 43 - h, 7, h, "b"); c.vline(12, 43 - h, h, "l"); c.rect(17, 43 - h, 2, h, "B"); c.poly([9, 43, 12, 38, 12, 43], "b"); c.poly([19, 38, 22, 43, 19, 43], "B")
    for (let y = 43 - h + 4; y < 40; y += 6) { c.circ(15, y, 1, "E"); c.px(15, y, "y") }
    c.rect(14, 39, 3, 4, "E"); c.px(15, 38, "E")
    const nest = (x, y, w) => { c.hline(x, y, w, "l"); c.hline(x + 1, y + 1, w - 2, "b"); c.px(x, y - 1, "L"); c.px(x + w - 1, y - 1, "L"); c.px(x + (w >> 1), y - 1, "w") }
    nest(5, 43 - h + 9, 7); if (n >= 2) nest(19, 43 - h + 14, 7); if (n >= 3) nest(4, 43 - h + 20, 8)
    c.ellipse(15, 43 - h, n === 1 ? 8 : 10, n === 1 ? 5 : 6, "G"); c.ellipse(14, 43 - h - 1, n === 1 ? 6 : 8, n === 1 ? 3 : 4, "g"); c.px(11, 43 - h - 2, "m")
    if (n >= 3) { c.rect(13, 43 - h - 8, 5, 7, "z"); c.rect(16, 43 - h - 8, 2, 7, "s"); c.poly([11, 43 - h - 8, 15, 43 - h - 13, 20, 43 - h - 8], "N"); c.poly([15, 43 - h - 13, 20, 43 - h - 8, 16, 43 - h - 8], "M"); c.px(15, 43 - h - 5, "y") }
    for (const [x, y] of n === 1 ? [[9, 36]] : [[8, 34], [22, 37]]) { c.vline(x, y - 3, 3, "T"); c.px(x, y, "y"); c.px(x, y + 1, "a") }
    banner(c, n >= 3 ? 21 : 20, n >= 3 ? 10 : 43 - h - 6, 7, wave)
  },
}
for (const [kin, art] of Object.entries(KCITY)) for (let i = 1; i <= 3; i++) for (const wave of [0, 1]) {
  const o = `_o_kcity_${kin}_${i}${wave ? "_f" : ""}`
  sprite(o, { w: 30, h: 46, outline: "k" }, art(i, wave))
  sprite(`kcity_${kin}_${i}${wave ? "_f" : ""}`, { w: 32, h: 48 }, ellipse(16, 43, 13 + (i > 1 ? 1 : 0), 3, SHADOW), stamp(o, 0, 0))
}
