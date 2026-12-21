// ---------------------------------------------------------------- UI icons 10x10 + outline = 12x12
const ICONS = {
  ic_food: `
    .....B.gg.
    ....B.gG..
    ..rrBrr...
    .rarrrrr..
    rawrrrrrR.
    rarrrrrrR.
    rrrrrrrRR.
    rrrrrrRRR.
    .rrrrRRR..
    ..RR.RR...`,
  ic_prod: `
    ..tttttt..
    .uWWWWWut.
    .uuuuuutT.
    .tttlbtTT.
    ....lb....
    ....lb....
    ....lb....
    ....lb....
    ....lb....
    ....lB....`,
  ic_gold: `
    ...yyyy...
    .yyxxxxYy.
    .yxyyyyyY.
    yxyyYYyyyY
    yxyYyyyyyY
    yxyYyyyyyY
    yxyyYYyyyY
    .yyyyyyyY.
    .YyyyyyYY.
    ...YYYY...`,
  // měna zvířecího světa: žalud s čepičkou
  ic_acorn: `
    .....B....
    ....BB....
    ..BbBbBB..
    .BbBbBbBE.
    .EBbBbBEE.
    ..lLlllb..
    .lLllllbb.
    .lLlllbbB.
    ..lllbbB..
    ....bB....`,
  ic_sci: `
    ...wwww...
    ....WW....
    ....Wu....
    ....Wu....
    ...WWuu...
    ...Wddd...
    ..WdddDd..
    ..dIddDD..
    .ddIdddDD.
    .ddddddDD.`,
  ic_pop: `
    ...BBBB...
    ..BBBBBB..
    ..BffffB..
    ..fkffkf..
    ..ffffff..
    ...fFFf...
    ....ff....
    ..dddddd..
    .dIddddDD.
    .dIddddDD.`,
  ic_str: `
    ........ww
    .......wWu
    ......wWu.
    .....wWu..
    ....wWu...
    .y.wWu....
    ..yWu.....
    ..byy.....
    .b...y....
    B.........`,
  ic_rng: `
    ..bbb.....
    ....Wb....
    .....Wb...
    ......Wb..
    llllllWbuw
    ......Wb..
    .....Wb...
    ....Wb....
    ..bbb.....
    ..........`,
  ic_move: `
    ..llll....
    ..lLLb....
    ..lLLb....
    ..lLLb....
    ..lLLb....
    ..lLLbb...
    ..lLLLLbb.
    .llLLLLLLb
    .bbbbbbbbb
    .BBBBBBBBB`,
  ic_hp: `
    ..........
    .rr...rr..
    rawr.rrrr.
    rwrrrrrrR.
    rrrrrrrrR.
    rrrrrrrRR.
    .rrrrrRR..
    ..rrrRR...
    ...rRR....
    ....R.....`,
  // roční období zvířecího světa: výhonek, slunce, list, vločka
  ic_spring: `
    ..........
    .gh....r..
    .Ggh..rxr.
    ..Ggh..r..
    ...Gg.hh..
    ....GhgG..
    ....GgG...
    ....G.....
    ...bGb....
    ..bbbbb...`,
  ic_summer: `
    ....y.....
    .y..y..y..
    ..y....y..
    ...xxxx...
    yy.xxxyx.y
    ...xxyyx.y
    ...xyyy...
    ..y....y..
    .y..y..y..
    ....y.....`,
  ic_autumn: `
    ..........
    ....a..a..
    ...arayr..
    .a.arrra..
    .raryrraa.
    ..arrrra..
    ...arra...
    ....ba....
    ...b......
    ..b.......`,
  ic_winter: `
    ....w.....
    .w.www.w..
    ..w.w.w...
    .w.wIw.w..
    wwwIwIwww.
    .w.wIw.w..
    ..w.w.w...
    .w.www.w..
    ....w.....
    ..........`,
  ic_turn: `
    .YyyyyyyY.
    ..WwwwwW..
    ..WssssW..
    ...WssW...
    ....Ws....
    ....Ws....
    ...W.sW...
    ..W.ss.W..
    ..WssssW..
    .YyyyyyyY.`,
  ic_war: `
    w........w
    uw......wu
    .uw....wu.
    ..uw..wu..
    ...uwwu...
    ...wuuw...
    .y.w..w.y.
    ..yb..by..
    ..by..yb..
    .b......b.`,
  ic_peace: `
    ..........
    .....ww...
    ....wwW.G.
    ww.wwwWg..
    .wwwwwwwk.
    ..wwwwwwwa
    ..WwwwwW..
    ...WWWW...
    ....W.....
    ..........`,
  ic_tip: `
    ...yyyy...
    ..yxxxxy..
    .yxxwxxxy.
    .yxwxxxxy.
    .yxxxxxxY.
    ..yxxxxY..
    ...yxxY...
    ...tttt...
    ...tttt...
    ....tt....`,
  // Div hvozdu: kamenná brána se zlatou jiskrou nad překladem.
  ic_marvel: `
    ....x.....
    ...xyx....
    ....x.....
    .wWWWWWWt.
    .wuuuuuut.
    ..wt..wt..
    ..wt..wt..
    ..wt..wt..
    ..wt..wt..
    .wwt..wwt.`,
  ic_star: `
    ....yy....
    ....yy....
    ...yxxy...
    yyyyxxyyyy
    .yxxxxxxY.
    ..yxxxxY..
    ..yxxyxY..
    .yxxYYyxY.
    .yYY..YYY.
    ..........`,
  ic_lock: `
    ...tttt...
    ..tu..ut..
    ..t....t..
    ..t....t..
    .yyyyyyyy.
    .yxyyyyyY.
    .yyykkyyY.
    .yyykkyyY.
    .yyyyyyYY.
    .YYYYYYYY.`,
  ic_check: `
    ..........
    ........hh
    .......hgg
    ......hgg.
    hh...hgg..
    hgh.hgg...
    .gghgg....
    ..ggg.....
    ...G......
    ..........`,
  ic_shield: `
    uuuuuuuuuu
    uIdddDDDDu
    uIdddDDDDu
    uIdddDDDDu
    uddddDDDDu
    uddddDDDDu
    .uddDDDDu.
    .uddDDDDu.
    ..udDDDu..
    ...uuuu...`,
  ic_skip: `
    ..........
    w...w...ww
    ww..ww..ww
    www.www.ww
    wwwwwwwwww
    WWWWWWWWWW
    WWW.WWW.WW
    WW..WW..WW
    W...W...WW
    ..........`,
  ic_flag: `
    .b........
    .brrrrr...
    .brrrrrrr.
    .brrarrrr.
    .brrrrrRR.
    .bRRRR....
    .b........
    .b........
    .b........
    BBB.......`,
  ic_work: `
    .......bbb
    ........lb
    .......lb.
    ......lb..
    .....lb...
    ..u.lb....
    .uWub.....
    uWWWu.....
    uWWu......
    .uu.......`,
  ic_help: `
    ..yyyyyy..
    .yyxxxxyy.
    .yy...xyy.
    ......xyy.
    .....xyy..
    ....xyy...
    ....yy....
    ..........
    ....xy....
    ....yy....`,
  ic_warn: `
    ....kk....
    ...kyyk...
    ...kyyk...
    ..kykkyk..
    ..kykkyk..
    .kyykkyyk.
    .kyyyyyyk.
    kyyykkyyyk
    kyyyyyyyyk
    kkkkkkkkkk`,
  ic_chat: `
    ..........
    .wwwwwwww.
    wwwwwwwwww
    wwUwwUwwUw
    wwwwwwwwww
    wwwwwwwwww
    .wwwwwwww.
    ..wwW.....
    ..wW......
    ..W.......`,
  ic_bell: `
    ....xx....
    ...xyyY...
    ..xyyyyY..
    ..xyyyyY..
    ..xyyyyY..
    .xyyyyyyY.
    .xyyyyyyY.
    xyyyyyyyyY
    ....YY....
    ..........`,
  ic_book: `
    ..........
    .bb....bb.
    bwwb..bwwb
    bwWwbbwWwb
    bwwwbbwwwb
    bwWwbbwWwb
    bwwwbbwwwb
    bwWwbbwWwb
    bbbbbbbbbb
    ....bb....`,
  ic_sound: `
    ....u.....
    ...uu...w.
    ..uWu.w..w
    uuWWu..w.w
    uWWWu..w.w
    uWWWu..w.w
    uuWWu..w.w
    ..uWu.w..w
    ...uu...w.
    ....u.....`,
  ic_mute: `
    ....u.....
    ...uu.....
    ..uWu.....
    uuWWu.r..r
    uWWWu..rr.
    uWWWu..rr.
    uuWWu.r..r
    ..uWu.....
    ...uu.....
    ....u.....`,
  ic_culture: `
    .VV....VV.
    V..V..X..X
    V.yyyyyy.X
    V..w.w.x.X
    V..w.w.x.X
    .V.w.w.xX.
    .V.w.w.xX.
    ..VVVVXX..
    ...VVXX...
    ..XXXXXX..`,
  ic_anchor: `
    ....WW....
    ...W..u...
    ....Wu....
    ..WWWuuu..
    ....Wu....
    ....Wu....
    W...Wu...u
    WW..Wu..uu
    .WWWWuuut.
    ..tWWutt..`,
  ic_swap: `
    ......w...
    ......ww..
    .wwwwwwww.
    ......ww..
    ......w...
    ...v......
    ..vv......
    .vvvvvvvv.
    ..vv......
    ...v......`,
  ic_road: `
    .ggggLlbg.
    ggggLlbggg
    gggLlbgggg
    gggLLlbggg
    ggggLLlbgg
    gggggLLlbG
    ggggLLwlbG
    gggLLwLlbG
    ggLLLwlbGG
    .GLLwLlbG.`,
  ic_xp: `
    ....xx....
    ...xyyy...
    ..xyyyyY..
    .xyy..yyY.
    xyy.xx.yyY
    YY.xyyy.YY
    ..xyyyyY..
    .xyy..yyY.
    xyy....yyY
    YY......YY`,
  ic_trade: `
    .WWWW.....
    WwWWWu....
    WwWuWu....
    WWWuWu....
    uWWWkyyyy.
    .uukyxxxyY
    ...kyxyYyY
    ....yxyYyY
    ....yyyyYY
    .....YYYY.`,
  ic_up: `
    ....hh....
    ...hggh...
    ..hggggG..
    .hggggggG.
    hggggggggG
    GGGhggGGGG
    ...hggG...
    ...hggG...
    ...hggG...
    ...GGGG...`,
  // rozkazy jednotek: spánek, spojení, rozdělení, doprovod, plenění
  ic_sleep: `
    ....xxx...
    ..xxyy....
    .xxyy.....
    .xyy......
    .xyy......
    .xyy......
    .xxyy....y
    ..xyyy.yyY
    ...yyyyyY.
    ....YYYY..`,
  ic_merge: `
    w........w
    ww......ww
    www....www
    wwww..wwww
    wwwwwwwwww
    WWWWWWWWWW
    WWWW..WWWW
    WWW....WWW
    WW......WW
    W........W`,
  ic_split: `
    ..........
    ...w..w...
    ..ww..ww..
    .www..www.
    wwww..wwww
    WWWW..WWWW
    .WWW..WWW.
    ..WW..WW..
    ...W..W...
    ..........`,
  ic_escort: `
    ..ll......
    .lLLl.....
    .lLLl.....
    ..ll.uuuuu
    .bbbbuIdDu
    bbbbbuddDu
    bbbbbuddDu
    bbbbb.udu.
    .bbb..uu..
    ..........`,
  ic_fire: `
    ....r.....
    ...rr.....
    ...rar..r.
    ..rraar.r.
    .rraaarrr.
    .raayaaar.
    .raayyaar.
    .raayyaar.
    ..rayyar..
    ...RRRR...`,
  // práce hrabáčů: záhon, lom, ohrada, dřevárna, trhová ves, loviště, slunečnice, mýcení, oprava, stezka do…
  ic_j_farm: `
    ..........
    .g..g..g..
    .gh.gh.gh.
    ..g..g..g.
    bBbBbBbBbB
    BbBbBbBbBb
    .g..g..g..
    .gh.gh.gh.
    bBbBbBbBbB
    BbBbBbBbBb`,
  ic_j_mine: `
    .tttttt...
    t..bb..t..
    ...bb.....
    ...bb.....
    ...bb.uu..
    ..ubbuWWu.
    .uWWuWWWWu
    uWWWWuWWWu
    uWWWWWuWtu
    .tttttttt.`,
  ic_j_pasture: `
    ..........
    .L..L..L..
    .l..l..l..
    LLLLLLLLLL
    .l..l..l..
    .l..l..l..
    LLLLLLLLLL
    .l..l..l..
    .b..b..b..
    gggggggggg`,
  ic_j_lumber: `
    ..........
    ...bbb....
    ..bLzLb...
    ..bzLzb...
    .bbbLbbbb.
    bLzLbbLzLb
    bzLzbbzLzb
    bLzLbbLzLb
    .bbb..bbb.
    ..........`,
  ic_j_village: `
    ....rr....
    ...rrrr...
    ..rrrrrr..
    .rrrrrrrr.
    rrrrrrrrrR
    .zzzzzzzS.
    .zzBBzzzS.
    .zzBBzIzS.
    .zzBBzzzS.
    .SSSSSSSS.`,
  ic_j_fishery: `
    ..........
    ..........
    ...IIII..i
    .IIiiiiI.i
    IiwkiiiiIi
    Iiiiiiiiii
    .IIiiiiI.i
    ...oooo..o
    ..........
    ..........`,
  ic_j_sunflower: `
    ...yyyy...
    ..yxyyxy..
    .yyBbBByy.
    .yxbBbByy.
    .yyBbBBxy.
    ..yyyyyy..
    ...yggy...
    ..g.gg....
    ...ggg.g..
    ....gggg..`,
  ic_j_clear: `
    ......uuu.
    .....uWWWu
    ....buWWWu
    ...bl.uWu.
    ..bl...u..
    .bl.......
    bl........
    l..LzzL...
    ...bLLb...
    ..BbbbbB..`,
  ic_j_repair: `
    ..tttttt..
    .tWWWWWWt.
    .tuuuuuut.
    ..ttbbtt..
    ....lb....
    ....lb....
    ....lb....
    ....lb....
    ....lb....
    ....bb....`,
  ic_roadto: `
    .....b....
    .....brrr.
    .....brrrr
    .....brr..
    .....b....
    gggLLbbggg
    ggLLlbgggg
    gLLlbggggg
    LLlbgggggG
    LlbggggGGG`,
}
for (const [n, g] of Object.entries(ICONS)) sprite(n, { w: 10, h: 10, outline: "k" }, g)

// ---------------------------------------------------------------- building icons 18x18 + outline = 20x20
const bicon = (name, ...items) => sprite(name, { w: 18, h: 18, outline: "k" }, ...items)
bicon("b_monument", (c) => {
  c.poly([7, 3, 11, 3, 12, 14, 6, 14], "W"); c.poly([9, 3, 11, 3, 12, 14, 10, 14], "u"); c.vline(7, 4, 10, "w")
  c.poly([9, 0, 11, 3, 7, 3], "y"); c.px(9, 1, "x"); c.px(10, 2, "Y")
  c.px(8, 6, "t"); c.px(9, 8, "t"); c.px(8, 10, "t"); c.px(9, 11, "T")
  c.rect(4, 14, 10, 2, "u"); c.hline(4, 14, 10, "W"); c.rect(2, 16, 14, 2, "t"); c.hline(2, 16, 14, "u")
})
bicon("b_granary", (c) => {
  for (const [x, w, top] of [[1, 9, 5], [9, 8, 8]]) {
    c.rect(x, top + 3, w, 18 - top - 3, "L"); c.rect(x + w - 2, top + 3, 2, 18 - top - 3, "l")
    c.clip((px, py) => py < top + 4, () => { c.ellipse(x + (w >> 1), top + 4, w >> 1, 4, "s"); c.clip((px) => px > x + w / 2, () => c.ellipse(x + (w >> 1), top + 4, w >> 1, 4, "S")) })
    c.hline(x, top + 4, w, "Z"); c.hline(x, top + 8, w, "l")
  }
  c.rect(4, 13, 3, 5, "E"); c.px(13, 12, "E"); c.px(13, 13, "E")
  c.px(5, 2, "y"); c.px(5, 1, "x")
  c.px(15, 16, "y"); c.px(16, 15, "y"); c.px(16, 17, "Y"); c.px(15, 17, "y"); c.px(14, 17, "x")
})
bicon("b_workshop", (c) => {
  c.rect(6, 13, 6, 5, "b"); c.vline(6, 13, 5, "l"); c.vline(11, 13, 5, "B"); c.hline(6, 13, 6, "L")       // stump
  c.rect(3, 8, 12, 3, "t"); c.hline(3, 8, 12, "u"); c.rect(0, 8, 3, 2, "t"); c.px(0, 8, "u"); c.hline(3, 10, 12, "T")
  c.rect(6, 11, 6, 2, "T"); c.rect(5, 12, 8, 1, "U")
  c.line(10, 6, 15, 1, "l"); c.rect(7, 3, 5, 3, "u"); c.hline(7, 3, 5, "W"); c.hline(7, 5, 5, "t")              // hammer
  c.px(13, 7, "x"); c.px(15, 6, "y"); c.px(4, 6, "a"); c.px(2, 5, "y")                                         // sparks
})
bicon("b_market", (c) => {
  for (let x = 0; x < 18; x++) { const k = Math.floor(x / 3) % 2 ? "w" : "r"; c.vline(x, 3, 5, k); c.px(x, 7, k === "w" ? "W" : "R") }
  c.hline(1, 2, 16, "R"); c.px(0, 3, "."); c.px(17, 3, ".")
  for (let x = 1; x < 18; x += 3) c.px(x, 8, Math.floor(x / 3) % 2 ? "W" : "r")
  c.vline(1, 8, 10, "b"); c.vline(16, 8, 10, "b")
  c.rect(2, 12, 14, 6, "l"); c.hline(2, 12, 14, "L"); c.rect(2, 16, 14, 2, "b")
  c.rect(3, 10, 3, 2, "a"); c.px(4, 9, "a"); c.rect(7, 10, 4, 2, "g"); c.px(8, 9, "h"); c.rect(12, 10, 3, 2, "y"); c.px(13, 9, "x")
  c.px(5, 14, "B"); c.px(9, 14, "B"); c.px(13, 14, "B")
})
bicon("b_library", (c) => {
  c.rect(1, 1, 16, 17, "b"); c.box(1, 1, 16, 17, "B"); c.hline(1, 1, 16, "l")
  for (const y of [3, 8, 13]) {
    c.rect(2, y, 14, 4, "E")
    for (let x = 2; x < 15; x += 3) { c.rect(x, y + 1, 2, 3, "L"); c.px(x, y + 1, "w"); c.px(x + 1, y + 3, "l"); c.px(x, y + 2, (x + y) % 2 ? "r" : "d") }
    c.hline(1, y + 4, 16, "l")
  }
})
bicon("b_walls", (c) => {
  c.rect(0, 7, 18, 11, "u"); c.rect(0, 15, 18, 3, "t")
  for (let x = 0; x < 18; x += 4) c.rect(x, 5, 2, 2, "W")
  c.hline(0, 7, 18, "W")
  for (let y = 9; y < 18; y += 3) for (let x = (y % 2) * 2; x < 18; x += 5) c.hline(x, y, 3, "t")
  c.rect(11, 1, 7, 17, "W"); c.rect(16, 1, 2, 17, "u"); c.vline(11, 1, 17, "w")
  c.px(11, 0, "w"); c.px(13, 0, "w"); c.px(15, 0, "W"); c.px(17, 0, "u"); c.rect(14, 5, 1, 3, "E"); c.hline(11, 17, 7, "t")
  c.rect(3, 12, 4, 6, "E"); c.px(3, 12, "t"); c.px(6, 12, "t")
})
bicon("b_barracks", (c) => {
  c.rect(1, 8, 16, 10, "L"); c.rect(13, 8, 4, 10, "l"); c.hline(1, 17, 16, "b")
  c.poly([0, 8, 9, 1, 18, 8], "r"); c.poly([9, 1, 18, 8, 10, 8], "R"); c.hline(0, 8, 18, "R")
  c.rect(7, 12, 4, 6, "E")
  c.circ(9, 5, 2, "u"); c.px(9, 5, "y"); c.px(8, 4, "w")
  c.line(2, 16, 5, 9, "b"); c.px(5, 8, "w"); c.line(16, 16, 13, 9, "b"); c.px(13, 8, "w")
})
bicon("b_temple", (c) => {
  c.poly([0, 6, 9, 0, 18, 6], "W"); c.poly([9, 0, 18, 6, 10, 6], "u"); c.poly([5, 5, 9, 2, 13, 5], "y"); c.px(9, 3, "x")
  c.rect(0, 6, 18, 2, "w"); c.hline(0, 7, 18, "u")
  for (const x of [1, 5, 10, 14]) { c.rect(x, 8, 3, 7, "W"); c.vline(x, 8, 7, "w"); c.vline(x + 2, 8, 7, "u") }
  c.rect(4, 8, 1, 7, "E"); c.rect(8, 8, 2, 7, "E"); c.rect(13, 8, 1, 7, "E")
  c.rect(0, 15, 18, 1, "w"); c.rect(0, 16, 18, 2, "u"); c.hline(0, 17, 18, "t")
})
bicon("b_aqueduct", (c) => {
  c.rect(0, 2, 18, 3, "c"); c.hline(0, 2, 18, "v"); c.px(4, 3, "w"); c.px(11, 3, "w"); c.px(15, 4, "C"); c.px(7, 4, "C")
  c.rect(0, 5, 18, 13, "u"); c.hline(0, 5, 18, "W"); c.hline(0, 6, 18, "t")
  for (const x of [1, 7, 13]) { c.rect(x, 10, 4, 8, "_"); c.hline(x + 1, 9, 2, "_"); c.px(x, 10, "T"); c.px(x + 3, 10, "T"); c.vline(x + 4, 10, 8, "t") }
  for (const x of [0, 6, 12]) c.vline(x, 7, 11, "W")
})
bicon("b_academy", (c) => {
  c.clip((x, y) => y < 7, () => { c.ellipse(9, 7, 6, 6, "d"); c.clip((x) => x > 10, () => c.ellipse(9, 7, 6, 6, "D")); c.px(6, 3, "I"); c.px(7, 2, "I") })
  c.px(9, 0, "y")
  c.rect(1, 7, 16, 2, "w"); c.hline(1, 8, 16, "u")
  c.rect(2, 9, 14, 7, "z"); c.rect(13, 9, 3, 7, "s")
  for (const x of [3, 7, 10, 14]) { c.vline(x, 9, 7, "w"); }
  c.rect(8, 11, 2, 5, "E")
  c.rect(0, 16, 18, 2, "u"); c.hline(0, 16, 18, "W")
})
bicon("b_court", (c) => {
  c.vline(9, 2, 13, "y"); c.vline(8, 2, 13, "x"); c.px(8, 1, "x"); c.px(9, 1, "y"); c.rect(8, 0, 2, 1, "y")
  c.hline(2, 3, 14, "y"); c.hline(2, 4, 14, "Y")
  c.line(2, 5, 0, 10, "Y"); c.line(3, 5, 5, 10, "Y"); c.line(14, 5, 12, 10, "Y"); c.line(15, 5, 17, 10, "Y")
  c.rect(0, 10, 6, 2, "y"); c.hline(1, 12, 4, "Y"); c.hline(0, 10, 6, "x")
  c.rect(12, 10, 6, 2, "y"); c.hline(13, 12, 4, "Y"); c.hline(12, 10, 6, "x")
  c.rect(5, 15, 8, 1, "y"); c.rect(3, 16, 12, 2, "Y"); c.hline(3, 16, 12, "y")
})
bicon("b_bastion", (c) => {
  c.rect(0, 9, 18, 9, "u"); c.rect(0, 15, 18, 3, "t"); c.hline(0, 9, 18, "W")
  for (let y = 11; y < 18; y += 3) for (let x = (y % 2) * 2; x < 18; x += 5) c.hline(x, y, 3, "t")
  c.rect(5, 2, 8, 16, "W"); c.rect(11, 2, 2, 16, "u"); c.vline(5, 2, 16, "w"); c.hline(5, 17, 8, "t")
  c.rect(4, 2, 10, 2, "W"); c.hline(4, 3, 10, "t")
  for (const x of [4, 7, 10, 13]) c.rect(x, 0, 1, 2, "w")
  c.rect(8, 6, 2, 4, "E"); c.rect(7, 12, 4, 6, "E"); c.px(7, 12, "t"); c.px(10, 12, "t")
  for (const x of [0, 2, 15, 17]) c.px(x, 8, "W")
  c.px(1, 5, "r"); c.px(2, 5, "r"); c.px(1, 6, "R"); c.vline(0, 4, 5, "b")
})
bicon("b_bank", (c) => {
  c.poly([9, 0, 17, 5, 0, 5], "W"); c.poly([9, 2, 13, 4, 5, 4], "u"); c.hline(0, 5, 18, "t")
  c.rect(1, 6, 16, 9, "E")
  for (const x of [1, 5, 11, 15]) { c.rect(x, 6, 2, 9, "W"); c.vline(x + 1, 6, 9, "u") }
  c.rect(0, 15, 18, 3, "u"); c.hline(0, 15, 18, "W"); c.hline(0, 17, 18, "t")
  c.circ(9, 10, 2, "y"); c.px(8, 9, "x"); c.px(10, 11, "Y"); c.px(9, 10, "Y")
  c.rect(7, 13, 5, 2, "y"); c.hline(7, 13, 5, "x"); c.px(11, 14, "Y")
})
bicon("b_caravanserai", (c) => {
  c.rect(0, 7, 18, 11, "s"); c.rect(14, 7, 4, 11, "S"); c.hline(0, 7, 18, "z"); c.hline(0, 17, 18, "Z")
  for (let x = 0; x < 18; x += 3) c.rect(x, 5, 2, 2, "s")
  c.rect(6, 11, 6, 7, "E"); c.hline(7, 10, 4, "E"); c.px(6, 11, "S"); c.px(11, 11, "S")
  c.poly([1, 5, 5, 0, 9, 5], "r"); c.poly([5, 0, 9, 5, 6, 5], "R"); c.px(5, 0, "y")
  c.px(14, 12, "y"); c.px(15, 12, "y"); c.px(14, 13, "Y"); c.px(2, 12, "Z"); c.px(3, 14, "Z")
})
bicon("b_armory", (c) => {
  c.line(2, 0, 15, 13, "W"); c.line(3, 0, 16, 13, "u"); c.line(15, 0, 2, 13, "W"); c.line(14, 0, 1, 13, "u")
  c.rect(0, 13, 4, 2, "b"); c.rect(14, 13, 4, 2, "b"); c.px(1, 15, "y"); c.px(16, 15, "y")
  c.poly([5, 5, 13, 5, 13, 11, 9, 17, 5, 11], "r"); c.poly([9, 5, 13, 5, 13, 11, 9, 17], "R")
  c.rect(8, 7, 2, 7, "y"); c.rect(6, 9, 6, 2, "y"); c.px(8, 7, "x")
})
bicon("b_shipyard", (c) => {
  c.rect(0, 15, 18, 3, "i"); c.hline(0, 17, 18, "o"); c.px(3, 16, "I"); c.px(13, 16, "I")
  c.poly([1, 8, 17, 8, 14, 14, 4, 14], "l"); c.hline(1, 8, 17, "L"); c.hline(4, 14, 11, "B")
  for (let x = 4; x < 15; x += 3) c.vline(x, 9, 5, "b")
  c.vline(9, 0, 8, "B"); c.line(9, 0, 14, 6, "b"); c.line(9, 0, 4, 6, "b")
  c.rect(0, 13, 3, 2, "b"); c.rect(15, 13, 3, 2, "b")
})
bicon("b_guildhall", (c) => {
  c.rect(1, 8, 16, 10, "z"); c.rect(13, 8, 4, 10, "s"); c.hline(1, 17, 16, "b")
  c.poly([0, 8, 9, 0, 18, 8], "b"); c.poly([9, 0, 18, 8, 10, 8], "B"); c.hline(0, 8, 18, "B")
  c.vline(1, 9, 9, "b"); c.vline(16, 9, 9, "b"); c.vline(6, 9, 9, "b"); c.vline(11, 9, 9, "b"); c.hline(1, 12, 16, "b")
  c.rect(7, 13, 4, 5, "E")
  c.circ(9, 5, 2, "y"); c.px(9, 5, "B"); c.px(9, 2, "x"); c.px(6, 5, "y"); c.px(12, 5, "Y")
})
bicon("b_university", (c) => {
  c.poly([0, 7, 9, 1, 18, 7], "d"); c.poly([9, 1, 18, 7, 10, 7], "D"); c.px(9, 0, "y")
  c.rect(0, 7, 18, 2, "w"); c.hline(0, 8, 18, "u")
  c.rect(1, 9, 16, 7, "W"); for (const x of [2, 6, 11, 15]) c.vline(x, 9, 7, "u")
  c.rect(7, 11, 4, 5, "E")
  c.rect(6, 3, 6, 3, "w"); c.vline(9, 3, 3, "t"); c.hline(6, 6, 6, "t")
  c.rect(0, 16, 18, 2, "u"); c.hline(0, 16, 18, "W")
})
bicon("b_amphitheater", (c) => {
  c.clip((x, y) => y <= 15, () => { c.ellipse(9, 15, 9, 13, "t"); c.ellipse(9, 15, 8, 11, "W"); c.ellipse(9, 15, 6, 8, "u"); c.ellipse(9, 15, 4, 5, "W"); c.ellipse(9, 15, 2, 2, "s") })
  c.rect(0, 16, 18, 2, "t"); c.hline(0, 16, 18, "u")
  for (const x of [1, 5, 12, 16]) c.rect(x, 12, 1, 4, "E")
  c.px(9, 14, "r"); c.px(8, 15, "y"); c.px(10, 15, "d")
})
bicon("b_observatory", (c) => {
  c.rect(3, 10, 12, 8, "W"); c.rect(12, 10, 3, 8, "u"); c.hline(3, 17, 12, "t"); c.rect(7, 13, 3, 5, "E")
  c.clip((x, y) => y < 10, () => { c.ellipse(9, 10, 7, 7, "d"); c.clip((x) => x > 10, () => c.ellipse(9, 10, 7, 7, "D")) })
  c.line(9, 9, 14, 3, "E"); c.line(10, 9, 15, 3, "t"); c.hline(2, 10, 14, "w")
  c.px(2, 2, "x"); c.px(1, 2, "y"); c.px(3, 2, "y"); c.px(2, 1, "y"); c.px(2, 3, "y"); c.px(16, 1, "x"); c.px(6, 0, "w")
})
bicon("b_sewer", (c) => {
  c.rect(0, 0, 18, 18, "t"); for (let y = 2; y < 18; y += 3) for (let x = (y % 2) * 2; x < 18; x += 5) c.hline(x, y, 3, "T")
  c.clip((x, y) => y <= 12, () => c.ellipse(9, 12, 6, 9, "E")); c.rect(3, 12, 13, 6, "E")
  c.rect(3, 14, 13, 4, "C"); c.hline(3, 14, 13, "c"); c.px(6, 16, "v"); c.px(11, 15, "v"); c.px(13, 17, "v")
  c.hline(0, 0, 18, "u")
})
bicon("b_wonder", (c) => {
  for (const [x, y, w] of [[0, 14, 18], [2, 11, 14], [4, 8, 10]]) { c.rect(x, y, w, 4, "y"); c.hline(x, y, w, "x"); c.rect(x + w - 2, y + 1, 2, 3, "Y") }
  c.rect(7, 8, 4, 10, "z"); for (let y = 9; y < 18; y += 2) c.hline(7, y, 4, "S")
  c.circ(9, 3, 3, "y"); c.circ(9, 3, 2, "x"); c.px(8, 2, "w")
  c.px(4, 3, "a"); c.px(14, 3, "a"); c.px(5, 0, "a"); c.px(13, 0, "a"); c.px(5, 6, "a"); c.px(13, 6, "a")
})
// ---- Národní stavby (src/game/data.ts: NATION_BUILDING): každý národ má vlastní obrázek místo běžné stavby.
// Aurané – Říční sýpka: hliněná sila na břehu řeky, obilí a sluneční kotouč.
bicon("b_n_aur", (c) => {
  c.rect(0, 14, 18, 4, "i"); c.hline(0, 14, 18, "v"); c.hline(0, 16, 18, "o"); c.px(3, 15, "w"); c.px(12, 15, "w"); c.px(8, 17, "I")
  for (const [x, w, top] of [[2, 6, 4], [9, 7, 6]]) {
    c.rect(x, top + 3, w, 14 - top - 3, "s"); c.rect(x + w - 2, top + 3, 2, 14 - top - 3, "S"); c.vline(x, top + 3, 14 - top - 3, "z")
    c.clip((px, py) => py < top + 4, () => { c.ellipse(x + (w >> 1), top + 4, w >> 1, 4, "z"); c.clip((px) => px > x + w / 2, () => c.ellipse(x + (w >> 1), top + 4, w >> 1, 4, "s")) })
    c.hline(x, top + 4, w, "Z"); c.rect(x + 2, 11, 2, 3, "E")
  }
  c.circ(15, 2, 2, "y"); c.px(15, 2, "x"); c.px(14, 1, "x")
  c.vline(0, 9, 5, "G"); c.px(0, 8, "y"); c.px(1, 10, "y"); c.vline(17, 9, 5, "G"); c.px(17, 8, "y"); c.px(16, 10, "y")
})
// Kharové – Kovárna: kamenná výheň s ohněm, komín s jiskrami a kovadlina.
bicon("b_n_khar", (c) => {
  c.rect(1, 6, 12, 12, "t"); c.rect(10, 6, 3, 12, "T"); c.hline(1, 6, 12, "u"); c.vline(1, 6, 12, "u")
  for (let y = 9; y < 18; y += 3) for (let x = 2 + (y % 2) * 2; x < 12; x += 4) c.hline(x, y, 2, "T")
  c.rect(8, 0, 4, 6, "T"); c.vline(8, 0, 6, "t"); c.hline(8, 0, 4, "u")
  c.rect(3, 10, 6, 8, "E"); c.hline(4, 9, 4, "E")
  c.rect(4, 14, 4, 4, "r"); c.rect(5, 13, 2, 4, "a"); c.px(5, 15, "y"); c.px(6, 14, "y"); c.px(5, 12, "y"); c.px(6, 16, "x")
  c.px(12, 1, "a"); c.px(12, 3, "y"); c.px(13, 2, "a"); c.px(13, 0, "y"); c.px(9, 1, "E"); c.px(10, 2, "E")
  c.rect(13, 12, 5, 2, "U"); c.hline(13, 12, 5, "t"); c.px(12, 12, "U"); c.rect(14, 14, 3, 2, "U"); c.rect(13, 16, 5, 2, "T"); c.hline(13, 16, 5, "t")
})
// Thalassové – Maják: bílá věž s modrými pruhy na skále, světlo a příboj.
bicon("b_n_thal", (c) => {
  c.rect(0, 14, 18, 4, "i"); c.hline(0, 16, 18, "o"); c.hline(0, 17, 18, "O"); c.px(2, 15, "v"); c.px(15, 15, "v"); c.px(16, 14, "w")
  c.poly([3, 15, 6, 11, 12, 11, 15, 15], "t"); c.hline(6, 11, 6, "u"); c.px(4, 14, "T"); c.px(13, 13, "T"); c.hline(3, 15, 12, "T")
  c.poly([7, 11, 8, 4, 10, 4, 11, 11], "w"); c.poly([10, 4, 11, 11, 10, 11], "W")
  c.hline(7, 9, 4, "d"); c.hline(8, 6, 3, "d"); c.px(10, 9, "D"); c.px(10, 6, "D")
  c.rect(7, 2, 5, 2, "x"); c.px(9, 2, "w"); c.hline(7, 4, 5, "D"); c.poly([7, 2, 9, 0, 11, 2], "r"); c.px(10, 1, "R")
  c.hline(2, 2, 4, "x"); c.hline(13, 2, 4, "x"); c.px(1, 1, "y"); c.px(17, 3, "y"); c.px(0, 3, "y"); c.px(16, 1, "y")
})
// Sylvané – Posvátný háj: starý strom s fialovými lampiony a kamenný oltář.
bicon("b_n_sylv", (c) => {
  c.rect(0, 15, 18, 3, "G"); c.hline(0, 15, 18, "g"); c.px(3, 16, "H"); c.px(13, 17, "H"); c.px(8, 16, "m")
  c.rect(8, 8, 3, 8, "b"); c.vline(8, 8, 8, "l"); c.vline(10, 8, 8, "B"); c.px(7, 15, "b"); c.px(11, 15, "B")
  c.ellipse(9, 5, 8, 5, "G"); c.ellipse(8, 4, 6, 4, "g"); c.ellipse(6, 3, 3, 2, "m"); c.px(5, 2, "h"); c.px(12, 3, "m")
  c.clip((x, y) => y > 6, () => c.ellipse(9, 5, 8, 5, "H"))
  c.px(3, 8, "V"); c.px(3, 9, "X"); c.px(14, 9, "V"); c.px(14, 10, "X"); c.px(6, 10, "V"); c.px(12, 7, "V")
  c.rect(1, 12, 5, 3, "u"); c.hline(1, 12, 5, "W"); c.px(3, 13, "V"); c.rect(13, 13, 4, 2, "t"); c.hline(13, 13, 4, "u")
})
// Tarkové – Chánova stáj: jurta s praporem, ohrada a kůň.
bicon("b_n_tark", (c) => {
  c.rect(0, 15, 18, 3, "p"); c.hline(0, 15, 18, "q"); c.px(4, 16, "P"); c.px(14, 17, "P")
  c.rect(1, 9, 11, 7, "z"); c.rect(9, 9, 3, 7, "s"); c.hline(1, 12, 11, "a"); c.hline(1, 13, 11, "r")
  c.poly([0, 9, 6, 3, 12, 9], "s"); c.poly([6, 3, 12, 9, 7, 9], "S"); c.hline(0, 9, 13, "Z"); c.px(6, 2, "E")
  c.rect(5, 12, 3, 4, "E"); c.px(5, 12, "B"); c.px(7, 12, "B")
  c.vline(6, 0, 3, "b"); c.rect(7, 0, 3, 2, "a"); c.px(9, 1, "r")
  c.rect(13, 10, 4, 3, "b"); c.hline(13, 10, 4, "l"); c.rect(16, 8, 2, 3, "b"); c.px(17, 8, "l"); c.px(16, 7, "B"); c.px(12, 11, "B")
  c.vline(13, 13, 3, "B"); c.vline(16, 13, 3, "B")
})
// Zahirové – Bazar: kupole s půlměsícem, pruhovaná markýza a hromádky koření.
bicon("b_n_zahi", (c) => {
  c.rect(1, 8, 16, 10, "z"); c.rect(13, 8, 4, 10, "s"); c.hline(1, 17, 16, "S")
  c.clip((x, y) => y < 8, () => { c.ellipse(9, 8, 5, 6, "c"); c.clip((x) => x > 10, () => c.ellipse(9, 8, 5, 6, "C")); c.px(6, 4, "v"); c.px(7, 3, "v") })
  c.vline(9, 0, 2, "y"); c.px(10, 0, "x")
  c.hline(1, 8, 16, "Z")
  for (let x = 1; x < 17; x++) { const k = Math.floor((x - 1) / 2) % 2 ? "w" : "c"; c.vline(x, 9, 2, k); c.px(x, 11, k === "w" ? "W" : "C") }
  c.rect(7, 13, 4, 5, "E"); c.hline(8, 12, 2, "E")
  c.rect(2, 15, 3, 2, "a"); c.px(3, 14, "a"); c.rect(13, 15, 3, 2, "y"); c.px(14, 14, "x"); c.px(5, 16, "r"); c.px(12, 16, "g")
})
// Morvané – Kamenný akvadukt: dvě patra bílých oblouků, voda nahoře a lešení kameníků.
bicon("b_n_morv", (c) => {
  c.rect(0, 1, 18, 2, "c"); c.hline(0, 1, 18, "v"); c.px(5, 2, "w"); c.px(12, 2, "w"); c.px(16, 2, "C")
  c.rect(0, 3, 18, 15, "W"); c.hline(0, 3, 18, "w"); c.hline(0, 10, 18, "u"); c.hline(0, 11, 18, "w")
  for (const x of [1, 5, 9, 13]) { c.rect(x, 6, 3, 4, "_"); c.px(x + 1, 5, "_"); c.vline(x + 3, 5, 5, "u") }
  for (const x of [1, 7, 13]) { c.rect(x, 14, 4, 4, "_"); c.hline(x + 1, 13, 2, "_"); c.vline(x + 4, 13, 5, "u") }
  c.px(0, 16, "t"); c.px(6, 16, "t"); c.px(12, 16, "t"); c.hline(0, 17, 1, "t")
  c.px(4, 8, "t"); c.px(8, 8, "t"); c.px(12, 8, "t"); c.px(17, 8, "t")
})
// Lumenové – Skriptorium: psací pult se svitkem, brkem a svící pod klenutým oknem.
bicon("b_n_lume", (c) => {
  c.rect(0, 0, 18, 18, "X"); c.rect(1, 1, 16, 12, "D"); c.box(0, 0, 18, 18, "E")
  c.clip((x, y) => y < 8, () => c.ellipse(9, 8, 5, 7, "I")); c.rect(5, 8, 9, 3, "I"); c.vline(9, 2, 9, "D"); c.hline(5, 6, 9, "D"); c.px(7, 4, "w"); c.px(11, 8, "v")
  c.rect(1, 12, 16, 2, "l"); c.hline(1, 12, 16, "L"); c.rect(2, 14, 2, 4, "b"); c.rect(14, 14, 2, 4, "b")
  c.rect(4, 9, 8, 3, "w"); c.hline(5, 10, 5, "u"); c.px(4, 9, "z"); c.px(11, 9, "z"); c.px(4, 11, "s"); c.px(11, 11, "s")
  c.line(12, 10, 15, 5, "w"); c.px(15, 4, "r"); c.px(12, 11, "E")
  c.rect(2, 8, 2, 4, "z"); c.px(2, 7, "y"); c.px(3, 6, "x"); c.px(2, 6, "a")
})
bicon("b_mill", (c) => {
  c.rect(0, 15, 18, 3, "i"); c.hline(0, 16, 18, "o"); c.hline(0, 17, 18, "O"); c.px(3, 15, "v"); c.px(14, 15, "v")     // potok
  c.rect(9, 7, 8, 8, "l"); c.vline(16, 7, 8, "b"); c.hline(9, 7, 8, "L")                                          // mlýnek
  c.poly([8, 7, 13, 2, 18, 7], "B"); c.line(8, 7, 13, 2, "b"); c.px(13, 2, "E")                                   // střecha z kůry
  c.rect(12, 10, 2, 5, "E"); c.px(15, 9, "E")                                                                   // dvířka, okénko
  c.ellipse(5, 10, 5, 5, "b"); c.ellipse(5, 10, 4, 4, "i"); c.ellipse(5, 10, 3, 3, "l")                         // kolo
  c.hline(1, 10, 9, "B"); c.vline(5, 6, 9, "B"); c.line(2, 7, 8, 13, "B"); c.line(2, 13, 8, 7, "B")             // loukotě
  c.rect(4, 9, 3, 3, "L"); c.px(5, 10, "E")                                                                     // náboj
  for (const [x, y] of [[5, 4], [11, 10], [5, 16], [0, 10], [1, 6], [9, 6], [1, 14], [9, 14]]) c.px(x, y, "L")   // lopatky
  c.px(1, 15, "w"); c.px(9, 15, "w"); c.px(10, 14, "v")                                                         // šplouchanec
})
bicon("b_dryer", (c) => {
  c.rect(0, 16, 18, 2, "G"); c.hline(0, 16, 18, "g")                                                            // tráva
  c.vline(2, 5, 12, "b"); c.vline(15, 5, 12, "B"); c.vline(3, 5, 12, "l")                                       // kůly
  c.poly([0, 5, 9, 0, 18, 5], "S"); c.poly([9, 0, 18, 5, 10, 5], "Z"); c.hline(0, 5, 18, "Z"); c.line(0, 5, 9, 0, "s")  // došková stříška
  for (const y of [7, 11]) c.hline(2, y, 14, "E")                                                               // šňůry
  for (const [x, col, hi] of [[5, "r", "a"], [8, "Y", "y"], [11, "r", "a"]]) { c.rect(x, 8, 2, 2, col); c.px(x, 8, hi) }      // sušené plody
  for (const [x, col, hi] of [[6, "b", "l"], [9, "S", "z"], [12, "b", "l"]]) { c.rect(x, 12, 2, 2, col); c.px(x, 12, hi); c.px(x, 14, col) }  // houby a klasy
})
bicon("b_sawmill", (c) => {
  c.rect(0, 16, 18, 2, "B"); c.hline(0, 16, 18, "b")                                                            // zem
  c.rect(1, 9, 16, 4, "l"); c.hline(1, 9, 16, "L"); c.hline(1, 12, 16, "b")                                     // kláda
  c.ellipse(15, 11, 2, 2, "L"); c.px(15, 11, "b"); c.ellipse(2, 11, 1, 2, "b")                                  // řez s letokruhy
  for (const x of [3, 12]) { c.line(x - 2, 16, x, 12, "B"); c.line(x + 2, 16, x, 12, "E") }                     // koza
  c.poly([5, 2, 12, 2, 11, 9, 6, 9], "W"); c.vline(11, 3, 6, "u"); c.vline(6, 3, 6, "w")                        // list pily
  for (let x = 6; x <= 10; x += 2) c.px(x, 9, "t")                                                              // zuby
  c.rect(4, 0, 10, 2, "b"); c.hline(4, 0, 10, "l"); c.px(4, 1, "E"); c.px(13, 1, "E")                           // rukojeť
  c.px(8, 13, "z"); c.px(9, 14, "s"); c.px(7, 15, "z"); c.px(10, 15, "s"); c.px(8, 15, "S")                     // piliny
})
bicon("b_pantry", (c) => {
  c.rect(0, 0, 18, 18, "B"); c.clip((x, y) => y <= 9, () => c.ellipse(9, 9, 8, 8, "E")); c.rect(1, 9, 16, 9, "E")   // nora pod kořeny
  c.hline(0, 0, 18, "w"); c.hline(0, 1, 18, "W"); c.px(3, 2, "w"); c.px(12, 2, "w"); c.px(15, 2, "W")           // sníh nahoře
  for (const y of [8, 13]) { c.hline(1, y, 16, "l"); c.hline(1, y + 1, 16, "b") }                               // police
  for (const [x, y] of [[3, 5], [7, 5], [11, 5]]) { c.rect(x, y, 3, 3, "Y"); c.hline(x, y, 3, "b"); c.px(x, y + 1, "y") }   // žaludy
  c.rect(14, 4, 2, 4, "r"); c.px(14, 4, "a")                                                                    // šípky
  for (const x of [2, 6]) { c.rect(x, 10, 3, 3, "t"); c.hline(x, 10, 3, "l"); c.px(x, 11, "u") }                // hrnce
  c.rect(10, 10, 5, 3, "S"); c.hline(10, 10, 5, "z"); c.px(12, 11, "Z")                                         // pytel zrní
  c.rect(3, 15, 4, 3, "a"); c.px(3, 15, "x"); c.rect(9, 15, 6, 3, "l"); c.hline(9, 15, 6, "L"); c.vline(12, 15, 3, "b")  // dýně a bedna
})
bicon("b_harbor", (c) => {
  c.rect(0, 14, 18, 4, "i"); c.rect(7, 11, 11, 3, "i"); c.hline(0, 16, 18, "o"); c.hline(0, 17, 18, "O")       // water
  c.rect(9, 8, 9, 3, "B"); c.hline(9, 8, 9, "l"); c.hline(10, 10, 7, "E"); c.px(9, 10, "i"); c.px(17, 10, "i"); c.px(9, 9, "b") // moored boat
  c.hline(8, 11, 10, "v"); c.px(11, 11, "w"); c.px(15, 11, "w")
  c.vline(12, 0, 8, "b"); c.poly([13, 1, 13, 6, 17, 6], "w"); c.hline(13, 6, 5, "W"); c.px(13, 1, "y")         // mast + sail
  c.rect(7, 12, 11, 2, "l"); c.hline(7, 12, 11, "L")                                                           // pier
  for (const x of [9, 13, 17]) c.vline(x, 14, 3, "b")
  c.hline(10, 15, 2, "v"); c.hline(14, 15, 2, "v"); c.px(11, 14, "o"); c.px(15, 14, "o")
  c.rect(2, 4, 5, 10, "w"); c.vline(6, 4, 10, "W"); c.vline(5, 4, 10, "W")                                      // lighthouse
  for (const y of [6, 10]) { c.rect(2, y, 5, 2, "r"); c.rect(5, y, 2, 2, "R") }
  c.hline(1, 4, 7, "T"); c.rect(2, 1, 5, 3, "y"); c.rect(3, 2, 2, 1, "x"); c.vline(6, 1, 3, "Y"); c.hline(2, 0, 5, "R"); c.px(4, 0, "r")
  c.rect(0, 14, 9, 4, "t"); c.hline(0, 14, 9, "u"); c.px(8, 14, "i"); c.px(8, 15, "i"); c.px(2, 16, "T"); c.px(5, 15, "T"); c.px(6, 17, "T"); c.rect(3, 12, 2, 2, "E")
})

// ---------------------------------------------------------------- 9-slice frames 24x24 (8px borders)
pal({ "7": "#2a3352", "8": "#1e2540", "9": "#3a4670", "0": "#c9902e", "@": "#7a4a16", "%": "#dba842", "&": "#a86e20" })
sprite("ui_panel", { w: 24, h: 24 },
  rect(0, 0, 24, 24, "k"), rect(1, 1, 22, 22, "y"), rect(2, 2, 21, 21, "Y"), rect(2, 2, 20, 20, "0"),
  rect(3, 3, 18, 18, "@"), rect(4, 4, 16, 16, "k"), rect(5, 5, 14, 14, "8"), rect(5, 5, 14, 1, "8"), rect(6, 6, 13, 13, "7"),
  hline(1, 1, 22, "x"), vline(1, 1, 22, "x"),
  // corner studs
  ...[[1, 1], [19, 1], [1, 19], [19, 19]].flatMap(([x, y]) => [rect(x, y, 4, 4, "y"), rect(x + 1, y + 1, 3, 3, "Y"), rect(x + 1, y + 1, 2, 2, "x"), px(x + 3, y + 3, "@")]),
  px(6, 6, "9"), px(17, 6, "9"), px(6, 17, "9"), px(17, 17, "9"))
const button = (name, face, hi, lo, edge, down) => sprite(name, { w: 24, h: 24 },
  rect(1, 0, 22, 24, "k"), rect(0, 1, 24, 22, "k"),
  rect(1, 1, 22, 22, down ? lo : hi), rect(down ? 1 : 3, down ? 1 : 3, 20, 20, down ? hi : lo), rect(3, 3, 18, 18, face),
  down ? rect(3, 3, 18, 2, edge) : rect(3, 19, 18, 2, edge),
  down ? rect(1, 1, 22, 2, "@") : px(2, 2, "x"), px(1, 1, "k"), px(22, 1, "k"), px(1, 22, "k"), px(22, 22, "k"))
button("ui_button", "0", "%", "@", "&", false)
button("ui_button_hover", "%", "x", "&", "0", false)
button("ui_button_down", "&", "0", "@", "@", true)
