// ---------------------------------------------------------------- zvířecí svět: hlavičky obyvatel
// Hlava druhu na obdělávaném poli (mark_worked_<národ>) a v rozhraní místo lidské hlavy (ic_pop_<národ>).
// Kreslí se levá půlka, pravá se zrcadlí. Jemná podoba (24 bodů) je vlastní kresba, ne převod hrubé (12 bodů).
const HEADS = {
  // [hrubá 5×10, jemná 11×20]
  aur: [`
    BB...
    BbBBB
    .Bbbb
    .bEbb
    .bkEb
    .bblk
    .blll
    .Blkk
    ..Bww
    ...wW`, `
    ..BBB......
    .BbllB.BBBB
    .BblBBbbbbb
    .BBBbbbbbll
    ..Bbbbbbbll
    ..Bbbbbbbbb
    .BbEEbbbbbb
    .BbkEEEbbbb
    .BbkykkEbbb
    .BbbkkkbbkT
    .Bbbbbbbbkk
    .BBbblllLkk
    ..BblllLLLk
    ..BBllkllLk
    ...Bblllkkk
    ...BBBlkwww
    .....BBkwwW
    ......BkwwW
    .......kwwW
    ........kWW`],
  khar: [`
    .ww..
    wWkkw
    .kkkw
    .kkkw
    .kyTw
    wkkkw
    Wkkkw
    .Wuwk
    ..Wuw
    ...Wu`, `
    ..WWw......
    .WuwwWkk.ww
    .WwwkkkkTww
    .WWkkkkkTww
    ..TkkkkkTww
    ..TkkkkkTww
    .WTTTkkkTww
    .WTkTTkkTww
    WwTkyykkTww
    WwTTkkykTww
    WwuTkkkkTww
    .WwuTkkkTww
    .WWwuTkkuww
    ..WwwuuuwkT
    ..WWwwwwwkk
    ...WWwwwwwk
    ....Wuwwkkk
    .....Wuwwwk
    ......WWuuu
    ........WWW`],
  thal: [`
    .....
    .BBBB
    Bbbbb
    Bbbbb
    .EEbb
    .bcEk
    .bbLk
    wwLLL
    .BLkk
    ..LLL`, `
    ...........
    ......BBBBB
    ....BBbbbbl
    ..BBbbbbbbl
    .BEBbbbbbbb
    .BBbbbbbbbb
    ..BbEEbbbbb
    ..BbkEEEbbb
    ..BbkvkEEbb
    ..BbbkkkbkT
    ..BbbbbLLkk
    ..BBbLLLLkk
    wwwLkLLLLLk
    ..BLLLkLLLk
    wwwBLLLLkkk
    ...BLLLkwkk
    ..wwBLLLwLL
    ....BBlLLLL
    ......BllLL
    .......BBBB`],
  sylv: [`
    E....
    aE...
    aEa..
    aaaaa
    .Eaaa
    .kEaa
    wwhka
    .wwak
    ..Wwk
    ...Ww`, `
    .E.........
    .EE........
    .kEE.......
    .aEkE......
    .aYEEa.....
    .aYYEaaaaax
    .YaYaaaaaax
    .YaaaaaaaaY
    .YEEaaaaaaY
    .YkEEEaaaaY
    .wkhkEEaaaY
    wwwkhkkaaaY
    .wwwwkkaaaa
    .WwwwwwYaaa
    ..WwwwwwYaa
    ...WwwwwwYk
    ....WwwwwkT
    .....Wwwwkk
    ......WWwkk
    ........WWW`],
  tark: [`
    T....
    tT...
    tTt..
    ttttT
    .Uttt
    .kUtt
    Tuyku
    .Wuuk
    ..Wwk
    ...ww`, `
    .T.........
    .TT........
    .tUT.......
    .tFUT......
    .tFUtT.TTTT
    .TtUtttttTU
    .TtttttttTU
    .TTtttttttT
    .TUUUttttuT
    .TkUUUUttuT
    TtkyykUUtuT
    TttkykkUtuu
    TuutkkktuuT
    .WuuttuuuuT
    .WWuuuuuukT
    ..WWuuuuukk
    ...WWWuuwwk
    .....Wwkkkk
    ......WwwRR
    .......WWww`],
  zahi: [`
    LL...
    LfLLL
    .Llll
    .lBll
    .kBll
    wwwwf
    wwwwk
    Wwwkk
    .Wwww
    ..WWw`, `
    ...........
    ..lLLl.....
    .lLFfLlLLLL
    .lLFFlLLLLx
    .llFlLLLLLx
    ..llLLLLLLL
    ..lLLLLLLLL
    ..lBBBLLLLL
    ..lkBBBBLLL
    ..lkykkBBlL
    ..wwkkklwwf
    .wwwwwwwwFf
    wwwwwwwwwwk
    wwwwwwwwwwk
    WwwwwwwWkkk
    WwwwwwwWkww
    .WWwwwwWkwW
    ..WWWwwwwkk
    ....WWWWwww
    ......WWWWW`],
  morv: [`
    .EE..
    EbEBB
    EEBBB
    .BBBB
    .EEBB
    .kEEB
    .yBlk
    .Bllk
    .Bwkk
    ..ERR`, `
    ...........
    ..EEE......
    .EBBBEEBBBB
    .EBbbEBBBBb
    .EBbEBBBBBb
    .EEEBBBBBBB
    ..EBBBBBBBB
    ..EBEEEBBBB
    ..EBkEEEEBB
    .EBBkykEEBB
    .EBBBkkkBBl
    .EBBBBBlLkk
    .EBBBBlLLkT
    ..EBBblLLkk
    ..EEBblLlLk
    ...EBblkkkk
    ...EEBwkRRR
    ....EEwkRRr
    .....EElkRR
    ......EEEll`],
  lume: [`
    E....
    bE...
    LbE..
    LLbEE
    zxxbb
    xkyxb
    xyxxa
    zxxzY
    .zzzY
    ..lll`, `
    .E.........
    .bE........
    .bbE.......
    .LbbE......
    .LlbbE.....
    .LLlbbEEEEE
    .LzLlbbElll
    .zzzwlbbEll
    .zwyyylbbEl
    zzyykkyllbb
    zzykkwkyzla
    zzykkkkyzya
    zzyykkyyzYa
    .zwyyyywzYa
    .zzwwwwzzYa
    .Lzzzzzzz.Y
    ..LzLzLzLzY
    ..lLzLzLzLz
    ...llLLLLLL
    .....llllll`],
}
for (const [id, [small, fine]] of Object.entries(HEADS)) {
  sprite(`_o_head_${id}`, { mx: true, outline: "k" }, small)
  sprite(`_o_head2_${id}`, { mx: true, outline: "k" }, fine)
  sprite(`ic_pop_${id}`, { w: 12, h: 12 }, stamp(`_o_head_${id}`, 0, 0))
  sprite(`h2_ic_pop_${id}`, { w: 24, h: 24 }, stamp(`_o_head2_${id}`, 0, 1))
  sprite(`mark_worked_${id}`, { w: 32, h: 32 }, stamp(`_o_head_${id}`, 10, 2))
  sprite(`h2_mark_worked_${id}`, { w: 64, h: 64 }, stamp(`_o_head2_${id}`, 20, 4))
}
