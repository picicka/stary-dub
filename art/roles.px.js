// ---------------------------------------------------------------- role jednotek zvířecího světa: siluety a odznaky
// Roli má prozradit už obrys postavy, ne jen výstroj. Tyhle pózy sdílejí všechny rody (těla jsou v units.px.js):
//  – rychlý útočník: čtyřnožec ve skoku s vlajícím pláštěm, vzpřímený na kozlu, sova střemhlav;
//  – střelec: čtyřnožec stojí na zadních a drží to, co hází (balvan, prak, kost, hroudu), nebo luk či kuši;
//  – bodce: hřbet plný ostnů, u vzpřímených štít s bodci;
//  – dobývání: široký stroj na kolech, zvíře ho tlačí; sova nese balvan v síti.
/** Luk v pravé ruce se založeným šípem; `y` je řádek šípu. */
const kBow = (d, y, x0) => { d.line(16, y - 5, 18, y - 2, "b"); d.v(18, y - 2, y + 2, "b"); d.line(18, y + 2, 16, y + 5, "b"); d.v(16, y - 4, y + 4, "w"); d.h(x0, 18, y, "L"); d.p(19, y, "W"); d.p(19, y - 1, "u") }
const kCrossbow = (d, y, x0, bone) => { const [st, dk, bw] = bone ? ["B", "E", "z"] : ["b", "B", "l"]; d.h(x0, 18, y, st); d.h(x0, 16, y + 1, dk); d.v(17, y - 4, y + 4, bw); d.p(16, y - 4, bw); d.p(16, y + 4, bw); d.line(16, y - 3, 14, y, "w"); d.line(16, y + 3, 14, y, "w"); d.p(19, y, "W") }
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
