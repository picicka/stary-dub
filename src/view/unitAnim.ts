// Pohyb jednotek na mapě: práce hrabáčů s nářadím, krok při chůzi, prach a brázda za jednotkou, střely.
import type { MapScene, UnitView } from './MapScene.ts'
import { A, D_FOG } from './mapData.ts'
import { bonesOf, loopFrame, rest, show } from './boneClips.ts'

/**
 * Animace práce hrabáčů podle toho, co stavějí: krumpáč (lom), motyka (záhon), kladivo (ohrada),
 * dřevárna (dřevárna v lese) a lopata (cesta). Nářadí je samostatný obrázek, který se otáčí kolem ruky.
 */
export function animateWork(sc: MapScene, v: UnitView, job: string | null): void {
  if (job === (v.job ?? null)) return
  v.work?.stop(); v.tool?.destroy()
  v.work = undefined; v.tool = undefined; v.job = job ?? undefined
  v.spr.setY(0)
  const bones = bonesOf(sc, v)
  if (bones) rest(sc, v)
  if (!job) return
  const kind = job === 'mine' ? 'pick' : job === 'farm' ? 'hoe' : job === 'pasture' || job === 'village' || job === 'repair' || job === 'fishery' ? 'hammer' : job === 'lumber' || job === 'clear' ? 'saw' : 'shovel'
  // Klip z kostí drží nářadí v tlapkách sám: žádný přidaný obrázek nářadí, jen smyčka snímků.
  const clip = bones && (bones.set.clips[`prace_${kind}`] ?? bones.set.clips.prace)
  if (bones && clip) {
    const total = clip.ms.reduce((a, b) => a + b, 0)
    v.work = sc.tweens.addCounter({ from: 0, to: total, duration: total, repeat: -1, onUpdate: tw => { if (v.spr.active) show(v, bones, clip.f[loopFrame(clip, tw.getValue() ?? 0)]) } })
    return
  }
  const tool = sc.pic(0, 0, A, `tool_${kind}`)
  v.c.addAt(tool, 2)
  v.tool = tool
  const dur = { pick: 950, hoe: 850, hammer: 1100, saw: 560, shovel: 1300 }[kind]
  const chip = { pick: [0xcdd6e6, 0x8a90a2], hoe: [0x8c5a36, 0x5f3a26], hammer: [0xe2b77c, 0xbd8752], saw: [0xe2b77c, 0xf8e6a4], shovel: [0x8c5a36, 0xb07f42] }[kind]
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t
  const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
  const ease = (t: number) => t * t * (3 - 2 * t)
  let last = 0
  v.work = sc.tweens.addCounter({
    from: 0, to: 1, duration: dur, repeat: -1,
    onUpdate: tw => {
      const t = tw.getValue() ?? 0
      const dir = v.spr.flipX ? -1 : 1
      let ang = 0, ox = 0, oy = 0, body = 0
      let hits: number[] = []
      if (kind === 'pick' || kind === 'hoe') {
        // Pomalý nápřah za hlavu, rychlý úder před sebe.
        const hi = kind === 'pick' ? -55 : -25, lo = kind === 'pick' ? 105 : 98
        ang = t < 0.5 ? lerp(lo, hi, ease(seg(t, 0.08, 0.5))) : t < 0.62 ? lerp(hi, lo, seg(t, 0.5, 0.62) ** 2) : lo
        body = t >= 0.58 && t < 0.78 ? 1 : 0
        hits = [0.62]
      } else if (kind === 'hammer') {
        // Tři rychlé údery a krátká pauza.
        const k = t < 0.75 ? (t / 0.25) % 1 : 0
        ang = t < 0.75 ? (k < 0.55 ? lerp(88, 30, ease(k / 0.55)) : lerp(30, 88, ((k - 0.55) / 0.45) ** 2)) : 60
        hits = [0.24, 0.49, 0.74]
      } else if (kind === 'saw') {
        // Tah dřevárnou tam a zpět, tělo se pohupuje s ní.
        ang = 14
        ox = 3 * Math.sin(t * Math.PI * 2)
        body = ox > 1.5 ? 1 : 0
        hits = [0.2, 0.7]
      } else {
        // Lopata: zarazit do země, nabrat, odhodit hlínu, vrátit.
        if (t < 0.25) { ang = lerp(150, 172, ease(t / 0.25)); oy = lerp(0, 3, ease(t / 0.25)); body = 1 }
        else if (t < 0.5) { ang = lerp(172, 95, ease(seg(t, 0.25, 0.5))); oy = lerp(3, 0, seg(t, 0.25, 0.5)) }
        else if (t < 0.64) ang = lerp(95, 35, seg(t, 0.5, 0.64) ** 2)
        else ang = lerp(35, 150, ease(seg(t, 0.64, 1)))
        hits = [0.57]
      }
      // Nářadí se neotáčí jako obrázek: z 24 předkreslených poloh po 15° se vybere nejbližší (úchop je uprostřed plátna).
      const turned = sc.hd(`tool_${kind}_a${((Math.round(ang / 15) % 24) + 24) % 24}`)
      if (sc.textures.get(A).has(turned)) { if (tool.frame.name !== turned) tool.setFrame(turned); tool.setOrigin(0.5, 0.5).setFlipX(dir < 0).setAngle(0) }
      else { if (kind === 'saw') tool.setOrigin(dir < 0 ? 0.88 : 0.12, 0.45); else tool.setOrigin(0.5, 0.92); tool.setFlipX(dir < 0).setAngle(ang * dir) }
      tool.setPosition((3.5 + ox) * dir, -0.5 + oy + body)
      v.spr.setY(body)
      // Odletující úlomky, hlína či piliny v okamžiku úderu.
      for (const h of hits) {
        if (!(last < h && t >= h) || !v.c.visible || sc.playing) continue
        const far = kind === 'shovel' ? -9 : kind === 'saw' ? 7 : 10
        sc.chips(v.c.x + far * dir * v.c.scaleX, v.c.y + (kind === 'shovel' ? -6 : 6), chip, kind === 'shovel' ? 5 : 3, kind === 'shovel' ? -dir : dir)
      }
      last = t
    },
  })
}

export function chips(sc: MapScene, x: number, y: number, colors: number[], n: number, dir: number): void {
  // V jemné grafice jsou úlomky poloviční (stejně velké jako body kreseb kolem) a je jich dvakrát tolik.
  const u = sc.fine ? 0.5 : 1
  for (let k = 0; k < n / u; k++) {
    const r = sc.add.rectangle(x, y, u, u, colors[k % colors.length]).setDepth(D_FOG - 6)
    const dx = dir * (1 + Math.random() * 5) + (Math.random() - 0.5) * 3, up = 2 + Math.random() * 4
    sc.tweens.add({ targets: r, x: x + dx, duration: 420, ease: 'Linear' })
    sc.tweens.add({ targets: r, y: y - up, duration: 160, ease: 'Quad.easeOut', onComplete: () => { sc.tweens.add({ targets: r, y: y + 3, alpha: 0.2, duration: 260, ease: 'Quad.easeIn', onComplete: () => r.destroy() }) } })
  }
}

/**
 * Střela po balistické křivce: `n` střel vyletí krátce po sobě, stoupají do výšky `arc` × vzdálenost a natáčejí se po směru letu.
 * Vrátí se, až dopadne první.
 */
export function lob(sc: MapScene, fx: number, fy: number, tx: number, ty: number, frame: string, n: number, dur: number, arc: number, spin = false): Promise<void> {
  const dist = Math.hypot(tx - fx, ty - fy)
  const h = Math.max(6, dist * arc)
  return new Promise(done => {
    for (let k = 0; k < n; k++) {
      const ox = k ? (Math.random() - 0.5) * 6 : 0, oy = k ? (Math.random() - 0.5) * 4 : 0
      const pr = sc.pic(fx, fy, A, frame).setDepth(D_FOG - 4).setVisible(false)
      let px = fx, py = fy
      // Točící se střela střídá čtyři předkreslené polohy po čtvrtotáčkách, rychlá má uprostřed letu protažený snímek.
      const base = pr.frame.name, has = (f: string) => sc.textures.get(A).has(f)
      const turns = spin && has(`${base}_r1`) ? [base, `${base}_r1`, `${base}_r2`, `${base}_r3`] : null
      const smear = !spin && has(`${base}_s`) ? `${base}_s` : ''
      const back = tx < fx
      sc.tweens.addCounter({
        from: 0, to: 1, duration: dur, delay: k * 55, ease: 'Linear',
        onStart: () => pr.setVisible(true),
        onUpdate: tw => {
          const p = tw.getValue() ?? 0
          const x = fx + (tx + ox - fx) * p, y = fy + (ty + oy - fy) * p - 4 * h * p * (1 - p)
          pr.setPosition(x, y)
          // Šíp a harpuna míří špičkou po dráze, kámen, kost či žalud se v letu točí.
          if (turns) { const q = Math.floor(p * 6) % 4, f = turns[back ? (4 - q) % 4 : q]; if (pr.frame.name !== f) pr.setFrame(f) }
          else if (spin) pr.setRotation(p * Math.PI * 3 * (back ? -1 : 1))
          else {
            if (x !== px || y !== py) pr.setRotation(Math.atan2(y - py, x - px))
            if (smear) { const f = p > 0.12 && p < 0.85 ? smear : base; if (pr.frame.name !== f) pr.setFrame(f) }
          }
          px = x; py = y
        },
        onComplete: () => { pr.destroy(); if (k === 0) done() },
      })
    }
  })
}

/** Obláček prachu (na souši) nebo zpěněná brázda (na vodě) za jednotkou v pohybu. */
export function trail(sc: MapScene, x: number, y: number, water: boolean, back: number): void {
  if (sc.calm) return
  const u = sc.fine ? 0.5 : 1
  for (let k = 0; k < 2 / u; k++) {
    const r = sc.add.rectangle(x - back * (2 + k * 2 * u), y + 8 + (water ? k : -k) * u, (water ? 2 : 1) * u, u, water ? 0xe8f6ff : 0xd9c9a0, water ? 0.8 : 0.7).setDepth(D_FOG - 40)
    sc.tweens.add({ targets: r, x: r.x - back * (water ? 4 : 2), y: r.y - (water ? 0 : 3), alpha: 0, duration: water ? 520 : 340, onComplete: () => r.destroy() })
  }
}

/**
 * Krok jednotky po dobu přesunu na sousední pole: pěší udělá dva krůčky, rychlí útočníci jeden dlouhý skok s náklonem,
 * loď se houpe. Stín zůstává na zemi, zvedá se jen postava.
 */
export type Gait = 'walk' | 'ride' | 'sail' | 'fly' | 'swim' | 'bound' | 'trot' | 'scurry' | 'lumber' | 'waddle'
export function stride(sc: MapScene, v: UnitView, dur: number, gait: Gait): void {
  if (sc.calm) return
  // Chůze z kostí: osm kreslených snímků ve vlastním tempu, fáze kroku se přenáší z pole na pole.
  const bones = bonesOf(sc, v), walk = bones?.set.clips.chuze
  if (bones && walk) {
    const t0 = v.walkT ?? 0
    v.clip = (v.clip ?? 0) + 1
    show(v, bones, walk.f[loopFrame(walk, t0)])
    sc.tweens.addCounter({ from: 0, to: dur, duration: dur, onUpdate: tw => { if (v.spr.active) show(v, bones, walk.f[loopFrame(walk, t0 + (tw.getValue() ?? 0))]) }, onComplete: () => { v.walkT = t0 + dur; rest(sc, v) } })
    return
  }
  const extra = v.extra ?? []
  // Snímky kroku (zvednutá levá a pravá noha, u sov křídla nahoře a dole) mají jen některé jednotky; ostatní se jen pohupují.
  const base = v.key, cut = base.lastIndexOf('_')
  const step = (i: number) => `${base.slice(0, cut)}_w${i}${base.slice(cut)}`
  // Běžec má tři snímky (nohy pod tělem, rozkrok, pod tělem, opačný rozkrok), cválající kůň jen jeden navíc.
  const has = (i: number) => sc.textures.get(A).has(step(i))
  const has2 = (f: string) => sc.textures.get(A).has(f)
  const noSteps = gait === 'sail' || gait === 'swim' || !has(1)
  // Vlčí skok je kreslený natažený snímek (`_a2`), ne přetáčení stojícího obrázku.
  const leap = gait === 'bound' && has2(`${base.slice(0, cut)}_a2${base.slice(cut)}`) ? `${base.slice(0, cut)}_a2${base.slice(cut)}` : ''
  const steps = noSteps || leap ? null : gait === 'fly' ? [step(1), has(2) ? step(2) : base, step(1), has(2) ? step(2) : base] : has(3) ? [step(1), base, step(1), step(3)] : [step(1), base, has(2) ? step(2) : step(1), base]
  // Pěší udělá na pole dva kroky, kůň jeden cval; křeček cupitá, vlk udělá jeden dlouhý skok, sova mávne dvakrát.
  const beats = gait === 'ride' || gait === 'bound' ? 2 : gait === 'scurry' ? 8 : gait === 'lumber' ? 2 : 4
  const dir = v.spr.flipX ? -1 : 1
  let shown = base
  // Výška nad zemí a náklon podle způsobu pohybu. Stín zůstává na zemi.
  const pose = (q: number): [number, number] => {
    const w = Math.PI * 2
    switch (gait) {
      case 'fly': return [-9 - Math.sin(q * w * 2) * 1.5, Math.sin(q * w) * 4 * dir]                      // sova: vysoko nad zemí, lehké houpání
      case 'swim': return [2 + Math.sin(q * w) * 0.8, Math.sin(q * w) * 5 * dir]                         // plavec: ponořený, vlní se
      case 'bound': return [-Math.sin(Math.min(1, Math.max(0, q)) * Math.PI) * 6, leap ? 0 : (0.5 - q) * 24 * dir]  // vlk: dlouhý skok (bez snímku skoku se tělo přetočí z odrazu do dopadu)
      case 'trot': return [-Math.abs(Math.sin(q * w)) * 3, Math.sin(q * w * 2) * 5 * dir]                // liška: lehké skoky
      case 'scurry': return [-Math.abs(Math.sin(q * w * 2)) * 1, Math.sin(q * w * 4) * 3]                // křeček: rychlé drobné krůčky
      case 'lumber': return [-Math.abs(Math.sin(q * Math.PI)) * 1, Math.sin(q * w) * 9]                  // medvěd: těžké kolébání
      case 'waddle': return [-Math.abs(Math.sin(q * w)) * 1.2, Math.sin(q * w) * 7]                      // jezevec, bobr a vydra na souši: batolení
      case 'ride': return [-Math.sin(Math.min(1, Math.max(0, q)) * Math.PI) * 2.6, Math.sin(q * w) * -5 * dir]
      case 'sail': return [Math.sin(q * w) * 0.6, Math.sin(q * w) * 3]
      default: return [-Math.abs(Math.sin(q * w)) * 1.6, 0]
    }
  }
  sc.tweens.addCounter({
    from: 0, to: 1, duration: dur,
    onUpdate: tw => {
      const p = tw.getValue() ?? 0
      const [y, a] = pose(p)
      v.spr.y = y
      v.spr.setAngle(a)
      extra.forEach((im, k) => { im.y = -3 + pose((p + 0.3 + k * 0.2) % 1)[0] })
      if (leap) { const fr = p > 0.12 && p < 0.82 ? leap : base; if (fr !== shown) { shown = fr; v.spr.setFrame(fr) } }
      if (steps) {
        const fr = steps[Math.min(beats - 1, Math.floor(p * beats)) % 4]
        if (fr !== shown) { shown = fr; v.spr.setFrame(fr); extra.forEach((im, k) => im.setFrame(steps[(Math.floor(p * beats) + 2 * (k + 1)) % 4])) }
      }
    },
    // Sova zůstává ve vzduchu mezi poli jedné cesty; na zem ji vrátí až umístění jednotky po dojezdu.
    onComplete: () => { v.spr.y = gait === 'fly' ? -9 : 0; v.spr.setAngle(0); extra.forEach(im => { im.y = -3 }); if ((steps || leap) && v.spr.active) { v.spr.setFrame(v.key); extra.forEach(im => im.setFrame(v.key)) } },
  })
}

/**
 * Drobné výjevy ze zvířecí říše: čas od času si zvíře, které zrovna nic nedělá, uleví po svém.
 * Vlk zvedne nohu, sova otočí hlavu a vyvrhne vývržek, liška zamyškuje, medvěd zívne, jezevec hrabe,
 * křeček si cpe líce, bobr pleskne ocasem a vydra žongluje s oblázkem; krysák se drbe za uchem a veverka
 * svobodných kmenů zahrabe žalud. Jen pro oko, hru to neovlivňuje.
 * Pózy jsou kreslené snímky (`_g1`, `_g2`, `_b` v art/units.px.js), ne roztahování obrázku; jednotka, která snímek
 * nemá (oči pod brýlemi, jezdec), ten krok vynechá.
 */
export function gag(sc: MapScene, v: UnitView, kin: string): void {
  if (sc.calm || v.gagging || !v.spr.active) return
  v.gagging = true
  const dir = v.spr.flipX ? -1 : 1
  const sx0 = v.spr.scaleX, sy0 = v.spr.scaleY
  const depth = v.c.depth + 0.5
  const flip0 = v.spr.flipX
  const done = () => { if (v.spr.active) { v.spr.setAngle(0); v.spr.y = v.lift ?? 0; v.spr.setScale(sx0, sy0); v.spr.setFrame(v.key); v.spr.setFlipX(flip0) } v.gagging = false }
  /** Jedna částice: malý čtvereček, který doletí o (dx, dy), případně obloukem, a zmizí. */
  const bit = (x: number, y: number, color: number, dx: number, dy: number, ms: number, delay = 0, arc = 0, size = 1) => {
    const u = sc.fine ? 0.5 : 1
    const r = sc.add.rectangle(v.c.x + x, v.c.y + y, Math.max(1, size) * u, Math.max(1, size) * u, color, 1).setDepth(depth).setVisible(false)
    sc.tweens.add({ targets: r, x: r.x + dx, duration: ms, delay, ease: 'Linear', onStart: () => r.setVisible(true), onComplete: () => r.destroy() })
    if (arc) sc.tweens.add({ targets: r, y: r.y - arc, duration: ms / 2, delay, ease: 'Quad.easeOut', yoyo: false, onComplete: () => { if (r.active) sc.tweens.add({ targets: r, y: r.y + arc + dy, duration: ms / 2, ease: 'Quad.easeIn' }) } })
    else sc.tweens.add({ targets: r, y: r.y + dy, duration: ms, delay, ease: 'Quad.easeIn' })
    sc.tweens.add({ targets: r, alpha: 0, duration: ms * 0.3, delay: delay + ms * 0.7 })
  }
  const cut = v.key.lastIndexOf('_'), step = (i: number) => `${v.key.slice(0, cut)}_w${i}${v.key.slice(cut)}`
  const has = (f: string) => sc.textures.get(A).has(f)
  /** Snímek výjevu téže jednotky: `b` zavřené oči, `g1` a `g2` pózy. */
  const pose = (tag: string) => `${v.key.slice(0, cut)}_${tag}${v.key.slice(cut)}`
  /** Za `ms` ukáže snímek, pokud ho jednotka má (prázdný název = základní podoba). */
  const at = (ms: number, tag: string) => sc.time.delayedCall(ms, () => { const f = tag ? pose(tag) : v.key; if (v.spr.active && has(f)) v.spr.setFrame(f) })
  switch (kin) {
    case 'tark': {
      // vlk zvedne zadní nohu a označí si území
      if (has(step(1))) v.spr.setFrame(step(1))
      sc.tweens.add({ targets: v.spr, angle: 9 * dir, duration: 220, ease: 'Quad.easeOut' })
      for (let k = 0; k < 9; k++) bit(-6 * dir, 3, 0xf2d24a, -(5 + Math.random() * 3) * dir, 6, 380, 300 + k * 110, 3)
      sc.time.delayedCall(1600, () => { if (v.spr.active) sc.tweens.add({ targets: v.spr, angle: 0, duration: 180, onComplete: done }); else done() })
      break
    }
    case 'lume': {
      // sova otočí hlavu dozadu a zpět, zadáví se a vyvrhne vývržek s myším ocáskem
      // Otáčí jen hlavou: z profilu, dozadu, z profilu a zpět (snímky `_t1` a `_t2`); tělo i výstroj stojí.
      const turn = (i: number) => `${v.key.slice(0, cut)}_t${i}${v.key.slice(cut)}`
      const show = (f: string) => () => { if (v.spr.active && has(f)) v.spr.setFrame(f) }
      sc.time.delayedCall(200, show(turn(1))); sc.time.delayedCall(420, show(turn(2))); sc.time.delayedCall(820, show(turn(1))); sc.time.delayedCall(980, show(v.key))
      sc.time.delayedCall(1000, () => { if (v.spr.active) sc.tweens.add({ targets: v.spr, y: (v.lift ?? 0) - 2, duration: 110, yoyo: true, repeat: 2 }) })
      bit(3 * dir, -4, 0x6f6a72, 4 * dir, 12, 520, 1500, 2, 2)
      bit(2 * dir, -4, 0xc9a0a0, 4 * dir, 12, 520, 1540, 2)
      sc.time.delayedCall(2200, done)
      break
    }
    case 'sylv': {
      // liška myškuje: přikrčí se, vyskočí vysokým obloukem a dopadne čenichem do trávy
      // Přikrčení je kreslený snímek (tělo o dva body níž na zkrácených nohou); kdo ho nemá, jen o bod klesne.
      // Tři kreslené pózy: přikrčení (`_a1`), natažený skok (`_a2`) a dopad s čenichem v trávě (`_g1`).
      // Jednotka bez nich (jezdec, střelec) skáče postaru natočením obrázku.
      const drawn = has(pose('a1')) && has(pose('a2')) && has(pose('g1'))
      if (drawn) v.spr.setFrame(pose('a1')); else v.spr.y = 1
      sc.time.delayedCall(260, () => {
        if (!v.spr.active) { done(); return }
        v.spr.setFrame(drawn ? pose('a2') : v.key); v.spr.y = 0
        sc.tweens.add({ targets: v.spr, y: -9, duration: 260, ease: 'Quad.easeOut', yoyo: true })
        const land = () => {
          if (drawn && v.spr.active) v.spr.setFrame(pose('g1'))
          for (let k = 0; k < 5; k++) bit(7 * dir, 8, 0x8ed65a, (Math.random() * 6 - 1) * dir, -1, 360, k * 30, 3)
          sc.time.delayedCall(drawn ? 620 : 420, done)
        }
        if (drawn) sc.time.delayedCall(520, land)
        else sc.tweens.add({ targets: v.spr, angle: { from: -25 * dir, to: 30 * dir }, duration: 520, ease: 'Sine.easeInOut', onComplete: land })
      })
      break
    }
    case 'morv': {
      // medvěd zívne: zavře oko, otevře tlamu dokořán a o bod zvedne hlavu, pak ji zase sklapne
      at(0, 'b'); at(220, 'g1')
      sc.time.delayedCall(220, () => { if (v.spr.active) v.spr.y = (v.lift ?? 0) - 1 })
      sc.time.delayedCall(1500, () => { if (v.spr.active) v.spr.y = v.lift ?? 0 })
      at(1500, 'b')
      sc.time.delayedCall(1750, done)
      sc.time.delayedCall(500, () => sc.floater?.(v.c.x + 8 * dir, v.c.y - 12, 'z', '#cdd6e6'))
      sc.time.delayedCall(950, () => sc.floater?.(v.c.x + 11 * dir, v.c.y - 16, 'z', '#8a90a2'))
      break
    }
    case 'khar': {
      // jezevec hrabe: hlína lítá dozadu
      sc.tweens.add({ targets: v.spr, angle: { from: -5, to: 5 }, duration: 90, yoyo: true, repeat: 7, onComplete: done })
      for (let k = 0; k < 12; k++) bit(-2 * dir, 7, k % 2 ? 0x8c5a36 : 0x5f3a26, -(6 + Math.random() * 7) * dir, 2, 420, k * 110, 4 + Math.random() * 3)
      break
    }
    case 'zahi': {
      // křeček si cpe zrní do lící, až se nafouknou
      for (let k = 0; k < 4; k++) bit(9 * dir, 4, 0xf2c230, -7 * dir, -8, 260, k * 260, 2)
      at(300, 'g1'); at(820, 'g2'); at(1750, 'g1')
      sc.time.delayedCall(1950, done)
      break
    }
    case 'aur': {
      // bobr pleskne ocasem o zem
      sc.tweens.add({ targets: v.spr, angle: -14 * dir, duration: 110, yoyo: true, repeat: 2, repeatDelay: 220, ease: 'Quad.easeIn', onComplete: done })
      for (const d of [150, 480, 810]) for (let k = 0; k < 4; k++) bit(-8 * dir, 9, 0xe8e6d8, (k - 1.5) * 3, -2, 260, d, 2)
      break
    }
    case 'thal': {
      // vydra si pohazuje oblázkem
      for (let k = 0; k < 3; k++) bit(6 * dir, -1, 0xcdd6e6, 1 * dir, 0, 520, k * 560, 11, 2)
      sc.tweens.add({ targets: v.spr, y: -1, duration: 280, yoyo: true, repeat: 2, repeatDelay: 280, onComplete: () => sc.time.delayedCall(200, done) })
      break
    }
    case 'barb': {
      // krysák se zuřivě drbe za uchem a odskáčou z něj blechy
      if (!has(pose('g1'))) { v.gagging = false; break }
      for (let k = 0; k < 10; k++) at(k * 110, k % 2 ? 'g2' : 'g1')
      for (let k = 0; k < 5; k++) bit(-5 * dir, -5, 0x1a1426, -(4 + Math.random() * 6) * dir, 12, 420, 200 + k * 190, 4 + Math.random() * 3)
      sc.time.delayedCall(1150, done)
      break
    }
    case 'free': {
      // veverka upustí žalud, zahrabe ho a rozhlédne se na obě strany, jestli ji nikdo neviděl
      bit(1 * dir, 1, 0xb8791e, 3 * dir, 8, 320, 0, 2, 2)
      sc.tweens.add({ targets: v.spr, y: 1, duration: 90, yoyo: true, repeat: 4, delay: 340 })
      for (let k = 0; k < 10; k++) bit(6 * dir, 10, k % 2 ? 0xb07f42 : 0x5f3a26, (4 + Math.random() * 7) * dir, 1, 420, 380 + k * 80, 3 + Math.random() * 4)
      sc.time.delayedCall(1350, () => { if (v.spr.active) v.spr.setFlipX(!flip0) })
      at(1650, 'b'); at(1800, '')
      sc.time.delayedCall(1800, () => { if (v.spr.active) v.spr.setFlipX(flip0) })
      sc.time.delayedCall(2300, done)
      break
    }
    default: v.gagging = false
  }
}
