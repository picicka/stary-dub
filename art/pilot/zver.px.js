// Pilot nové kresby postav: zvíře není mřížka bodů, ale kostra z oblých dílů (koule a válce s proměnnou tloušťkou).
// Každý díl má výšku jako skutečné těleso, z ní se spočítá sklon plochy a podle světla zleva shora jeden z pěti
// odstínů srsti. Póza je jen posun kloubů, takže role i animace vznikají z téže kostry.
// Sestavení: node ~/.claude/skills/pxl-pixel-art/bin/pxl.js build art/pilot/zver.px.js --out /tmp/zver
pal({ k: "#1a1426", N: "#ff00ff", M: "#a000a0" })
const W = 40, H = 40, GY = 37
const LIGHT = (() => { const v = [-0.5, -0.72, 0.48], n = Math.hypot(...v); return v.map((a) => a / n) })()
const R = {   // odstíny od stínu ke světlu
  fox: ["#7a3018", "#b84a1c", "#de6a26", "#f08a3a", "#f8a858"], cream: ["#c2a686", "#dcc6a8", "#f0e2cc", "#f8eedc", "#fffaf0"], sock: ["#1c1216", "#2a1a1c", "#3a2422", "#4a302c", "#5a3c36"],
  beaver: ["#4a2c1c", "#6b4226", "#8a5a36", "#a87244", "#c08a58"], tan: ["#8a6238", "#b0844c", "#cfa468", "#e0b97e", "#edd09a"], paddle: ["#2c2220", "#40302c", "#54403a", "#665048", "#786058"],
  grey: ["#3a3c48", "#565a68", "#787c8c", "#989cac", "#b4b8c6"], black: ["#14121a", "#201c26", "#2c2834", "#3a3644", "#4a4656"], white: ["#a8acb8", "#cdd2dc", "#e8eaf0", "#f7f5ee", "#ffffff"],
  otter: ["#3e2a20", "#5a4030", "#7a5a42", "#96745a", "#ae8c70"], wolf: ["#4a5064", "#6a7086", "#8a90a4", "#a8aec0", "#c4c8d6"],
  hamster: ["#a87238", "#cc9450", "#e8b470", "#f4c98a", "#fbdca6"], bear: ["#2e1c18", "#46291e", "#623a28", "#7c4e34", "#946244"],
  owl: ["#5a4634", "#7a644c", "#a08a6c", "#c0ac8c", "#dccaa8"], wing: ["#3e2c20", "#5a4230", "#765a42", "#8e7054", "#a48868"],
  clan: ["M", "M", "N", "N", "N"], wood: ["#3e2520", "#5f3a26", "#8c5a36", "#bd8752", "#e2b77c"], steel: ["#3c4058", "#5c6278", "#8a90a2", "#cdd6e6", "#f7f5ee"], gold: ["#7a4a14", "#b8791e", "#f2c230", "#fff0a0", "#fff8d0"],
}
// díl: { caps: [[x0, y0, r0, x1, y1, r1], …], ramp, mark?: (x, y) => jiné odstíny, dim?: o kolik stupňů tmavší (vzdálené nohy) }
const paint = (parts, extra) => (c) => {
  const tone = new Int8Array(W * H).fill(-1), owner = new Int16Array(W * H).fill(-1), ramp = new Array(W * H)
  parts.forEach((p, pi) => {
    const hAt = (x, y) => {
      let h = 0
      for (const [x0, y0, r0, x1 = x0, y1 = y0, r1 = r0] of p.caps) {
        const dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy, t = len ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len)) : 0
        const r = r0 + (r1 - r0) * t, d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t)
        if (d < r) h = Math.max(h, Math.sqrt(r * r - d * d))
      }
      return h
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x + 0.5, py = y + 0.5
      if (hAt(px, py) <= 0) continue
      const gx = hAt(px + 0.6, py) - hAt(px - 0.6, py), gy = hAt(px, py + 0.6) - hAt(px, py - 0.6), n = Math.hypot(gx, gy, 1.5)
      const s = (-gx * LIGHT[0] - gy * LIGHT[1] + 1.5 * LIGHT[2]) / n
      let t = s < 0.02 ? 0 : s < 0.3 ? 1 : s < 0.66 ? 2 : s < 0.86 ? 3 : 4
      if (p.flat !== undefined) t = p.flat
      tone[y * W + x] = Math.max(0, t - (p.dim ?? 0)); owner[y * W + x] = pi; ramp[y * W + x] = p.mark?.(x, y) ?? p.ramp
    }
  })
  // stín pod dílem, který leží výš: bod hned vpravo nebo pod ním ztmavne o stupeň
  const out = tone.slice()
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const i = y * W + x; if (owner[i] >= 0 && (owner[i - 1] > owner[i] || owner[i - W] > owner[i])) out[i] = Math.max(0, tone[i] - 1) }
  for (let i = 0; i < W * H; i++) if (out[i] >= 0) c.px(i % W, (i / W) | 0, ramp[i][out[i]])
  extra?.(c)
}

// ---- čtyřnožec z boku, hledí vpravo
const face = (c, ex, ey, nx, ny) => { c.rect(ex, ey - 1, 2, 2, "k"); c.px(ex, ey - 1, "#ffffff"); c.px(nx, ny, "k"); c.px(nx - 1, ny, "k") }
const quad = (o, pose = {}) => {
  const { hx = 12, len = 13, rH = 5, rC = 5, waist = Math.min(rH, rC) * 0.8, leg = 10, lr = 1.9, neck = [5, -6], nr = 3.2, head = 3.8, snout = [6, 1.5], sr = 2, fur, legFur = fur, marks = {}, scarf = true } = o
  const { bob = 0, legs = [0, 0, 0, 0], nod = 0 } = pose
  const by = GY - leg - rH * 0.45 + bob, sx = hx + len, hcx = sx + neck[0], hcy = by + neck[1] + nod
  const at = (f) => f && ((x, y) => f(x, y, hcx, hcy))
  const limb = (jx, jy, fx, far) => ({ caps: [[jx, jy, lr + 0.9, (jx + fx) / 2, (jy + GY) / 2, lr], [(jx + fx) / 2, (jy + GY) / 2, lr, fx, GY - 1.2, lr * 0.85], [fx, GY - 1, 1.3, fx + 1.6, GY - 1, 1.2]], ramp: legFur, mark: marks.leg, dim: far ? 1 : 0 })
  // šátek napříč krkem a cíp dolů
  const mx = (sx + hcx) / 2, my = (by + hcy) / 2, nl = Math.hypot(hcx - sx, hcy - by) || 1, px = -(hcy - by) / nl, py = (hcx - sx) / nl, sl = nr + 0.2
  const parts = [
    ...(o.tail ? [{ caps: o.tail(hx, by), ramp: fur, mark: marks.tail }] : []),
    limb(hx + 2.5, by + 1, hx + 3 + legs[0], true), limb(sx + 1.5, by + 1, sx + 2 + legs[2], true),
    ...(o.earFar ? [{ caps: o.earFar(hcx, hcy), ramp: fur, dim: 1, mark: at(marks.ear) }] : []),
    { caps: [[hx, by, waist, sx, by - 0.5, waist], [hx - 0.5, by + 0.3, rH], [sx, by - 0.3, rC], ...(o.hump ? [o.hump(hx, by, sx)] : [])], ramp: fur, mark: marks.body },
    { caps: [[sx + 1, by - 1, nr + 0.6, hcx - 1, hcy + 1, nr]], ramp: fur, mark: marks.neck },
    ...(marks.chest ? [{ caps: [[sx + 3, by - 2.5, 2, sx + 2.2, by + 2.2, 2.4]], ramp: marks.chest }] : []),
    limb(hx - 0.5, by + 1.5, hx - 1 + legs[1], false), limb(sx - 0.5, by + 1.5, sx + legs[3], false),
    ...(scarf ? [{ caps: [[mx - px * sl, my - py * sl, 1.2, mx + px * sl, my + py * sl, 1.3], [mx + px * sl, my + py * sl, 1.1, mx + px * sl - 1.2, my + py * sl + 2.8, 0.8]], ramp: R.clan }] : []),
    { caps: [[hcx, hcy, head], [hcx + 1, hcy + 1, head * 0.8, hcx + snout[0], hcy + snout[1], sr * 0.75]], ramp: fur, mark: at(marks.head) },
    ...(o.ear ? [{ caps: o.ear(hcx, hcy), ramp: fur, mark: at(marks.ear) }] : []),
    ...(o.gear ? o.gear(hx, by, sx, hcx, hcy) : []),
  ]
  return paint(parts, (c) => { face(c, Math.round(hcx + head * 0.35), Math.round(hcy - head * 0.15), Math.round(hcx + snout[0] + sr * 0.55), Math.round(hcy + snout[1] - 0.5)); o.detail?.(c, hx, by, sx, hcx, hcy) })
}
const pointEar = (dx, len, r = 1.7) => (x, y) => [[x + dx, y - 2.5, r, x + dx + 0.5, y - 2.5 - len, 0.4]]
const roundEar = (dx, r, dy = -3.2) => (x, y) => [[x + dx, y + dy, r]]

// ---- vzpřímené zvíře, hledí vpravo; v pravé tlapě drží zbraň
const upright = (o) => {
  const { cx = 18, hip = 29, rb = 7, sh = 19, rs = 5, head = 5, hy = 12, snout = [4.5, 2], sr = 2.4, fur, belly, hand = [29, 22], marks = {}, eyes = true } = o
  const hcx = cx + 2.5
  const inBelly = (x, y) => belly && (x - (cx + rb * 0.45)) ** 2 / (rb * 0.62) ** 2 + (y - (hip + sh) / 2 - 1) ** 2 / ((hip - sh) / 2 + rb * 0.55) ** 2 < 1
  const parts = [
    ...(o.tail ? [{ caps: o.tail(cx, hip), ramp: o.tailFur ?? fur, mark: marks.tail }] : []),
    ...(o.back ? o.back(cx, hip, sh) : []),
    { caps: [[cx - 1, GY - 1.3, 1.8, cx + rb * 0.5, GY - 1.3, 1.6]], ramp: o.feet ?? fur, dim: 1 },
    { caps: [[cx, hip, rb, cx + 0.8, sh, rs]], ramp: fur, mark: (x, y) => marks.body?.(x, y) ?? (inBelly(x, y) ? belly : null) },
    { caps: [[cx + 2, GY - 1.3, 1.9, cx + rb + 1.5, GY - 1.3, 1.6]], ramp: o.feet ?? fur },
    ...(o.wing ? [{ caps: o.wing(cx, hip, sh), ramp: R.wing }] : []),
    { caps: [[cx - rs + 1.8, sh - rs * 0.3, 1.1, cx + rs + 0.4, sh - rs * 0.15, 1.2], [cx - rs + 2, sh - rs * 0.3, 1, cx - rs + 0.2, sh + 2.6, 0.7]], ramp: R.clan },
    { caps: [[hcx, hy, head], ...(snout ? [[hcx + 1, hy + 1, head * 0.75, hcx + snout[0], hy + snout[1], sr * 0.8]] : [])], ramp: fur, mark: marks.head && ((x, y) => marks.head(x, y, hcx, hy)) },
    ...(o.ear ? [{ caps: o.ear(hcx, hy), ramp: fur, mark: marks.ear }] : []),
    ...(o.gear ? o.gear(cx, hip, sh, hcx, hy, hand) : []),
    { caps: [[cx + rs * 0.5, sh + 1.5, 2, hand[0] - 1, hand[1], 1.6], [hand[0], hand[1], 1.7]], ramp: o.arm ?? fur },
    ...(o.front ? o.front(cx, hip, sh, hcx, hy, hand) : []),
  ]
  return paint(parts, (c) => { if (eyes) face(c, Math.round(hcx + head * 0.3), Math.round(hy - head * 0.15), Math.round(hcx + snout[0] + sr * 0.45), Math.round(hy + snout[1] - 0.6)); o.detail?.(c, cx, hip, sh, hcx, hy) })
}
const shaft = (x0, y0, x1, y1) => ({ caps: [[x0, y0, 0.75, x1, y1, 0.75]], ramp: R.wood, flat: 2 })

const KINDS = {
  // Bobři: zavalitý, plochý šupinatý ocas, čelenka, hlodáky, kyj
  aur: () => upright({ cx: 16, hip: 27, rb: 8, sh: 18.5, rs: 5.8, head: 5.6, hy: 10.5, snout: [5.4, 2.2], sr: 3, fur: R.beaver, belly: R.tan, hand: [28, 21], tailFur: R.paddle,
    tail: (x, y) => [[x - 6, y + 5, 3, x - 12, y + 6, 3.6]], ear: roundEar(-2.5, 1.5, -4.6),
    gear: (cx, hip, sh, hcx, hy, hand) => [{ caps: [[hand[0], hand[1] + 2, 1.1, hand[0] + 3.5, hand[1] - 12, 2.7]], ramp: R.wood }, { caps: [[hcx - 3.6, hy - 2.6, 1.3, hcx + 3.8, hy - 3.4, 1.3]], ramp: R.clan }],
    detail: (c, cx, hip, sh, hcx, hy) => { c.px(Math.round(hcx + 5.5), Math.round(hy + 4.6), "#ffffff"); c.px(Math.round(hcx + 6.5), Math.round(hy + 4.6), "#f0e2cc"); for (const [x, y] of [[6, 31], [8, 33], [4, 33], [7, 35], [10, 32], [3, 35]]) c.px(x, y, R.paddle[0]) } }),
  // Jezevci: nízký, dlouhý, šedý hřbet, černé nohy a břicho, bílá hlava s černým pruhem přes oko, přilbice
  khar: (pose) => quad({ hx: 10, len: 14, rH: 6.6, rC: 6.2, waist: 6, leg: 9.5, lr: 2.1, neck: [6, -1], nr: 4.4, head: 4.5, snout: [6.5, 1.8], sr: 2.3, fur: R.grey, legFur: R.black,
    tail: (x, y) => [[x - 4, y, 2.6, x - 8, y + 2, 1.6]], ear: roundEar(-1.5, 1.3, -3.4),
    marks: { body: (x, y) => (y > GY - 10.5 ? R.black : null), tail: (x) => (x < 5 ? R.white : null), neck: () => R.black, ear: () => R.white,
      head: (x, y, hx, hy) => (Math.abs(y - (hy - 0.6 + (x - hx) * 0.22)) < 1.3 && x < hx + 7 ? R.black : R.white) },
    gear: (hx, by, sx, hcx, hcy) => [{ caps: [[hcx - 1.2, hcy - 3.2, 3.1]], ramp: R.steel }] }, pose),
  // Vydry: štíhlá a vysoká, světlé hrdlo a břicho, dlouhý silný ocas po zemi, oštěp
  thal: () => upright({ cx: 18, hip: 30, rb: 4.8, sh: 16, rs: 3.8, head: 3.9, hy: 9.5, snout: [3.8, 1.6], sr: 2.2, fur: R.otter, belly: R.cream, hand: [28, 20],
    tail: (x, y) => [[x - 2, y + 3, 3, x - 9, y + 5.5, 2.2], [x - 9, y + 5.5, 2.2, x - 15, y + 5, 1]], ear: roundEar(-2.2, 1.1, -3),
    marks: { head: (x, y, hx, hy) => (y > hy + 1.2 && x > hx - 1 ? R.cream : null) },
    gear: (cx, hip, sh, hcx, hy, hand) => [shaft(hand[0] + 0.5, 7, hand[0] + 0.5, GY), { caps: [[hand[0] + 0.5, 2, 0.5, hand[0] + 0.5, 6, 1.6]], ramp: R.steel, flat: 3 }] }),
  // Lišky: štíhlá, huňatý ocas s bílou špičkou, tmavé punčošky, bílá náprsenka a tváře, nůž v tlamě
  sylv: (pose) => quad({ hx: 14, len: 10.5, rH: 3.9, rC: 4.3, waist: 3, leg: 13, lr: 1.2, neck: [4, -7], nr: 2.5, head: 3.9, snout: [6.5, 2], sr: 1.7, fur: R.fox,
    tail: (x, y) => [[x - 2, y - 0.5, 2.2, x - 7, y + 3, 3.9], [x - 7, y + 3, 3.9, x - 12, y + 5.5, 2]],
    ear: pointEar(-0.3, 6, 2.1), earFar: pointEar(-3, 5.5, 2),
    marks: { tail: (x) => (x < 5 ? R.cream : null), leg: (x, y) => (y > GY - 7 ? R.sock : null), chest: R.cream, head: (x, y, hx, hy) => (y > hy + 1.2 && x > hx - 1.5 ? R.cream : null), ear: (x, y, hx, hy) => (y < hy - 6.5 ? R.sock : null) },
    gear: (hx, by, sx, hcx, hcy) => [{ caps: [[hcx + 6, hcy + 3.6, 0.9, hcx + 11, hcy + 3.6, 0.7]], ramp: R.steel, flat: 3 }, { caps: [[hcx + 4.5, hcy + 3.6, 1, hcx + 5.5, hcy + 3.6, 1]], ramp: R.wood, flat: 1 }] }, pose),
  // Vlci: vyšší a hranatější, šedý se světlým břichem a nohama, svěšený ocas, meč přes hřbet
  tark: (pose) => quad({ hx: 12, len: 12.5, rH: 4.4, rC: 5.3, waist: 3.7, leg: 14, lr: 1.5, neck: [5, -6.5], nr: 3.4, head: 4.2, snout: [6.5, 2], sr: 2.2, fur: R.wolf, legFur: R.white,
    tail: (x, y) => [[x - 3, y - 1, 2.2, x - 6, y + 5, 3], [x - 6, y + 5, 3, x - 7.5, y + 10.5, 1.3]],
    ear: pointEar(-0.5, 4.8, 2), earFar: pointEar(-3, 4.3, 1.9),
    marks: { body: (x, y) => (y > GY - 14 + 1 ? R.white : null), chest: R.white, head: (x, y, hx, hy) => (y > hy + 1.4 ? R.white : null) },
    gear: (hx, by, sx) => [{ caps: [[hx + 1, by - 2.5, 0.9, sx - 2, by - 8, 0.8]], ramp: R.steel, flat: 3 }, { caps: [[sx - 2, by - 8, 1, sx - 0.5, by - 9.2, 1]], ramp: R.wood, flat: 1 }] }, pose),
  // Křečci: kulatý, bílé břicho a tváře, velké uši, kulatý štít a meč
  zahi: () => upright({ cx: 17, hip: 26.5, rb: 8.2, sh: 19, rs: 6.6, head: 6.6, hy: 11, snout: [5.6, 2.6], sr: 3.4, fur: R.hamster, belly: R.cream, hand: [30, 23],
    ear: (x, y) => [[x - 4.5, y - 5.5, 2.2], [x + 2.5, y - 6, 2]],
    marks: { head: (x, y, hx, hy) => (y > hy + 1.5 && x > hx - 2 ? R.cream : null) },
    gear: (cx, hip, sh, hcx, hy, hand) => [{ caps: [[hand[0] + 1, hand[1] - 2, 1, hand[0] + 4, hand[1] - 13, 0.9]], ramp: R.steel, flat: 3 }, { caps: [[hand[0] - 1.5, hand[1] - 1.5, 0.9, hand[0] + 3, hand[1] - 0.5, 0.9]], ramp: R.gold, flat: 2 }],
    front: (cx, hip) => [{ caps: [[cx - 3.5, hip - 1.5, 5.6]], ramp: R.wood, mark: (x, y) => ((x - cx + 3.5 + 0.5) ** 2 + (y - hip + 1.5 + 0.5) ** 2 > 19 ? R.steel : (x - cx + 3.5 + 0.5) ** 2 + (y - hip + 1.5 + 0.5) ** 2 < 2.5 ? R.steel : null) }] }),
  // Medvědi: mohutný trup s hrbem, silné nohy, nízko nesená hlava se světlým čenichem, kulaté uši, kamenný nárameník
  morv: (pose) => quad({ hx: 10, len: 13, rH: 8.2, rC: 8, waist: 7.6, leg: 13, lr: 3, neck: [7, 0], nr: 5.4, head: 5.3, snout: [5.5, 2.2], sr: 3, fur: R.bear,
    hump: (hx, by, sx) => [sx - 2, by - 3, 7], ear: roundEar(-1.2, 1.8, -4), earFar: roundEar(-4, 1.6, -3.6),
    marks: { head: (x, y, hx, hy) => (x > hx + 3.4 && y > hy - 0.5 ? R.tan : null) },
    gear: (hx, by, sx) => [{ caps: [[sx - 2.5, by - 9, 2.8], [sx + 0.5, by - 7.5, 2.4]], ramp: R.grey }] }, pose),
  // Sovy: velká hlava s závojem kolem žlutých očí, pírka na uších, tmavé křídlo, kropenatá hruď, hůl
  lume: () => upright({ cx: 17, hip: 27.5, rb: 7.4, sh: 20, rs: 6.4, head: 7, hy: 12, snout: null, fur: R.owl, belly: R.cream, hand: [29, 22], feet: R.gold, arm: R.wing, eyes: false,
    tail: (x, y) => [[x - 5, y + 2, 2.6, x - 8, y + 7, 1.6]], tailFur: R.wing,
    wing: (cx, hip, sh) => [[cx - 3.5, sh + 1, 4.4, cx - 4.5, hip + 4, 2.4]],
    ear: (x, y) => [[x - 4.5, y - 5, 1.7, x - 6, y - 9, 0.4], [x + 3.5, y - 5.5, 1.7, x + 5, y - 9.5, 0.4]],
    marks: { head: (x, y, hx, hy) => ((x - hx - 1.5) ** 2 + (y - hy - 0.5) ** 2 < 17 ? R.cream : null), body: (x, y) => (x > 17 && y > 20 && (x * 3 + y * 5) % 7 === 0 ? R.wing : null) },
    gear: (cx, hip, sh, hcx, hy, hand) => [shaft(hand[0] + 1, 9, hand[0] + 1, GY), { caps: [[hand[0] + 1, 7.5, 1.9]], ramp: R.wood }],
    detail: (c, cx, hip, sh, hcx, hy) => {
      const x = Math.round(hcx), y = Math.round(hy)
      for (const ex of [x - 2, x + 3]) { c.rect(ex - 1, y - 2, 3, 3, R.gold[2]); c.px(ex - 1, y - 2, R.gold[3]); c.px(ex, y - 1, "k"); c.px(ex + 1, y - 1, "k"); c.px(ex, y, "k") }
      c.px(x + 1, y + 1, R.gold[1]); c.px(x + 1, y + 2, R.gold[1]); c.px(x + 2, y + 1, R.gold[2]); c.px(x, y + 1, R.gold[2])
    } }),
}
for (const [kin, draw] of Object.entries(KINDS)) sprite("nove_" + kin, { w: W, h: H, outline: "k" }, draw())
sheet("nove", ["nove_*"], { pad: 2, cols: 4 })
