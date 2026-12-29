// ---------------------------------------------------------------- jemná podoba hotových obrázků (`h2_<jméno>`)
// Co nemá vlastní kresbu ve dvojnásobném rozlišení (drobnosti, zvýraznění hexů, hranice, cesty, značky, nářadí,
// efekty, ruiny, tábor, div světa), se převádí z hotového obrázku: přečte se jeho výsledná podoba i s obrysem,
// zvětší se s vyhlazením šikmých hran, plochy dostanou světlo a stín a obrys se ztenčí na jeden bod.
// Stejný postup jako `hdGrid` v art.px.js, jen nad pixely místo nad zápisem kresby.
const hd2 = (name, frame, w, h) => sprite("h2_" + name + (frame === null ? "" : "_" + frame), { w: w * 2, h: h * 2 }, (c) => {
  c.stamp(name, 0, 0, frame === null ? undefined : { frame })
  const hex = (v) => "#" + [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].map((n) => n.toString(16).padStart(2, "0")).join("")
  const src = []
  for (let y = 0; y < h; y++) { const row = []; for (let x = 0; x < w; x++) { const k = c.key(x, y); row.push(k === "?" ? hex(c.get(x, y)) : k) } src.push(row) }
  c.rect(0, 0, w, h, "_")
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
    if (K === ".") continue
    const up = bat(x, y - 1), left = bat(x - 1, y), down = bat(x, y + 1), right = bat(x + 1, y)
    if (K === "k") {
      // obrys byl po zvětšení dva body silný: vnější bod (sousedí s průhlednem a naproti má zase obrys) odpadne
      if ((up === "." && down === "k") || (down === "." && up === "k") || (left === "." && right === "k") || (right === "." && left === "k")) out[y][x] = "."
      continue
    }
    if (K.length > 1 || K === "M") continue      // barvy mimo paletu (poloprůhledné stíny, bílá k obarvení) zůstávají
    const open = (n) => n === "." || n === "k" || !hdSame(n, K)
    const lit = open(up) || open(left), dark = open(down) || open(right)
    if (lit && !dark && down === K && right === K && K !== "N") out[y][x] = hdLighter(K)
    else if (dark && !lit && up === K && left === K) out[y][x] = hdDarker(K)
  }
  // Ztenčení na šikminách někde obrys přeruší: kde má obrázek obrys, doplní se zpátky do mezer.
  let edge = 0, edgeK = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const K = src[y][x]
    if (K === "." || !(at(x, y - 1) === "." || at(x, y + 1) === "." || at(x - 1, y) === "." || at(x + 1, y) === ".")) continue
    edge++; if (K === "k") edgeK++
  }
  if (edge && edgeK / edge > 0.6) {
    const oat = (x, y) => (x < 0 || y < 0 || x >= w * 2 || y >= h * 2 ? "." : out[y][x])
    const fill = []
    for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) {
      if (out[y][x] !== ".") continue
      if ([oat(x, y - 1), oat(x, y + 1), oat(x - 1, y), oat(x + 1, y)].some((n) => n.length === 1 && n !== "." && n !== "k")) fill.push([x, y])
    }
    for (const [x, y] of fill) out[y][x] = "k"
  }
  for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) if (out[y][x] !== ".") c.px(x, y, out[y][x])
})
// Stezky (`h2_road_*`) mají jemnou podobu kreslenou přímo v overlays.px.js.
// Zdrojové obrázky a jejich rozměry (u animací číslo snímku). Když se změní velikost zdroje, je třeba ji opravit i tady.
const HD2 = [["d_rock_1",null,6,5],["d_rock_2",null,7,5],["d_rock_s",null,6,5],["d_bush_1",null,7,5],["d_bush_2",null,7,6],["d_stump",null,5,4],["d_cactus",null,6,8],["d_drybush",null,7,5],["d_bones",null,6,5],["d_flowers_1",null,5,3],["d_flowers_2",null,5,3],["d_flowers_3",null,5,3],["d_grass_1",null,6,3],["d_grass_2",null,6,3],["d_pebbles",null,4,3],
  ["f_ruins",null,32,48],["i_job",null,32,48],["f_hut",null,32,48],["f_camp",null,32,48],["f_camp_w",null,32,48],["f_wonder",null,32,48],["f_oak_0",null,32,48],["f_oak_1",null,32,48],["f_oak_2",null,32,48],["f_oak_3",null,48,64],["f_sling",null,32,48],["f_sling_0",null,32,48],["f_wild_1",null,32,48],["f_wild_2",null,32,48],["fx_bigacorn",null,11,13],["i_clear",null,32,48],["i_ruin",null,32,48],
  ["f_m_dam",null,32,48],["f_m_anthill",null,32,48],["f_m_honey",null,32,48],["f_m_burrow",null,32,48],["f_m_vault",null,32,48],["f_m_owlnest",null,32,48],["f_m_circle",null,32,48],["f_m_roots",null,32,48],["f_m_beacon",null,32,48],["f_m_icecave",null,32,48],["f_m_mazeroot",null,32,48],["f_m_mound",null,32,48],["f_m_scarecrow",null,32,48],["f_m_belfry",null,32,48],["f_m_amber",null,32,48],["f_m_machine",null,32,48],["f_m_site",null,32,48],
  ["hex_cursor",0,32,32],["hex_cursor",1,32,32],["hex_move",null,32,32],["hex_attack",null,32,32],["hex_worked",null,32,32],
  ["border_0",null,32,32],["border_1",null,32,32],["border_2",null,32,32],["border_3",null,32,32],["border_4",null,32,32],["border_5",null,32,32],
  ["fog",null,36,36],["mark_worked",null,32,32],["ic_tip",null,12,12],["path_dot",null,6,6],
  ["tool_pick",null,11,13],["tool_hoe",null,9,13],["tool_hammer",null,9,12],["tool_shovel",null,7,14],["tool_saw",null,15,7],
  ["mk_rank1",null,7,5],["mk_rank2",null,7,8],["mk_rank3",null,7,11],["mk_promo",null,9,9],["mk_up",null,9,9],["mk_fort",null,9,9],["mk_ice",null,9,9],["mk_range2",null,7,4],["mk_range3",null,10,4],["mk_fast",null,8,7],["mk_z",null,5,6],
  ["role_scout",null,11,11],["role_foot",null,11,11],["role_heavy",null,11,11],["role_spike",null,11,11],["role_bow",null,11,11],["role_fast",null,11,11],["role_fastbow",null,11,11],["role_siege",null,11,11],["role_ram",null,11,11],["role_ship",null,11,11],["role_shipbow",null,11,11],
  ["fx_slash",0,16,16],["fx_slash",1,16,16],["fx_slash",2,16,16],["fx_slash",3,16,16],["fx_hit",0,16,16],["fx_hit",1,16,16],["fx_hit",2,16,16],["fx_hit",3,16,16],["fx_hit",4,16,16],
  ["fx_smoke",0,16,16],["fx_smoke",1,16,16],["fx_smoke",2,16,16],["fx_smoke",3,16,16],["fx_arrow",null,9,3],["fx_rock",null,5,5],
  ["fx_boulder",null,7,6],["fx_pebble",null,2,2],["fx_bone",null,7,4],["fx_clod",null,5,4],["fx_acorn",null,3,3],["fx_nut",null,3,3],["fx_shell",null,5,4],["fx_grain",null,2,1],["fx_splinter",null,6,1],["fx_log",null,10,3],["fx_harpoon",null,11,3]]
for (const [name, frame, w, h] of HD2) hd2(name, frame, w, h)
// Otočené a protažené střely (art/overlays.px.js): čtvrtotáčka prohodí šířku s výškou.
for (const [name, w, h] of [["fx_rock", 5, 5], ["fx_boulder", 7, 6], ["fx_bone", 7, 4], ["fx_clod", 5, 4], ["fx_acorn", 3, 3], ["fx_nut", 3, 3], ["fx_shell", 5, 4], ["fx_log", 10, 3]])
  for (let k = 1; k <= 3; k++) hd2(`${name}_r${k}`, null, k % 2 ? h : w, k % 2 ? w : h)
for (const [name, w, h] of [["fx_arrow_s", 13, 3], ["fx_harpoon_s", 17, 3], ["fx_splinter_s", 10, 1]]) hd2(name, null, w, h)
// Nářadí hrabáčů v předkreslených úhlech (art/units.px.js, `toolSprite`).
for (const [name, size] of TOOL_SIZES) for (let k = 0; k < 24; k++) hd2(`${name}_a${k}`, null, size, size)

// Měkký okraj mlhy a zastínění v jemné podobě: stejný vzorec jako `soft_i` (art/blend.px.js) vzorkovaný po půl bodu,
// takže roztřepení i rozptyl na kraji jsou dvakrát jemnější.
for (let i = 0; i < 6; i++) sprite("h2_soft_" + i, { w: 64, h: 64 }, (c) => {
  for (let Y = 0; Y < 64; Y++) for (let X = 0; X < 64; X++) {
    if (!inHex(X >> 1, Y >> 1)) continue
    const x = (X + 0.5) / 2 - 0.5, y = (Y + 0.5) / 2 - 0.5
    const d = edgeDist(i, x, y), t = edgeAlong(i, x, y)
    const taper = Math.max(0, 1 - (Math.abs(t) / 9.5) ** 2)
    const reach = 1 + taper * (3.6 + Math.sin(t * 0.8 + i * 1.7) * 1.6 + Math.sin(t * 0.33 + i) * 1.2 + (hash2(X, Y, i) - 0.5) * 1.0)
    if (d < reach - 1.6 || (d < reach && (X + Y) % 2 === 0)) c.px(X, Y, "#ffffff")
  }
})

// Úvodní obrazovka v jemné podobě: stejný převod nad celou scénou (pixelová kresba bez oblohy a moře, ty jsou hladké).
hd2("title_b_fg", null, 320, 180)

// Zvířecí sídla v jemné grafice: převod z kreseb v kin.px.js; rody s vlastní jemnou kresbou (kinhd.px.js) se v létě přeskočí.
for (const pre of ["kcity", "wkcity"]) for (const kin of Object.keys(KCITY)) for (let i = 1; i <= 3; i++) for (const f of ["", "_f"]) if (pre !== "kcity" || !KCITY_HD[kin]) hd2(`${pre}_${kin}_${i}${f}`, null, 32, 48)
