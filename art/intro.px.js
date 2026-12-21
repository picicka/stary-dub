// ---------------------------------------------------------------- úvodní filmeček (src/ui/intro.ts)
// Podzimní soumrak v kraji po lidech: jeden dlouhý pás (800 × 180), kterým se zleva doprava kutálí žalud – opuštěná ves,
// pole se strašákem, popraskaná silnice s rezavým strojem. Vrstvy jsou zvlášť, aby se při jízdě kamery posouvaly různě
// rychle: obloha stojí, dálka jede třetinovou rychlostí, pás a tráva v popředí plnou. Poslední záběr je detail žaludu
// v prasklině za jarního rána. Všechno jsou scény (ne kresby do atlasu); do hry je kopíruje scripts/copy-art.mjs.
const IN = {
  ink: "#141a34", dark: "#1e2440", wall: "#2c2a4a", wall2: "#3a3458", rim: "#e89a78", rim2: "#f8c890",
  g0: "#1c3440", g1: "#24444a", g2: "#2e5a52", g3: "#3f7458", g4: "#6a9460",
  dirt: "#4a4058", dirt2: "#5e5068", dirt3: "#786880", road: "#3e4058", road2: "#4e506c", road3: "#6a6c88",
  rust0: "#3a2030", rust1: "#7a3e34", rust2: "#a8563a", rust3: "#e08a50",
}
const introRidge = (c, seed, y0, amp, col, w, yEnd) => {
  const r = c.rng(seed); let y = y0
  for (let x = 0; x < w; x++) { y += (r() - 0.5) * 1.6; y += (y0 - y) * 0.04; c.vline(x, Math.round(y + Math.sin(x / 41 + seed) * amp), yEnd, col) }
}
// Žalud natočený o úhel `a` (0 = čepička vlevo, špička vpravo), poloviční délka `L` a šířka `W`; světlo zleva shora.
const introAcorn = (c, cx, cy, L, W, a, crack = 0) => {
  const cs = Math.cos(a), sn = Math.sin(a), R = Math.ceil(L * 1.4)
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const u = (dx * cs + dy * sn) / L, v = (-dx * sn + dy * cs) / W
    const body = u > -0.3 && ((u - 0.25) / 0.78) ** 2 + v * v * (1 + Math.max(0, u) * 0.9) <= 1
    const cap = u <= -0.12 && u >= -1 && Math.abs(v) <= 1.12 * Math.sqrt(Math.max(0, 1 - ((u + 0.12) / 0.88) ** 2))
    const stem = u < -0.95 && u > -1.3 && Math.abs(v) < Math.max(0.16, 1 / W)
    if (!body && !cap && !stem) continue
    const lit = -(dx * 0.6 + dy * 0.8) / (W * 1.1)
    let col
    if (cap || stem) {
      col = lit > 0.45 ? "#b08a5c" : lit < -0.35 ? "#3e2a2c" : "#6e4e38"
      if (L > 8 && cap && (Math.round(u * L * 0.7) + Math.round(v * W * 0.7)) % 2 === 0 && lit < 0.6) col = lit < -0.35 ? "#2e1e24" : "#54382c"
    } else {
      col = lit > 0.62 ? "#ffd890" : lit > 0.2 ? "#e8a24c" : lit < -0.4 ? "#7a4428" : "#c07a34"
      if (crack > 0 && Math.abs(v + Math.sin(u * 9) * 0.12 - 0.05) < 0.07 * crack && u > 0.9 - crack * 0.7) col = crack > 1.5 ? "#f4f0c8" : "#3a2020"
    }
    c.px(cx + dx, cy + dy, col)
  }
}
scene("intro_acorn", { w: 104, h: 13 }, (c) => { for (let i = 0; i < 8; i++) introAcorn(c, i * 13 + 6, 6, 5, 3.7, i * Math.PI / 4 - Math.PI / 2) })
scene("intro_leaf", { w: 20, h: 5 }, (c) => {
  [".oo...o....o....oo..", "oyo..oy...oyo..oyo..", "oy...oyo...yo...yoo.", ".o....oo...o.....o.."].forEach((row, y) => [...row].forEach((k, x) => { if (k !== ".") c.px(x, y, k === "o" ? "#d87a34" : "#f8c860") }))
})

scene("intro_sky", { w: 320, h: 180 },
  grad(0, 0, 320, 132, ["#141a3c", "#1b2250", "#2a2c66", "#45387c", "#6e4888", "#a85a88", "#d87a78", "#f0a070"], "v", 0.5),
  (c) => {
    const r = c.rng(3)
    for (let i = 0; i < 60; i++) { const x = Math.floor(r() * 320), y = Math.floor(r() * 58); c.px(x, y, r() < 0.25 ? "#ffffff" : "#8a8ac8") }
    // srpek měsíce
    c.circ(58, 30, 7, "#f4f0d8"); c.circ(61, 28, 6, "#1b2250")
    const cloud = (x, y, w, a, b) => { c.hline(x, y, w, a); c.hline(x + 5, y - 1, w - 12, a); c.hline(x + 3, y + 1, w - 6, b); c.hline(x + 10, y + 2, w - 22, b) }
    cloud(100, 66, 70, "#4a3a78", "#8a5a8c"); cloud(210, 84, 84, "#7a4a88", "#c87a80"); cloud(10, 92, 64, "#8a5088", "#e09078"); cloud(180, 44, 48, "#34306c", "#5a4484")
  })

scene("intro_far", { w: 480, h: 180 }, (c) => {
  introRidge(c, 5, 104, 7, "#4a3f78", 480, 80)
  // zvonice na kopci, v okně po zvonu tma
  c.rect(118, 76, 9, 26, "#3a3468"); c.poly([116, 76, 122, 64, 129, 76], "#3a3468"); c.vline(122, 59, 6, "#3a3468"); c.hline(120, 61, 5, "#3a3468")
  c.rect(121, 80, 3, 5, "#f0a070"); c.vline(126, 76, 26, "#c8788a"); c.rect(104, 90, 14, 12, "#3a3468"); c.poly([102, 90, 111, 84, 119, 90], "#3a3468")
  introRidge(c, 9, 112, 5, "#342e62", 480, 70)
  // sloupy vedení, dráty prověšené a místy utržené
  const poles = [[40, 0], [118, -3], [200, 5], [286, -9], [370, 2], [452, -4]]
  poles.forEach(([x, lean], i) => {
    c.line(x, 114, x + lean, 86, "#241f4c"); c.line(x + lean - 4, 89, x + lean + 4, 88, "#241f4c")
    const n = poles[i + 1]; if (!n) return
    const x0 = x + lean + 4, x1 = n[0] + n[1] - 4
    if (i === 2) { for (let k = 0; k < 20; k++) c.px(x0 + k, 88 + Math.round(k * k / 16), "#241f4c"); return }
    for (let X = x0; X <= x1; X++) { const t = (X - x0) / (x1 - x0); c.px(X, Math.round(88 + Math.sin(t * Math.PI) * 7), "#241f4c") }
  })
})

// Holý strom: větve se dělí a ohýbají po větru (doprava).
const introTree = (c, x, y, len, a, w, col, r) => {
  const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len
  c.line(Math.round(x), Math.round(y), Math.round(x1), Math.round(y1), col, Math.max(1, Math.round(w)))
  if (len < 5) return
  introTree(c, x1, y1, len * (0.62 + r() * 0.14), a - 0.35 - r() * 0.35 + 0.12, w * 0.6, col, r)
  introTree(c, x1, y1, len * (0.6 + r() * 0.16), a + 0.3 + r() * 0.4 + 0.12, w * 0.6, col, r)
}
const introTuft = (c, x, y, h, col, tip, bend = 0) => {
  for (const [dx, k] of [[-2, 0.6], [0, 1], [2, 0.75], [3, 0.45]]) { const hh = Math.max(2, Math.round(h * k)); c.line(x + dx, y, x + dx + Math.round((dx + bend) * hh / 7), y - hh, col); if (tip && k === 1) c.px(x + dx + Math.round((dx + bend) * hh / 7), y - hh, tip) }
}
scene("intro_near", { w: 800, h: 180 }, (c) => {
  const r = c.rng(21)
  // zem ve třech pásech a cesta, po které se žalud kutálí (spodní hrana žaludu na y = 154)
  const top = (x) => Math.round(121 + Math.sin(x / 67) * 3 + Math.sin(x / 23) * 1.2)
  for (let x = 0; x < 800; x++) { const t = top(x); c.vline(x, t, 180 - t, IN.g1); c.px(x, t, IN.g3); c.vline(x, t + 9 + Math.round(Math.sin(x / 31) * 2), 180, IN.g2); c.vline(x, 160, 20, IN.g0) }
  for (let x = 0; x < 800; x++) {
    const asph = x > 556 + Math.round(Math.sin(x) * 3)
    c.vline(x, 146, 13, asph ? IN.road : IN.dirt); c.px(x, 146, asph ? IN.road3 : IN.dirt3); c.px(x, 147, asph ? IN.road2 : IN.dirt2); c.px(x, 158, IN.ink)
    if (!asph && x % 3 === 0) { c.px(x, 150 + (x % 2), IN.dirt2); c.px(x + 1, 155, IN.dirt2) }
  }
  // popraskaná silnice: spáry desek, vybledlá středová čára, tráva v prasklinách
  for (let x = 575; x < 800; x += 22 + Math.floor(r() * 14)) { let X = x; for (let y = 147; y < 158; y++) { c.px(X, y, IN.ink); if (r() < 0.45) X += r() < 0.5 ? 1 : -1 } if (r() < 0.7) introTuft(c, x + 1, 149, 4, IN.g3, IN.g4, 2) }
  for (let x = 566; x < 800; x += 26) c.hline(x, 152, 9 - Math.floor(r() * 4), IN.road3)
  // prasklina, do které žalud nakonec zapadne
  c.poly([686, 150, 694, 150, 692, 158, 688, 158], IN.ink); c.px(685, 150, IN.road3); c.px(695, 150, IN.road3)

  // ---- opuštěná ves (0–300)
  introTree(c, 52, 128, 22, -Math.PI / 2, 3, IN.dark, c.rng(8)); c.vline(54, 106, 22, "#4a3a58")
  // plot: laťky, některé spadlé nebo nakřivo
  c.hline(8, 136, 128, IN.wall); c.hline(8, 141, 128, IN.wall)
  for (let x = 10, i = 0; x < 136; x += 6, i++) {
    if (i % 7 === 4 || i === 12) continue
    const lean = i % 5 === 2 ? 2 : i === 9 ? -3 : 0
    c.line(x, 146, x + lean, 132 + (i % 3), IN.wall2); c.line(x + 1, 146, x + lean + 1, 133 + (i % 3), IN.rim)
  }
  c.line(88, 146, 100, 144, IN.wall2); c.line(60, 147, 70, 146, IN.wall2)
  // chalupa s propadlou střechou
  c.rect(150, 112, 72, 34, IN.wall); c.rect(206, 112, 16, 34, IN.wall2); c.vline(221, 112, 34, IN.rim); c.vline(220, 112, 34, "#a86a6c")
  for (let y = 116; y < 146; y += 5) c.hline(150, y, 56, "#252242")
  c.poly([144, 113, 172, 88, 190, 96, 184, 104, 196, 113], "#3a2a44"); c.line(144, 113, 172, 88, "#5a4460")
  for (let k = 0; k < 6; k++) c.line(150 + k * 6, 110 - k * 4, 162 + k * 6, 112, "#2c2038")
  // díra ve střeše: trčící krokve a nebe za nimi
  c.line(190, 96, 206, 90, "#5a4460"); c.line(196, 113, 208, 93, "#5a4460"); c.line(206, 112, 216, 96, "#5a4460"); c.line(216, 96, 228, 113, IN.rim); c.line(200, 104, 220, 104, "#5a4460")
  c.rect(160, 84, 6, 12, IN.wall2); c.vline(165, 84, 12, IN.rim); c.hline(159, 83, 8, IN.wall2)
  // okno s vyvrácenou okenicí, pootevřené dveře
  c.rect(162, 122, 10, 10, IN.ink); c.vline(167, 122, 10, IN.wall2); c.hline(162, 127, 10, IN.wall2); c.poly([173, 121, 178, 124, 177, 135, 173, 132], "#4a3a58")
  c.rect(188, 126, 11, 20, IN.ink); c.poly([199, 126, 204, 129, 204, 147, 199, 146], "#4a3a58"); c.px(202, 137, IN.rim)
  // břečťan po zdi
  for (let k = 0; k < 46; k++) { const x = 150 + Math.floor(r() * 14 * (1 + r())), y = 146 - Math.floor(r() * (36 - (x - 150))); if (y > 112) c.px(x, y, r() < 0.3 ? IN.g4 : IN.g3) }
  // studna s rumpálem a káď na boku
  c.rect(250, 134, 14, 10, "#4a4860"); c.hline(250, 134, 14, IN.road3); c.vline(263, 134, 10, IN.rim); c.vline(251, 120, 14, IN.wall2); c.vline(262, 120, 14, IN.wall2); c.poly([248, 121, 257, 115, 266, 121], "#3a2a44"); c.vline(257, 121, 8, "#5a4460")
  c.ellipse(282, 142, 5, 4, "#3a2a44"); c.vline(281, 139, 7, "#5a4460"); c.px(287, 142, IN.rim)

  // ---- pole (300–560): zarostlé brázdy, suché stonky, pluh v trávě; strašák je zvlášť (intro_crow)
  for (let k = 0; k < 14; k++) { const x0 = 306 + k * 18; c.line(x0 + 30, 124, x0, 144, IN.g0); c.line(x0 + 31, 124, x0 + 1, 144, IN.g3) }
  for (let k = 0; k < 44; k++) { const x = 304 + Math.floor(r() * 250), y = 128 + Math.floor(r() * 16), h = 5 + Math.floor(r() * 7); c.line(x, y, x + 2, y - h, "#8a7a58"); c.px(x + 2, y - h, "#d8b868"); if (r() < 0.4) c.line(x + 1, y - h + 3, x + 4, y - h + 2, "#8a7a58") }
  c.line(338, 144, 356, 134, IN.rust1); c.line(356, 134, 368, 136, IN.rust1); c.poly([334, 145, 342, 139, 344, 146], IN.rust0); c.circ(366, 141, 4, IN.rust0); c.ring?.(366, 141, 4, IN.rust2); c.px(368, 138, IN.rust3)
  // ---- silnice (560–800): nakloněná cedule, rezavý stroj
  c.line(604, 146, 610, 112, "#4a4860"); c.line(605, 146, 611, 112, IN.rim); c.poly([600, 110, 620, 113, 619, 123, 599, 120], "#5a5a7c"); c.line(600, 110, 620, 113, IN.road3); c.line(604, 115, 614, 117, IN.ink); c.px(617, 121, IN.rust2)
  // stroj: zadní velké kolo, kapota, kabina s vytlučeným oknem, komín
  const T = 706
  c.rect(T + 18, 120, 44, 14, IN.rust1); c.hline(T + 18, 120, 44, IN.rust2); c.rect(T + 40, 124, 24, 12, IN.rust1); c.vline(T + 63, 122, 14, IN.rust3)
  for (let k = 0; k < 5; k++) c.vline(T + 44 + k * 4, 125, 8, IN.rust0)
  c.rect(T + 8, 100, 26, 22, IN.rust1); c.rect(T + 11, 103, 20, 13, IN.ink); c.hline(T + 8, 100, 27, IN.rust2); c.vline(T + 34, 100, 22, IN.rust3); c.line(T + 12, 115, T + 20, 104, "#4a4a70"); c.line(T + 22, 115, T + 26, 110, "#4a4a70")
  c.vline(T + 50, 106, 14, IN.rust0); c.vline(T + 51, 106, 14, IN.rust2); c.hline(T + 49, 105, 4, IN.rust0)
  c.circ(T + 20, 135, 14, IN.ink); c.circ(T + 20, 135, 9, IN.rust0); c.circ(T + 20, 135, 6, IN.rust1); c.circ(T + 20, 135, 2, IN.rust3)
  for (let a = 0; a < 6.28; a += 0.37) c.px(Math.round(T + 20 + Math.cos(a) * 14), Math.round(135 + Math.sin(a) * 14), a > 4.6 || a < 0.6 ? IN.rim : "#34365a")
  c.circ(T + 56, 141, 8, IN.ink); c.circ(T + 56, 141, 4, IN.rust1); c.px(T + 56, 141, IN.rust3)
  for (let a = -1.4; a < 0.5; a += 0.3) c.px(Math.round(T + 56 + Math.cos(a) * 8), Math.round(141 + Math.sin(a) * 8), IN.rim)
  // rez stéká pod okny, šlahouny lezou po kapotě
  for (const x of [T + 22, T + 30, T + 47, T + 58]) c.vline(x, 121, 3 + (x % 4), IN.rust0)
  for (let k = 0; k < 30; k++) { const x = T + 36 + Math.floor(r() * 28), y = 134 - Math.floor(r() * Math.max(1, (x - T - 36) / 2)); c.px(x, y, r() < 0.35 ? IN.g4 : IN.g3) }
  // trsy trávy podél cesty a po louce
  for (let k = 0; k < 150; k++) { const x = Math.floor(r() * 800), y = r() < 0.5 ? 146 : 126 + Math.floor(r() * 18); if (x > 150 && x < 222 && y < 146) continue; introTuft(c, x, y, 3 + Math.floor(r() * 4), r() < 0.5 ? IN.g3 : IN.g2, r() < 0.2 ? IN.g4 : null, 2) }
})

// Popředí ve třech snímcích pod sebou: tráva a bodláky se ohýbají po větru.
scene("intro_fore", { w: 800, h: 540 }, (c) => {
  for (let f = 0; f < 3; f++) {
    const r = c.rng(17), oy = f * 180
    for (let x = 0; x < 800; x++) c.vline(x, oy + 172 + Math.round(Math.sin(x / 19) * 2 + Math.sin(x / 7)), 12, IN.ink)
    for (let k = 0; k < 190; k++) {
      const x = Math.floor(r() * 800), h = 6 + Math.floor(r() * 16), stiff = 0.5 + r(), lit = r() < 0.18
      const tx = x + Math.round((2 + f * 2.2 * stiff) * h / 9)
      c.line(x, oy + 176, tx, oy + 176 - h, IN.ink); if (h > 14) c.line(x + 1, oy + 176, tx + 1, oy + 177 - h, IN.ink)
      if (lit) c.px(tx, oy + 176 - h, "#5a6a70")
      if (h > 17) { c.rect(tx - 1, oy + 174 - h, 3, 3, IN.ink); c.px(tx + 1, oy + 174 - h, "#8a6a90") }
    }
  }
})

// Strašák ve třech snímcích vedle sebe (40 × 58): kůl nakřivo, hadry a klobouk vlají doprava.
scene("intro_crow", { w: 120, h: 58 }, (c) => {
  for (let f = 0; f < 3; f++) {
    const ox = f * 40, w = f - 1
    c.line(ox + 15, 57, ox + 18, 12, "#3a2a44", 2); c.line(ox + 6, 24, ox + 30, 20, "#3a2a44", 2)
    // kabát: cípy vlají
    c.poly([ox + 11, 23, ox + 25, 20, ox + 27 + w, 34, ox + 30 + w * 2, 44, ox + 24 + w, 42, ox + 20 + w, 47, ox + 15, 41, ox + 11, 45], "#4a3a66")
    c.poly([ox + 22, 21, ox + 25, 20, ox + 27 + w, 34, ox + 30 + w * 2, 44, ox + 27 + w, 43], "#a86a7c")
    c.line(ox + 13, 27, ox + 14, 38, "#2c2444"); c.px(ox + 18, 30, IN.rim); c.px(ox + 18, 35, IN.rim)
    // rukávy s třásněmi
    c.poly([ox + 6, 23, ox + 11, 23, ox + 11, 28, ox + 5 + w, 31], "#4a3a66"); c.poly([ox + 25, 20, ox + 31, 19, ox + 34 + w, 26 + w, ox + 30 + w, 29, ox + 26, 25], "#a86a7c")
    c.line(ox + 31, 19, ox + 37 + w, 22 + w, "#d8b868"); c.line(ox + 5, 24, ox + 3 + w, 28, "#8a7a58")
    // pytlová hlava, klobouk
    c.circ(ox + 18, 13, 5, "#8a7a68"); c.rect(ox + 20, 10, 3, 7, "#d8b888"); c.px(ox + 16, 12, IN.ink); c.px(ox + 20, 12, IN.ink); c.hline(ox + 16, 15, 5, IN.ink)
    c.hline(ox + 10, 8, 17, "#2c2444"); c.poly([ox + 13, 8, ox + 15, 2, ox + 21 + w, 1, ox + 23, 8], "#2c2444"); c.px(ox + 26, 8, IN.rim)
    c.line(ox + 22, 17, ox + 27 + w * 2, 19 + w, "#b84858")
  }
})

// ---- detail: prasklina v silnici za jarního rána. Žalud a klíček jsou zvlášť (intro_sprout).
scene("intro_close", { w: 320, h: 180 },
  grad(0, 0, 320, 92, ["#6a8ac8", "#9ab0d8", "#d8c8c0", "#f8d8a0", "#fff0c0"], "v", 0.5),
  (c) => {
    const r = c.rng(4)
    c.circ(166, 84, 16, "#fff8d8")
    introRidge(c, 31, 82, 5, "#9aa8b8", 320, 30); introRidge(c, 33, 88, 3, "#6f9a78", 320, 20)
    // louka za silnicí, rozmazaná dálkou
    c.rect(0, 94, 320, 20, "#5a9a58"); for (let x = 0; x < 320; x++) { c.vline(x, 92 + Math.round(Math.sin(x / 13) * 1.5 + Math.sin(x / 5)), 4, "#5a9a58"); if (x % 9 === 3) c.px(x, 96 + (x % 4), "#fff0a0") }
    // silnice zblízka: desky, hrana ke slunci, kamínky
    c.rect(0, 110, 320, 70, "#6a6c84"); c.hline(0, 110, 320, "#b8b4c0"); c.hline(0, 111, 320, "#8a8aa0"); c.rect(0, 160, 320, 20, "#565870")
    for (let k = 0; k < 90; k++) { const x = Math.floor(r() * 320), y = 114 + Math.floor(r() * 62); c.px(x, y, r() < 0.5 ? "#8a8aa0" : "#565870") }
    // hlavní prasklina s hlínou a vedlejší vlasové praskliny
    let pts = []; for (let x = 0, y = 150; x <= 320; x += 8) { y += (r() - 0.5) * 6; y += (146 - y) * 0.2; pts.push([x, x > 116 && x < 210 ? 142 : y]) }
    for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; c.line(x0, Math.round(y0), x1, Math.round(y1), "#2a2238", 2); c.line(x0, Math.round(y0) + 2, x1, Math.round(y1) + 2, "#b8b4c0") }
    c.poly([108, 140, 146, 131, 184, 132, 218, 141, 204, 153, 160, 158, 120, 151], "#2a2238")
    c.poly([116, 143, 146, 136, 184, 137, 210, 143, 198, 150, 160, 154, 126, 149], "#4a3428"); for (let k = 0; k < 26; k++) c.px(126 + Math.floor(r() * 72), 141 + Math.floor(r() * 10), "#6e4e38")
    for (const [x, y, dx] of [[60, 148, -1], [230, 146, 1], [270, 150, 1]]) { let X = x; for (let Y = y; Y > y - 26; Y--) { c.px(X, Y, "#3a3450"); if (r() < 0.5) X += dx } }
    // obrovské kolo stroje na kraji záběru
    c.circ(338, 96, 78, "#1e2030"); c.circ(338, 96, 52, "#5a2e2c"); c.circ(338, 96, 44, "#8a4a36")
    for (let a = 2.0; a < 4.4; a += 0.09) { const x = 338 + Math.cos(a) * 77, y = 96 + Math.sin(a) * 77; c.line(Math.round(x), Math.round(y), Math.round(x + Math.cos(a) * -7), Math.round(y + Math.sin(a) * -7), a < 3.3 ? "#3a3c54" : "#14141e") }
    for (let k = 0; k < 40; k++) { const a = 2.2 + r() * 2, d = 44 + r() * 8; c.px(Math.round(338 + Math.cos(a) * d), Math.round(96 + Math.sin(a) * d), "#e08a50") }
    // tráva v popředí a první sedmikrásky
    for (let k = 0; k < 70; k++) { const x = Math.floor(r() * 320); if (x > 96 && x < 228) continue; const h = 10 + Math.floor(r() * 26), tx = x + Math.round((r() - 0.3) * h / 3); c.line(x, 180, tx, 180 - h, r() < 0.5 ? "#2e6a40" : "#3f8a48", 2); c.px(tx, 180 - h, "#a8d868") }
    for (const [x, y] of [[40, 150], [84, 162], [250, 156]]) { c.rect(x - 1, y - 1, 3, 3, "#ffffff"); c.px(x, y, "#f2c230") }
  })

// Žalud v prasklině pukne a vyžene klíček se dvěma dubovými listy: 12 snímků vedle sebe (80 × 100), poslední dva se kývají.
const introOakLeaf = (c, x, y, a, len, col, dark, rib) => {
  const cs = Math.cos(a), sn = Math.sin(a)
  for (let i = 0; i <= len; i++) {
    const t = i / len, w = Math.sin(t * Math.PI) ** 0.6 * len * 0.3 * (0.72 + 0.28 * Math.cos(t * Math.PI * 5))
    for (let j = -Math.round(w); j <= Math.round(w); j++) c.px(Math.round(x + cs * i - sn * j), Math.round(y + sn * i + cs * j), j > 0 ? dark : col)
  }
  c.line(Math.round(x), Math.round(y), Math.round(x + cs * len), Math.round(y + sn * len), rib)
}
scene("intro_sprout", { w: 1440, h: 130 }, (c) => {
  for (let f = 0; f < 12; f++) {
    const ox = f * 120, sway = f === 10 ? 1 : f === 11 ? -1 : 0
    introAcorn(c, ox + 52, 100, 26, 18, 0.15, f === 0 ? 0 : f === 1 ? 1 : 2)
    if (f < 2) continue
    // stonek roste ze špičky, nejdřív s háčkem, pak se narovná
    const H = Math.min(1, (f - 1) / 8) * 70, bx = ox + 78, by = 100
    let tx = bx, ty = by
    for (let i = 0; i <= H; i++) {
      const t = i / 70; tx = bx + Math.round(Math.sin(t * 2.6) * 9 - t * 14 + sway * t * 3); ty = by - i
      c.px(tx - 1, ty, i < 10 ? "#f4f0c8" : "#8ed65a"); c.px(tx, ty, "#6cc24c"); c.px(tx + 1, ty, "#3f9440")
    }
    if (f < 6) { c.rect(tx - 3, ty - 2, 4, 2, "#8ed65a"); c.rect(tx - 5, ty - 1, 3, 4 + (f > 3 ? 2 : 0), "#6cc24c"); c.px(tx - 5, ty - 1, "#c8f08a") }
    else {
      const L = Math.round((f >= 9 ? 1 : (f - 5) / 4) * 30)
      introOakLeaf(c, tx, ty, -0.5 + sway * 0.12, L, "#8ed65a", "#57ad43", "#c8f08a")
      introOakLeaf(c, tx, ty, Math.PI + 0.42 + sway * 0.12, Math.round(L * 0.8), "#a8e070", "#6cc24c", "#e0f8a8")
      c.rect(tx - 1, ty - 3, 2, 3, "#c8f08a")
    }
  }
})
