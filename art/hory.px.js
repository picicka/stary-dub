// ---------------------------------------------------------------- hory a pahorky (skalní masivy, hřbety)
// Hory i pahorky se nekreslí ručně: každá podoba je malý výškový model (pár hranatých jehlanů s nestejně strmými
// stěnami), který se promítne šikmo shora a vystínuje podle sklonu stěny – světlo zleva shora jako všude jinde.
// Stejný model se vzorkuje jednou hrubě (S = 1) a jednou jemně (S = 2), takže obě grafiky mají tutéž horu.
// Zrcadlit obrázek ve hře nejde (světlo by přišlo zprava), proto je podob víc a hra mezi nimi vybírá podle pole.
const hrng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
const hnoise = (x, y, k) => { const n = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return n - Math.floor(n) }

// Lámaný šum: hodnoty lineárně proložené po trojúhelnících dávají rovné plošky s ostrými hranami (skála, ne kužel).
const triNoise = (seed, cell) => (x, z, k) => {
  const u = (x * 0.92 + z * 0.4) / cell + 50, v = (z * 0.85 - x * 0.33) / cell + 50
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j
  const g = (a, b) => hnoise(a, b, seed + k)
  return fu + fv < 1 ? g(i, j) + (g(i + 1, j) - g(i, j)) * fu + (g(i, j + 1) - g(i, j)) * fv
    : g(i + 1, j + 1) + (g(i, j + 1) - g(i + 1, j + 1)) * (1 - fu) + (g(i + 1, j) - g(i + 1, j + 1)) * (1 - fv)
}
// Hřeben: lomená čára bodů [x, z, výška] v půdorysu; výška svahu klesá se vzdáleností od ní (`slope` bodů na bod).
// Vzdálenost se neměří kružnicí, ale kosočtvercem natočeným o `rot`: svah pak tvoří rovné stěny a hrany mezi nimi
// (jedna míří k divákovi a dělí osvětlenou levou stěnu od zastíněné pravé), ne kužel.
const ridgeH = (pts, slope, rot, x, z) => {
  let best = -1e9
  const cs = Math.cos(rot), sn = Math.sin(rot)
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0, h0] = pts[i], [x1, z1, h1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)))
    const ex = x - x0 - dx * t, ez = z - z0 - dz * t
    const v = h0 + (h1 - h0) * t - (Math.abs(ex * cs + ez * sn) + 0.9 * Math.abs(ez * cs - ex * sn)) * slope
    if (v > best) best = v
  }
  return best
}
// Model masivu: hlavní hřeben `crest` (vrcholy a sedla) a z něj dopředu sbíhající žebra, která lámou čelní stěnu
// na střídavě osvětlené a zastíněné plochy.
const massif = (seed, crest, o = {}) => {
  crest = crest.map(([x, z, h]) => [16 + (x - 16) * (o.wide ?? 1.12), z, h * (o.tall ?? 0.92)])
  const r = hrng(seed), tri = triNoise(seed, o.cell ?? 7), sl0 = o.slope ?? 2.3, ridges = [[crest, sl0, (r() - 0.5) * 0.5]]
  const at = (t) => { const f = t * (crest.length - 1), i = Math.min(crest.length - 2, Math.floor(f)), k = f - i; return crest[i].map((v, j) => v + (crest[i + 1][j] - v) * k) }
  const n = o.spurs ?? 3
  for (let k = 0; k < n; k++) {
    const [x0, z0, h0] = at((k + 0.25 + r() * 0.5) / n)
    const lean = (r() - 0.5) * 8, len = 7 + r() * 5, mid = 0.4 + r() * 0.2
    // žebro: od hřebene dopředu, v půli se zalomí a klesá k patě
    ridges.push([[[x0, z0, h0 * (0.78 + r() * 0.14)], [x0 + lean * mid + (r() - 0.5) * 2.5, z0 + len * mid, h0 * (0.5 + r() * 0.2)], [x0 + lean, z0 + len, 2]], sl0 * (0.85 + r() * 0.4), (r() - 0.5) * 0.9])
    // občas i krátké žebro dozadu, ať hřeben není nůž
    if (r() < 0.5) ridges.push([[[x0, z0, h0 * 0.8], [x0 - lean * 0.5, z0 - 4 - r() * 3, 0.5]], sl0 * 1.3, (r() - 0.5) * 0.9])
  }
  const amp = o.amp ?? 2.4, warp = o.warp ?? 3
  return (x, z) => {
    const wx = x + (tri(x * 0.8, z * 0.8, 5) - 0.5) * warp, wz = z + (tri(x * 0.8, z * 0.8, 9) - 0.5) * warp
    let h = -1e9; for (const [pts, sl, rot] of ridges) { const v = ridgeH(pts, sl, rot, wx, wz); if (v > h) h = v }
    // masiv nesmí přetéct z pole do stran ani dopředu (pláže, voda sousedů)
    h -= Math.max(0, Math.abs(x - 16) - (o.half ?? 13.5)) * 2 + Math.max(0, z - (o.front ?? 10)) * 2
    h += (tri(x, z, 1) - 0.5) * amp * Math.max(0, Math.min(1, h / 6))
    // skalní lavice: stěna se po výšce střídavě láme do strmějších a povlovnějších pásů (vodorovná kresba vrstev)
    return h > 1 ? h + Math.sin(h * (o.band ?? 0.95) + tri(x * 0.6, z * 0.6, 3) * 7) * (o.ledge ?? 0) : h
  }
}

// Vykreslení modelu: sloupec po sloupci odpředu dozadu (co je blíž, zakrývá). `cy` = řádek, kde leží střed úpatí.
// `tone(b, h, x, z, X, Y)` vrací barvu podle osvětlení b (−1…1) a výšky; `edge(lit)` barvu obrysu.
// `full`: obrys i zespodu (tvrdý tmavý obrys jako u stromů a sídel).
const reliefDraw = (c, S, hf, cy, W, Hh, tone, edge, zr = 16, full = false) => {
  const buf = new Array(W * S * Hh * S).fill(null), w = W * S, hh = Hh * S
  const e = 0.35
  for (let X = 0; X < w; X++) {
    const x = (X + 0.5) / S
    let horizon = hh
    for (let zi = zr * S * 2; zi >= -zr * S * 2; zi--) {
      const z = zi / (S * 2)
      const h = hf(x, z)
      if (h <= 0) continue
      const sy = Math.round((cy + z * 0.5 - h) * S)
      if (horizon === hh) horizon = Math.round((cy + z * 0.5) * S) + 1   // nejbližší bod: pata na zemi
      if (sy >= horizon) continue
      // sklon stěny → světlo zleva shora a trochu zepředu
      const nx = -(hf(x + e, z) - hf(x - e, z)) / (2 * e), nz = -(hf(x, z + e) - hf(x, z - e)) / (2 * e)
      const len = Math.hypot(nx, 1, nz)
      const b = (nx * -0.74 + 0.5 + nz * 0.22) / len
      for (let Y = Math.max(0, sy); Y < horizon; Y++) buf[Y * w + X] = tone(b, h, x, z, X, Y)
      horizon = sy
    }
  }
  const at = (X, Y) => (X < 0 || Y < 0 || X >= w || Y >= hh ? null : buf[Y * w + X])
  for (let Y = 0; Y < hh; Y++) for (let X = 0; X < w; X++) {
    const k = buf[Y * w + X]
    if (!k) continue
    const openL = !at(X - 1, Y), openR = !at(X + 1, Y), openU = !at(X, Y - 1)
    c.px(X, Y, edge && (openL || openR || openU || (full && !at(X, Y + 1))) ? edge(!openR && (openL || openU), k) : k)
  }
  return at
}

// ---- hory
// Suť u paty: stín vržený vpravo dolů, ztmavlá udusaná zem těsně u skály a balvany s oblázky před ní –
// místo zeleného podstavce, takže hora sedí stejně dobře na trávě, na poušti i na sněhu.
const scree = (S, hf, cy, seed) => (c) => {
  for (let Y = 0; Y < 48 * S; Y++) for (let X = 0; X < 32 * S; X++) {
    const x = (X + 0.5) / S, z = ((Y + 0.5) / S - cy) * 2
    const h = hf(x, z)
    if (h > 0) continue
    if (hf(x - 2.2, z - 1.6) > 0.5) c.px(X, Y, "#1a142640")
  }
  const r = hrng(seed + 5)
  for (let x = 4; x < 29; x += 1.6 + r() * 2.4) {
    let zf = null
    for (let z = 14; z > -14; z -= 0.25) if (hf(x, z) > 0) { zf = z; break }
    if (zf === null) continue
    const by = cy + zf * 0.5 + 0.4 + r() * 1.6, kind = r()
    const X = Math.round(x * S), Y = Math.round(by * S)
    if (kind < 0.45) {            // balvan: světlý vršek vlevo, tmavý spodek vpravo
      const w = Math.round((1.5 + r() * 1.5) * S), h2 = Math.max(S, Math.round(w * 0.6))
      for (let j = 0; j < h2; j++) for (let i = 0; i < w; i++) {
        if ((j === 0 && (i === 0 || i === w - 1)) || (j === h2 - 1 && i === 0 && w > 2)) continue
        c.px(X + i, Y - h2 + 1 + j, j === 0 && i < w - 1 ? "u" : i >= w - 1 - (j > 0 ? 1 : 0) || j === h2 - 1 ? "T" : "t")
      }
      c.px(X + w, Y, "#1a142640"); c.px(X + w - 1, Y + 1, "#1a142640")
    } else { c.px(X, Y, kind < 0.75 ? "t" : "T"); if (S > 1) c.px(X + 1, Y, "T") }
  }
}
// Stínování po velkých plochách (tři tóny skály, dva sněhu) a tvrdý tmavý obrys – stejný rukopis jako stromy a sídla.
// Sněhová čepice je velká a zubatá, aby hory nesla i z dálky.
const mtnTone = (seed, snowLine) => (b, h, x) => {
  const jag = Math.sin(x * 1.1 + seed) * 1.6 + Math.sin(x * 0.45 + seed * 2) * 1.6 + (b < 0.2 ? 2 : 0)
  if (h > snowLine + jag) return b > 0.3 ? "w" : "W"
  return b > 0.55 ? "u" : b > 0.16 ? "t" : "T"
}
const mtnEdge = () => "k"
// podoby: [semínko, hřeben [x, z, výška], sněžná čára, volby] – schválně hodně různé: štít, dva nízké široké hřbety,
// dvojvrchol, hranatý masiv, nakloněný roh, pila a klín.
const MOUNTAINS = [
  [3, [[7, 1, 5], [12, 0, 15], [16, -2, 36], [20, -1, 17], [26, 1, 5]], 19, { slope: 2.9, spurs: 2, tall: 1 }],
  [7, [[3, 0, 4], [9, -1, 12], [16, 0, 9], [23, -1, 14], [29, 0, 4]], 99, { slope: 1.7, wide: 1 }],
  [12, [[5, 0, 5], [10, -1, 27], [15, 0, 13], [22, -2, 19], [27, 0, 5]], 15, {}],
  [19, [[5, 1, 8], [10, -1, 21], [18, -2, 24], [23, -1, 15], [27, 1, 5]], 16, { flat: 0.1, spurs: 2 }],
  [23, [[3, 1, 4], [8, 0, 9], [14, -1, 8], [21, -2, 16], [27, 0, 5]], 11, { slope: 1.8, wide: 1 }],
  [31, [[4, 1, 4], [12, 0, 12], [21, -2, 30], [26, 0, 8]], 16, { spurs: 2 }],
  [37, [[5, 0, 5], [9, -1, 18], [13, 0, 11], [17, -2, 23], [21, -1, 13], [25, -1, 19], [28, 0, 5]], 13, { spurs: 2 }],
  [41, [[6, 0, 6], [13, -2, 21], [19, -1, 25], [25, 0, 9]], 14, { slope: 2 }],
]
const MTN_CY = 36
// Zimní podoba (`_s`): stejný rukopis jako v létě (tři tóny skály, tvrdý obrys), jen sněžná čára sjede do půli masivu
// a poprašek leží i na osvětlených stěnách pod ní. Sníh ve stínu je modrý, ne bílý, a nejtmavší tón je skála `T`:
// žádné střídání bílé s černou, ze kterého byla v pohoří zebra.
const mtnToneW = (seed, snowLine) => (b, h, x) => {
  const jag = Math.sin(x * 1.1 + seed) * 1.6 + Math.sin(x * 0.45 + seed * 2) * 1.6 + (b < 0.2 ? 2.5 : 0)
  if (h > Math.min(snowLine, 17) * 0.42 + jag) return b > 0.3 ? "w" : b > 0 ? "W" : "u"
  return b > 0.55 ? "W" : b > 0.16 ? "u" : b > -0.15 ? "t" : "T"
}
const mountainArt = (v, S, winter = false) => {
  const [seed, peaks, snow, o] = MOUNTAINS[v], hf = massif(seed, peaks, o)
  return [scree(S, hf, MTN_CY, seed), (c) => { reliefDraw(c, S, hf, MTN_CY, 32, 48, winter ? mtnToneW(seed, snow) : mtnTone(seed, snow), mtnEdge, 16, true) }]
}

// Spojky: kde spolu sousedí dvě pole hor, hra mezi ně (na společnou hranu) položí nižší sedlo, takže z pohoří je
// souvislý masiv s vrcholy, ne les samostatných zubů. Směr 0 = soused na východě, 1 = jihovýchod, 2 = jihozápad;
// obrázek 32×48 má střed úpatí (16, MTN_LINK_CY) na středu hrany. Dvě podoby na směr, `_s` zimní.
const MTN_LINK_CY = 30
const MTN_LINKS = [
  [[[1, 0, 9], [8, -1, 15], [15, 0, 11], [23, -1, 16], [31, 0, 9]], [[1, -1, 10], [10, 0, 12], [18, -1, 17], [25, 0, 11], [31, 0, 9]]],
  [[[8, -22, 9], [10, -12, 17], [15, -3, 11], [19, 7, 16], [23, 21, 9]], [[9, -21, 9], [13, -9, 13], [15, 2, 18], [21, 11, 12], [24, 21, 9]]],
]
const mtnLinkArt = (dir, v, S, winter = false) => (c) => {
  const crest = MTN_LINKS[Math.min(dir, 1)][v].map(([x, z, h]) => [dir === 2 ? 32 - x : x, z, h])
  const seed = 50 + dir * 7 + v, hf = massif(seed, crest, { wide: 1, tall: dir ? 0.72 : 0.9, half: 17, front: 40, spurs: 2, slope: dir ? 1.5 : 2, amp: dir ? 4 : 2.4, cell: dir ? 5 : 7 })
  reliefDraw(c, S, hf, MTN_LINK_CY, 32, 48, winter ? mtnToneW(seed, 12) : mtnTone(seed, 13), mtnEdge, 30)
}

// ---- pahorky
// Táhlé oblé hřbety: bod hřebene je [x, z, výška, šířka]; průřez je oblouk, takže kopec má osvětlený bok vlevo nahoře
// a stinný vpravo dole. Méně větších kopců, které se překrývají, místo shluku stejných bochánků.
const hillH = (ridges, tri) => (x, z) => {
  let best = -1e9
  for (const pts of ridges) {
    if (pts.length === 1) { const [x0, z0, h0, w0] = pts[0]; const d = Math.hypot(x - x0, z - z0) / w0; best = Math.max(best, h0 * (1 - d * d)); continue }
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0, h0, w0] = pts[i], [x1, z1, h1, w1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)))
      const d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t) / (w0 + (w1 - w0) * t)
      const v = (h0 + (h1 - h0) * t) * (1 - d * d)
      if (v > best) best = v
    }
  }
  // mělké rýhy po spádnici, ať svah není hladká koule
  return best > 0 ? best + (tri(x, z, 2) - 0.5) * 1.1 * Math.min(1, best / 3) : best
}
const HILLS2 = [
  [[[5, 1, 3, 5], [12, -2, 7.5, 7.5], [20, -4, 6.5, 7], [27, -3, 3, 5]], [[17, 8, 4.5, 5.5], [24, 9, 3, 4.5]]],
  [[[7, -3, 5, 6], [13, -2, 8.5, 8]], [[18, 6, 6, 7], [26, 5, 3.5, 5]]],
  [[[8, 2, 4.5, 6], [16, -1, 9.5, 9], [24, 2, 5, 6.5]]],
  [[[7, -6, 4, 5.5], [15, -7, 6.5, 6.5], [24, -6, 4.5, 6]], [[8, 6, 6, 7], [14, 8, 4, 5]], [[24, 7, 5, 6]]],
  [[[6, -6, 4, 5.5], [12, -2, 7.5, 7.5], [19, 4, 6.5, 6.5], [26, 8, 3, 4.5]]],
  [[[22, -5, 7, 7.5], [27, -3, 4, 5]], [[6, -2, 4, 5], [11, 3, 7, 7.5], [18, 8, 4, 5.5]]],
]
// Barvy kopce: stín, střed, světlo, lesk a pátá = měkký tmavý obrys stinné strany. Zeleň je stažená k trávě
// (dřív limetková `A`/`q` – jasnější a sytější než louka, takže kopec přebíjel všechno, co na něm stálo).
const HILL_GRASS = ["#628a3c", "#7ea642", "#94ba48", "#a8ca54", "#4a6e32"], HILL_WHITE = ["#a3b4d6", "#c9d5ec", "#e8eef9", "#fbfcff", "#7a8db4"]   // závěj: modrý stín, bílé temeno, obrys stinné strany
const HILL_CY = 17
// `ramp`: tráva, nebo sníh pro zimní podobu (`_s`); `shadow` = namalovaný stín na zemi (leporelo ho nechce, vrhá ho lampa).
const hillArt = (v, S, ramp = HILL_GRASS, shadow = true) => (c) => {
  const tri = triNoise(60 + v, 3.2), r = hrng(90 + v)
  const ridges = HILLS2[v].map((pts) => pts.map(([x, z, h, w]) => [x, z, h, w * 1.15]))
  // nízké laloky kolem paty: úpatí pak není rovná čára, ale nepravidelně vybíhá do stran
  for (let k = 0; k < 5; k++) { const a = r() * 6.283; ridges.push([[16 + Math.cos(a) * (8 + r() * 4), Math.sin(a) * (7 + r() * 5), 2.2 + r() * 2, 3.5 + r() * 2]]) }
  const hf0 = hillH(ridges, tri), wn = triNoise(70 + v, 5)
  const hf = (x, z) => hf0(x + (wn(x, z, 4) - 0.5) * 4, z + (wn(x, z, 6) - 0.5) * 5)
  if (shadow) for (let Y = 0; Y < 32 * S; Y++) for (let X = 0; X < 32 * S; X++) {
    const x = (X + 0.5) / S, z = ((Y + 0.5) / S - HILL_CY) * 2
    if (hf(x, z) <= 0 && hf(x - 2.4, z - 2.4) > 0.4) c.px(X, Y, "#1a142640")
  }
  reliefDraw(c, S, hf, HILL_CY, 32, 32, (b, h, x, z, X, Y) => {
    const g = b + (ramp === HILL_GRASS ? (hnoise(X, Y, v) - 0.5) * 0.07 : 0)       // zrnění trávy (sníh je hladký)
    return ramp[g > 0.84 ? 3 : g > 0.5 ? 2 : g > 0.22 ? 1 : 0]
  }, (lit, k) => (lit ? k : ramp[4] ?? ramp[0]), 18, true)
}
