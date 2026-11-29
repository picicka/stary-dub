// ---------------------------------------------------------------- přechody na vodě, měkké okraje mlhy a drobnosti
// Přechod: roztřepený jazyk mělčí vody přes hranu i do sousedního pole (kreslí se na pole s hlubší vodou).
const hash2 = (x, y, s) => {
  let n = (Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(s + 7, 1274126177)) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const blend = (name, body, rim, speck, seed, width = 3) => {
  for (let i = 0; i < 6; i++) sprite(`blend_${name}_${i}`, { w: 32, h: 32 }, (c) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      if (!inHex(x, y)) continue
      const d = edgeDist(i, x, y), t = edgeAlong(i, x, y)
      const wv = Math.sin(t * 0.8 + seed + i * 1.7) * 1.3 + Math.sin(t * 0.31 + seed * 2 + i) * 1.0 + (hash2(x, y, seed + i) - 0.5) * 1.3
      const reach = width + wv
      if (d < reach - 1) c.px(x, y, body)
      else if (d < reach) c.px(x, y, rim)
      else if (speck && d < reach + 3.5 && hash2(x, y, seed + i + 9) < 0.09) c.px(x, y, speck)
    }
  })
}
// na vodě: hlubina < oceán < pobřežní vody
blend("coast_ocean", "c", "C", "C", 7, 3.4)
blend("ocean_deep", "o", "o", "o", 8, 3.4)

// Měkký okraj mlhy a zastínění: bílý roztřepený pruh podél hrany i, hra jej obarví (viz MapScene.syncSoft).
for (let i = 0; i < 6; i++) sprite("soft_" + i, { w: 32, h: 32 }, (c) => {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (!inHex(x, y)) continue
    const d = edgeDist(i, x, y), t = edgeAlong(i, x, y)
    const taper = Math.max(0, 1 - (Math.abs(t) / 9.5) ** 2)
    const reach = 1 + taper * (3.6 + Math.sin(t * 0.8 + i * 1.7) * 1.6 + Math.sin(t * 0.33 + i) * 1.2 + (hash2(x, y, i) - 0.5) * 1.2)
    if (d < reach - 1.6 || (d < reach && (x + y) % 2 === 0)) c.px(x, y, "#ffffff")
  }
})

// Drobnosti na prázdných polích. Předměty mají obrys, porost u země ne.
sprite("d_rock_1", { outline: "k" }, `
  .Wu.
  WuuT
  uutT`)
sprite("d_rock_2", { outline: "k" }, `
  ..W..
  .WutT
  WuutT`)
sprite("d_rock_s", { outline: "k" }, `
  .zS.
  zsSZ
  sSSZ`)
sprite("d_bush_1", { outline: "k" }, `
  .hg..
  hgGGH
  gGGHH`)
sprite("d_bush_2", { outline: "k" }, `
  .hgh.
  hgGgG
  gGrGH
  .GHH.`)
sprite("d_stump", { outline: "k" }, `
  LlL
  lbB`)
sprite("d_cactus", { outline: "k" }, `
  ..g.
  g.gG
  gGgG
  .gG.
  ..g.
  ..G.`)
sprite("d_drybush", { outline: "k" }, `
  l.b.l
  .lbl.
  ..b..`)
sprite("d_bones", { outline: "k" }, `
  w.W.
  .wW.
  w..W`)
sprite("d_flowers_1", `
  w...x
  G.w.G
  ..G..`)
sprite("d_flowers_2", `
  r..r.
  G.rG.
  ..G..`)
sprite("d_flowers_3", `
  x.y..
  P.Px.
  ...P.`)
sprite("d_grass_1", `
  h.h..h
  GhGhG.
  .G.GG.`)
sprite("d_grass_2", `
  q.q..q
  PqPqP.
  .Q.PQ.`)
sprite("d_pebbles", `
  u...
  t.W.
  ..t.`)
