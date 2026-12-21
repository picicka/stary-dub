// ---------------------------------------------------------------- Divy hvozdu: šestnáct staveb na vlastním poli, staveniště a ikony
// Obrázek na mapě `f_m_<id>` (32×48, kreslí se na plátno 30×46 a obrys přidá `tall`), ikona do nabídky stavby `b_<id>`.
// Záře (měsíc, lucerna, jantar) je poloprůhledná a leží pod obrysovou kresbou vedle stínu, takže ji obrys neobtáhne.
const AMB_D = "#c8601e", AMB_E = "#8f3d17"
const mRnd = (seed) => { let r = seed; return () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff } }
const mGlow = (x, y, r, col) => [ellipse(x, y, r, r, col + "1c"), ellipse(x, y, Math.max(1, r - 2), Math.max(1, r - 2), col + "2a"), ellipse(x, y, Math.max(1, r - 4), Math.max(1, r - 4), col + "38")]
const mPath = (c, pts, col, w = 1, dx = 0, dy = 0) => { for (let i = 0; i + 1 < pts.length; i++) c.line(pts[i][0] + dx, pts[i][1] + dy, pts[i + 1][0] + dx, pts[i + 1][1] + dy, col, w) }
// Kořen nebo kmen: tmavý obrys, střed a světlo zleva shora.
const mRoot = (c, pts, w = 4) => { mPath(c, pts, "B", w); mPath(c, pts, "b", w - 2, 0, 0); mPath(c, pts, "l", 1, -1, 0) }
// Stojící kámen: světlá levá hrana, tmavá pravá, okousané rohy. (x, yb) = levý dolní roh.
const mStone = (c, x, yb, w, h) => {
  c.rect(x, yb - h, w, h, "u"); c.rect(x, yb - h, w > 3 ? 2 : 1, h, "W"); c.rect(x + w - (w > 3 ? 2 : 1), yb - h, w > 3 ? 2 : 1, h, "t")
  c.hline(x, yb - h, w - 1, "w"); c.px(x, yb - h, "_"); c.px(x + w - 1, yb - h, "_"); c.px(x + w - 1, yb - h + 1, "T")
  c.hline(x, yb - 1, w, "T"); c.px(x, yb - 2, "G"); c.px(x + 1, yb - 1, "H")
}
// Žalud 2×2 do hromad.
const mAcorn = (c, x, y) => { c.px(x, y, "b"); c.px(x + 1, y, "B"); c.px(x, y + 1, "x"); c.px(x + 1, y + 1, "y") }
// Ozubené kolo.
const mGear = (c, cx, cy, r, body, dark, hub) => {
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = Math.round(cx + Math.cos(a) * (r + 1)), y = Math.round(cy + Math.sin(a) * (r + 1)); c.rect(x - (r > 4 ? 1 : 0), y - (r > 4 ? 1 : 0), r > 4 ? 2 : 1, r > 4 ? 2 : 1, dark) }
  c.circ(cx, cy, r, dark); c.circ(cx, cy, r - 1, body)
  if (r > 3) { c.circ(cx, cy, r - 3, dark); c.line(cx - r + 1, cy, cx + r - 1, cy, body); c.line(cx, cy - r + 1, cx, cy + r - 1, body) }
  c.px(cx, cy, hub)
}
// Vrána: tmavé tělo, žlutý zobák. dir = 1 kouká doprava.
const mCrow = (c, x, y, dir = 1) => {
  c.rect(x, y, 4, 2, "2"); c.px(x + 1, y, "1"); c.px(dir > 0 ? x + 3 : x, y - 1, "2"); c.px(dir > 0 ? x + 4 : x - 1, y - 1, "y"); c.px(dir > 0 ? x - 1 : x + 4, y + 1, "2")
}

// Objem: v každém řádku obarví levý okraj souvislého běhu barvy `mid` světlem a pravý stínem (světlo zleva shora).
const mVol = (c, [x0, y0, x1, y1], mid, lit, dark, l = 2, r = 3) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (c.key(x, y) !== mid) continue
    let e = x; while (e + 1 <= x1 && c.key(e + 1, y) === mid) e++
    const n = e - x + 1
    for (let i = 0; i < Math.min(l, n >> 1); i++) c.px(x + i, y, lit)
    for (let i = 0; i < Math.min(r, n >> 1); i++) c.px(e - i, y, dark)
    x = e
  }
}
// Kresba divů se drží ostatních staveb na mapě: velké klidné plochy ve dvou až třech tónech, světlo zleva shora,
// pata do šířky pole a vzduch po stranách, výška nejvýš asi o čtvrtinu nad hlavní sídlo (kresba od řádku 10 dolů).
// Hnědé divy mají každý svůj odstín (mTint), aby na mapě nesplývaly.
const mTint = (c, map) => { for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const k = map[c.key(x, y)]; if (k) c.px(x, y, k) } }
// Trsy trávy přes patu: rozbijí rovnou spodní hranu, aby div nestál na poli jako nálepka.
const mTufts = (c, xs, y = 41) => { for (const x of xs) { c.px(x, y, "G"); c.px(x, y - 1, "n"); c.px(x + 1, y, "n"); c.px(x + 1, y + 1, "G"); c.px(x - 1, y + 1, "H") } }
// Menhir s tmavším stínem: světlá levá hrana, tmavá pravá. (x, yb) = levý dolní roh pod kamenem.
const mSt = (c, x, yb, w, h) => {
  c.rect(x, yb - h, w, h, "u"); c.vline(x, yb - h, h, "W"); c.vline(x + w - 1, yb - h, h, "T"); if (w > 3) c.vline(x + w - 2, yb - h, h, "t")
  c.hline(x, yb - h, w - 1, "w"); if (w > 2) { c.px(x, yb - h, "_"); c.px(x + w - 1, yb - h, "_"); c.px(x + w - 1, yb - h + 1, "U") }
  c.hline(x, yb - 1, w, "U"); c.px(x, yb - 1, "G"); c.px(x, yb - 2, "H")
}
// Žalud do hromad: tmavá čepička, světle hnědé tělo.
const mNut = (c, x, y, alt) => { c.hline(x, y, 3, "E"); c.px(x, y, "B"); c.rect(x, y + 1, 3, 2, alt ? "b" : "l"); c.px(x, y + 1, alt ? "l" : "L"); c.px(x + 2, y + 2, "B"); c.px(x + 1, y + 3, "B") }
// Paty: trs trávy ve dvou podobách (střední zeleň, aby ji roční období přebarvila), kámen a hrst hlíny.
const mTuft = (c, x, y = 41) => { c.px(x, y, "G"); c.px(x, y - 1, "n"); c.px(x + 1, y, "n"); c.px(x + 1, y + 1, "G") }
const mTuft2 = (c, x, y = 41) => { c.px(x, y, "G"); c.px(x - 1, y - 1, "G"); c.px(x + 1, y - 1, "n"); c.px(x, y + 1, "H") }
const mRock = (c, x, y = 41) => { c.rect(x, y, 2, 2, "T"); c.px(x, y, "u"); c.px(x + 1, y, "t") }
const mClod = (c, x, y = 42, w = 3) => { c.hline(x, y, w, "#6a4836"); c.px(x, y - 1, "#8a6248") }
const mRing = (c, cx, cy, r, col, a0 = 0, a1 = 64) => { for (let a = a0; a < a1; a++) c.px(Math.round(cx + r * Math.cos(a * Math.PI / 32)), Math.round(cy + r * Math.sin(a * Math.PI / 32)), col) }
const mRootC = (c, pts, w, dark, mid, lit) => { mPath(c, pts, dark, w); mPath(c, pts, mid, w - 2); if (w > 3) mPath(c, pts, lit, 1, -1, 0) }

// Velká bobří hráz: zeď z klád a bláta napříč vodou, voda zadržená vysoko za ní, uprostřed přepad, na konci bobří hrad s vchodem.
tall("f_m_dam", [shadowBlob(17, 41, 14, 3)], (c) => {
  const top = (x) => 27 + Math.round(2 * Math.sin(Math.PI * (x - 1) / 27))
  const MUD = "#6e4a36"
  // zadržená voda: sahá od kraje ke kraji až ke koruně hráze
  c.poly([0, 29, 1, 24, 5, 22, 10, 21, 21, 21, 26, 23, 29, 26, 29, 29], "I")
  for (let x = 0; x <= 29; x++) for (let y = 20; y < 27; y++) if (c.key(x, y) === "I") { c.px(x, y, "v"); break }
  c.hline(4, 25, 5, "v"); c.hline(13, 24, 4, "w"); c.hline(8, 23, 3, "v"); for (let x = 1; x <= 28; x++) c.px(x, top(x) - 1, "i")
  // břehy na obou koncích
  c.ellipse(1, 32, 3, 7, "G"); c.ellipse(0, 31, 2, 5, "n"); c.ellipse(28, 33, 3, 6, "H"); c.px(27, 29, "G"); c.px(28, 28, "G")
  // bobří hrad na pravém konci, vchod nad hladinou
  c.ellipse(22, 27, 5, 9, "b"); mVol(c, [16, 17, 28, 36], "b", "l", "B", 2, 3)
  for (const [x0, y0, x1, y1, k] of [[19, 25, 22, 20, "L"], [21, 26, 25, 22, "B"], [20, 21, 24, 24, "E"], [23, 19, 25, 22, "B"], [19, 22, 21, 19, "l"]]) c.line(x0, y0, x1, y1, k)
  c.rect(21, 24, 3, 3, "k"); c.px(21, 24, "B"); c.px(23, 24, "B"); c.hline(18, 27, 9, "v")
  // zeď: vodorovné klády, pravá třetina ve stínu
  const dark = { L: "l", l: "b", B: "E" }
  for (let x = 1; x <= 28; x++) {
    const t0 = top(x)
    for (let y = t0; y <= 38; y++) { const k = ["L", "l", "B"][(y - t0) % 3]; c.px(x, y, x > 19 ? dark[k] : k) }
    if ((x * 5) % 4 === 0) c.px(x, t0 - 1, x > 19 ? "b" : "l")
  }
  for (let r = 0; r < 4; r++) for (let x = 3 + (r * 5) % 7; x < 28; x += 7) { const y = top(x) + r * 3; if (y + 1 <= 38) { c.px(x, y, "E"); c.px(x, y + 1, "E"); c.px(x + 1, y + 1, x > 19 ? "l" : "L") } }
  // bláto ve spárách a větve trčící z koruny
  for (const [x, r, w] of [[5, 1, 4], [20, 0, 3], [8, 2, 3], [22, 2, 4], [3, 0, 2], [17, 1, 3]]) for (let i = 0; i < w; i++) c.px(x + i, top(x + i) + r * 3 + 2, MUD)
  for (const [x, dx, len, k] of [[3, -1, 3, "l"], [6, 1, 4, "b"], [10, -1, 3, "L"], [18, 1, 3, "l"], [26, 1, 3, "B"]]) c.line(x, top(x) - 1, x + dx, top(x) - 1 - len, k)
  // přepad a potok pod hrází
  c.rect(13, 28, 4, 11, "I"); c.vline(13, 28, 11, "w"); c.vline(16, 28, 11, "i"); c.px(14, 32, "w"); c.px(15, 36, "v"); c.hline(13, 28, 4, "v")
  c.ellipse(14, 40, 5, 2, "i"); c.hline(11, 39, 8, "w"); c.hline(11, 41, 7, "I"); c.px(9, 40, "v"); c.px(20, 40, "v"); c.rect(13, 42, 3, 1, "I")
  mTuft(c, 3, 39); mRock(c, 7, 39); mTuft2(c, 23, 39); mClod(c, 25, 40, 3)
})

// Mraveniště tisíce chodeb: hrbolatá kupa rezavého jehličí se světlou levou a stinnou pravou stranou, otvory, cestičky mravenců a menší kupa vedle.
tall("f_m_anthill", [shadowBlob(17, 43, 12, 3)], (c) => {
  const rnd = mRnd(11)
  c.poly([4, 41, 5, 37, 7, 34, 8, 30, 10, 27, 11, 23, 13, 20, 14, 17, 16, 15, 18, 18, 19, 22, 21, 25, 22, 30, 24, 33, 25, 37, 26, 41], "l")
  c.poly([19, 41, 21, 38, 23, 37, 25, 38, 27, 41], "l")
  // stinná pravá strana za lomeným hřbetem
  c.poly([16, 15, 18, 18, 19, 22, 21, 25, 22, 30, 24, 33, 25, 37, 26, 41, 18, 41, 19, 36, 16, 31, 18, 26, 15, 21], "B")
  c.poly([23, 37, 25, 38, 27, 41, 23, 41], "B"); c.line(16, 16, 15, 21, "L"); c.line(15, 21, 18, 26, "L"); c.line(18, 26, 16, 31, "L"); c.line(16, 31, 19, 36, "L")
  c.poly([4, 41, 5, 37, 7, 34, 8, 30, 9, 30, 8, 35, 7, 41], "L")
  // jehličí: krátké šikmé čárky
  const up = { l: "L", B: "b", L: "l" }, dn = { l: "b", B: "E", L: "l" }
  for (let k = 0; k < 90; k++) {
    const x = 4 + Math.round(rnd() * 22), y = 16 + Math.round(rnd() * 24), key = c.key(x, y), d = rnd() < 0.5 ? 1 : -1, t = rnd() < 0.5 ? up : dn
    if (up[key]) for (let s = 0; s < 2; s++) if (c.key(x + s * d, y - s) === key) c.px(x + s * d, y - s, t[key])
  }
  mTint(c, { L: "#dba06c", l: "#c27e4e", b: "#a45f3a", B: "#7c4229", E: "#552a1e" })
  // chodby a cestičky mravenců
  for (const [x, y] of [[14, 20], [11, 26], [9, 32], [13, 34], [7, 38], [20, 30], [21, 37]]) { c.px(x, y, "k"); c.px(x + 1, y, "k"); c.px(x, y - 1, "#dba06c") }
  for (const [x0, y0, x1, y1] of [[5, 40, 11, 30], [11, 30, 14, 22], [10, 40, 17, 37]]) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let s = 0; s <= n; s += 2) c.px(Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n), "#552a1e") }
  c.line(15, 15, 14, 12, "B"); c.px(15, 12, "G"); c.px(13, 11, "n")
  mTuft(c, 2); mClod(c, 9, 42, 4); mTuft2(c, 17); for (const [x, y] of [[28, 41], [1, 42], [22, 42]]) c.px(x, y, "#a45f3a")
})

// Medová klenba: zlatý úl z plástů na pařezu; klenutým otvorem je vidět plástev, med přetéká a kape.
const HON_L = "#ffd766", HON = "#eba42c", HON_D = "#b86a1a", HON_C = "#d07c1c"
tall("f_m_honey", [...mGlow(16, 29, 9, "#f2a020"), shadowBlob(17, 43, 11, 3)], (c) => {
  // pařez pod úlem
  c.rect(7, 37, 16, 5, "b"); c.hline(7, 37, 16, "l"); c.rect(7, 38, 2, 4, "l"); c.rect(20, 38, 3, 4, "B"); c.px(6, 41, "l"); c.px(23, 41, "B")
  const tiers = [[17, 3], [19, 5], [22, 7], [26, 8], [30, 9], [34, 9]]
  tiers.forEach(([y, hw], i) => {
    const y1 = i + 1 < tiers.length ? tiers[i + 1][0] : 37, h = y1 - y, x = 15 - hw, w = hw * 2
    c.rect(x, y, w, h, HON); c.hline(x + 1, y, w - 2, HON_L); c.px(x, y, "_"); c.px(x + w - 1, y, "_")
    c.rect(x, y + 1, 2, h - 1, HON_L); c.rect(x + w - 3, y + 1, 3, h - 1, HON_D); c.hline(x + 1, y1 - 1, w - 1, HON_D)
  })
  for (const [x, y] of [[13, 20], [11, 23], [15, 23], [10, 27], [18, 27], [9, 31], [20, 32]]) c.px(x, y, HON_C)
  // klenutý otvor s plástvemi uvnitř
  c.rect(12, 30, 6, 7, AMB_E); c.rect(13, 29, 4, 1, AMB_E)
  for (const [x, h] of [[12, 5], [14, 6], [16, 4]]) { c.rect(x, 30, 2, h, HON_C); c.vline(x, 30, h, HON_L); c.px(x, 30 + h, HON_L) }
  // přetékající med
  c.rect(12, 18, 3, 2, HON_L); c.vline(11, 20, 4, HON_L); c.px(11, 24, "w"); c.vline(9, 26, 3, HON_L); c.vline(19, 23, 3, HON_L); c.px(19, 26, "w")
  c.vline(10, 37, 3, HON); c.px(10, 40, HON_L); c.vline(19, 37, 2, HON); c.hline(11, 37, 8, HON)
  // včely
  for (const [x, y] of [[4, 25], [24, 21], [25, 33]]) { c.px(x, y, "y"); c.px(x + 1, y, "E"); c.px(x, y - 1, "w"); c.px(x + 1, y - 1, "W") }
  mTuft(c, 4); c.px(24, 42, HON); c.px(25, 42, HON_L); c.px(3, 42, "B"); mRock(c, 25, 40)
})

// Velká krtčí štola: tmavá mokrá krtina s vydřeveným vchodem, ve tmě krtčí čumák a tlapy, vedle velká čerstvá krtina a rýhy po drápech.
const DIRT_L = "#a9805e", DIRT = "#8a6248", DIRT_D = "#6a4836"
tall("f_m_burrow", [...mGlow(17, 31, 5, "#f2c230"), shadowBlob(17, 43, 13, 3)], (c) => {
  c.ellipse(13, 41, 11, 21, "b"); c.rect(0, 42, 30, 4, "_")
  mVol(c, [0, 18, 29, 41], "b", "l", "B", 3, 4)
  mTint(c, { l: "#7f5e4a", b: "#5c4034", B: "#3f2a24" })
  // tráva na temeni
  c.ellipse(13, 21, 4, 1, "G"); c.hline(10, 20, 6, "n"); c.px(11, 19, "G"); c.px(14, 19, "n"); c.px(8, 22, "G"); c.px(18, 22, "H")
  // rýhy po drápech
  for (const [x0, y0, x1, y1] of [[3, 37, 5, 32], [5, 38, 7, 33], [18, 27, 20, 24], [20, 29, 22, 26]]) { c.line(x0, y0, x1, y1, "#3f2a24"); c.line(x0 - 1, y0, x1 - 1, y1, DIRT_L) }
  // vysoký vchod s obloukem
  c.rect(9, 27, 9, 15, "k"); c.rect(10, 26, 7, 1, "k"); c.rect(11, 25, 5, 1, "k")
  c.rect(7, 26, 2, 16, "l"); c.vline(7, 26, 16, "L"); c.rect(18, 26, 2, 16, "b"); c.vline(19, 26, 16, "B")
  c.rect(5, 23, 17, 2, "l"); c.hline(5, 23, 17, "L"); c.rect(20, 24, 2, 1, "b"); c.hline(7, 25, 4, "b"); c.hline(16, 25, 4, "B"); c.px(9, 26, "b"); c.px(17, 26, "B"); c.px(8, 24, "T"); c.px(18, 24, "T")
  // lucerna
  c.px(15, 26, "T"); c.rect(14, 27, 3, 3, "y"); c.px(15, 28, "w"); c.hline(14, 30, 3, "T")
  // krtek ve tmě: čumák, oči, tlapy s drápy
  c.rect(12, 36, 4, 3, "2"); c.px(13, 38, "f"); c.px(14, 38, "f"); c.px(12, 36, "u"); c.px(15, 36, "u")
  c.rect(10, 40, 3, 2, "f"); c.rect(15, 40, 3, 2, "f"); c.px(10, 41, "w"); c.px(12, 41, "w"); c.px(15, 41, "w"); c.px(17, 41, "w")
  // velká čerstvá krtina vpředu a menší vlevo
  c.ellipse(23, 42, 6, 8, DIRT); c.ellipse(21, 39, 3, 3, DIRT_L); c.rect(26, 37, 3, 5, DIRT_D); c.px(28, 36, "_"); c.px(25, 36, DIRT_D); c.px(22, 37, DIRT); c.px(20, 40, DIRT)
  c.ellipse(3, 42, 3, 3, DIRT); c.px(2, 40, DIRT_L); c.px(1, 41, DIRT_L); c.px(5, 41, DIRT_D); c.rect(0, 43, 30, 3, "_")
  for (const [x, y] of [[17, 42], [7, 42], [29, 42], [13, 42]]) c.px(x, y, DIRT_D)
})

// Žaludová pokladnice: dutý pařez s šedou kůrou a světlým řezem, kulatá vrata na zámek, hnědé žaludy přetékají vrchem i po stranách.
tall("f_m_vault", [shadowBlob(17, 43, 12, 3)], (c) => {
  c.rect(7, 23, 16, 19, "b"); c.poly([7, 35, 4, 41, 8, 41], "b"); c.poly([22, 35, 25, 41, 21, 41], "b")
  mVol(c, [0, 20, 29, 41], "b", "l", "B", 3, 4)
  for (const [x, y, h] of [[10, 25, 4], [12, 37, 4], [18, 25, 3], [17, 38, 3]]) c.vline(x, y, h, "B")
  for (const [x, y, h] of [[20, 27, 5], [21, 35, 4]]) c.vline(x, y, h, "E")
  mTint(c, { l: "#b8ab9a", b: "#93877b", B: "#6a5f59", E: "#463d3c" })
  // světlý řez s letokruhy
  c.ellipse(15, 23, 8, 2, "z"); c.ellipse(15, 23, 6, 1, "s"); c.hline(11, 23, 8, "S")
  // hromada žaludů přes okraj
  c.poly([8, 22, 9, 20, 12, 18, 17, 18, 20, 20, 21, 22], "E")
  ;[[11, 16], [15, 15], [8, 19], [12, 20], [16, 19], [19, 20], [5, 23], [22, 24]].forEach(([x, y], i) => mNut(c, x, y, i % 2))
  // kulatá vrata
  c.circ(14, 32, 5, "T"); c.circ(14, 32, 4, "L"); c.circ(13, 31, 2, "z"); c.vline(12, 29, 7, "l"); c.vline(16, 29, 7, "l")
  c.rect(13, 31, 3, 3, "u"); c.px(13, 31, "w"); c.px(15, 33, "t"); c.px(14, 32, "k")
  // práh a žaludy po stranách
  c.rect(10, 39, 9, 3, "u"); c.hline(10, 39, 9, "W"); c.hline(10, 41, 9, "t")
  ;[[2, 38], [22, 39], [25, 38]].forEach(([x, y], i) => mNut(c, x, y, i % 2))
  mTuft2(c, 7); mRock(c, 20, 41); c.px(1, 42, "B"); c.px(27, 42, "B")
})

// Soví hnízdo: nízká skalní jehla s hranami jako hory na mapě, hnízdo z větviček a sova s tmavým temenem a ušima.
const OWL_D = "#35211d"
tall("f_m_owlnest", [...mGlow(16, 20, 5, "#fff0a0"), shadowBlob(17, 43, 11, 3)], (c) => {
  // skála: světlá levá stěna, tmavá pravá, hřeben uprostřed
  c.poly([9, 41, 10, 37, 12, 34, 13, 31, 18, 31, 19, 35, 21, 38, 22, 41], "T")
  c.poly([9, 41, 10, 37, 12, 34, 13, 31, 15, 31, 14, 35, 16, 38, 14, 41], "u"); c.poly([11, 41, 12, 37, 13, 36, 14, 38, 13, 41], "t")
  c.line(15, 32, 14, 35, "W"); c.line(14, 35, 16, 38, "W"); c.px(10, 38, "W")
  c.poly([5, 41, 6, 39, 9, 38, 10, 41], "t"); c.hline(6, 39, 3, "u"); c.poly([20, 41, 21, 39, 24, 39, 25, 41], "T"); c.hline(21, 39, 3, "t"); c.hline(5, 42, 20, "U")
  // hnízdo z větviček
  c.ellipse(15, 30, 9, 3, "B"); c.ellipse(15, 29, 8, 2, "b")
  for (const [x0, y0, x1, y1, k] of [[7, 29, 11, 31, "L"], [10, 28, 14, 30, "l"], [12, 31, 17, 32, "E"], [15, 30, 20, 28, "L"], [18, 31, 22, 29, "l"], [8, 31, 11, 32, "E"]]) c.line(x0, y0, x1, y1, k)
  c.line(7, 29, 5, 26, "B"); c.line(23, 29, 25, 26, "B"); c.px(5, 30, "b"); c.px(25, 30, "B"); c.line(9, 28, 8, 25, "b"); c.line(21, 28, 23, 25, "E")
  // sova
  c.ellipse(15, 25, 4, 4, "b"); c.rect(11, 23, 1, 5, "B"); c.rect(18, 23, 2, 5, "B")
  c.rect(13, 23, 4, 5, "l"); c.px(13, 24, "b"); c.px(15, 24, "b"); c.px(14, 26, "b"); c.px(16, 26, "b")
  c.ellipse(15, 19, 5, 3, "b"); c.hline(12, 16, 7, OWL_D); c.hline(11, 17, 9, OWL_D); c.vline(20, 18, 3, "B")
  c.rect(10, 14, 2, 3, OWL_D); c.rect(19, 14, 2, 3, OWL_D); c.px(11, 14, "_"); c.px(19, 14, "_")
  c.ellipse(13, 20, 2, 2, "L"); c.ellipse(17, 20, 2, 2, "L"); c.px(15, 18, OWL_D); c.px(14, 17, OWL_D); c.px(16, 17, OWL_D); c.px(15, 19, OWL_D)
  c.rect(12, 19, 2, 2, "y"); c.rect(17, 19, 2, 2, "y"); c.px(13, 20, "k"); c.px(17, 20, "k"); c.px(12, 19, "x"); c.px(18, 19, "x")
  c.px(15, 21, "a"); c.px(15, 22, "Y")
  mTuft(c, 3); mTuft2(c, 26)
})

// Kamenný kruh úplňku: kruh menhirů viděný zešikma (vzadu malé, vpředu velké), nad bránou vzadu stojí velký úplněk s modrým lemem.
const MOON = "#fbf6d8", MOON_D = "#e2d9ac"
tall("f_m_circle", [ellipse(16, 36, 13, 7, "#1c4a3470"), ...mGlow(18, 16, 8, "#3d7bd0"), shadowBlob(17, 43, 13, 3)], (c) => {
  // úplněk za bránou
  c.circ(17, 15, 6, "7"); c.circ(17, 15, 5, MOON); c.px(15, 13, MOON_D); c.px(16, 13, MOON_D); c.px(19, 15, MOON_D); c.px(20, 16, MOON_D); c.px(16, 17, MOON_D); c.px(19, 12, MOON_D); c.px(14, 15, "w"); c.px(15, 12, "w")
  // brána
  mSt(c, 9, 30, 3, 10); mSt(c, 17, 30, 3, 10)
  c.rect(8, 18, 13, 3, "u"); c.hline(8, 18, 13, "w"); c.hline(8, 20, 13, "T"); c.rect(19, 19, 2, 2, "t"); c.px(8, 18, "_"); c.px(20, 18, "_"); c.px(20, 20, "U")
  c.px(10, 23, "v"); c.px(10, 25, "c"); c.px(18, 24, "v"); c.px(18, 26, "c")
  // zadní a boční kameny
  mSt(c, 5, 31, 2, 6); mSt(c, 23, 31, 2, 6); mSt(c, 2, 37, 3, 8); mSt(c, 25, 37, 3, 8)
  // obětní kámen
  c.rect(13, 32, 4, 3, "u"); c.hline(13, 32, 4, "w"); c.hline(13, 34, 4, "T"); c.px(16, 33, "t"); c.px(14, 33, "v")
  // přední kameny
  mSt(c, 6, 42, 4, 9); mSt(c, 20, 42, 4, 9); c.rect(13, 40, 4, 2, "t"); c.hline(13, 40, 3, "u"); c.hline(13, 41, 4, "T")
  mTuft(c, 11); mTuft2(c, 18); c.px(1, 37, "G"); c.px(28, 37, "H")
})

// Paměť kořenů: vyvrácený prastarý pařez – kotouč s letokruhy, za ním věnec kořenů, po žilkách běží bledě modré světlo; vpředu pult s vyrytou deskou.
const RT_D = "#3a2c2c", MRT = "#6a5546", RT_L = "#957c61"
tall("f_m_roots", [...mGlow(16, 27, 11, "#9aeae2"), shadowBlob(17, 43, 13, 3)], (c) => {
  // věnec kořenů za kotoučem
  const roots = [[[15, 26], [8, 19], [4, 17]], [[15, 26], [11, 17], [9, 14]], [[15, 26], [15, 16], [16, 13]], [[15, 26], [20, 17], [22, 14]], [[15, 26], [23, 20], [27, 18]], [[15, 26], [5, 26], [1, 25]], [[15, 26], [25, 27], [28, 25]]]
  for (const p of roots) mRootC(c, p, 3, RT_D, MRT, RT_L)
  for (const [x, y] of [[3, 16], [8, 13], [17, 12], [23, 13], [28, 17], [0, 24], [29, 24]]) c.px(x, y, RT_D)
  // kotouč s letokruhy
  c.circ(15, 27, 9, RT_D); c.circ(15, 27, 8, MRT); mRing(c, 15, 27, 8, RT_L, 28, 52); c.circ(15, 27, 7, "S"); c.circ(14, 26, 6, "s")
  mRing(c, 15, 27, 5, "Z"); mRing(c, 15, 27, 3, "v"); mRing(c, 15, 27, 1, "Z"); c.px(15, 27, "B"); mRing(c, 15, 27, 5, "v", 36, 46); mRing(c, 15, 27, 7, "z", 32, 48)
  c.line(16, 27, 21, 23, "Z"); c.px(22, 22, RT_D)
  // bledě modré žilky po kořenech
  for (const [x, y] of [[7, 19], [5, 18], [11, 16], [10, 15], [15, 15], [16, 14], [21, 16], [22, 15], [25, 20], [26, 19], [3, 25], [27, 26]]) c.px(x, y, "v")
  // hlína u paty
  c.ellipse(14, 42, 12, 5, DIRT); c.ellipse(10, 40, 6, 2, DIRT_L); c.rect(21, 39, 5, 3, DIRT_D); c.rect(0, 43, 30, 3, "_")
  c.px(9, 38, "v"); c.px(11, 40, "c"); c.px(15, 39, "v"); c.px(6, 41, "c")
  // pult s vyrytou deskou
  c.rect(22, 34, 2, 8, "b"); c.vline(22, 34, 8, "l"); c.rect(19, 32, 8, 2, "l"); c.hline(19, 32, 8, "L"); c.px(26, 33, "b")
  c.rect(20, 29, 6, 3, "u"); c.hline(20, 29, 6, "W"); c.px(25, 31, "t"); c.px(21, 30, "c"); c.px(23, 30, "c"); c.px(22, 31, "v"); c.px(24, 31, "c")
  mTuft(c, 1); mRock(c, 27, 41)
})

// Světluščí maják: kamenná pata, proutěná věž, dřevěný ochoz a nahoře velká sklenice plná světlušek pod doškovou stříškou.
const JAR = "#b6ec5e", JAR_L = "#f4ffb0", JAR_D = "#9fe04e"
tall("f_m_beacon", [...mGlow(16, 19, 12, "#c8ff5a"), ...mGlow(16, 19, 8, "#c8ff5a"), shadowBlob(17, 43, 10, 3),
  ...[[6, 14], [26, 13], [27, 23], [4, 22], [24, 28], [7, 28], [3, 17], [28, 18], [22, 9], [9, 10]].flatMap(([x, y]) => [ellipse(x, y, 1, 1, "#c8ff5a60"), rect(x, y, 1, 1, "#f4ffb0")])], (c) => {
  // kamenná pata
  c.poly([8, 41, 10, 33, 19, 33, 21, 41], "t"); mVol(c, [7, 33, 22, 41], "t", "u", "T", 2, 3)
  c.hline(10, 36, 10, "T"); c.hline(9, 39, 12, "T"); c.px(13, 34, "T"); c.px(17, 37, "U"); c.px(12, 40, "T"); c.px(15, 35, "T")
  c.rect(14, 38, 3, 4, "E"); c.px(14, 37, "E"); c.px(15, 37, "E"); c.hline(8, 42, 14, "U")
  // proutěná věž
  c.poly([10, 32, 11, 25, 18, 25, 19, 32], "l")
  for (let y = 25; y < 33; y++) for (let x = 9; x < 21; x++) if (c.key(x, y) === "l") c.px(x, y, (x + y) % 2 ? "l" : "b")
  mVol(c, [9, 25, 20, 32], "l", "L", "B", 1, 2); mVol(c, [9, 25, 20, 32], "b", "L", "B", 1, 2)
  c.hline(10, 28, 10, "B"); c.hline(10, 32, 10, "B"); c.rect(14, 29, 2, 2, "E")
  // ochoz
  c.rect(8, 23, 14, 2, "b"); c.hline(8, 23, 14, "l"); c.px(8, 23, "L"); c.px(21, 24, "B"); c.px(8, 22, "b"); c.px(21, 22, "B")
  // sklenice se světluškami
  c.rect(10, 15, 10, 8, JAR); c.px(10, 15, "_"); c.px(19, 15, "_"); c.vline(11, 16, 6, JAR_L); c.vline(18, 16, 6, JAR_D); c.hline(11, 22, 8, JAR_D)
  for (const [x, y] of [[13, 17], [16, 16], [14, 20], [17, 19], [12, 21], [16, 21]]) { c.px(x, y, "w"); c.px(x + 1, y + 1, "2") }
  // došková stříška
  c.poly([8, 15, 13, 12, 16, 12, 21, 15], "S"); c.line(8, 15, 13, 12, "z"); c.poly([17, 13, 21, 15, 17, 15], "Z"); c.hline(8, 15, 14, "Z"); c.rect(14, 11, 2, 1, "Z")
  mTuft(c, 6); mRock(c, 22, 41); mRock(c, 4, 41)
})

// Ledová sluj: dva mohutné ledové hroty nad širokým ústím jeskyně s rampouchy; u paty sníh a kameny.
tall("f_m_icecave", [...mGlow(15, 36, 6, "#9aeae2"), shadowBlob(17, 43, 13, 3)], (c) => {
  c.poly([3, 41, 5, 31, 8, 23, 12, 12, 15, 21, 17, 25, 21, 16, 24, 25, 26, 32, 27, 41], "C")
  c.poly([3, 41, 5, 31, 8, 23, 12, 12, 12, 41], "c"); c.poly([21, 16, 24, 25, 26, 32, 27, 41, 21, 41], "d"); c.poly([17, 25, 21, 16, 21, 41, 17, 41], "C")
  c.line(5, 31, 12, 12, "v"); c.vline(12, 13, 12, "w"); c.line(17, 25, 21, 16, "c"); c.vline(21, 17, 9, "v"); c.line(8, 23, 7, 35, "v"); c.line(25, 30, 26, 40, "D")
  c.poly([11, 16, 12, 12, 13, 16], "w"); c.px(21, 16, "w"); c.px(20, 18, "w"); c.px(22, 18, "W")
  // široké ústí sluje
  c.poly([8, 41, 8, 32, 10, 28, 14, 26, 17, 27, 19, 31, 20, 41], "D"); c.poly([9, 41, 9, 33, 11, 29, 14, 28, 17, 29, 18, 32, 19, 41], "7"); c.poly([11, 41, 11, 35, 14, 31, 16, 34, 17, 41], "k")
  c.line(8, 32, 10, 28, "I"); c.line(10, 28, 14, 26, "I")
  // rampouchy
  for (const [x, y, h] of [[10, 29, 4], [13, 27, 6], [16, 28, 4]]) { c.rect(x, y, 2, h, "w"); c.vline(x + 1, y, h - 1, "v"); c.px(x, y + h, "v") }
  // sníh a kameny u paty, modrošedý stín u země
  c.ellipse(4, 41, 4, 2, "w"); c.ellipse(24, 41, 4, 2, "w"); c.hline(1, 42, 7, "t"); c.hline(21, 42, 8, "t"); c.hline(8, 42, 13, "U"); c.rect(0, 43, 30, 3, "_")
  c.rect(0, 40, 3, 2, "T"); c.hline(0, 40, 2, "t"); c.rect(26, 39, 3, 3, "T"); c.hline(26, 39, 2, "t"); c.px(28, 41, "U"); c.hline(11, 41, 3, "W"); c.px(16, 41, "v")
})

// Bludný kořen: nízký široký uzel propletených trnitých kořenů – oblouk v oblouku a kořen napříč, mezi nimi průhledy; pár fialových pupenů.
const MZ_D = "#4a3340", MZ = "#7a5868", MZ_L = "#a8849a", MZ_T = "#e2d2dc"
// Kořeny se kreslí zástupnými barvami; horní levý okraj se pak rozsvítí a celek se přebarví do fialově hnědé.
const mzLit = (c) => {
  const lit = []
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (c.key(x, y) === "E" && (c.key(x + 1, y + 1) === "b" || c.key(x, y + 1) === "b") && c.key(x - 1, y - 1) !== "b" && c.key(x, y - 1) !== "b") lit.push([x, y])
  for (const [x, y] of lit) c.px(x, y, "L")
  mTint(c, { E: MZ_D, b: MZ, L: MZ_L })
}
tall("f_m_mazeroot", [...mGlow(16, 34, 7, "#a05ad6"), shadowBlob(17, 43, 13, 3)], (c) => {
  const A = [[4, 41], [4, 33], [7, 25], [12, 21], [18, 21], [23, 25], [26, 33], [26, 41]]
  const B = [[11, 41], [11, 37], [13, 34], [17, 34], [19, 37], [19, 41]]
  const C = [[1, 40], [7, 35], [13, 29], [20, 26], [25, 21], [27, 17], [25, 15], [23, 17]]
  const stroke = (p, w) => { mPath(c, p, "E", w); mPath(c, p, "b", w - 2) }
  stroke(A, 4); stroke(B, 3); stroke(C, 4)
  // provlečení: pravá noha velkého oblouku jde přes příčný kořen
  stroke([[23, 26], [26, 33], [26, 37]], 4)
  mzLit(c)
  // kůra
  for (const [x, y] of [[5, 36], [6, 29], [10, 23], [15, 21], [21, 24], [25, 30], [26, 38], [9, 33], [16, 28], [22, 23], [12, 38], [18, 38]]) c.px(x, y, MZ_D)
  // trny a pupeny
  for (const [x, y, dx, dy] of [[7, 24, -1, -1], [15, 19, 0, -1], [23, 24, 1, -1], [2, 33, -1, 0], [28, 33, 1, 0], [27, 15, 1, -1]]) { c.px(x + dx, y + dy, MZ_L); c.px(x + dx * 2, y + dy * 2, MZ_T) }
  c.rect(11, 20, 2, 2, "V"); c.px(11, 20, "w"); c.rect(24, 28, 2, 2, "V"); c.px(24, 28, "w"); c.px(3, 38, "V"); c.px(19, 35, "X"); c.px(14, 33, "V")
  mClod(c, 13, 42, 4); mTuft(c, 21); mRock(c, 7, 41)
})

// Mohyla předků: oblá mohyla o stupeň tmavší a modřejší než louka, stinná pravá strana, věnec světlých kamenů u paty, vysoký kámen na temeni, kamenný vchod a kůly s parohy.
const MND_L = "#4c9c58", MND = "#3a8450", MND_D = "#2a6848", MND_R = "#1f5040"
tall("f_m_mound", [shadowBlob(17, 43, 14, 3)], (c) => {
  c.ellipse(15, 41, 12, 13, MND); c.ellipse(11, 38, 7, 8, MND_L); c.rect(0, 42, 30, 4, "_")
  c.poly([19, 29, 23, 32, 26, 37, 27, 41, 21, 41, 21, 34], MND_D); c.px(24, 39, MND_R); c.px(25, 40, MND_R); c.px(22, 36, MND); c.px(8, 33, MND); c.px(12, 31, MND)
  c.hline(3, 41, 25, MND_R); c.hline(4, 40, 3, MND_D); c.hline(22, 40, 5, MND_R)
  // vysoký kámen na temeni
  mSt(c, 13, 30, 4, 11)
  // vchod
  c.rect(12, 34, 6, 8, "k")
  c.rect(9, 34, 3, 8, "u"); c.vline(9, 34, 8, "W"); c.vline(11, 34, 8, "t")
  c.rect(18, 34, 3, 8, "t"); c.vline(18, 34, 8, "u"); c.vline(20, 34, 8, "T")
  c.rect(8, 31, 14, 3, "u"); c.hline(8, 31, 14, "w"); c.hline(8, 33, 14, "T"); c.rect(20, 32, 2, 2, "t"); c.px(8, 31, "_"); c.px(21, 31, "_")
  c.px(14, 40, "a"); c.px(15, 39, "y"); c.px(15, 40, "x"); c.px(16, 40, "a"); c.hline(13, 41, 5, "T")
  // věnec světlých kamenů u paty
  for (const [x, w] of [[1, 3], [5, 3], [22, 2], [25, 3], [28, 2]]) { c.rect(x, 40, w, 3, "W"); c.hline(x, 40, w, "w"); c.px(x + w - 1, 41, "u"); c.hline(x, 42, w, "t") }
  c.rect(6, 37, 2, 2, "W"); c.px(7, 38, "u"); c.rect(23, 37, 2, 2, "u"); c.px(23, 37, "W")
  // kůly s parohy
  for (const x of [3, 25]) {
    c.rect(x, 30, 2, 10, "l"); c.vline(x + 1, 30, 10, "B"); c.hline(x, 33, 2, "r")
    for (const [dx, dy] of [[-1, 29], [-2, 28], [-2, 27], [-3, 26], [-3, 25], [2, 29], [3, 28], [3, 27], [4, 26], [4, 25]]) c.px(x + dx, dy, "L")
    c.px(x - 3, 28, "L"); c.px(x + 4, 28, "L"); c.px(x - 1, 27, "z"); c.px(x + 2, 27, "z"); c.px(x - 3, 24, "z"); c.px(x + 4, 24, "z")
  }
  mTuft(c, 9, 42); mTuft2(c, 19, 42)
})

// Strašák: lidský hastroš na kůlu nad pšenicí, klobouk, vybledlý záplatovaný kabát, sláma z rukávů a vrány.
const COAT_L = "#6f7896", COAT = "#4d5676", COAT_D = "#363d59"
tall("f_m_scarecrow", [shadowBlob(17, 43, 11, 3)], (c) => {
  // záhon s klasy
  c.ellipse(15, 41, 11, 1, "B"); c.hline(5, 40, 20, "b")
  for (let x = 4; x <= 25; x++) { const h = 2 + (x * 7) % 3; c.vline(x, 40 - h, h, x % 2 ? "Y" : "y"); c.px(x, 40 - h, x % 2 ? "y" : "x") }
  // kůl a břevno
  c.rect(14, 22, 2, 20, "b"); c.vline(14, 22, 20, "l"); c.rect(6, 26, 18, 2, "b"); c.hline(6, 26, 18, "l")
  // kabát
  c.poly([11, 25, 18, 25, 20, 35, 9, 35], COAT); c.rect(7, 25, 4, 4, COAT); c.rect(19, 25, 4, 4, COAT)
  c.rect(11, 26, 1, 9, COAT_L); c.hline(7, 25, 4, COAT_L); c.hline(19, 25, 4, COAT_L); c.poly([17, 28, 18, 28, 20, 35, 17, 35], COAT_D); c.hline(7, 28, 4, COAT_D); c.hline(19, 28, 4, COAT_D)
  for (const [x, y] of [[10, 35], [10, 34], [13, 35], [16, 35], [16, 34], [19, 35], [8, 28], [21, 28]]) c.px(x, y, "_")
  c.px(11, 36, COAT); c.px(15, 36, COAT_D); c.px(18, 36, COAT_D); c.px(9, 29, COAT_D); c.px(20, 29, COAT_D)
  c.vline(15, 26, 9, COAT_D); c.px(14, 27, "S"); c.px(14, 31, "S")
  // záplaty
  c.rect(11, 31, 2, 2, "S"); c.px(11, 31, "s"); c.rect(17, 27, 2, 2, "R"); c.px(17, 27, "r")
  // sláma z rukávů a u krku
  for (const [x, y] of [[5, 26], [6, 28], [5, 28], [6, 25], [24, 26], [23, 28], [24, 28], [23, 25]]) c.px(x, y, (x + y) % 2 ? "y" : "x")
  c.px(12, 24, "y"); c.px(17, 24, "y")
  // hlava z pytle
  c.rect(12, 19, 6, 6, "s"); c.vline(12, 19, 6, "z"); c.vline(17, 19, 6, "S"); c.hline(13, 24, 5, "S")
  c.px(13, 21, "k"); c.px(16, 21, "k"); c.px(13, 23, "B"); c.px(14, 23, "B"); c.px(15, 23, "B"); c.px(16, 22, "B")
  // klobouk
  c.rect(12, 15, 6, 3, "B"); c.vline(12, 15, 3, "b"); c.px(12, 15, "_"); c.px(17, 15, "_"); c.rect(9, 18, 12, 1, "B"); c.hline(9, 18, 11, "b"); c.hline(12, 17, 6, "R")
  // vrány
  mCrow(c, 19, 23, 1); mCrow(c, 7, 23, -1)
  mClod(c, 2, 42, 3); mClod(c, 25, 42, 2)
})

// Zvonice v rozvalinách: lidská kamenná věž z kvádrů s ulomeným vrškem, v okně bronzový zvon, praskliny, břečťan a suť.
tall("f_m_belfry", [shadowBlob(17, 43, 12, 3)], (c) => {
  // průčelí a tmavý pravý bok
  c.rect(9, 15, 11, 27, "t"); c.rect(9, 15, 2, 27, "u"); c.rect(20, 17, 3, 25, "T"); c.vline(22, 17, 25, "U")
  // ulomený vršek
  c.poly([9, 15, 9, 12, 11, 11, 12, 13, 14, 14, 15, 15], "t"); c.vline(9, 12, 4, "u"); c.px(10, 12, "u")
  c.poly([15, 14, 23, 14, 23, 20, 21, 18, 19, 17, 17, 16], "_"); c.px(19, 17, "T"); c.px(21, 19, "U")
  // řady kvádrů
  for (const y of [30, 34, 38]) { c.hline(11, y, 9, "T"); c.hline(20, y, 3, "U"); for (let x = 12 + ((y >> 1) % 2) * 3; x < 20; x += 5) c.vline(x, y - 3, 3, "T") }
  c.px(13, 29, "u"); c.px(17, 33, "u"); c.px(12, 37, "u"); c.px(16, 28, "u")
  // zvonové okno
  c.rect(11, 17, 7, 8, "2"); c.px(11, 17, "t"); c.px(17, 17, "t"); c.hline(11, 18, 7, "B")
  c.rect(14, 19, 2, 1, "Y"); c.rect(12, 20, 5, 3, "y"); c.hline(11, 23, 7, "y"); c.vline(12, 20, 3, "x"); c.px(11, 23, "x"); c.vline(16, 20, 3, "Y"); c.px(17, 23, "Y"); c.px(14, 24, "B")
  // římsa
  c.rect(8, 25, 13, 2, "u"); c.hline(8, 25, 13, "W"); c.hline(8, 26, 13, "T"); c.rect(21, 25, 3, 2, "T"); c.hline(21, 26, 3, "U")
  // okno, dveře, praskliny
  c.rect(14, 31, 2, 3, "U"); c.rect(13, 38, 4, 4, "E"); c.hline(14, 37, 2, "E"); c.rect(14, 39, 2, 3, "k")
  mPath(c, [[18, 27], [17, 30], [18, 32], [17, 35]], "U"); mPath(c, [[11, 34], [12, 36], [11, 39]], "U"); c.px(13, 16, "T"); c.px(12, 15, "T")
  // suť a modrošedý stín u země
  c.rect(4, 39, 4, 3, "t"); c.hline(4, 39, 4, "u"); c.px(7, 41, "T"); c.rect(6, 37, 2, 2, "t"); c.px(6, 37, "u"); c.rect(23, 40, 4, 2, "T"); c.hline(23, 40, 3, "t"); c.rect(24, 38, 2, 2, "T"); c.px(24, 38, "t")
  c.hline(3, 42, 24, "U"); c.px(2, 41, "T"); c.px(27, 41, "U")
  // břečťan
  for (const [x, y] of [[21, 39], [20, 36], [21, 33], [20, 30]]) { c.px(x, y, "G"); c.px(x + 1, y - 1, "n"); c.px(x, y - 1, "H") }
  c.px(10, 40, "G"); c.px(10, 38, "n"); c.px(11, 39, "H"); c.px(10, 13, "G")
  mTuft(c, 1); mTuft2(c, 28)
})

// Jantarová síň: lidská sloupová síň z temně oranžového jantaru na tmavém kamenném soklu, zašlá věkem – prasklý štít, ulomený sloup, břečťan; vchod stále září.
const AM_X = "#ffc76e", AM_Y = "#f0983a", AM_A = "#d5632a", AM_D = "#a5401f", AM_E = "#682316"
tall("f_m_amber", [...mGlow(16, 32, 8, "#f0702c"), shadowBlob(17, 43, 12, 3)], (c) => {
  // tmavý kamenný sokl
  c.rect(4, 39, 22, 3, "T"); c.hline(4, 39, 22, "t"); c.rect(23, 40, 3, 2, "U"); c.rect(6, 37, 18, 2, "t"); c.hline(6, 37, 18, "u"); c.rect(21, 38, 3, 1, "T"); c.px(9, 40, "U"); c.px(16, 40, "U")
  // stěna za sloupy a vchod: světlo zevnitř
  c.rect(7, 24, 16, 13, AM_E)
  c.rect(13, 28, 4, 9, AM_Y); c.rect(14, 30, 2, 7, AM_X); c.rect(14, 34, 2, 3, "w")
  // sloupy: jantar prosvítá šikmými odlesky
  for (const x of [7, 10, 18, 21]) { c.rect(x, 24, 2, 13, AM_A); c.vline(x, 24, 13, x < 15 ? AM_Y : AM_A); c.px(x, 26, AM_X); c.px(x + 1, 27, AM_X); c.px(x, 31, AM_X); c.px(x + 1, 32, AM_Y); c.vline(x + 1, 34, 3, AM_D) }
  // ulomený sloup vpravo a jeho kus na soklu
  c.rect(21, 24, 2, 6, AM_E); c.px(21, 29, AM_A); c.px(21, 30, AM_Y); c.rect(24, 37, 3, 2, AM_A); c.hline(24, 37, 2, AM_Y); c.px(26, 38, AM_D)
  // kladí a štít
  c.rect(6, 21, 18, 3, AM_A); c.hline(6, 21, 18, AM_Y); c.hline(6, 23, 18, AM_D); c.rect(22, 22, 2, 1, AM_D); c.px(8, 22, AM_X); c.px(9, 22, AM_Y)
  c.poly([5, 20, 14, 14, 15, 14, 24, 20], AM_A); c.poly([10, 19, 14, 16, 15, 16, 19, 19], AM_D); c.line(5, 20, 14, 14, AM_X); c.line(16, 15, 24, 20, AM_D); c.hline(5, 20, 20, AM_Y); c.px(14, 17, AM_X)
  // prasklina štítem a kladím
  for (const [x, y] of [[18, 16], [18, 17], [19, 18], [19, 19], [20, 20], [20, 21], [19, 22], [20, 23]]) c.px(x, y, AM_E)
  // klenot na hřebeni
  c.px(14, 12, AM_X); c.px(15, 12, AM_Y); c.px(14, 13, AM_Y); c.px(15, 13, AM_A)
  // břečťan
  for (const [x, y] of [[7, 36], [8, 33], [7, 30], [8, 27], [6, 22], [5, 39]]) { c.px(x, y, "G"); c.px(x + 1, y - 1, "n"); c.px(x, y - 1, "H") }
  // jantarový kus u paty
  c.poly([1, 41, 2, 38, 4, 39, 4, 41], AM_A); c.vline(2, 38, 3, AM_X)
  mTuft2(c, 27); mRock(c, 19, 41); c.px(12, 42, "U"); c.px(8, 42, "G")
})

// Rezavý stroj: lidský parní stroj s ležatým kotlem, komínem, velkým ozubeným kolem a pákou, zarostlý břečťanem.
const RUST_L = "#e39552", RUST = "#c36a36", RUST_D = "#8f4828"
tall("f_m_machine", [shadowBlob(17, 43, 13, 3)], (c) => {
  // komín s hlavicí
  c.rect(20, 12, 4, 13, RUST); c.vline(20, 12, 13, RUST_L); c.vline(23, 12, 13, RUST_D); c.rect(19, 9, 6, 3, "T"); c.hline(19, 9, 6, "t"); c.px(19, 11, "_"); c.px(24, 11, "_"); c.hline(20, 17, 4, "T")
  // topeniště pod kotlem
  c.rect(17, 35, 9, 7, "1"); c.vline(17, 35, 7, "t"); c.rect(24, 35, 2, 7, "2"); c.rect(19, 37, 4, 4, "k"); c.px(20, 39, "a"); c.px(21, 39, "y"); c.px(20, 40, "r"); c.px(21, 40, "a")
  // ležatý kotel
  c.rect(7, 24, 20, 12, RUST); c.px(7, 24, "_"); c.px(26, 24, "_"); c.px(26, 35, "_")
  c.rect(8, 24, 18, 2, RUST_L); c.rect(8, 33, 18, 3, RUST_D); c.rect(25, 26, 2, 8, RUST_D)
  for (const x of [19]) { c.vline(x, 24, 12, "T"); c.px(x, 25, "u"); c.px(x, 29, "u"); c.px(x, 33, "u") }
  // parní dóm a tlakoměr
  c.rect(14, 20, 4, 4, RUST); c.hline(14, 20, 4, RUST_L); c.vline(17, 21, 3, RUST_D); c.px(14, 20, "_"); c.px(17, 20, "_"); c.rect(15, 18, 2, 2, "y"); c.px(15, 18, "x")
  c.rect(22, 27, 3, 3, "W"); c.px(23, 28, "k"); c.px(24, 27, "r")
  // velké kolo
  mGear(c, 9, 33, 7, "t", "T", "w"); c.px(5, 29, "u"); c.px(6, 28, "u"); c.px(7, 27, "u"); c.px(8, 27, "u"); c.rect(8, 32, 3, 3, "2"); c.px(9, 33, "u")
  // páka
  c.line(3, 24, 2, 17, "T"); c.rect(1, 15, 2, 2, "r"); c.px(1, 15, "a")
  // břečťan a tráva
  for (const [x, y] of [[24, 34], [25, 30], [22, 22], [23, 18], [22, 14], [20, 26]]) { c.px(x, y, "G"); c.px(x + 1, y - 1, "n"); c.px(x, y - 1, "H") }
  mTuft(c, 4); mClod(c, 13, 42, 3); mTuft2(c, 27); c.px(20, 42, "2")
})

// Staveniště divu: rozestavěná zeď, lešení ze dvou kůlů, jeřáb s kvádrem a klády.
tall("f_m_site", [shadowBlob(17, 43, 12, 3)], (c) => {
  // rozestavěná zeď
  c.rect(7, 34, 16, 8, "u"); c.rect(7, 31, 5, 3, "u"); c.rect(7, 31, 2, 11, "W"); c.rect(20, 34, 3, 8, "t"); c.hline(7, 31, 5, "w"); c.hline(12, 34, 11, "w")
  c.hline(10, 38, 4, "t"); c.vline(12, 38, 3, "t"); c.hline(17, 37, 3, "t"); c.rect(14, 38, 3, 4, "E"); c.hline(14, 37, 3, "T")
  // lešení
  c.rect(4, 18, 2, 24, "l"); c.vline(4, 18, 24, "L"); c.rect(24, 21, 2, 21, "b"); c.vline(24, 21, 21, "l")
  c.line(6, 32, 23, 27, "B")
  c.rect(3, 24, 24, 2, "l"); c.hline(3, 24, 24, "L"); c.hline(3, 25, 24, "b"); for (const x of [4, 5, 24, 25]) c.px(x, 24, "z")
  // jeřáb s kvádrem
  c.line(5, 19, 14, 13, "l", 2); c.line(5, 18, 14, 12, "L"); c.px(4, 17, "z"); c.px(5, 17, "z")
  c.vline(14, 14, 3, "z"); c.rect(11, 17, 7, 5, "u"); c.hline(11, 17, 7, "w"); c.vline(11, 17, 5, "W"); c.rect(16, 18, 2, 4, "t"); c.hline(11, 21, 7, "T")
  // praporek
  c.vline(24, 16, 5, "b"); c.rect(20, 16, 4, 3, "r"); c.px(20, 18, "_"); c.px(23, 16, "a")
  // klády
  for (const [x, y] of [[19, 39], [23, 39], [21, 36]]) { c.rect(x, y, 4, 3, "L"); c.rect(x + 3, y, 1, 3, "b"); c.px(x + 1, y + 1, "b"); c.hline(x, y + 2, 4, "l") }
  mClod(c, 1, 42, 3); mRock(c, 10, 41); mTuft(c, 27)
})

// ---- ikony divů do nabídky stavby (18×18, obrys přidá `bicon`); zmenšené podoby obrázků z mapy
bicon("b_dam", (c) => {
  c.rect(0, 2, 18, 6, "I"); c.hline(0, 2, 18, "v"); c.hline(2, 4, 4, "w"); c.hline(8, 5, 3, "v"); c.hline(0, 7, 18, "i")
  c.ellipse(14, 6, 3, 5, "b"); c.vline(11, 4, 4, "l"); c.px(12, 2, "l"); c.rect(16, 3, 1, 5, "B"); c.rect(13, 5, 2, 3, "k"); c.line(12, 4, 14, 2, "L")
  for (let r = 0; r < 3; r++) { const y = 8 + r * 3; c.rect(0, y, 18, 3, "l"); c.hline(0, y, 18, "L"); c.hline(0, y + 2, 18, "B"); for (let x = 2 + r * 4; x < 18; x += 7) { c.vline(x, y, 2, "E"); c.px(x + 1, y, "w") } }
  c.rect(13, 8, 5, 9, "."); for (let y = 8; y < 17; y++) for (let x = 13; x < 18; x++) { const k = c.key(x, y); c.px(x, y, k === "L" ? "l" : k === "l" ? "b" : k === "B" ? "E" : k) }
  c.line(3, 7, 2, 4, "l"); c.line(5, 7, 6, 5, "b")
  c.rect(7, 7, 3, 11, "I"); c.vline(7, 7, 11, "w"); c.vline(9, 7, 11, "i"); c.hline(5, 17, 7, "w")
})
bicon("b_anthill", (c) => {
  c.poly([0, 17, 3, 10, 7, 3, 9, 1, 11, 3, 14, 10, 17, 17], "b"); c.poly([0, 17, 3, 10, 7, 3, 9, 1, 8, 6, 6, 12, 5, 17], "l"); c.poly([11, 3, 14, 10, 17, 17, 13, 17, 12, 9], "B")
  for (const [x, y] of [[4, 11], [7, 6], [2, 15], [9, 10], [6, 14]]) { c.px(x, y, "L"); c.px(x + 1, y - 1, "L") }
  for (const [x, y] of [[13, 12], [11, 6], [14, 15]]) c.px(x, y, "E")
  for (const [x, y] of [[7, 8], [10, 13], [5, 15], [11, 9]]) { c.rect(x, y, 2, 2, "k"); c.hline(x, y - 1, 2, "L") }
  for (const [x, y] of [[2, 13], [4, 9], [8, 12], [13, 14], [15, 16], [8, 16]]) c.px(x, y, "k")
  c.line(9, 1, 7, 0, "B"); c.px(11, 0, "G"); c.px(10, 1, "g")
})
bicon("b_honey", (c) => {
  c.rect(3, 15, 12, 3, "b"); c.hline(3, 15, 12, "l"); c.rect(13, 16, 2, 2, "B")
  const tiers = [[1, 2], [3, 4], [6, 6], [9, 7], [12, 7]]
  tiers.forEach(([y, hw], i) => {
    const y1 = i + 1 < tiers.length ? tiers[i + 1][0] : 15, x = 9 - hw, w = hw * 2
    c.rect(x, y, w, y1 - y, HON); c.hline(x + 1, y, w - 2, HON_L); c.px(x, y, "_"); c.px(x + w - 1, y, "_"); c.vline(x, y + 1, y1 - y - 1, HON_L); c.rect(x + w - 2, y + 1, 2, y1 - y - 1, HON_D); c.hline(x + 1, y1 - 1, w - 1, HON_D)
  })
  c.rect(7, 11, 4, 4, AMB_E); c.rect(8, 10, 2, 1, AMB_E); c.vline(8, 11, 3, HON_L); c.vline(10, 11, 2, HON_C)
  for (const [x, y] of [[6, 4], [5, 7], [11, 7], [4, 10]]) c.px(x, y, HON_C)
  c.vline(5, 15, 2, HON); c.px(5, 17, HON_L); c.px(16, 4, "y"); c.px(17, 4, "E"); c.px(16, 3, "w")
})
bicon("b_burrow", (c) => {
  c.ellipse(8, 17, 8, 15, "#5c4034"); c.ellipse(4, 12, 2, 5, "#7f5e4a"); c.rect(13, 9, 3, 9, "#3f2a24"); c.ellipse(8, 3, 3, 1, "G"); c.px(7, 2, "n")
  c.rect(5, 7, 6, 11, "k"); c.rect(6, 6, 4, 1, "k")
  c.rect(3, 6, 2, 12, "l"); c.vline(3, 6, 12, "L"); c.rect(11, 6, 2, 12, "b"); c.vline(12, 6, 12, "B"); c.rect(2, 4, 12, 2, "L"); c.hline(2, 5, 12, "l")
  c.rect(9, 7, 2, 3, "y"); c.px(9, 8, "w")
  c.rect(6, 12, 4, 3, "2"); c.px(6, 12, "w"); c.px(9, 12, "w"); c.hline(7, 14, 2, "f"); c.rect(5, 16, 2, 2, "f"); c.rect(9, 16, 2, 2, "f"); c.px(5, 17, "w"); c.px(10, 17, "w")
  c.ellipse(15, 17, 3, 4, DIRT); c.px(13, 15, DIRT_L); c.px(14, 14, DIRT_L); c.px(17, 16, DIRT_D); c.px(17, 17, DIRT_D)
})
bicon("b_vault", (c) => {
  c.rect(2, 7, 14, 11, "#93877b"); c.rect(2, 7, 3, 11, "#b8ab9a"); c.rect(13, 7, 3, 11, "#6a5f59"); c.px(1, 17, "#b8ab9a"); c.px(16, 17, "#6a5f59")
  c.ellipse(9, 7, 7, 1, "z"); c.hline(5, 7, 8, "s")
  c.rect(4, 4, 10, 3, "E"); mNut(c, 3, 3, 0); mNut(c, 7, 0, 1); mNut(c, 11, 2, 0); mNut(c, 7, 4, 0); mNut(c, 13, 5, 1)
  c.circ(9, 13, 4, "T"); c.circ(9, 13, 3, "L"); c.vline(7, 11, 5, "l"); c.vline(11, 11, 5, "l"); c.rect(8, 12, 2, 2, "u"); c.px(8, 12, "w"); c.px(9, 13, "k")
  mNut(c, 0, 14, 1); mNut(c, 15, 14, 0)
})
bicon("b_owlnest", (c) => {
  c.ellipse(9, 15, 9, 3, "B"); c.ellipse(9, 14, 8, 2, "b"); c.line(1, 13, 6, 16, "L"); c.line(9, 16, 15, 13, "L"); c.line(4, 16, 10, 17, "E"); c.line(12, 15, 17, 16, "l")
  c.ellipse(9, 10, 4, 4, "b"); c.rect(5, 9, 1, 4, "B"); c.rect(13, 9, 1, 4, "B"); c.rect(8, 10, 3, 3, "l"); c.px(9, 11, "b")
  c.ellipse(9, 5, 6, 4, "b"); c.hline(5, 1, 9, OWL_D); c.hline(4, 2, 11, OWL_D)
  c.rect(2, 0, 2, 3, OWL_D); c.rect(14, 0, 2, 3, OWL_D); c.px(3, 0, "_"); c.px(14, 0, "_"); c.px(4, 1, OWL_D); c.px(13, 1, OWL_D)
  c.circ(6, 5, 2, "L"); c.circ(12, 5, 2, "L"); c.rect(5, 4, 3, 3, "y"); c.rect(11, 4, 3, 3, "y"); c.px(5, 4, "x"); c.px(11, 4, "x"); c.rect(6, 5, 2, 2, "k"); c.rect(11, 5, 2, 2, "k")
  c.px(9, 3, OWL_D); c.px(8, 2, OWL_D); c.px(10, 2, OWL_D); c.px(9, 6, "a"); c.px(9, 7, "Y")
})
bicon("b_circle", (c) => {
  c.circ(10, 5, 5, "7"); c.circ(10, 5, 4, MOON); c.px(8, 3, MOON_D); c.px(9, 3, MOON_D); c.px(12, 5, MOON_D); c.px(9, 7, MOON_D); c.px(12, 2, MOON_D)
  mSt(c, 7, 13, 3, 7); c.px(8, 8, "v")
  mSt(c, 1, 18, 4, 8); mSt(c, 13, 18, 4, 9); c.rect(7, 16, 4, 2, "t"); c.hline(7, 16, 3, "u")
})
bicon("b_roots", (c) => {
  for (const p of [[[9, 10], [3, 4], [1, 2]], [[9, 10], [7, 2], [6, 0]], [[9, 10], [12, 2], [13, 0]], [[9, 10], [15, 5], [17, 3]], [[9, 10], [1, 9], [0, 8]], [[9, 10], [17, 10], [17, 9]]]) mRootC(c, p, 3, RT_D, MRT, RT_L)
  c.circ(9, 10, 7, RT_L); c.circ(9, 10, 6, "s"); mRing(c, 9, 10, 4, "Z"); mRing(c, 9, 10, 2, "v"); c.px(9, 10, "B"); mRing(c, 9, 10, 4, "v", 36, 46); mRing(c, 9, 10, 6, "z", 32, 48)
  for (const [x, y] of [[3, 4], [7, 2], [12, 2], [15, 5]]) c.px(x, y, "v")
  c.rect(2, 16, 14, 2, DIRT); c.hline(3, 16, 6, DIRT_L); c.px(15, 17, DIRT_D)
})
bicon("b_beacon", (c) => {
  c.poly([4, 17, 5, 13, 12, 13, 13, 17], "t"); c.vline(5, 13, 5, "u"); c.px(4, 17, "u"); c.rect(11, 13, 2, 5, "T"); c.px(13, 17, "T"); c.hline(6, 15, 5, "T"); c.rect(8, 16, 2, 2, "E")
  for (let y = 9; y < 13; y++) for (let x = 6; x < 12; x++) c.px(x, y, (x + y) % 2 ? "l" : "b"); c.vline(6, 9, 4, "L"); c.vline(11, 9, 4, "B")
  c.rect(4, 7, 10, 2, "b"); c.hline(4, 7, 10, "l")
  c.rect(5, 2, 8, 5, JAR); c.vline(6, 3, 4, JAR_L); c.vline(12, 2, 5, JAR_D); for (const [x, y] of [[8, 3], [10, 5], [7, 5], [11, 3]]) { c.px(x, y, "w"); c.px(x + 1, y + 1, "2") }
  c.poly([4, 2, 7, 0, 10, 0, 13, 2], "S"); c.hline(4, 2, 10, "Z"); c.px(7, 0, "z"); c.px(5, 1, "z")
  c.px(1, 4, "#c8ff5a"); c.px(16, 6, "#c8ff5a"); c.px(16, 1, JAR_L); c.px(2, 9, JAR_L); c.px(0, 1, "#c8ff5a")
})
bicon("b_icecave", (c) => {
  c.poly([0, 17, 2, 9, 5, 4, 7, 0, 9, 3, 11, 1, 14, 6, 16, 11, 17, 17], "c"); c.poly([0, 17, 2, 9, 5, 4, 7, 0, 8, 5, 5, 11, 4, 17], "v"); c.poly([11, 1, 14, 6, 16, 11, 17, 17, 14, 17, 13, 8], "C")
  c.poly([5, 4, 7, 0, 9, 3, 7, 6], "w"); c.line(2, 9, 5, 4, "w"); c.line(11, 1, 14, 6, "w"); c.px(10, 2, "w")
  c.poly([4, 17, 4, 11, 6, 8, 9, 7, 12, 9, 13, 17], "D"); c.poly([6, 17, 6, 12, 9, 9, 11, 12, 11, 17], "k")
  for (const [x, y, h] of [[5, 9, 4], [7, 8, 6], [9, 7, 3], [11, 8, 5]]) { c.vline(x, y, h, "w"); c.px(x, y + h, "v"); c.px(x + 1, y, "v") }
  c.rect(0, 14, 4, 4, "I"); c.rect(0, 14, 4, 1, "w"); c.vline(0, 14, 4, "v"); c.px(3, 16, "i"); c.px(3, 17, "i")
})
bicon("b_mazeroot", (c) => {
  const A = [[2, 17], [2, 10], [5, 5], [9, 3], [13, 5], [16, 10], [16, 17]], B = [[7, 17], [7, 14], [9, 12], [11, 14], [11, 17]], C = [[0, 15], [5, 11], [10, 9], [15, 4], [16, 1]]
  // světlý lem, aby byl uzel vidět na tmavém panelu
  for (const p of [A, B, C]) mPath(c, p, MZ_T, 3)
  for (const p of [A, C]) mPath(c, p, "b", 2); mPath(c, B, "b", 1); mPath(c, [[13, 5], [16, 10], [16, 14]], "b", 2)
  mTint(c, { b: MZ }); mPath(c, [[3, 9], [5, 5], [9, 3]], MZ_L); mPath(c, [[16, 11], [16, 17]], MZ_D); mPath(c, [[1, 15], [5, 12]], MZ_L)
  c.rect(8, 5, 2, 2, "V"); c.px(8, 5, "w"); c.px(13, 11, "V"); c.px(4, 15, "V")
})
bicon("b_mound", (c) => {
  c.ellipse(9, 17, 7, 10, MND); c.ellipse(7, 14, 3, 5, MND_L); c.rect(12, 10, 3, 8, MND_D); c.px(15, 13, MND_D)
  mSt(c, 8, 9, 3, 7)
  c.rect(7, 13, 4, 5, "k"); c.rect(5, 12, 2, 6, "u"); c.vline(5, 12, 6, "W"); c.rect(11, 12, 2, 6, "t"); c.vline(12, 12, 6, "T")
  c.rect(4, 10, 10, 2, "u"); c.hline(4, 10, 10, "w"); c.hline(4, 11, 10, "T"); c.px(9, 16, "y"); c.px(8, 17, "a"); c.px(9, 17, "x")
  for (const x of [0, 3, 13, 16]) { c.rect(x, 16, 2, 2, "W"); c.px(x + 1, 17, "u") }
  for (const x of [1, 15]) { c.rect(x, 8, 2, 8, "l"); c.vline(x + 1, 8, 8, "B"); for (const [dx, dy] of [[-1, 7], [-1, 6], [2, 7], [2, 6], [-1, 4], [2, 4]]) c.px(x + dx, dy, "L"); c.px(x - 1, 5, "z"); c.px(x + 2, 5, "z") }
})
bicon("b_scarecrow", (c) => {
  c.rect(8, 6, 2, 12, "b"); c.rect(0, 11, 18, 2, "b"); c.hline(0, 11, 18, "l")
  c.poly([4, 10, 13, 10, 15, 17, 2, 17], COAT); c.poly([4, 10, 6, 10, 4, 17, 2, 17], COAT_L); c.poly([12, 10, 13, 10, 15, 17, 13, 17], COAT_D); c.rect(1, 10, 4, 4, COAT); c.hline(1, 10, 4, COAT_L); c.rect(13, 10, 4, 4, COAT_D); c.hline(13, 10, 4, COAT)
  c.vline(8, 11, 7, COAT_D); c.vline(9, 11, 7, COAT_D); c.rect(5, 14, 2, 2, "r"); c.px(7, 13, "y"); c.px(3, 17, "_"); c.px(7, 17, "_"); c.px(11, 17, "_")
  c.px(0, 10, "y"); c.px(0, 12, "x"); c.px(0, 13, "y"); c.px(17, 10, "y"); c.px(17, 12, "x"); c.px(17, 13, "y")
  c.rect(6, 4, 6, 6, "s"); c.vline(6, 4, 6, "z"); c.vline(11, 4, 6, "S"); c.px(7, 6, "k"); c.px(10, 6, "k"); c.px(7, 8, "k"); c.px(8, 8, "B"); c.px(9, 8, "k"); c.px(10, 8, "B")
  c.rect(6, 0, 6, 4, "B"); c.vline(6, 0, 4, "b"); c.rect(3, 3, 12, 2, "B"); c.hline(3, 3, 11, "b"); c.hline(6, 2, 6, "r")
})
bicon("b_belfry", (c) => {
  c.rect(2, 3, 14, 15, "u"); c.rect(2, 3, 2, 15, "W"); c.rect(13, 3, 3, 15, "t"); c.poly([2, 3, 2, 0, 5, 0, 7, 2, 9, 3], "u"); c.vline(2, 0, 3, "w"); c.poly([11, 2, 16, 2, 16, 6, 14, 5, 13, 3], "_")
  c.rect(5, 5, 8, 11, "U"); c.rect(6, 4, 6, 1, "U"); c.rect(6, 6, 6, 10, "2")
  c.hline(4, 5, 10, "b"); c.hline(4, 6, 10, "B")
  c.rect(8, 7, 2, 1, "Y"); c.rect(7, 8, 4, 5, "y"); c.hline(6, 13, 6, "y"); c.vline(7, 8, 5, "x"); c.px(6, 13, "x"); c.vline(10, 8, 5, "Y"); c.px(11, 13, "Y"); c.px(9, 10, "a"); c.rect(8, 14, 2, 2, "B"); c.px(9, 15, "E")
  c.hline(2, 16, 14, "w"); c.hline(2, 17, 14, "t"); c.px(3, 9, "t"); c.px(14, 11, "T"); c.px(3, 13, "t"); c.px(15, 8, "G"); c.px(14, 9, "g"); c.px(15, 12, "G"); c.px(14, 14, "H")
})
bicon("b_amber", (c) => {
  c.rect(0, 15, 18, 3, "T"); c.hline(0, 15, 18, "t"); c.rect(2, 7, 14, 8, AM_E)
  c.rect(8, 9, 2, 6, AM_Y); c.vline(8, 10, 5, AM_X); c.px(8, 13, "w"); c.px(8, 14, "w")
  for (const x of [2, 5, 11, 14]) { c.rect(x, 7, 2, 8, AM_A); c.vline(x, 7, 8, x < 9 ? AM_Y : AM_A); c.px(x, 9, AM_X); c.px(x + 1, 10, AM_X); if (x > 9) c.vline(x + 1, 11, 4, AM_D) }
  c.rect(14, 7, 2, 3, AM_E); c.px(14, 10, AM_Y)
  c.rect(1, 5, 16, 2, AM_A); c.hline(1, 5, 16, AM_Y); c.hline(1, 6, 16, AM_D)
  c.poly([1, 4, 8, 0, 9, 0, 16, 4], AM_A); c.line(1, 4, 8, 0, AM_X); c.line(10, 1, 16, 4, AM_D); c.px(8, 2, AM_X); c.px(12, 3, AM_E); c.px(12, 4, AM_E); c.px(13, 5, AM_E)
  c.px(2, 13, "G"); c.px(3, 11, "n"); c.px(2, 9, "G")
})
bicon("b_machine", (c) => {
  c.rect(12, 1, 4, 9, RUST); c.vline(12, 1, 9, RUST_L); c.vline(15, 1, 9, RUST_D); c.rect(11, 0, 6, 2, "T"); c.hline(11, 0, 6, "t"); c.hline(12, 5, 4, "T")
  c.rect(7, 9, 11, 7, RUST); c.hline(8, 9, 9, RUST_L); c.hline(8, 10, 9, RUST_L); c.rect(7, 14, 11, 2, RUST_D); c.px(17, 9, "_"); c.rect(13, 16, 5, 2, "1"); c.px(15, 16, "a")
  mGear(c, 6, 11, 5, "t", "T", "w"); c.rect(5, 10, 3, 3, "2"); c.px(6, 11, "u"); c.px(3, 8, "u"); c.px(4, 7, "u")
})
