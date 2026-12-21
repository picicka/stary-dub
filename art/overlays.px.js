// ---------------------------------------------------------------- shore, resources, map overlays, fx
for (let i = 0; i < 6; i++) {
  // sand + foam band hugging edge i (drawn over a water tile whose neighbour i is land)
  // Příboj: pěna se ve čtyřech snímcích přelévá k písku a zpět; pod břehem na severu zůstává tmavší mokrý pruh.
  anim("shore_" + i, { w: 32, h: 32, frames: 4, fps: 3 }, (c) => {
    const off = [0, 0.7, 1.4, 0.7][c.frame]
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      if (!inHex(x, y)) continue
      const d = edgeDist(i, x, y), t = edgeAlong(i, x, y)
      // Pláž je uprostřed hrany širší a k rohům se zužuje, aby na sebe sousední hrany navázaly.
      const wv = (Math.sin(t * 0.9 + i) * 1.3 + Math.sin(t * 0.37 + i * 2) * 0.9 + 0.9) * Math.max(0, 1 - (Math.abs(t) / 9.5) ** 2)
      if (d < 2.1 + wv) c.px(x, y, d < 1.2 + wv * 0.5 ? "s" : "z")
      else if (d < 2.1 + wv + off) c.px(x, y, i >= 4 ? "S" : "z")
      else if (d < 3.4 + wv + off) c.px(x, y, "w")
      else if (d < 4.6 + wv + off && (Math.round(t) + 100 + c.frame) % 5 < 2) c.px(x, y, "v")
    }
  })
  sprite("border_" + i, { w: 32, h: 32 }, (c) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (inHex(x, y) && edgeDist(i, x, y) < 2) c.px(x, y, "#ffffff")
  })
}

// resources: small motif in the lower-left of the hex (around x 4..16, y 14..26)
// `rh_<jméno>` je jemná podoba téže kresby na poli 64×64 (hra ji zmenšuje na polovinu).
const res = (name, g) => {
  sprite("_o_" + name, { w: 13, h: 12, outline: "k" }, g)
  sprite(name, { w: 32, h: 32 }, stamp("_o_" + name, 3, 13))
  sprite("_oh_" + name, { w: 26, h: 24, outline: "k" }, hdGrid(g, 13, 12))
  sprite(name.replace("r_", "rh_"), { w: 64, h: 64 }, stamp("_oh_" + name, 7, 27))
}
res("r_wheat", `
  ..x...x...x..
  .xyx.xyx.xyx.
  .xyY.xyY.xyY.
  .xyx.xyx.xyx.
  .xyY.xyY.xyY.
  ..y...y...y..
  ..G...G...G..
  ..G..GG...GG.
  .GG...G...G..
  ..G...G...G..`)
// zima: po obilí zbylo strniště trčící ze závěje (hra bere `r_<surovina>_winter`, když existuje)
res("r_wheat_winter", `
  .............
  ..Y...Y...Y..
  .YyY.YyY.YyY.
  .YYY.YYY.YYY.
  .YYB.YYB.YYB.
  ..b...b...b..
  .YYB.YYB.YYB.
  .YyY.YyY.YyY.
  wYYBwYYBwYYBw
  WwwwWwwwwWwwW`)
// obilí v poryvu větru: klasy se nahnou o pixel vpravo, stébla u země stojí
res("r_wheat_w", `
  ...x...x...x.
  ..xyx.xyx.xyx
  ..xyY.xyY.xyY
  ..xyx.xyx.xyx
  .xyY.xyY.xyY.
  ..y...y...y..
  ..G...G...G..
  ..G..GG...GG.
  .GG...G...G..
  ..G...G...G..`)
// Kozli (surovina se v datech jmenuje `horses`): kozel s rohy zahnutými dozadu, bradkou a krátkým ocáskem.
res("r_horses", `
  ......EE.E...
  .......EEE...
  ........llLl.
  .L......lkLLl
  .lL...lllLLL.
  .llllllllbb..
  .Lllllllll.b.
  .llbbbblll...
  .ll.B..ll.B..
  .l..B..l..B..
  .E..E..E..E..`)
res("r_iron", `
  .....UU......
  ....UTTU.....
  ...UTdTTU....
  ..UTTTTaTUU..
  .UTdTTTTUTTU.
  .UTTTaTTUTdU.
  UTTTTTTUTTTTU
  UTaTTdTUTTaTU
  UUUUUUUUUUUUU`)
res("r_gold", `
  .....xx......
  ....xyyY.....
  ...xyyyYY....
  ...yyxyYY.x..
  .xx.yyYY.xyY.
  xyyY....xyyYY
  yyxYY.xxyyxYY
  yyyYYxyyYyyYY
  .YYY.yyyYYYY.`)
// Zvířecí svět: místo zlata Doubrava – starý dub a pod ním žaludy (hra bere `r_<surovina>_b`, když existuje).
res("r_gold_b", `
  ...nGgGn.....
  ..nGgggGGn...
  .nGgmgGgmGn..
  .GgmGGggGgGn.
  .nGGgGmGGGn..
  ..nnGbGnGn...
  .....bb......
  .....bb..BbB.
  .BbB.bb..yYy.
  .yYy.bb...Y..
  ..Y.bBbb.....`)
// Doubrava v zimě: holý dub se sněhem na větvích, žaludy pod ním zůstávají.
res("r_gold_b_winter", `
  ..w..ww..w...
  .wB.wBBw.Bw..
  ..BwB..BwB.w.
  .w.BB..BB.wB.
  .BB.BBBB.BB..
  ...BBbBBB....
  .....bb......
  .....bb..BbB.
  .BbB.bb..yYy.
  .yYy.bb...Y..
  ..Y.bBbb.....`)
res("r_stone", `
  .....ww......
  ....wWWu.....
  ...wWWWut....
  ..wWWWWuut...
  .wWWWuwwutt..
  .WWWuwWWWutt.
  wWWuuWWWWuutt
  WWuutWWWuuttT
  uutttuuuutttT`)
res("r_fish", `
  .............
  ..........v..
  .....aaa.....
  r...ayyyaa...
  rr.ayyyykya..
  rrayyyyyyyy..
  rr.axxxxxa...
  r...aaaa.....
  .............
  .vvv....vv...`)
res("r_deer", `
  .......l.l...
  .......ll.l..
  ........lL...
  ........lLlE.
  .w.....llll..
  .llllllllL...
  .llLLLlllL...
  .llLLLLll....
  .l.b...l.b...
  .l.b...l.b...
  .B.B...B.B...`)

// ---- hex overlays
sprite("hex_mask", { w: 32, h: 32 }, hexFill("#ffffff"))
anim("hex_cursor", { w: 32, h: 32, frames: 2, fps: 3 }, (c) => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (!inHex(x, y)) continue
    const d = hexDist(x, y)
    if (c.frame === 0) { if (d < 2) c.px(x, y, d < 1 ? "#ffffff" : "x") }
    else if (d >= 1 && d < 3) c.px(x, y, d < 2 ? "#ffffff" : "y")
  }
})
sprite("hex_move", { w: 32, h: 32 }, (c) => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (!inHex(x, y)) continue
    const d = hexDist(x, y)
    if ((d >= 1 && d < 2) || (d > 3.5 && y % 3 === 0 && (x + (y % 6 ? 3 : 0)) % 6 === 0)) c.px(x, y, "#ffffff")
  }
})
sprite("hex_attack", { w: 32, h: 32 }, (c) => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (!inHex(x, y)) continue
    const d = hexDist(x, y)
    if (d < 1) c.px(x, y, "R"); else if (d < 2) c.px(x, y, "r")
  }
  // crosshair ticks at the 6 corners pointing in + centre gap
  for (const [x0, y0, dx, dy] of [[16, 3, 0, 1], [16, 28, 0, -1], [3, 16, 1, 0], [28, 16, -1, 0]]) {
    for (let k = 0; k < 4; k++) { c.px(x0 + dx * k, y0 + dy * k, "r"); c.px(x0 + dx * k - Math.abs(dy), y0 + dy * k - Math.abs(dx), "r") }
    c.px(x0 + dx * 4, y0 + dy * 4, "R"); c.px(x0 + dx * 4 - Math.abs(dy), y0 + dy * 4 - Math.abs(dx), "R")
  }
})

// fog: hex grown by 2px, dark cloud texture
pal({ "3": "#0e1226", "4": "#161c3a", "5": "#1f2850", "6": "#2a3566" })
sprite("fog", { w: 36, h: 36 }, clip((x, y) => hexDist(x - 2, y - 2) > -2,
  rect(0, 0, 36, 36, "4"),
  (c) => {
    const r = c.rng(4)
    for (let k = 0; k < 9; k++) {
      const x = Math.round(3 + r() * 30), y = Math.round(4 + r() * 28), rx = Math.round(3 + r() * 4)
      c.ellipse(x, y + 1, rx, 2, "3")
      c.ellipse(x, y, rx, 2, "5"); c.ellipse(x - 1, y - 2, Math.max(1, rx - 2), 1, "5")
      c.hline(x - rx + 2, y - 2, Math.max(1, rx - 1), "6")
    }
  }))
sprite("path_dot", { w: 4, h: 4, outline: "k" }, ".ww.\nwwww\nwwww\n.ww.")

// ---- fx
// Máchnutí zbraní: srpek, který se rozmáchne shora dolů (směrem doprava; hra jej převrací) a vybledne.
anim("fx_slash", { w: 16, h: 16, fps: 16, loop: false, frames: 4 }, (c) => {
  const f = c.frame, a0 = -1.9 + f * 0.25, a1 = [-0.9, 0.2, 1.1, 1.3][f]
  for (let a = a0; a <= a1; a += 0.04) {
    // srpek je uprostřed nejtlustší a ke koncům se ztenčuje
    const mid = 1 - Math.abs((a - a0) / Math.max(0.01, a1 - a0) - 0.5) * 2, thick = f < 3 ? 0.6 + mid * 2 : 0.4 + mid
    for (let r = 6.6 - thick; r <= 6.6; r += 0.45) {
      const x = Math.round(5.5 + Math.cos(a) * r), y = Math.round(7.5 + Math.sin(a) * r)
      c.px(x, y, f === 3 ? "u" : r > 6.2 || f === 0 ? "w" : "W")
    }
  }
})
anim("fx_hit", { w: 16, h: 16, fps: 14, loop: false, frames: 5 }, (c) => {
  const f = c.frame, R = [2, 4, 6, 7, 7][f]
  if (f < 3) { c.circ(8, 8, R, f === 0 ? "w" : "x"); if (f > 0) c.circ(8, 8, R - 2, "w") }
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + 0.3, r0 = [1, 3, 4, 6, 7][f], r1 = [3, 6, 7, 7, 7.6][f]
    const col = f < 2 ? "x" : f < 4 ? (k % 2 ? "y" : "a") : "r"
    if (f === 4 && k % 2) continue
    c.line(Math.round(7.5 + Math.cos(a) * r0), Math.round(7.5 + Math.sin(a) * r0), Math.round(7.5 + Math.cos(a) * r1), Math.round(7.5 + Math.sin(a) * r1), col)
  }
  if (f === 3) c.ring(8, 8, 3, "a")
})
anim("fx_smoke", { w: 16, h: 16, fps: 8, loop: false, frames: 4 }, (c) => {
  const f = c.frame
  const puffs = [[8, 11, 3], [5, 9, 2], [11, 9, 2], [8, 7, 3]]
  for (const [x, y, r] of puffs) {
    const rr = r + [0, 1, 1, 0][f] - (f === 3 ? 1 : 0), yy = y - f * 2
    if (rr < 1) { c.px(x, yy, "u"); continue }
    c.circ(x + (f > 1 ? (x - 8) / 2 : 0), yy + 1, rr, f < 2 ? "T" : "t")
    c.circ(x + (f > 1 ? (x - 8) / 2 : 0), yy, rr, f < 3 ? "u" : "t")
    if (f < 2) c.circ(x - 1, yy - 1, Math.max(0, rr - 2), "W")
  }
  if (f === 3) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2) c.px(x, y, "_")
})
// Střely, které se v letu točí, mají čtyři předkreslené polohy po čtvrtotáčkách (`_r1` až `_r3`): otáčí se kresba
// po celých bodech, ne obrázek, takže body střely zůstávají stejně velké jako body mapy.
const spinSprite = (name, g) => {
  let rows = g.trim().split("\n").map((r) => r.trim().split(""))
  sprite(name, g)
  for (let k = 1; k <= 3; k++) {
    rows = rows[0].map((_, x) => rows.map((r) => r[x]).reverse())
    sprite(`${name}_r${k}`, rows.map((r) => r.join("")).join("\n"))
  }
}
// Rychlé střely mají uprostřed letu protažený snímek (`_s`): delší tělo s blednoucím koncem místo šmouhy z natočení.
sprite("fx_arrow_s", `
  ..........w..
  Ttbbbllllwwww
  ..........w..`)
sprite("fx_harpoon_s", `
  b.............W..
  Ttbbbbbbbbbbbbuww
  b.............W..`)
sprite("fx_splinter_s", `
  tlLLLLLLlb`)
sprite("fx_arrow", `
  ......w..
  bbllllwww
  ......w..`)
spinSprite("fx_rock", `
  .uuu.
  uWutT
  uuttT
  uttTT
  .TTT.`)
// Zimní spánek medvědů: písmeno „z“ stoupající nad jednotkou.
sprite("mk_z", `
  kkkkk
  kwwwk
  kkwkk
  kwkkk
  kwwwk
  kkkkk`)
// Střely zvířecích střelců: co mají na kresbě v tlapě, to letí (výběr v src/view/shots.ts).
spinSprite("fx_boulder", `
  ..tuut.
  .uWWuut
  uWwWuut
  uuWuutT
  tuuutTT
  .tTTTT.`)
sprite("fx_pebble", `
  uW
  tu`)
spinSprite("fx_bone", `
  ww...ww
  wWwwwWw
  wWuuuWw
  ww...ww`)
spinSprite("fx_clod", `
  .GgG.
  lbblb
  bBbbB
  .BBB.`)
spinSprite("fx_acorn", `
  BbB
  YyY
  .Y.`)
spinSprite("fx_nut", `
  BBB
  lLl
  .l.`)
spinSprite("fx_shell", `
  .xLx.
  xLxLx
  LxLxL
  .lLl.`)
sprite("fx_grain", `
  yY`)
sprite("fx_splinter", `
  LLLLlb`)
spinSprite("fx_log", `
  .bbbbbbLL.
  blllllLbbL
  .BBBBBBLL.`)
sprite("fx_harpoon", `
  b.......W..
  bbbbbbbbuWW
  b.......W..`)

// ---------------------------------------------------------------- roads, rivers, worked-tile markers
// Edge midpoints (0=E 1=SE 2=SW 3=W 4=NW 5=NE). A road segment runs centre -> midpoint; the line
// continues into the neighbour's centre, and both tiles rasterise the same infinite line clipped to
// their own hex, so the halves meet without a seam.
const EDGE_MID = [[32, 16], [24, 28], [8, 28], [0, 16], [8, 4], [24, 4]]
const ROAD_U = EDGE_MID.map(([mx, my]) => { const len = Math.hypot(mx - 16, my - 16); return [(mx - 16) / len, (my - 16) / len, len] })
// Stezka je vyšlapaná hlína, ne trám: roztřepená krajnice, světlejší ušlapaný střed a sem tam kamínek.
// Kus se nevybírá po úsecích střed–hrana (ty dávaly lomenou čáru se zlomem v každém poli), ale podle toho, KTERÝMI
// hranami stezka z pole vychází (`road_m<maska>`, bit = směr 0–5): dva východy spojí oblouk, který pole jen
// proběhne (rovně, mírnou nebo ostrou zatáčkou), tři a víc se sbíhají do hlavní větve jako výhybky. Na hraně pole
// míří oblouk vždy ke středu, takže kusy sousedních polí na sebe navazují bez zlomu a řada polí dá jednu plynulou cestu.
const RMID = EDGE_MID.map(([x, y]) => [x - 16, y - 16])
const rsc = (p, k) => [p[0] * k, p[1] * k]
const rcubic = (p0, p1, p2, p3, n = 30) => {
  const pts = []
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c2 = 3 * u * t * t, d = t * t * t; pts.push([a * p0[0] + b * p1[0] + c2 * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c2 * p2[1] + d * p3[1]]) }
  return pts
}
const rdiff = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 6 - d) }
// oblouk mezi dvěma východy: čím ostřejší zatáčka, tím dál od středu pole se drží
const rlink = (a, b) => {
  const d = rdiff(a, b), k = d === 3 ? 0.5 : d === 2 ? 0.62 : 0.8
  const pts = rcubic(RMID[a], rsc(RMID[a], 1 - k), rsc(RMID[b], 1 - k), RMID[b])
  if (d === 3) { // rovný průchod se lehce vlní, ať dlouhá cesta není podle pravítka
    const [ux, uy] = ROAD_U[b], sg = a % 2 ? 1 : -1
    pts.forEach((p, i) => { const o = Math.sin(Math.PI * i / (pts.length - 1)) ** 2 * 2 * sg; p[0] += -uy * o; p[1] += ux * o })
  }
  return pts
}
// křivky jednoho kusu: [body, konec s pláckem?]; `gate` = krátký pahýl k sídlu (končí před jeho kresbou)
const roadCurves = (mask, gate = false) => {
  const ex = [0, 1, 2, 3, 4, 5].filter((i) => mask & (1 << i)), out = []
  const stub = (a, reach) => { const [ux, uy] = ROAD_U[a], e = rsc(RMID[a], 1 - reach), q = [e[0] - uy * 1.6, e[1] + ux * 1.6]; return rcubic(RMID[a], rsc(RMID[a], 0.6), [(e[0] + q[0]) / 2 + ux * 2, (e[1] + q[1]) / 2 + uy * 2], q) }
  if (gate) return ex.map((a) => [stub(a, 0.4), 1.3])
  if (ex.length === 1) return [[stub(ex[0], 0.85), 2.7]]
  if (ex.length === 2) return [[rlink(ex[0], ex[1]), 0]]
  if (ex.length > 2) {
    // hlavní větev = dvojice nejvíc proti sobě; ostatní se do ní sbíhají obloukem k tomu konci, ke kterému je to plynulejší
    let ta = ex[0], tb = ex[1]
    for (const a of ex) for (const b of ex) if (a < b && rdiff(a, b) > rdiff(ta, tb)) { ta = a; tb = b }
    const trunk = rlink(ta, tb); out.push([trunk, 0])
    for (const c of ex) {
      if (c === ta || c === tb) continue
      const ends = [ta, tb].filter((e) => rdiff(c, e) >= 2)
      if (ends.length) for (const e of ends) out.push([rlink(c, e), 0])
      else { const m = trunk[trunk.length >> 1]; out.push([rcubic(RMID[c], rsc(RMID[c], 0.5), m, m), 0]) }
    }
  }
  return out
}
const roadPx = (c, X, Y, S, d, w, k) => {
  const n = hnoise(X, Y, k)
  if (d < w - 0.85) c.px(X, Y, n < 0.13 ? "L" : n > 0.975 ? "u" : n > 0.93 ? "b" : "l")
  else if (d < w) c.px(X, Y, n < 0.7 ? "b" : "l")
  else if (n < 0.45) c.px(X, Y, "#5f3a2670")
}
const roadArt = (mask, S, gate = false) => (c) => {
  const curves = roadCurves(mask, gate)
  for (let Y = 0; Y < 32 * S; Y++) for (let X = 0; X < 32 * S; X++) {
    if (!inHex(Math.floor(X / S), Math.floor(Y / S))) continue
    const px = (X + 0.5) / S - 16, py = (Y + 0.5) / S - 16
    let d = 1e9, w = 1.75
    if (!curves.length) { const a = Math.atan2(py, px); d = Math.hypot(px, py * 1.5) - 2.1 - Math.sin(a * 3 + 1) * 0.3 }   // osamělé pole: oválný plácek
    for (const [pts, cap] of curves) {
      const n = pts.length - 1
      for (let i = 0; i < n; i++) {
        const [x0, y0] = pts[i], dx = pts[i + 1][0] - x0, dy = pts[i + 1][1] - y0
        const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy || 1)))
        // šířka kolísá, jen u hrany pole se srovná, aby kusy ze dvou polí navázaly
        const dd = Math.hypot(px - x0 - dx * t, py - y0 - dy * t) - (hnoise(i >> 1, mask, 7) - 0.5) * 0.8 * Math.min(1, Math.min(i, n - i) / 6)
        if (dd < d) d = dd
      }
      // konec slepé stezky: záměrný ušlapaný plácek
      if (cap) { const e = pts[n], dd = Math.hypot(px - e[0], (py - e[1]) * 1.25) - (cap - w); if (dd < d) d = dd }
    }
    if (d < w + 0.7) roadPx(c, X, Y, S, d, w, 20 + (mask % 7))
  }
  // kamínky u konce slepé stezky a kolem osamělého plácku
  const ends = curves.length ? curves.filter(([, cap]) => cap > 2).map(([pts]) => pts[pts.length - 1]) : [[0, 0]]
  for (const [ex, ey] of ends) for (const [ox, oy, k] of [[-3.4, -1.6, "u"], [3.2, 1.9, "t"], [0.6, -3, "u"]]) {
    const X = Math.round((16 + ex + ox) * S), Y = Math.round((16 + ey + oy) * S)
    for (let j = 0; j < S; j++) for (let i = 0; i < S + 1; i++) c.px(X + i, Y + j, j === S - 1 && i === S ? "T" : j === 0 && i === 0 ? "W" : k)
    c.px(X + 1, Y + S, "#1a142650")
  }
}
for (let m = 0; m < 64; m++) { sprite("road_m" + m, { w: 32, h: 32 }, roadArt(m, 1)); sprite("h2_road_m" + m, { w: 64, h: 64 }, roadArt(m, 2)) }
// pahýly k sídlu: stezka končí před jeho kresbou (dřív vedla až do středu pole, za dům a skrz žerď praporu)
for (let i = 0; i < 6; i++) { sprite("road_g" + i, { w: 32, h: 32 }, roadArt(1 << i, 1, true)); sprite("h2_road_g" + i, { w: 64, h: 64 }, roadArt(1 << i, 2, true)) }
// stará jména (značka opravy stezky, náhledy): střed = osamělý plácek, `road_<směr>` = slepý konec
sprite("road_c", { w: 32, h: 32 }, roadArt(0, 1)); sprite("h2_road_c", { w: 64, h: 64 }, roadArt(0, 2))
for (let i = 0; i < 6; i++) sprite("road_" + i, { w: 32, h: 32 }, roadArt(1 << i, 1))

// Kde stezka kříží řeku (hrana pole ve směru 0 = V, 1 = JV, 2 = JZ): lávka z kulatiny (`road_b`), dokud ji rod neumí,
// jen brod z plochých kamenů (`road_f`). Obrázek 16×16 se středem na středu hrany.
const crossArt = (i, S, bridge) => (c) => {
  const [ux, uy] = ROAD_U[i]
  if (!bridge) {
    // brod: světlý pruh mělčiny přes celou řeku a na něm tři velké ploché kameny
    for (let Y = 0; Y < 16 * S; Y++) for (let X = 0; X < 16 * S; X++) {
      const px = (X + 0.5) / S - 8, py = (Y + 0.5) / S - 8, t = px * ux + py * uy, o = px * -uy + py * ux
      const wv = Math.sin(t * 1.3) * 0.5
      if (Math.abs(t) < 4.6 && Math.abs(o + wv) < 3.2) c.px(X, Y, Math.abs(o + wv) > 2.5 ? "v" : hnoise(X >> (S - 1), Y, 4) < 0.25 ? "v" : "I")
    }
    for (const [t, o, r] of [[-3.3, 0.6, 2.1], [0.2, -0.7, 2.3], [3.5, 0.5, 2.0]]) {
      const cx = 8 + ux * t - uy * o, cy = 8 + uy * t + ux * o
      for (let Y = 0; Y < 16 * S; Y++) for (let X = 0; X < 16 * S; X++) {
        const dx = ((X + 0.5) / S - cx) / r, dy = ((Y + 0.5) / S - cy) / (r * 0.72), q = dx * dx + dy * dy
        if (q > 1) { if (q < 1.5) c.px(X, Y, dy > 0 ? "U" : "T"); continue }
        c.px(X, Y, dx + dy * 1.4 < -0.45 ? "W" : dx + dy * 1.4 > 0.75 ? "t" : "u")
      }
    }
    return
  }
  for (let Y = 0; Y < 16 * S; Y++) for (let X = 0; X < 16 * S; X++) {
    const px = (X + 0.5) / S - 8, py = (Y + 0.5) / S - 8, t = px * ux + py * uy, o = px * -uy + py * ux
    const ts = px * ux + (py - 1.2) * uy, os = px * -uy + (py - 1.2) * ux
    if (Math.abs(t) < 5.6 && Math.abs(o) < 2.6) {
      const plank = Math.floor((t + 20) * 0.8) % 2
      c.px(X, Y, Math.abs(t) > 4.9 ? "B" : Math.abs(o) > 1.75 ? (o * (uy > 0.5 ? -1 : 1) < 0 ? "l" : "B") : Math.abs((t + 20) * 0.8 % 1) < 0.22 ? "b" : plank ? "L" : "l")
    } else if (Math.abs(ts) < 5.6 && Math.abs(os) < 2.6) c.px(X, Y, "#1a142660")          // stín lávky na vodě
  }
}
for (let i = 0; i < 3; i++) for (const [n, br] of [["b", true], ["f", false]]) {
  sprite(`road_${n}${i}`, { w: 16, h: 16 }, crossArt(i, 1, br)); sprite(`h2_road_${n}${i}`, { w: 32, h: 32 }, crossArt(i, 2, br))
}

// river along edge i: half of the stream lives in this tile, the other half in the neighbour
for (let i = 0; i < 6; i++) {
  sprite("river_" + i, { w: 32, h: 32 }, (c) => {
    const a = (i + 1) % 6, b = (i + 5) % 6
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      if (!inHex(x, y)) continue
      const d = edgeDist(i, x, y), t = edgeAlong(i, x, y)
      const wv = Math.sin(t * 0.8 + i * 1.7) * 0.55
      const bank = 2.35 + wv
      if (d < bank) {
        const glint = Math.abs(d - (0.9 + wv * 0.9)) < 0.55 && ((Math.round(t) + 64) % 7) < 4
        c.px(x, y, glint ? ((Math.round(t) + 64) % 7 === 1 ? "v" : "I") : d < 0.9 ? "o" : "i")
      } else if (d < bank + 1 && Math.min(edgeDist(a, x, y), edgeDist(b, x, y)) > 3.4) c.px(x, y, "O")
    }
  })
}

// worked tile: bold 2px outline with heavier corners (white, tinted by the game)
sprite("hex_worked", { w: 32, h: 32 }, (c) => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (!inHex(x, y)) continue
    const ds = EDGES.map((_, i) => edgeDist(i, x, y)).sort((p, q) => p - q)
    if (ds[0] < 2 || (ds[0] < 3 && ds[1] < 5.5)) c.px(x, y, "#ffffff")
  }
})
sprite("_o_mark_worked", { w: 7, h: 7, outline: "k" }, `
  .BBBBB.
  BBBBBBB
  BfffffB
  ffkfkff
  fffffff
  .fFFFf.
  ..fff..`)
sprite("mark_worked", { w: 32, h: 32 }, stamp("_o_mark_worked", 11, 3))

// značky u jednotek: hodnost (počet povýšení), čekající povýšení, možnost přezbrojit
sprite("mk_rank1", { w: 5, h: 3, outline: "k" }, `
  ..x..
  .xyx.
  xy.yx`)
sprite("mk_rank2", { w: 5, h: 6, outline: "k" }, `
  ..x..
  .xyx.
  xy.yx
  ..x..
  .xyx.
  xy.yx`)
sprite("mk_rank3", { w: 5, h: 9, outline: "k" }, `
  ..x..
  .xyx.
  xy.yx
  ..x..
  .xyx.
  xy.yx
  ..x..
  .xyx.
  xy.yx`)
sprite("mk_promo", { w: 7, h: 7, outline: "k" }, `
  ...x...
  ..xyx..
  xxyyyxx
  .yyyyy.
  ..yyy..
  .yyYyy.
  .yY.Yy.`)
sprite("mk_up", { w: 7, h: 7, outline: "k" }, `
  ...w...
  ..www..
  .wwwww.
  wwwwwww
  ..whw..
  ..whw..
  ..hmh..`)

// ryba jako samostatný obrázek, aby mohla vyskakovat; zvlášť čeření hladiny pod ní a šplouchnutí při dopadu
hdPair("an_fish", "anh_fish", { w: 13, h: 12, outline: "k" }, `
  .............
  .............
  .....aaa.....
  r...ayyyaa...
  rr.ayyyykya..
  rrayyyyyyyy..
  rr.axxxxxa...
  r...aaaa.....`)
// zima: ryby pod ledem prozradí jen vysekaná díra s tmavou vodou
hdPair("an_icehole", "anh_icehole", { w: 13, h: 12, outline: "k" }, `
  .............
  .............
  .............
  .........a...
  ..wW....aya..
  .w77OW..ra...
  .W7777Ww.....
  wO77777OW....
  .WO7777OW....
  ..WwOOOW.....
  ....WWw......`)
hdPair("an_ripple", "anh_ripple", { w: 13, h: 12, outline: "k" }, `
  .............
  ..........v..
  .............
  .............
  .............
  .............
  .............
  .............
  .............
  .vvv....vv...`)
hdPair("an_splash", "anh_splash", { w: 13, h: 12, outline: "k" }, `
  .............
  .............
  .............
  .............
  .............
  .............
  ...v.....v...
  ....w...w....
  ..v.......v..
  .vvwwvvvwwvv.`)

// jelen jako samostatný obrázek, aby se dal hýbat: stojí, pase se
hdPair("an_deer", "anh_deer", { w: 13, h: 12, outline: "k" }, `
  .......l.l...
  .......ll.l..
  ........lL...
  ........lLlE.
  .w.....llll..
  .llllllllL...
  .llLLLlllL...
  .llLLLLll....
  .l.b...l.b...
  .l.b...l.b...
  .B.B...B.B...`)
hdPair("an_deer_g", "anh_deer_g", { w: 13, h: 12, outline: "k" }, `
  .............
  .............
  .............
  .............
  .w...........
  .lllllll.....
  .llLLLlll.l..
  .llLLLLllll..
  .l.b...lllll.
  .l.b...l.blL.
  .B.B...B.BlE.`)

// Plavidlo zamrzlé v ledu: vločka u trupu, do jara se nehne.
sprite("mk_ice", { w: 7, h: 7, outline: "k" }, `
  ...w...
  .w.w.w.
  ..wvw..
  wwvIvww
  ..wvw..
  .w.w.w.
  ...w...`)

sprite("mk_fort", { w: 7, h: 7, outline: "k" }, `
  WwwwwwW
  WuwwwuW
  WuwuwuW
  WuwwwuW
  .WuwuW.
  ..WuW..
  ...W...`)
