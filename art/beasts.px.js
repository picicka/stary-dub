// ---------------------------------------------------------------- zvířecí svět: portréty vůdců (p_b_<národ>)
// Hlavy se nemalují z plošek: každá je prostorové těleso poskládané z elipsoidů a zúžených válců (vzdálenostní funkce),
// které se nasvítí zleva shora, vrhá stín samo na sebe a převede do pár odstínů s rozptylem. Výraz je klidný a důstojný:
// oči otevřené, tlamy zavřené, na sobě šperky a odznaky rodu místo zbraní. Stejné těleso se kreslí dvakrát – 48×48 a v jemné grafice 96×96 (h2_p_b_<národ>,
// do složky ui2 ho kopíruje scripts/copy-art.mjs), takže jemná podoba není jen zvětšená.
// Osy: x doprava, y nahoru, z k divákovi; hlava má poloměr zhruba 0,7. Hlava se kloní (pitch) a otáčí (yaw) sama, tělo stojí.
const V = {
  len: (x, y, z) => Math.sqrt(x * x + y * y + z * z),
  smin: (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 },
}
// elipsoid (přibližná vzdálenost) a zúžený válec se zaoblenými konci; vrací funkci bodu
const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const ax = (x - cx) / rx, ay = (y - cy) / ry, az = (z - cz) / rz
  const k0 = V.len(ax, ay, az), k1 = V.len(ax / rx, ay / ry, az / rz)
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1
}
const cone = (ax, ay, az, bx, by, bz, r1, r2) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, dd = dx * dx + dy * dy + dz * dz
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az
    const h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / dd))
    return V.len(px - dx * h, py - dy * h, pz - dz * h) - (r1 + (r2 - r1) * h)
  }
}
// obě strany hlavy naráz
const both = (f) => (x, y, z) => f(Math.abs(x), y, z)
// prstenec kolem svislé osy (obruče, obojky, koruny): poloměry rx, rz, výška h, tloušťka t
const band = (cy, rx, rz, h, t, cz = 0) => (x, y, z) => {
  const q = Math.sqrt((x / rx) ** 2 + ((z - cz) / rz) ** 2)
  const d = Math.abs(q - 1) * Math.min(rx, rz) - t
  return Math.max(d, Math.abs(y - cy) - h) * 0.8
}
const turn = (f, yaw, pitch, cx = 0, cy = 0, cz = 0) => {
  const cyw = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
  return (x, y, z) => {
    x -= cx; y -= cy; z -= cz
    const x1 = cyw * x - sy * z, z1 = sy * x + cyw * z
    const y2 = cp * y - sp * z1, z2 = sp * y + cp * z1
    return f(x1, y2, z2)
  }
}
// hladký šum a šum protažený od čenichu dozadu (kresba srsti)
const hash3 = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 }
const vnoise = (x, y, z) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = x - xi, v = y - yi, w = z - zi
  const f = (t) => t * t * (3 - 2 * t), a = f(u), b = f(v), c = f(w), L = (p, q, t) => p + (q - p) * t
  return L(L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), a), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), a), b),
    L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), a), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), a), b), c)
}
const furNoise = (x, y, z) => { const a = Math.atan2(y + 0.2, x), r = Math.sqrt(x * x + (y + 0.2) ** 2); return vnoise(Math.cos(a) * 9 + 20, Math.sin(a) * 9 + 20, (r - z * 0.6) * 3.2) }
// barvy materiálů od stínu po světlo (stíny do chladna, světla do tepla)
const MAT = {
  nose: ["#07060c", "#120f1a", "#1c1826", "#2c2838", "#4a4658", "#8a889c"],
  eye: ["#07060c", "#07060c", "#120f1a", "#1c1826", "#2c2838", "#3a3648"],
  maw: ["#12060c", "#1e0a12", "#34101a", "#541a24", "#7a2a30", "#a04440"],
  fang: ["#5a4c4c", "#867560", "#b5a383", "#dccfaa", "#f2ead0", "#fffbf0"],
  scar: ["#3c1a20", "#5c2a2c", "#84443e", "#aa6656", "#c88a74", "#dca890"],
  iron: ["#0e1018", "#1e2230", "#363c50", "#5a627a", "#8e98ae", "#dde6f2"],
  gold: ["#241008", "#4c2610", "#8a5016", "#c4841e", "#eebc3c", "#fff0a0"],
  stone: ["#22232e", "#3c3e4c", "#62646f", "#8e8f92", "#bbbab2", "#eceade"],
  wood: ["#1c0e0c", "#381d16", "#5f3524", "#8c5a36", "#bd8752", "#e8c48c"],
  bone: ["#34302e", "#5c544a", "#8c8068", "#b8ac8a", "#dcd2b0", "#f8f2da"],
  leather: ["#140b0c", "#281614", "#44261c", "#67402a", "#8f6040", "#b88a5c"],
  horn: ["#0c0a0e", "#1a161a", "#2e2626", "#4a3c34", "#70604e", "#a0907a"],
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const KEY = (() => { const v = [-0.62, 0.66, 0.5], l = V.len(...v); return v.map((a) => a / l) })()
const RIM = (() => { const v = [0.86, 0.3, -0.42], l = V.len(...v); return v.map((a) => a / l) })()

/**
 * Vykreslí portrét. `o.head` / `o.body` = seznamy těles [vzdálenost, materiál nebo funkce (x, y, z) → materiál, drsnost srsti, vyhlazení].
 * Sousední tělesa se stejným vyhlazením > 0 se slévají do jedné plochy. `o.mats` = barvy druhu, `o.bg(x, y)` = pozadí.
 */
const beastPortrait = (c, o) => {
  const N = c.w, mats = { ...MAT, ...o.mats }, yaw = o.yaw ?? 0.42, pitch = o.pitch ?? 0.16, hy = o.hy ?? 0.2
  const mk = (list, head) => list.map(([f, m, fur = 0, k = 0]) => ({ f: head ? turn(f, yaw, pitch, o.hx ?? 0, hy, 0) : f, m, fur, k, head }))
  const fine = N > 60
  const prims = [...mk(o.body, false), ...mk(o.head(fine ? 1 : 1.18), true)]
  const T = turn((x, y, z) => [x, y, z], yaw, pitch, o.hx ?? 0, hy, 0)
  // srst se přidává jen u povrchu, dál od něj by zbytečně zdržovala
  let hit = null
  const scene = (x, y, z, want) => {
    let d = 1e9, best = null, bd = 1e9
    for (const group of [false, true]) {
      let g = 1e9, gb = null, gd = 1e9
      for (const p of prims) {
        if (p.head !== group || !p.k) continue
        const v = p.f(x, y, z)
        g = g > 1e8 ? v : V.smin(g, v, p.k)
        if (v < gd) { gd = v; gb = p }
      }
      if (gb) {
        if (gb.fur && g < 0.12) { const q = group ? T(x, y, z) : [x, y + 0.9, z]; g -= (group ? furNoise(q[0], q[1], q[2]) : vnoise(q[0] * 11, q[1] * 4.5, q[2] * 6)) * gb.fur - gb.fur * 0.5 }
        if (g < d) { d = g; best = gb; bd = g }
      }
    }
    for (const p of prims) { if (p.k) continue; const v = p.f(x, y, z); if (v < d) { d = v; best = p } }
    if (want) hit = best
    return d
  }
  const depth = new Float32Array(N * N).fill(-9), idx = [], ids = []
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const x = (px + 0.5) / N * 3 - 1.5, y = 1.5 - (py + 0.5) / N * 3
    let z = 1.9, ok = false
    for (let i = 0; i < 64 && z > -1.2; i++) { const d = scene(x, y, z); if (d < 0.006) { ok = true; break } z -= Math.max(0.005, d * 0.72) }
    if (!ok) { idx.push(null); ids.push(null); continue }
    const at = py * N + px
    depth[at] = z
    scene(x, y, z, true)
    const p = hit, e = 0.012
    let nx = scene(x + e, y, z) - scene(x - e, y, z), ny = scene(x, y + e, z) - scene(x, y - e, z), nz = scene(x, y, z + e) - scene(x, y, z - e)
    const l = V.len(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
    const q = p.head ? T(x, y, z) : [x, y, z]
    const m = typeof p.m === "function" ? p.m(q[0], q[1], q[2], nx, ny, nz) : p.m
    const diff = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2])
    // stín, který na sebe hlava vrhá (obočí na oči, čumák na krk, zbroj…)
    let sh = 1
    for (let t = 0.05, i = 0; t < 1.3 && i < 22; i++) { const d = scene(x + KEY[0] * t + nx * 0.02, y + KEY[1] * t + ny * 0.02, z + KEY[2] * t + nz * 0.02); if (d < 0.004) { sh = 0; break } sh = Math.min(sh, 9 * d / t); t += Math.max(0.03, d) }
    let ao = 0; for (const s of [0.06, 0.14, 0.26]) ao += Math.max(0, s - scene(x + nx * s, y + ny * s, z + nz * s)) * 1.5
    ao = Math.max(0.25, 1 - ao)
    const hard = /iron|gold|nose|eye|fang|plate/.test(m)
    const hl = V.len(KEY[0], KEY[1], KEY[2] + 1), spec = Math.pow(Math.max(0, (nx * KEY[0] + ny * KEY[1] + nz * (KEY[2] + 1)) / hl), hard ? 26 : 8)
    const rim = Math.max(0, nx * RIM[0] + ny * RIM[1] + nz * RIM[2]) * Math.pow(1 - Math.max(0, nz), 1.6)
    const lum = (0.17 + 0.1 * Math.max(0, ny)) * ao + diff * (0.12 + 0.88 * sh) * 0.86 * (0.5 + 0.5 * ao) + spec * sh * (hard ? 0.55 : 0.07) + rim * (o.rim ?? 0.55) * ao
    const ramp = mats[m]
    if (!ramp) { throw new Error("neznámý materiál " + m) }
    if (ramp.length === 1) { idx.push(ramp[0]); ids.push(p); continue }
    const v = Math.max(0, Math.min(0.999, lum)) * ramp.length + (BAYER[(py & 3) * 4 + (px & 3)] / 16 - 0.47) * (fine ? 0.5 : 0.22)
    idx.push(ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v)))]); ids.push(p)
  }
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const at = py * N + px, x = (px + 0.5) / N * 3 - 1.5, y = 1.5 - (py + 0.5) / N * 3
    if (idx[at]) {
      // vnitřní obrys: hrana, za kterou je povrch o hodně dál
      let edge = false
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; if (idx[Y * N + X] && depth[Y * N + X] - depth[at] > (fine ? 0.2 : 0.4)) edge = true }
      c.px(px, py, edge ? "#0c0912" : idx[at]); continue
    }
    let out = false
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = px + dx, Y = py + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && idx[Y * N + X]) out = true }
    const b = BAYER[(py & 3) * 4 + (px & 3)] / 16 - 0.47
    c.px(px, py, out ? "#0c0912" : o.bg(x, y, b))
  }
}
// Pozadí: záře za hlavou na tmavém kraji; `shape(x, y)` může vrátit barvu siluety krajiny.
const glowBg = (cols, shape, cx = -0.1, cy = 0.35) => (x, y, b) => {
  const s = shape && shape(x, y, b)
  if (s) return s
  const r = Math.sqrt((x - cx) ** 2 + ((y - cy) * 1.05) ** 2) / 1.75
  return cols[Math.max(0, Math.min(cols.length - 1, Math.floor(r * cols.length + b * 0.9)))]
}

// Společné díly. Oko: tmavá koule s duhovkou namalovanou podle směru pohledu a světlým bodem.
const eyePaint = (ex, ey, ez, r, slit) => (x, y, z) => {
  const dx = (Math.abs(x) - ex) / r, dy = (y - ey) / r
  if (dx < -0.0 - 0.1 && dx > -0.6 && dy > 0.12 && dy < 0.62) return "glint"
  if (Math.abs(dx) < (slit ? 0.2 : 0.4) && Math.abs(dy) < (slit ? 0.9 : 0.42)) return "eye"
  return Math.sqrt(dx * dx + dy * dy) < 0.98 ? "iris" : "eye"
}
const eyes3 = (ex, ey, ez, r, slit = false) => [both(ell(ex, ey, ez, r, r, r * 0.8)), eyePaint(ex, ey, ez, r, slit)]
const brow = (x1, y1, z1, x2, y2, z2, r1, r2) => both(cone(x1, y1, z1, x2, y2, z2, r1, r2))
// ucho jako zploštělý kužel (široké zepředu, tenké z boku)
const ear = (x0, y0, x1, y1, r1, r2, z = 0, flat = 2) => { const f = cone(x0, y0, 0, x1, y1, 0, r1, r2); return both((x, y, zz) => f(x, y, (zz - z) * flat) * 0.62) }
const inEar = (x0, y0, x1, y1, r, x, y) => { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((Math.abs(x) - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))); return t > 0.05 && t < 0.82 && Math.hypot(Math.abs(x) - x0 - dx * t, y - y0 - dy * t) < r * (1 - t) * 0.62 }
// vousky
const whisk = (y0, y1, len = 0.62, z = 0.66) => both(cone(0.2, y0, z, 0.2 + len, y1, z - 0.35, 0.012, 0.006))
const fang = (x, y, z, len, r = 0.05, lean = 0) => both(cone(x, y, z, x + lean, y - len, z + 0.02, r, 0.008))
const torso = (w = 1.18, y = -1.5) => ell(0, y, -0.15, w, 0.78, 0.62)


// Obleky v barvě rodu a společná zbroj ramen.
const CLOTH = {
  aur: ["#1a1206", "#3c2a0a", "#6e4c10", "#a8761a", "#d8a428", "#f8d860"], khar: ["#16060c", "#300c16", "#561422", "#861f2e", "#b8343a", "#e0625a"],
  thal: ["#060c1c", "#0c1c3a", "#143260", "#1e4f8e", "#2f7cc0", "#66b4e8"], sylv: ["#0e0818", "#1e1036", "#381c5a", "#562c86", "#7c46b4", "#ac7ade"],
  tark: ["#180a06", "#34160a", "#602a10", "#94481a", "#cc6c24", "#f29c4c"], zahi: ["#04110f", "#0a2624", "#104540", "#176a60", "#239a88", "#5cd4ba"],
  morv: ["#1c1c20", "#36363c", "#5c5c60", "#8c8b88", "#bcbab0", "#eae8dc"], lume: ["#16060f", "#340e24", "#5e1a40", "#922c62", "#c84a88", "#f084b4"],
}
const pauldron = (m, x = 0.92, y = -1.02, r = 0.36) => [both(ell(x, y, 0.06, r * 1.1, r * 0.85, r * 1.05)), m]
const rimOf = (m, x = 0.92, y = -1.02, r = 0.36) => [both(ell(x, y - 0.16, 0.06, r * 1.22, r * 0.5, r * 1.16)), m]
const spike = (x, y, x2, y2, r = 0.09, z = 0.16) => both(cone(x, y, z, x2, y2, z, r, 0.01))
const gorget = (m, y = -0.78, r = 0.52, h = 0.12) => [band(y, r, r * 0.92, h, 0.07, -0.02), m]

const BEASTS = {}
// ---- vlci: Šedohřbet Dlouhý krok – klidný pohled, hustá hříva a zlatá spona na řemeni
{
  const E = [0.42, 0.42, 0.6, 1.05, 0.26, 0.02], skin = (x, y, z, nx, ny, nz) => {
    if (y > 0.5 && inEar(...E.slice(0, 5), x, y) && z > -0.06) return "inner"
    if (z > 0.5 && y < -0.28) return "light"
    if (Math.abs(x) > 0.34 && y < -0.1 + Math.abs(x) * 0.1) return "light"
    if (y > 0.12 && Math.abs(x) < 0.07 + (y - 0.12) * 0.5) return "dark"
    if (z > 0.5 && Math.abs(x) < 0.12 && y > -0.3) return "dark"
    return "fur"
  }
  BEASTS.tark = {
    yaw: -0.4, pitch: -0.03, hy: 0.2, hx: 0.06,
    mats: { fur: ["#14151f", "#262a3a", "#414759", "#636b7e", "#8e97a8", "#c4ccd6"], light: ["#2c2e3c", "#4a4e5e", "#74798a", "#a2a7b2", "#cfd2d4", "#f4f3ea"], dark: ["#0c0c14", "#181a26", "#282c3a", "#3c4152", "#565d70", "#7c8496"],
      inner: ["#140c12", "#2a161a", "#3e2226", "#553234", "#6c4644", "#86605a"], mane: ["#101019", "#1f222f", "#343949", "#50566a", "#747c8e", "#a6aebc"], iris: ["#8a4a08", "#c47a10", "#f2b020", "#ffd848"], glint: ["#fffbe0"], cloth: CLOTH.tark },
    head: (e) => [
      [ell(0, 0.1, -0.02, 0.6, 0.56, 0.58), skin, 0.05, 0.2],
      [cone(0, -0.1, 0.4, 0, -0.26, 1.08, 0.29, 0.15), skin, 0.02, 0.2],
      [both(cone(0.4, -0.08, 0.08, 0.8, -0.5, -0.2, 0.32, 0.04)), skin, 0.1, 0.2],
      [ear(0.42, 0.4, 0.62, 1.08, 0.28, 0.02, -0.12), skin, 0.02, 0.1],
      [brow(0.1, 0.24, 0.6, 0.48, 0.3, 0.4, 0.07, 0.075), skin, 0.02, 0.08],
      [cone(0, -0.36, 0.4, 0, -0.4, 0.94, 0.2, 0.1), "light", 0.03, 0.12],
      [ell(0, -0.17, 1.2, 0.13, 0.1, 0.1), "nose"],
      eyes3(0.27, 0.08, 0.565, 0.13 * e),
    ],
    body: [
      [torso(1.2, -1.6), "cloth", 0, 0.1],
      [both(cone(0.1, -0.7, 0.0, 1.15, -1.12, -0.1, 0.42, 0.34)), "mane", 0.18, 0.25],
      [ell(0, -0.7, -0.1, 0.6, 0.56, 0.48), "mane", 0.14, 0.25],
      [cone(-0.5, -1.0, 0.5, 0.0, -1.24, 0.62, 0.035, 0.035), "leather"], [cone(0.5, -1.0, 0.5, 0.0, -1.24, 0.62, 0.035, 0.035), "leather"],
      [ell(0, -1.28, 0.64, 0.13, 0.13, 0.07), "gold"], [ell(0, -1.28, 0.7, 0.06, 0.06, 0.04), "iris"],
    ],
    bg: glowBg(["#a8925a", "#7c7054", "#54545a", "#394052", "#262c42", "#171b2e"], (x, y, b) => {
      if (y < -0.35 + Math.sin(x * 2.1) * 0.08) return b > 0.1 ? "#232018" : "#1a1812"
      if (Math.hypot(x - 1.05, y - 0.95) < 0.28) return Math.hypot(x - 0.97, y - 1.02) < 0.1 ? "#d8d4c0" : "#f4f0dc"
    }),
  }
}
// ---- bobři: Hlodana Proutěná – oranžové hlodáky, proutěná čelenka s lístky, dřevěné nárameníky
{
  const skin = (x, y, z) => (y < -0.08 && z > 0.4 && Math.abs(x) < 0.42 ? "light" : y > 0.25 && Math.abs(x) < 0.3 ? "dark" : "fur")
  BEASTS.aur = {
    yaw: -0.34, pitch: -0.02, hy: 0.14, hx: 0.04,
    mats: { fur: ["#180c0a", "#321a12", "#54301e", "#7c4c2c", "#a86f42", "#d4a06a"], dark: ["#120808", "#26140e", "#402416", "#5f3a22", "#825434", "#a8764e"], light: ["#2e1c12", "#523822", "#7e5c38", "#ab8656", "#d2b07e", "#f2dcae"],
      tooth: ["#5c2a08", "#8c460c", "#c06c14", "#e89a2c", "#ffc658", "#fff0b0"], iris: ["#6a3408", "#a45a10", "#e08c20", "#ffb840"], glint: ["#fff6d8"], leaf: ["#0c1e12", "#163a20", "#286232", "#469046", "#74bc56", "#b4e07a"], cloth: CLOTH.aur },
    head: (e) => [
      [ell(0, 0.08, 0, 0.7, 0.62, 0.6), skin, 0.06, 0.2],
      [ell(0, -0.22, 0.5, 0.4, 0.28, 0.34), skin, 0.02, 0.16],
      [both(ell(0.19, -0.3, 0.66, 0.23, 0.19, 0.2)), "light", 0.03, 0.08],
      [both(cone(0.45, -0.2, 0.1, 0.72, -0.4, -0.05, 0.32, 0.12)), skin, 0.09, 0.2],
      [both(ell(0.56, 0.5, -0.02, 0.16, 0.18, 0.09)), skin, 0.03, 0.08],
      [brow(0.1, 0.23, 0.6, 0.48, 0.28, 0.44, 0.07, 0.07), skin, 0.02, 0.08],
      [ell(0, -0.07, 0.86, 0.17, 0.11, 0.1), "nose"],
      [cone(0, -0.5, 0.45, 0, -0.56, 0.58, 0.2, 0.15), "fur", 0.04, 0.1],
      [ell(0, -0.44, 0.68, 0.24, 0.08, 0.1), "maw"],
      [both(ell(0.062, -0.5, 0.76, 0.058, 0.12, 0.055)), "tooth"],
      eyes3(0.29, 0.08, 0.58, 0.125 * e),
      [band(0.36, 0.64, 0.58, 0.035, 0.07), "wood"], [band(0.45, 0.6, 0.55, 0.035, 0.06), "plate"], [band(0.54, 0.55, 0.5, 0.035, 0.06), "wood"],
      [both(cone(0.2, 0.52, 0.54, 0.34, 0.74, 0.46, 0.07, 0.015)), "leaf"], [cone(0, 0.52, 0.6, 0, 0.8, 0.54, 0.08, 0.015), "leaf"], [both(cone(0.42, 0.5, 0.42, 0.6, 0.66, 0.32, 0.06, 0.015)), "leaf"],
      [whisk(-0.28, -0.22), "bone"], [whisk(-0.34, -0.4), "bone"],
    ],
    body: [
      [torso(1.15, -1.6), "cloth", 0, 0.1], [ell(0, -0.72, -0.12, 0.56, 0.5, 0.44), "fur", 0.08, 0.1],
      pauldron("wood", 0.86, -1.06, 0.42), [both(ell(0.86, -1.24, 0.06, 0.52, 0.2, 0.5)), "plate"],
      gorget("leather", -0.82, 0.54, 0.09), [ell(0, -1.0, 0.56, 0.13, 0.13, 0.07), "gold"], [ell(0, -1.0, 0.62, 0.06, 0.06, 0.04), "leaf"],
    ],
    bg: glowBg(["#8cc8c4", "#5c9ca4", "#3c7484", "#285264", "#1a384a", "#102434"], (x, y, b) => {
      if (y < -0.3 && y > -0.36 + 0.02) return "#4c8c98"
      if (y < -0.3) return Math.sin(y * 34 + x * 2) + b > 0.55 ? "#2c6474" : "#1a4456"
      if (x > 0.55 && y < 0.1 + (x - 0.55) * 0.55 && y > -0.3) return (Math.sin(y * 26 + x * 14) + b * 1.4 > 0.2 ? "#2e2018" : "#4a3222")
    }),
  }
  BEASTS.aur.mats.plate = ["#1a120a", "#382612", "#64451e", "#946a2e", "#c49748", "#ecca7c"]
}
// ---- jezevci: Brumír Pruhatý – černobílá maska, železná koruna a límec s rubínem
{
  const skin = (x, y, z) => {
    const ax = Math.abs(x)
    if (y > 0.36 && ax > 0.44 && z > -0.1) return "light"
    if (y > -0.3 && ax > 0.13 + Math.max(0, z - 0.5) * 0.05 && ax < 0.42 + Math.max(0, y) * 0.16 + Math.min(0, y) * 0.8 && z < 0.95 && z > -0.3) return "dark"
    if (y < -0.36 && z < 0.3) return "dark"
    return "light"
  }
  BEASTS.khar = {
    yaw: -0.3, pitch: -0.02, hy: 0.16, hx: 0.06,
    mats: { light: ["#2a2a34", "#4c4c58", "#7c7c86", "#acaaac", "#d8d5ce", "#fbf8ee"], dark: ["#06060a", "#0e0e15", "#191a24", "#22242e", "#2c2e3a", "#3c3f4e"], coat: ["#0c0c12", "#191a22", "#2a2c36", "#42444e", "#62646c", "#8c8c90"], iris: ["#8a1808", "#c43c10", "#f27a20", "#ffb848"], glint: ["#fff4d8"], cloth: CLOTH.khar },
    head: (e) => [
      [ell(0, 0.06, -0.04, 0.62, 0.54, 0.6), skin, 0.05, 0.2],
      [cone(0, -0.06, 0.36, 0, -0.22, 0.98, 0.34, 0.18), skin, 0.02, 0.2],
      [both(cone(0.46, -0.1, 0.06, 0.82, -0.46, -0.06, 0.3, 0.08)), skin, 0.1, 0.2],
      [both(ell(0.52, 0.42, -0.1, 0.17, 0.2, 0.09)), skin, 0.03, 0.08],
      [brow(0.1, 0.2, 0.58, 0.46, 0.27, 0.42, 0.07, 0.07), skin, 0.02, 0.08],
      [cone(0, -0.34, 0.36, 0, -0.38, 0.86, 0.2, 0.1), "light", 0.03, 0.1],
      [ell(0, -0.16, 1.14, 0.14, 0.11, 0.1), "nose"],
      eyes3(0.27, 0.06, 0.56, 0.13 * e),
      [band(0.5, 0.48, 0.44, 0.05, 0.07), "iron"], [cone(0, 0.46, 0.5, 0, 0.72, 0.5, 0.11, 0.05), "iron"], [both(cone(0.26, 0.48, 0.42, 0.3, 0.64, 0.4, 0.08, 0.045)), "iron"], [ell(0, 0.5, 0.58, 0.07, 0.07, 0.05), "gem"],
    ],
    body: [
      [torso(1.2, -1.6), "cloth", 0, 0.1], [both(cone(0.1, -0.72, -0.05, 1.0, -1.1, -0.15, 0.4, 0.32)), "coat", 0.16, 0.2], [ell(0, -0.7, -0.1, 0.58, 0.52, 0.46), "coat", 0.1, 0.2],
      gorget("iron", -0.84, 0.64, 0.14), [ell(0, -0.9, 0.62, 0.1, 0.1, 0.06), "gem"],
      pauldron("iron", 1.0, -1.16, 0.36), rimOf("gold", 1.0, -1.16, 0.36),
    ],
    bg: glowBg(["#b0a49c", "#867c80", "#625e6a", "#464454", "#302f40", "#1e1d2c"], (x, y, b) => {
      const peak = Math.max(0.55 - Math.abs(x + 1.05) * 1.1, 0.75 - Math.abs(x - 1.1) * 1.05, -0.3)
      if (y < peak) return peak - y < 0.2 + b * 0.1 && y > 0.22 ? (b > 0 ? "#c8c8d0" : "#9c9cac") : (x * 1.4 + y + b * 0.4 > 0.5 || (x < 0 && x + b * 0.2 > -0.95) ? "#23222f" : "#343444")
    }),
  }
  BEASTS.khar.mats.gem = ["#2a0408", "#5c0a12", "#a0161e", "#d83a34", "#ff8868", "#ffe0d0"]
}
// ---- vydry: Mokřena Hbitá – čelenka a nárameníky z lastur, dlouhé vousy, perlový náhrdelník
{
  const skin = (x, y, z) => (y < -0.2 && z > 0.1 ? "light" : y > 0.2 && Math.abs(x) < 0.34 ? "dark" : "fur")
  BEASTS.thal = {
    yaw: -0.36, pitch: -0.03, hy: 0.12, hx: 0.04,
    mats: { fur: ["#120d10", "#261a18", "#432e24", "#674a36", "#94704e", "#cca878"], dark: ["#0c090c", "#1a1214", "#30211c", "#4a3428", "#6c4f3a", "#987452"], light: ["#322a28", "#5a4c40", "#8c7a60", "#baa884", "#e0d2ac", "#faf2d8"],
      shell: ["#141a34", "#2a3660", "#4a6490", "#7c9cbc", "#b8d4dc", "#f4faf4"], iris: ["#0c5048", "#14887c", "#34c8b0", "#90f4d8"], glint: ["#f4fffa"], cloth: CLOTH.thal },
    head: (e) => [
      [ell(0, 0.06, 0, 0.66, 0.52, 0.62), skin, 0.03, 0.2],
      [ell(0, -0.16, 0.56, 0.36, 0.24, 0.36), skin, 0.015, 0.16],
      [both(ell(0.17, -0.24, 0.76, 0.21, 0.16, 0.18)), "light", 0.015, 0.07],
      [both(cone(0.42, -0.2, 0.1, 0.62, -0.42, -0.06, 0.28, 0.14)), skin, 0.05, 0.2],
      [both(ell(0.6, 0.28, -0.06, 0.13, 0.14, 0.08)), skin, 0.02, 0.07],
      [brow(0.09, 0.2, 0.62, 0.48, 0.27, 0.44, 0.065, 0.07), skin, 0.01, 0.08],
      [ell(0, -0.04, 0.94, 0.17, 0.11, 0.09), "nose"],
      [cone(0, -0.42, 0.45, 0, -0.46, 0.68, 0.2, 0.13), "light", 0.02, 0.1], [ell(0, -0.37, 0.76, 0.22, 0.07, 0.12), "maw"],
      eyes3(0.28, 0.07, 0.58, 0.125 * e),
      [whisk(-0.18, -0.06, 0.74, 0.8), "bone"], [whisk(-0.24, -0.26, 0.76, 0.8), "bone"], [whisk(-0.3, -0.44, 0.66, 0.78), "bone"],
      [band(0.36, 0.56, 0.56, 0.035, 0.05), "gold"], [ell(0, 0.5, 0.52, 0.13, 0.17, 0.06), "plate"], [both(ell(0.27, 0.48, 0.44, 0.11, 0.14, 0.06)), "shell"], [both(ell(0.47, 0.44, 0.3, 0.09, 0.11, 0.06)), "shell"],
    ],
    body: [
      [torso(1.12, -1.6), "cloth", 0, 0.1], [cone(0, -0.4, -0.05, 0, -1.3, -0.1, 0.44, 0.6), "light", 0.04, 0.1],
      ...[0, 1, 2].flatMap((r) => [[both(ell(0.74 + r * 0.12, -0.96 - r * 0.2, 0.1 - r * 0.02 + r * 0.06, 0.34, 0.15, 0.36)), r % 2 ? "shell" : "plate"]]),
      ...[-0.42, -0.21, 0, 0.21, 0.42].map((x) => [ell(x, -1.02 - (0.42 - Math.abs(x)) * 0.4, 0.52, 0.085, 0.085, 0.055), x ? "shell" : "gold"]),
    ],
    bg: glowBg(["#a4d4e0", "#70a8c8", "#4a7cac", "#30588c", "#1e3a68", "#122448"], (x, y, b) => {
      const w = -0.28 + Math.sin(x * 5) * 0.03
      if (y < w) return y > w - 0.05 ? "#b8e0e8" : Math.sin(y * 24 + Math.sin(x * 6) * 1.2) + b * 0.8 > 0.7 ? "#4c8cb8" : "#1c4474"
    }),
  }
  BEASTS.thal.mats.plate = ["#0c1430", "#182a58", "#2a4c88", "#447cb4", "#78b4d8", "#c4ecf4"]
}
// ---- lišky: Ryška Tichošlápka – zelené oči, bílé líce, černé konce uší, kápě na zádech a listová spona
{
  const E = [0.4, 0.42, 0.66, 1.12, 0.3], skin = (x, y, z) => {
    const ax = Math.abs(x)
    if (y > 0.5 && inEar(...E, x, y) && z > -0.1) return "inner"
    if (y > 0.88) return "black"
    if (z > 0.5 && y < -0.2 + (z - 0.5) * 0.06) return "light"
    if (ax > 0.24 && y < 0.02 && z > -0.2) return "light"
    if (y < -0.32) return "light"
    return "fur"
  }
  BEASTS.sylv = {
    yaw: -0.4, pitch: -0.02, hy: 0.06, hx: 0.06,
    mats: { fur: ["#1e0a0a", "#42160c", "#742a10", "#ac4a18", "#e07a2c", "#ffb860"], light: ["#2e2830", "#544a50", "#867a78", "#b8aca0", "#e2d8c6", "#fdf8ea"], black: ["#08060a", "#120e14", "#201a20", "#342a2e", "#4c4040", "#6c5e58"], inner: ["#140a0e", "#261418", "#3c2022", "#56302e", "#70443c", "#8c5c4c"],
      iris: ["#1c5a14", "#3c9424", "#7ad83c", "#c4ff78"], glint: ["#f8ffe8"], leaf: ["#08160e", "#12301c", "#22562e", "#3c8440", "#68b452", "#b0e07c"], cloth: CLOTH.sylv },
    head: (e) => [
      [ell(0, 0.08, -0.04, 0.56, 0.5, 0.54), skin, 0.04, 0.2],
      [cone(0, -0.06, 0.34, 0, -0.26, 1.08, 0.26, 0.09), skin, 0.015, 0.2],
      [both(cone(0.36, -0.06, 0.1, 0.8, -0.42, -0.14, 0.28, 0.02)), skin, 0.08, 0.2],
      [ear(0.4, 0.38, 0.66, 1.16, 0.3, 0.02, -0.12), skin, 0.02, 0.1],
      [brow(0.1, 0.27, 0.52, 0.44, 0.31, 0.36, 0.045, 0.045), skin, 0.01, 0.07],
      [cone(0, -0.33, 0.36, 0, -0.36, 0.86, 0.15, 0.06), "light", 0.02, 0.1],
      [ell(0, -0.19, 1.15, 0.1, 0.08, 0.08), "nose"],
      eyes3(0.25, 0.06, 0.52, 0.135 * e, true),
    ],
    body: [
      [torso(1.1, -1.62), "cloth", 0, 0.1], [ell(0, -0.66, -0.02, 0.56, 0.5, 0.44), "light", 0.16, 0.1],
      [both(cone(0.5, -0.7, -0.15, 1.05, -1.15, -0.05, 0.36, 0.36)), "cloth", 0, 0.16], [ell(0, -0.62, -0.42, 0.78, 0.5, 0.36), "cloth", 0, 0.16],
      [both(cone(0.34, -0.78, 0.22, 0.12, -1.14, 0.52, 0.16, 0.06)), "light", 0.12, 0.1],
      [both(cone(0.62, -0.8, 0.24, 0.1, -1.3, 0.56, 0.05, 0.05)), "gold"],
      ...[[0.62, -0.98, 0.52, -1.22], [0.86, -0.9, 0.86, -1.2], [1.08, -0.98, 1.2, -1.26], [0.72, -1.22, 0.66, -1.5], [0.98, -1.2, 1.02, -1.5]].map(([x1, y1, x2, y2]) => [both(cone(x1, y1, 0.34 - (x1 - 0.6) * 0.3, x2, y2, 0.36 - (x2 - 0.6) * 0.3, 0.1, 0.01)), "leaf"]),
      [ell(0, -1.16, 0.58, 0.14, 0.17, 0.07), "gold"], [ell(0, -1.16, 0.64, 0.07, 0.1, 0.04), "gem"],
      [cone(1.02, -1.2, -0.3, 1.3, 0.1, -0.5, 0.03, 0.03), "wood"],
    ],
    bg: glowBg(["#7c5cae", "#5a4290", "#402f72", "#2c2256", "#1c183e", "#100f28"], (x, y, b) => {
      for (const [tx, w, h] of [[-1.25, 0.12, 1.5], [-0.95, 0.06, 1.5], [1.2, 0.14, 1.5], [0.86, 0.05, 1.5]]) if (Math.abs(x - tx - Math.sin(y * 2 + tx) * 0.04) < w * (1 - y * 0.2)) return x < tx - w * 0.3 ? "#1c2a34" : "#0c141c"
      if (y < -0.2 + Math.sin(x * 9) * 0.06) return "#0e1a1c"
      if (Math.hypot(x + 0.62, y - 1.12) < 0.2 && Math.hypot(x + 0.54, y - 1.18) > 0.18) return "#fff0b4"
    }),
  }
  BEASTS.sylv.mats.gem = ["#081e10", "#10401e", "#1e7a34", "#40b84c", "#90f07c", "#f0ffe0"]
}
// ---- křečci: Syslena Plné líce – přilba se zlatým lemem, vycpané líce, řetěz ze žaludů a mincí
{
  const skin = (x, y, z) => (Math.abs(x) > 0.3 && y < 0.02 ? "light" : y < -0.12 && z > 0.3 ? "light" : Math.abs(x) > 0.46 && y < 0.16 ? "black" : "fur")
  BEASTS.zahi = {
    yaw: -0.3, pitch: -0.02, hy: 0.12, hx: 0.03,
    mats: { fur: ["#24120c", "#4a2814", "#7c4a20", "#b07834", "#dcaa58", "#fcdc98"], light: ["#3c2e2a", "#6a564a", "#9c8670", "#c8b496", "#ecdcbc", "#fff6e0"], black: ["#140c0c", "#281816", "#422a22", "#5f4030", "#805c44", "#a8805e"], inner: ["#2a1014", "#4a2024", "#743a38", "#a05e54", "#c88878", "#e8b4a0"],
      iris: ["#6a2408", "#a44010", "#e07a20", "#ffb040"], glint: ["#fff6d8"], tooth: ["#6c5a3c", "#947e52", "#c0a870", "#e2d09a", "#f8ecc6", "#fffaf0"], cloth: CLOTH.zahi },
    head: (e) => [
      [ell(0, 0.06, 0, 0.66, 0.6, 0.58), skin, 0.05, 0.2],
      [both(ell(0.5, -0.28, 0.2, 0.4, 0.34, 0.4)), skin, 0.06, 0.16],
      [ell(0, -0.18, 0.5, 0.28, 0.22, 0.26), "light", 0.02, 0.14],
      [both(ell(0.14, -0.22, 0.66, 0.16, 0.13, 0.13)), "light", 0.015, 0.06],
      [both(ell(0.58, 0.5, -0.12, 0.24, 0.25, 0.09)), "fur", 0.02, 0.06], [both(ell(0.6, 0.5, -0.03, 0.15, 0.16, 0.05)), "inner"],
      [ell(0, -0.1, 0.78, 0.1, 0.07, 0.07), "nosep"],
      [ell(0, -0.4, 0.6, 0.15, 0.08, 0.1), "maw"], [both(ell(0.045, -0.4, 0.69, 0.04, 0.085, 0.04)), "tooth"],
      eyes3(0.29, 0.06, 0.57, 0.13 * e),
      [ell(0, 0.5, -0.04, 0.6, 0.36, 0.56), "cap"], [band(0.36, 0.63, 0.59, 0.06, 0.05), "gold"], [ell(0, 0.4, 0.62, 0.07, 0.08, 0.05), "gem"],
      [cone(0, 0.8, 0, 0, 1.08, -0.02, 0.1, 0.01), "gold"], [both(cone(0.3, 0.46, 0.5, 0.16, 0.78, 0.3, 0.04, 0.03)), "gold"],
      [whisk(-0.18, -0.12, 0.6, 0.66), "bone"], [whisk(-0.26, -0.32, 0.6, 0.66), "bone"],
    ],
    body: [
      [torso(1.16, -1.58), "cloth", 0, 0.1], [ell(0, -0.74, -0.1, 0.6, 0.4, 0.44), "light", 0.08, 0.1],
      pauldron("cap", 0.9, -1.1, 0.4), [both(ell(0.9, -1.26, 0.06, 0.5, 0.14, 0.48)), "gold"],
      ...[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((x) => [ell(x, -0.98 - (0.5 - Math.abs(x)) * 0.4, 0.5, 0.09, 0.09, 0.06), "gold"]), [ell(0, -1.32, 0.6, 0.14, 0.15, 0.08), "gold"], [ell(0, -1.32, 0.67, 0.07, 0.08, 0.04), "gem"],
    ],
    bg: glowBg(["#f0cc74", "#cca04e", "#a07838", "#74542a", "#4c361e", "#2e2016"], (x, y, b) => {
      if (y < 0.05 + Math.sin(x * 13) * 0.06 - Math.abs(Math.sin(x * 21)) * 0.22) return Math.sin(x * 42) + b > 0.35 ? "#8a6628" : "#4a3418"
    }),
  }
  Object.assign(BEASTS.zahi.mats, { gem: ["#04201c", "#0a4a40", "#148a74", "#34c8a4", "#90f4d4", "#f0fff8"], cap: ["#061412", "#0c2c2a", "#144c48", "#1e746a", "#38a494", "#80dcc8"], nosep: ["#240a10", "#4a1a20", "#7a3436", "#a85854", "#d08480", "#f0b4a8"] })
}
// ---- medvědi: Brtník Kamenný hřbet – obrovská hlava, klidný pohled, kamenné nárameníky a koruna
{
  const skin = (x, y, z) => (z > 0.62 && y < 0.02 ? "light" : y > 0.3 && Math.abs(x) < 0.3 ? "dark" : "fur")
  BEASTS.morv = {
    yaw: -0.34, pitch: -0.04, hy: 0.12, hx: 0.05,
    mats: { fur: ["#0e0807", "#20120d", "#392217", "#573723", "#7c5436", "#ac8058"], dark: ["#0a0605", "#180d0a", "#2a1912", "#42291c", "#5f402c", "#846044"], light: ["#241812", "#443020", "#6e5236", "#987650", "#c09e72", "#e6ca9c"], inner: ["#0e0706", "#1c100c", "#2e1c14", "#42291e", "#5a3c2c", "#74523e"],
      iris: ["#5c2c08", "#984c10", "#d88420", "#ffb848"], glint: ["#fff4d8"], cloth: CLOTH.morv },
    head: (e) => [
      [ell(0, 0.08, -0.02, 0.76, 0.66, 0.64), skin, 0.07, 0.2],
      [cone(0, -0.12, 0.42, 0, -0.22, 0.86, 0.36, 0.25), skin, 0.02, 0.18],
      [both(cone(0.48, -0.16, 0.1, 0.78, -0.46, -0.08, 0.34, 0.14)), skin, 0.12, 0.2],
      [both(ell(0.6, 0.6, -0.1, 0.22, 0.23, 0.12)), "fur", 0.04, 0.08], [both(ell(0.62, 0.59, 0.0, 0.13, 0.14, 0.05)), "inner"],
      [brow(0.11, 0.25, 0.64, 0.52, 0.3, 0.46, 0.085, 0.085), skin, 0.03, 0.08],
      [cone(0, -0.4, 0.36, 0, -0.44, 0.78, 0.26, 0.17), "light", 0.04, 0.12],
      [ell(0, -0.06, 1.08, 0.19, 0.13, 0.1), "nose"],
      eyes3(0.3, 0.09, 0.62, 0.115 * e),
      [band(0.5, 0.6, 0.54, 0.07, 0.07), "stone"], [cone(0, 0.5, 0.56, 0, 0.88, 0.56, 0.12, 0.06), "stone"], [both(cone(0.3, 0.5, 0.48, 0.34, 0.82, 0.46, 0.11, 0.05)), "stone"], [both(cone(0.53, 0.5, 0.26, 0.6, 0.78, 0.24, 0.1, 0.05)), "stone"], [ell(0, 0.54, 0.69, 0.06, 0.08, 0.05), "gem"],
    ],
    body: [
      [torso(1.3, -1.56), "cloth", 0, 0.1], [both(cone(0.1, -0.76, -0.05, 1.1, -1.05, -0.15, 0.46, 0.4)), "fur", 0.16, 0.2], [ell(0, -0.76, -0.06, 0.7, 0.5, 0.5), "fur", 0.12, 0.2],
      pauldron("stone", 1.06, -1.06, 0.4), [both(ell(0.98, -1.34, 0.16, 0.4, 0.24, 0.4)), "stone"],
      [cone(-0.62, -1.02, 0.46, 0, -1.28, 0.6, 0.05, 0.05), "iron"], [cone(0.62, -1.02, 0.46, 0, -1.28, 0.6, 0.05, 0.05), "iron"], [ell(0, -1.32, 0.62, 0.15, 0.15, 0.08), "iron"], [ell(0, -1.32, 0.69, 0.07, 0.07, 0.04), "gem"],
    ],
    bg: glowBg(["#dfe4ea", "#b4bfcc", "#8896ac", "#627088", "#444e66", "#2c344a"], (x, y, b) => {
      const peak = Math.max(0.7 - Math.abs(x + 1.15) * 1.3, 0.9 - Math.abs(x - 1.2) * 1.2, -0.35 + Math.sin(x * 4) * 0.05)
      if (y < peak) return x * 1.6 + y + b * 0.6 > 1.6 || (x < 0 && x + b * 0.3 > -1.05) ? "#727e94" : peak - y < 0.3 && peak > 0 ? "#f4f6f4" : "#b0bac8"
    }),
  }
  BEASTS.morv.mats.gem = ["#06162c", "#0c3058", "#1a5c9c", "#3a98d8", "#90d4ff", "#f0faff"]
}
// ---- sovy: Húlava Vědoucí – péřová ouška, velké jantarové oči, zahnutý zobák, zlatý obojek
{
  const skin = (x, y, z) => (vnoise(x * 10, y * 5, z * 8) > 0.66 ? "dark" : "fur")
  const disc = (x, y, z) => (Math.hypot(Math.abs(x) - 0.28, y - 0.02) > 0.33 ? "dark" : "light")
  BEASTS.lume = {
    yaw: -0.28, pitch: -0.04, hy: 0.16, hx: 0.03,
    mats: { fur: ["#1a1418", "#352a2a", "#5c4c44", "#88755f", "#b8a584", "#e6d6b4"], dark: ["#100c10", "#221a1c", "#3c2e2a", "#5a4638", "#7e664e", "#a88c6a"], light: ["#3c3234", "#645650", "#948470", "#c2b294", "#e6dabc", "#fcf6e2"],
      iris: ["#9c3c04", "#dc6c0c", "#ffa01c", "#ffd848"], glint: ["#fffbe0"], beak: ["#140c0c", "#2a1a14", "#4e321c", "#7e5626", "#b8843a", "#eec070"], cloth: CLOTH.lume },
    head: (e) => [
      [ell(0, 0.1, -0.04, 0.72, 0.66, 0.6), skin, 0.06, 0.18],
      [both(ell(0.28, 0.02, 0.4, 0.36, 0.4, 0.2)), disc, 0.035, 0.06],
      [both(cone(0.07, 0.14, 0.66, 0.5, 0.44, 0.44, 0.07, 0.11)), "dark", 0.03, 0.06], [both(cone(0.5, 0.42, 0.44, 0.78, 1.0, 0.12, 0.13, 0.015)), "dark", 0.04, 0.06],
      [both(cone(0.1, 0.34, 0.56, 0.4, 0.58, 0.4, 0.09, 0.1)), "fur", 0.03, 0.08],
      [cone(0, 0.0, 0.64, 0, -0.16, 0.86, 0.12, 0.1), "beak", 0, 0.04], [cone(0, -0.16, 0.86, 0, -0.42, 0.78, 0.1, 0.015), "beak", 0, 0.04],
      [both(ell(0.29, 0.02, 0.5, 0.19, 0.19, 0.12)), (x, y) => { const dx = (Math.abs(x) - 0.29) / 0.19, dy = (y - 0.02) / 0.19, r = Math.hypot(dx, dy); return dx < -0.1 && dx > -0.45 && dy > 0.05 && dy < 0.4 ? "glint" : r < 0.42 || r > 0.9 ? "eye" : "iris" }],
      [band(0.46, 0.64, 0.56, 0.03, 0.04), "gold"],
    ],
    body: [
      [torso(1.14, -1.6), "cloth", 0, 0.1], [both(cone(0.2, -0.74, 0.0, 1.0, -1.1, -0.1, 0.4, 0.34)), skin, 0.14, 0.2], [ell(0, -0.72, -0.08, 0.6, 0.5, 0.46), "light", 0.14, 0.2],
      [band(-0.92, 0.66, 0.58, 0.07, 0.07), "gold"], [both(cone(0.36, -1.0, 0.5, 0.0, -1.3, 0.6, 0.1, 0.1)), "cloth"], [both(cone(0.8, -0.9, 0.16, 0.6, -1.5, 0.4, 0.16, 0.16)), "cloth"], [both(cone(0.68, -0.96, 0.34, 0.5, -1.5, 0.52, 0.035, 0.035)), "gold"],
      [ell(0, -1.1, 0.62, 0.15, 0.15, 0.07), "gold"], [ell(0, -1.1, 0.68, 0.08, 0.08, 0.05), "gem"],
    ],
    bg: glowBg(["#b86a9c", "#8a4a84", "#62346c", "#442656", "#2c1a40", "#1a102a"], (x, y, b) => {
      for (const [sx, sy] of [[-1.2, 1.2], [1.15, 1.25], [-0.9, 0.6], [1.3, 0.5], [-1.3, 0.1], [0.9, 1.0], [1.0, -0.05]]) if (Math.abs(x - sx) + Math.abs(y - sy) < 0.045) return "#fff4c8"
    }),
  }
  BEASTS.lume.mats.gem = ["#1c0830", "#3c1460", "#6c2ca0", "#a458d8", "#dca0ff", "#faf0ff"]
}
// ---------------------------------------------------------------- stařešinové rodů (p_e_<rod>, okno Projektu Starý dub)
// Stařešina je stejné těleso jako vůdce, jen o hodně zim starší: srst mu zešedla, čenich zbělel, víčka klesla přes
// půlku očí, obočí zhoustlo a visí ke stranám a pod bradou mu splývá bílý vous. Šperky a odznaky moci nemá – všichni
// stařešinové nosí stejnou mechovou kápi strážců stromu se žaludem na prsou a opírají se o sukovitou hůl s dubovou
// ratolestí. Dívá se na opačnou stranu než vůdce a stojí v šeru pod Starým dubem (kmen, větev, pár padajících listů);
// rod poznáte podle barvy záře za hlavou.
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("") }
const SILVER = ["#15161c", "#2b2d36", "#4a4d58", "#737781", "#a6aab2", "#dfe1e4"]
const ELDER_MAT = {
  white: ["#33353e", "#575b66", "#858994", "#b1b5bc", "#d7d9dc", "#f6f6f2"],
  cowl: ["#090c0a", "#131a14", "#202b20", "#31402d", "#485a3e", "#687c54"],
  cowlin: ["#060807", "#0c110d", "#151d15", "#202b1f", "#2e3c2a", "#40523a"],
  staff: ["#140c0a", "#281812", "#42291c", "#60402a", "#84603e", "#ac8a5e"],
  acorn: ["#221206", "#44260c", "#704414", "#a06c22", "#cc9838", "#f0c868"],
  oakleaf: ["#0a1608", "#142a0e", "#244618", "#3c6a24", "#5c9034", "#8cbc54"],
}
// oko [x, y, z, poloměr], čenich [y, z], délka vousu (0 = bez vousu), strana hole
const ELDER = {
  tark: { eye: [0.27, 0.08, 0.565, 0.13], nose: [-0.17, 1.2], beard: 0.5 },
  aur: { eye: [0.29, 0.08, 0.58, 0.125], nose: [-0.07, 0.86], beard: 0.42 },
  khar: { eye: [0.27, 0.06, 0.56, 0.13], nose: [-0.16, 1.14], beard: 0.55 },
  thal: { eye: [0.28, 0.07, 0.58, 0.125], nose: [-0.04, 0.94], beard: 0.4 },
  sylv: { eye: [0.25, 0.06, 0.52, 0.135], nose: [-0.19, 1.15], beard: 0.46, lid: 0.78 },
  zahi: { eye: [0.29, 0.06, 0.57, 0.13], nose: [-0.1, 0.78], beard: 0.36 },
  morv: { eye: [0.3, 0.09, 0.62, 0.115], nose: [-0.06, 1.08], beard: 0.5 },
  lume: { eye: [0.29, 0.02, 0.5, 0.19], nose: [-0.3, 0.8], beard: 0 },
}
const JEWEL = /^(gold|gem|iron|stone|plate|shell|cap|leaf|wood)$/
const elderOf = (id, o) => {
  const q = ELDER[id], [ex, ey, ez, r] = q.eye, [ny, nz] = q.nose, owl = id === "lume"
  const mats = {}
  for (const [k, ramp] of Object.entries(o.mats)) {
    if (/^(glint|inner|beak|gem|cap|cloth|nosep|tooth)$/.test(k)) mats[k] = ramp
    else if (k === "iris") mats[k] = ramp.map((c) => mixHex(c, "#9aa2a8", 0.38))
    else mats[k] = ramp.map((c, i) => mixHex(c, SILVER[Math.round(i * (SILVER.length - 1) / Math.max(1, ramp.length - 1))], k === "light" ? 0.72 : k === "dark" ? 0.3 : 0.46))
  }
  Object.assign(mats, ELDER_MAT)
  const furM = o.mats.fur ? "fur" : o.mats.coat ? "coat" : Object.keys(o.mats)[0]
  const side = o.yaw < 0 ? -1 : 1 // hůl stojí na straně, od které se hlava odvrací
  const sx = side * 1.2
  const cl = CLOTH[id]
  return {
    yaw: -o.yaw * 0.85, pitch: (o.pitch ?? 0) + 0.05, hy: (o.hy ?? 0.2) + 0.03, hx: -(o.hx ?? 0), rim: 0.42, mats,
    head: (e) => [
      ...o.head(e).filter((p) => !(typeof p[1] === "string" && JEWEL.test(p[1]))),
      // těžká víčka přes horní část oka a husté svěšené obočí
      [both(ell(ex, ey + r * 0.62, ez + 0.012, r * 1.12, r * 0.58 * (q.lid ?? 1), r * 0.92)), owl ? "light" : furM],
      [both(cone(ex - r * 0.9, ey + r * 1.35, ez + 0.07, ex + r * 2.1, ey + r * 0.55, ez - 0.16, r * 0.42, r * 0.16)), "white", 0.05, 0.03],
      // zbělelý čenich a vous
      ...(owl ? [[both(cone(0.1, -0.3, 0.62, 0.3, -0.66, 0.5, 0.1, 0.02)), "white", 0.06, 0.05]] : [
        [ell(0, ny - 0.16, nz - 0.2, 0.2, 0.11, 0.24), "white", 0.04, 0.1],
        [cone(0, ny - 0.3, nz - 0.42, 0, ny - 0.3 - q.beard, nz - 0.52, 0.15, 0.025), "white", 0.09, 0.1],
        [both(cone(0.1, ny - 0.28, nz - 0.45, 0.22, ny - 0.3 - q.beard * 0.62, nz - 0.58, 0.09, 0.02)), "white", 0.08, 0.1],
      ]),
    ],
    body: [
      [torso(1.1, -1.72), "cowl", 0.015, 0.2], [both(cone(0.15, -0.98, -0.04, 1.08, -1.34, -0.06, 0.3, 0.3)), "cowl", 0.015, 0.2],
      // srst krku z původního těla, bez zbroje a šperků
      [ell(0, -0.7, -0.06, q.neck ?? 0.58, 0.5, 0.46), o.mats.mane ? "mane" : owl ? "light" : furM, 0.13, 0.2],
      // shrnutá kápě: tlustý límec kolem krku a těžký záhyb na zádech
      [band(-0.96, 0.6, 0.5, 0.07, 0.1, -0.04), "cowl", 0.02, 0.2],
      [ell(0, -0.66, -0.5, 0.72, 0.42, 0.32), "cowlin", 0.02, 0.14],
      [both(cone(0.5, -1.02, 0.36, 0.12, -1.56, 0.56, 0.1, 0.16)), "cowl", 0.015, 0.2],
      // žalud na řemínku
      [cone(-0.36, -1.0, 0.5, 0, -1.2, 0.74, 0.022, 0.022), "leather"], [cone(0.36, -1.0, 0.5, 0, -1.2, 0.74, 0.022, 0.022), "leather"],
      [ell(0, -1.34, 0.78, 0.095, 0.13, 0.08), "acorn"], [ell(0, -1.24, 0.78, 0.11, 0.065, 0.09), "staff"],
      // sukovitá hůl s ratolestí
      [cone(sx, -1.6, 0.34, sx - side * 0.05, 0.3, 0.26, 0.06, 0.052), "staff", 0.012, 0.05],
      [cone(sx - side * 0.05, 0.3, 0.26, sx + side * 0.02, 1.02, 0.22, 0.052, 0.06), "staff", 0.012, 0.05],
      [ell(sx - side * 0.05, 0.3, 0.27, 0.085, 0.07, 0.075), "staff", 0.01, 0.05], [ell(sx + side * 0.03, 1.08, 0.22, 0.1, 0.09, 0.085), "staff", 0.01, 0.05],
      [cone(sx + side * 0.02, 0.98, 0.24, sx - side * 0.24, 1.2, 0.3, 0.03, 0.014), "staff"],
      [ell(sx - side * 0.3, 1.26, 0.32, 0.12, 0.065, 0.03), "oakleaf"], [ell(sx - side * 0.16, 1.1, 0.36, 0.1, 0.055, 0.03), "oakleaf"], [ell(sx - side * 0.36, 1.12, 0.3, 0.085, 0.05, 0.03), "oakleaf"],
      // packa svírající hůl
      [ell(sx - side * 0.05, -0.86, 0.34, 0.13, 0.1, 0.13), furM, 0.04, 0.06], [cone(sx - side * 0.1, -0.96, 0.3, sx - side * 0.4, -1.4, 0.1, 0.15, 0.22), "cowl", 0.015, 0.2],
    ],
    bg: glowBg([mixHex(cl[4], "#6a6e78", 0.45), mixHex(cl[3], "#4a4e5a", 0.4), mixHex(cl[2], "#2c3040", 0.4), mixHex(cl[1], "#181a26", 0.4), "#100e18", "#0a0910"], (x, y, b) => {
      // kmen Starého dubu na straně, kam se stařešina dívá, a větev nad hlavou
      const t = -side * x
      if (t > 0.9 + Math.sin(y * 2.6) * 0.07) return Math.sin(y * 9 + t * 34) + b * 3 > 0.7 ? "#3a2c2a" : t > 1.3 ? "#1a1316" : "#261c1e"
      if (y > 1.16 - t * 0.16 + Math.sin(x * 5.2) * 0.07 + Math.abs(Math.sin(x * 9.4)) * 0.09) return Math.sin(x * 31) * Math.sin(y * 27) + b * 2 > 0.3 ? "#2c4426" : "#162214"
      for (const [lx, ly] of [[0.62, 0.78], [0.2, 1.0], [0.86, 0.3], [0.45, -0.1]]) if (Math.abs(t - lx - (y - ly) * 0.7) < 0.028 && Math.abs(y - ly) < 0.06) return mixHex(cl[5], "#b88a3c", 0.7)
    }, 0, 0.3),
  }
}
for (const [id, o] of Object.entries(BEASTS)) {
  const e = elderOf(id, o)
  sprite(`p_e_${id}`, { w: 48, h: 48 }, (c) => beastPortrait(c, e))
  sprite(`h2_p_e_${id}`, { w: 96, h: 96 }, (c) => beastPortrait(c, e))
}
for (const [id, o] of Object.entries(BEASTS)) {
  sprite(`p_b_${id}`, { w: 48, h: 48 }, (c) => beastPortrait(c, o))
  sprite(`h2_p_b_${id}`, { w: 96, h: 96 }, (c) => beastPortrait(c, o))
}
