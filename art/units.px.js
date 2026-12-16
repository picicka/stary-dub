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
    if (wing === 1) for (let k = 0; k < 6; k++) for (let w = 0; w <= Math.min(2, 5 - k); w++) set(sx - 1 - k, sy - k + w, (k + w) % 2 ? "!" : "$")
    if (wing === 2) for (let k = 0; k < 6; k++) for (let w = 0; w <= Math.min(2, 5 - k); w++) set(sx - 1 - k, sy + 2 + Math.floor(k * 0.7) - w, (k + w) % 2 ? "!" : "$")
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
// Čtyřnožci: hlava vpravo (oko na x 16), hřbet od x 3 do 16, nohy na x 4, 6, 12 a 14. `dy` = o kolik je tělo výš či níž než vlčí.
const QUAD = {
  tark: { dy: 0, rows: [
    "", "", "", "", "",
    "..............!..!..",
    ".............$$$$$..",
    ".!...........$$$k$$$",
    ".!!..........$$$$$wk",
    "..!$$$$$$$$$$$$$$ww.",
    "...$$$$$$$$$$$$$$...",
    "...$$$$$$$$$$$$$!...",
    "...!$$$$$$$$$$$!....",
    "...!!$!!!!!!$$!!....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....!.!.....!.!.....",
  ] },
  // liška: štíhlá, bílá tlama a břicho, huňatý ocas s bílou špičkou, tmavé nohy
  sylv: { dy: 0, rows: [
    "", "", "", "", "",
    "..............!..!..",
    "ww...........$$$$$..",
    "ww$..........$$$k$w.",
    ".$$$.........$$$$wwk",
    "..$$$$$$$$$$$$$$ww..",
    "...$$$$$$$$$$$$w....",
    "...$$$$$$$$$$$$!....",
    "...!$$$$$$$$$$$!....",
    "...!!$wwwwww$$!!....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
  ] },
  // medvěd: mohutný, kulaté uši, světlá tlama, bez ocasu
  morv: { dy: -2, rows: [
    "", "", "",
    "............!!..!!..",
    "............$$$$$$$.",
    "............$$$$k$$$",
    "............$$$$$$Lk",
    "..$$$$$$$$$$$$$$$LL.",
    ".$$$$$$$$$$$$$$$$$..",
    ".$$$$$$$$$$$$$$$$!..",
    ".$$$$$$$$$$$$$$$!...",
    ".!$$$$$$$$$$$$$$!...",
    ".!$$$$$$$$$$$$$!....",
    "..!!$!!!!!!!$$!!....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....$.!.....$.!.....",
    "....!.!.....!.!.....",
  ] },
  // jezevec: nízký a dlouhý, bílá hlava s tmavým pruhem přes oko, tmavé břicho a nohy
  khar: { dy: 1, rows: [
    "", "", "", "", "", "",
    "..............!..!..",
    ".............wwwww..",
    ".............222y2ww",
    ".............wwwwwwk",
    "..!$$$$$$$$$$$$$ww..",
    "..$$$$$$$$$$$$$$$...",
    "..$$$$$$$$$$$$$$!...",
    "..!$$$$$$$$$$$$!....",
    "..!!2!22222!22!!....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
    "....2.2.....2.2.....",
  ] },
}
const quadUnit = (kin) => (type, pose = 0) => {
  if (type === "horseman" || type === "raider" || type === "knight") return quadFast(kin, type, pose)
  if (type === "archer" || type === "hunter" || type === "crossbow") return quadShooter(kin, type)
  if (type === "scout") return quadScout(kin)
  const q = QUAD[kin], g = kGrid(q.rows), pen = kPen(g), dy = q.dy
  const d = { p: (x, y, c) => pen.p(x, y + dy, c), h: (a, b, y, c) => pen.h(a, b, y + dy, c), v: (x, a, b, c) => pen.v(x, a + dy, b + dy, c), line: (a, b, c2, e, c) => pen.line(a, b + dy, c2, e + dy, c) }
  const cloth = () => { d.h(6, 10, 9, "N"); d.h(6, 10, 10, "N"); d.h(6, 9, 11, "N"); d.p(10, 11, "M"); d.h(6, 10, 12, "M") }
  const collar = (c = "N") => { d.v(12, 9, 11, c); d.p(12, 12, c === "N" ? "M" : "t") }
  const plate = () => { d.h(4, 12, 9, "W"); for (const y of [10, 11]) d.h(4, 12, y, "u"); d.h(4, 12, 12, "t"); d.p(6, 10, "W"); d.p(10, 10, "W"); d.h(7, 9, 11, "N") }
  const helm = () => { d.h(13, 16, 6, "W"); d.h(13, 14, 7, "u"); d.p(13, 8, "t"); d.p(15, 4, "N"); d.p(15, 5, "N"); d.p(14, 5, "M") }
  switch (type) {
    case "warrior": case "axeman": cloth(); collar(); d.p(17, 9, "w"); d.p(18, 9, "w"); if (type === "axeman") { d.line(8, 8, 11, 3, "b"); d.p(11, 2, "u"); d.p(12, 2, "W"); d.p(12, 3, "u") } break
    case "spearman": case "hoplite": cloth(); collar("u"); quadSpikes(d, kin === "morv"); break
    case "swordsman": cloth(); collar("u"); quadHeavy(d, false, plate, helm); break
    case "manatarms": quadHeavy(d, true, plate, helm); break
    case "settler": cloth(); d.h(5, 10, 5, "L"); for (const y of [6, 7, 8]) d.h(4, 11, y, "l"); d.h(5, 10, 8, "b"); d.v(7, 5, 8, "B"); d.p(9, 6, "L"); d.p(5, 4, "N"); d.p(6, 4, "N"); d.p(6, 3, "M"); d.v(4, 2, 5, "b"); break
    case "trader":
      // popruhy přes břicho a pokrývka v barvě rodu pod nákladem
      d.h(5, 11, 9, "N"); d.v(6, 10, 12, "B"); d.v(10, 10, 12, "B")
      if (kin === "morv") {
        // medvěd nese soudek medu: obruče a kapka medu přes okraj
        for (const y of [4, 5, 6, 7, 8]) d.h(5, 11, y, y % 2 ? "l" : "b"); d.h(5, 11, 4, "t"); d.h(5, 11, 7, "t"); d.h(6, 10, 3, "y"); d.p(7, 2, "x"); d.p(8, 3, "x"); d.p(11, 5, "y"); d.p(11, 6, "Y")
      } else if (kin === "tark") {
        // vlk má sedlové brašny po bocích a mezi nimi žaludy
        for (const y of [8, 9, 10, 11]) { d.h(4, 7, y, "l"); d.h(9, 12, y, "l") } d.h(4, 7, 8, "L"); d.h(9, 12, 8, "L"); d.h(4, 7, 12, "b"); d.h(9, 12, 12, "b"); d.p(5, 10, "y"); d.p(10, 10, "y")
        d.h(6, 10, 7, "b"); d.p(7, 7, "Y"); d.p(9, 7, "y"); d.p(7, 6, "B"); d.p(9, 6, "B")
      } else if (kin === "khar") {
        // jezevec vleče tlumok: ranec v barvě rodu svázaný nahoře
        for (const y of [5, 6, 7, 8]) d.h(5, 11, y, "N"); d.h(6, 10, 4, "N"); d.h(5, 11, 8, "M"); d.p(11, 6, "M"); d.p(11, 7, "M"); d.p(8, 3, "L"); d.p(7, 2, "L"); d.p(9, 2, "L"); d.p(6, 6, "w"); d.p(9, 5, "w")
      } else {
        // liška (a kdokoli další) nese krosnu: rám, pytel a nahoře žaludy
        d.v(4, 5, 8, "l"); d.v(12, 5, 8, "b"); for (const y of [5, 6, 7, 8]) d.h(5, 11, y, "L"); d.h(4, 12, 5, "x"); d.h(4, 12, 8, "b"); d.h(6, 10, 7, "l"); d.p(8, 7, "N")
        d.h(5, 11, 4, "Y"); d.p(6, 4, "y"); d.p(8, 4, "y"); d.p(10, 4, "y"); d.p(5, 3, "B"); d.p(7, 3, "B"); d.p(9, 3, "B"); d.p(11, 3, "B"); d.p(6, 3, "Y"); d.p(8, 3, "y"); d.p(10, 3, "Y"); d.p(6, 2, "B"); d.p(8, 2, "B"); d.p(10, 2, "B")
      }
      d.p(13, 12, "N"); break
    case "worker": {
      // ranec a na něm naležato rýč: násada podél hřbetu, široký list u plecí (dřív trčela násada šikmo nad hlavu jako klacek)
      const bx = kin === "morv" ? 9 : 10
      d.h(6, 9, 6, "L"); d.h(6, 9, 7, "l"); d.h(6, 9, 8, "b"); d.h(bx - 7, bx - 1, 5, "b")
      d.h(bx, bx + 2, 4, "W"); d.h(bx, bx + 2, 5, "u"); d.h(bx, bx + 1, 6, "t"); collar(); break
    }
    case "workerb": d.h(6, 9, 6, "L"); d.h(6, 9, 7, "l"); d.h(6, 9, 8, "b"); collar(); break
    default: return null
  }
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
  // bobr: hnědý, velké hlodáky, světlé břicho, plochý šupinatý ocas
  aur: [
    "", "", "",
    "......!.......!.....",
    ".......$$$$$$$......",
    "......$$$$$$$$$.....",
    "......$$k$$$k$$.....",
    "......$$$LkL$$$.....",
    "......$$$LwL$$$.....",
    "......$$$$w$$$$.....",
    ".....$$$LLLLL$$$....",
    ".....$$LLLLLLL$$....",
    ".....$$LLLLLLL$$....",
    ".....!$$LLLLL$$!....",
    "..BE..!$$$$$$$!.....",
    ".BEBE..!$$$$$!......",
    ".EBEBE..!...!.......",
    "..BEBB..$...$.......",
    ".......$$$.$$$......",
  ],
  // vydra: štíhlá s dlouhým krkem, světlé hrdlo a břicho, vousky, dlouhý ocas
  thal: [
    "", "", "", "",
    ".......!$$$$$!......",
    "......$$$$$$$$$.....",
    "......$$k$$$k$$.....",
    ".....w$$LLkLL$$w....",
    "......$$LLLLL$$.....",
    ".......$LLLLL$......",
    "......$$LLLLL$$.....",
    "......$$LLLLL$$.....",
    "......$$LLLLL$$.....",
    "......!$$LLL$$!.....",
    "......!$$$$$$$!.....",
    "..!!...!$$$$$!......",
    ".!$$$!!.!...!.......",
    "....!$$.$...$.......",
    ".......$$$.$$$......",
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
      d.p(5 - k, y, (k + w) % 2 ? "!" : "$"); d.p(15 + k, y, (k + w) % 2 ? "$" : "!")
    }
  }
  const tabard = () => { for (const y of [10, 11, 12]) d.h(8, 12, y, "N"); d.h(9, 11, 13, "M"); d.p(10, 11, "w") }
  const scarf = () => { d.h(7, 13, 9, "N"); d.p(13, 10, "M") }
  const plate = () => { for (const y of [9, 10, 11, 12]) d.h(7, 13, y, "u"); d.h(7, 13, 9, "W"); d.h(8, 12, 13, "t"); d.p(10, 11, "N") }
  // Pokrývka hlavy podle typu jednotky: pozná se podle ní i plavec, ze kterého kouká jen hlava.
  const hat = () => {
    switch (type) {
      case "settler": d.h(5, 15, 4, "y"); d.h(7, 13, 3, "x"); d.h(8, 12, 2, "y"); d.p(10, 1, "Y"); break                    // slamák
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
      else if (type === "archer" && kin === "thal") { d.line(14, 11, 16, 6, "$"); d.p(16, 5, "$"); kStamp(d, 15, 1, AMMO.shell) }   // Vrhač mušlí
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
      else if (kin === "thal") { d.line(12, 15, 18, 1, "b"); d.p(19, 0, "W"); d.p(18, 0, "u"); d.p(19, 1, "u"); d.p(17, 1, "W"); d.p(19, 2, "W"); d.p(13, 12, "$"); for (const [x, y] of [[2, 12], [3, 11], [4, 12], [3, 13], [2, 14], [4, 14], [3, 15]]) d.p(x, y, "L"); d.line(5, 13, 12, 15, "L") }   // Harpunář: harpuna a stočené lano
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
const tplWith = (kin, rows, dy, fn) => {
  const q = QUAD[kin], u = UPRIGHT[kin]
  if (q) QUAD[kin] = { dy: dy ?? q.dy, rows }; else UPRIGHT[kin] = rows
  try { return fn() } finally { if (q) QUAD[kin] = q; else UPRIGHT[kin] = u }
}
// Zavřené oči: místo oka tmavší srst (u jezevce tmavý pruh přes oko, u sovy přivřená víčka přes celé oko).
const EYES_SHUT = {
  tark: [[16, 7, "!"]], sylv: [[16, 7, "!"]], morv: [[16, 5, "!"]], khar: [[16, 8, "2"]],
  lume: [[7, 6, "$"], [8, 6, "!"], [9, 6, "!"], [11, 6, "!"], [12, 6, "!"], [13, 6, "$"]],
  zahi: [[8, 6, "!"], [12, 6, "!"]], aur: [[8, 6, "!"], [12, 6, "!"]], thal: [[8, 6, "!"], [12, 6, "!"]],
  barb: [[7, 6, "!"], [13, 6, "!"]], free: [[8, 6, "!"], [12, 6, "!"]],
}
// Snímky výjevů (hra je střídá v `gag`, src/view/unitAnim.ts):
//  – medvěd zívá: oko zavřené, tlama dokořán (pod čenichem rudý jícen a o dva body níž spodní čelist);
//  – křeček si cpe líce: `g1` líce o bod širší, `g2` nacpané k prasknutí;
//  – krysák se drbe za uchem: paže podél hlavy s růžovou tlapkou u ucha, střídavě rovně a s loktem ven, oko na té straně slastně přivřené.
const GAG_ART = {
  morv: { g1: [[16, 5, "!"], [17, 8, "R"], [18, 8, "r"], [17, 9, "L"], [18, 9, "L"], [16, 9, "!"]] },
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
const quadLegs = (kin) => (kin === "khar" ? 4 : 5)
const quadCrouch = (kin) => { const r = QUAD[kin].rows, L = quadLegs(kin), n = kin === "khar" ? 1 : 2; return [...Array(n).fill(""), ...r.slice(0, 19 - L), ...r.slice(19 - L + n)] }
const quadJump = (kin) => {
  const r = QUAD[kin].rows, L = quadLegs(kin), y0 = 19 - L, g = kGrid(r.slice(0, y0)), near = r[y0][4], far = r[y0][6]
  for (let k = 0; k < 3; k++) { g[y0 + k][3 - k] = near; g[y0 + k][5 - k] = far; g[y0 + k][13 + k] = near; g[y0 + k][15 + k] = far }
  g[y0 + 2][18] = far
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
  const extra = (tag, rows, dy) => { const f = tplWith(kin, rows, dy, () => draw(type)); if (f && f !== g) unitPair(`${name}_${tag}`, f) }
  extra("b", tplEdit(kin, EYES_SHUT[kin]))
  for (const [tag, edits] of Object.entries(GAG_ART[kin] ?? {})) extra(tag, tplEdit(kin, edits))
  if (QUAD[kin] && QUAD_PLAIN(type)) {
    const melee = MELEE.includes(type), fox = kin === "sylv", wolf = kin === "tark"
    // Přikrčení potřebuje útok i liščí myškování, skok útok, vlčí běh i liščí myškování.
    if (melee || fox) extra("a1", quadCrouch(kin), QUAD[kin].dy + (kin === "khar" ? 1 : 2))
    if (melee || fox || wolf) unitPair(`${name}_a2`, stretch(toGrid(tplWith(kin, quadJump(kin), QUAD[kin].dy, () => draw(type))), [7, 10], 2), 24)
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
  "", "", "", "", "", "", "", "", "", "",
  "......!!!!!!!.......",
  "....!!$$$$$$$!!..!!.",
  "...!$$$$$$$$$$$!!$$!",
  "..!$$$NNNNNN$$$$$$$$",
  "..!$$$NNNNNN$$$$kk$L",
  ".!$$$$NNNNNM$$$$$$LL",
  ".!$$$$MMMMMM$$$!$$Lk",
  ".!!$$$$$$$$$$!!$$$$.",
  "..!!!!!!!!!!!!.!!!..",
])))
// Nádech spáče (`_n`): hřbet se o bod zvedne a světlý pruh srsti se posune výš; hra oba snímky pomalu střídá.
unitPair("u_bmorvsleep_n", joinRows(kGrid([
  "", "", "", "", "", "", "", "", "",
  ".......!!!!!........",
  ".....!!$$$$$!!......",
  "....!$$$$$$$$$!..!!.",
  "...!$$$$$$$$$$$!!$$!",
  "..!$$$NNNNNN$$$$$$$$",
  "..!$$$NNNNNN$$$$kk$L",
  ".!$$$$NNNNNM$$$$$$LL",
  ".!$$$$MMMMMM$$$!$$Lk",
  ".!!$$$$$$$$$$!!$$$$.",
  "..!!!!!!!!!!!!.!!!..",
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
const HANDMADE = (kin, type) => !!KIN_HAND[kin]?.(type)

// ---------------------------------------------------------------- dobývání a plavidla po zvířecku
// Každý rod má stroj s vlastním nákladem a zvíře, které ho tlačí (`kinMachine` v roles.px.js); sovy nesou balvan v síti a letí.
const kinSiege = (kin, type) => {
  if (kin !== "lume") return kinMachine(kin, type)
  const draw = (pose) => {
    const big = type === "trebuchet", src = kGrid(UPRIGHT[kin]), g = kGrid([]), d = kPen(g)
    for (let y = 3; y <= 15; y++) for (let x = 6; x <= 14; x++) g[y - 3][x] = src[y][x]
    for (let k = 0; k < 6; k++) for (let w = 0; w < (k < 4 ? 3 : 2); w++) { const y = (pose === 2 ? 8 + Math.floor(k * 0.6) : 6 - k) + w; d.p(5 - k, y, (k + w) % 2 ? "!" : "$"); d.p(15 + k, y, (k + w) % 2 ? "$" : "!") }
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
    const birds = size === 2 ? [[2, 4], [11, 2], [7, 9]] : size === 1 ? [[3, 4], [11, 7]] : [[6, 5]]
    return [1, 2].map((pose) => { const gg = kGrid([]), dd = kPen(gg); for (let x = 1; x < 18; x++) gg[17][x] = x % 3 ? "v" : "w"; for (let x = 2; x < 17; x++) gg[18][x] = x % 2 ? "I" : "v"
      for (const [x, y] of birds) { dd.h(x + 2, x + 4, y, "$"); dd.p(x + 2, y + 1, "y"); dd.p(x + 3, y + 1, "a"); dd.p(x + 4, y + 1, "y"); dd.h(x + 2, x + 4, y + 2, "w"); dd.h(x + 2, x + 4, y + 3, "$"); dd.p(x + 3, y + 3, "N")
        const up = pose === 1; dd.p(x + 1, y + (up ? 1 : 2), "!"); dd.p(x, y + (up ? 0 : 3), "$"); dd.p(x + 5, y + (up ? 1 : 2), "$"); dd.p(x + 6, y + (up ? 0 : 3), "!"); dd.h(x + 2, x + 4, 16, "i") }
      return joinRows(gg) })
  }
  if (kin === "thal") {
    // vodní hlídka: plavci s přilbami a harpunami
    const sw = size === 2 ? [2, 8, 14] : size === 1 ? [4, 12] : [8]
    for (const [k, x] of sw.entries()) { const y = 11 + (k % 2); d.h(x, x + 3, y, k % 2 ? "u" : "N"); d.p(x + 1, y - 1, k % 2 ? "W" : "M"); d.h(x, x + 3, y + 1, "$"); d.p(x + 2, y + 1, "k"); d.h(x, x + 2, y + 2, "$"); d.p(x + 3, y + 2, "L"); d.v(x + 4, y - 5, y + 2, "b"); d.p(x + 4, y - 6, "W"); for (let i = -1; i <= 5; i++) d.p(x + i, y + 3, i % 2 ? "v" : "I") }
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
// Posed: vysoký dřevěný posed na kolech se stříškou z větví. Obsazený (stojí v něm vlastní bojová jednotka) má v okně
// dvě hlavy druhu, které čumí ven; od brady dolů je zakrývá přední stěna. Hlavy jsou 6 × 5: uši, temeno, oči, čenich, brada.
const POSED_HEAD = {
  sylv: ["!....!", "!$$$$!", "$k$$k$", "ww$$ww", ".wkkw."], // liška: špičaté uši, bílá tlamička
  tark: ["!....!", "!$$$$!", "yk$$ky", "$$ww$$", ".wkkw."], // vlk
  khar: [".!..!.", "$!ww!$", "!kwwk!", "$wwww$", ".wkkw."], // jezevec: bílá lysina, tmavé pruhy přes oči
  aur: [".!..!.", "$$$$$$", "wk$$wk", "$LkkL$", "..ww.."], // bobr: malá ouška, hlodáky
  thal: [".!..!.", "$$$$$$", "wk$$wk", "$wkkw$", ".wwww."], // vydra: světlá tlamička
  zahi: ["$....$", "$$$$$$", "$k$$k$", "ww$$ww", "wwkkww"], // křeček: kulatá ouška, bílé líce
  morv: ["!$..$!", "$$$$$$", "wk$$wk", "$LkkL$", ".LLLL."], // medvěd: kulaté uši, světlá tlama
  lume: ["!....!", "!$$$$!", "yk$$ky", "$$aa$$", ".$$$$."], // sova: chocholky, žluté oči, zobák
}
const kinPosed = (kin, occupied) => {
  const g = kGrid([]), d = kPen(g)
  // stříška z větví s lístky
  d.h(5, 15, 0, "b"); d.h(3, 17, 1, "l"); d.h(1, 19, 2, "b")
  for (let x = 4; x <= 16; x += 2) d.p(x, 1, "L")
  for (const [x, y, c] of [[2, 1, "x"], [18, 1, "y"], [6, 0, "x"], [11, 0, "y"], [14, 0, "x"], [8, 0, "y"]]) d.p(x, y, c)
  // tenké sloupky a tmavé nitro okna; hlavy mají mezi sebou mezeru, ať se neslijí v jednu
  d.v(2, 3, 8, "b"); d.v(18, 3, 8, "E")
  for (let y = 3; y <= 8; y++) d.h(3, 17, y, "2")
  if (occupied) for (const ox of [3, 11]) POSED_HEAD[kin].forEach((r, y) => [...r].forEach((c, x) => { if (c !== ".") d.p(ox + x, 4 + y, c) }))
  // přední stěna z prken s pruhem v barvě rodu
  d.h(2, 18, 9, "L"); d.h(2, 18, 10, "N"); d.h(2, 18, 11, "M"); d.h(2, 18, 12, "b")
  for (const x of [6, 10, 14]) d.p(x, 9, "b")
  // vysoké roztažené nohy s křížem a kola
  d.line(4, 13, 2, 17, "b"); d.line(16, 13, 18, 17, "E"); d.line(5, 13, 3, 17, "l"); d.line(15, 13, 17, 17, "b")
  d.line(5, 14, 15, 16, "l"); d.line(15, 14, 5, 16, "l")
  d.h(1, 19, 17, "b")
  for (const cx of [3, 16]) { d.h(cx, cx + 1, 18, "B"); d.p(cx - 1, 18, "B"); d.p(cx + 2, 18, "B"); d.p(cx, 18, "L"); d.h(cx, cx + 1, 19, "B") }
  return joinRows(g)
}
const KINS = ["aur", "khar", "thal", "sylv", "tark", "zahi", "morv", "lume"]
for (const kin of KINS) {
  unitPair(`u_b${kin}tower`, kinPosed(kin, false)); unitPair(`u_b${kin}tower_o`, kinPosed(kin, true))
  for (const type of ["catapult", "trebuchet", "ram", ...(kin === "morv" ? ["ballista"] : [])]) {
    const s = kinSiege(kin, type === "ballista" ? "trebuchet" : type), name = `u_b${kin}${type}`
    if (Array.isArray(s)) { unitPair(name, s[0]); unitPair(`${name}_w1`, s[0]); unitPair(`${name}_w2`, s[1]) } else unitPair(name, s)
  }
  for (const [type, size] of [["boat", 0], ["galley", 1], ["trireme", 2]]) {
    if (type === "boat" && ["aur", "thal", "lume"].includes(kin)) continue   // plavci a letci převoz nepotřebují
    const s = kinShip(kin, size), name = `u_b${kin}${type}`
    if (Array.isArray(s)) { unitPair(name, s[0]); unitPair(`${name}_w1`, s[0]); unitPair(`${name}_w2`, s[1]) } else unitPair(name, s)
  }
}
// Obecné stroje (`u_b<typ>`) pro krysáky a svobodné kmeny: sami je nestaví a ukořistěné rozbijí, ale ať mají vždy obrázek.
// Tlačí je vlčí tahoun; srst přebarví hra podle rodu, takže u krysáků je šedý.
unitPair("u_btower", kinPosed("tark", false)); unitPair("u_btower_o", kinPosed("tark", true))
for (const type of ["catapult", "trebuchet", "ram", "ballista"]) {
  const s = kinSiege("tark", type === "ballista" ? "trebuchet" : type), name = `u_b${type}`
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
