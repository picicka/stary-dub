// ---------------------------------------------------------------- units: 20x20 art + outline = 22x22
const UNITS = {
  settler: `
    ....................
    ....................
    ........qqq.........
    ......qqqqqqq.......
    .......Bffff..b.....
    .......Bffkf..b.....
    ..wwW..Bffff..b.....
    ..wwW...Fff...b.....
    .LLLlMNNNNNN..b.....
    .LLLlFMNNNNNNfb.....
    .LbLlFMNNNNN..b.....
    .LLLlFMNNNNN..b.....
    .LLLl.MNNNNN..b.....
    .lllB.BBBBBB..b.....
    ......MMMNNN..b.....
    .......FF.ff..b.....
    .......FF.ff..b.....
    .......FF.ff..b.....
    .......BB.BB..b.....
    .......BBB.BBBb.....`,
  // Kupec: krosna vyšší než hlava, klobouk a hůl.
  trader: `
    ..B.B...............
    ..YbY....llll.......
    .bLLLb...NNNN.......
    .bLlLb.bbbbbbbb.....
    .bLLLb..Bffff..b....
    .blllb..Bffkf..b....
    .bLLLb..Bffff..b....
    .bLlLb...Fff...b....
    .bLLLBMNNNNNN..b....
    .blllBFMNNNNNNfb....
    .bLLLBFMNNNNN..b....
    .bLlLBFMNyNNN..b....
    .bbbbb.MNNNNN..b....
    .b.....BBBBBB..b....
    .......MMMNNN..b....
    ........FF.ff..b....
    ........FF.ff..b....
    ........FF.ff..b....
    ........BB.BB..b....
    ........BBB.BBBb....`,
  worker: `
    ....................
    ...........tuuuut...
    ..........tu.l..ut..
    .......BBBBB.l...t..
    .......NNNNN.l......
    .......Bffkf.l......
    .......Bffff.l......
    ........Fff..l......
    .....MNNNNNN.l......
    .....FMNNNNNNf......
    .....FMNNNNN.l......
    .....FMLLLLL.l......
    ......MLLLLL.l......
    ......BBBBBB.l......
    ......lLLLLL........
    .......FF.ff........
    .......FF.ff........
    .......FF.ff........
    .......BB.BB........
    .......BBB.BBB......`,
  scout: `
    ....................
    ....................
    ....................
    ........BBBBB.......
    ........NNNNN.......
    ........Bffkf.......
    ........Bffff...l...
    .........Fff...l....
    ...MM.MNNNNN..l.....
    ..MMMMFMNNNNNfl.....
    ..MMMM.MNNNN.l......
    ...MMM.MNNNN.l......
    ....MM.BBBBBl.......
    .......MMNNNl.......
    ......FFF.fff.......
    .....FF....ff.......
    ....FF......ff......
    ...BB.......ff......
    ...B........BBB.....
    ....................`,
  warrior: `
    ....................
    ..............lL....
    .............lLLb...
    .......BBBBB.lLLb...
    .......Bffff.lLbb...
    .......Bffkf..lb....
    .......Bffff..b.....
    ........Fff...b.....
    ..lll.MNNNNN..b.....
    .lLLLl.MNNNNNfb.....
    .lLBLl.MNNNNffb.....
    .lLLBl.MNNNN........
    .lBLLl.MNNNN........
    .lLLLl.BBBBB........
    ..lll..lLlLl........
    .......FF.ff........
    .......FF.ff........
    .......FF.ff........
    .......BB.BB........
    .......BBB.BBB......`,
  spearman: `
    ..................w.
    .................wu.
    ................l...
    .......BBBBB...l....
    .......Bffff...l....
    .......Bffkf..l.....
    .......Bffff..l.....
    ........Fff..l......
    .....lLLLLLL.l......
    .....FlLMMMMfl......
    .....FlMNNNNM.......
    .....FMNNNNNNM......
    ......MNNwwNNM......
    ......MNNNNNNM......
    ......lMNNNNM.......
    .......FMMMMf.......
    .......FF.ff........
    .......FF.ff........
    .......BB.BB........
    .......BBB.BBB......`,
  archer: `
    ....................
    ....................
    ....................
    ...w...BBBBB..b.....
    ...wW..Bffff...b....
    ..bbb..Bffkf...b....
    ..bbb..Bffff....b...
    ..bbb...Fff.....b...
    ..bbbMNNNNNN....b...
    ...bbFMNNNNNNNflbuw.
    ...bbFMNNNNN....b...
    ....bFMNNNNN....b...
    ......MNNNNN....b...
    ......BBBBBB...b....
    ......MMMNNN...b....
    .......FF.ff..b.....
    .......FF.ff........
    .......FF.ff........
    .......BB.BB........
    .......BBB.BBB......`,
  crossbow: `
    ....................
    ....................
    ....................
    .......uuuuu........
    .......uffffu.......
    .......uffkfu.......
    .......Bffff........
    ........Fff.........
    ......MNNNNNN...t...
    .....FMNNNNNNf..t...
    .....FMNNNNNbbbbtW..
    .....FMNNNNNNf..t...
    ......MNNNNNN...t...
    ......BBBBBBB.......
    ......MMMNNNN.......
    .......FF.ff........
    .......FF.ff........
    .......FF.ff........
    .......BB.BB........
    .......BBB.BBB......`,
  swordsman: `
    ..............w.....
    ..............w.....
    .......uuuu...w.....
    ......uuWWuu..w.....
    ......uWWWWu..w.....
    ......tffkft..w.....
    ......tffutt..w.....
    ........Fff...w.....
    .....tuuuuuu.yyy....
    ....MMMMuuuuuufB....
    ...MNNNNMuuu..B.....
    ...MNNwNMuuu........
    ...MNwwNMuuu........
    ...MNNwNMBBB........
    ....MNNMtuuu........
    .....MM.F.ff........
    .......FF.ff........
    .......FF.ff........
    .......BB.BB........
    .......BBB.BBB......`,
  axeman: `
    ....................
    ..............bWW...
    ..............bWWW..
    .......BBBBB..bWWWu.
    .......Bffff..bWWWu.
    .......Bffkf..bWWu..
    .......BfBBB..buu...
    ........BBB...b.....
    ....lLLLLLLLl.b.....
    ....lLlNNNNLLfb.....
    .....FMNNNNN.fb.....
    .....FMNNNNN..b.....
    ......MNNNNN..b.....
    ......BBBBBB..b.....
    ......lLlLlL..b.....
    .......FF.ff..b.....
    .......FF.ff........
    .......FF.ff........
    .......ll.ll........
    .......lll.lll......`,
  hoplite: `
    ........NNN.........
    ......NNNNNN...w....
    ......NMyyyyy..W....
    ......NyyxyyY..l....
    ......MyyyyyY..l....
    .......ykkfY...l....
    .......yyffY...l....
    ........Fff....l....
    .....MMMMMLLL..l....
    ....MNNNNNMLLLfl....
    ...MNNNNNNNMLL.l....
    ...MNNNwNNNML..l....
    ...MNNwwwNNML..l....
    ...MNNNwNNNMB..l....
    ...MNNNNNNNMN..l....
    ....MNNNNNMff..l....
    .....MMMMM.ff..l....
    .......FF..ff..l....
    .......yy..yy..l....
    .......BBB.BBB.l....`,
  hunter: `
    ....................
    ....................
    ........NNNN........
    .......NNNNNN.......
    ......NNMffff...b...
    ......NNMffkf....b..
    ......MNMffff....b..
    .....MNNNFff......b.
    ....MNNNbbbbb.....b.
    ....MNNMbbbbbbbf..b.
    ....MNNMbbbbb.....b.
    ...MNNNMbbbbb.....b.
    ...MNNNMbbbbb....b..
    ...MNNM.BBBBB....b..
    ...MMM..HHGGG...b...
    ........FF.ff.......
    ........FF.ff.......
    ........FF.ff.......
    ........BB.BB.......
    ........BBB.BBB.....`,
  horseman: `
    ............w.......
    .......BBBB.W.......
    .......Bfff.l.......
    .......Bfkf.l...BB..
    ........ff..l..Blll.
    ......MNNNN.l.BllklL
    ......MNNNNNf.BlllLL
    ......MNNNN.l.Blll..
    ......MNNNN.lBlll...
    ..B.llMMNNNlllll....
    .BB.llNFFNNlllll....
    .BB.lllFFllllllb....
    .B..llllBBlllllb....
    .B..lbbbbbbbbllb....
    ....lb.bb...bl.b....
    ....l..b....l..b....
    ....l..b....l..b....
    ....l..b....l..b....
    ....B..B....B..B....
    ....................`,
  chariot: `
    ....................
    ....................
    ....BBBB............
    ....Bfff.b..........
    ....Bfkf..b.........
    .....ff...b......BB.
    ...MNNNN..b.....Blll
    ...MNNNNNfb....Bllkl
    ...MNNNN..b....BllLL
    ...MNNNN.b....Blll..
    .MMMMMMMM..lllllll..
    .MNNNNNNN.llllllll..
    .MNNNNNNNBBllllllb..
    .MNbbbNNN.lbbbbblb..
    ..bbLbb...l.b..l.b..
    ..bLBLb...l.b..l.b..
    ..bbLbb...l.b..l.b..
    ...bbb....B.B..B.B..
    ....................
    ....................`,
  catapult: `
    ....................
    ................tt..
    ...............tuut.
    ..............BLtt..
    .........N...LLB....
    .........NN.LL......
    .........bNLL.......
    .........bLL........
    ........lLLl........
    .......lLL.bl.......
    ......LLl..bl.......
    ..TTTLLl....bl......
    ..TtTTl......bl.....
    ..TTTTl......bl.....
    .bbbbbbbbbbbbbbbbb..
    .lllbBBblllllbBBbl..
    ...bBllBb...bBllBb..
    ...bBllBb...bBllBb..
    ....bBBb.....bBBb...
    ....................`,
  ram: `
    ....................
    ....................
    ....................
    ....NNNNNNNNNNN.....
    ...NNMNNNMNNNMNN....
    ..MMMMMMMMMMMMMMM...
    ..b.l.........l.b...
    ..b..l.......l..b...
    ..b...l.....l...b...
    .TtLLLLLLLLLLLLLbl..
    TuttLLlLLLLlLLLLBl..
    TutBBBBBBBBBBBBBbl..
    .Tt.b...........b...
    ..b.b...........b...
    .bbbbbbbbbbbbbbbbb..
    .lllbBBblllllbBBbl..
    ...bBllBb...bBllBb..
    ...bBllBb...bBllBb..
    ....bBBb.....bBBb...
    ....................`,
  tower: `
    ...............bNN..
    ...............bM...
    ....L....LL....L....
    ....l....ll....l....
    ...LLLLLLLLLLLLLL...
    ...bbbbbbbbbbbbbb...
    ....BlZSZLlZSZLE....
    ....BlZSZNNZSZlE....
    ....BbZSZNMZSZbE....
    ....BlZSZMMZSZlE....
    ....BLZSZlLZSZlE....
    ...BLllZlLllZlLlE...
    ...BbbbbbbbbbbbbE...
    ...BlllLlEElLlllE...
    ...BllLllEELllllE...
    ...BlLlllEEllllLE...
    ..bbbBBbbbbbbBBbbb..
    ....BLlB....BLlB....
    ....BlBB....BlBB....
    .....BB......BB.....`,
  tower_o: `
    ......W.W...b..bNN..
    .....uWub..BBB.bM...
    ....Lfkf.LLfkf.L....
    ....lNNM.llNNM.l....
    ...LLLLLLLLLLLLLL...
    ...bbbbbbbbbbbbbb...
    ....BlZSZLlZSZLE....
    ....BlZSZNNZSZlE....
    ....BbZSZNMZSZbE....
    ....BlZSZMMZSZlE....
    ....BLZSZlLZSZlE....
    ...BLllZlLllZlLlE...
    ...BbbbbbbbbbbbbE...
    ...BlllLlEElLlllE...
    ...BllLllEELllllE...
    ...BlLlllEEllllLE...
    ..bbbBBbbbbbbBBbbb..
    ....BLlB....BLlB....
    ....BlBB....BlBB....
    .....BB......BB.....`,
  manatarms: `
    ........N.....w.....
    .......NN.....w.....
    ......uWWWu...w.....
    ......uWWWu...w.....
    ......uTTTu...w.....
    ......tuTut...w.....
    ......ttutt...w.....
    .......ttt....w.....
    ....tuWWWWWu.yyy....
    ...MMMMMWWuuuutB....
    ...MNNNNMuuu..B.....
    ...MNwwNMuWu........
    ...MNwwNMuuu........
    ...MNNNNMTTT........
    ....MNNM.uuu........
    .....MM.t.ut........
    .......tu.ut........
    .......tu.ut........
    .......TT.TT........
    .......TTT.TTT......`,
  knight: `
    ............w.......
    .......uWWu.W.......
    .......uTTu.l.......
    .......tuut.l...BB..
    ........tt..l..Buuu.
    ......uWWWu.l.BuukuW
    ......uWWWWut.BlllLL
    ......uWWWu.l.Blll..
    ......MNNNN.lBlll...
    ..B.NNMMNNNNNNll....
    .BB.NNNuuNNNNNNl....
    .BB.NNNuuNNNNNMb....
    .B..NNNNTTNNNNMb....
    .B..NMMMMMMMMNMb....
    ....lb.MM...bl.b....
    ....l..b....l..b....
    ....l..b....l..b....
    ....l..b....l..b....
    ....B..B....B..B....
    ....................`,
  trebuchet: `
    ..t.................
    .tut................
    ..tl................
    ...Ll...............
    ....Ll......N.......
    .....Ll.....NN......
    ......Ll....bN......
    .......Ll..lb.......
    ........LlLbl.......
    ........lLLl.l......
    .......lbLLl..l.....
    ......lb..LLl..l....
    .....lb...TLTT..l...
    ....lb...TTtTT...l..
    ...lb....TTTTT....l.
    .bbbbbbbbbbbbbbbbbb.
    .lllbBBblllllbBBbll.
    ...bBllBb...bBllBb..
    ....bBBb.....bBBb...
    ....................`,
  galley: `
    ....................
    ....................
    ....................
    ....................
    ..........bNN.......
    ..........bNNN......
    ..........bM........
    ......wNNNbNNNw.....
    ......MMwMbMwMM.....
    ..........b.........
    .L........b.........
    lL........b......l..
    lb........b.....lL..
    lbLLLLLLLLLLLLLLLb..
    .bbbbLbbbLbbbLbbbb..
    ..BBLBBBLBBBLBBBByyx
    ...LEEELEEELEEEEY...
    ..L...L...L.........
    .vwvvwvvwvvwvvwvwv..
    ..IvIIvIvIIvIvIIv...`,
  trireme: `
    ........b...........
    ..wNNNNNNNNNNNw.....
    ..NNNNNNNNNNNNM.....
    ..NMMMMMMMMMMNM.....
    ..NNNNNwwNNNNNM.....
    ..NNNNwwwwNNNNM.....
    ..NNNNNwwNNNNNM.....
    ..NMMMMMMMMMMNM.....
    ...NNNNNNNNNNM.BB...
    ........b......ffb..
    .L......b......uWfb.
    lL......b......tub..
    lbLLLLLLLLLLLLLLLLL.
    lbllkllkllkllklwklb.
    .bbLbbLbbLbbLbbLbyyx
    ..LkbLkbLkbLkbLbbY..
    .LlBLlBLlBLlBLBB....
    Ll.Ll.Ll.Ll.L.......
    vwvvwvvwvvwvvwvwvv..
    .IvIIvIvIIvIvIIvIv..`,
  boat: `
    ....................
    ....................
    ....................
    .........bN.........
    .........bNN........
    .........bNNN.......
    .........bNNNN......
    .........bNNNNM.....
    .........bMMMMM.....
    .........b..........
    ....BB...b..........
    ...Bfff..b.BBB......
    ...Bfkf.sbsfff......
    .l..ff.sSbSfkf...l..
    .lLLLLLLLLLLLLLLLl..
    .blllllllllllllllb..
    ..bllllllllllllbb...
    ...bbbbbbbbbbbbb....
    .vwvBBBBBBBBBBBvwv..
    ..IvIvIIvIvIIvIvI...`,
  raider: `
    ...............w....
    ........NNN...wW....
    .......NNNNM..w.....
    ......bLbLbLb.w.....
    .......Bffkf.w......
    .......Bffff.w..EE..
    ......MNNNNN.y.Ebbb.
    ......MNNNNNNfEbbkbL
    ......MNNNNN.EEbbbLL
    E.....MNNNNNEEbbb...
    EE.bbbMMNNNbEbbb....
    .EEbbbNFFNNbbbbb....
    ..EbbbbFFbbbbbbB....
    ...bbbbbBBbbbbbB....
    ...bBBBBBBBBBbbb....
    ..bb.B......B.bbb...
    .bb..BB....BB...bb..
    .b....BB..BB.....b..
    E......E..E......E..
    ....................`,
  camel: `
    .....wwww...........
    ....wwwwWW.b........
    .....Bfff...b...ZZ..
    .....Bfkf...b..SSSS.
    ......ff....b.SSkSSs
    ....MNNNN...b.SSSsss
    ....MNNNNNflbw.SSZ..
    ..s.MNNNN...b..SSZ..
    .sSSMNNNN...b..SSZ..
    .SSSSMMNNN..b.SSSZ..
    sSSSSNFFNNSb.SSSZ...
    ZSSSSMNFFNSSSSSSZ...
    Z.SSSMNNNNSSSSSZ....
    Z.SSSSMMMSSSSSZZ....
    ..SZZZZZZZZZSSZ.....
    ..SZ..ZZ...ZS.Z.....
    ..S...Z....S..Z.....
    ..S...Z....S..Z.....
    ..B...B....B..B.....
    ....................`,
  ballista: `
    .........NNl........
    ........t.lLL.......
    .......t...lLL......
    .....tt.....lLL.....
    ...tt........lLL....
    .rtWWWWWWWWWWWWLWwww
    BbbbbbbbbbbbbblLLbb.
    BBBtBBBBBBBBBBlLLB..
    .....tt.BB..lLL.....
    .......tBB.lLL......
    ........tBlLL.......
    .........NNl........
    .......MNNNNM.......
    .......bMNNMb.......
    ......bb.BB.bb......
    .....bb..BB..bb.....
    ....bb...BB...bb....
    ..BBBBBBBBBBBBBBBB..
    ....................
    ....................`,
  templar: `
    ...............w....
    ........ww.....wWW..
    .......wwww...uwWWW.
    ......wwwwWW...lWW..
    ......wffffW...l.W..
    ......wffkfW...l....
    ......Wffff....l....
    .MMMMM.Fff.....l....
    MwwwwwMNNNNN...l....
    MwwNwwMyNNNNNNfl....
    MwNNNwMNyNNNN..l....
    MwwNwwMNyNNNN..l....
    MwwNwwMyyyyyy..l....
    MwwwwwMNNNNNN..l....
    MwwwwWMNNNNNN..l....
    .MwwWM.NNNNNNN.l....
    .MwWWMMNNNNNNN.l....
    ..MMMMNNNNNNNNNl....
    ......MMMMMMMM.l....
    .......BB..BB..l....`,
}
// Dělník bez nářadí v ruce: při práci se nářadí kreslí zvlášť a animuje (viz tool_* níže).
UNITS.workerb = UNITS.worker.split("\n").map((row, i) => {
  const m = row.match(/^(\s*)(\S{20})$/)
  if (!m || i === 10) return row // řádek 10 = ruka, zůstává
  if (i <= 3) return m[1] + "...................." // hlavice krumpáče nad hlavou
  return m[1] + m[2].slice(0, 12) + "........"
}).join("\n")

// Nářadí: úchop je dole uprostřed (pila vlevo), hra s ním otáčí kolem ruky dělníka.
// Vedle základní kresby má každé nářadí 24 předkreslených poloh po 15° (`_a0` až `_a23`, po směru hodin) na čtvercovém
// plátně s úchopem uprostřed. Hra mezi nimi přepíná, místo aby obrázek natáčela: body nářadí tak zůstávají v mřížce mapy.
// Každý bod cíle se bere z bodu předlohy, na který po otočení padne (bez děr v násadě).
const TOOL_SIZES = []
const toolSprite = (name, w, h, px, py, g) => {
  sprite(name, { w, h, outline: "k" }, g)
  const rows = g.trim().split("\n").map((r) => r.trim().padEnd(w, ".").split(""))
  let R = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y][x] !== ".") R = Math.max(R, Math.hypot(x + 0.5 - px, y + 0.5 - py))
  const S = 2 * Math.ceil(R + 0.5)
  TOOL_SIZES.push([name, S + 2])
  for (let k = 0; k < 24; k++) {
    const a = k * 15 * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), out = []
    for (let j = 0; j < S; j++) {
      let line = ""
      for (let i = 0; i < S; i++) {
        const dx = i + 0.5 - S / 2, dy = j + 0.5 - S / 2
        const sx = Math.floor(px + dx * cs + dy * sn), sy = Math.floor(py - dx * sn + dy * cs)
        line += sx >= 0 && sx < w && sy >= 0 && sy < h ? rows[sy][sx] : "."
      }
      out.push(line)
    }
    sprite(`${name}_a${k}`, { w: S, h: S, outline: "k" }, out.join("\n"))
  }
}
toolSprite("tool_pick", 9, 11, 4.5, 11, `
  .tuuuuut.
  tu..l..ut
  t...l...t
  ....l....
  ....l....
  ....l....
  ....b....
  ....b....
  ....b....
  ....b....
  ....b....`)
// Motyka má čepel na straně úderu (vpravo), aby po máchnutí před sebe mířila ostřím do země.
toolSprite("tool_hoe", 7, 11, 3.5, 11, `
  ...uuuu
  ...lttt
  ...l..t
  ...l...
  ...l...
  ...l...
  ...b...
  ...b...
  ...b...
  ...b...
  ...b...`)
toolSprite("tool_hammer", 7, 10, 3.5, 10, `
  .uuuuu.
  .tTtTt.
  .ttttt.
  ...l...
  ...l...
  ...l...
  ...b...
  ...b...
  ...b...
  ...b...`)
toolSprite("tool_shovel", 5, 12, 2.5, 12, `
  ..u..
  .uWu.
  uWuut
  uuuut
  uuutt
  ..l..
  ..l..
  ..l..
  ..b..
  ..b..
  ..b..
  .bbb.`)
toolSprite("tool_saw", 13, 5, 0.8, 2.15, `
  bb...........
  bLWWWWWWWWWWu
  bLuuuuuuuuuu.
  bb.t.t.t.t.t.
  .............`)

// Snímky chůze se odvozují z kresby: noha (souvislý sloupec pod tělem i s botou) se zvedne o pixel.
// Dvounožci střídají levou a pravou, čtyřnožci úhlopříčné páry. Stroje a lodě nohy nemají, snímky nedostanou.
const NO_LEGS = ["galley", "trireme", "boat", "catapult", "ram", "tower", "tower_o", "trebuchet", "ballista"]
const walkFrames = (g) => {
  const rows = g.trim().split("\n").map((r) => r.trim().padEnd(20, ".").split(""))
  let bot = 19
  while (bot > 10 && rows[bot].every((c) => c === ".")) bot--
  const mid = bot - 2, LEG_TOP = bot - 4
  const runs = []
  for (let x = 0; x < 20; x++) {
    if (rows[mid][x] === ".") continue
    let b = x
    while (b + 1 < 20 && rows[mid][b + 1] !== ".") b++
    // noha je 1–3 pixely široká a nepřerušená od kolen po botu
    if (b - x <= 2 && [mid - 1, mid + 1].every((y) => rows[y].slice(x, b + 1).every((c) => c !== "."))) runs.push([x, b])
    x = b
  }
  // dvounožec má dvě silné nohy, kůň či velbloud čtyři tenké
  // (tenký sloupec vedle silných nohou je hůl nebo kopí, ne noha)
  const wide = runs.filter(([a, b]) => b > a)
  if (wide.length === 2) runs.splice(0, runs.length, ...wide)
  else if (!(runs.length === 4 && wide.length === 0)) return null
  // celá noha: vyplnění od sloupce dolů, nejvýš o dva pixely do stran (špička boty)
  const leg = ([a, b]) => {
    const cells = new Set(), todo = []
    for (let x = a; x <= b; x++) todo.push([x, mid])
    while (todo.length) {
      const [x, y] = todo.pop(), key = x + "," + y
      if (y < LEG_TOP || y > bot || x < a - 2 || x > b + 2 || cells.has(key) || rows[y][x] === ".") continue
      cells.add(key)
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
    }
    return [...cells].map((k) => k.split(",").map(Number))
  }
  const legs = runs.map(leg)
  const lifted = (which) => {
    const out = rows.map((r) => r.slice())
    for (const i of which) {
      for (const [x, y] of legs[i]) out[y][x] = "."
      for (const [x, y] of legs[i]) if (y > LEG_TOP) out[y - 1][x] = rows[y][x]
    }
    return out.map((r) => r.join("")).join("\n")
  }
  const idx = runs.map((_, i) => i)
  return [lifted(idx.filter((i) => i % 2 === 0)), lifted(idx.filter((i) => i % 2 === 1))]
}

// Ručně kreslené snímky tam, kde nohy nejdou odvodit: zvěd běží (w1 = nohy pod tělem, w3 = opačný rozkrok),
// nájezdník cválá (w1 = nohy koně stažené pod břicho), templář má roucho (střídavě mizí levé a pravé chodidlo).
// `from` = první nahrazovaný řádek kresby.
const WALK_ROWS = {
  scout: { from: 14, w1: [".......FF.ff........", ".......FF.ff........", ".......FF.ff........", ".......FF.ff........", ".......BB.BBB......."],
    w3: ["......fff.FFF.......", ".....ff....FF.......", "....ff......FF......", "...BB.......FF......", "...B........BBB....."] },
  raider: { from: 14, w1: ["...bBBBBBBBBBb......", "....bB......Bb......", "....bB......Bb......", ".....bB....Bb.......", ".....E.E..E.E......."] },
  templar: { from: 19, w1: ["...........BB..l...."], w2: [".......BB......l...."] },
}
const drawnWalk = (g, spec) => Object.entries(spec).filter(([k]) => k !== "from").map(([k, rows]) => {
  const all = g.trim().split("\n").map((r) => r.trim().padEnd(20, "."))
  rows.forEach((r, i) => { all[spec.from + i] = r })
  return [k, all.join("\n")]
})

// Každá jednotka má i jemnou podobu `u_…h` (a její snímky chůze `u_…h_wN`), převedenou z téže kresby.
// Snímky výpadu jsou širší (`w` 24): postava se v nich nakloní či natáhne přes okraj běžného pole 20 × 20; střed zůstává stejný.
const unitPair = (name, g, w = 20) => {
  sprite(name, { w, h: 20, outline: "k" }, g)
  sprite(name.replace(/^(u_[a-z]+)/, "$1h"), { w: w * 2, h: 40, outline: "k" }, hdGrid(g, w, 20))
}
// Zvířecí svět: jednotky každého druhu vznikají z lidských kreseb, ale každý druh je jiné zvíře. Kůže se změní v srst
// (zástupné barvy $ a !, které hra přebarví podle druhu), hlava dostane uši, čenich a znaky druhu, za postavou je jeho ocas.
// Sovy mají místo ocasu křídla a zobák. Stroje a lodě tvář nemají, zůstávají společné.
// Snímky: `u_b<druh><typ>` (+ `h`, chůze `_w1`/`_w2`; u sov mávnutí křídel), plavání `_s` u bobrů a vyder,
// a `u_b<typ>` = obecné zvíře pro krysáky a svobodné kmeny.
const KIN_ART = {
  aur: { ears: "small", tail: "paddle", teeth: true },                    // bobr: plochý tmavý ocas, hlodáky
  khar: { ears: "small", tail: "stub", mask: true },                      // jezevec: bílá hlava s tmavým pruhem přes oko
  thal: { ears: "small", tail: "long", throat: true },                    // vydra: dlouhý ocas po zemi, světlé hrdlo
  sylv: { ears: "point", tail: "brush", muzzle: "w" },                    // liška: huňatý ocas s bílou špičkou
  tark: { ears: "point", tail: "wolf", snout: 2 },                        // vlk: delší čenich, svěšený ocas
  zahi: { ears: "round", tail: "none", cheeks: true },                    // křeček: kulatá ouška, bílé líce
  morv: { ears: "round", tail: "none", bulk: true, muzzle: "L" },         // medvěd: široká ramena, světlá tlama
  lume: { ears: "tuft", tail: "none", owl: true },                        // sova: zobák, velké oko, křídla
  any: { ears: "point", tail: "stub" },                                   // obecné zvíře (krysáci, svobodné kmeny)
}
// Tělo zvířete bez ocasu a křídel (ty se přidávají až po odvození kroků, aby je chůze nebrala za nohy).
const beastBody = (g, kin) => {
  const o = KIN_ART[kin]
  const rows = g.trim().split("\n").map((r) => r.trim().padEnd(20, ".").split(""))
  for (const r of rows) for (let x = 0; x < 20; x++) r[x] = r[x] === "f" ? "$" : r[x] === "F" ? "!" : r[x]
  const fur = (c) => c === "$" || c === "!"
  let ey = -1, ex = -1
  for (let y = 0; y < 12 && ey < 0; y++) for (let x = 1; x < 20; x++) if (rows[y][x] === "k" && fur(rows[y][x - 1])) { ey = y; ex = x; break }
  if (ey < 0) return rows.some((r) => r.some(fur)) ? { rows, ey: -1 } : null
  let hl = ex, hr = ex
  while (hl > 0 && (fur(rows[ey][hl - 1]) || rows[ey][hl - 1] === "k")) hl--
  while (hr < 19 && fur(rows[ey][hr + 1])) hr++
  const set = (x, y, c, onlyEmpty = false) => { if (x >= 0 && x < 20 && y >= 0 && y < 20 && (!onlyEmpty || rows[y][x] === ".")) rows[y][x] = c }
  const top = Math.max(1, ey - 2)
  // uši
  if (o.ears === "point") for (const x of [hl, hr]) { set(x, top, "$"); set(x, top - 1, "!") }
  if (o.ears === "round") { set(hl - 1, top, "$", true); set(hl, top, "$"); set(hr, top, "$"); set(hr + 1, top, "!", true) }
  if (o.ears === "small") { set(hl, top, "!"); set(hr, top, "!") }
  if (o.ears === "tuft") { set(hl, top, "$"); set(hl - 1, top - 1, "!", true); set(hr, top, "$"); set(hr + 1, top - 1, "!", true) }
  // tvář
  if (o.owl) {
    // velké oko v závoji a zobák
    set(ex - 1, ey, "y"); set(ex, ey, "k"); set(ex - 1, ey - 1, "w"); set(ex, ey - 1, "w")
    set(hr, ey + 1, "a"); set(hr + 1, ey + 1, "a", true)
  } else {
    if (o.mask) { for (let x = hl; x <= hr; x++) { if (rows[ey - 1]?.[x] && fur(rows[ey - 1][x])) rows[ey - 1][x] = "w"; if (fur(rows[ey][x])) rows[ey][x] = "2"; if (rows[ey + 1] && fur(rows[ey + 1][x])) rows[ey + 1][x] = "w" } set(ex, ey, "y") }
    set(hr, ey + 1, o.muzzle ?? "w")
    const sn = o.snout ?? 1
    for (let k = 1; k < sn; k++) set(hr + k, ey + 1, "$", true)
    set(hr + sn, ey + 1, "k", true)
    if (o.cheeks) { set(hl, ey + 1, "w"); set(hr - 1, ey + 1, "w") }
    if (o.teeth) set(hr, ey + 2, "w")
    if (o.throat && rows[ey + 2]) for (let x = hl; x <= hr; x++) if (fur(rows[ey + 2][x])) rows[ey + 2][x] = "L"
  }
  // medvěd: širší ramena a boky
  if (o.bulk) for (let y = ey + 3; y <= ey + 7 && y < 19; y++) {
    let L = 0, R = 19
    while (L < 20 && rows[y][L] === ".") L++
    while (R >= 0 && rows[y][R] === ".") R--
    if (L < 20 && "NMB".includes(rows[y][L])) set(L - 1, y, "!", true)
    if (R >= 0 && "NMB".includes(rows[y][R])) set(R + 1, y, "$", true)
  }
  // sova: pařáty místo bot
  if (o.owl) { let b = 19; while (b > 10 && rows[b].every((c) => c === ".")) b--; for (let x = 0; x < 20; x++) if (rows[b][x] !== ".") rows[b][x] = "y" }
  return { rows, ey, hl, hr }
}
// Ocas podle druhu, u sov křídlo; `wing` = 0 složené, 1 nahoře, 2 dole.
const beastTail = (rowsIn, kin, ey, hl, wing = 0) => {
  const o = KIN_ART[kin]
  const rows = rowsIn.map((r) => r.slice())
  if (ey < 0) return rows
  const set = (x, y, c) => { if (x >= 0 && x < 20 && y >= 0 && y < 20 && rows[y][x] === ".") rows[y][x] = c }
  // záda ve výši boků
  let hy = Math.min(17, ey + 8), L = 0
  for (const y of [ey + 8, ey + 7, ey + 9]) { let l = 0; while (l < 20 && rows[y]?.[l] === ".") l++; if (l > 1 && l < 13 && "NMBbLl$!".includes(rows[y][l])) { hy = y; L = l; break } }
  if (o.owl) {
    const sx = Math.max(2, hl - 1), sy = ey + 3
    if (wing === 0) for (let k = 0; k < 6; k++) { set(sx - 1, sy + k, k % 2 ? "!" : "$"); if (k > 0 && k < 5) set(sx - 2, sy + k, "!") }
    if (wing === 1) for (let k = 0; k < 6; k++) for (let w = 0; w <= Math.min(2, 5 - k); w++) set(sx - 1 - k, sy - k + w, w === 0 || (k + w) % 2 ? "!" : "$")
    if (wing === 2) for (let k = 0; k < 6; k++) for (let w = 0; w <= Math.min(2, 5 - k); w++) set(sx - 1 - k, sy + 2 + Math.floor(k * 0.7) - w, w === 0 || (k + w) % 2 ? "!" : "$")
    return rows
  }
  if (!L) return rows
  if (o.tail === "stub") { set(L - 1, hy, "$"); set(L - 2, hy - 1, "!") }
  if (o.tail === "brush") { set(L - 1, hy, "$"); set(L - 2, hy - 1, "$"); set(L - 2, hy, "$"); set(L - 3, hy - 2, "$"); set(L - 3, hy - 1, "!"); set(L - 4, hy - 3, "w"); set(L - 4, hy - 2, "w") }
  if (o.tail === "wolf") { set(L - 1, hy, "$"); set(L - 2, hy + 1, "$"); set(L - 2, hy, "!"); set(L - 3, hy + 2, "!") }
  if (o.tail === "long") { set(L - 1, hy + 1, "$"); set(L - 2, hy + 2, "$"); set(L - 3, hy + 3, "!"); set(L - 4, hy + 3, "!"); set(L - 5, hy + 2, "!") }
  if (o.tail === "paddle") { for (const [dx, dy] of [[-1, 1], [-2, 2], [-3, 2], [-2, 3], [-3, 3], [-4, 3]]) set(L + dx, hy + dy, (dx + dy) % 2 ? "B" : "E") }
  return rows
}
// Plavající zvíře: nad hladinou hlava a ramena, kolem vlnky.
const beastSwim = (rows, ey) => {
  const out = Array.from({ length: 20 }, () => Array(20).fill("."))
  const cut = ey + 4, shift = 14 - cut
  for (let y = 0; y <= cut; y++) if (y + shift >= 0 && y + shift < 20) out[y + shift] = rows[y].slice()
  let L = 0, R = 19
  while (L < 20 && out[14][L] === ".") L++
  while (R >= 0 && out[14][R] === ".") R--
  if (L > R) { L = 6; R = 13 }
  for (let x = Math.max(0, L - 3); x <= Math.min(19, R + 3); x++) { out[15][x] = (x + 1) % 3 ? "I" : "v"; if (x % 2 && (x < L || x > R)) out[14][x] = out[14][x] === "." ? "v" : out[14][x] }
  for (let x = Math.max(1, L - 1); x <= Math.min(18, R + 1); x += 2) out[16][x] = "i"
  return out
}
const joinRows = (rows) => rows.map((r) => r.join("")).join("\n")
// Kresby v UNITS jsou jen předloha: samy se jako snímky neukládají, zvířata z nich vznikají níž (beastBody, KIN_HAND).
// ---------------------------------------------------------------- ručně kreslená zvířata (všech osm druhů)
// Tělo zvířete je nakreslené jednou a každá jednotka na něj obléká svou výstroj.
//  – Čtyřnožci (vlci, lišky, medvědi, jezevci) běhají po čtyřech a zbraně nesou na hřbetě nebo v zubech.
//  – Vzpřímení (sovy, křečci, bobři, vydry) drží zbraň po straně a každý typ jednotky má jinou pokrývku hlavy,
//    aby se poznal i ve vodě, kde z bobra a vydry kouká jen hlava. Sovy mají dva snímky letu s roztaženými křídly.
// Těla jednoho držení sdílejí rozvržení (hlava, hřbet, nohy na stejných místech), takže výstroj sedí na všech.
const kGrid = (rows) => Array.from({ length: 20 }, (_, y) => (rows[y] ?? "").padEnd(20, ".").split(""))
const kPen = (g) => ({
  p: (x, y, c) => { if (x >= 0 && x < 20 && y >= 0 && y < 20) g[y][x] = c },
  h(x0, x1, y, c) { for (let x = x0; x <= x1; x++) this.p(x, y, c) },
  v(x, y0, y1, c) { for (let y = y0; y <= y1; y++) this.p(x, y, c) },
  line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.p(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c) },
})
// Čtyřnožci: hlava vpravo (oko na x 16). Každý druh má vlastní stavbu těla, aby se poznal už podle obrysu:
//  – vlk je vysoký a štíhlý, na dlouhých nohou, s huňatým svěšeným ocasem a světlým břichem;
//  – liška je menší, s velkým chvostem s bílou špičkou, bílou náprsenkou a černými punčochami;
//  – jezevec je nízký, široký a tmavý, na krátkých černých nohou s bílými drápy; hlavu nese nízko a má ji pruhovanou
//    (černá, bílá lysina, černý pruh přes oko, šedá líc), takže nesplývá s vlkem ani se sněhem;
//  – medvěd vyplňuje celé pole: hrb nad plecemi, silné nohy, malé uši, svrchu světlejší, zespodu tmavý.
// Výstroj se kreslí ve vzorovém rozvržení (hřbet v řádku 9, náklad nad x 4–12, oko 16, 7) a posouvá se o `dx`, `dy`
// (tělo) a `hy` (hlava). `L` = počet řádků nohou, `legs` = sloupce nohou (zadní bližší, zadní vzdálená, přední bližší,
// přední vzdálená), `head` = [x0, y0, výška] výřezu hlavy, `up` = o kolik se tělo zvedne ve skoku.
const QUAD = {
  tark: { dx: 0, dy: -1, hy: -1, L: 5, cr: 2, up: 2, legs: [[4, 4], [6, 6], [12, 12], [14, 14]], head: [13, 3, 5], rows: [
    "", "", "",
    "..............!..!..",
    "..............$..$..",
    ".............$$$$$..",
    ".............$$$k$$$",
    ".............$$$$WWk",
    "...$$$$$$$$$$$$$WW..",
    ".!$$$$$$$$$$$$$$W...",
    "!!$$$$$$$$$$$$$W....",
    "!$!$$$$$$$$$$$$W....",
    "!$.!$$WWWWWW$$$.....",
    "!$.!$$!.....$$!.....",
    ".!..$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....$$!.....$$!.....",
  ] },
  sylv: { dx: 0, dy: 1, hy: 1, L: 4, cr: 1, up: 2, legs: [[4, 4], [6, 6], [12, 12], [14, 14]], head: [13, 5, 5], rows: [
    "", "", "", "", "",
    "..............2..2..",
    ".ww...........$..$..",
    "www$.........$$$$$..",
    "ww$$$........$$$k$w.",
    ".$$$$$.......$$$$wwk",
    "..$$!$$$$$$$$$$$ww..",
    "...!!$$$$$$$$$$ww...",
    "....$$$$$$$$$$$w....",
    "....!$$wwwww$$$w....",
    "....!$!.....$$!.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
  ] },
  morv: { dx: -1, dy: -2, hy: -1, L: 5, cr: 2, up: 1, legs: [[1, 3], [5, 6], [11, 13], [15, 16]], head: [14, 3, 8], rows: [
    "", "",
    ".........$$$$.......",
    "......$$$$$$$$.!..!.",
    "...$$$$$$$$$$$$$$$$.",
    ".$$$$$$$$$$$$$$$$$$$",
    "$$$$$$$$$$$$$$$$k$$$",
    "$$$$$$$$$$$$$$$$$$LL",
    "$$$$$$$$$$$$$$$$$LLk",
    "!$$$$$$$$$$$$$$!!LL.",
    "!!$$$$$$$$$$$$!!....",
    "!!!$$$$$$$$$!!!!....",
    "!!!!!!$$$$!!!!!.....",
    ".!!!!!!!!!!!!!!.....",
    ".$$$.!!....$$$.!!...",
    ".$$$.!!....$$$.!!...",
    ".$$$.!!....$$$.!!...",
    ".$$$.!!....$$$.!!...",
    ".$$$$!!!...$$$$!!!..",
  ] },
  khar: { dx: -1, dy: 1, hy: 6, L: 3, cr: 1, up: 2, legs: [[2, 3], [5, 6], [11, 12], [14, 15]], head: [13, 10, 5], rows: [
    "", "", "", "", "", "", "", "", "",
    ".....uuuuuuu........",
    "...uu$$$$$$$$..22...",
    "..u$$$$$$$$$$222222.",
    ".$!$$!$$!$$!$wwwwwww",
    "!!!!!!!!!!!!!222u22k",
    "!!!!!!!!!!!!!uuuuww.",
    ".!!22!22!!!22!22....",
    "..22.22....22.22....",
    "..22.22....22.22....",
    "..22.22....22u22u...",
  ] },
}
// Režim, ve kterém se právě kreslí odvozený snímek (viz `tplWith`): "" stojí, "b" mrknutí, "g1" výjev, "a1" přikrčení, "a2" skok.
let QUAD_MODE = ""
const qRows = (kin) => kGrid(QUAD[kin].rows)
/** Hlava čtyřnožce (výřez šablony) na (ox, oy); bere se z právě platné šablony, takže nese i zavřené oko či zívnutí. */
const qHead = (kin, pen, ox, oy) => {
  const q = QUAD[kin], [x0, y0, h] = q.head, r = kGrid(q.rows), sh = q.sh ?? 0
  for (let y = 0; y < h; y++) for (let x = x0; x < 20; x++) { const c = r[y0 + sh + y]?.[x] ?? "."; if (c !== ".") pen.p(ox + x - x0, oy + y, c) }
}
/** Krok čtyřnožce: úhlopříčný pár nohou se zvedne o bod (i s tlapou či drápem vedle). */
const qWalk = (g, kin, legs = QUAD[kin].legs, top = 19 - QUAD[kin].L) => {
  const rows = g.split("\n").map((r) => r.padEnd(20, ".").split(""))
  const lifted = (which) => {
    const out = rows.map((r) => r.slice())
    for (const i of which) { const [a, b] = legs[i]
      for (let x = a; x <= Math.min(19, b + 1); x++) for (let y = top; y <= 18; y++) { if (x === b + 1 && y < 18) continue; out[y][x] = y < 18 ? rows[y + 1][x] : "." } }
    return joinRows(out)
  }
  return legs.length === 4 ? [lifted([0, 3]), lifted([1, 2])] : [lifted([0]), lifted([1])]
}
/** Přikrčení hotové kresby: z nohou ubude `n` řádků a všechno nad nimi klesne. */
const qCrouch = (g, n, legTop) => { const r = g.split("\n"); return [...Array(n).fill(".".repeat(20)), ...r.slice(0, legTop), ...r.slice(legTop + n)].slice(0, 20).join("\n") }
/** Poskok sedící či vztyčené postavy: tělo o bod výš, chodidla zůstávají na zemi. */
const qHop = (g) => { const r = g.split("\n").map((x) => x.padEnd(20, ".")); let b = r.length - 1; while (b > 0 && !/[^.]/.test(r[b])) b--; return [...r.slice(1, b), r[b - 1], r[b], ...r.slice(b + 1), ".".repeat(20)].slice(0, r.length).join("\n") }
const qEdit = (g, edits) => { for (const [x, y, c] of edits ?? []) if (g[y]) g[y][x] = c; return g }

// ---- bojové postoje Rváčů (a jezevčího Drápníka): každý druh se staví k boji po svém a zbraň či přilba mu ční nad obrys.
//  jezevec vztyčený na zadních s drápy nad hlavou, vlk s hlavou u země a vyceněnými tesáky, liška přikrčená s čepelí
//  v zubech a chvostem vzhůru, medvěd na zadních přes celé pole.
const QF_ARM = [[15, 3, "."], [15, 8, "."], ...[2, 3, 4, 5, 6, 7, 8].flatMap((y) => [16, 17, 18, 19].map((x) => [x, y, "."]))]   // jezevec: zvednutá tlapa pryč
const QUAD_FIGHT = {
  khar: { legTop: 17, legs: [[4, 6], [10, 12]], shut: [[12, 6, "2"]], axe: [17, 9, 13, 0], claws: [[16, 2], [18, 2], [15, 3], [17, 3]],
    // nápřah: tlapa s drápy stažená za hlavu; sek: tlapa dopadla, za ní zůstává stopa drápů
    a1: { dx: -1, axe: [7, 5, 2, 0], edit: [...QF_ARM, [8, 7, "2"], [8, 6, "2"], [7, 5, "2"], [8, 5, "2"], [7, 4, "2"], [8, 4, "2"], [7, 3, "2"], [7, 2, "2"], [6, 2, "W"], [8, 2, "W"]] },
    a2: { dx: 2, axe: [15, 11, 12, 4], edit: [...QF_ARM, [17, 2, "W"], [18, 4, "W"], [19, 6, "W"], [19, 8, "W"], [16, 9, "2"], [17, 9, "2"]] },
    rows: [
    "", "",
    "................W.W.",
    "..........22...W2W2.",
    ".........222222.222.",
    ".........wwwwwww222.",
    ".........222u22k22..",
    ".........uuuuww.22..",
    ".....uuuuNNNNNN222..",
    "....u$$$$$NNNN2.....",
    "...u$$$$$$$NNM2222WW",
    "...$$$$$$$$!MM22222W",
    "...!!$$$$!!!222...WW",
    "...!!!!!!!!!222.....",
    "...!!!!!!!!2222.....",
    "..$!!!!!!!22222.....",
    ".!$.222!!.2222......",
    "....222...222.......",
    "....222...222uu.....",
  ] },
  tark: { legTop: 14, legs: [[4, 4], [6, 6]], shut: [[17, 9, "!"]],
    // nápřah: sevřené tesáky; výpad: tlama dokořán, zadní nohy odražené dozadu
    a1: { dx: -1, edit: [[16, 11, "$"], [17, 11, "w"], [18, 11, "w"], [19, 11, "$"], [16, 12, "."], [17, 12, "."], [18, 12, "."]] },
    a2: { dx: 2, edit: [[16, 12, "r"], [17, 12, "r"], [18, 12, "."], [16, 13, "$"], [17, 13, "W"], [18, 13, "w"],
      ...[14, 15, 16, 17, 18].map((y) => [4, y, "."]), ...[14, 15, 16, 17, 18].map((y) => [6, y, "."]),
      [4, 14, "$"], [3, 15, "$"], [2, 16, "$"], [1, 17, "$"], [6, 14, "!"], [5, 15, "!"], [4, 16, "!"], [3, 17, "!"]] },
    rows: [
    "", "", "", "", "",
    "..!.................",
    ".!$........!.!.!..!.",
    ".!$...!.!.$$$$$$$$$.",
    "..!$$$$$$$$$$$$$$$$.",
    "..!$$$$$$$$$$N$$$k$$",
    "...$$$$$$$$$$N$$$$wk",
    "...$$$$$$$$$$M$$wrrw",
    "...!$$WWWWW$$$..$WW.",
    "...!$$!....$$!......",
    "....$.!....$$!......",
    "....$.!.....$$!.....",
    "....$.!......$.!....",
    "....$.!......$$.!...",
    "....$.!.......$$!!..",
  ] },
  // liška v „pokloně“ před skokem: hruď u země, zadek vysoko, chvost vlaje dozadu, čepel v zubech (pod ní tmavá hrana kvůli sněhu)
  sylv: { legTop: 13, legs: [[2, 2], [4, 4]], shut: [[15, 15, "!"]],
    a1: { dx: 0, edit: [[0, 5, "w"], [0, 4, "w"], [1, 5, "$"], [1, 6, "$"]] },
    a2: { dx: 2, dy: -3, edit: [...[13, 14, 15, 16, 17, 18].flatMap((y) => [[2, y, "."], [4, y, "."]]), [2, 13, "2"], [1, 14, "2"], [0, 15, "2"], [4, 13, "2"], [3, 14, "2"], [2, 15, "2"]] },
    rows: [
    "", "", "", "", "", "",
    "w...................",
    "ww$..$$$$...........",
    ".$$$$$$$$$..........",
    "..$$$$$$$$$$........",
    "..!$$$$$$$$$$.......",
    "..!$$$$$$$$$$$......",
    "..$$$ww.$NNN$.2..2..",
    "..2.2....$NNN.$..$..",
    "..2.2.....$NN$$$$$..",
    "..2.2.....$$$$$k$w..",
    "..2.2......$$$$$wwk.",
    "..2.2......2$$wwyWWW",
    "..2.2.....2222222ttt",
  ] },
  morv: { legTop: 15, legs: [[4, 7], [10, 13]], shut: [[13, 3, "!"]], g1: [[13, 3, "!"], [15, 7, "r"], [16, 7, "R"]],
    // nápřah: záklon se staženou přední tlapou; úder: zvednutá tlapa spadla dopředu dolů
    a1: { dx: -1, edit: [[18, 8, "."], [19, 9, "."], [19, 10, "."], [18, 9, "w"], [18, 10, "w"]] },
    a2: { dx: 2, edit: [...[0, 1, 2, 3].flatMap((y) => [0, 1, 2, 3, 4, 5].map((x) => [x, y, "."])), [2, 4, "."], [3, 4, "."], [4, 4, "."],
      [17, 11, "$"], [18, 11, "$"], [19, 11, "$"], [18, 12, "$"], [19, 12, "$"], [17, 12, "w"], [18, 13, "w"], [19, 13, "w"]] },
    rows: [
    "..w.w.....!....!....",
    ".w$$$w...$$$$$$$$...",
    ".$$$$$...$$$$$$$$$..",
    ".$$$$$...$$$$k$$$$..",
    "..$$$$$..$$$$$$$LLL.",
    "..!$$$$$$$$$$$$LLLk.",
    "...!$$$$$$$$$$$rrL..",
    "....!$$$$NNN$$$LL...",
    "....!$$$$$NNN$$$$$w.",
    "....!$$$$$$NNN$$$$$w",
    "....!$$$$$LLNNN..$$w",
    "....!$$$$LLLLNN.....",
    "....!$$$$LLLLLN.....",
    "....!!$$$$LLLL$.....",
    "....!!!$$$$$$$$.....",
    "....!!!!..$$$$......",
    "....!!!!..$$$$......",
    "....!!!!..$$$$......",
    "...!!!!!w.$$$$$w....",
  ] },
}
/** Posun hotové kresby o celé body na plátno šířky `w` (žádné zkosení ani zmenšení). */
const qShift = (g, dx, dy, w) => { const out = Array.from({ length: 20 }, () => Array(w).fill(".")); g.forEach((r, y) => r.forEach((c, x) => { const X = x + dx, Y = y + dy; if (c !== "." && X >= 0 && X < w && Y >= 0 && Y < 20) out[Y][X] = c })); return out }
const axeAt = (d, hx, hy, tx, ty) => { d.line(hx, hy, tx, ty, "b"); d.line(hx + 1, hy, tx + 1, ty, "l"); for (let y = 0; y < 4; y++) d.h(tx + 2, tx + 5 - (y === 3 ? 1 : 0), ty + y, y === 0 ? "W" : y === 3 ? "t" : "u"); d.v(tx + 6, ty, ty + 2, "W") }
/** Krok bojového postoje: noha se zvedne o dva body (krátká o jeden) a silná vykročí o bod vpřed. */
const qStep = (g, [a, b], top) => {
  const src = g.split("\n").map((x) => x.padEnd(20, ".").split("")), r = src.map((x) => x.slice()), thick = b > a, x0 = thick ? a - 1 : a, x1 = thick ? b + 2 : b, dx = thick ? 1 : 0, up = Math.min(2, 18 - top)
  for (let y = top; y <= 18; y++) for (let x = x0; x <= x1; x++) r[y][x] = "."
  for (let y = top + up; y <= 18; y++) for (let x = x0; x <= x1; x++) if (src[y][x] !== "." && x + dx < 20) r[y - up][x + dx] = src[y][x]
  return joinRows(r)
}
const quadFight = (kin, type, frame = QUAD_MODE) => {
  const f = QUAD_FIGHT[kin], g = kGrid(f.rows), d = kPen(g), act = frame === "a1" || frame === "a2" ? f[frame] : null
  if (frame === "b") qEdit(g, f.shut)
  if (frame === "g1") qEdit(g, f.g1)
  if (act) qEdit(g, act.edit)
  if (type === "axeman" && kin === "khar") {
    // Drápník: místo drápů nad hlavou drží těžkou sekeru (v nápřahu za hlavou, při seku před sebou)
    for (const [x, y] of f.claws) g[y][x] = "."
    const [hx, hy, tx, ty] = act?.axe ?? f.axe; axeAt(d, hx, hy, tx, ty)
  }
  if (frame === "a1") return joinRows(qShift(g, act.dx, 0, 20))
  if (frame === "a2") return joinRows(qShift(g, 2 + act.dx, act.dy ?? 0, 24))
  return joinRows(g)
}
const QUAD_FIGHTER = (kin, type) => type === "warrior" || (type === "axeman" && kin === "khar")
const quadUnit = (kin) => (type, pose = 0) => {
  if (type === "horseman" || type === "raider" || type === "knight") return qFast(kin, type, pose)
  if (type === "archer" || type === "hunter" || type === "crossbow") return qShooter(kin, type)
  if (type === "scout") return qScout(kin)
  if (QUAD_FIGHTER(kin, type)) return quadFight(kin, type)
  const q = QUAD[kin], g = kGrid(q.rows), pen = kPen(g), { dx, dy, hy } = q
  const off = (ox, oy) => ({ p: (x, y, c) => pen.p(x + ox, y + oy, c), h: (a, b, y, c) => pen.h(a + ox, b + ox, y + oy, c), v: (x, a, b, c) => pen.v(x + ox, a + oy, b + oy, c), line: (a, b, c2, e, c) => pen.line(a + ox, b + oy, c2 + ox, e + oy, c) })
  const d = off(dx, dy), hd = off(0, hy), bear = kin === "morv", badger = kin === "khar"
  const cloth = () => { d.h(6, 10, 9, "N"); d.h(6, 10, 10, "N"); d.h(6, 9, 11, "N"); d.p(10, 11, "M"); d.h(6, 10, 12, "M") }
  const collar = (c = "N") => { d.v(12 - dx, 9, 11, c); d.p(12 - dx, 12, c === "N" ? "M" : "t") }
  const plate = () => { d.h(4, 12, 9, "W"); for (const y of [10, 11]) d.h(4, 12, y, "u"); d.h(4, 12, 12, "t"); d.p(6, 10, "W"); d.p(10, 10, "W"); d.h(7, 9, 11, "N") }
  const helm = () => { hd.h(13, 16, 6, "W"); hd.h(13, 14, 7, "u"); hd.p(13, 8, "t"); hd.p(15, 4, "N"); hd.p(15, 5, "N"); hd.p(14, 5, "M") }
  switch (type) {
    case "warrior": case "axeman": cloth(); collar(); hd.h(13, 16, 6, "l"); hd.h(13, 15, 5, "N"); hd.p(14, 4, "M"); if (type === "axeman") { d.line(8, 8, 11, 3, "b"); d.p(11, 2, "u"); d.p(12, 2, "W"); d.p(12, 3, "u") } break
    case "spearman": case "hoplite": cloth(); collar("u"); qSpikes(d, kin); break
    case "swordsman": cloth(); collar("u"); if (bear) qHeavy(d, hd, false, plate, helm, kin); else qHeavy2(d, hd, false, kin); break
    case "manatarms": if (bear) { qHeavy(d, hd, true, plate, helm, kin); for (const [a, b] of q.legs) for (let x = a; x <= b; x++) pen.v(x, 19 - q.L, 19 - q.L + Math.min(2, q.L - 2), "u") } else qHeavy2(d, hd, true, kin); break
    case "settler": cloth(); d.h(5, 10, 5, "L"); for (const y of [6, 7, 8]) d.h(4, 11, y, "l"); d.h(5, 10, 8, "b"); d.v(7, 5, 8, "B"); d.p(9, 6, "L"); d.p(5, 4, "N"); d.p(6, 4, "N"); d.p(6, 3, "M"); d.v(4, 2, 5, "b"); break
    case "trader":
      // popruhy přes břicho a pokrývka v barvě rodu pod nákladem
      d.h(5, 11, 9, "N"); d.v(6, 10, 12, "B"); d.v(10, 10, 12, "B")
      if (bear) {
        // medvěd nese soudek medu: obruče a kapka medu přes okraj
        for (const y of [4, 5, 6, 7, 8]) d.h(5, 11, y, y % 2 ? "l" : "b"); d.h(5, 11, 4, "t"); d.h(5, 11, 7, "t"); d.h(6, 10, 3, "y"); d.p(7, 2, "x"); d.p(8, 3, "x"); d.p(11, 5, "y"); d.p(11, 6, "Y")
      } else if (kin === "tark") {
        // vlk má sedlové brašny po bocích a mezi nimi žaludy
        for (const y of [8, 9, 10, 11]) { d.h(4, 7, y, "l"); d.h(9, 12, y, "l") } d.h(4, 7, 8, "L"); d.h(9, 12, 8, "L"); d.h(4, 7, 12, "b"); d.h(9, 12, 12, "b"); d.p(5, 10, "y"); d.p(10, 10, "y")
        d.h(6, 10, 7, "b"); d.p(7, 7, "Y"); d.p(9, 7, "y"); d.p(7, 6, "B"); d.p(9, 6, "B")
      } else if (badger) {
        // jezevec vleče tlumok: ranec v barvě rodu svázaný nahoře
        for (const y of [5, 6, 7, 8]) d.h(5, 11, y, "N"); d.h(6, 10, 4, "N"); d.h(5, 11, 8, "M"); d.p(11, 6, "M"); d.p(11, 7, "M"); d.p(8, 3, "L"); d.p(7, 2, "L"); d.p(9, 2, "L"); d.p(6, 6, "w"); d.p(9, 5, "w")
      } else {
        // liška (a kdokoli další) nese krosnu: rám, pytel a nahoře žaludy
        d.v(4, 5, 8, "l"); d.v(12, 5, 8, "b"); for (const y of [5, 6, 7, 8]) d.h(5, 11, y, "L"); d.h(4, 12, 5, "x"); d.h(4, 12, 8, "b"); d.h(6, 10, 7, "l"); d.p(8, 7, "N")
        d.h(5, 11, 4, "Y"); d.p(6, 4, "y"); d.p(8, 4, "y"); d.p(10, 4, "y"); d.p(5, 3, "B"); d.p(7, 3, "B"); d.p(9, 3, "B"); d.p(11, 3, "B"); d.p(6, 3, "Y"); d.p(8, 3, "y"); d.p(10, 3, "Y"); d.p(6, 2, "B"); d.p(8, 2, "B"); d.p(10, 2, "B")
      }
      d.p(13 - dx, 12, "N"); break
    case "worker": {
      // ranec a na něm naležato rýč: násada podél hřbetu, široký list u plecí
      const bx = 10
      d.h(6, 9, 6, "L"); d.h(6, 9, 7, "l"); d.h(6, 9, 8, "b"); d.h(bx - 7, bx - 1, 5, "b")
      d.h(bx, bx + 2, 4, "W"); d.h(bx, bx + 2, 5, "u"); d.h(bx, bx + 1, 6, "t"); collar(); break
    }
    case "workerb": d.h(6, 9, 6, "L"); d.h(6, 9, 7, "l"); d.h(6, 9, 8, "b"); collar(); break
    default: return null
  }
  return joinRows(g)
}
/** Ostny na hřbetě a před hrudí (bodce). */
const qSpikes = (d, kin) => {
  const big = kin === "morv"
  for (const [x, x1, y1] of [[4, 1, 5], [6, 4, 3], [8, 7, 2], [10, 10, 2], [12, 12, 3]]) { const top = y1 + (big ? 1 : 0); d.line(x, 8, x1, top, "W"); d.line(x + 1, 8, x1 + 1, top + 1, "t"); d.p(x1, top, "w") }
  if (kin === "khar") return   // jezevec nese hlavu ve výši hrudi, hroty má jen na hřbetě
  const cy = big ? 2 : 0, cx = big ? 1 : 0
  d.h(16 + cx, 19 + cx, 11 + cy, "W"); d.p(19 + cx, 11 + cy, "w"); d.h(15 + cx, 18 + cx, 13 + cy, "u"); d.p(18 + cx, 13 + cy, "w"); d.v(14 + cx, 10 + cy, 14 + cy, "t")
}
/** Těžká pěchota vlků, lišek a jezevců: zbroj kryje jen hřbet a boky, takže uši, tvář, hruď, ocas i nohy zůstávají
 *  v srsti druhu; na boku kulatý štít, mezi ušima hřeben v barvě rodu. Jezevčí zbroj je tmavá, ať na sněhu nezmizí. */
const qHeavy2 = (d, hd, full, kin) => {
  const khar = kin === "khar", [hi, mid, lo] = khar ? ["t", "T", "U"] : ["W", "u", "t"]
  if (full) { d.h(4, 12, 9, hi); d.h(4, 12, 10, mid); d.h(4, 12, 11, mid); d.h(5, 11, 12, lo); for (const x of [4, 8, 12]) d.p(x, 10, hi) }
  for (const [y, x0, x1] of [[8, 6, 9], [9, 5, 10], [10, 5, 10], [11, 5, 10], [12, 6, 9]]) d.h(x0, x1, y, full ? mid : "N")
  d.h(6, 9, 8, full ? hi : "N"); d.h(6, 9, 12, full ? lo : "M"); d.v(10, 9, 11, full ? lo : "M"); d.h(7, 8, 10, full ? "N" : hi); d.p(7, 9, full ? "N" : "w")
  // přilbice jen na temeni, hřeben mezi ušima
  if (khar) { hd.h(13, 17, 5, mid); hd.h(14, 16, 4, hi); hd.v(15, 2, 3, "N"); hd.p(14, 3, "M") }
  else { hd.h(13, 15, 6, mid); hd.p(13, 7, lo); hd.v(15, 3, 5, "N"); hd.v(16, 4, 5, "M") }
}
/** Těžká pěchota medvědů: kulatý štít na boku a vysoký hřeben; `full` = celý krunýř až po nohy. */
const qHeavy = (d, hd, full, plate, helm, kin) => {
  const q = QUAD[kin]
  if (full) { plate(); d.h(13, 16, 11, "W"); d.h(13, 15, 12, "u"); d.p(4, 8, "W"); d.p(8, 8, "W"); d.p(12, 8, "W") }
  helm()
  for (const [y, x0, x1] of [[7, 6, 9], [8, 5, 10], [9, 5, 10], [10, 5, 10], [11, 5, 10], [12, 6, 9]]) d.h(x0, x1, y, full ? "u" : "N")
  d.h(6, 9, 7, full ? "W" : "N"); d.h(6, 9, 12, full ? "t" : "M"); d.v(10, 9, 11, full ? "t" : "M"); d.h(7, 8, 9, full ? "N" : "W"); d.h(7, 8, 10, full ? "N" : "u")
  hd.v(15, 2, 5, "N"); hd.v(14, 2, 5, "N"); hd.v(13, 3, 5, "M"); hd.p(12, 4, "M")
  if (kin !== "khar") { hd.h(15, 19, 10, "W"); hd.h(16, 19, 11, "u"); hd.p(15, 10, "y"); hd.p(19, 9, "w") }
  return q
}
/** Čtyřnožec ve skoku: `phase` 0 natažený, 1 skrčený. Vrací i řádek hřbetu `bk` a temene `hd`. */
const qLeap = (kin, phase) => {
  const q = QUAD[kin], src = kGrid(q.rows), g = kGrid([]), d = kPen(g), top = 19 - q.L, up = q.up, t = top - up
  for (let y = 0; y < top; y++) for (let x = 0; x < 20; x++) if (src[y][x] !== "." && y - up >= 0) g[y - up][x] = src[y][x]
  const [nh, fh, nf] = q.legs, a = src[top][nh[0]], b = src[top][fh[0]], w = Math.max(2, nh[1] - nh[0] + 1)
  const limb = (x0, x1, y1, c) => { for (let k = 0; k < w; k++) d.line(x0 + k, t - 1, x1 + k, y1, c) }
  const H = nh[0] + (w > 2 ? 1 : 0), F = nf[0]
  if (phase === 0) { limb(H, H - 4, t + 3, b); limb(H + 1, H - 2, t + 4, a); limb(F, F + 4, t + 4, b); limb(F + 1, Math.min(19 - w + 1, F + 5), t + 2, a) }
  else { limb(H, H + 4, t + 2, b); limb(H + 1, H + 6, t + 3, a); limb(F, F - 3, t + 3, b); limb(F + 1, F - 1, t + 4, a) }
  d.p(1, 18, "S"); d.p(4, 18, "s"); d.p(3, 17, "s")
  return { g, d, bk: 9 + q.dy - up, hd: 5 + q.hy - up }
}
const qFast = (kin, type, phase = 0) => {
  const { g, d: pen, bk, hd } = qLeap(kin, phase), dx = QUAD[kin].dx
  const d = { p: (x, y, c) => pen.p(x + dx, y, c), h: (a, b, y, c) => pen.h(a + dx, b + dx, y, c), v: (x, a, b, c) => pen.v(x + dx, a, b, c) }
  if (type === "knight") { d.h(4, 12, bk, "W"); for (const y of [bk + 1, bk + 2]) d.h(4, 12, y, "u"); d.h(4, 12, bk + 3, "t"); d.p(6, bk + 1, "W"); d.p(10, bk + 1, "W"); d.h(7, 9, bk + 2, "N") }
  d.v(12, bk, bk + 3, "N"); d.p(12, bk + 4, "M"); d.h(8, 12, bk - 1, "N"); d.h(5, 10, bk - 2, "N"); d.h(2, 7, bk - 3, "N"); d.h(0, 3, bk - 4, "M"); d.h(7, 11, bk, "M"); d.h(4, 6, bk - 1, "M")
  if (type === "knight") { pen.h(13, 16, hd + 1, "W"); pen.h(13, 14, hd + 2, "u"); pen.v(15, Math.max(0, hd - 2), hd, "N"); pen.v(14, Math.max(0, hd - 1), hd, "M"); pen.v(13, hd, hd, "N") }
  if (type === "raider") { for (const x of [5, 8, 10]) d.p(x, bk + 2, "w"); pen.p(15, hd, "N"); pen.p(14, hd, "w") }
  return joinRows(g)
}
/** Čtyřnožec s čenichem u země (průzkum): hlava pod úrovní hřbetu, šátek a pírko. */
const qScout = (kin) => {
  const q = QUAD[kin], g = kGrid(q.rows), d = kPen(g), [x0, y0, h] = q.head, bk = 9 + q.dy, sx = x0 - 13
  const hy = kin === "khar" ? 13 : kin === "morv" ? bk + 2 : bk + 1
  for (let y = 0; y < (kin === "khar" ? 16 : bk); y++) for (let x = x0; x < 20; x++) g[y][x] = "."
  if (kin !== "khar") { for (let x = x0 + 2; x < 20; x++) for (let y = bk; y < bk + 4; y++) g[y][x] = "."; for (let y = bk; y <= bk + 3; y++) d.h(x0 - 1, x0 + 1, y, "$") }
  d.v(11 + sx, bk, bk + 3, "N"); d.v(12 + sx, bk, bk + 4, "N"); d.p(10 + sx, bk, "M"); d.h(8 + sx, 10 + sx, bk - 1, "N"); d.p(7 + sx, bk - 2, "M")
  qHead(kin, d, x0, hy)
  // Pírko: tenký bílý brk mezi ušima, sklání se dozadu a končí černou špičkou.
  const fy = hy + (kin === "tark" ? 1 : 0)
  if (kin === "morv") { d.p(x0, hy - 1, "N"); d.p(x0 - 1, hy - 2, "M"); return joinRows(g) }   // medvěd: krátké pírko v barvě rodu vzadu na hlavě (dvě bílá vypadala jako kly)
  d.p(15 + sx, fy, "w"); d.p(15 + sx, fy - 1, "w")
  for (const [x, y] of [[14, -2], [13, -3], [12, -4]]) { d.p(x + sx, fy + y, "w"); d.p(x + 1 + sx, fy + y, "W") }
  d.p(12 + sx, fy - 5, "2"); d.p(11 + sx, fy - 6, "2")
  return joinRows(g)
}
// ---- střelci čtyřnohých rodů sedí na bobku: druh zůstává k poznání (hmota těla, barva srsti, ocas), přední tlapy má
// volné na házení. `at` = kam přijde hlava (výřez šablony), `sh` = rameno, od kterého vede paže.
const QUAD_SIT = {
  tark: { at: [10, 1], sh: [11, 9], rows: [
    "", "", "", "", "", "",
    "...........$$$W.....",
    ".........!$$$$WW....",
    "........!$$$$$WW....",
    ".......!$$$$$$WW....",
    ".......!$$$$$$W.....",
    "......!$$$$$$$W.....",
    "......!$$$$$$$!.....",
    ".....!$$$$$$$$!.....",
    ".....!$$$$$$$$!.....",
    "....!$$$$$$!.$!.....",
    "....!$$$$$$!.$!.....",
    ".!!.!$$$$$$!.$!.....",
    "!$$!!!!!!!!!.$$!....",
  ] },
  sylv: { at: [10, 3], sh: [11, 11], rows: [
    "", "", "", "", "", "", "", "",
    "..........$$$w......",
    ".........$$$$ww.....",
    ".ww.....$$$$$ww.....",
    "www$....$$$$$ww.....",
    "ww$$...$$$$$$w2.....",
    ".$$$$..$$$$$$$2.....",
    "..$$$.$$$$$$$$2.....",
    "..$$$$$$$$$!$$2.....",
    "...$$$$$$$$!$$2.....",
    "....$$$$$$$!$22.....",
    ".....!$$$$!!2222....",
  ] },
  khar: { at: [11, 4], sh: [11, 11], rows: [
    "", "", "", "", "", "", "",
    ".....uuuuu..........",
    "....u$$$$$$.........",
    "...u$$$$$$$!!.......",
    "..$$$$$$$$!!!2......",
    "..$$$$$$$!!!!22.....",
    ".$$$$$$$$!!!222.....",
    ".$$$$$$$!!!!222.....",
    ".$$$$$$$!!!2222.....",
    "!$$$$$$!!!!2222.....",
    "!!$$$$!!!!22.22.....",
    "!!!!!22!!!22.22.....",
    ".!!!2222..222u22u...",
  ] },
  morv: { at: [10, 0], sh: [9, 9], rows: [
    "", "",
    "......$$$$..........",
    "....$$$$$$..........",
    "...$$$$$$$..........",
    "..$$$$$$$$..........",
    "..$$$$$$$$..........",
    ".$$$$$$$$$..........",
    ".$$$$$$$$$$LLL......",
    ".$$$$$$$$$LLLLL.....",
    "!$$$$$$$$$LLLLL.....",
    "!$$$$$$$$$LLLLL.....",
    "!$$$$$$$$$$LLL$.....",
    "!!$$$$$$$$$$$$$$....",
    "!!$$$$!$$$$$$$$$$...",
    "!!!$$$$!!$$$$!$$$$..",
    ".!!!!$$$$!!!!!!$$$w.",
    "..!!!!!!!!!!!!!!!ww.",
  ] },
}
const qShooter = (kin, type) => {
  const s = QUAD_SIT[kin], g = kGrid(s.rows), pen = kPen(g), [hx, hy] = s.at, [sx, sy] = s.sh
  const dark = kin === "khar" || kin === "sylv", arm = dark ? "2" : "$", armD = dark ? "2" : "!"
  qHead(kin, pen, hx, hy)
  const off = (ox, oy) => ({ p: (x, y, c) => pen.p(x + ox, y + oy, c), h: (a, b, y, c) => pen.h(a + ox, b + ox, y + oy, c), v: (x, a, b, c) => pen.v(x + ox, a + oy, b + oy, c), line: (a, b, c2, e, c) => pen.line(a + ox, b + oy, c2 + ox, e + oy, c) })
  // výstroj je kreslená pro rameno na (10, 10)
  const d = off(sx - 10, sy - 10), top = hy + 1
  // vesta v barvě rodu přes hruď
  for (let y = sy - 1; y <= sy + 2; y++) pen.h(sx - 2, sx + (kin === "morv" ? 1 : 0), y, "N")
  pen.h(sx - 2, sx + (kin === "morv" ? 1 : 0), sy + 3, "M")
  // přilba je jen čapka na temeni: uši, oko i čenich zůstávají venku (liška má širší klobouk se špičkami uší nad ním)
  const helm = () => {
    if (kin === "sylv") { pen.h(hx, hx + 4, top, "u"); pen.h(hx - 1, hx + 5, top + 1, "t"); pen.h(hx + 2, hx + 3, top - 1, "W") }
    else if (kin === "tark") { pen.h(hx, hx + 3, hy + 2, "u"); pen.h(hx + 2, hx + 3, hy + 1, "W"); pen.p(hx + 2, hy, "W") }
    else if (kin === "morv") { pen.h(hx + 1, hx + 4, hy + 1, "u"); pen.h(hx + 2, hx + 3, hy, "W") }
    else { pen.h(hx, hx + 5, hy + 1, "u"); pen.h(hx + 1, hx + 4, hy, "W") }
  }
  if (type === "crossbow") {
    helm()
    if (kin === "tark") { d.line(11, 10, 13, 12, arm); kCrossbow(d, 12, 12, true) }   // vlčí Kostěný střelec: kuše z kosti
    else if (kin === "khar") { pen.line(12, 11, 13, 13, "2"); pen.line(13, 13, 9, 4, "b"); pen.line(14, 13, 10, 4, "l"); pen.p(8, 3, "L"); pen.p(9, 3, "L"); kStamp(pen, 5, 0, AMMO.rock) }   // prak na holi přes rameno
    else if (kin === "morv") { pen.line(13, 11, 15, 13, arm); pen.line(15, 14, 18, 4, "b"); pen.line(16, 14, 19, 4, "l"); pen.p(18, 3, "L"); kStamp(pen, 16, 0, AMMO.rock) }   // prak před sebou, hlava zůstává volná
    else kStaffSling(d, "acorn", arm)
    return joinRows(g)
  }
  if (type === "archer" && kin === "morv") {
    // Balvanář: balvan zvednutý oběma tlapami nad hřbet, u nohou další kameny
    pen.line(sx, sy, sx - 4, sy - 5, arm); pen.line(sx + 1, sy, sx - 3, sy - 5, arm); pen.line(sx - 1, sy, sx - 5, sy - 5, armD)
    kStamp(pen, 1, 0, AMMO.boulder); kStamp(pen, 16, 12, AMMO.rock)
    return joinRows(g)
  }
  if (type === "archer" && kin === "tark") {
    // Vrhač kostí: kost drží v zubech (krémová, ať na sněhu nezmizí), další má v brašně na zádech
    kStamp(pen, hx + 4, hy + 4, ["s....s", "zzzzzz", "s....s"])
    for (const y of [2, 4]) { pen.p(sx - 4, sy + y, "z"); pen.p(sx - 5, sy + y - 1, "s") }
    return joinRows(g)
  }
  if (type === "archer" && kin === "khar") { d.line(10, 10, 8, 6, arm); d.line(9, 10, 7, 6, arm); d.p(7, 5, arm); d.p(8, 5, arm); kStamp(d, 3, 1, AMMO.clod); return joinRows(g) }   // Vrhač hrud
  d.line(11, 10, 15, 11, arm); kBow(d, 11, 12)
  if (type === "hunter") { pen.p(hx + 2, hy - 1, "N"); pen.p(hx + 1, hy - 2, "N"); pen.p(hx, hy - 2, "M") }
  return joinRows(g)
}
// Vzpřímení: hlava v řádcích 3–8 mezi x 6 a 14 (oči v řádku 6), trup 9–15, nohy 16–18, zbraň na x 17.
const UPRIGHT = {
  lume: [
    "", "", "",
    ".......!.....!......",
    ".......$$$$$$$......",
    "......$$$$$$$$$.....",
    "......$wyk$wyk$.....",
    "......$ww$a$ww$.....",
    "......$$$$a$$$$.....",
    ".....!$$wwwww$$!....",
    ".....!$wwwwwww$!....",
    ".....!$w$w$w$w$!....",
    ".....!$wwwwwww$!....",
    ".....!!$wwwww$!!....",
    "......!$$www$$!.....",
    ".......!$$$$$!......",
    "........!...!.......",
    "........y...y.......",
    ".......yyy.yyy......",
  ],
  // křeček: kulatý, bílé líce a břicho, kulatá ouška
  zahi: [
    "", "", "",
    "......$$.....$$.....",
    ".......$$$$$$$......",
    "......$$$$$$$$$.....",
    "......$$k$$$k$$.....",
    ".....ww$$$k$$$ww....",
    ".....www$www$www....",
    "......$$wwwww$$.....",
    ".....$$wwwwwww$$....",
    ".....$$wwwwwww$$....",
    ".....$$wwwwwww$$....",
    ".....!$$wwwww$$!....",
    "......!$$$$$$$!.....",
    ".......!$$$$$!......",
    "........!...!.......",
    "........$...$.......",
    ".......$$$.$$$......",
  ],
  // bobr: zavalitý, oranžové hlodáky, světlé břicho, velký plochý šupinatý ocas
  aur: [
    "", "", "",
    "......!.......!.....",
    ".......$$$$$$$......",
    "......$$$$$$$$$.....",
    "......$$k$$$k$$.....",
    "......$$$LkL$$$.....",
    "......$$$LaL$$$.....",
    "......$$$$x$$$$.....",
    ".....$$$LLLLL$$$....",
    "....$$$LLLLLLL$$$...",
    ".BE.$$$LLLLLLL$$$...",
    "BEBE!$$LLLLLLL$$!...",
    "EBEBE!$$$$$$$$$!....",
    "BEBEBE.!$$$$$!......",
    "EBEBEB..!...!.......",
    ".EBEBE..$...$.......",
    "..BEB..$$$.$$$......",
  ],
  // vydra: štíhlá a tmavá (srst hlavně tmavším odstínem), plochá hlava, dlouhý krk, smetanové hrdlo a břicho, vousky,
  // dlouhý silný ocas po zemi; od bobra se liší i ve vodě, kde jí z vody čouhá krk
  thal: [
    "", "", "", "",
    "",
    ".......!$$$$$!......",
    "......!!k!!!k!!.....",
    ".....w!zzzkzzz!w....",
    ".......!zzzzz!......",
    "........!zzz!.......",
    "........!zzz!.......",
    ".......!!zzz!!......",
    ".......!!zzz!!......",
    ".......!!zzz!!......",
    ".!!....!!!z!!!......",
    "!!!!...!!!!!!!......",
    ".!!!!!..!...!.......",
    "..!!!!!.$...$.......",
    "....!!!$$$.$$$......",
  ],
  // krysa (krysáci): velké holé uši do stran, rudé oči, špičatý čenich s hlodáky, hubené tělo a dlouhý holý ocas
  barb: [
    "", "",
    "....$$$.......$$$...",
    "....$f$.......$f$...",
    "....$f$$$$$$$$$f$...",
    ".....$$$$$$$$$$$....",
    "......$r$$$$$r$.....",
    ".......$$$$$$$......",
    "......W.$$f$$.W.....",
    ".......$$$w$$$......",
    ".......$uuuuu$......",
    "......$$uuuuu$$.....",
    "..f...$$uuuuu$$.....",
    ".f....!$uuuuu$!.....",
    ".f....!$$$$$$$!.....",
    ".F...f.!$$$$$!......",
    "..fFf...!...!.......",
    "........f...f.......",
    ".......fff.fff......",
  ],
  // veverka (svobodné kmeny): ouška se štětičkami, bílé líce a bříško, huňatý ocas zvednutý za zády nad hlavu
  free: [
    "",
    "..$$$...............",
    ".$$$$$.!.....!......",
    "$$$$$$.$.....$......",
    "$$$!$$.$$$$$$$......",
    "$$$$!$$$$$$$$$$.....",
    ".$$$!$$$k$$$k$$.....",
    "$$$$!$ww$$k$$ww.....",
    ".$$$!$.w$$w$$w......",
    ".$$$$!.$$www$$......",
    "..$$$!$$wwwww$$.....",
    ".$$$$!$wwwwwww$.....",
    "..$$$!$wwwwwww$.....",
    "..$$$$!$wwwww$!.....",
    "...$$$$!$$$$$!......",
    "....$$$!$$$$$!......",
    "........!...!.......",
    "........$...$.......",
    ".......$$$.$$$......",
  ],
}
// pose: 0 stojí, 1 křídla nahoře, 2 křídla dole (jen sova; v letu jsou pařáty skrčené),
// 3 hlava otočená do strany, 4 hlava otočená dozadu (sova otáčí jen hlavou, tělo i výstroj zůstávají)
const uprightUnit = (kin) => (type, pose = 0) => {
  const g = kGrid(UPRIGHT[kin]), d = kPen(g), owl = kin === "lume"
  // sova jako rychlý útočník je ve vzduchu pořád (pózy 3 a 4 jen otáčejí hlavou)
  const dive = owl && ["horseman", "raider", "chariot", "knight"].includes(type)
  if (owl && pose === 3) {
    // z profilu: jedno oko u kraje, zobák vyčnívá ven, zbytek hlavy je peří
    d.h(6, 14, 6, "$"); d.h(6, 14, 7, "$"); d.h(6, 14, 8, "$")
    d.p(11, 6, "w"); d.p(12, 6, "y"); d.p(13, 6, "k"); d.p(12, 7, "w"); d.p(13, 7, "w"); d.p(15, 7, "a"); d.p(15, 8, "a"); d.p(14, 7, "a")
    d.p(7, 6, "!"); d.p(8, 7, "!"); d.p(7, 8, "!")
  }
  if (owl && pose === 4) {
    // zezadu: žádná tvář, jen kropenaté peří
    for (const y of [5, 6, 7, 8]) d.h(6, 14, y, "$")
    for (const [x, y] of [[8, 5], [12, 5], [7, 6], [10, 6], [13, 6], [9, 7], [11, 7], [8, 8], [12, 8]]) d.p(x, y, "!")
  }
  if ((pose === 1 || pose === 2 || dive) && owl) {
    for (const y of [16, 17, 18]) for (let x = 0; x < 20; x++) g[y][x] = "."
    d.p(8, 16, "y"); d.p(12, 16, "y")
    for (const y of [9, 10, 11, 12, 13]) { d.p(5, y, "."); d.p(15, y, ".") }
    for (let k = 0; k < 6; k++) for (let w = 0; w < (k < 4 ? 3 : 2); w++) {
      const y = pose === 1 ? 9 - k + w : dive && pose !== 2 ? 10 - Math.floor(k * 1.4) + w : 10 + Math.floor(k * 0.6) + w
      d.p(5 - k, y, w === 0 || (k + w) % 2 ? "!" : "$"); d.p(15 + k, y, w === 0 || !((k + w) % 2) ? "!" : "$")
    }
  }
  const tabard = () => { for (const y of [10, 11, 12]) d.h(8, 12, y, "N"); d.h(9, 11, 13, "M"); d.p(10, 11, "w") }
  const scarf = () => { d.h(7, 13, 9, "N"); d.p(13, 10, "M") }
  const plate = () => { for (const y of [9, 10, 11, 12]) d.h(7, 13, y, "u"); d.h(7, 13, 9, "W"); d.h(8, 12, 13, "t"); d.p(10, 11, "N") }
  // Pokrývka hlavy podle typu jednotky: pozná se podle ní i plavec, ze kterého kouká jen hlava.
  const hat = () => {
    switch (type) {
      case "settler": if (kin === "thal") { d.h(6, 14, 4, "N"); d.h(7, 13, 3, "N"); d.p(8, 3, "M"); d.p(15, 4, "M"); d.p(16, 5, "N"); d.p(16, 6, "M"); break }   // vydra: šátek s uzlem místo slamáku
        d.h(5, 15, 4, "y"); d.h(7, 13, 3, "x"); d.h(8, 12, 2, "y"); d.p(10, 1, "Y"); break                    // slamák
      case "trader": d.h(5, 15, 4, "B"); d.h(7, 13, 3, "b"); d.h(8, 12, 2, "b"); d.h(7, 13, 4, "N"); break                    // klobouk se stuhou v barvě rodu
      case "worker": case "workerb": d.h(7, 13, 3, "b"); d.h(6, 14, 4, "l"); d.p(15, 4, "l"); break                           // čapka s kšiltem
      case "scout": d.h(6, 14, 4, "N"); d.p(14, 5, "M"); d.p(13, 3, "w"); d.p(13, 2, "w"); d.p(14, 1, "w"); break            // šátek s pírkem
      case "warrior": case "templar": case "axeman": d.h(7, 13, 3, "l"); d.h(6, 14, 4, "N"); d.p(14, 4, "M"); break          // kožená čapka s páskou
      case "spearman": case "hoplite": d.h(6, 14, 4, "u"); d.h(8, 12, 3, "W"); d.p(10, 2, "W"); d.p(10, 1, "w"); break        // špičatá přilba
      case "archer": case "hunter": case "camel": d.h(7, 13, 3, "N"); d.h(6, 14, 4, "N"); d.p(6, 5, "M"); d.p(14, 5, "M"); d.p(10, 2, "N"); break   // kapuce
      case "crossbow": d.h(5, 15, 4, "t"); d.h(7, 13, 3, "u"); d.h(8, 12, 2, "W"); break                                      // klobouková přilba se širokou krempou
      case "swordsman": d.h(6, 14, 4, "u"); d.h(7, 13, 3, "W"); d.v(10, 1, 2, "N"); d.p(11, 1, "M"); break                    // přilba s hřebenem
      case "manatarms": d.h(7, 13, 3, "W"); d.h(6, 14, 4, "u"); d.h(6, 14, 5, "u"); d.p(10, 2, "N"); d.p(10, 1, "N"); break   // hrncová přilba
      case "horseman": case "raider": case "chariot": d.h(7, 13, 4, "l"); d.h(8, 12, 3, "L"); d.p(12, 2, "N"); d.p(13, 1, "N"); d.p(14, 0, "M"); break   // čapka s chocholem
      case "knight": d.h(7, 13, 3, "W"); d.h(6, 14, 4, "u"); d.h(6, 14, 5, "u"); d.p(10, 2, "N"); d.p(11, 1, "N"); d.p(12, 0, "N"); d.p(12, 1, "M"); break   // hrncová přilba s velkým chocholem
    }
  }
  const owlHelm = () => { d.h(7, 13, 3, "u"); d.h(7, 13, 4, "W"); d.p(10, 2, "N"); d.p(10, 1, "N") }
  const X = 17
  let after = null
  switch (type) {
    case "warrior": case "axeman": tabard(); d.line(15, 13, 17, 8, "b"); for (const [y, a2, b2] of [[4, 17, 18], [5, 16, 19], [6, 16, 19], [7, 16, 19], [8, 17, 18]]) d.h(a2, b2, y, "l"); d.p(17, 5, "L"); d.p(19, 7, "b"); d.p(16, 5, "W"); d.p(19, 5, "W"); d.p(18, 8, "b"); break   // kyj
    case "templar": tabard(); d.v(X, 4, 15, "b"); d.p(X, 3, "y"); d.p(X - 1, 3, "x"); d.p(X + 1, 3, "y"); d.p(X, 2, "x"); for (const y of [9, 10, 11, 12]) d.h(2, 5, y, "N"); d.h(3, 4, 13, "M"); d.p(3, 10, "y"); d.p(4, 11, "y"); break
    case "spearman": case "hoplite":
      // štít s bodci: hroty míří dopředu a nahoru
      tabard(); for (let y = 6; y <= 13; y++) d.h(14, 17, y, "N"); d.v(14, 6, 13, "M"); d.h(15, 16, 5, "N"); d.h(15, 16, 14, "M"); d.p(16, 8, "W"); d.p(16, 11, "W")
      for (const y of [6, 9, 12]) { d.h(18, 19, y, "W"); d.p(18, y + 1, "t") } d.line(14, 4, 12, 1, "W"); d.v(16, 1, 4, "W"); d.p(16, 1, "w"); d.line(18, 4, 19, 2, "W")
      if (type === "hoplite") { for (const y of [8, 9, 10, 11, 12, 13]) d.h(1, 5, y, "N"); d.h(2, 4, 7, "N"); d.h(2, 4, 14, "M"); d.p(3, 10, "W"); d.p(3, 11, "W") } break
    case "archer": case "hunter": case "camel":
      scarf()
      if (type === "archer" && kin === "aur") { d.line(14, 11, 16, 6, "$"); d.p(16, 5, "$"); d.line(16, 5, 18, 0, "L"); d.line(17, 5, 19, 2, "l"); d.line(16, 4, 16, 0, "L"); d.p(18, 1, "b"); d.p(16, 1, "b"); for (let y = 11; y <= 15; y++) d.h(2, 4, y, y % 2 ? "l" : "L"); d.h(2, 4, 10, "b") }   // Vrhač třísek: třísky v tlapě, otep na boku
      else if (type === "archer" && kin === "thal") { d.line(13, 11, 16, 6, "!"); d.p(16, 5, "!"); kStamp(d, 15, 1, AMMO.shell) }   // Vrhač mušlí
      else if ((type === "archer" || type === "camel") && kin === "zahi") {
        if (type === "archer") { d.line(14, 11, 16, 6, "$"); d.p(16, 5, "$"); kStamp(d, 15, 1, [".y.Y", "y.Y.", ".Yy."]); for (let y = 11; y <= 15; y++) d.h(1, 4, y, "L"); d.h(1, 4, 10, "y"); d.p(2, 9, "Y"); d.p(3, 9, "y"); d.h(1, 4, 15, "l") }   // Zrnomet: hrst zrní, pytel na boku
        else { d.p(5, 7, "$"); d.p(5, 8, "$"); d.p(16, 7, "$"); d.p(16, 8, "$"); d.p(17, 8, "y"); d.p(18, 7, "Y"); d.p(19, 9, "y"); d.p(19, 6, "y") }   // Lícní střelec: nafouklé líce, plive zrní
      }
      else kBow(d, 10, 12)
      if (type === "hunter") { d.p(14, 2, "w"); d.p(15, 1, "w") }
      if (type === "camel") { for (const y of [16, 17, 18]) for (let x = 0; x < 20; x++) g[y][x] = "."; d.line(8, 15, 4, 17, "$"); d.p(3, 16, "$"); d.p(3, 17, "!"); d.line(12, 15, 15, 18, "$"); d.p(16, 18, "$"); d.h(1, 5, 9, "N"); d.h(0, 3, 8, "N"); d.p(5, 10, "M"); d.p(0, 14, "s"); d.p(1, 17, "S"); d.h(0, 1, 12, "s") } break   // v běhu, šátek vlaje
    case "crossbow":
      scarf()
      if (kin === "zahi") kStaffSling(d, "nut", "$")                                                      // Ořechomet
      else if (kin === "thal") { d.line(12, 15, 18, 1, "b"); d.p(19, 0, "W"); d.p(18, 0, "u"); d.p(19, 1, "u"); d.p(17, 1, "W"); d.p(19, 2, "W"); d.p(13, 12, "!"); for (const [x, y] of [[2, 12], [3, 11], [4, 12], [3, 13], [2, 14], [4, 14], [3, 15]]) d.p(x, y, "L"); d.line(5, 13, 12, 15, "L") }   // Harpunář: harpuna a stočené lano
      else if (kin === "aur") after = () => { d.line(6, 11, 4, 3, "$"); d.line(14, 11, 16, 3, "$"); kStamp(d, 1, 0, [".bbbbbbbbbbbbbbbLL.", "blllllllllllllllLbL", ".BBBBBBBBBBBBBBBLL."]) }   // Vrhač polen: poleno nad hlavou
      else kCrossbow(d, 11, 13)
      break
    case "swordsman": tabard(); if (owl) owlHelm(); for (const x of [17, 18]) d.v(x, 2, 11, x === 17 ? "W" : "u"); d.p(17, 1, "w"); d.h(15, 19, 12, "y"); d.v(17, 13, 14, "b"); for (const y of [10, 11, 12]) d.h(2, 5, y, "N"); d.h(3, 4, 9, "N"); d.h(3, 4, 13, "M"); d.p(3, 11, "W"); break
    case "manatarms": plate(); if (owl) owlHelm(); for (const x of [17, 18]) d.v(x, 2, 11, x === 17 ? "W" : "u"); d.p(17, 1, "w"); d.h(15, 19, 12, "y"); for (let y = 7; y <= 15; y++) d.h(1, 5, y, "u"); d.h(1, 5, 7, "W"); d.v(1, 8, 15, "W"); d.v(3, 8, 14, "N"); d.h(2, 4, 10, "N"); d.h(2, 4, 16, "t"); break
    case "scout": scarf(); if (owl) { d.h(7, 9, 6, "t"); d.h(11, 13, 6, "t"); d.p(8, 6, "v"); d.p(12, 6, "v") } d.line(14, 10, 16, 8, "$"); d.h(14, 16, 6, "y"); d.h(14, 16, 7, "Y"); d.h(17, 19, 5, "x"); d.h(17, 19, 6, "y"); d.h(17, 19, 7, "Y"); d.p(19, 6, "v"); break   // dalekohled
    case "settler": scarf(); if (owl) { for (const y of [9, 10, 11, 12]) d.h(1, 4, y, "l"); d.h(1, 4, 9, "L"); d.h(1, 4, 13, "b") } else { for (const y of [9, 10, 11, 12]) d.h(15, 18, y, "l"); d.h(15, 18, 9, "L"); d.h(15, 18, 13, "b"); d.p(16, 8, "b"); d.p(17, 8, "b") } if (owl) { d.v(X, 6, 15, "b"); d.p(X, 5, "y"); d.p(X, 4, "x") } break
    case "trader":
      scarf()
      if (owl) {
        // sova nese brašnu přes rameno: řemen šikmo přes hruď, brašna u boku, v ní žaludy
        d.line(7, 9, 13, 13, "B"); for (const y of [12, 13, 14, 15]) d.h(15, 18, y, "l"); d.h(15, 18, 12, "b"); d.h(15, 18, 15, "B"); d.p(16, 13, "L"); d.p(16, 11, "Y"); d.p(17, 11, "y"); d.p(16, 10, "B"); d.p(17, 10, "B")
      } else if (kin === "thal") {
        // vydra nese síť s mušlemi a žaludy na holi přes rameno
        d.line(13, 10, 18, 4, "b"); for (const y of [5, 6, 7, 8, 9]) d.h(15, 19, y, (y % 2) ? "t" : "u"); d.h(16, 18, 10, "t"); d.p(16, 6, "w"); d.p(18, 8, "w"); d.p(17, 8, "Y"); d.p(17, 7, "B"); d.p(16, 9, "x"); d.p(18, 6, "y"); d.p(18, 5, "B")
      } else if (kin === "aur") {
        // bobr nese nůši z proutí: pletený vzor, nahoře žaludy
        for (const y of [5, 6, 7, 8, 9, 10, 11, 12, 13]) for (let x = 15; x <= 19; x++) d.p(x, y, (x + y) % 2 ? "l" : "b")
        d.h(15, 19, 5, "L"); d.h(16, 18, 14, "B"); d.p(16, 4, "Y"); d.p(18, 4, "y"); d.p(17, 4, "Y"); d.p(16, 3, "B"); d.p(18, 3, "B"); d.p(14, 9, "B"); d.p(14, 10, "B")
      } else {
        // křeček nese krosnu vyšší než on sám: rám, pytel, nahoře žaludy
        for (const y of [6, 7, 8, 9, 10, 11, 12, 13]) { d.h(15, 19, y, "L"); d.p(15, y, "l"); d.p(19, y, "b") } d.h(15, 19, 6, "x"); d.h(15, 19, 14, "b"); d.h(16, 18, 15, "B"); d.h(16, 18, 10, "l"); d.p(17, 11, "N")
        // hromada žaludů: tmavá čepička nad zlatým tělem
        d.h(15, 19, 5, "Y"); d.p(16, 5, "y"); d.p(18, 5, "y"); d.p(15, 4, "B"); d.p(17, 4, "B"); d.p(19, 4, "B"); d.p(16, 4, "y"); d.p(18, 4, "Y"); d.p(16, 3, "B"); d.p(18, 3, "B"); d.p(17, 3, "y"); d.p(17, 2, "B")
        d.p(14, 9, "B"); d.p(14, 10, "B")
      }
      break
    // rýč opřený o zem: příčné držadlo nahoře, široký list dole (dřív tyč s malou hlavicí nahoře, která vypadala jako kopí)
    case "worker": scarf(); d.v(X, 6, 11, "b"); d.h(X - 1, X + 1, 5, "l"); d.h(X - 1, X + 1, 12, "W"); for (const y of [13, 14, 15]) d.h(X - 1, X + 1, y, "u"); d.v(X - 1, 13, 15, "W"); d.p(X + 1, 15, "t"); d.p(X, 16, "t"); break
    case "workerb": scarf(); break
    case "horseman": case "chariot": case "raider": case "knight":
      if (owl) {
        // střemhlav: přilba nebo šátek a plášť vlající za křídly
        if (type === "knight") { plate(); owlHelm() } else tabard()
        d.h(6, 14, 9, "N"); d.line(6, 14, 4, 18, "N"); d.line(7, 14, 5, 18, "N"); d.line(8, 15, 7, 19, "M"); d.line(14, 14, 16, 18, "N"); d.line(13, 14, 15, 18, "N"); d.line(12, 15, 13, 19, "M")
        d.p(9, 16, "y"); d.p(11, 16, "y"); d.p(9, 17, "y"); d.p(11, 17, "y")
      } else { if (type === "knight") plate(); else tabard() }
      break
    default: return null
  }
  if (!owl) hat()
  if (after) after()
  // Vzpřímení jezdí na kozlu (bobří dřevovoz na vozíku); ve vodě z nich kouká jen hlava, tam se kreslí bez něj (póza 9).
  if (!owl && pose !== 9) {
    if (type === "horseman" || type === "raider" || type === "knight") return joinRows(kinMount(g, type))
    if (type === "chariot") return joinRows(kinCart(g))
  }
  return joinRows(g)
}
// Krok vzpřímených zvířat (křečci, bobři, vydry, krysáci, veverky): `walkFrames` jejich tenké nohy nepozná, proto zvlášť.
// Zvednutá noha je o bod kratší a chodidlo vykročí o bod dopředu; druhý snímek totéž druhou nohou.
// Kdo má přes nohy něco jiného (jezdec na kozlu, běžící střelec), snímky nedostane.
const uprightLegsFree = (kin, G) => {
  const T = kGrid(UPRIGHT[kin])
  for (let y = 16; y <= 18; y++) for (let x = 7; x <= 14; x++) if (G[y][x] !== T[y][x]) return null
  return T
}
const uprightWalk = (kin, g) => {
  if (!UPRIGHT[kin] || kin === "lume") return null
  const G = g.split("\n").map((r) => r.split("")), T = uprightLegsFree(kin, G)
  if (!T) return null
  const lifted = (x0) => {
    const out = G.map((r) => r.slice())
    for (let y = 16; y <= 18; y++) for (let x = x0 - 1; x <= x0 + 1; x++) out[y][x] = "."
    out[16][x0] = T[16][x0]
    for (let k = -1; k <= 1; k++) out[17][x0 + k + 1] = T[18][x0 + k]
    return joinRows(out)
  }
  return [lifted(8), lifted(12)]
}
/** Kresba jednotky druhu (nebo null, když ji druh nestaví). */
const KIN_HAND = { tark: quadUnit("tark"), sylv: quadUnit("sylv"), morv: quadUnit("morv"), khar: quadUnit("khar"), lume: uprightUnit("lume"), zahi: uprightUnit("zahi"), aur: uprightUnit("aur"), thal: uprightUnit("thal"), barb: uprightUnit("barb"), free: uprightUnit("free") }
for (const [kin, draw] of Object.entries(KIN_HAND)) for (const type of Object.keys(UNITS)) {
  const g = draw(type)
  if (!g) continue
  const name = `u_b${kin}${type}`
  unitPair(name, g)
  if (kin === "lume") { unitPair(`${name}_w1`, draw(type, 1)); unitPair(`${name}_w2`, draw(type, 2)); unitPair(`${name}_t1`, draw(type, 3)); unitPair(`${name}_t2`, draw(type, 4)) }
  else if (QUAD[kin] && ["horseman", "raider", "knight"].includes(type)) { unitPair(`${name}_w1`, draw(type, 1)); unitPair(`${name}_w2`, g) }
  else if (QUAD[kin] && ["archer", "hunter", "crossbow"].includes(type)) { unitPair(`${name}_w1`, qHop(g)); unitPair(`${name}_w2`, g) }
  else if (QUAD[kin] && QUAD_FIGHTER(kin, type)) QUAD_FIGHT[kin].legs.forEach((leg, i) => unitPair(`${name}_w${i + 1}`, qStep(g, leg, QUAD_FIGHT[kin].legTop)))
  else if (QUAD[kin]) qWalk(g, kin).forEach((w, i) => unitPair(`${name}_w${i + 1}`, w))
  else { const walk = walkFrames(g) ?? uprightWalk(kin, g); if (walk) walk.forEach((w, i) => unitPair(`${name}_w${i + 1}`, w)) }
  // Bobři a vydry ve vodě plavou: z vody kouká hlava s pokrývkou podle typu jednotky.
  if (kin === "aur" || kin === "thal") unitPair(`${name}_s`, joinRows(beastSwim(draw(type, 9).split("\n").map((r) => r.split("")), 6)))
}
// ---------------------------------------------------------------- mrknutí a výjevy (snímky `_b`, `_g1`, `_g2`)
// Vznikají ze stejné kresby jednotky nad pozměněnou šablonou těla, takže výstroj sedí a přilba či brýle zakryjí oči stejně
// jako u stojící jednotky. Úprava je seznam bodů [x, y, barva] v souřadnicích šablony. Snímek, který vyjde stejný jako
// základní, se neukládá; hra pak mrknutí nebo snímek výjevu u té jednotky prostě vynechá.
const tplRows = (kin) => (QUAD[kin] ? QUAD[kin].rows : UPRIGHT[kin])
const tplEdit = (kin, edits) => { const g = kGrid(tplRows(kin)); for (const [x, y, c] of edits) g[y][x] = c; return g.map((r) => r.join("")) }
const tplWith = (kin, rows, sh, mode, fn) => {
  const q = QUAD[kin], u = UPRIGHT[kin]
  if (q) { QUAD[kin] = { ...q, rows, dy: q.dy + sh, hy: q.hy + sh, sh }; QUAD_MODE = mode } else UPRIGHT[kin] = rows
  try { return fn() } finally { QUAD_MODE = ""; if (q) QUAD[kin] = q; else UPRIGHT[kin] = u }
}
// Zavřené oči: místo oka tmavší srst (u jezevce tmavý pruh přes oko, u sovy přivřená víčka přes celé oko).
const EYES_SHUT = {
  tark: [[16, 6, "!"]], sylv: [[16, 8, "!"]], morv: [[16, 6, "!"]], khar: [[16, 13, "2"]],
  lume: [[7, 6, "$"], [8, 6, "!"], [9, 6, "!"], [11, 6, "!"], [12, 6, "!"], [13, 6, "$"]],
  zahi: [[8, 6, "!"], [12, 6, "!"]], aur: [[8, 6, "!"], [12, 6, "!"]], thal: [[8, 6, "!"], [12, 6, "!"]],
  barb: [[7, 6, "!"], [13, 6, "!"]], free: [[8, 6, "!"], [12, 6, "!"]],
}
// Snímky výjevů (hra je střídá v `gag`, src/view/unitAnim.ts):
//  – medvěd zívá: oko zavřené, tlama dokořán (pod čenichem rudý jícen a o dva body níž spodní čelist);
//  – křeček si cpe líce: `g1` líce o bod širší, `g2` nacpané k prasknutí;
//  – krysák se drbe za uchem: paže podél hlavy s růžovou tlapkou u ucha, střídavě rovně a s loktem ven, oko na té straně slastně přivřené.
const GAG_ART = {
  morv: { g1: [[16, 6, "!"], [17, 9, "R"], [18, 9, "r"], [17, 10, "L"], [18, 10, "L"], [16, 10, "!"]] },
  zahi: {
    g1: [[4, 7, "w"], [15, 7, "w"], [4, 8, "w"], [15, 8, "w"]],
    g2: [[4, 7, "w"], [15, 7, "w"], [4, 8, "w"], [15, 8, "w"], [3, 7, "w"], [16, 7, "w"], [3, 8, "W"], [16, 8, "W"], [5, 6, "w"], [14, 6, "w"], [5, 9, "W"], [14, 9, "W"], [8, 6, "!"], [12, 6, "!"]],
  },
  // Paže je dva body silná (srst a tmavý spodek), loket trčí ven z obrysu těla a růžová tlapka je u ucha přes dva body.
  barb: {
    g1: [[7, 6, "!"], [6, 11, "."], [5, 11, "$"], [4, 10, "$"], [5, 10, "!"], [3, 9, "$"], [4, 9, "!"], [3, 8, "$"], [4, 8, "!"], [4, 7, "$"], [4, 6, "f"], [5, 6, "f"], [5, 7, "f"]],
    g2: [[7, 6, "!"], [6, 11, "."], [5, 11, "$"], [4, 10, "$"], [5, 10, "!"], [2, 9, "$"], [3, 9, "!"], [2, 8, "$"], [3, 8, "!"], [3, 7, "$"], [4, 7, "!"], [4, 6, "$"], [4, 5, "f"], [5, 5, "f"], [5, 6, "f"]],
  },
}
// Nápřah a výpad (`_a1`, `_a2`): silné pózy místo natáčení stojícího obrázku (hra je střídá při útoku zblízka, vlk i při skoku).
// Čtyřnožci: `a1` přikrčení (tělo níž na zkrácených nohou; výstroj se posune s ním přes `dy`), `a2` skok s nohama
// nataženýma dopředu a dozadu, protažený o dva sloupce (smear) a posunutý o dva body vpřed.
// Vzpřímení: `a1` záklon s vytažením vzhůru, `a2` hluboký předklon s vykročením (plátno 32 × 20, ať se zbraň neořízne). Sovy mají místo toho snímky křídel.
const MELEE = ["warrior", "axeman", "spearman", "hoplite", "swordsman", "manatarms", "templar", "scout"]
const QUAD_PLAIN = (type) => !["horseman", "raider", "knight", "archer", "hunter", "crossbow", "scout"].includes(type)
const quadCrouch = (kin) => { const r = QUAD[kin].rows, L = QUAD[kin].L, n = QUAD[kin].cr; return [...Array(n).fill(""), ...r.slice(0, 19 - L), ...r.slice(19 - L + n)] }
const quadJump = (kin) => {
  const q = QUAD[kin], r = q.rows, y0 = 19 - q.L, g = kGrid(r.slice(0, y0))
  q.legs.forEach(([a, b], i) => { const dir = i < 2 ? -1 : 1; for (let k = 0; k < 3; k++) for (let x = a; x <= b; x++) { const X = x + dir * (k + 1); if (X >= 0 && X < 20) g[y0 + k][X] = r[y0][x] } })
  return g.map((row) => row.join(""))
}
const toGrid = (g) => g.split("\n").map((r) => r.padEnd(20, ".").split(""))
/**
 * Náklon vzpřímené postavy na plátně 32 × 20 (běžná kresba v něm leží od x 6): řádek `y` se posune o `sh(y)` do strany
 * a o `dv(y)` svisle. Kreslí se odspodu, takže stlačený horní řádek překryje ten pod sebou; `fill` = řádky, které se
 * při protažení vzhůru zdvojí, aby v těle nezůstala mezera.
 */
const lean = (G, sh, dv = () => 0, fill = []) => {
  const out = Array.from({ length: 20 }, () => Array(32).fill("."))
  const put = (y, Y) => G[y].forEach((c, x) => { const X = x + 6 + sh(y); if (c !== "." && X >= 0 && X < 32 && Y >= 0 && Y < 20) out[Y][X] = c })
  for (let y = 19; y >= 0; y--) { if (fill.includes(y)) put(y, y - 1); put(y, y + dv(y)) }
  return joinRows(out)
}
/** Protažení: sloupce `cols` se zdvojí a kresba se posune o `dx` vpřed. */
const stretch = (G, cols, dx) => joinRows(G.map((row) => { const wide = []; row.forEach((c, x) => { wide.push(c); if (cols.includes(x)) wide.push(c) }); const out = Array(24).fill("."); wide.forEach((c, x) => { if (c !== "." && x + dx < 24) out[x + dx] = c }); return out }))
/** Liška po skoku: předek o tři body níž, čenich v trávě, zadek zůstává nahoře; co by přesáhlo pod zem, se ořízne. */
const noseDive = (G) => {
  let bot = 19; while (bot > 0 && G[bot].every((c) => c === ".")) bot--
  const out = G.map((r) => r.map(() => "."))
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const Y = y + (x >= 13 ? 3 : x >= 10 ? 2 : x >= 7 ? 1 : 0); if (G[y][x] !== "." && Y <= bot) out[Y][x] = G[y][x] }
  return joinRows(out)
}
for (const [kin, draw] of Object.entries(KIN_HAND)) for (const type of Object.keys(UNITS)) {
  const g = draw(type)
  if (!g) continue
  const name = `u_b${kin}${type}`
  const extra = (tag, rows, sh = 0) => { const f = tplWith(kin, rows, sh, tag, () => draw(type)); if (f && f !== g) unitPair(`${name}_${tag}`, f) }
  extra("b", tplEdit(kin, EYES_SHUT[kin]))
  for (const [tag, edits] of Object.entries(GAG_ART[kin] ?? {})) extra(tag, tplEdit(kin, edits))
  if (QUAD[kin] && QUAD_FIGHTER(kin, type)) {
    // bojové postoje mají nápřah a úder kreslené z téže pózy (posun o celé body, přemalované tlapy a tlama)
    unitPair(`${name}_a1`, quadFight(kin, type, "a1")); unitPair(`${name}_a2`, quadFight(kin, type, "a2"), 24)
    if (kin === "sylv") unitPair(`${name}_g1`, noseDive(toGrid(g)))
  } else if (QUAD[kin] && QUAD_PLAIN(type)) {
    const melee = MELEE.includes(type), fox = kin === "sylv", wolf = kin === "tark"
    // Přikrčení potřebuje útok i liščí myškování, skok útok, vlčí běh i liščí myškování.
    if (melee || fox) extra("a1", quadCrouch(kin), QUAD[kin].cr)
    if (melee || fox || wolf) unitPair(`${name}_a2`, stretch(toGrid(tplWith(kin, quadJump(kin), 0, "a2", () => draw(type))), [], 2), 24)
    if (fox) unitPair(`${name}_g1`, noseDive(toGrid(g)))
  } else if (UPRIGHT[kin] && kin !== "lume" && MELEE.includes(type)) {
    const G = toGrid(g)
    // Nápřah: postava se vytáhne o bod vzhůru a prohne dozadu, hlava a zbraň ucuknou o čtyři body.
    unitPair(`${name}_a1`, lean(G, (y) => (y <= 4 ? -4 : y <= 8 ? -3 : y <= 11 ? -2 : y <= 14 ? -1 : 0), (y) => (y <= 8 ? -1 : 0), [9]), 32)
    // Výpad: předklon, a kdo má nohy volné, vykročí přední nohou.
    const F = G.map((r) => r.slice()), T = uprightLegsFree(kin, G)
    if (T) { for (let y = 16; y <= 18; y++) for (let x = 11; x <= 13; x++) F[y][x] = "."; F[16][12] = T[16][12]; F[17][13] = T[17][12]; for (let k = -1; k <= 1; k++) F[18][14 + k] = T[18][12 + k] }
    // Výpad: hlava a zbraň vyrazí o šest bodů vpřed a tělo se o bod sníží do předklonu.
    unitPair(`${name}_a2`, lean(F, (y) => (y <= 4 ? 6 : y <= 8 ? 5 : y <= 11 ? 3 : y <= 14 ? 2 : y === 15 ? 1 : 0), (y) => (y <= 11 ? 1 : 0)), 32)
  }
}
// Medvěd v zimním spánku: leží stočený na břiše, hlavu na tlapách, oči zavřené, přes hřbet deku v barvách rodu.
unitPair("u_bmorvsleep", joinRows(kGrid([
  "", "", "", "", "", "", "",
  "......!!!!!!........",
  "....!!$$$$$$!!......",
  "...!$$$$$$$$$$!..!..",
  "..!$$NNNNNNNN$$!.!!.",
  ".!$NNNNNNNNNNNN$!$$!",
  ".!$MMMMMMMMMMMM$$$$$",
  "!$$$$$$$$$$$$$$$$$$$",
  "!$$$$$$$$$$$$!$kk$$L",
  "!$$$$$$$$$$$!$$$$!LL",
  "!!$$$$$$$$$!$$$$$$!k",
  ".!!$$$$$$$$!$$$$$$!.",
  "..!!!!!!!!!!.!!!!!..",
])))
// Nádech spáče (`_n`): hřbet i s dekou se o bod zvedne; hra oba snímky pomalu střídá.
unitPair("u_bmorvsleep_n", joinRows(kGrid([
  "", "", "", "", "", "",
  "......!!!!!!........",
  "....!!$$$$$$!!......",
  "...!$$$$$$$$$$!.....",
  "..!$$NNNNNNNN$$!.!..",
  "..!NNNNNNNNNNNN!.!!.",
  ".!$NNNNNNNNNNNN$!$$!",
  ".!$MMMMMMMMMMMM$$$$$",
  "!$$$$$$$$$$$$$$$$$$$",
  "!$$$$$$$$$$$$!$kk$$L",
  "!$$$$$$$$$$$!$$$$!LL",
  "!!$$$$$$$$$!$$$$$$!k",
  ".!!$$$$$$$$!$$$$$$!.",
  "..!!!!!!!!!!.!!!!!..",
])))
// Veverka zlodějka (havěť): veverka svobodných kmenů bez výstroje, v tlapkách drží ukradený žalud.
{
  const g = kGrid(UPRIGHT.free), d = kPen(g)
  d.h(7, 13, 10, "B"); d.h(7, 13, 11, "b"); d.p(8, 10, "b"); d.p(10, 9, "B")                       // čepička žaludu se stopkou
  for (const y of [12, 13]) d.h(8, 12, y, "y"); d.h(9, 11, 14, "Y"); d.p(9, 12, "x"); d.p(12, 12, "Y"); d.p(12, 13, "Y"); d.p(10, 15, "Y")
  d.p(7, 12, "$"); d.p(13, 12, "!")                                                                 // tlapky po stranách
  const name = "u_bfreesquirrel", gs = joinRows(g)
  unitPair(name, gs)
  // S prázdnýma tlapkama, dokud nic neukradla.
  unitPair(`${name}_0`, joinRows(kGrid(UPRIGHT.free)))
  const walk = walkFrames(gs) ?? uprightWalk("free", gs); if (walk) walk.forEach((w, i) => unitPair(`${name}_w${i + 1}`, w))
}
// Morské prasátko (havěť z moře, vystupuje z labutí): tříbarevné morče z boku – rezavý zadek a hlava, bílý pás, tmavé ucho,
// na hlavě pirátský šátek. Barvy jsou pevné (žádná zástupná srst), kreslí se jen v havěti (`u_bbarb…`).
{
  const gs = joinRows(kGrid([
    "", "", "", "", "", "", "",
    "...........rrrr.....",
    "....aaaawwwrRrrBB...",
    "..aaaaaawwwwaaaBaa..",
    ".aaaaaaawwwwaaaaaaa.",
    ".aaaaaaawwwwwaakaaa.",
    "YaaaaaaawwwwwaaaaaLf",
    "YYaaaaaawwwwwwaaaLLf",
    "YYaaaaaawwwwwwwaLLL.",
    "YYYaaaaawwwwwwwwWW..",
    ".YYYaaaWwwwwwwwWW...",
    "..YYYYYWWWWWWWWW....",
    "...FF.......FF......",
    "...fF.......fF......",
  ]))
  unitPair("u_bbarbguinea", gs)
  const walk = walkFrames(gs); if (walk) walk.forEach((w, i) => unitPair(`u_bbarbguinea_w${i + 1}`, w))
}
const HANDMADE = (kin, type) => !!KIN_HAND[kin]?.(type)

// ---------------------------------------------------------------- dobývání a plavidla po zvířecku
// Obsluha stroje: zvíře rodu stojí vlevo a opírá se tlapou do stroje. Vzpřímené rody jsou celá postava ze své šablony,
// čtyřnožci stojí na zadních (hlava ze šablony, trup, břicho, nohy a ocas v barvách druhu), takže druh je k poznání.
const siegeCrew = (kin, d) => {
  if (UPRIGHT[kin]) {
    const r = kGrid(UPRIGHT[kin]), sx = kin === "barb" ? 4 : kin === "zahi" ? 5 : 6
    for (let y = 0; y <= 18; y++) for (let x = sx; x < 20; x++) if (r[y][x] !== "." && x - sx <= 10) d.p(x - sx, y, r[y][x])
    d.h(7 - sx, 13 - sx, 9, "N"); d.p(13 - sx, 10, "M"); d.h(14 - sx, 15 - sx + 1, 12, kin === "thal" ? "!" : "$")
    return
  }
  if (kin === "khar") {   // jezevec sedí na bobku: šedý hřbet, tmavý bok, černé břicho, krátké nohy
    for (let y = 11; y <= 16; y++) { d.h(0, 6, y, "!"); d.h(0, 2, y, "$"); d.h(5, 6, y, "2") }
    d.h(1, 2, 10, "u"); d.p(0, 11, "u"); d.h(0, 7, 17, "2"); d.h(1, 3, 18, "2"); d.h(5, 8, 18, "2"); d.p(9, 18, "u")
    qHead(kin, d, 1, 6); d.h(1, 6, 11, "N"); d.h(6, 8, 13, "2"); d.p(9, 13, "u"); return
  }
  if (kin === "morv") {   // medvěd: široký trup s kulatými rameny, hlava vysunutá dopředu
    for (let y = 9; y <= 15; y++) { const x0 = y < 11 ? 1 : 0, x1 = y < 10 ? 6 : 8; d.h(x0, x1, y, "$"); d.p(x0, y, "!"); if (y > 10) d.h(6, 8, y, "L") }
    for (const x of [0, 5]) { d.v(x, 16, 18, "!"); for (const y of [16, 17]) d.h(x + 1, x + 2, y, "$"); d.h(x + 1, x + 3, 18, "$") }
    qHead(kin, d, 2, 2); d.h(1, 7, 10, "N"); d.h(7, 10, 12, "$"); return
  }
  const [a, b] = kin === "sylv" || kin === "khar" ? ["2", "2"] : ["$", "!"], big = kin === "morv" ? 1 : 0
  const body = kin === "khar" ? "!" : "$", back = kin === "khar" ? "$" : "!", belly = { sylv: "w", khar: "2", tark: "W", morv: "L" }[kin]
  if (kin === "sylv") { d.v(0, 9, 14, "$"); d.p(0, 8, "w"); d.p(0, 7, "w"); d.p(1, 8, "w") }
  if (kin === "tark") { d.v(0, 13, 16, "!"); d.p(0, 12, "$") }
  for (let y = 11; y <= 15; y++) { d.h(1, 5 + big, y, body); d.p(1 - big, y, back); d.h(4 + big, 5 + big, y, belly) }
  for (const x of [1, 4 + big]) { d.v(x, 16, 18, a); d.v(x + 1, 16, 18, b); d.p(x + 2, 18, kin === "khar" ? "w" : a) }
  const h = QUAD[kin].head[2]
  qHead(kin, d, 0, kin === "morv" ? 3 : 11 - h)
  d.h(1, 5 + big, 11, "N"); d.p(5 + big, 12, "M"); d.h(5 + big, 8, 13, a); if (kin === "khar") d.p(9, 13, "w")
}
// Dobývací stroje mají každý jiný obrys: prak je nízký s ramenem položeným dozadu, vrhač vysoká koza s protizávažím
// v barvě rodu, střílna plochá kuše na podstavci; kláda má stříšku. Každý nese praporek nebo plochu v barvě rodu.
const kinMachine2 = (kin, type) => {
  const g = kGrid([]), d = kPen(g)
  siegeCrew(kin, d)   // obsluha stojí za strojem: stroj se kreslí přes ni a zůstává celý vidět
  const wheel = (cx) => { for (let y = -1; y <= 2; y++) for (let x = -1; x <= 2; x++) if (!((x === -1 || x === 2) && (y === -1 || y === 2))) d.p(cx + x, 16 + y, "B"); d.p(cx, 16, "L"); d.p(cx + 1, 16, "l"); d.p(cx, 17, "l"); d.p(cx + 1, 17, "b") }
  const ball = (cx, cy, r) => {
    const [hi, c, lo] = { aur: ["L", "l", "b"], khar: ["l", "b", "B"], thal: ["w", "W", "u"], sylv: ["x", "y", "a"], tark: ["w", "z", "s"], zahi: ["L", "l", "b"], morv: ["W", "u", "t"] }[kin] ?? ["W", "u", "t"]
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) d.p(cx + x, cy + y, x + y > 0 ? lo : x + y < 0 ? hi : c)
    if (kin === "sylv") { d.p(cx, cy - r - 1, "a"); d.p(cx - 1, cy - r - 1, "r") }
    if (kin === "zahi") d.h(cx - r, cx + r, cy - r, "B")
  }
  const flag = (x, y) => { d.v(x, y, y + 5, "b"); for (let k = 0; k < 3; k++) d.h(x - 4 + (k === 2 ? 1 : 0), x - 1, y + k, k === 2 ? "M" : "N") }
  if (type === "ram") {
    if (kin === "zahi") {   // křeččí válec: velké ostnaté kolo
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const q = x * x + y * y; if (q <= 26) d.p(14 + x, 13 + y, q >= 18 ? "b" : (x + y) % 3 ? "l" : "L") }
      for (const [x, y] of [[14, 7], [18, 9], [19, 13], [18, 17], [10, 9]]) d.p(x, y, "W"); d.h(8, 14, 13, "B"); d.p(14, 13, "t")
      flag(13, 1)
      return joinRows(g)
    }
    for (let k = 0; k < 5; k++) d.h(13 - k, 13 + k, 5 + k, k === 4 ? "M" : "N")                 // stříška v barvě rodu
    d.p(13, 4, "b"); d.h(9, 18, 10, "b"); for (const x of [9, 17]) d.v(x, 11, 15, "b")
    d.h(7, 17, 12, "L"); d.h(7, 17, 13, "l"); d.h(7, 17, 14, "b"); d.v(17, 12, 14, "t")       // zavěšená kláda
    if (kin === "sylv") { d.v(18, 11, 14, "a"); d.v(19, 12, 13, "y"); d.p(18, 10, "r"); d.p(19, 11, "a") }
    else if (kin === "khar") { d.v(18, 11, 15, "u"); d.p(19, 11, "W"); d.p(19, 13, "W"); d.p(19, 15, "W") }
    else { d.v(18, 11, 15, "u"); d.v(19, 12, 14, "W") }
    d.h(8, 18, 15, "b"); wheel(10); wheel(16)
    return joinRows(g)
  }
  if (type === "catapult") {
    // prak: nízký podvozek, rameno zvednuté šikmo k nebi s miskou a nábojem, vpředu sloupek s praporkem
    d.h(8, 19, 13, "l"); d.h(8, 19, 14, "b"); d.h(11, 16, 14, "N"); d.p(16, 14, "M")
    d.v(17, 8, 12, "b"); d.v(18, 8, 12, "B")
    d.line(18, 11, 13, 5, "L"); d.line(18, 12, 13, 6, "l")
    d.h(11, 14, 5, "B"); d.p(11, 4, "B"); d.p(14, 4, "B"); ball(12, kin === "morv" ? 2 : 3, kin === "morv" ? 2 : 1)
    flag(19, 0); wheel(10); wheel(17)
  } else if (type === "trebuchet") {
    // vrhač: vysoká koza, dlouhé rameno, protizávaží v barvě rodu a prak s nábojem
    d.h(8, 19, 13, "l"); d.h(8, 19, 14, "b")
    d.line(10, 13, 14, 3, "b"); d.line(11, 13, 14, 5, "l"); d.line(18, 13, 14, 3, "B"); d.h(12, 16, 9, "b")
    d.line(7, 0, 18, 5, "L"); d.line(7, 1, 18, 6, "l"); d.p(14, 2, "t")
    for (let y = 7; y <= 11; y++) d.h(16, 19, y, y === 7 ? "t" : y === 11 ? "M" : "N"); d.v(19, 8, 11, "M"); d.v(16, 8, 10, "M"); d.p(17, 9, "t")
    d.v(10, 3, 4, "l"); ball(10, 6, 1)
    wheel(10); wheel(17)
  } else {
    // střílna: plochá kuše na podstavci, lučiště napříč, tětiva a dlouhá střela
    d.h(8, 19, 13, "l"); d.h(8, 19, 14, "b")
    d.v(13, 10, 12, "b"); d.v(14, 10, 12, "B"); for (let y = 10; y <= 12; y++) d.h(10, 12, y, y === 12 ? "M" : "N"); d.p(11, 11, "w")
    d.line(15, 2, 10, 7, "u"); d.line(15, 13, 10, 9, "u")
    d.h(8, 18, 8, "l"); d.h(8, 18, 9, "b"); d.h(9, 16, 7, "l"); d.h(17, 19, 7, "W"); d.p(19, 7, "w"); d.p(18, 6, "u"); d.p(18, 8, "u"); d.p(9, 6, "N"); d.p(8, 7, "N")
    d.line(15, 1, 17, 4, "B"); d.v(17, 4, 11, "B"); d.v(16, 3, 12, "b"); d.line(17, 11, 15, 13, "B"); d.p(15, 1, "L"); d.p(15, 2, "b")
    wheel(10); wheel(17)
  }
  return joinRows(g)
}
// Každý rod má stroj s vlastním nákladem a zvíře, které ho tlačí (`kinMachine` v roles.px.js); sovy nesou balvan v síti a letí.
const kinSiege = (kin, type) => {
  if (kin !== "lume") return kinMachine2(kin, type)
  const draw = (pose) => {
    const big = type === "trebuchet", src = kGrid(UPRIGHT[kin]), g = kGrid([]), d = kPen(g)
    for (let y = 3; y <= 15; y++) for (let x = 6; x <= 14; x++) g[y - 3][x] = src[y][x]
    for (let k = 0; k < 6; k++) for (let w = 0; w < (k < 4 ? 3 : 2); w++) { const y = (pose === 2 ? 8 + Math.floor(k * 0.6) : 6 - k) + w; d.p(5 - k, y, w === 0 || (k + w) % 2 ? "!" : "$"); d.p(15 + k, y, w === 0 || !((k + w) % 2) ? "!" : "$") }
    d.h(7, 13, 6, "N"); d.p(13, 7, "M"); d.p(8, 13, "y"); d.p(12, 13, "y")
    if (type === "ram") {
      // klovač: okovaná kláda v pařátech a přilba
      d.h(7, 13, 0, "u"); d.h(7, 13, 1, "W"); d.h(2, 17, 14, "L"); d.h(2, 17, 15, "l"); d.h(2, 17, 16, "b"); d.v(18, 13, 17, "u"); d.v(19, 14, 16, "W"); d.v(8, 14, 16, "N"); d.v(12, 14, 16, "N")
      return joinRows(g)
    }
    const r = big ? 3 : 2, cy = 16
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) d.p(10 + x, cy + y, x + y > 1 ? "T" : x + y > -2 ? "t" : "u")
    d.p(10 - 1, cy - 1, "W"); d.line(8, 13, 8, cy - 1, "l"); d.line(12, 13, 12, cy - 1, "l")
    if (big) { d.h(7, 13, 16, "l"); for (const x of [3, 16]) { d.h(x, x + 1, 15, "u"); d.h(x, x + 1, 16, "t") ; d.line(x, 14, x < 10 ? 8 : 12, 12, "b") } }
    return joinRows(g)
  }
  return [draw(1), draw(2)]
}
// Plavidla: `size` 0 = převozní (bez plachty, s rancem), 1 = menší válečné, 2 = velké se dvěma plachtami.
const kinShip = (kin, size) => {
  const g = kGrid([]), d = kPen(g)
  const water = () => { for (let x = 1; x < 18; x++) g[17][x] = x % 3 ? "v" : "w"; for (let x = 2; x < 17; x++) g[18][x] = x % 2 ? "I" : "v" }
  const head = (x, y) => { d.p(x, y, "!"); d.p(x + 2, y, "!"); d.h(x, x + 2, y + 1, "$"); d.p(x, y + 2, "$"); d.p(x + 1, y + 2, "k"); d.p(x + 2, y + 2, "$"); d.h(x - 1, x + 3, y + 3, "N") }
  const sail = (x, top) => { d.v(x, top, 12, "b"); for (let k = 0; k < 4; k++) d.h(x + 1, x + 2 + Math.min(k, 2), top + k, k === 3 ? "M" : "N") }
  water()
  if (kin === "lume") {
    // letka: sovy letí nad vodou, pod nimi stíny
    // letka: dvě sovy v plné velikosti letí nad vodou, zadní výš a napůl schovaná za přední; křídly mávají střídavě.
    // Velká letka má přilby a přední sova nese praporec rodu.
    const OWL = ["!.....!", "$$$$$$$", "yk$$$yk", "ww$a$ww", "$wwwww$", "$w$w$w$", ".$www$.", "..y.y.."]
    const owl = (dd, ox, oy, up, helm, flag) => {
      for (let k = 1; k <= 4; k++) for (let w = 0; w < (k < 4 ? 3 : 2); w++) { const y = oy + (up ? 4 - k + w : 3 + Math.floor(k * 0.7) + w); dd.p(ox - k, y, w === 0 || (k + w) % 2 ? "!" : "$"); dd.p(ox + 6 + k, y, w === 0 || !((k + w) % 2) ? "!" : "$") }
      kStamp(dd, ox, oy, OWL); dd.h(ox + 1, ox + 5, oy + 4, "N"); dd.p(ox + 5, oy + 5, "M")
      if (helm) { dd.h(ox, ox + 6, oy + 1, "u"); dd.h(ox + 1, ox + 5, oy, "W"); dd.p(ox + 3, oy - 1, "N") }
      if (flag) { dd.h(ox - 4, ox - 1, oy + 6, "N"); dd.h(ox - 4, ox, oy + 7, "N"); dd.h(ox - 3, ox, oy + 8, "M"); dd.p(ox + 1, oy + 7, "b") }
    }
    return [1, 2].map((pose) => { const gg = kGrid([]), dd = kPen(gg); for (let x = 1; x < 18; x++) gg[17][x] = x % 3 ? "v" : "w"; for (let x = 2; x < 17; x++) gg[18][x] = x % 2 ? "I" : "v"
      if (size === 0) { owl(dd, 6, 4, pose === 1, false, false); return joinRows(gg) }
      // zadní sova je o stupeň tmavší, ať se křídla obou neslijí; velká letka nese v pařátech pytel kamení
      const gr = kGrid([]); owl(kPen(gr), 4, 1, pose === 2, size === 2, false)
      gr.forEach((r, y) => r.forEach((c, x) => { if (c !== ".") gg[y][x] = c === "$" ? "!" : c === "w" ? "W" : c }))
      if (size === 2) { dd.p(5, 9, "b"); dd.p(4, 10, "b"); kStamp(dd, 1, 10, [".NN.", "lLLl", "lLLb", "llbb", ".bb."]) }
      owl(dd, 9, 9, pose === 1, size === 2, false)
      return joinRows(gg) })
  }
  if (kin === "thal") {
    // vodní hlídka: plavci s přilbami a harpunami
    // vodní hlídka: vydry plavou v klínu, z vody jim kouká hřbet, zvednutá hlava se světlým hrdlem a ocas,
    // každá nese kopí; velká hlídka má tři plavce, přilby a praporec rodu na kopí vůdce.
    for (let y = 17; y <= 18; y++) for (let x = 0; x < 20; x++) g[y][x] = "."
    const swim = (x, y, lead) => {
      kStamp(d, x, y, [".........!!!.", "........!!k!w", "........!zzzk", ".........zz..", "..!!$$$!!z!..", "!!.!!!!!!!..."])
      for (let i = 2; i <= 11; i++) d.p(x + i, y + 6, (i + x) % 3 ? "v" : "w")
      d.p(x, y + 6, "v"); d.p(x - 1, y + 7, "w"); d.p(x + 1, y + 4, "v"); d.p(x, y + 3, "w")          // brázda do V za ocasem
      d.line(x + 9, y + 5, x + 12, y - 1, "b"); d.p(x + 12, y - 2, "W"); d.p(x + 11, y - 2, "u")       // kopí v přední tlapě
      if (size === 2) { d.h(x + 9, x + 11, y, "u"); d.p(x + 10, y - 1, "W") }
      if (lead) { d.h(x + 8, x + 10, y - 1, "N"); d.h(x + 7, x + 9, y, "N"); d.p(x + 7, y - 1, "M") }
    }
    if (size === 2) { swim(1, 2, false); swim(7, 7, true); swim(1, 12, false) } else if (size === 1) { swim(1, 3, false); swim(7, 10, true) } else swim(4, 8, true)
    return joinRows(g)
  }
  // trup podle druhu
  const hull = { zahi: () => { d.h(2, 16, 13, "L"); d.h(3, 15, 14, "l"); d.h(4, 14, 15, "b"); d.h(6, 12, 16, "B"); d.p(2, 12, "l"); d.p(16, 12, "l"); for (const x of [6, 10, 13]) d.p(x, 14, "b") },                                   // ořechová skořápka
    morv: () => { d.h(1, 17, 13, "L"); d.h(1, 17, 14, "l"); d.h(1, 17, 15, "b"); d.h(2, 16, 16, "B"); d.p(1, 14, "L"); d.p(17, 14, "B"); for (const x of [5, 9, 13]) { d.p(x, 14, "b"); d.p(x + 1, 15, "B") } },                       // vydlabaný kmen
    sylv: () => { d.p(1, 11, "l"); d.p(17, 11, "l"); d.p(1, 12, "l"); d.p(17, 12, "l"); d.h(1, 17, 13, "L"); d.h(2, 16, 14, "N"); d.h(3, 15, 15, "b"); d.p(16, 14, "M") },                                                              // kánoe z kůry
    tark: () => { d.h(1, 17, 13, "s"); d.h(2, 16, 14, "S"); d.h(3, 15, 15, "S"); for (const x of [4, 7, 10, 13]) { d.p(x, 14, "b"); d.p(x, 15, "b") } d.h(1, 17, 12, "b") },                                                             // kožený člun
    khar: () => { d.v(1, 11, 15, "b"); d.v(17, 11, 15, "b"); d.h(1, 17, 13, "l"); d.h(1, 17, 14, "L"); d.h(1, 17, 15, "b"); d.h(2, 16, 16, "B"); d.p(9, 14, "t"); d.p(5, 14, "t"); d.p(13, 14, "t") },                                 // necky
    aur: () => { for (let y = 12; y <= 16; y++) for (let x = 1 + (16 - y > 3 ? 2 : 0); x <= 17 - (16 - y > 3 ? 2 : 0); x++) d.p(x, y, (x + y * 2) % 3 === 0 ? "B" : (x + y) % 2 ? "l" : "b"); d.h(3, 15, 12, "L") },                    // plovoucí hráz z větví
  }[kin]
  hull()
  if (size === 0) { head(3, 9); for (const y of [10, 11, 12]) d.h(10, 14, y, "l"); d.h(11, 13, 9, "L"); d.h(10, 14, 12, "b") }
  if (size === 1) { sail(10, 4); head(3, 9); head(13, 9) }
  if (size === 2) { sail(6, 2); sail(13, 3); head(1, 9); head(8, 9); head(15, 9) }
  return joinRows(g)
}
// Posed: vysoká úzká věž na dlouhých nohou se žebříkem, sedlovou stříškou z materiálu rodu a praporcem rodu nad ní.
// Obsazený (stojí v něm vlastní bojová jednotka) má v okně hlavu druhu. Hlavy jsou 6 × 5: uši, temeno, oči, čenich, brada.
const POSED_HEAD = {
  barb: ["$$..$$", "$$$$$$", "r$$$$r", ".$ff$.", "..ww.."], // krysa (obecný posed krysáků a svobodných kmenů): velké uši, rudé oči
  sylv: ["!....!", "!$$$$!", "$k$$k$", "ww$$ww", ".wkkw."], // liška: špičaté uši, bílá tlamička
  tark: ["!....!", "!$$$$!", "yk$$ky", "$$ww$$", ".wkkw."], // vlk
  khar: [".!..!.", "$!ww!$", "!kwwk!", "$wwww$", ".wkkw."], // jezevec: bílá lysina, tmavé pruhy přes oči
  aur: [".!..!.", "$$$$$$", "wk$$wk", "$LkkL$", "..ww.."], // bobr: malá ouška, hlodáky
  thal: [".!..!.", "$$$$$$", "wk$$wk", "$wkkw$", ".wwww."], // vydra: světlá tlamička
  zahi: ["$....$", "$$$$$$", "$k$$k$", "ww$$ww", "wwkkww"], // křeček: kulatá ouška, bílé líce
  morv: ["!$..$!", "$$$$$$", "wk$$wk", "$LkkL$", ".LLLL."], // medvěd: kulaté uši, světlá tlama
  lume: ["!....!", "!$$$$!", "yk$$ky", "$$aa$$", ".$$$$."], // sova: chocholky, žluté oči, zobák
}
const POSED_ROOF = { barb: "1T", aur: "lb", khar: "tT", thal: "sS", sylv: "gG", tark: "sZ", zahi: "xy", morv: "bB", lume: "LF" }
const kinPosed = (kin, occupied) => {
  const g = kGrid([]), d = kPen(g), [r1, r2] = POSED_ROOF[kin]
  // praporec rodu nad stříškou
  d.v(15, 0, 4, "b"); for (let y = 0; y <= 2; y++) d.h(16, 19, y, "N"); d.h(16, 18, 3, "M"); d.p(19, 2, "M")
  // sedlová stříška z materiálu rodu (klády, drny, rákos, listí, kůže, sláma, kůra, větvičky)
  d.h(8, 11, 1, r1); d.h(6, 13, 2, r1); d.h(4, 15, 3, r1); d.h(3, 16, 4, r2)
  for (const [x, y] of [[9, 2], [7, 3], [11, 3], [13, 3]]) d.p(x, y, r2)
  // budka: sloupky, tmavé nitro, v obsazené vyhlíží hlava druhu
  d.v(5, 5, 9, "b"); d.v(14, 5, 9, "E")
  for (let y = 5; y <= 9; y++) d.h(6, 13, y, "2")
  if (occupied) POSED_HEAD[kin].forEach((r, y) => [...r].forEach((c, x) => { if (c !== ".") d.p(7 + x, 5 + y, c) }))
  // zábradlí s plachtou v barvě rodu
  d.h(4, 15, 10, "L"); d.h(4, 15, 11, "N"); d.h(4, 15, 12, "M"); for (const x of [7, 12]) d.p(x, 10, "b")
  // vysoké nohy se zavětrováním, uprostřed žebřík
  d.line(6, 13, 4, 18, "b"); d.line(13, 13, 15, 18, "E"); d.line(5, 13, 3, 18, "l"); d.line(14, 13, 16, 18, "b")
  d.line(5, 14, 14, 17, "B"); d.line(14, 14, 5, 17, "B")
  d.v(8, 13, 18, "l"); d.v(11, 13, 18, "l"); for (const y of [14, 16, 18]) d.h(9, 10, y, "L")
  return joinRows(g)
}
const KINS = ["aur", "khar", "thal", "sylv", "tark", "zahi", "morv", "lume"]
for (const kin of KINS) {
  unitPair(`u_b${kin}tower`, kinPosed(kin, false)); unitPair(`u_b${kin}tower_o`, kinPosed(kin, true))
  for (const type of ["catapult", "trebuchet", "ram", ...(kin === "morv" ? ["ballista"] : [])]) {
    const s = kinSiege(kin, type), name = `u_b${kin}${type}`
    if (Array.isArray(s)) { unitPair(name, s[0]); unitPair(`${name}_w1`, s[0]); unitPair(`${name}_w2`, s[1]) } else unitPair(name, s)
  }
  for (const [type, size] of [["boat", 0], ["galley", 1], ["trireme", 2]]) {
    if (type === "boat" && ["aur", "thal", "lume"].includes(kin)) continue   // plavci a letci převoz nepotřebují
    const s = kinShip(kin, size), name = `u_b${kin}${type}`
    if (Array.isArray(s)) { unitPair(name, s[0]); unitPair(`${name}_w1`, s[0]); unitPair(`${name}_w2`, s[1]) } else unitPair(name, s)
  }
}
// Obecné stroje (`u_b<typ>`) pro krysáky a svobodné kmeny: sami je nestaví a ukořistěné rozbijí, ale ať mají vždy obrázek.
// Obsluhuje je krysák (šablona krysy; srst přebarví hra podle rodu).
unitPair("u_btower", kinPosed("barb", false)); unitPair("u_btower_o", kinPosed("barb", true))
for (const type of ["catapult", "trebuchet", "ram", "ballista"]) {
  const s = kinSiege("barb", type), name = `u_b${type}`
  if (Array.isArray(s)) { unitPair(name, s[0]); unitPair(`${name}_w1`, s[0]); unitPair(`${name}_w2`, s[1]) } else unitPair(name, s)
}

// Vory se zvířecí posádkou místo lodí (srst posádky přebarví hra podle druhu).
const RAFTS = {
  galley: [
    "", "", "", "",
    "..........bNN.......",
    "..........bNNN......",
    "..........bNNNN.....",
    "..........bMMMM.....",
    "..........b.........",
    "...!.!....b...!.!...",
    "...$$$....b...$$$...",
    "...$k$....b...$k$w..",
    "..N$$$N...b..N$$$N..",
    ".lLLLLLLLLLLLLLLLLl.",
    ".bLbLbLbLbLbLbLbLbb.",
    ".BbBbBbBbBbBbBbBbBB.",
    "...l....l....l......",
    ".vwvvwvvwvvwvvwvwv..",
    "..IvIIvIvIIvIvIIv...",
  ],
  trireme: [
    "",
    ".......bNN...bNN....",
    ".......bNNN..bNNN...",
    ".......bNNNN.bNNNN..",
    ".......bMMMM.bMMMM..",
    ".......b.....b......",
    ".......b.....b....W.",
    ".!.!...b.!.!.b...b..",
    ".$$$...b.$$$.b..b...",
    ".$k$...b.$k$.b.b!.!.",
    "N$$$N..bN$$$Nbb.$$$.",
    "lLLLLLLLLLLLLLLL$k$l",
    "bLbLbLbLbLbLbLbN$$$N",
    "BbBbBbBbBbBbBbBbBbBB",
    "bLbLbLbLbLbLbLbLbLbb",
    "BBBBBBBBBBBBBBBBBBBB",
    "..l....l....l....l..",
    "vwvvwvvwvvwvvwvvwvwv",
    ".IvIIvIvIIvIvIIvIvI.",
  ],
  boat: [
    "", "", "", "",
    ".........bN.........",
    ".........bNN........",
    ".........bNNN.......",
    ".........bMMM.......",
    ".........b..........",
    "...!.!...b..........",
    "...$$$...b..LLL.....",
    "...$k$w..b.LlllL....",
    "..N$$$N..b.lbbbl....",
    ".lLLLLLLLLLLLLLLLl..",
    ".bLbLbLbLbLbLbLbbb..",
    "..BbBbBbBbBbBbBBB...",
    "....l.....l.........",
    ".vwvvwvvwvvwvvwvv...",
    "..IvIIvIvIIvIvII....",
  ],
}
for (const [type, rows] of Object.entries(RAFTS)) unitPair("u_b" + type, joinRows(kGrid(rows)))
// Labuť (havěť z vody): dlouhý bílý krk do S, oranžový zobák s černým hrbolem. `u_bswan` pluje sama a žere ze břehu,
// `u_bbarbboat` veze na hřbetě havěť – kreslí se místo voru pod naloděnými krysáky i veverkou.
unitPair("u_bswan", joinRows(kGrid([
  "",
  "..............ww....",
  ".............wwww...",
  ".............wwkwkaa",
  "..............www.a.",
  "...............ww...",
  "................ww..",
  "................ww..",
  "...............ww...",
  "...ww.........ww....",
  "..wwww.......ww.....",
  ".wwWwww.....www.....",
  ".wWwwwwwwwwwwww.....",
  "wwwWwwWwwwwwwwww....",
  "wwWWwWWwwwwwwwww....",
  ".wwwwwwwwwwwwwwW....",
  "..WWwwwwwwwwwWW.....",
  ".vwvWWWWWWWWWvwvwv..",
  "..IvIIvIvIIvIvIIv...",
])))
unitPair("u_bbarbboat", joinRows(kGrid([
  "",
  "..............ww....",
  ".............wwww...",
  ".............wwkwkaa",
  "..............www.a.",
  "...............ww...",
  "................ww..",
  "........!.!.....ww..",
  "........$$$....ww...",
  "...ww...$k$w..ww....",
  "..wwww.N$$$N.ww.....",
  ".wwWwww$$$$$www.....",
  ".wWwwwwwwwwwwww.....",
  "wwwWwwWwwwwwwwww....",
  "wwWWwWWwwwwwwwww....",
  ".wwwwwwwwwwwwwwW....",
  "..WWwwwwwwwwwWW.....",
  ".vwvWWWWWWWWWvwvwv..",
  "..IvIIvIvIIvIvIIv...",
])))


for (const kin of Object.keys(KIN_ART)) for (const [type, g] of Object.entries(UNITS)) {
  if (NO_LEGS.includes(type)) continue
  if (HANDMADE(kin, type)) continue
  const b = beastBody(g, kin)
  if (!b) continue
  const name = "u_b" + (kin === "any" ? "" : kin) + type
  const full = (rows, wing = 0) => joinRows(beastTail(rows, kin, b.ey, b.hl, wing))
  unitPair(name, full(b.rows))
  if (KIN_ART[kin].owl) {
    // sova mává křídly: nahoře, dole
    unitPair(`${name}_w1`, full(b.rows, 1)); unitPair(`${name}_w2`, full(b.rows, 2))
  } else if (WALK_ROWS[type]) {
    for (const [k, w] of drawnWalk(g, WALK_ROWS[type])) { const bw = beastBody(w, kin); if (bw) unitPair(`${name}_${k}`, joinRows(beastTail(bw.rows, kin, bw.ey, bw.hl))) }
  } else {
    const walk = walkFrames(joinRows(b.rows))
    if (walk) walk.forEach((w, i) => unitPair(`${name}_w${i + 1}`, joinRows(beastTail(w.split("\n").map((r) => r.split("")), kin, b.ey, b.hl))))
  }
  if ((kin === "aur" || kin === "thal") && b.ey >= 0) unitPair(`${name}_s`, joinRows(beastSwim(beastTail(b.rows, kin, b.ey, b.hl), b.ey)))
}
