// Prohlížečová část galerie (vkládá ji scripts/gallery.mjs do shots/galerie.html).
// Čísla animací jsou opsaná ze hry: krok a výjevy z src/view/unitAnim.ts, souboj, smrt a obří žalud z src/view/MapScene.ts.
(() => {
  const D = window.G
  const S = { z: 3, bg: 'grass', fine: false, speed: 1, mode: 'all', badges: false, sil: false, paused: false, q: '' }
  const NB = ' '
  const has = n => n in D.fr

  // ---------------------------------------------------------------- drobnosti
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag)
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v
      else if (k === 'text') e.textContent = v
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
      else e.setAttribute(k, v)
    }
    for (const k of kids.flat()) if (k != null) e.append(k)
    return e
  }
  const clamp01 = v => Math.min(1, Math.max(0, v))
  const seg = (t, a, d) => clamp01((t - a) / d)
  const lerp = (a, b, p) => a + (b - a) * p
  const quadOut = p => 1 - (1 - p) * (1 - p)
  const quadIn = p => p * p
  const sineIO = p => 0.5 - Math.cos(p * Math.PI) / 2
  const sineIn = p => 1 - Math.cos(p * Math.PI / 2)
  const sineOut = p => Math.sin(p * Math.PI / 2)
  const backOut = p => { const s = 1.70158; p -= 1; return p * p * ((s + 1) * p + s) + 1 }
  const bounceOut = p => p < 1 / 2.75 ? 7.5625 * p * p : p < 2 / 2.75 ? 7.5625 * (p -= 1.5 / 2.75) * p + 0.75 : p < 2.5 / 2.75 ? 7.5625 * (p -= 2.25 / 2.75) * p + 0.9375 : 7.5625 * (p -= 2.625 / 2.75) * p + 0.984375
  /** Tam a zpět: 0 → 1 za `d`, případná výdrž, 1 → 0 za `d`. */
  const yoyo = (t, d, ease = p => p, hold = 0) => t < 0 ? 0 : t < d ? ease(t / d) : t < d + hold ? 1 : t < 2 * d + hold ? ease(1 - (t - d - hold) / d) : 0
  /** Stálé „náhodné“ číslo 0–1 pro dvojici čísel, ať se částice mezi snímky nemění. */
  const rnd = (a, b) => { let v = (Math.imul(a + 31, 374761393) + Math.imul(b + 17, 668265263)) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296 }
  const hex = c => '#' + c.toString(16).padStart(6, '0')

  // ---------------------------------------------------------------- obrázky
  let actx = null
  const uiC = {}, ui2C = {}
  const cache = new Map()
  const RECOLORED = /^(u|kcity|h2_kcity|wkcity|h2_wkcity|role|h2_role)_/
  const FINE_PREFIX = [['ih_', 'i_'], ['fh_', 'f_'], ['trh_', 'tr_'], ['rh_', 'r_'], ['anh_', 'an_'], ['riverh_', 'river_']]
  const isFine = n => /^h2_/.test(n) || /^u_b[a-z]+h(_|$)/.test(n) || FINE_PREFIX.some(([f]) => n.startsWith(f))
  const baseOf = n => {
    if (n.startsWith('h2_')) return n.slice(3)
    const u = /^(u_b[a-z]+)h((?:_[a-z0-9]+)*)$/.exec(n)
    if (u) return u[1] + u[2]
    for (const [f, b] of FINE_PREFIX) if (n.startsWith(f)) return b + n.slice(f.length)
    return n
  }
  const fineOf = n => {
    if (has('h2_' + n)) return 'h2_' + n
    const u = /^(u_b[a-z]+?)((?:_(?:w\d|t\d|s|o|\d))*)$/.exec(n)
    if (u && has(u[1] + 'h' + u[2])) return u[1] + 'h' + u[2]
    for (const [f, b] of FINE_PREFIX) if (n.startsWith(b) && has(f + n.slice(b.length))) return f + n.slice(b.length)
    return n
  }
  const scOf = n => (isFine(n) ? 0.5 : 1)
  const rgb = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255]

  /** Snímek atlasu jako plátno, v barvách rodu (zástupná purpurová a tyrkysová jako ve hře) a případně s tónováním. */
  function sprite(frame, nat, tint) {
    // Siluety: jednotky jen jako tmavý obrys, ať je vidět, co z profese zbyde bez barev.
    const sil = S.sil && /^u_/.test(frame)
    const key = `${frame}|${nat || ''}|${sil ? 'sil' : tint || ''}`
    let c = cache.get(key)
    if (c !== undefined) return c
    const f = D.fr[frame]
    if (!f) { c = uiC[frame] || null; cache.set(key, c); return c }
    c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]
    const im = actx.getImageData(f[0], f[1], f[2], f[3]), d = im.data
    const n = nat && D.nat[nat]
    if (n && RECOLORED.test(frame)) {
      const light = rgb(n.color), dark = rgb(n.colorDark), furL = rgb(n.fur), furD = rgb(n.furDark)
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] !== 255) continue
        const r = d[i], g = d[i + 1], b = d[i + 2]
        const to = g === 0 ? (r === 255 && b === 255 ? light : r === 160 && b === 160 ? dark : null) : r === 0 ? (g === 255 && b === 255 ? furL : g === 160 && b === 160 ? furD : null) : null
        if (to) { d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2] }
      }
    }
    if (sil) { for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] = 26; d[i + 1] = 20; d[i + 2] = 38 } }
    else if (tint) { const t = rgb(tint); for (let i = 0; i < d.length; i += 4) { d[i] = d[i] * t[0] / 255; d[i + 1] = d[i + 1] * t[1] / 255; d[i + 2] = d[i + 2] * t[2] / 255 } }
    c.getContext('2d').putImageData(im, 0, 0)
    cache.set(key, c)
    return c
  }

  /** Základní snímek jednotky: vlastní podoba druhu, jinak obecné zvíře (jako unitBase ve hře). */
  const unitBase = (type, kin) => (has(`u_b${kin}${type}`) ? `u_b${kin}${type}` : `u_b${type}`)
  function unitFrame(kind, kin) {
    const cut = kind.indexOf('_'), type = cut < 0 ? kind : kind.slice(0, cut), tail = cut < 0 ? '' : kind.slice(cut)
    const base = unitBase(type, kin)
    return S.fine && has(base + 'h' + tail) ? base + 'h' + tail : base + tail
  }
  const hd = n => (S.fine && has('h2_' + n) ? 'h2_' + n : n)

  // ---------------------------------------------------------------- kreslení do scény
  const W = 100, H = 62, HX = [18, 50, 82], CY = 40
  const BG = {
    grass: { name: 'tráva', tiles: ['t_grass_1', 't_grass_2', 't_grass_3'] },
    plains: { name: 'pláň', tiles: ['t_plains_1', 't_plains_2', 't_plains_3'] },
    desert: { name: 'poušť', tiles: ['t_desert_1', 't_desert_2'] },
    hills: { name: 'pahorkatina', tiles: ['t_hills_1', 't_hills_2'] },
    snow: { name: 'sníh (plocha)', color: '#e3e9f4' },
    dark: { name: 'tmavá plocha', color: '#1a1426' },
    light: { name: 'světlá plocha', color: '#efe9d8' },
  }
  const WATER = { tiles: ['t_coast_0', 't_coast_1', 't_coast_2', 't_coast_3'] }
  const baseColor = new Map()
  function tileColor(frame) {
    let c = baseColor.get(frame)
    if (!c) { const f = D.fr[frame], d = actx.getImageData(f[0] + 16, f[1] + 16, 1, 1).data; c = `rgb(${d[0]},${d[1]},${d[2]})`; baseColor.set(frame, c) }
    return c
  }
  function drawGround(ctx, w, h, water, T, cy = CY, x0 = HX[0]) {
    const b = water ? WATER : BG[S.bg]
    ctx.fillStyle = b.color || tileColor(b.tiles[0])
    ctx.fillRect(0, 0, w, h)
    if (!b.tiles) return
    for (let r = -Math.ceil((cy + 16) / 24); r * 24 + cy - 16 < h; r++) for (let c = -1; c * 32 + x0 - 32 < w; c++) {
      const frame = water ? b.tiles[Math.floor(T / 400) % 4] : b.tiles[Math.floor(rnd(r + 9, c + 9) * b.tiles.length)]
      ctx.drawImage(sprite(frame), x0 - 16 + c * 32 + (r & 1) * 16, cy - 16 + r * 24)
    }
  }
  /** Obrázek otočený kolem svého počátku; převrácení zrcadlí kresbu uvnitř rámečku jako flipX ve hře. */
  function drawSpr(ctx, frame, nat, x, y, o = {}) {
    const c = sprite(frame, nat, o.tint)
    if (!c) return
    const k = scOf(frame) * (o.scale ?? 1), ox = o.ox ?? 0.5, oy = o.oy ?? 0.5
    ctx.save()
    if (o.alpha != null) ctx.globalAlpha *= o.alpha
    ctx.translate(x, y)
    if (o.ang) ctx.rotate(o.ang * Math.PI / 180)
    ctx.scale(k * (o.scx ?? 1), k * (o.scy ?? 1))
    ctx.translate(c.width * (0.5 - ox), c.height * (0.5 - oy))
    if (o.flip) ctx.scale(-1, 1)
    ctx.drawImage(c, -c.width / 2, -c.height / 2)
    ctx.restore()
  }
  function ellipse(ctx, x, y, rx, ry, fill, stroke) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    if (fill) { ctx.fillStyle = fill; ctx.fill() }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke() }
  }
  /** Jednotka jako ve hře: stín, postavy šiku a voje za ní, postava, nářadí, odznak role. */
  function drawActor(ctx, a, T) {
    ctx.save()
    ctx.translate(a.x, a.y)
    if (a.cs != null) ctx.scale(a.cs, a.cs)
    ctx.globalAlpha = a.alpha ?? 1
    if (a.foe) { ctx.save(); ctx.globalAlpha *= 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(T / 620 * Math.PI)); ellipse(ctx, 0, 9, 10, 4, 'rgba(255,59,48,.28)', '#ff3b30'); ctx.restore() }
    ellipse(ctx, 0, 9, 7, 2.5, 'rgba(0,0,0,.28)')
    for (let k = (a.size ?? 1) - 2; k >= 0; k--) drawSpr(ctx, a.exF?.[k] ?? a.frame, a.nat, k === 0 ? -6 : 6, a.exY?.[k] ?? -3, { ang: a.exAng ?? 0, flip: a.flip, tint: a.exTint ?? 0xd8dbe6 })
    drawSpr(ctx, a.frame, a.nat, a.sx ?? 0, a.sy ?? 0, { ang: a.ang, flip: a.flip, tint: a.tint, scx: a.scx, scy: a.scy })
    if (a.tool) drawSpr(ctx, a.tool.frame, null, a.tool.x, a.tool.y, { ang: a.tool.ang, flip: a.flip, ox: a.tool.ox, oy: a.tool.oy })
    if (S.badges && a.def && !a.def.thief && a.def.role && !a.noMarks) {
      const d = a.def
      drawSpr(ctx, hd(`role_${d.role}`), a.nat, -10, -6)
      const pips = d.ranged ? `mk_range${Math.min(3, d.range)}` : !d.mounted && !d.naval && d.move >= 3 ? 'mk_fast' : ''
      if (pips) drawSpr(ctx, hd(pips), null, -10, 1)
    }
    if (a.zzz) for (let k = 0; k < 3; k++) {
      const p = ((T - k * 600) / 1800) % 1
      if (T < k * 600) continue
      const e = sineOut(p)
      drawSpr(ctx, 'mk_z', null, lerp(4, 12, e), lerp(-8, -22, e), { alpha: 1 - e, scale: lerp(0.6, 1.15, e) })
    }
    ctx.restore()
  }
  /** Jednorázová animace ze snímků `<prefix><i>` (zásah, sek, dým). */
  function fxAnim(ctx, prefix, n, fps, t, x, y, o = {}) {
    const i = Math.floor(t * fps / 1000)
    if (t < 0 || i >= n) return
    const fine = S.fine && has(`h2_${prefix}0`)
    drawSpr(ctx, `${fine ? 'h2_' : ''}${prefix}${i}`, null, x, y, o)
  }
  function floater(ctx, text, color, x, y, t) {
    if (t < 0 || t > 900) return
    const p = t / 900
    ctx.save()
    ctx.globalAlpha = 1 - p * p
    ctx.font = 'bold 6px system-ui, sans-serif'; ctx.textAlign = 'center'
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#10131f'; ctx.strokeText(text, x, y - 10 * p)
    ctx.fillStyle = color; ctx.fillText(text, x, y - 10 * p)
    ctx.restore()
  }
  /** Částice výjevu: čtvereček, který doletí o (dx, dy), případně obloukem, a zmizí (funkce `bit` ve hře). */
  function bit(ctx, t, bx, by, x, y, color, dx, dy, ms, delay = 0, arc = 0, size = 1) {
    const p = (t - delay) / ms
    if (p < 0 || p > 1) return
    let py = by + y
    if (arc) py += p < 0.5 ? -arc * quadOut(p * 2) : -arc + (arc + dy) * quadIn((p - 0.5) * 2)
    else py += dy * quadIn(p)
    ctx.save()
    ctx.globalAlpha = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1
    ctx.fillStyle = hex(color)
    ctx.fillRect(bx + x + dx * p - size / 2, py - size / 2, size, size)
    ctx.restore()
  }
  /** Střela po balistické křivce (funkce `lob` ve hře). Vrací dobu letu. */
  function lob(ctx, t, id, fx, fy, tx, ty, shot, dur) {
    const dist = Math.hypot(tx - fx, ty - fy), h = Math.max(6, dist * shot.arc)
    const at = (p, ox, oy) => [fx + (tx + ox - fx) * p, fy + (ty + oy - fy) * p - 4 * h * p * (1 - p)]
    for (let k = 0; k < shot.n; k++) {
      const p = (t - k * 55) / dur
      if (p < 0 || p >= 1) continue
      const ox = k ? (rnd(id, k) - 0.5) * 6 : 0, oy = k ? (rnd(id + 3, k) - 0.5) * 4 : 0
      const [x, y] = at(p, ox, oy), [x0, y0] = at(Math.max(0, p - 0.02), ox, oy)
      const ang = shot.spin ? p * 540 * (tx < fx ? -1 : 1) : Math.atan2(y - y0, x - x0) * 180 / Math.PI
      drawSpr(ctx, shot.frame, null, x, y, { ang })
    }
  }

  // ---------------------------------------------------------------- pohyb jednotek
  // Výjev mají i krysáci a veverky svobodných kmenů.
  const GAGS = ['aur', 'khar', 'thal', 'sylv', 'tark', 'zahi', 'morv', 'lume', 'barb', 'free']
  const gaitOf = (u, water) => {
    const k = u.kin, m = !!u.def.mounted
    if (u.def.naval) return 'sail'
    if (k === 'lume') return 'fly'
    if (water && (k === 'aur' || k === 'thal')) return 'swim'
    if (water) return 'sail'
    if (m) return 'ride'
    return k === 'tark' ? 'bound' : k === 'sylv' ? 'trot' : k === 'zahi' ? 'scurry' : k === 'morv' ? 'lumber' : k === 'khar' || k === 'aur' || k === 'thal' ? 'waddle' : 'walk'
  }
  const GAIT_NAME = { walk: 'chůze', ride: 'cval', sail: 'plavba', fly: 'let', swim: 'plavání', bound: 'vlčí skok', trot: 'liščí klus', scurry: 'cupitání', lumber: 'kolébání', waddle: 'batolení' }
  /** Krok po dobu přesunu na sousední pole (funkce `stride` ve hře); `q` je 0–1. */
  function stride(a, q, gait) {
    const base = a.frame, step = i => `${base}_w${i}`
    const noSteps = gait === 'sail' || gait === 'swim' || !has(step(1))
    const s2 = has(step(2)) ? step(2) : null
    const steps = noSteps ? null : gait === 'fly' ? [step(1), s2 ?? base, step(1), s2 ?? base] : has(step(3)) ? [step(1), base, step(1), step(3)] : [step(1), base, s2 ?? step(1), base]
    const beats = gait === 'ride' || gait === 'bound' ? 2 : gait === 'scurry' ? 8 : gait === 'lumber' ? 2 : 4
    const dir = a.flip ? -1 : 1, w = Math.PI * 2
    const pose = p => {
      switch (gait) {
        case 'fly': return [-9 - Math.sin(p * w * 2) * 1.5, Math.sin(p * w) * 4 * dir]
        case 'swim': return [2 + Math.sin(p * w) * 0.8, Math.sin(p * w) * 5 * dir]
        case 'bound': return [-Math.sin(clamp01(p) * Math.PI) * 6, (0.5 - p) * 24 * dir]
        case 'trot': return [-Math.abs(Math.sin(p * w)) * 3, Math.sin(p * w * 2) * 5 * dir]
        case 'scurry': return [-Math.abs(Math.sin(p * w * 2)) * 1, Math.sin(p * w * 4) * 3]
        case 'lumber': return [-Math.abs(Math.sin(p * Math.PI)) * 1, Math.sin(p * w) * 9]
        case 'waddle': return [-Math.abs(Math.sin(p * w)) * 1.2, Math.sin(p * w) * 7]
        case 'ride': return [-Math.sin(clamp01(p) * Math.PI) * 2.6, Math.sin(p * w) * -5 * dir]
        case 'sail': return [Math.sin(p * w) * 0.6, Math.sin(p * w) * 3]
        default: return [-Math.abs(Math.sin(p * w)) * 1.6, 0]
      }
    }
    const [y, ang] = pose(q)
    a.sy = y; a.ang = ang
    a.exY = [0, 1].map(k => -3 + pose((q + 0.3 + k * 0.2) % 1)[0])
    if (steps) {
      const b = Math.floor(q * beats)
      a.frame = steps[Math.min(beats - 1, b) % 4]
      a.exF = [0, 1].map(k => steps[(b + 2 * (k + 1)) % 4])
    }
  }
  /** Stání: vybraná jednotka přešlapuje, plavidlo se kolébá, sova nad vodou mává křídly. */
  function rest(a, T, afloat, hover) {
    const tick = Math.floor(T / 170)
    if (hover) {
      const f = `${a.frame}_w${tick % 2 ? 1 : 2}`
      a.sy = -7 + (tick % 4 < 2 ? 0 : -1)
      if (has(f)) a.frame = f
    } else if (afloat) {
      const ph = tick * 0.4
      a.sy = Math.sin(ph) > 0.3 ? -1 : 0
      a.ang = Math.sin(ph - 0.8) * 2.5
    } else a.sy = tick % 6 < 2 ? -1 : 0
    // Mrknutí: snímek se zavřenýma očima na jeden krok (ve hře náhodně asi jednou za pět sekund).
    if (!hover && tick % 29 === 7 && has(`${a.frame}_b`)) a.frame = `${a.frame}_b`
  }
  const actor = (u, x, frame) => ({ frame: frame ?? unitFrame(u.type, u.kin), nat: u.nat, def: u.def, x, y: CY - 2, size: u.size })
  /** Soupeř do scény: krysí rváč (proti krysákům bobří), na vodě vor. */
  function dummy(u, x, water) {
    const kin = u.kin === 'barb' ? 'aur' : 'barb'
    return { frame: unitFrame(water ? 'galley' : 'warrior', kin), nat: kin, x, y: CY - 2, size: 1, noMarks: true, def: D.units[water ? 'galley' : 'warrior'] }
  }
  /** Zásah cíle: záblesk, trhnutí od útočníka, zčervenání a číslo ztráty. */
  function impact(sc, def, t, fx, tx, dmg) {
    if (t < 0) return
    const dir = Math.sign(tx - fx) || 1
    if (t < 140) { def.tint = 0xff8a80; def.sx = (def.sx ?? 0) + dir * 3 * yoyo(t, 70, quadOut) }
    sc.fx.push(ctx => { fxAnim(ctx, 'fx_hit_', 5, 18, t, tx, CY - 3); floater(ctx, `−${dmg}`, '#ff6b5e', tx, CY - 10, t) })
  }
  function melee(sc, att, def, t, t0, dmg, back) {
    const fx = att.x, tx = def.x, dir = tx < fx ? -1 : 1
    att.flip = dir < 0
    if (t < t0) return
    att.ang = -14 * dir * quadOut(seg(t, t0, 80))
    if (t >= t0 + 80) { const p = quadIn(seg(t, t0 + 80, 90)); att.ang = lerp(-14, 20, p) * dir; att.x = fx + (tx - fx) * 0.55 * p }
    if (t >= t0 + 170) {
      att.ang = lerp(20, 0, quadOut(seg(t, t0 + 170, 160))) * dir
      att.x = fx + (tx - fx) * 0.55 * (1 - quadOut(seg(t, t0 + 170, 130)))
      sc.fx.push(ctx => { fxAnim(ctx, 'fx_slash_', 4, 16, t - t0 - 170, fx + (tx - fx) * 0.78, CY - 4, { flip: dir < 0 }); floater(ctx, `−${back}`, '#ffb35e', fx, CY - 10, t - t0 - 170) })
    }
    impact(sc, def, t - t0 - 170, fx, tx, dmg)
  }
  function ranged(sc, att, def, t, t0, shot, id, dmg) {
    const fx = att.x, tx = def.x, s = tx < fx ? 1 : -1
    att.flip = tx < fx
    const v = yoyo(t - t0, 70, quadOut, 60)
    att.ang = s * 9 * v; att.sx = s * 1.5 * v
    const dur = shot.n === 1 ? 420 : 300
    sc.fx.push(ctx => lob(ctx, t - t0, id, fx, CY - 4, tx, CY - 4, shot, dur))
    impact(sc, def, t - t0 - dur, fx, tx, dmg)
    return dur
  }
  const TOOLS = [
    ['pick', 950, 'krumpáč (lom)', [0xcdd6e6, 0x8a90a2]], ['hoe', 850, 'motyka (záhon)', [0x8c5a36, 0x5f3a26]],
    ['hammer', 1100, 'kladivo (ohrada, ves, loviště, oprava)', [0xe2b77c, 0xbd8752]], ['saw', 560, 'pila (dřevárna, kácení)', [0xe2b77c, 0xf8e6a4]],
    ['shovel', 1300, 'lopata (stezka)', [0x8c5a36, 0xb07f42]],
  ]
  /** Poloha nářadí v cyklu práce (funkce `animateWork` ve hře). */
  function toolPose(kind, t) {
    const ease = p => p * p * (3 - 2 * p), sg = (v, a, b) => clamp01((v - a) / (b - a))
    let ang = 0, ox = 0, oy = 0, body = 0, hits = []
    if (kind === 'pick' || kind === 'hoe') {
      const hi = kind === 'pick' ? -55 : -25, lo = kind === 'pick' ? 105 : 98
      ang = t < 0.5 ? lerp(lo, hi, ease(sg(t, 0.08, 0.5))) : t < 0.62 ? lerp(hi, lo, sg(t, 0.5, 0.62) ** 2) : lo
      body = t >= 0.58 && t < 0.78 ? 1 : 0; hits = [0.62]
    } else if (kind === 'hammer') {
      const k = t < 0.75 ? (t / 0.25) % 1 : 0
      ang = t < 0.75 ? (k < 0.55 ? lerp(88, 30, ease(k / 0.55)) : lerp(30, 88, ((k - 0.55) / 0.45) ** 2)) : 60
      hits = [0.24, 0.49, 0.74]
    } else if (kind === 'saw') {
      ang = 14; ox = 3 * Math.sin(t * Math.PI * 2); body = ox > 1.5 ? 1 : 0; hits = [0.2, 0.7]
    } else {
      if (t < 0.25) { ang = lerp(150, 172, ease(t / 0.25)); oy = lerp(0, 3, ease(t / 0.25)); body = 1 }
      else if (t < 0.5) { ang = lerp(172, 95, ease(sg(t, 0.25, 0.5))); oy = lerp(3, 0, sg(t, 0.25, 0.5)) }
      else if (t < 0.64) ang = lerp(95, 35, sg(t, 0.5, 0.64) ** 2)
      else ang = lerp(35, 150, ease(sg(t, 0.64, 1)))
      hits = [0.57]
    }
    return { ang, ox, oy, body, hits }
  }

  /** Jednotlivé animace: `dur(u)` je délka smyčky v ms, `run` naplní scénu (jednotky, efekty, popisek). */
  const ANIM = {
    idle: {
      name: 'stojí', dur: () => 2040,
      run(u, t, T, sc) { const a = actor(u, HX[1]); rest(a, T, !!u.def.naval); sc.water = !!u.def.naval; sc.actors.push(a) },
    },
    walk: {
      name: 'chůze', dur: () => 2 * 1020,
      run(u, t, T, sc, water = false) {
        const backw = t >= 1020, lt = t % 1020
        const p = backw ? [HX[2], HX[1], HX[0]] : HX
        const kin = u.kin, swim = water && (kin === 'aur' || kin === 'thal') && has(unitBase(u.type, kin) + '_s')
        const hover = water && kin === 'lume' && !u.def.naval
        const frame = !water || u.def.naval || hover ? unitFrame(u.type, kin) : swim ? unitFrame(`${u.type}_s`, kin) : unitFrame('boat', kin)
        const a = actor(u, p[2], frame)
        a.flip = backw
        const gait = gaitOf(u, water)
        const back = backw ? -1 : 1
        if (lt < 160) { a.x = lerp(p[0], p[1], sineIn(lt / 160)); stride(a, lt / 160, gait) }
        else if (lt < 320) { a.x = lerp(p[1], p[2], sineOut((lt - 160) / 160)); stride(a, (lt - 160) / 160, gait) }
        else if (water) rest(a, T, !hover, hover)
        // Prach za jednotkou, na vodě zpěněná brázda (funkce `trail`).
        for (const [st, x0] of [[0, p[0]], [160, p[1]]]) {
          const age = lt - st, life = water ? 520 : 340
          if (age < 0 || age > life) continue
          const q = age / life
          sc.fx.push(ctx => { for (let k = 0; k < 2; k++) { ctx.fillStyle = water ? `rgba(232,246,255,${0.8 * (1 - q)})` : `rgba(217,201,160,${0.7 * (1 - q)})`; ctx.fillRect(x0 - back * (2 + k * 2) - back * (water ? 4 : 2) * q, CY - 2 + 8 + (water ? k : -k) - (water ? 0 : 3) * q, water ? 2 : 1, 1) } })
        }
        sc.water = water
        sc.label = water ? (swim ? 'na vodě: plave' : hover ? 'nad vodou: letí' : u.def.naval ? 'plavba' : 'na vodě: vor') : GAIT_NAME[gait]
        sc.actors.push(a)
      },
    },
    water: { name: 'na vodě', dur: () => 2 * 1020, run(u, t, T, sc) { ANIM.walk.run(u, t, T, sc, true) } },
    attack: {
      name: 'útok', dur: u => (u.def.ranged ? 1500 : 1300),
      run(u, t, T, sc) {
        const water = !!u.def.naval, shot = u.def.ranged ? D.shots[u.nat]?.[u.type] : null
        const a = actor(u, shot ? HX[0] : HX[1]), d = dummy(u, HX[2], water)
        d.flip = true; d.foe = true
        rest(d, T + 500, water)
        if (shot) ranged(sc, a, d, t, 250, shot, u.seed, 31)
        else melee(sc, a, d, t, 250, 34, 17)
        sc.water = water
        sc.label = shot ? `střelba: ${shot.frame.slice(3)} ×${shot.n}` : 'útok zblízka'
        sc.actors.push(d, a)
      },
    },
    hit: {
      name: 'zásah', dur: () => 1300,
      run(u, t, T, sc) {
        const water = !!u.def.naval
        const a = actor(u, HX[1]), d = dummy(u, HX[2], water)
        d.foe = true
        melee(sc, d, a, t, 250, 28, 14)
        sc.water = water
        sc.actors.push(a, d)
      },
    },
    die: {
      name: 'smrt a zrod', dur: () => 2800,
      run(u, t, T, sc) {
        const a = actor(u, HX[1]), t0 = 400, dir = -1
        sc.water = !!u.def.naval
        if (t >= t0 && t < t0 + 1400) {
          a.tint = 0xff6b5e; a.exTint = 0xff6b5e
          a.y += -3 * quadOut(seg(t, t0, 90))
          if (t >= t0 + 90) { const p = seg(t, t0 + 90, 230); a.ang = a.exAng = 82 * dir * quadIn(p); a.y = CY - 2 - 3 + 7 * bounceOut(p) }
          a.alpha = 1 - quadIn(seg(t, t0 + 580, 320))
          const y = CY - 2 + 4
          sc.fx.push(ctx => { fxAnim(ctx, 'fx_smoke_', 4, 10, t - t0 - 320, a.x, y + 2); floater(ctx, 'padl', '#ff6b5e', a.x, y - 14, t - t0 - 320) })
        } else if (t >= t0 + 1400) {
          const p = seg(t, t0 + 1400, 200)
          a.cs = lerp(0.4, 1, backOut(p)); a.alpha = p
        }
        sc.actors.push(a)
      },
    },
    gag: {
      name: 'výjev', dur: u => ({ tark: 1780, lume: 2200, sylv: 1400, morv: 1750, khar: 1440, zahi: 1950, aur: 880, thal: 2440, barb: 1150, free: 2300 })[u.kin] + 900,
      run(u, t, T, sc) {
        const a = actor(u, HX[1]), dir = 1, base = a.frame, bx = a.x, by = a.y, id = u.seed
        const bits = []
        const B = (...args) => bits.push(args)
        switch (u.kin) {
          case 'tark': // vlk zvedne zadní nohu a označí si území
            if (t < 1780) { if (has(base + '_w1')) a.frame = base + '_w1'; a.ang = 9 * dir * (t < 1600 ? quadOut(seg(t, 0, 220)) : 1 - seg(t, 1600, 180)) }
            for (let k = 0; k < 9; k++) B(-6 * dir, 3, 0xf2d24a, -(5 + rnd(id, k) * 3) * dir, 6, 380, 300 + k * 110, 3)
            sc.label = 'výjev: značkuje'; break
          case 'lume': // sova otočí hlavu dozadu a vyvrhne vývržek
            if (t >= 200 && t < 420 || t >= 820 && t < 980) { if (has(base + '_t1')) a.frame = base + '_t1' } else if (t >= 420 && t < 820 && has(base + '_t2')) a.frame = base + '_t2'
            if (t >= 1000 && t < 1660) a.sy = -2 * yoyo((t - 1000) % 220, 110)
            B(3 * dir, -4, 0x6f6a72, 4 * dir, 12, 520, 1500, 2, 2); B(2 * dir, -4, 0xc9a0a0, 4 * dir, 12, 520, 1540, 2)
            sc.label = 'výjev: otočí hlavu, vývržek'; break
          case 'sylv': // liška myškuje
            { // tři kreslené pózy: přikrčení, natažený skok, dopad čenichem do trávy; kdo je nemá, skáče natočením
              const drawn = has(base + '_a1') && has(base + '_a2') && has(base + '_g1')
              if (t < 260) { if (drawn) a.frame = base + '_a1'; else a.sy = 1 }
              else if (t < 780) { a.sy = lerp(0, -9, yoyo(t - 260, 260, quadOut)); if (drawn) a.frame = base + '_a2'; else a.ang = lerp(-25, 30, sineIO((t - 260) / 520)) * dir }
              else if (t < 1400 && drawn) a.frame = base + '_g1'
            }
            for (let k = 0; k < 5; k++) B(7 * dir, 8, 0x8ed65a, (rnd(id, k) * 6 - 1) * dir, -1, 360, 780 + k * 30, 3)
            sc.label = 'výjev: myškuje'; break
          case 'morv': { // medvěd zívne: zavře oko, otevře tlamu a o bod zvedne hlavu (kreslené snímky)
            const f = t < 220 || t >= 1500 && t < 1750 ? '_b' : t < 1500 ? '_g1' : ''
            if (f && has(base + f)) a.frame = base + f
            if (t >= 220 && t < 1500) a.sy = -1
            sc.fx.push(ctx => { floater(ctx, 'z', '#cdd6e6', bx + 8 * dir, by - 12, t - 500); floater(ctx, 'z', '#8a90a2', bx + 11 * dir, by - 16, t - 950) })
            sc.label = 'výjev: zívá'; break
          }
          case 'khar': // jezevec hrabe
            if (t < 1440) a.ang = lerp(-5, 5, yoyo(t % 180, 90))
            for (let k = 0; k < 12; k++) B(-2 * dir, 7, k % 2 ? 0x8c5a36 : 0x5f3a26, -(6 + rnd(id, k) * 7) * dir, 2, 420, k * 110, 4 + rnd(id + 1, k) * 3)
            sc.label = 'výjev: hrabe'; break
          case 'zahi': // křeček si cpe líce
            for (let k = 0; k < 4; k++) B(9 * dir, 4, 0xf2c230, -7 * dir, -8, 260, k * 260, 2)
            { const f = t >= 820 && t < 1750 ? '_g2' : t >= 300 && t < 1950 ? '_g1' : ''; if (f && has(base + f)) a.frame = base + f }   // líce ve dvou kreslených stupních
            sc.label = 'výjev: cpe si líce'; break
          case 'aur': // bobr pleskne ocasem
            for (const s of [0, 440, 880]) if (t >= s && t < s + 220) a.ang = -14 * dir * yoyo(t - s, 110, quadIn)
            for (const d of [150, 480, 810]) for (let k = 0; k < 4; k++) B(-8 * dir, 9, 0xe8e6d8, (k - 1.5) * 3, -2, 260, d, 2)
            sc.label = 'výjev: pleská ocasem'; break
          case 'thal': // vydra si pohazuje oblázkem
            for (let k = 0; k < 3; k++) B(6 * dir, -1, 0xcdd6e6, 1 * dir, 0, 520, k * 560, 11, 2)
            for (const s of [0, 840, 1680]) if (t >= s && t < s + 560) a.sy = -1 * yoyo(t - s, 280)
            sc.label = 'výjev: pohazuje oblázkem'; break
          case 'barb': // krysák se drbe za uchem a odskáčou z něj blechy
            if (t < 1100) { const f = base + (Math.floor(t / 110) % 2 ? '_g2' : '_g1'); if (has(f)) a.frame = f }
            for (let k = 0; k < 5; k++) B(-5 * dir, -5, 0x1a1426, -(4 + rnd(id, k) * 6) * dir, 12, 420, 200 + k * 190, 4 + rnd(id + 1, k) * 3)
            sc.label = 'výjev: drbe se, blechy'; break
          case 'free': // veverka upustí žalud, zahrabe ho a rozhlédne se
            B(1 * dir, 1, 0xb8791e, 3 * dir, 8, 320, 0, 2, 2)
            if (t >= 340 && t < 1240) a.sy = yoyo((t - 340) % 180, 90)
            for (let k = 0; k < 10; k++) B(6 * dir, 10, k % 2 ? 0xb07f42 : 0x5f3a26, (4 + rnd(id, k) * 7) * dir, 1, 420, 380 + k * 80, 3 + rnd(id + 1, k) * 4)
            if (t >= 1350 && t < 1800) a.flip = !a.flip
            if (t >= 1650 && t < 1800 && has(base + '_b')) a.frame = base + '_b'
            sc.label = 'výjev: zahrabe žalud'; break
        }
        sc.fx.push(ctx => { for (const b of bits) bit(ctx, t, bx, by, ...b) })
        sc.actors.push(a)
      },
    },
    work: {
      name: 'práce', dur: () => TOOLS.reduce((s, x) => s + x[1] * (x[0] === 'saw' ? 4 : 2), 0),
      run(u, t, T, sc) {
        let k = 0
        for (; k < TOOLS.length - 1; k++) { const len = TOOLS[k][1] * (TOOLS[k][0] === 'saw' ? 4 : 2); if (t < len) break; t -= len }
        const [kind, dur, label, chip] = TOOLS[k]
        const p = (t % dur) / dur, cyc = Math.floor(t / dur), pose = toolPose(kind, p), dir = 1
        const a = actor(u, HX[1], unitFrame('workerb', u.kin))
        a.sy = pose.body
        a.tool = { frame: `tool_${kind}`, x: (3.5 + pose.ox) * dir, y: -0.5 + pose.oy + pose.body, ang: pose.ang * dir, ox: kind === 'saw' ? 0.12 : 0.5, oy: kind === 'saw' ? 0.45 : 0.92 }
        // Úlomky, hlína či piliny v okamžiku úderu (funkce `chips`).
        const far = kind === 'shovel' ? -9 : kind === 'saw' ? 7 : 10, n = kind === 'shovel' ? 5 : 3, cd = kind === 'shovel' ? -dir : dir
        const x0 = a.x + far * dir, y0 = a.y + (kind === 'shovel' ? -6 : 6)
        sc.fx.push(ctx => {
          for (const h of pose.hits) {
            const age = (p - h) * dur
            if (age < 0 || age > 420) continue
            for (let i = 0; i < n; i++) {
              const s = u.seed + cyc * 7 + Math.round(h * 100)
              const dx = cd * (1 + rnd(s, i) * 5) + (rnd(s + 1, i) - 0.5) * 3, up = 2 + rnd(s + 2, i) * 4
              const y = age < 160 ? y0 - up * quadOut(age / 160) : lerp(y0 - up, y0 + 3, quadIn((age - 160) / 260))
              ctx.fillStyle = hex(chip[i % chip.length]); ctx.globalAlpha = age < 160 ? 1 : lerp(1, 0.2, quadIn((age - 160) / 260))
              ctx.fillRect(x0 + dx * age / 420, y, 1, 1); ctx.globalAlpha = 1
            }
          }
        })
        sc.label = `práce: ${label}`
        sc.actors.push(a)
      },
    },
    sleep: {
      name: 'zimní spánek', dur: () => 3000,
      run(u, t, T, sc) {
        const a = actor(u, HX[1], unitFrame('sleep', u.kin))
        a.scy = lerp(1, 1.07, yoyo(T % 3000, 1500, sineIO)); a.zzz = true
        sc.actors.push(a)
      },
    },
  }
  const combat = u => u.def.str > 0 && !u.def.civilian && !u.def.thief && u.def.role !== 'ram'
  /** Které animace jednotka má. */
  function modesOf(u) {
    if (u.type === 'workerb') return ['work']
    if (u.type === 'sleep') return ['sleep']
    if (u.type === 'boat') return ['water']
    const m = ['idle']
    m.push(u.def.naval ? 'water' : 'walk')
    if (combat(u)) m.push('attack')
    m.push('hit', 'die')
    if (GAGS.includes(u.kin) && !u.def.naval && !u.def.siege) m.push('gag')
    if (!u.def.naval && !u.def.thief) m.push('water')
    return m
  }
  function runUnit(u, T, sc) {
    const ms = modesOf(u)
    let mode = S.mode, t
    if (ms.length === 1) mode = ms[0]
    if (mode === 'walk' && u.def.naval) mode = 'water'
    if (mode !== 'all' && !ms.includes(mode)) mode = 'idle'
    if (mode === 'all') {
      // Postupně všechno: každá animace dvakrát (stání jednou).
      const parts = ms.map(m => [m, ANIM[m].dur(u) * (m === 'idle' || m === 'die' ? 1 : 2)])
      let tt = T % parts.reduce((s, p) => s + p[1], 0)
      for (const [m, len] of parts) { if (tt < len) { mode = m; break } tt -= len }
      t = tt % ANIM[mode].dur(u)
    } else t = T % ANIM[mode].dur(u)
    sc.label = ANIM[mode].name
    ANIM[mode].run(u, t, T, sc)
  }

  // ---------------------------------------------------------------- scény (plátna překreslovaná každý snímek)
  let stages = [], flips = []
  const seen = new IntersectionObserver(es => { for (const e of es) e.target._on = e.isIntersecting }, { rootMargin: '200px' })
  function sizeStage(st) {
    const r = S.z * (window.devicePixelRatio || 1)
    st.cv.width = Math.round(st.w * r); st.cv.height = Math.round(st.h * r)
    st.cv.style.width = `${st.w * S.z}px`; st.cv.style.height = `${st.h * S.z}px`
    st.r = r
  }
  /** Plátno scény; `draw(ctx, T, st)` kreslí v bodech hry, popisek vrací jako text. */
  function stage(w, h, draw) {
    const cv = el('canvas', { class: 'stage' })
    const st = { cv, w, h, draw, ctx: cv.getContext('2d') }
    sizeStage(st); stages.push(st); seen.observe(cv)
    return cv
  }
  function paint(st, T) {
    const ctx = st.ctx
    ctx.setTransform(st.r, 0, 0, st.r, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.globalAlpha = 1
    const label = st.draw(ctx, T, st)
    if (label) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      const px = Math.max(10, Math.round(3.6 * st.r))
      ctx.font = `${px}px system-ui, sans-serif`; ctx.textAlign = 'left'
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(16,19,31,.85)'; ctx.strokeText(label, 5, px + 3)
      ctx.fillStyle = '#fff'; ctx.fillText(label, 5, px + 3)
    }
  }
  function unitStage(u) {
    return stage(W, H, (ctx, T) => {
      const sc = { actors: [], fx: [], water: false, label: '' }
      runUnit(u, T, sc)
      drawGround(ctx, W, H, sc.water, T)
      for (const a of sc.actors) drawActor(ctx, a, T)
      for (const f of sc.fx) f(ctx)
      return sc.label
    })
  }

  // ---------------------------------------------------------------- nehybné obrázky a střídání snímků
  function resolve(name, nat) {
    const n = S.fine ? fineOf(name) : name
    let c = sprite(n, nat), k = scOf(n)
    if (!has(n)) { if (S.fine && ui2C[name]) { c = ui2C[name]; k = 0.5 } else c = uiC[name] }
    return c ? { c, k } : null
  }
  function figure(cv, w, h, cap) {
    cv.classList.add('px')
    const f = el('figure', { 'data-q': cap.toLowerCase() }, el('div', { class: 'box' }, cv), el('figcaption', { text: cap }))
    f.style.setProperty('--w', w); f.style.setProperty('--h', h)
    return f
  }
  function still(name, nat, cap) {
    const r = resolve(name, nat)
    if (!r) return null
    const cv = el('canvas'); cv.width = r.c.width; cv.height = r.c.height
    cv.getContext('2d').drawImage(r.c, 0, 0)
    return figure(cv, r.c.width * r.k, r.c.height * r.k, cap ?? name)
  }
  /** Střídání snímků po `ms` (vítr v korunách, prapor, vlny, jednorázové efekty s pauzou). */
  function flip(names, ms, nat, cap, pause = 0) {
    const fr = names.map(n => resolve(n, nat)).filter(Boolean)
    if (!fr.length) return null
    const cv = el('canvas'); cv.width = fr[0].c.width; cv.height = fr[0].c.height
    flips.push({ cv, fr, ms, pause, last: -2, ctx: cv.getContext('2d') }); seen.observe(cv)
    return figure(cv, fr[0].c.width * fr[0].k, fr[0].c.height * fr[0].k, cap ?? `${names[0]} (${names.length} sn.)`)
  }
  function paintFlip(f, T) {
    const n = f.fr.length, i = Math.floor((T % (n * f.ms + f.pause)) / f.ms)
    const k = i < n ? i : -1
    if (k === f.last) return
    f.last = k
    f.ctx.clearRect(0, 0, f.cv.width, f.cv.height)
    if (k >= 0) f.ctx.drawImage(f.fr[k].c, 0, 0)
  }

  // ---------------------------------------------------------------- stránka
  const TYPES = [...Object.keys(D.units), 'workerb', 'boat', 'sleep']
  const EXTRA = { workerb: 'při práci', boat: 'vor (naloděná jednotka)', sleep: 'zimní spánek' }
  const SUFFIX = { '': 'základ', _w1: 'krok 1', _w2: 'krok 2', _w3: 'krok 3', _t1: 'hlava 1', _t2: 'hlava 2', _s: 'plave', _o: 'obsazený', _0: 'bez žaludu', _b: 'mrknutí', _g1: 'výjev 1', _g2: 'výjev 2', _a1: 'nápřah', _a2: 'výpad', _n: 'nádech' }
  const KINS = [...D.playable, 'barb', 'free', '']
  const kinName = k => (k ? D.nat[k].name : 'Obecné zvíře (záložní kresba)')
  const typesOf = k => TYPES.filter(t => has(`u_b${k}${t}`))
  const unitName = (kin, nat, type) => (EXTRA[type] ? `${type === 'workerb' ? D.names[nat].worker + ' ' : ''}${EXTRA[type]}` : D.names[nat][type])

  function unitCard(kin, type, note) {
    const nat = kin || 'barb', def = D.units[type === 'workerb' ? 'worker' : type] || {}
    const u = { kin, nat, type, def, size: 1, seed: TYPES.indexOf(type) * 13 + KINS.indexOf(kin) }
    const base = `u_b${kin}${type}`
    const name = unitName(kin, nat, type)
    const frames = el('div', { class: 'row' }, Object.keys(SUFFIX).filter(s => has(base + s)).map(s => still(base + s, nat, SUFFIX[s])))
    const card = el('div', { class: 'card', 'data-q': `${name} ${base} ${kinName(kin)}`.toLowerCase() },
      unitStage(u),
      el('div', { class: 'nm' }, name, note ? el('em', { text: note }) : null, ' ', el('small', { text: base })),
      frames)
    // Šik a voj: postavy navíc stojí za jednotkou (vlevo a vpravo vzadu), jak je kreslí hra.
    // Spojují se jen pěchota, rychlí útočníci, střelci a plavidla (mergeable v pravidlech): stroje, Kláda, Posed ani zvěd ne.
    if (!def.civilian && !def.thief && !def.siege && !def.engine && type !== 'scout' && !EXTRA[type]) {
      const naval = !!def.naval
      const det = el('details', {}, el('summary', { text: naval ? `Flotila a${NB}vorstvo` : `Šik a${NB}voj` }))
      det.addEventListener('toggle', () => {
        if (!det.open || det._made) return
        det._made = true
        det.append(el('div', { class: 'pair' }, [2, 3].map(n => el('div', {}, el('span', { text: `${naval ? (n === 2 ? 'Flotila' : 'Vorstvo') : n === 2 ? 'Šik' : 'Voj'} (${n}${NB}jednotky)` }), unitStage({ ...u, size: n })))))
      })
      card.append(det)
    }
    return card
  }

  /** Pixely základního snímku jednotky v barvách rodu (bez siluet), po jednom čísle na bod. */
  function unitPixels(frame, nat) {
    const keep = S.sil; S.sil = false
    const c = sprite(frame, nat); S.sil = keep
    return new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer)
  }
  /** Podobnost dvou kreseb: shoda obrysu (průnik ku sjednocení) a podíl bodů se stejnou barvou. */
  function likeness(a, b) {
    let both = 0, any = 0, same = 0
    for (let i = 0; i < a.length; i++) {
      const pa = a[i] >>> 24 > 0, pb = b[i] >>> 24 > 0
      if (pa || pb) any++
      if (pa && pb) { both++; if (a[i] === b[i]) same++ }
    }
    return { shape: both / any, paint: same / any }
  }
  // Profese jednoho druhu v řadě vedle sebe a pod nimi dvojice, které si jsou nejpodobnější.
  function overview(main) {
    main.append(el('h3', { id: 'prehled', text: 'Profese vedle sebe' }),
      el('p', { class: 'note', text: `Všechny jednotky, které rod staví, v${NB}jedné řadě. Pod řadou je pět dvojic s${NB}nejpodobnějším obrysem: „obrys“ říká, jak moc se kryjí siluety, „kresba“, kolik bodů má i${NB}stejnou barvu. Přepínač „siluety“ nahoře ukáže jednotky jen jako tmavý tvar.` }))
    const report = []
    for (const kin of [...D.playable, 'barb', 'free']) {
      const types = D.builds[kin].filter(t => has(`u_b${kin}${t}`))
      const px = types.map(t => unitPixels(`u_b${kin}${t}`, kin))
      const pairs = []
      for (let i = 0; i < types.length; i++) for (let j = i + 1; j < types.length; j++) pairs.push({ a: types[i], b: types[j], ...likeness(px[i], px[j]) })
      pairs.sort((x, y) => y.shape - x.shape)
      const pct = v => `${Math.round(v * 100)}${NB}%`
      const top = pairs.slice(0, 5)
      report.push({ kin: D.nat[kin].name, pairs: top.map(p => `${D.names[kin][p.a]} × ${D.names[kin][p.b]} ${Math.round(p.shape * 100)}/${Math.round(p.paint * 100)}`) })
      main.append(
        el('h4', {}, el('i', { style: `background:${hex(D.nat[kin].color)};width:10px;height:10px;border-radius:2px;display:inline-block;margin-right:6px` }), D.nat[kin].name),
        el('div', { class: 'row' }, types.map(t => still(`u_b${kin}${t}`, kin, D.names[kin][t]))),
        el('div', { class: 'row sim' }, top.map(p => el('div', { class: 'pairbox' },
          still(`u_b${kin}${p.a}`, kin, D.names[kin][p.a]), still(`u_b${kin}${p.b}`, kin, D.names[kin][p.b]),
          el('span', { text: `obrys ${pct(p.shape)}, kresba ${pct(p.paint)}` })))))
    }
    window.gallerySim = report
  }

  function unitsSection(main) {
    main.append(el('h2', { id: 'jednotky', text: 'Jednotky' }),
      el('p', { class: 'note', text: `Každá jednotka stojí na poli tak jako ve hře (stín, barvy rodu, stejné časování pohybu). Nahoře se volí animace, zvětšení a${NB}podklad; pod scénou jsou všechny nakreslené snímky. Šik a${NB}voj jsou v${NB}rozbalovacím seznamu pod každou bojovou jednotkou.` }))
    overview(main)
    for (const kin of KINS) {
      const nat = kin || 'barb', types = typesOf(kin)
      if (!types.length) continue
      const builds = new Set([...D.builds[nat], 'workerb', 'boat', 'sleep'])
      const mine = kin && D.playable.includes(kin) ? types.filter(t => builds.has(t)) : types
      const rest = types.filter(t => !mine.includes(t))
      const head = el('h3', { id: `k-${kin || 'gen'}` }, el('i', { style: `background:${hex(D.nat[nat].color)}` }), kinName(kin))
      const grid = el('div', { class: 'grid' }, mine.map(t => unitCard(kin, t, D.units[t]?.nation === kin ? 'unikátní' : '')))
      if (kin) main.append(head, grid)
      else main.append(el('details', { class: 'sub', id: 'k-gen' }, el('summary', { text: `${kinName(kin)} – ${types.length}${NB}jednotek bez příslušnosti k${NB}druhu` }), grid))
      if (rest.length) {
        const det = el('details', { class: 'sub' }, el('summary', { text: `${kinName(kin)}: kresby jednotek, které tento rod ve hře nestaví (${rest.length})` }))
        det.addEventListener('toggle', () => { if (det.open && !det._made) { det._made = true; det.append(el('div', { class: 'grid' }, rest.map(t => unitCard(kin, t, 'nestaví')))); applyFilter() } })
        main.append(det)
      }
    }
  }

  // Scéna se značkami u jednotky: odznak role, dostřel, hodnost, povýšení, přezbrojení, opevnění, životy, nepřítel.
  function marksStage(type, foe) {
    return stage(60, 46, (ctx, T) => {
      drawGround(ctx, 60, 46, false, T, 26, 30)
      const def = D.units[type], nat = foe ? 'barb' : 'aur'
      const keep = S.badges; S.badges = true
      drawActor(ctx, { frame: unitFrame(type, nat), nat, def, x: 30, y: 24, foe }, T)
      S.badges = keep
      ctx.save(); ctx.translate(30, 24)
      drawSpr(ctx, hd('mk_rank3'), null, -11, 9, { oy: 1 })
      if (!foe) {
        drawSpr(ctx, 'mk_promo', null, 0, -13 - 2 * yoyo(T % 1040, 520, sineIO))
        drawSpr(ctx, 'mk_up', null, 9, -7)
        drawSpr(ctx, 'mk_fort', null, 10, 8)
      }
      ctx.fillStyle = '#10131f'; ctx.fillRect(-8, 10, 16, 4)
      ctx.fillStyle = foe ? '#e0453d' : '#f2c230'; ctx.fillRect(-7, 11, foe ? 4 : 8, 2)
      ctx.restore()
      return foe ? 'nepřítel ve válce' : 'vlastní se vším všudy'
    })
  }
  // Samotné střely: kolik jich letí, jak vysoko a jestli se točí.
  function shotStage(shot, cap) {
    const dur = shot.n === 1 ? 420 : 300
    const cv = stage(W, H, (ctx, T) => {
      const t = T % (dur + 900)
      drawGround(ctx, W, H, false, T)
      lob(ctx, t - 200, 5, HX[0], CY - 4, HX[2], CY - 4, shot, dur)
      fxAnim(ctx, 'fx_hit_', 5, 18, t - 200 - dur, HX[2], CY - 3)
      return `${shot.frame.slice(3)} ×${shot.n}, oblouk ${shot.arc}${shot.spin ? ', točí se' : ''}`
    })
    return el('div', { class: 'card', 'data-q': `${shot.frame} ${cap}`.toLowerCase() }, cv, el('div', { class: 'nm' }, el('small', { text: cap })))
  }
  // Odpal obřího žaludu (playAcorn): vzlet z praku, pád na cíl, záblesk, dva prstence rázové vlny a dým přes okolní pole.
  function acornStage() {
    const w = 230, h = 150, fx = 40, fy = 118, tx = 182, ty = 118
    return stage(w, h, (ctx, T) => {
      const t = T % 3600
      drawGround(ctx, w, h, false, T, 118, 40 - 32)
      drawSpr(ctx, hd('f_sling'), null, fx, fy, { oy: 0.75 })
      drawSpr(ctx, S.fine && has('h2_kcity_barb_2') ? 'h2_kcity_barb_2' : 'kcity_barb_2', 'barb', tx, ty, { oy: 0.75 })
      const frame = hd('fx_bigacorn'), a = 400, b = a + 620 + 360
      fxAnim(ctx, 'fx_smoke_', 4, 10, t - a, fx, fy - 4)
      if (t >= a && t < a + 620) { const p = (t - a) / 620, e = quadOut(p); drawSpr(ctx, frame, null, lerp(fx - 8, fx + 70, e), lerp(fy - 8, fy - 260, e), { ang: 540 * p, scale: lerp(1, 1.8, e) }) }
      if (t >= b && t < b + 520) {
        const p = (t - b) / 520, e = quadIn(p)
        ellipse(ctx, tx, ty + 6, 5 * lerp(1, 5, e), 2.5 * lerp(1, 5, e), 'rgba(10,16,36,.5)')
        drawSpr(ctx, frame, null, lerp(tx - 60, tx, e), lerp(ty - 280, ty, e), { ang: 400 * p, scale: 2.2 })
      }
      const hit = t - b - 520
      if (hit >= 0) {
        for (const [r, delay, col] of [[90, 0, '255,240,160'], [130, 110, '240,138,44']]) {
          const p = (hit - delay) / 520
          if (p < 0 || p > 1) continue
          const e = quadOut(p)
          ellipse(ctx, tx, ty, 6 * lerp(1, r / 12, e), 4 * lerp(1, r / 12, e), `rgba(${col},${0.75 * (1 - e)})`)
        }
        fxAnim(ctx, 'fx_hit_', 5, 18, hit, tx, ty - 3, { scale: 2 })
        const nb = [[32, 0], [16, 24], [-16, 24], [-32, 0], [-16, -24], [16, -24]]
        nb.forEach(([dx, dy], k) => fxAnim(ctx, 'fx_smoke_', 4, 10, hit - 60 - k * 45, tx + dx, ty + dy - 2, { scale: 1.5 }))
        fxAnim(ctx, 'fx_smoke_', 4, 10, hit, tx, ty - 6, { scale: 2.5 })
        floater(ctx, 'zásah', '#ff6b5e', tx, ty - 18, hit)
        if (hit < 260) { ctx.fillStyle = `rgba(255,244,200,${0.8 * (1 - hit / 260)})`; ctx.fillRect(0, 0, w, h) }
      }
      return 'odpal obřího žaludu'
    })
  }
  // Ryba: vyskočí, udělá salto, žbluňkne a po chvíli se vynoří (ambient ve hře).
  function fishStage() {
    return stage(44, 40, (ctx, T) => {
      const t = T % 4200, an = n => (S.fine && has(`anh_${n}`) ? `anh_${n}` : `an_${n}`)
      drawGround(ctx, 44, 40, true, T, 22, 22)
      const jump = t - 1200
      drawSpr(ctx, an(jump >= 560 && jump < 860 ? 'splash' : 'ripple'), null, 22, 24)
      if (jump < 0 || jump >= 1660) drawSpr(ctx, an('fish'), null, 22, 20 + (jump >= 1660 ? 2 * (1 - quadOut(seg(jump, 1660, 320))) : 0), { alpha: jump >= 1660 ? seg(jump, 1660, 320) : 1 })
      else if (jump < 560) drawSpr(ctx, an('fish'), null, 22, 20 - 8 * yoyo(jump, 280, quadOut), { ang: -360 * sineIO(jump / 560) })
      return 'ryba'
    })
  }

  /** Skupiny nehybné grafiky: [nadpis, výběr jmen, případná funkce pro vlastní obsah]. */
  function restSections(main, all) {
    const used = new Set()
    const take = re => all.filter(n => re.test(n) && !used.has(n)).map(n => (used.add(n), n))
    const group = (title, items, note) => {
      items = items.filter(Boolean)
      if (!items.length) return
      main.append(el('h4', { text: title }), ...(note ? [el('p', { class: 'note', text: note })] : []), el('div', { class: 'grid' }, items))
    }
    const stills = (re, nat) => take(re).map(n => still(n, nat))
    /** Dvojice snímků `x` a `x<přípona>` se střídají, zbytek zůstane nehybný. */
    const pairs = (re, suf, ms, nat) => {
      const names = take(re), out = []
      for (const n of names) {
        if (n.endsWith(suf) && names.includes(n.slice(0, -suf.length))) continue
        out.push(names.includes(n + suf) ? flip([n, n + suf], ms, nat, `${n} ↔ ${suf}`) : still(n, nat))
      }
      return out
    }
    const h2 = (id, text, note) => main.append(el('h2', { id, text }), ...(note ? [el('p', { class: 'note', text: note })] : []))

    h2('souboj', `Souboj a${NB}střely`, `Sek, zásah a${NB}dým běží stejnou rychlostí jako ve hře (16, 18 a${NB}10 snímků za sekundu) s${NB}krátkou pauzou. Střely letí po balistické křivce.`)
    group('Efekty', [
      flip([0, 1, 2, 3].map(i => `fx_slash_${i}`), 1000 / 16, null, 'fx_slash (sek)', 700),
      flip([0, 1, 2, 3, 4].map(i => `fx_hit_${i}`), 1000 / 18, null, 'fx_hit (zásah)', 700),
      flip([0, 1, 2, 3].map(i => `fx_smoke_${i}`), 100, null, 'fx_smoke (dým)', 700),
      ...stills(/^fx_(slash|hit|smoke)_\d$/),
    ])
    const shotKinds = new Map()
    for (const [nat, per] of Object.entries(D.shots)) for (const [type, shot] of Object.entries(per)) {
      const key = `${shot.frame}|${shot.n}|${shot.arc}`
      const who = `${D.nat[nat].name}: ${D.names[nat][type]}`
      if (!shotKinds.has(key)) shotKinds.set(key, { shot, who: [] })
      if (D.builds[nat].includes(type) && shotKinds.get(key).who.length < 4) shotKinds.get(key).who.push(who)
    }
    group('Střely v letu', [...shotKinds.values()].filter(s => s.who.length).map(s => shotStage(s.shot, s.who.join(', '))))
    group('Střely', stills(/^fx_(?!bigacorn)/))

    h2('dub', `Starý dub a${NB}žaludový prak`)
    group('Odpal', [el('div', { class: 'card' }, acornStage())])
    group('Dub, prak a houští', [...stills(/^f_oak_/), ...stills(/^f_sling/), ...stills(/^fx_bigacorn$/), ...stills(/^f_wild_/), ...stills(/^b_(oak|sling)$/)])

    h2('sidla', 'Sídla', `Sídla jsou v${NB}barvách svého rodu; prapor se třepotá (základ ↔ _f). Řada wkcity je ručně kreslená zimní podoba.`)
    for (const k of [...D.playable, 'free', 'barb']) {
      const row = []
      for (const pre of ['kcity', 'wkcity']) for (const n of [1, 2, 3]) {
        const b = `${pre}_${k}_${n}`
        used.add(b); used.add(`${b}_f`)
        row.push(has(`${b}_f`) ? flip([b, `${b}_f`], 510, k, `${pre} ${n}`) : still(b, k, `${pre} ${n}`))
      }
      group(D.nat[k].name, row)
    }

    h2('krajina', 'Krajina', `Jaro, podzim a${NB}zimu (kromě holých stromů a${NB}zimních sídel) si hra z${NB}letních obrázků přebarvuje sama až za běhu, proto tu jsou jen letní podoby.`)
    group('Terén', [
      flip([0, 1, 2, 3].map(i => `t_coast_${i}`), 400, null, 't_coast (vlny)'), flip([0, 1, 2, 3].map(i => `t_ocean_${i}`), 400, null, 't_ocean (vlny)'), flip([0, 1, 2, 3].map(i => `t_deep_${i}`), 500, null, 't_deep (vlny)'),
      ...stills(/^t_/),
    ])
    group(`Přechody a${NB}břehy`, [...stills(/^blend_/), ...stills(/^soft_/), ...stills(/^shore_/)])
    group(`Lesy a${NB}stromy (vítr ↔ _w)`, [...pairs(/^f_forest_/, '_w', 600), ...pairs(/^tr_/, '_w', 600)])
    group(`Kopce a${NB}hory`, stills(/^(f|fh)_(hills|mountain)_/))
    group('Místa na mapě', [...pairs(/^f_camp/, '_w', 340), ...stills(/^f_/)])
    group('Suroviny', [...pairs(/^r_wheat/, '_w', 600), ...stills(/^(r|rh)_/)])
    group('Vylepšení polí', stills(/^(i|ih)_/))
    group(`Stezky, řeky a${NB}hranice`, [...stills(/^road_/), ...stills(/^(river|riverh)_/), ...stills(/^border_/)])
    group('Drobnosti v krajině'.replace('v ', `v${NB}`), stills(/^d_/))
    group('Zvěř', [el('div', { class: 'card' }, fishStage()), flip(['an_deer', 'an_deer', 'an_deer_g', 'an_deer_g', 'an_deer'], 900, null, 'an_deer (pastva)'), ...stills(/^(an|anh)_/)])

    h2('znacky', 'Značky na mapě')
    group('Značky u jednotky'.replace('u ', `u${NB}`), [el('div', { class: 'card' }, marksStage('archer', false)), el('div', { class: 'card' }, marksStage('warrior', true))])
    group(`Kurzor a${NB}pole`, [flip(['hex_cursor_0', 'hex_cursor_1'], 333, null, 'hex_cursor'), ...stills(/^hex_/), ...stills(/^(fog|path_dot|ic_tip)$/), ...stills(/^mark_/)])
    group(`Značky a${NB}nářadí`, [...stills(/^mk_/), ...stills(/^tool_/)])
    const roles = take(/^role_/)
    group('Odznaky rolí v barvách rodů'.replace('v ', `v${NB}`), roles.flatMap(r => [...D.playable, 'barb', 'free'].map(k => still(r, k, `${r.slice(5)} · ${D.nat[k].name}`))))

    h2('rozhrani', 'Rozhraní')
    const bname = n => { const id = n.slice(2); return D.buildings[id] ?? (id.startsWith('n_') && D.nat[id.slice(2)] ? `stavba rodu: ${D.nat[id.slice(2)].name}` : id) }
    group('Stavby', take(/^b_/).map(n => still(n, null, `${bname(n)} · ${n}`)))
    group('Vůdci', stills(/^p_b_/))
    group('Stařešinové', stills(/^p_e_/))
    group('Erby', stills(/^em_/))
    group('Ikony', stills(/^ic_/))
    group('Prvky rozhraní', stills(/^ui_/))
    const t = D.title
    main.append(el('h4', { text: 'Úvodní obrazovka' }), el('div', { class: 'title' }, el('img', { src: t.sky }), el('img', { src: t.bg }), el('img', { src: S.fine ? t.fg2 : t.fg })))

    const left = all.filter(n => !used.has(n))
    if (left.length) { h2('zbytek', 'Ostatní'); group(`Nezařazené (${left.length})`, left.map(n => still(n))) }
  }

  function rawSection(main) {
    const det = el('details', { class: 'sub', id: 'atlas' }, el('summary', { text: `Celý atlas snímek po snímku (${Object.keys(D.fr).length}), včetně jemných podob a${NB}zástupných barev` }))
    det.addEventListener('toggle', () => {
      if (!det.open || det._made) return
      det._made = true
      const keep = S.fine; S.fine = false
      det.append(el('div', { class: 'grid' }, Object.keys(D.fr).map(n => still(n))))
      S.fine = keep
      applyFilter()
    })
    main.append(el('h2', { text: 'Atlas' }), det)
  }

  function applyFilter() {
    const q = S.q.trim().toLowerCase()
    for (const e of document.querySelectorAll('[data-q]')) e.classList.toggle('hide', !!q && !e.getAttribute('data-q').includes(q))
  }
  function applyBg() {
    const b = BG[S.bg], st = document.documentElement.style
    st.setProperty('--bgc', b.color || tileColor(b.tiles[0]))
    if (b.tiles) {
      // Dlaždice pod nehybnými obrázky: dva řádky šestiúhelníků, aby vzor navazoval.
      const c = el('canvas'); c.width = 32; c.height = 48
      const x = c.getContext('2d'), t = sprite(b.tiles[0])
      x.fillStyle = tileColor(b.tiles[0]); x.fillRect(0, 0, 32, 48)
      for (const [dx, dy] of [[0, 0], [-16, 24], [16, 24], [0, 48], [0, -48], [-16, -24], [16, -24]]) x.drawImage(t, dx, dy)
      st.setProperty('--bgi', `url(${c.toDataURL()})`)
    } else st.setProperty('--bgi', 'none')
  }
  function render() {
    for (const s of stages) seen.unobserve(s.cv)
    for (const f of flips) seen.unobserve(f.cv)
    stages = []; flips = []
    const main = document.getElementById('main')
    main.textContent = ''
    const all = [...Object.keys(D.fr), ...Object.keys(D.ui)].filter(n => !/^u_/.test(n) && !(isFine(n) && (has(baseOf(n)) || D.ui[baseOf(n)])))
    unitsSection(main)
    restSections(main, all)
    rawSection(main)
    main.append(el('p', { class: 'note', text: `Vytvořeno ${D.made} z${NB}public/assets (npm run galerie).` }))
    applyFilter()
  }

  function bar() {
    const sel = (label, key, opts, after) => el('label', {}, label, el('select', { onchange: e => { S[key] = isNaN(+e.target.value) || e.target.value === '' ? e.target.value : +e.target.value; after?.() } },
      opts.map(([v, t]) => { const o = el('option', { value: v, text: t }); if (String(S[key]) === String(v)) o.selected = true; return o })))
    const chk = (label, key, after) => el('label', {}, el('input', { type: 'checkbox', onchange: e => { S[key] = e.target.checked; after?.() } }), label)
    const zoom = () => { document.documentElement.style.setProperty('--z', S.z); stages.forEach(sizeStage) }
    const pause = el('button', { text: 'Pozastavit', onclick: () => { S.paused = !S.paused; pause.textContent = S.paused ? 'Pustit' : 'Pozastavit' } })
    document.getElementById('bar').append(
      el('b', { class: 't', text: 'Starý dub – galerie' }),
      sel('Animace', 'mode', [['all', 'postupně všechny'], ['idle', 'stojí'], ['walk', 'chůze'], ['attack', 'útok'], ['hit', 'zásah'], ['die', `smrt a${NB}zrod`], ['gag', 'výjev druhu'], ['water', 'na vodě']]),
      sel('Rychlost', 'speed', [[1, '1×'], [0.5, '½×'], [0.25, '¼×'], [0.1, '⅒×']]),
      pause,
      sel('Zvětšení', 'z', [[1, '1×'], [2, '2×'], [3, '3×'], [4, '4×'], [6, '6×'], [8, '8×']], zoom),
      sel('Podklad', 'bg', Object.entries(BG).map(([k, b]) => [k, b.name]), applyBg),
      chk('jemná grafika', 'fine', render),
      chk('odznaky rolí', 'badges'),
      chk('siluety', 'sil', render),
      el('label', {}, 'Hledat', el('input', { type: 'search', placeholder: 'rváč, tark, fx_…', oninput: e => { S.q = e.target.value; applyFilter() } })),
      el('nav', {},
        el('a', { href: '#prehled', text: 'Profese vedle sebe' }),
        el('span', { text: '·' }),
        el('a', { href: '#jednotky', text: 'Jednotky:' }),
        KINS.map(k => el('a', { href: `#k-${k || 'gen'}`, text: k ? D.nat[k].name : 'obecné' })),
        el('span', { text: '·' }),
        [['souboj', 'Souboj'], ['dub', 'Starý dub'], ['sidla', 'Sídla'], ['krajina', 'Krajina'], ['znacky', 'Značky'], ['rozhrani', 'Rozhraní'], ['atlas', 'Atlas']].map(([id, t]) => el('a', { href: `#${id}`, text: t }))),
    )
  }

  const loadImg = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src })
  const toCanvas = img => { const c = el('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); return c }
  async function init() {
    const atlas = await loadImg(D.atlas)
    const ac = el('canvas'); ac.width = atlas.naturalWidth; ac.height = atlas.naturalHeight
    actx = ac.getContext('2d', { willReadFrequently: true })
    actx.drawImage(atlas, 0, 0)
    await Promise.all([
      ...Object.entries(D.ui).map(async ([n, src]) => { uiC[n] = toCanvas(await loadImg(src)) }),
      ...Object.entries(D.ui2).map(async ([n, src]) => { ui2C[n] = toCanvas(await loadImg(src)) }),
    ])
    bar(); applyBg(); render()
    let T = 0, last = performance.now()
    const loop = now => {
      const dt = Math.min(100, now - last); last = now
      if (!S.paused) T += dt * S.speed
      for (const s of stages) if (s.cv._on) paint(s, T)
      for (const f of flips) if (f.cv._on) paintFlip(f, T)
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
    window.galleryReady = true
  }
  init().catch(e => { document.getElementById('main').textContent = `Galerii se nepodařilo načíst: ${e?.message ?? e}` })
})()
