// Art for the hex 4X game. Split by family; shared palette + helpers live here.
pal({
  k: "#1a1426",
  // greens
  h: "#8ed65a", m: "#6cc24c", g: "#62b846", n: "#57ad43", G: "#3f9440", H: "#2a6f3c", J: "#1c4a34",
  // plains
  q: "#e6dc78", p: "#c9c458", j: "#bcb84e", P: "#9fa644", Q: "#7c8a3a",
  // sand
  z: "#f8e6a4", s: "#ecca78", S: "#d9ad5c", Z: "#b07f42",
  // hills
  A: "#b4c95a", e: "#93ad48", K: "#6f8a40",
  // wood / earth
  L: "#e2b77c", l: "#bd8752", b: "#8c5a36", B: "#5f3a26", E: "#3e2520",
  // stone / metal / snow
  w: "#f7f5ee", W: "#cdd6e6", u: "#b3bac9", t: "#8a90a2", T: "#5c6278", U: "#3c4058",
  // water
  I: "#6aa8e8", i: "#3d7bd0", o: "#2c5fb4", O: "#214896",
  v: "#9aeae2", c: "#4cc0cc", C: "#339fbe",
  "7": "#1a3a80",
  // warm
  x: "#fff0a0", y: "#f2c230", Y: "#b8791e", a: "#f08a2c", r: "#d6453d", R: "#8a2433",
  // skin
  f: "#eeb184", F: "#bd7a54",
  // blue / purple / barbarian grey
  d: "#3aa0d8", D: "#235a94", V: "#a05ad6", X: "#5f2f94",
  "1": "#5a5a66", "2": "#2c2c36",
  // nation placeholders (always swapped)
  N: "#ff00ff", M: "#a000a0",
  // srst zvířecích jednotek (vždy se přebarvuje podle druhu)
  "$": "#00ffff", "!": "#00a0a0",
})
ramps("kJHGngmh", "kQPjpq", "kZSsz", "kKeA", "kEBblL", "kUTtuWw", "kOoiI", "kCcv", "kRra", "kYyx",
  "kFf", "kDd", "kXV", "k21", "kMN", "k!$")

// Jednotky a města se kreslí JEN JEDNOU se zástupnými barvami N/M; barvy národů dosazuje až hra
// (src/view/nationArt.ts podle NATIONS v src/game/data.ts). Tahle tabulka slouží jen náhledům v demo.px.js.
const PREVIEW_NATIONS = {
  aur: { N: "#f2c230", M: "#b8791e" },
  khar: { N: "#d6453d", M: "#8a2433" },
  thal: { N: "#3aa0d8", M: "#235a94" },
  sylv: { N: "#a05ad6", M: "#5f2f94" },
  barb: { N: "#5a5a66", M: "#2c2c36" },
}

// ---- hex geometry
const inHex = (x, y) => { const h = y < 8 ? 1 + 2 * y : y > 23 ? 1 + 2 * (31 - y) : 16; return x >= 16 - h && x < 16 + h }
const inHexT = (x, y) => inHex(x, y - 16)            // footprint of a 32x48 tall tile
const SQ5 = Math.sqrt(5)
// outward normals + apothems of the 6 edges: 0=E 1=SE 2=SW 3=W 4=NW 5=NE
const EDGES = [[1, 0, 16], [1 / SQ5, 2 / SQ5, 32 / SQ5], [-1 / SQ5, 2 / SQ5, 32 / SQ5],
  [-1, 0, 16], [-1 / SQ5, -2 / SQ5, 32 / SQ5], [1 / SQ5, -2 / SQ5, 32 / SQ5]]
// distance of pixel centre from edge i (positive inside)
const edgeDist = (i, x, y) => EDGES[i][2] - ((x + 0.5 - 16) * EDGES[i][0] + (y + 0.5 - 16) * EDGES[i][1])
const hexDist = (x, y) => Math.min(...EDGES.map((_, i) => edgeDist(i, x, y)))
// coordinate along edge i (for wavy bands)
const edgeAlong = (i, x, y) => (x - 16) * -EDGES[i][1] + (y - 16) * EDGES[i][0]
const hexFill = (key, pred = inHex) => (c) => { for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (pred(x, y)) c.px(x, y, key) }

const SHADOW = "#1a142650"
// Tall 32x48 overlay: outlined object (drawn on a 30x46 canvas) over an optional soft ground shadow.
const tall = (name, shadow, ...items) => {
  sprite("_o_" + name, { w: 30, h: 46, outline: "k" }, ...items)
  sprite(name, { w: 32, h: 48 }, ...(shadow || []), stamp("_o_" + name, 0, 0))
}

// ---- převod kresby 1× na jemnou 2× (jednotky, suroviny, zvěř)
// 1. zvětšení s vyhlazením šikmých hran (Scale2x): schody po dvou bodech se změní na plynulou šikminu;
// 2. světlo a stín: bod na horním nebo levém okraji materiálu zesvětlí o stupeň, na dolním nebo pravém ztmavne
//    (světlo zleva shora jako všude jinde), takže plochy dostanou objem, který se do 20 bodů nevešel;
// 3. obrys přidá až sprite a je poloviční.
const HD_RAMPS = ["kJHGngmh", "kQPjpq", "kZSsz", "kKeA", "kEBblL", "kUTtuWw", "kOoiI", "kCcv", "kRra", "kYyx", "kFf", "kDd", "kXV", "k21", "kMN", "k!$"]
const hdLighter = (k) => { for (const r of HD_RAMPS) { const i = r.indexOf(k); if (i > 0 && i < r.length - 1) return r[i + 1] } return k }
const hdDarker = (k) => { for (const r of HD_RAMPS) { const i = r.indexOf(k); if (i > 1) return r[i - 1] } return k }
const hdSame = (a, b) => a === b || HD_RAMPS.some((r) => r.indexOf(a) > 0 && r.indexOf(b) > 0)
const hdGrid = (g, w, h) => {
  const src = g.trim().split("\n").map((r) => r.trim().padEnd(w, "."))
  while (src.length < h) src.push(".".repeat(w))
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? "." : src[y][x])
  const big = []
  for (let y = 0; y < h; y++) {
    const r1 = [], r2 = []
    for (let x = 0; x < w; x++) {
      const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1)
      r1.push(C === A && C !== D && A !== B ? A : P, A === B && A !== C && B !== D ? B : P)
      r2.push(D === C && D !== B && C !== A ? C : P, B === D && B !== A && D !== C ? D : P)
    }
    big.push(r1, r2)
  }
  const bat = (x, y) => (x < 0 || y < 0 || x >= w * 2 || y >= h * 2 ? "." : big[y][x])
  const out = big.map((r) => r.slice())
  for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) {
    const K = big[y][x]
    // obrysové čáry, oči a tmavší barva národa zůstávají; světlejší barva národa umí jen ztmavnout (přebarvuje se)
    if (K === "." || K === "k" || K === "M") continue
    const up = bat(x, y - 1), left = bat(x - 1, y), down = bat(x, y + 1), right = bat(x + 1, y)
    const open = (n) => n === "." || !hdSame(n, K)
    const lit = open(up) || open(left), dark = open(down) || open(right)
    if (lit && !dark && down === K && right === K && K !== "N") out[y][x] = hdLighter(K)
    else if (dark && !lit && up === K && left === K) out[y][x] = hdDarker(K)
  }
  // Oko: tmavý čtvereček 2 × 2 obklopený kůží (ze zvětšeného jediného bodu) se zjemní na bělmo a zornici se stínem pod ním.
  const skin = (v) => v === "f" || v === "F"
  for (let y = 1; y < h * 2 - 2; y++) for (let x = 1; x < w * 2 - 2; x++) {
    if (out[y][x] !== "k" || out[y][x + 1] !== "k" || out[y + 1][x] !== "k" || out[y + 1][x + 1] !== "k") continue
    const ring = [out[y - 1][x], out[y - 1][x + 1], out[y + 2][x], out[y + 2][x + 1], out[y][x - 1], out[y + 1][x - 1], out[y][x + 2], out[y + 1][x + 2]]
    if (ring.filter(skin).length < 6) continue
    out[y][x] = "w"; out[y + 1][x] = "f"; out[y + 1][x + 1] = "F"
  }
  return out.map((r) => r.join("")).join("\n")
}
// Dvojice: původní sprite a jeho jemná podoba se jménem `hdName`.
const hdPair = (name, hdName, opts, g) => {
  sprite(name, opts, g)
  sprite(hdName, { ...opts, w: opts.w * 2, h: opts.h * 2 }, hdGrid(g, opts.w, opts.h))
}

include("hory.px.js")
include("terrain.px.js")
include("blend.px.js")
include("features.px.js")
include("cities.px.js")
include("kin.px.js")
include("hd.px.js")
include("overlays.px.js")
include("roles.px.js")
include("units.px.js")
include("ui.px.js")
include("oak.px.js")
include("marvels.px.js")
include("diplo.px.js")
include("emblems.px.js")
include("kinhd.px.js")
include("hd2.px.js")
include("beasts.px.js")
include("heads.px.js")
include("title.px.js")
include("logo.px.js")
include("intro.px.js")
include("demo.px.js")

sheet("atlas", ["t_*", "blend_*", "soft_*", "d_*", "f_*", "fh_*", "tr_*", "trh_*", "ih_*", "i_*", "city_*", "kcity_*", "wkcity_*", "h2_kcity_*", "r_*", "hex_*", "border_*", "road_*", "river_*", "riverh_*", "mark_worked*", "ic_tip", "tool_*", "fog", "path_dot", "mk_*", "role_*", "an_*", "anh_*", "rh_*", "u_*", "fx_*", "h2_*"], { pad: 2 })
// List tu vychází velký a řídký (pxl skládá po řadách v pořadí kreseb); do hry ho přeskládá scripts/copy-art.mjs.
