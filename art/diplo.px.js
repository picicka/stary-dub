// ---------------------------------------------------------------- Diplomacie: obrázky k heslům encyklopedie (18x18 + obrys jako ikony staveb)
// Pachová značka: označkovaný kůl s otiskem tlapy, kolem stoupá pach.
bicon("dp_mark", (c) => {
  c.ellipse(9, 16, 7, 1, "H"); c.px(3, 15, "g"); c.px(4, 14, "m"); c.px(14, 15, "g"); c.px(13, 14, "m")
  c.rect(6, 5, 6, 11, "b"); c.vline(6, 5, 11, "l"); c.vline(11, 5, 11, "B"); c.rect(6, 4, 6, 2, "L"); c.hline(7, 4, 4, "w")
  c.rect(8, 11, 2, 2, "E"); c.px(7, 10, "E"); c.px(8, 9, "E"); c.px(9, 9, "E"); c.px(10, 10, "E")
  for (const [x, d] of [[14, 1], [3, -1]]) { c.px(x, 7, "y"); c.px(x + d, 6, "y"); c.px(x, 5, "x"); c.px(x + d, 4, "y"); c.px(x, 3, "x"); c.px(x + d, 2, "y") }
})
// Výměna pohledu: bdělé oko.
bicon("dp_view", (c) => {
  c.ellipse(9, 9, 8, 5, "W"); c.ellipse(9, 10, 8, 4, "w")
  c.circ(9, 9, 4, "D"); c.circ(9, 9, 3, "d"); c.circ(9, 9, 1, "k"); c.px(8, 7, "w"); c.px(7, 8, "v")
  c.px(3, 2, "b"); c.px(6, 1, "b"); c.px(9, 0, "b"); c.px(12, 1, "b"); c.px(15, 2, "b")
})
// Otevřené hranice: plot s otevřenou brankou a vyšlapanou pěšinou.
bicon("dp_borders", (c) => {
  c.rect(0, 14, 18, 4, "G"); c.hline(0, 14, 18, "g")
  c.poly([6, 17, 12, 17, 10, 9, 8, 9], "s"); c.px(8, 15, "B"); c.px(10, 12, "B"); c.px(9, 10, "B")
  for (const x of [0, 3, 13, 16]) { c.rect(x, 5, 2, 11, "L"); c.vline(x + 1, 5, 11, "l"); c.px(x, 4, "w") }
  for (const x of [0, 13]) { c.hline(x, 7, 5, "b"); c.hline(x, 11, 5, "b") }
  c.line(5, 7, 8, 3, "l"); c.line(5, 11, 8, 7, "l"); c.vline(8, 2, 7, "L")
})
// Spojenectví: dva štíty svázané zlatou stuhou.
bicon("dp_ally", (c) => {
  c.rect(0, 2, 8, 8, "r"); c.poly([0, 10, 7, 10, 4, 15, 3, 15], "r"); c.vline(0, 2, 8, "a"); c.hline(0, 2, 8, "a"); c.vline(7, 3, 7, "R"); c.line(5, 13, 7, 10, "R")
  c.rect(10, 2, 8, 8, "d"); c.poly([10, 10, 17, 10, 14, 15, 13, 15], "d"); c.hline(10, 2, 8, "I"); c.vline(10, 3, 7, "I"); c.vline(17, 3, 7, "D"); c.line(15, 13, 17, 10, "D")
  c.rect(4, 6, 10, 3, "y"); c.hline(4, 6, 10, "x"); c.hline(4, 8, 10, "Y"); c.rect(8, 5, 2, 5, "Y"); c.px(8, 6, "x"); c.px(7, 10, "y"); c.px(10, 10, "y"); c.px(6, 11, "Y"); c.px(11, 11, "Y")
})
// Válka: zkřížené oštěpy a jiskra.
bicon("dp_war", (c) => {
  c.line(2, 16, 14, 3, "b", 2); c.line(15, 16, 3, 3, "l", 2)
  c.poly([12, 4, 17, 0, 16, 6], "W"); c.px(16, 1, "w"); c.poly([5, 4, 0, 0, 1, 6], "u"); c.px(1, 1, "w")
  c.circ(9, 9, 2, "r"); c.px(9, 8, "a"); c.px(8, 9, "x"); c.px(9, 5, "a"); c.px(9, 13, "a"); c.px(5, 9, "a"); c.px(13, 9, "a")
})
// Mír: dubová ratolest se žaludem.
bicon("dp_peace", (c) => {
  c.line(3, 16, 14, 4, "b")
  c.ellipse(6, 7, 3, 2, "G"); c.ellipse(6, 6, 2, 1, "g"); c.px(5, 6, "h")
  c.ellipse(13, 11, 3, 2, "H"); c.ellipse(13, 10, 2, 1, "n")
  c.ellipse(13, 3, 3, 2, "G"); c.ellipse(13, 2, 2, 1, "m"); c.px(12, 2, "h")
  bigAcorn(c, 6, 10, 5)
})
// Dar: košík plný žaludů.
bicon("dp_gift", (c) => {
  c.line(3, 10, 5, 2, "B"); c.hline(5, 2, 8, "B"); c.line(12, 2, 14, 10, "B")
  for (const [x, y] of [[4, 6], [10, 6], [7, 4]]) { c.rect(x, y + 1, 4, 4, "y"); c.vline(x, y + 1, 4, "x"); c.vline(x + 3, y + 2, 3, "Y"); c.hline(x, y, 4, "b"); c.hline(x, y + 1, 4, "l") }
  c.poly([2, 10, 15, 10, 13, 17, 4, 17], "l"); c.hline(2, 10, 14, "L"); c.hline(3, 13, 12, "b"); c.hline(4, 16, 10, "B")
  for (const x of [5, 8, 11]) { c.vline(x, 11, 6, "b") }
})
// Obchod: žaludy za surovinu, tam a zpět.
bicon("dp_trade", (c) => {
  c.hline(4, 2, 9, "w"); c.px(12, 1, "w"); c.px(12, 3, "w"); c.px(13, 2, "w")
  c.hline(5, 16, 9, "w"); c.px(5, 15, "w"); c.px(5, 17, "w"); c.px(4, 16, "w")
  bigAcorn(c, 1, 6, 5)
  c.poly([10, 13, 9, 9, 12, 6, 15, 6, 17, 10, 16, 13], "t"); c.poly([10, 9, 12, 6, 15, 6, 13, 9], "W"); c.line(13, 9, 16, 13, "T"); c.px(12, 7, "w")
})
// Pověst a paměť: srdce, na kterém zůstal šrám.
bicon("dp_fame", (c) => {
  c.circ(5, 6, 4, "r"); c.circ(12, 6, 4, "r"); c.poly([1, 8, 16, 8, 9, 16, 8, 16], "r")
  c.px(3, 4, "a"); c.px(4, 3, "a"); c.px(3, 5, "a"); c.vline(16, 5, 4, "R"); c.line(15, 10, 10, 15, "R")
  c.line(10, 3, 7, 7, "k"); c.line(7, 7, 10, 9, "k"); c.line(10, 9, 8, 14, "k")
})
// Věrolomnost: úmluva na kůře roztržená drápy.
bicon("dp_betray", (c) => {
  c.poly([1, 2, 8, 1, 6, 6, 8, 10, 6, 16, 1, 15], "L"); c.vline(1, 2, 14, "w"); c.hline(2, 5, 3, "b"); c.hline(2, 8, 4, "b"); c.hline(2, 11, 3, "b")
  c.poly([11, 2, 17, 3, 17, 16, 9, 17, 11, 11, 9, 7], "l"); c.vline(17, 3, 14, "b"); c.hline(13, 6, 3, "B"); c.hline(13, 9, 3, "B"); c.hline(12, 13, 4, "B")
  c.line(6, 0, 9, 17, "r"); c.line(9, 0, 12, 17, "r"); c.px(8, 8, "a")
})
