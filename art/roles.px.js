// ---------------------------------------------------------------- role jednotek zvířecího světa: siluety a odznaky
// Roli má prozradit už obrys postavy, ne jen výstroj. Tyhle pózy sdílejí všechny rody (těla jsou v units.px.js):
//  – rychlý útočník: čtyřnožec ve skoku s vlajícím pláštěm, vzpřímený na kozlu, sova střemhlav;
//  – střelec: čtyřnožec stojí na zadních a drží to, co hází (balvan, prak, kost, hroudu), nebo luk či kuši;
//  – bodce: hřbet plný ostnů, u vzpřímených štít s bodci;
//  – dobývání: široký stroj na kolech, zvíře ho tlačí; sova nese balvan v síti.
const kinLeg = (kin) => (kin === "sylv" || kin === "khar" ? ["2", "2"] : ["$", "!"])
const kinBelly = { sylv: "w", khar: "2", tark: "w", morv: "L" }
/** Hlava čtyřnožce posunutá na (x, y) levým horním rohem. */
const quadHead = (kin, pen, ox, oy) => {
  const q = QUAD[kin], x0 = kin === "morv" ? 12 : 13, r = kGrid(q.rows)
  for (let y = 0; y < 5; y++) for (let x = x0; x < 20; x++) { const c = r[5 + q.dy + y][x]; if (c !== ".") pen.p(ox + x - x0, oy + y, c) }
}
/** Čtyřnožec vztyčený na zadních. Hlava v řádcích 3–7 (x 10–16), trup 8–14, nohy 15–18. */
const quadRear = (kin) => {
  const g = kGrid([]), d = kPen(g), [a, b] = kinLeg(kin), big = kin === "morv" ? 1 : 0
  // ocas
  if (kin === "sylv") { d.line(6, 14, 3, 11, "$"); d.line(5, 14, 2, 11, "$"); d.v(2, 8, 11, "$"); d.v(3, 9, 12, "!"); d.v(2, 6, 7, "w"); d.p(3, 7, "w"); d.p(3, 8, "w") }
  if (kin === "tark") { d.line(6, 13, 4, 15, "$"); d.p(4, 14, "!") ; d.p(3, 15, "!") }
  if (kin === "khar") { d.p(6, 14, "$"); d.p(5, 14, "!") }
  // trup, břicho, nohy
  for (let y = 8; y <= 14; y++) { d.h(7 - big, 12 + big, y, "$"); d.p(7 - big, y, "!"); if (y > 9) d.h(11 + big, 12 + big, y, kinBelly[kin]) }
  d.h(8, 11, 8, "$"); d.h(8, 12, 14, "!")
  for (const x of [7, 11]) { d.v(x, 15, 18, a); d.v(x + 1, 15, 18, b); d.p(x + 2, 18, a) }
  quadHead(kin, d, kin === "morv" ? 9 : 10, 3)
  // vesta a šátek v barvě rodu
  for (let y = 9; y <= 12; y++) d.h(8 - big, 10, y, "N")
  d.h(8 - big, 10, 13, "M"); d.h(8, 12, 8, "N")
  return { g, d, arm: a }
}
/** Čtyřnožec ve skoku: `phase` 0 natažený, 1 skrčený. Vrací i řádek hřbetu `bk`. */
const quadLeap = (kin, phase) => {
  const q = QUAD[kin], src = kGrid(q.rows), g = kGrid([]), d = kPen(g), [a, b] = kinLeg(kin)
  const up = kin === "morv" ? 1 : kin === "khar" ? 3 : 2, belly = 13 + q.dy
  for (let y = 0; y <= belly; y++) for (let x = 0; x < 20; x++) if (src[y][x] !== "." && y - up >= 0) g[y - up][x] = src[y][x]
  const t = belly - up + 1, limb = (x0, x1, y1, c) => { d.line(x0, t - 1, x1, y1, c); d.line(x0 + 1, t - 1, x1 + 1, y1, c) }
  if (phase === 0) { limb(4, 0, t + 3, b); limb(5, 2, t + 4, a); limb(12, 16, t + 4, b); limb(13, 17, t + 2, a) }
  else { limb(4, 8, t + 2, b); limb(5, 10, t + 3, a); limb(12, 9, t + 3, b); limb(13, 11, t + 4, a) }
  d.p(1, 18, "S"); d.p(4, 18, "s"); d.p(3, 17, "s")
  return { g, d, bk: 9 + q.dy - up, hd: 5 + q.dy - up }
}
const quadCape = (d, bk) => { d.v(12, bk, bk + 3, "N"); d.p(12, bk + 4, "M"); d.h(8, 12, bk - 1, "N"); d.h(5, 10, bk - 2, "N"); d.h(2, 7, bk - 3, "N"); d.h(0, 3, bk - 4, "M"); d.h(7, 11, bk, "M"); d.h(4, 6, bk - 1, "M") }
const quadFast = (kin, type, phase = 0) => {
  const { g, d, bk, hd } = quadLeap(kin, phase)
  if (type === "knight") { d.h(4, 12, bk, "W"); for (const y of [bk + 1, bk + 2]) d.h(4, 12, y, "u"); d.h(4, 12, bk + 3, "t"); d.p(6, bk + 1, "W"); d.p(10, bk + 1, "W"); d.h(7, 9, bk + 2, "N") }
  quadCape(d, bk)
  if (type === "knight") { d.h(13, 16, hd + 1, "W"); d.h(13, 14, hd + 2, "u"); d.v(15, Math.max(0, hd - 2), hd, "N"); d.v(14, Math.max(0, hd - 1), hd, "M"); d.v(13, hd, hd, "N") }
  if (type === "raider") { for (const x of [5, 8, 10]) d.p(x, bk + 2, "w"); d.p(15, hd, "N"); d.p(14, hd, "w") }
  return joinRows(g)
}
/** Luk v pravé ruce se založeným šípem; `y` je řádek šípu. */
const kBow = (d, y, x0) => { d.line(16, y - 5, 18, y - 2, "b"); d.v(18, y - 2, y + 2, "b"); d.line(18, y + 2, 16, y + 5, "b"); d.v(16, y - 4, y + 4, "w"); d.h(x0, 18, y, "L"); d.p(19, y, "W"); d.p(19, y - 1, "u") }
const kCrossbow = (d, y, x0, bone) => { const [st, dk, bw] = bone ? ["w", "u", "W"] : ["b", "B", "l"]; d.h(x0, 18, y, st); d.h(x0, 16, y + 1, dk); d.v(17, y - 4, y + 4, bw); d.p(16, y - 4, bw); d.p(16, y + 4, bw); d.line(16, y - 3, 14, y, "w"); d.line(16, y + 3, 14, y, "w"); d.p(19, y, "W") }
// Vrhací výzbroj zvířecích střelců: co mají v tlapě, to při střelbě letí (střely `fx_*` v overlays.px.js, výběr v src/view/shots.ts).
/** Obrázek z řádků do mřížky; tečka je průhledná. */
const kStamp = (d, x, y, rows) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ".") d.p(x + i, y + j, c) }))
const AMMO = {
  boulder: ["..tuut.", ".uWWuut", "uWwWuut", "uuWuutT", "tuuutTT", ".tTTTT."],
  rock: [".uu.", "uWut", "uutT", ".tT."],
  pebble: ["uW", "tu"],
  bone: ["ww..ww", "wWwwWw", ".uwwu.", "wWuuWw", "ww..ww"],
  clod: [".GgG.", "lbblb", "bBbbB", ".BBB."],
  acorn: ["BbB", "YyY", ".Y."],
  nut: ["BBB", "lLl", ".l."],
  shell: [".xLx.", "xLxLx", "LxLxL", ".lLl."],
}
/** Prak na holi: hůl v tlapce šikmo vzhůru, na konci šňůra a v kapse náboj. */
const kStaffSling = (d, ammo, arm) => {
  d.line(12, 13, 16, 3, "b"); d.line(13, 13, 17, 3, "l"); d.p(12, 11, arm); d.p(13, 11, arm)
  d.p(17, 2, "b"); d.p(18, 2, "L"); d.p(19, 3, "L")
  const a = AMMO[ammo]; kStamp(d, 20 - a[0].length, 4, a)
}
/** Čtyřnožec napřahuje tlapu za hlavu; `item` drží nad zády. */
const quadWindup = (d, arm, item, ix, iy) => {
  d.line(10, 10, 8, 6, arm); d.line(9, 10, 7, 6, arm); d.p(7, 5, arm); d.p(8, 5, arm)
  kStamp(d, ix, iy, AMMO[item])
}
const quadShooter = (kin, type) => {
  const { g, d, arm } = quadRear(kin)
  const helm = () => { d.h(10, 14, 3, "u"); d.h(9, 15, 4, "t"); d.h(11, 13, 2, "W") }
  if (type === "crossbow") {
    helm()
    if (kin === "sylv") kStaffSling(d, "acorn", arm)                   // Vrhač žaludů
    else if (kin === "khar") kStaffSling(d, "rock", arm)               // Vrhač kamení
    else if (kin === "morv") kStaffSling(d, "rock", arm)               // Skalomet
    else { d.line(11, 10, 13, 12, arm); kCrossbow(d, 12, 12, kin === "tark") }   // vlčí Kostěný střelec: kuše z kosti
    return joinRows(g)
  }
  if (type === "archer" && kin === "morv") {
    // Balvanář: balvan zvednutý oběma tlapami za hlavu, u nohou další kameny
    d.line(9, 10, 6, 6, arm); d.line(10, 10, 7, 6, arm); d.line(14, 9, 9, 5, arm)
    kStamp(d, 1, 0, AMMO.boulder)
    kStamp(d, 15, 17, AMMO.pebble); d.p(18, 18, "t"); d.p(17, 18, "u")
    return joinRows(g)
  }
  if (type === "archer" && kin === "sylv") {
    // Prakovník: prak roztočený nad hlavou, kámen v kapse, za ním stopa pohybu
    d.line(9, 10, 7, 5, arm); d.line(10, 10, 8, 5, arm); d.p(7, 4, arm)
    d.line(7, 3, 5, 1, "B"); d.p(8, 3, "B"); d.p(9, 2, "B")
    kStamp(d, 3, 0, ["bb", "uW"]); d.p(10, 1, "b"); d.p(11, 1, "u")
    for (const [x, y] of [[13, 0], [15, 0], [17, 1], [18, 2]]) d.p(x, y, "w")
    return joinRows(g)
  }
  if (type === "archer" && kin === "tark") { quadWindup(d, arm, "bone", 2, 0); for (const y of [9, 11, 13]) { d.p(5, y, "w"); d.p(4, y - 1, "w") } return joinRows(g) }   // Vrhač kostí, kosti v brašně
  if (type === "archer" && kin === "khar") { quadWindup(d, arm, "clod", 3, 1); return joinRows(g) }   // Vrhač hrud
  d.v(5, 8, 11, "l"); d.v(6, 8, 11, "b"); d.p(5, 7, "w"); d.p(4, 6, "w"); d.p(6, 7, "w")   // toulec na zádech
  d.line(11, 10, 15, 11, arm); kBow(d, 11, 12)
  if (type === "hunter") { d.p(12, 2, "N"); d.p(11, 1, "N"); d.p(10, 1, "M") }
  return joinRows(g)
}
/** Čtyřnožec s čenichem u země (průzkum): hlava o čtyři řádky níž, šátek a pírko. */
const quadScout = (kin) => {
  const q = QUAD[kin], g = kGrid(q.rows), d = kPen(g), dy = q.dy, x0 = kin === "morv" ? 12 : 13
  for (let y = 0; y < 9 + dy; y++) for (let x = x0; x < 20; x++) g[y][x] = "."
  for (let x = kin === "morv" ? 16 : 15; x < 20; x++) for (let y = 9 + dy; y < 13 + dy; y++) g[y][x] = "."
  for (let y = 9; y <= 12; y++) d.h(12, 14, y + dy, kin === "khar" ? "$" : "$")
  d.v(11, 9 + dy, 12 + dy, "N"); d.v(12, 9 + dy, 13 + dy, "N"); d.p(10, 9 + dy, "M"); d.h(8, 10, 8 + dy, "N"); d.p(7, 7 + dy, "M")
  quadHead(kin, d, 13, 10 + dy)
  // pírko za uchem: vyrůstá z hlavy mezi ušima a sklání se dozadu (dřív trčelo ze hřbetu)
  // Pírko: tenký brk sedí mezi ušima přímo na temeni, praporek je dva body široký (bílý, zezadu stínovaný), sklání se dozadu
  // a končí černou špičkou. Bílé proto, aby nesplynulo se šátkem v barvě rodu hned vedle.
  d.p(15, 10 + dy, "w"); d.p(15, 9 + dy, "w")
  for (const [x, y] of [[14, 8], [13, 7], [12, 6]]) { d.p(x, y + dy, "w"); d.p(x + 1, y + dy, "W") }
  d.p(12, 5 + dy, "2"); d.p(11, 4 + dy, "2")
  return joinRows(g)
}
/** Ostny na hřbetě a na hrudi (bodce). */
const quadSpikes = (d, big) => {
  for (const [x, x1, y1] of [[4, 1, 5], [6, 4, 3], [8, 7, 2], [10, 10, 2], [12, 12, 3]]) { const top = y1 + (big ? 1 : 0); d.line(x, 8, x1, top, "W"); d.line(x + 1, 8, x1 + 1, top + 1, "t"); d.p(x1, top, "w") }
  d.h(16, 19, 11, "W"); d.p(19, 11, "w"); d.h(15, 18, 13, "u"); d.p(18, 13, "w"); d.v(14, 10, 14, "t")
}
/** Těžká pěchota: kulatý štít na boku a vysoký hřeben; `full` = celý krunýř až po nohy. */
const quadHeavy = (d, full, plate, helm) => {
  if (full) { plate(); for (const x of [4, 6, 12, 14]) d.v(x, 14, 16, "u"); d.h(13, 16, 11, "W"); d.h(13, 15, 12, "u"); d.p(4, 8, "W"); d.p(8, 8, "W"); d.p(12, 8, "W") }
  helm()
  for (const [y, x0, x1] of [[7, 6, 9], [8, 5, 10], [9, 5, 10], [10, 5, 10], [11, 5, 10], [12, 6, 9]]) d.h(x0, x1, y, full ? "u" : "N")
  d.h(6, 9, 7, full ? "W" : "N"); d.h(6, 9, 12, full ? "t" : "M"); d.v(10, 9, 11, full ? "t" : "M"); d.h(7, 8, 9, full ? "N" : "W"); d.h(7, 8, 10, full ? "N" : "u")
  d.v(15, 2, 5, "N"); d.v(14, 2, 5, "N"); d.v(13, 3, 5, "M"); d.p(12, 4, "M")
  d.h(15, 19, 10, "W"); d.h(16, 19, 11, "u"); d.p(15, 10, "y"); d.p(19, 9, "w")
}
/** Vzpřímený na kozlu. `rider` = tělo s pokrývkou hlavy; bere se z něj jen hlava a ramena. */
const kinMount = (rider, type) => {
  const g = kGrid([]), d = kPen(g), kn = type === "knight"
  // kozel: trup, nohy, krk, hlava s dozadu stočenými rohy
  d.h(1, 13, 11, "W"); for (const y of [12, 13]) d.h(2, 13, y, "W"); d.h(2, 13, 14, "u"); d.p(0, 10, "W"); d.p(1, 10, "W")
  for (const [x, c] of [[2, "u"], [4, "W"], [11, "u"], [13, "W"]]) { d.v(x, 15, 17, c); d.p(x, 18, "B") }
  for (let y = 8; y <= 12; y++) d.h(12, 15, y, "W"); d.h(14, 18, 8, "W"); d.h(15, 19, 9, "W"); d.h(16, 18, 10, "u"); d.p(16, 8, "k"); d.p(19, 9, "T"); d.p(16, 11, "w"); d.p(16, 12, "w")
  d.p(15, 7, "b"); d.p(14, 6, "b"); d.p(13, 6, "b"); d.p(12, 7, "B"); d.p(16, 7, "l"); d.p(15, 6, "l")
  if (kn) { d.h(2, 13, 12, "u"); for (const y of [13, 14, 15]) d.h(2, 12, y, "N"); for (let x = 2; x <= 12; x += 2) d.p(x, 15, "M"); d.h(14, 17, 8, "u"); d.p(16, 8, "k"); d.p(17, 9, "u") }
  // jezdec
  for (let y = 0; y <= 9; y++) for (let x = 5; x <= 15; x++) { const c = rider[y][x]; if (c !== "." && y >= 2) d.p(x - 3, y - 2, c); else if (c !== "." && y === 1) d.p(x - 3, 0, c) }
  for (const y of [8, 9, 10]) d.h(4, 10, y, kn ? "u" : "N"); d.h(4, 10, 8, kn ? "W" : "N"); d.h(4, 10, 10, kn ? "t" : "M"); if (kn) d.p(7, 9, "N")
  d.h(6, 8, 11, "l"); d.v(7, 12, 14, "$"); d.p(8, 14, "$")
  // meč v tlapce, u lehkého jezdce krátký
  d.p(11, 9, "$"); d.line(12, 8, kn ? 14 : 13, kn ? 0 : 3, "w"); if (kn) d.line(13, 8, 15, 0, "u"); d.p(12, 9, "y")
  return g
}
/** Bobří dřevovoz: vozík s klády, z něj střílí bobr. */
const kinCart = (rider) => {
  const g = kGrid([]), d = kPen(g)
  for (let y = 1; y <= 9; y++) for (let x = 5; x <= 15; x++) { const c = rider[y][x]; if (c !== "." && y >= 2) d.p(x - 3, y - 2, c) }
  for (const y of [8, 9]) d.h(4, 10, y, "N")
  for (const y of [10, 11, 12, 13]) d.h(1, 13, y, y % 2 ? "b" : "l"); d.h(1, 13, 10, "L"); d.h(2, 12, 12, "N"); d.h(2, 12, 13, "M"); d.h(13, 19, 14, "b")
  for (const cx of [4, 11]) { for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) d.p(cx + x, 16 + y, x * x + y * y >= 4 ? "B" : "l"); d.p(cx, 16, "t") }
  d.p(11, 8, "$"); d.line(15, 2, 17, 5, "b"); d.v(17, 5, 8, "b"); d.line(17, 8, 15, 11, "b"); d.v(15, 3, 10, "w"); d.h(11, 18, 7, "L"); d.p(19, 7, "W")
  return g
}
// Dobývací stroje: malý má nízké rameno, velký vysoký rám s protizávažím a dostřel o pole delší.
const kinMachine = (kin, type) => {
  const g = kGrid([]), d = kPen(g), size = type === "trebuchet" || type === "ballista" ? 2 : 1
  // zvíře za strojem
  if (QUAD[kin]) {
    const [a, b] = kinLeg(kin), w = kin === "morv" ? 1 : 0
    for (let y = 11; y <= 15; y++) { d.h(0, 5 + w, y, "$"); d.p(0, y, "!") } d.h(1, 5, 11, "N"); d.p(5, 12, "M")
    for (const x of [0, 4]) { d.v(x, 16, 18, a); d.v(x + 1, 16, 18, b) }
    quadHead(kin, d, 0, 6)
  } else {
    const r = kGrid(UPRIGHT[kin])
    for (let y = 3; y <= 8; y++) for (let x = 6; x <= 14; x++) if (r[y][x] !== ".") d.p(x - 6, y + 2, r[y][x])
    for (let y = 11; y <= 15; y++) { d.h(1, 7, y, "$"); d.p(1, y, "!") } d.h(1, 7, 11, "N"); d.p(7, 12, "M")
    for (const x of [2, 5]) { d.p(x, 16, "!"); d.p(x, 17, "$"); d.h(x - 1, x + 1, 18, "$") }
  }
  const wheel = (cx) => { for (let y = -1; y <= 2; y++) for (let x = -1; x <= 2; x++) if (!((x === -1 || x === 2) && (y === -1 || y === 2))) d.p(cx + x, 16 + y, "B"); d.p(cx, 16, "L"); d.p(cx + 1, 16, "l"); d.p(cx, 17, "l"); d.p(cx + 1, 17, "b") }
  const ball = (cx, cy, r) => {
    const [hi, c, lo] = { aur: ["L", "l", "b"], khar: ["l", "b", "B"], thal: ["w", "W", "u"], sylv: ["x", "y", "a"], tark: ["w", "z", "s"], zahi: ["L", "l", "b"], morv: ["W", "u", "t"] }[kin] ?? ["W", "u", "t"]
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) d.p(cx + x, cy + y, x + y > 0 ? lo : x + y < 0 ? hi : c)
    if (kin === "sylv") { d.p(cx, cy - r - 1, "a"); d.p(cx - 1, cy - r - 1, "r") }
    if (kin === "zahi") d.h(cx - r, cx + r, cy - r, "B")
  }
  if (type === "ram") {
    if (kin === "zahi") {   // křeččí válec: velké ostnaté kolo
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const q = x * x + y * y; if (q <= 26) d.p(14 + x, 13 + y, q >= 18 ? "b" : (x + y) % 3 ? "l" : "L") }
      for (const [x, y] of [[14, 7], [18, 9], [19, 13], [18, 17], [10, 9]]) d.p(x, y, "W"); d.h(6, 14, 13, "B"); d.p(14, 13, "t")
      return joinRows(g)
    }
    for (let k = 0; k < 5; k++) d.h(12 - k, 12 + k, 5 + k, k === 4 ? "M" : "N")                 // stříška v barvě rodu
    d.h(7, 17, 10, "b"); for (const x of [8, 16]) d.v(x, 11, 15, "b")
    d.h(6, 17, 12, "L"); d.h(6, 17, 13, "l"); d.h(6, 17, 14, "b"); d.v(17, 12, 14, "t")       // zavěšená kláda
    if (kin === "sylv") { d.v(18, 11, 14, "a"); d.v(19, 12, 13, "y"); d.p(18, 10, "r"); d.p(19, 11, "a") }
    else if (kin === "khar") { d.v(18, 11, 15, "u"); d.p(19, 11, "W"); d.p(19, 13, "W"); d.p(19, 15, "W") }
    else { d.v(18, 11, 15, "u"); d.v(19, 12, 14, "W") }
    d.h(7, 17, 15, "b"); wheel(8); wheel(15)
    return joinRows(g)
  }
  if (size === 1) {
    d.h(6, 19, 14, "l"); d.h(6, 19, 15, "b"); d.h(8, 17, 14, "N")
    d.line(12, 13, 15, 7, "b"); d.line(18, 13, 15, 7, "b"); d.h(13, 17, 10, "b")
    d.line(8, 13, 17, 5, "l"); d.line(8, 14, 18, 5, "L")
    ball(17, kin === "morv" ? 3 : 4, kin === "morv" ? 2 : 1); d.h(15, 19, 6, "B")
  } else {
    d.h(6, 19, 15, "b"); d.h(8, 18, 14, "N")
    d.line(9, 13, 13, 3, "b"); d.line(18, 13, 14, 3, "b"); d.line(10, 13, 14, 3, "l"); d.h(11, 16, 9, "b")
    d.line(6, 1, 18, 6, "L"); d.line(6, 2, 18, 7, "l")
    for (let y = 7; y <= 11; y++) d.h(16, 19, y, y === 7 ? "t" : y === 11 ? "U" : "T"); d.h(16, 19, 9, "N")
    ball(5, 3, 2)
  }
  wheel(8); wheel(16)
  return joinRows(g)
}

// ---------------------------------------------------------------- odznaky rolí na mapě a v rozhraní (9×9 + obrys)
// Roli nese tvar štítku i znak; lem má barvu národa (N/M dosadí hra jako u jednotek), znak je světlý na tmavém.
const ROLE_ART = {
  // průzkum: oko
  scout: ["...NNN...", ".NNUUUNN.", "NUUwwwUUN", "NUwwkwwUN", "NwwkdkwwN", "NUwwkwwUN", "NUUwwwUUN", ".NNUUUNN.", "...NNN..."],
  // pěchota: tři šrámy od drápu na štítu
  foot: ["NNNNNNNNN", "NUwUwUwUN", "NUwUwUwUN", "NUwUwUwUN", "NUwUwUwUN", "NUUwUwUUN", ".NUwUwUN.", "..NUUUN..", "...NNN..."],
  // těžká pěchota: plný štít s křížem kování
  heavy: ["NNNNNNNNN", "NwwwUwwwN", "NwwwUwwwN", "NwwwUwwwN", "NUUUUUUUN", "NwwwUwwwN", ".NwwUwwN.", "..NwUwN..", "...NNN..."],
  // bodce: tři hroty nahoru
  spike: ["..N.N.N..", ".NwNwNwN.", "NUwUwUwUN", "NwwwwwwwN", "NUwUwUwUN", "NUwUwUwUN", "NUwUwUwUN", "NUUUUUUUN", "NNNNNNNNN"],
  // střelec: luk se šípem
  bow: ["..NNNNN..", ".NUwwUUN.", "NUUUUwUUN", "NUUUUUwUN", "NyyyyyyxN", "NUUUUUwUN", "NUUUUwUUN", ".NUwwUUN.", "..NNNNN.."],
  // rychlý: dvě šipky vpřed na praporku
  fast: ["NNNNNN...", "NUUUUUN..", "NUwUUwUN.", "NUUwUUwUN", "NUUUwUUwN", "NUUwUUwUN", "NUwUUwUN.", "NUUUUUN..", "NNNNNN..."],
  // rychlý střelec: luk na praporku
  fastbow: ["NNNNNN...", "NwwUUUN..", "NUUwUyUN.", "NUUUwUyUN", "NxxxxwUyN", "NUUUwUyUN", "NUUwUyUN.", "NwwUUUN..", "NNNNNN..."],
  // dobývání: prolomená zeď
  siege: ["NNNNNNNNN", "NwUUUUUwN", "NwwUaUwwN", "NwwUaaUwN", "NwUaaUwwN", "NwwUaUwwN", "NwwUUUUwN", "NwwwUwwwN", "NNNNNNNNN"],
  // kláda: beran
  ram: ["NNNNNNNNN", "NUUUUUwwN", "NUUUUUwwN", "NlllllwwN", "NLLLLLwwN", "NlllllwwN", "NUUUUUwwN", "NUUUUUwwN", "NNNNNNNNN"],
  // plavidlo: plachta
  ship: ["...NNN...", "..NwUUN..", ".NUwwUUN.", "NUUwwwUUN", "NUUwwwwUN", "NUUwUUUUN", "NwwwwwwwN", ".NwwwwwN.", "..NNNNN.."],
  // plavidlo se střelci: plachta a šíp
  shipbow: ["...NNN...", "..NwUUN..", ".NUwwUUN.", "NUUwwwyUN", "NUxyyyyyN", "NUUwUUyUN", "NwwwwwwwN", ".NwwwwwN.", "..NNNNN.."],
}
for (const [id, rows] of Object.entries(ROLE_ART)) sprite("role_" + id, { w: 9, h: 9, outline: "k" }, rows.join("\n"))
// Dostřel (dvě nebo tři tečky) a rychlost (šipky) pod odznakem.
sprite("mk_range2", { w: 5, h: 2, outline: "k" }, "xx.xx\nyy.yy")
sprite("mk_range3", { w: 8, h: 2, outline: "k" }, "xx.xx.xx\nyy.yy.yy")
sprite("mk_fast", { w: 6, h: 5, outline: "k" }, "v..v..\n.v..v.\n..v..v\n.v..v.\nv..v..")
