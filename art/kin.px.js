// ---------------------------------------------------------------- zvířecí svět: sídla druhů (30x46 + obrys, ve hře 32x48)
// Každý druh staví po svém: bobři hradiště z klád na vodě, jezevci sklepení v kopci, vydry kotviště na kůlech,
// lišky nořiště pod kořeny, vlci ležení ze stanů, křečci skladiště se sily, medvědi zimoviště ve skále, sovy hnízdo ve stromě.
// `n` = velikost 1–3, `wave` = snímek s prohnutým praporem. Barvy druhu (N/M) dosadí hra za běhu jako u měst.
const kWater = (c, x, y, w, h) => { c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, "i"); c.hline(x + 3, y + 1, w - 7, "I"); c.px(x + 5, y + h - 2, "v"); c.px(x + w - 6, y + 2, "v") }
const kLogs = (c, x, y, w, h) => { for (let i = 0; i < w; i += 2) { c.vline(x + i, y, h, "l"); c.vline(x + i + 1, y, h, "b"); c.px(x + i, y - 1, "L"); c.px(x + i, y, "L") } c.hline(x, y + h - 1, w, "B") }
const kDome = (c, cx, yb, rx, ry, a, b) => { c.clip((x, y) => y <= yb, () => { c.ellipse(cx, yb, rx, ry, a); c.clip((x) => x > cx + 1, () => c.ellipse(cx, yb, rx, ry, b)) }) }

// Zimní podoba sídel (`wkcity_…`, třetí parametr `win`): led místo vody, sníh na střechách, kupách a skalách, holé stromy.
// Zamrzlá tůň: sklovitý modrošedý led jako na pobřeží (src/view/ground.ts), tmavší lem a pár prasklin. Kreslí se POD sídlo
// bez obrysu (viz KICE dole), aby na sněhu neležela jako nalepený kotouč.
const kIce = (c, x, y, w, h) => { c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, "#6485b0"); c.ellipse(x + w / 2, y + h / 2, w / 2 - 1, h / 2 - 1, "#9dbbda"); c.hline(x + 5, y + 2, w - 12, "#b4cde6"); c.line(x + 5, y + h - 3, x + 10, y + h - 2, "#6485b0"); c.line(x + w - 10, y + 3, x + w - 6, y + 4, "#6485b0"); c.hline(x + w - 9, y + h - 3, 4, "#eef4fc"); c.hline(x + 3, y + 4, 3, "#eef4fc") }
const KICE = { aur: [0, 36, 30, 9], thal: [0, 34, 30, 11] }
const kSnowCap = (c, cx, yb, rx, ry, f = 0.5) => { c.clip((x, y) => y <= yb - ry * f, () => { c.ellipse(cx, yb, rx, ry, "w"); c.clip((x) => x > cx + 1, () => c.ellipse(cx, yb, rx, ry, "W")) }) }
// sníh na sedlové či stanové střeše: silnější na návětrné (levé) straně, tenký stín vpravo
const kSnowRoof = (c, xl, yl, xt, yt, xr, yr) => { xl = Math.round(xl); yl = Math.round(yl); xt = Math.round(xt); yt = Math.round(yt); xr = Math.round(xr); yr = Math.round(yr); c.line(xl, yl, xt, yt, "w"); c.line(xl + 1, yl, xt, yt + 1, "w"); c.line(xt + 1, yt + 1, xr, yr, "W") }
// holá koruna: větve z vrcholu kmene, na každé hrst sněhu
const kBare = (c, x, yt, r) => {
  // pět větví do vějíře; postranní vyrůstají níž, ať mezi nimi zůstane vzduch a koruna není černý chuchvalec
  for (const [dx, dy, from] of [[-r - 1, -r * 0.35, 2], [r + 1, -r * 0.45, 2], [-r * 0.6, -r * 1.15, 0], [r * 0.6, -r * 1.2, 0], [0, -r * 1.5, 0]]) {
    const ex = Math.round(x + dx), ey = Math.round(yt + dy)
    c.line(x, yt + from, ex, ey, "b")
    c.px(ex, ey, "w"); if (dx) c.px(ex + (dx < 0 ? 1 : -1), ey - (Math.abs(dx) > r ? 1 : 0), "W")
  }
}

const KCITY = {
  // Bobři – hradiště: kupy klád a větví na vodě, palisáda, u největšího věž.
  aur: (n, wave, win) => (c) => {
    if (!win) kWater(c, 0, 36, 30, 9)
    const lodge = (cx, yb, r) => { kDome(c, cx, yb, r, r - 1, "l", "b"); for (let k = -r + 2; k < r - 1; k += 2) c.line(cx + k, yb - 1, cx + Math.round(k * 0.4), yb - r + 2, "B"); c.rect(cx - 1, yb - 3, 3, 3, "E"); c.px(cx - r + 2, yb - 2, "L") }
    if (n >= 2) lodge(8, 37, 6)
    if (n >= 3) { lodge(23, 36, 6); c.rect(12, 14, 7, 20, "l"); c.rect(17, 14, 2, 20, "b"); for (const y of [17, 21, 25, 29]) c.hline(12, y, 7, "B"); c.poly([10, 14, 15, 8, 21, 14], "N"); c.poly([15, 8, 21, 14, 16, 14], "M"); c.px(15, 19, "E"); c.px(15, 24, "E") }
    lodge(n >= 3 ? 15 : n === 2 ? 20 : 14, 40, n === 1 ? 8 : 7)
    if (n >= 2) { kLogs(c, 1, 38, 8, 5); kLogs(c, 22, 39, 7, 4) }
    if (win) {
      // čepice jen na temeni: pod ní musí zůstat vidět tmavé klády, jinak je hradiště bílé na bílém
      if (n >= 2) kSnowCap(c, 8, 37, 6, 5, 0.7)
      if (n >= 3) { kSnowCap(c, 23, 36, 6, 5, 0.7); kSnowRoof(c, 10, 14, 15, 8, 21, 14) }
      kSnowCap(c, n >= 3 ? 15 : n === 2 ? 20 : 14, 40, n === 1 ? 8 : 7, n === 1 ? 7 : 6, 0.7)
      if (n >= 2) { c.hline(1, 37, 8, "w"); c.hline(22, 38, 7, "w") }
    }
    banner(c, n >= 3 ? 15 : 14, n >= 3 ? 1 : n === 2 ? 22 : 24, n >= 3 ? 7 : 10, wave)
  },
  // Jezevci – sklepení: travnatý pahorek s kulatými dvířky v kameni, komíny, u největšího kamenná hláska.
  khar: (n, wave, win) => (c) => {
    const hill = (cx, yb, rx, ry) => {
      if (!win) { kDome(c, cx, yb, rx, ry, "g", "G"); c.hline(cx - rx + 2, yb, rx * 2 - 3, "H"); c.px(cx - 3, yb - ry + 2, "h"); c.px(cx - 5, yb - ry + 4, "m"); return }
      // zimní pahorek: tmavý zmrzlý drn a na temeni sněhová čepice – bílá kupa by na sněhu zmizela
      kDome(c, cx, yb, rx, ry, "b", "B"); c.hline(cx - rx + 2, yb, rx * 2 - 3, "E"); kSnowCap(c, cx, yb, rx, ry, 0.66); c.px(cx - rx + 3, yb - 2, "l"); c.px(cx + rx - 4, yb - 3, "E")
    }
    const door = (x, y) => { c.circ(x, y, 2, "u"); c.rect(x - 1, y - 1, 3, 3, "E"); c.px(x - 2, y - 2, "W"); c.px(x + 1, y, "y") }
    hill(15, 42, n === 1 ? 10 : 14, n === 1 ? 9 : n === 2 ? 12 : 15)
    if (n >= 2) hill(6, 43, 6, 7)
    door(15, 39); if (n >= 2) { door(7, 40); door(23, 39) } if (n >= 3) { door(11, 33); door(20, 33) }
    c.rect(19, n === 1 ? 31 : n === 2 ? 28 : 25, 2, 4, "t"); c.px(19, n === 1 ? 29 : n === 2 ? 26 : 23, "W"); c.px(20, n === 1 ? 27 : n === 2 ? 24 : 21, "w")
    if (n >= 3) { c.rect(12, 14, 6, 14, "u"); c.vline(12, 14, 14, "W"); c.rect(16, 14, 2, 14, "t"); for (let x = 12; x < 18; x += 2) c.px(x, 13, "W"); c.px(14, 18, "E"); c.px(14, 19, "E"); c.hline(11, 14, 8, "N"); if (win) c.hline(12, 12, 6, "w") }
    banner(c, n >= 3 ? 14 : 12, n >= 3 ? 5 : n === 2 ? 20 : 24, n >= 3 ? 8 : 9, wave)
  },
  // Vydry – kotviště: chýše s rákosovou střechou na kůlech nad vodou, lávky a loďka.
  thal: (n, wave, win) => (c) => {
    if (!win) kWater(c, 0, 34, 30, 11)
    const hut = (x, yb, w) => { c.rect(x, yb, w, 2, "L"); c.hline(x, yb + 1, w, "l"); for (const px of [x + 1, x + w - 2]) c.vline(px, yb + 2, 4, "b"); c.rect(x + 1, yb - 4, w - 2, 4, "z"); c.rect(x + w - 3, yb - 4, 2, 4, "s"); c.px(x + (w >> 1), yb - 2, "E"); c.px(x + (w >> 1), yb - 1, "E"); c.poly([x - 1, yb - 4, x + w / 2, yb - 9, x + w, yb - 4], "N"); c.poly([x + w / 2, yb - 9, x + w, yb - 4, x + w / 2 + 1, yb - 4], "M") }
    if (n >= 2) hut(1, 34, 9)
    if (n >= 3) { hut(20, 33, 9); c.rect(12, 18, 6, 14, "z"); c.rect(16, 18, 2, 14, "s"); c.poly([10, 18, 15, 11, 20, 18], "N"); c.poly([15, 11, 20, 18, 16, 18], "M"); c.px(14, 22, "E"); c.px(14, 27, "E"); for (const px of [12, 17]) c.vline(px, 32, 6, "b") }
    hut(n === 1 ? 10 : n === 2 ? 15 : 10, n === 3 ? 39 : 37, 10)
    if (win) {
      const roof = (x, yb, w) => { kSnowRoof(c, x - 1, yb - 4, x + w / 2, yb - 9, x + w, yb - 4); c.px(x, yb - 1, "w"); c.px(x + w - 1, yb - 1, "w") }
      if (n >= 2) roof(1, 34, 9)
      if (n >= 3) { roof(20, 33, 9); kSnowRoof(c, 10, 18, 15, 11, 20, 18) }
      roof(n === 1 ? 10 : n === 2 ? 15 : 10, n === 3 ? 39 : 37, 10)
    }
    c.hline(n === 1 ? 4 : 1, 41, 7, "l"); c.px(n === 1 ? 4 : 1, 42, "b"); c.px(n === 1 ? 10 : 7, 42, "b")
    c.rect(22, 42, 6, 2, "B"); c.hline(22, 42, 6, win ? "w" : "l"); c.px(21, 42, "B"); c.px(28, 42, "B")
    if (win) c.hline(n === 1 ? 4 : 1, 40, 7, "w")
    banner(c, n >= 3 ? 15 : n === 2 ? 20 : 15, n >= 3 ? 4 : n === 2 ? 20 : 20, 8, wave)
  },
  // Lišky – nořiště: starý strom s norou pod kořeny, kolem stany z kůry; u největšího strom-hláska.
  sylv: (n, wave, win) => (c) => {
    const tree = (x, yb, h, r) => {
      c.rect(x - 1, yb - h, 3, h, "b"); c.vline(x - 1, yb - h, h, "l"); c.px(x - 2, yb - 1, "b"); c.px(x + 2, yb - 1, "B")
      if (win) {
        // zimní strom nesmí zmizet mezi holým lesem: silný kmen, tmavá spleť větví s hnízdem a rozsvícené okénko
        c.rect(x - 2, yb - h + 2, 5, h - 2, "b"); c.vline(x - 2, yb - h + 2, h - 2, "l"); c.vline(x + 2, yb - h + 2, h - 2, "B")
        c.ellipse(x, yb - h - 1, r - 1, 3, "B"); c.ellipse(x + 1, yb - h, r - 2, 2, "E"); kBare(c, x, yb - h - 2, r - 1); c.hline(x - r + 3, yb - h - 4, r, "w"); c.hline(x, yb - h - 4, r - 3, "W")
        c.px(x, yb - Math.round(h / 2), "y"); c.px(x, yb - Math.round(h / 2) - 1, "x"); return
      }
      c.ellipse(x, yb - h - r + 2, r + 1, r, "G"); c.ellipse(x - 1, yb - h - r + 1, r - 1, r - 2, "g"); c.px(x - 2, yb - h - r, "m")
    }
    const den = (cx, yb, rx) => { kDome(c, cx, yb, rx, rx - 2, "b", "B"); if (win) kSnowCap(c, cx, yb, rx, rx - 2, 0.75); else { c.hline(cx - rx + 2, yb - rx + 3, 3, "g"); c.px(cx + 2, yb - rx + 3, "G") } c.rect(cx - 1, yb - 3, 3, 3, "E") }
    const tent = (x, yb) => { c.poly([x, yb, x + 3, yb - 6, x + 7, yb], "N"); c.poly([x + 3, yb - 6, x + 7, yb, x + 4, yb], "M"); c.px(x + 3, yb - 1, "E"); c.px(x + 3, yb - 2, "E"); if (win) { c.line(x + 1, yb - 2, x + 3, yb - 6, "w"); c.px(x + 4, yb - 5, "W") } }
    tree(15, 36, n === 1 ? 10 : n === 2 ? 13 : 17, n === 1 ? 6 : 7)
    if (n >= 2) { tree(5, 38, 8, 5); tent(20, 41) }
    if (n >= 3) { tree(25, 37, 9, 5); tent(1, 43); c.rect(13, 22, 5, 3, "l"); c.hline(13, 22, 5, "L"); c.px(15, 23, "y") }
    den(15, 42, n === 1 ? 6 : 7)
    banner(c, n >= 2 ? 21 : 22, n >= 3 ? 22 : 26, 8, wave)
  },
  // Vlci – ležení: kožené stany s pruhem v barvě smečky, ohniště, kůl s lebkou; u největšího palisáda z kůlů.
  tark: (n, wave, win) => (c) => {
    const tent = (x, yb, w, h) => { c.poly([x, yb, x + w / 2, yb - h, x + w, yb], "s"); c.poly([x + w / 2, yb - h, x + w, yb, x + w / 2 + 1, yb], "S"); c.line(x + 2, yb - 2, x + w - 2, yb - 2, "N"); c.px(x + w - 3, yb - 2, "M"); c.poly([x + w / 2 - 1, yb, x + w / 2, yb - 4, x + w / 2 + 1, yb], "E"); c.px(x + Math.round(w / 2), yb - h - 1, "b"); c.px(x + Math.round(w / 2) - 1, yb - h - 2, "b"); c.px(x + Math.round(w / 2) + 1, yb - h - 2, "b") }
    if (n >= 2) tent(0, 38, 13, 12)
    if (n >= 3) { tent(17, 37, 13, 12); tent(7, 32, 15, 17) }
    tent(n === 1 ? 7 : n === 2 ? 12 : 2, n === 3 ? 43 : 42, n === 1 ? 15 : 14, n === 1 ? 14 : 12)
    c.px(n === 3 ? 19 : 6, 42, "a"); c.px(n === 3 ? 20 : 7, 41, "y"); c.px(n === 3 ? 20 : 7, 42, "r"); c.px(n === 3 ? 21 : 8, 42, "a"); c.hline(n === 3 ? 18 : 5, 43, 5, "T")
    c.vline(25, 30, 12, "b"); c.rect(24, 28, 3, 2, "w"); c.px(25, 30, "W")
    if (n >= 3) for (let x = 0; x < 30; x += 3) { if (x > 11 && x < 18) continue; c.vline(x, 40, 5, "b"); c.px(x, 39, win ? "w" : "l") }
    if (win) {
      const cap = (x, yb, w, h) => kSnowRoof(c, x + w * 0.22, yb - h * 0.45, x + w / 2, yb - h, x + w * 0.8, yb - h * 0.4)
      if (n >= 2) cap(0, 38, 13, 12)
      if (n >= 3) { cap(17, 37, 13, 12); cap(7, 32, 15, 17) }
      cap(n === 1 ? 7 : n === 2 ? 12 : 2, n === 3 ? 43 : 42, n === 1 ? 15 : 14, n === 1 ? 14 : 12)
      c.hline(24, 27, 3, "w")
    }
    banner(c, n >= 3 ? 15 : n === 2 ? 20 : 15, n >= 3 ? 9 : n === 2 ? 22 : 21, 8, wave)
  },
  // Křečci – skladiště: kulatá sila se slaměnou čepicí, pytle a snopy; u největšího velká sýpka s vlaječkou.
  zahi: (n, wave, win) => (c) => {
    // v zimě mají sila tmavší okr: krémová by na sněhu plání zmizela
    const silo = (x, yb, w, h) => { c.rect(x, yb - h, w, h, win ? "S" : "z"); c.rect(x + w - 2, yb - h, 2, h, win ? "Z" : "s"); c.hline(x, yb - 1, w, win ? "b" : "S"); c.hline(x, yb - h + 2, w, "N"); c.px(x + w - 1, yb - h + 2, "M"); c.px(x + (w >> 1), yb - 2, "E"); c.px(x + (w >> 1), yb - 3, "E"); c.poly([x - 1, yb - h, x + w / 2, yb - h - 5, x + w, yb - h], "y"); c.poly([x + w / 2, yb - h - 5, x + w, yb - h, x + w / 2 + 1, yb - h], "Y"); c.px(x + (w >> 1), yb - h - 6, "x") }
    const sack = (x, y) => { c.rect(x, y, 3, 3, "L"); c.px(x + 1, y - 1, "l"); c.px(x + 2, y + 2, "l") }
    if (n >= 2) silo(2, 36, 7, 9)
    if (n >= 3) { silo(21, 35, 7, 10); silo(10, 30, 10, 15) }
    silo(n === 1 ? 10 : n === 2 ? 14 : 5, n === 3 ? 43 : 41, n === 1 ? 9 : 8, n === 1 ? 10 : 8)
    sack(n === 3 ? 16 : 3, 40); sack(n === 3 ? 20 : 6, 41); if (n >= 2) sack(24, 41)
    for (const x of n === 1 ? [22, 25] : [1]) { c.vline(x, 38, 5, "Y"); c.px(x - 1, 39, "y"); c.px(x + 1, 40, "y"); c.px(x, 37, win ? "w" : "x") }
    if (win) {
      // slaměné čepice sil pod sněhem, ze kterého kouká jen okraj došků
      const cap = (x, yb, w, h) => { c.poly([x - 1, yb - h - 1, x + w / 2, yb - h - 5, x + w, yb - h - 1], "w"); c.poly([x + w / 2 + 1, yb - h - 4, x + w, yb - h - 1, x + w / 2 + 2, yb - h - 1], "W") }
      if (n >= 2) cap(2, 36, 7, 9)
      if (n >= 3) { cap(21, 35, 7, 10); cap(10, 30, 10, 15) }
      cap(n === 1 ? 10 : n === 2 ? 14 : 5, n === 3 ? 43 : 41, n === 1 ? 9 : 8, n === 1 ? 10 : 8)
      for (const [x, y] of [[n === 3 ? 16 : 3, 40], [n === 3 ? 20 : 6, 41]].concat(n >= 2 ? [[24, 41]] : [])) c.px(x + 1, y - 1, "w")
    }
    banner(c, n >= 3 ? 15 : n === 2 ? 18 : 14, n >= 3 ? 2 : n === 2 ? 21 : 18, 8, wave)
  },
  // Medvědi – zimoviště: skalní masiv s jeskyní, srub z klád, stojící kameny; u největšího více jeskyní a strážní balvan.
  morv: (n, wave, win) => (c) => {
    const [ra, rb, rc] = win ? ["t", "T", "u"] : ["u", "t", "W"]      // v zimě skála o stupeň tmavší, ať pod sněhem nesplyne se zemí
    const rock = (x, yb, w, h) => { c.poly([x, yb, x + 2, yb - h + 3, x + w / 2, yb - h, x + w - 3, yb - h + 2, x + w, yb], ra); c.poly([x + w / 2, yb - h, x + w - 3, yb - h + 2, x + w, yb, x + w / 2 + 2, yb], rb); c.line(x + 3, yb - h + 4, x + w / 2 - 1, yb - h + 1, rc); c.px(x + 4, yb - 3, "T") }
    const cave = (cx, yb, r) => { kDome(c, cx, yb, r, r + 1, "E", "E"); c.px(cx - r, yb - r, "W"); c.px(cx + r, yb - 1, "T") }
    rock(n === 1 ? 5 : 2, 42, n === 1 ? 20 : 26, n === 1 ? 16 : n === 2 ? 22 : 28)
    cave(n === 1 ? 15 : 15, 42, n === 1 ? 4 : 5)
    if (n >= 2) { c.rect(1, 37, 9, 6, "l"); c.rect(8, 37, 2, 6, "b"); for (const y of [39, 41]) c.hline(1, y, 9, "B"); c.poly([0, 37, 5, 32, 11, 37], "N"); c.poly([5, 32, 11, 37, 6, 37], "M"); c.px(4, 40, "E"); c.px(4, 41, "E") }
    if (n >= 3) { cave(9, 30, 3); cave(21, 31, 3); c.rect(24, 37, 3, 6, "W"); c.vline(26, 37, 6, "u"); c.px(25, 36, "w"); c.hline(13, 27, 5, "N") }
    c.px(n === 1 ? 9 : 20, n === 1 ? 31 : 28, "w"); c.px(n === 1 ? 10 : 21, n === 1 ? 30 : 27, "w")
    if (win) {
      // sníh leží na temeni skály a ve stupních pod ním
      const x = n === 1 ? 5 : 2, w = n === 1 ? 20 : 26, h = n === 1 ? 16 : n === 2 ? 22 : 28, yb = 42
      c.poly([x + 2, yb - h + 3, x + w / 2, yb - h, x + w - 3, yb - h + 2, x + w - 4, yb - h + 5, x + w / 2 + 2, yb - h + 3, x + w / 2 - 2, yb - h + 5, x + 4, yb - h + 8], "w")
      c.poly([x + w / 2 + 2, yb - h + 1, x + w - 3, yb - h + 2, x + w - 4, yb - h + 5, x + w / 2 + 3, yb - h + 3], "W")
      c.hline(x + 1, yb, 5, "w"); c.hline(x + w - 6, yb, 5, "W"); c.px(x + 2, yb - 1, "w")
      if (n >= 2) kSnowRoof(c, 0, 37, 5, 32, 11, 37)
      if (n >= 3) c.px(25, 35, "w")
    }
    banner(c, 15, n === 1 ? 17 : n === 2 ? 11 : 5, 8, wave)
  },
  // Sovy – hnízdo: vysoký dutý strom s kulatými okny a plošinami hnízd, lucerny; u největšího knihovní věž v koruně.
  lume: (n, wave, win) => (c) => {
    const h = n === 1 ? 20 : n === 2 ? 26 : 32
    c.rect(12, 43 - h, 7, h, "b"); c.vline(12, 43 - h, h, "l"); c.rect(17, 43 - h, 2, h, "B"); c.poly([9, 43, 12, 38, 12, 43], "b"); c.poly([19, 38, 22, 43, 19, 43], "B")
    for (let y = 43 - h + 4; y < 40; y += 6) { c.circ(15, y, 1, "E"); c.px(15, y, "y") }
    c.rect(14, 39, 3, 4, "E"); c.px(15, 38, "E")
    const nest = (x, y, w) => { c.hline(x, y, w, "l"); c.hline(x + 1, y + 1, w - 2, "b"); c.px(x, y - 1, "L"); c.px(x + w - 1, y - 1, "L"); c.px(x + (w >> 1), y - 1, "w") }
    nest(5, 43 - h + 9, 7); if (n >= 2) nest(19, 43 - h + 14, 7); if (n >= 3) nest(4, 43 - h + 20, 8)
    if (win) { c.rect(11, 43 - h + 3, 9, h - 3, "b"); c.vline(11, 43 - h + 3, h - 3, "l"); c.rect(18, 43 - h + 3, 2, h - 3, "B"); for (let y = 43 - h + 4; y < 40; y += 6) { c.circ(15, y, 1, "E"); c.px(15, y, "y"); c.px(15, y - 1, "x") } c.rect(14, 39, 3, 4, "E")
      c.ellipse(15, 43 - h, n === 1 ? 7 : 9, 4, "B"); c.ellipse(16, 43 - h + 1, n === 1 ? 5 : 7, 3, "E"); kBare(c, 15, 43 - h - 1, n === 1 ? 6 : 7); c.hline(n === 1 ? 10 : 8, 43 - h - 4, n === 1 ? 8 : 11, "w"); c.hline(15, 43 - h - 3, n === 1 ? 5 : 7, "W"); c.hline(6, 43 - h + 8, 5, "w"); if (n >= 2) c.hline(20, 43 - h + 13, 5, "w"); if (n >= 3) c.hline(5, 43 - h + 19, 6, "w") }
    else { c.ellipse(15, 43 - h, n === 1 ? 8 : 10, n === 1 ? 5 : 6, "G"); c.ellipse(14, 43 - h - 1, n === 1 ? 6 : 8, n === 1 ? 3 : 4, "g"); c.px(11, 43 - h - 2, "m") }
    if (n >= 3) { c.rect(13, 43 - h - 8, 5, 7, "z"); c.rect(16, 43 - h - 8, 2, 7, "s"); c.poly([11, 43 - h - 8, 15, 43 - h - 13, 20, 43 - h - 8], "N"); c.poly([15, 43 - h - 13, 20, 43 - h - 8, 16, 43 - h - 8], "M"); c.px(15, 43 - h - 5, "y"); if (win) kSnowRoof(c, 11, 43 - h - 8, 15, 43 - h - 13, 20, 43 - h - 8) }
    for (const [x, y] of n === 1 ? [[9, 36]] : [[8, 34], [22, 37]]) { c.vline(x, y - 3, 3, "T"); c.px(x, y, "y"); c.px(x, y + 1, "a") }
    banner(c, n >= 3 ? 21 : 20, n >= 3 ? 10 : 43 - h - 6, 7, wave)
  },
  // Svobodné kmeny – veverčí osada: starý dubový pařez s dvířky a okénky, kulatá hnízda z větví na pahýlech, hromada žaludů,
  // žebřík a lávka; u největšího vysoký suchý kmen se strážním hnízdem pod stříškou.
  free: (n, wave, win) => (c) => {
    const stump = (x, yb, w, h) => {
      c.rect(x, yb - h, w, h, "b"); c.rect(x, yb - h, 2, h, "l"); c.rect(x + w - 3, yb - h, 3, h, "B")
      for (let k = 4; k < w - 4; k += 3) { c.vline(x + k, yb - h + 3, h - 6, "B"); c.px(x + k, yb - h + 4 + (k % 4), "b") }
      // kořeny do stran
      c.poly([x - 3, yb, x, yb - 5, x + 1, yb], "l"); c.poly([x + w - 1, yb - 5, x + w + 3, yb, x + w - 1, yb], "B"); c.px(x + (w >> 1) - 2, yb, "B")
      // seříznutý vrch s letokruhy (v zimě sněhová čepice)
      c.ellipse(x + w / 2, yb - h, w / 2, 2, win ? "w" : "L"); if (win) c.hline(x + (w >> 1), yb - h + 1, (w >> 1) - 1, "W"); else { c.hline(x + 3, yb - h, w - 6, "l"); c.px(x + (w >> 1), yb - h, "b") }
    }
    const door = (x, y) => { c.circ(x, y, 2, "L"); c.rect(x - 1, y - 1, 3, 4, "N"); c.vline(x + 1, y - 1, 4, "M"); c.px(x, y + 1, "y") }
    const win2 = (x, y) => { c.rect(x - 1, y - 1, 3, 3, "E"); c.px(x, y, "y"); c.px(x, y - 1, "x"); c.hline(x - 1, y + 2, 3, "L") }
    // kulaté hnízdo z větví na pahýlu
    const drey = (x, y, r, from) => {
      if (from) c.line(from[0], from[1], x, y + r - 1, "b")
      c.circ(x, y, r, "l"); c.clip((px, py) => px > x || py > y + 1, () => c.circ(x, y, r, "b")); c.px(x - r + 1, y - 1, "L"); c.px(x - 1, y - r + 1, "L")
      c.px(x - r, y + 1, "b"); c.px(x + r, y - r + 1, "l"); c.px(x + r + 1, y, "B")
      c.px(x, y, "E"); c.px(x, y + 1, "E"); c.px(x - 1, y + 1, "E")
      if (win) { c.hline(x - r + 1, y - r, r * 2 - 1, "w"); c.hline(x - r + 2, y - r - 1, r * 2 - 3, "w"); c.px(x + r - 1, y - r + 1, "W") }
      else { c.px(x - r - 1, y - r + 1, "g"); c.px(x - r, y - r, "G"); c.px(x + r, y - r, "g") }
    }
    // žalud: tmavá čepička, zlaté tělo se světlým leskem; hromada = dva dole, jeden nahoře
    const acorn = (x, y) => { c.hline(x, y - 2, 2, "B"); c.px(x, y - 1, "x"); c.px(x + 1, y - 1, "y"); c.px(x, y, "y"); c.px(x + 1, y, "Y") }
    const heap = (x, yb, k) => { acorn(x, yb); if (k > 1) { acorn(x + 3, yb); acorn(x + 1, yb - 3) } if (win) c.hline(x + (k > 1 ? 1 : 0), yb - (k > 1 ? 6 : 3), 2, "w") }
    const ladder = (x, yt, yb) => { c.vline(x, yt, yb - yt + 1, "L"); c.vline(x + 2, yt, yb - yt + 1, "l"); for (let y = yt + 1; y < yb; y += 2) c.px(x + 1, y, "L") }
    const sprig = (x, y) => { if (win) { c.px(x, y, "w"); return } c.ellipse(x, y, 2, 1, "G"); c.px(x - 1, y - 1, "g"); c.px(x, y - 1, "m") }
    if (n === 1) {
      stump(9, 43, 12, 13)
      door(15, 40); win2(12, 34); win2(18, 35)
      c.line(20, 33, 25, 28, "b"); drey(25, 25, 3); sprig(22, 29)
      heap(1, 43, 2)
      banner(c, 14, 19, 9, wave)
    } else if (n === 2) {
      stump(9, 43, 14, 17)
      // menší pařez vlevo s vlastními dvířky a lávka k velkému
      stump(1, 44, 6, 7); c.rect(3, 41, 2, 3, "E")
      c.hline(6, 35, 4, "L"); c.hline(6, 36, 4, "b"); c.px(7, 34, "l")
      door(16, 40); win2(13, 31); win2(19, 32); win2(16, 35)
      c.line(22, 30, 26, 25, "b"); drey(26, 22, 3); sprig(24, 27)
      c.line(9, 29, 5, 25, "b"); drey(4, 22, 3); sprig(7, 27)
      ladder(23, 37, 43); heap(25, 44, 1)
      banner(c, 15, 15, 9, wave)
    } else {
      // vysoký suchý kmen za pařezem: nahoře strážní hnízdo se stříškou v barvě kmene
      c.rect(14, 12, 4, 16, "b"); c.vline(14, 12, 16, "l"); c.vline(17, 12, 16, "B"); c.px(15, 17, "B"); c.px(16, 22, "B")
      stump(8, 43, 16, 17)
      stump(0, 44, 6, 8); c.rect(2, 40, 2, 4, "E")
      c.hline(5, 34, 4, "L"); c.hline(5, 35, 4, "b"); c.px(6, 33, "l"); c.px(8, 33, "l")
      door(16, 40); win2(12, 31); win2(20, 31); win2(16, 34); c.px(11, 37, "y"); c.px(21, 38, "y")
      c.line(17, 20, 24, 16, "b"); drey(25, 13, 3); sprig(22, 18)
      c.line(14, 22, 7, 19, "b"); drey(5, 16, 3); sprig(9, 21)
      // strážní hnízdo: plošina, zábradlí, stříška
      c.rect(11, 10, 10, 2, "l"); c.hline(11, 11, 10, "b"); c.px(11, 9, "L"); c.px(20, 9, "L"); c.px(14, 9, "L"); c.px(17, 9, "L"); c.rect(14, 6, 4, 4, "E"); c.px(15, 8, "y")
      c.poly([10, 6, 15.5, 1, 21, 6], "N"); c.poly([15.5, 1, 21, 6, 16, 6], "M")
      if (win) kSnowRoof(c, 10, 6, 15, 1, 21, 6)
      ladder(26, 35, 43); heap(7, 45, 1); heap(22, 45, 1)
      banner(c, 24, 2, 8, wave)
    }
  },
  // Krysáci – smetiště: hromady haraburdí s trčícími prkny, zahrabaným kolem a hrncem, nora, ze které svítí rudé oči,
  // rozbité bedny, kosti a stan ze záplatovaných hadrů; u největšího vratká hláska z prken a hadrová stříška.
  barb: (n, wave, win) => (c) => {
    const wheel = (x, y, r) => { c.ring(x, y, r, "B"); c.px(x, y, "t"); c.line(x - r + 1, y, x + r - 1, y, "b"); c.line(x, y - r + 1, x, y + r - 1, "b"); c.px(x - r + 1, y - r + 1, "l") }
    const plank = (x0, y0, x1, y1) => { c.line(x0, y0, x1, y1, "l"); c.line(x0 + 1, y0, x1 + 1, y1, "b"); c.px(x1, y1, "L") }
    const pot = (x, yb) => { c.rect(x, yb - 3, 4, 3, "T"); c.hline(x - 1, yb - 3, 6, "t"); c.px(x, yb - 2, "u"); c.px(x + 3, yb - 1, "r") }
    // hromada: špinavá hlína, z ní trčí prkno a kolo, po povrchu střepy, plechovky a kosti; dole nora s očima
    const heap = (cx, yb, rx, ry, hole, flip = 1) => {
      plank(cx - flip * Math.round(rx * 0.5), yb - Math.round(ry * 0.5), cx - flip * Math.round(rx * 0.9), yb - ry - 3)
      kDome(c, cx, yb, rx, ry, "b", "B"); c.hline(cx - rx + 2, yb, rx * 2 - 3, "E")
      wheel(cx + flip * Math.round(rx * 0.75), yb - Math.round(ry * 0.35), Math.max(2, Math.round(ry * 0.3)))
      // zubatý vršek: hroudy a odpadky přes obrys
      for (const fx of [-0.6, -0.15, 0.35]) { const x = Math.round(cx + fx * rx), y = yb - Math.round(Math.sqrt(1 - fx * fx) * ry); c.rect(x, y - 1, 2, 2, "l"); c.px(x + 1, y - 1, "L") }
      const junk = [[-0.55, 0.45, "t"], [-0.25, 0.7, "W"], [0.25, 0.5, "u"], [0.5, 0.25, "r"], [-0.45, 0.2, "L"], [0.05, 0.82, "T"], [0.6, 0.6, "W"], [-0.75, 0.1, "E"], [0.2, 0.25, "l"], [-0.05, 0.4, "E"], [0.4, 0.75, "l"]]
      for (const [fx, fy, k] of junk) { const x = Math.round(cx + fx * rx), y = Math.round(yb - fy * ry); if (y < yb - 1) c.px(x, y, k) }
      c.line(cx - Math.round(rx * 0.35), yb - Math.round(ry * 0.62), cx - Math.round(rx * 0.05), yb - Math.round(ry * 0.72), "w")   // kost
      if (win) kSnowCap(c, cx, yb, rx, ry, 0.45)
      if (hole) {
        kDome(c, cx, yb, 3, 3, "E", "E"); c.px(cx - 3, yb - 1, "l"); c.px(cx + 3, yb - 1, "B")
        c.px(cx - 1, yb - 2, "r"); c.px(cx + 1, yb - 2, "r"); c.px(cx - 1, yb - 3, "x")
      }
    }
    const crate = (x, yb, w, h) => {
      c.rect(x, yb - h, w, h, "l"); c.rect(x, yb - h, w, 1, "L"); c.rect(x + w - 1, yb - h, 1, h, "B"); c.hline(x, yb - 1, w, "B"); c.vline(x, yb - h, h, "b")
      c.line(x + 1, yb - 2, x + w - 2, yb - h + 1, "b")
      c.px(x + w - 1, yb - h, "_"); c.px(x + w - 2, yb - h, "_"); c.px(x + w - 1, yb - h + 1, "_")   // vyražený roh
      if (win) c.hline(x, yb - h - 1, w - 2, "w")
    }
    const bone = (x, y) => { c.hline(x, y, 4, "W"); c.px(x - 1, y - 1, "w"); c.px(x - 1, y + 1, "w"); c.px(x + 4, y - 1, "w"); c.px(x + 4, y + 1, "w") }
    // stan z hadrů přes dva klacky: barva rodu, záplaty z pytloviny a roztřepený okraj
    const rag = (x, yb, w, h) => {
      const top = Math.round(x + w * 0.45)
      c.line(top - 2, yb - h - 2, top + 1, yb - h + 1, "b"); c.line(top + 2, yb - h - 2, top - 1, yb - h + 1, "B")
      c.poly([x, yb, top, yb - h, x + w, yb], "N"); c.poly([top, yb - h, x + w, yb, top + 1, yb], "M")
      c.rect(Math.round(x + w * 0.2), yb - Math.round(h * 0.45), 3, 2, "s"); c.px(Math.round(x + w * 0.2) + 1, yb - Math.round(h * 0.45), "S")
      c.rect(Math.round(x + w * 0.62), yb - Math.round(h * 0.6), 2, 2, "t")
      c.line(Math.round(x + w * 0.3), yb - Math.round(h * 0.15), Math.round(x + w * 0.4), yb - Math.round(h * 0.75), "M")
      for (let k = 1; k < w; k += 3) c.px(x + k, yb - 1, "_")
      c.rect(top - 1, yb - 4, 3, 4, "E"); c.px(top, yb - 3, "r")
      if (win) kSnowRoof(c, x + w * 0.12, yb - h * 0.3, top, yb - h, x + w * 0.82, yb - h * 0.38)
    }
    if (n === 1) {
      crate(0, 43, 6, 6)
      heap(16, 43, 9, 9, true)
      bone(23, 44)
      banner(c, 17, 23, 10, wave)
    } else if (n === 2) {
      rag(0, 43, 13, 14)
      heap(19, 43, 9, 11, true, -1)
      crate(24, 45, 6, 5)
      bone(10, 45); pot(12, 45)
      banner(c, 20, 18, 10, wave)
    } else {
      // hláska: dva křivé kůly se zavětrováním, plošina z prken a hadrová stříška
      c.line(11, 33, 12, 13, "b"); c.line(19, 33, 18, 13, "B"); c.line(12, 27, 18, 20, "b"); c.line(12, 20, 18, 27, "B")
      c.rect(9, 12, 13, 2, "l"); c.hline(9, 13, 13, "b"); c.px(12, 12, "B"); c.px(17, 12, "L"); c.px(9, 11, "l"); c.px(21, 11, "b"); c.px(15, 11, "l")
      c.poly([9, 12, 15, 5, 22, 12], "N"); c.poly([15, 5, 22, 12, 16, 12], "M"); c.px(11, 11, "_"); c.px(20, 11, "_"); c.rect(12, 9, 3, 2, "s"); c.px(17, 8, "t")
      c.rect(14, 10, 2, 2, "E"); c.px(14, 10, "r"); c.px(15, 10, "r")
      if (win) kSnowRoof(c, 9, 12, 15, 5, 22, 12)
      heap(15, 43, 11, 10, true)
      heap(4, 45, 4, 5, false)
      rag(19, 45, 11, 11)
      crate(1, 38, 6, 5)
      bone(9, 45); pot(24, 34)
      banner(c, 15, 0, 6, wave)
    }
  },
}
for (const [kin, art] of Object.entries(KCITY)) for (let i = 1; i <= 3; i++) for (const wave of [0, 1]) for (const win of [0, 1]) {
  const pre = win ? "wkcity" : "kcity"
  const o = `_o_${pre}_${kin}_${i}${wave ? "_f" : ""}`
  sprite(o, { w: 30, h: 46, outline: "k" }, art(i, wave, win))
  sprite(`${pre}_${kin}_${i}${wave ? "_f" : ""}`, { w: 32, h: 48 }, ellipse(16, 43, 13 + (i > 1 ? 1 : 0), 3, SHADOW), ...(win && KICE[kin] ? [(c) => kIce(c, KICE[kin][0] + 1, KICE[kin][1] + 1, KICE[kin][2], KICE[kin][3])] : []), stamp(o, 0, 0))
}
