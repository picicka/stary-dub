// Náhodné hledání strategie: místo jedné pevné povahy počítače se vylosuje mnoho strategií (pořadí výzkumu, staveb
// a tradic, zakládání sídel, velikost vojska, ochota válčit), každá odehraje tytéž partie za hráče 0 proti soupeřům
// s jejich obvyklou povahou a nejlepší se pak ověří na nových mapách, aby nevyhrálo jen štěstí. Na konci vypíše, čím
// se vítězné strategie liší od průměru (co zkoumají dřív, co staví dřív, jak zbrojí).
//   node scripts/explore.mjs [strategií=200] [--maps 8] [--top 20] [--verify 16] [--scenario river] [--landform continent]
//                            [--nations 4] [--turns 160] [--seed 1] [--jobs N] [--out soubor.json]
// --maps: na kolika partiích se každá strategie zkouší v prvním kole. --top: kolik nejlepších jde do ověření.
// --verify: na kolika nových partiích se ověřují (0 = bez ověření). --scenario: valley, islands, river, pass, random…
// --seed: jiná hodnota vylosuje jiné strategie i jiné mapy. Strategie číslo 0 je vždy výchozí povaha rodu (srovnání).
// Losuje se jen to, co je v povaze (PersonaDef v data.ts). Jak hrabáči vybírají pole, kde se zakládá sídlo a jak se
// vede boj, je pevný kód a tohle hledání se k tomu nedostane.
import { fork } from 'node:child_process'
import { cpus } from 'node:os'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d }
const rng = seed => { let x = seed * 2654435761 >>> 0; return () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), x | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// ---------------------------------------------------------------- losování strategie

/** Čísla povahy a rozsah, ve kterém se losují (celá čísla, pokud krok není desetinný). */
const KNOBS = {
  settleUntil: [40, 130, 1], armyBase: [0, 7, 1], armyPace: [8, 45, 1], reserve: [20, 150, 5], marchAt: [2, 6, 1],
  warFrom: [15, 90, 1], warMil: [3, 8, 1], warRatio: [1, 2.5, 0.1], warChance: [0.02, 0.3, 0.01], dogpile: [0, 0.2, 0.01],
  peaceRatio: [0.6, 1.2, 0.05], peaceAfter: [10, 40, 1],
}
const SWITCHES = ['martial', 'alwaysArm', 'wonderInWar', 'wallsAlways']

function randomStrategy(D, id, seed) {
  const r = rng(seed * 7919 + id * 104729 + 13)
  const pick = a => a[Math.floor(r() * a.length)]
  const shuffle = a => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
  // Pořadí výzkumu: náhodné, ale vždy až po technologiích, které jsou k dané potřeba.
  const research = []
  while (research.length < D.TECH_IDS.length) research.push(pick(D.TECH_IDS.filter(t => !research.includes(t) && D.TECHS[t].req.every(q => research.includes(q)))))
  // Stavby: jen ty, které povahy běžně stavějí (strom, prak a sněm řídí zvláštní pravidla).
  const build = shuffle(D.PERSONAS.builder.build)
  // Tradice: větve v náhodném pořadí, uvnitř větve odshora.
  const traditions = shuffle(D.BRANCH_IDS).flatMap(b => D.branchOf(b))
  const st = { id, research, build, traditions }
  for (const [k, [lo, hi, step]] of Object.entries(KNOBS)) st[k] = +(lo + Math.round(r() * (hi - lo) / step) * step).toFixed(2)
  for (const k of SWITCHES) st[k] = r() < 0.5
  return st
}

// ---------------------------------------------------------------- jedna partie

async function runGame(spec) {
  const { createGame, aiRound } = await import('../src/game/state.ts')
  const R = await import('../src/game/rules.ts')
  const D = await import('../src/game/data.ts')
  // Mapa, rod hráče 0, jeho místo i běh náhody závisí jen na čísle partie: všechny strategie hrají totéž.
  const rnd = rng(spec.map * 31337 + spec.seed)
  const first = D.PLAYABLE[Math.floor(rnd() * D.PLAYABLE.length)]
  const random = spec.scenario === 'random'
  const s = createGame(first, 'normal', spec.scenario, random ? 1 + Math.floor(rnd() * 999983) : undefined, Math.floor(rnd() * 8), [], {
    nations: spec.nations, maxTurns: spec.turns, map: { barbarians: 2, ...(random ? { landform: spec.landform, size: 0 } : {}) },
  })
  s.rng = (s.rng ^ Math.floor(rnd() * 0x7fffffff)) | 0
  const barb = s.players.length - 1
  const majors = s.players.filter(p => p.id !== barb)
  for (const p of majors) { p.human = false; p.personality = D.NATIONS[p.nation].persona }
  // Strategie 0 je výchozí povaha rodu; ostatní dostanou vylosovanou povahu.
  if (spec.strategy) {
    const st = randomStrategy(D, spec.strategy, spec.seed)
    const { id: _id, ...rest } = st
    D.PERSONAS.subject = { ...D.PERSONAS[majors[0].personality], ...rest }
    majors[0].personality = 'subject'
  }
  s.notes = []
  const me = majors[0]
  const firstTech = {}, sun = { max: 0, worked: 0, summers: 0 }
  let firstWar = 0, error = null
  try {
    while (!s.over && s.turn <= s.maxTurns + 1) {
      aiRound(s); R.drainEvents()
      for (const t of me.techs) firstTech[t] ??= s.turn
      if (!firstWar && me.war.some(w => w !== barb)) firstWar = s.turn
      // Slunečnice: kolik jich rod má a kolik jich v létě opravdu obdělává.
      if (s.turn % 5 === 2) {
        let n = 0, w = 0
        const worked = new Set(s.cities.filter(c => c.owner === 0).flatMap(c => c.worked))
        s.tiles.forEach((t, i) => { if (t.owner === 0 && t.imp === 'sunflower' && !t.ruin) { n++; if (worked.has(i)) w++ } })
        sun.max = Math.max(sun.max, n)
        if (R.seasonOf(s) === 'summer' && n) { sun.worked += w / n; sun.summers++ }
      }
    }
  } catch (e) { error = String(e && e.stack || e).slice(0, 600) }
  const sc = majors.map(p => R.score(s, p.id))
  const order = majors.map(p => p.id).sort((a, b) => (Number(s.players[b].alive) - Number(s.players[a].alive)) || sc[b] - sc[a])
  const others = sc.slice(1)
  const cs = R.citiesOf(s, 0)
  return {
    strategy: spec.strategy, map: spec.map, error, nation: me.nation, turn: s.turn, alive: me.alive,
    won: !!s.over && (s.over.winner >= 0 ? s.over.winner : order[0]) === 0, rank: order.indexOf(0) + 1,
    // Hlavní měřítko: skóre proti průměru soupeřů ve stejné partii (1 = stejně dobrý jako oni).
    ratio: sc[0] / Math.max(1, others.reduce((a, b) => a + b, 0) / others.length),
    score: sc[0], cities: cs.length, pop: cs.reduce((a, c) => a + c.pop, 0), techs: me.techs.length, firstWar,
    irrigation: firstTech.irrigation ?? 0, sunMax: sun.max, sunWorked: sun.summers ? sun.worked / sun.summers : null,
    desert: s.tiles.filter(t => t.owner === 0 && t.t === 'desert').length,
  }
}

// ---------------------------------------------------------------- běh a vyhodnocení

if (args.includes('--worker')) {
  process.on('message', async spec => { process.send(await runGame(spec)) })
} else {
  const D = await import('../src/game/data.ts')
  const count = Number(args.find(a => /^\d+$/.test(a)) ?? 200)
  const maps = Number(flag('maps', 8)), top = Number(flag('top', 20)), verify = Number(flag('verify', 16))
  const seed = Number(flag('seed', 1)), jobs = Number(flag('jobs', Math.max(1, cpus().length - 2)))
  const common = { scenario: flag('scenario', 'river'), landform: flag('landform', 'continent'), nations: Number(flag('nations', 4)), turns: Number(flag('turns', 160)), seed }

  /** Odehraje zadané partie ve více procesech a vrátí výsledky. */
  const play = (specs, label) => new Promise(resolve => {
    const out = [], queue = [...specs], t0 = Date.now()
    let busy = 0
    if (!queue.length) return resolve(out)
    for (let j = 0; j < Math.min(jobs, specs.length); j++) {
      const w = fork(fileURLToPath(import.meta.url), ['--worker'])
      const next = () => { const sp = queue.shift(); if (sp) { busy++; w.send(sp) } else { w.kill(); if (!busy) resolve(out) } }
      w.on('message', r => {
        busy--; out.push(r)
        if (out.length % 20 === 0 || out.length === specs.length) process.stderr.write(`\r${label}: ${out.length}/${specs.length} partií, ${Math.round((Date.now() - t0) / 1000)} s `)
        next()
      })
      next()
    }
  })
  const avg = (rs, f) => { const v = rs.map(f).filter(x => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN }
  const fmt = (x, d = 2) => Number.isNaN(x) ? '–' : x.toFixed(d)
  const byStrategy = rs => { const m = new Map(); for (const r of rs) { if (!m.has(r.strategy)) m.set(r.strategy, []); m.get(r.strategy).push(r) } return m }
  const rankStrategies = rs => [...byStrategy(rs)].map(([id, g]) => ({ id, games: g, ratio: avg(g, r => r.ratio), rank: avg(g, r => r.rank) })).sort((a, b) => b.ratio - a.ratio || a.rank - b.rank)
  const table = rows => {
    console.log('strategie   partií  skóre/soupeři  ø pořadí  výhry  přežil  sídel  obyv.  techn.  Stružky v tahu  slunečnic  v létě obděl.')
    for (const s of rows) {
      const g = s.games
      console.log(`${(s.id ? '#' + s.id : 'výchozí').padEnd(10)} ${String(g.length).padStart(6)} ${fmt(s.ratio).padStart(13)} ${fmt(s.rank).padStart(9)} ${String(g.filter(r => r.won).length).padStart(6)} ${String(g.filter(r => r.alive).length).padStart(7)} ${fmt(avg(g, r => r.cities), 1).padStart(6)} ${fmt(avg(g, r => r.pop), 1).padStart(6)} ${fmt(avg(g, r => r.techs), 1).padStart(7)} ${fmt(avg(g, r => r.irrigation || null), 0).padStart(15)} ${fmt(avg(g, r => r.sunMax), 1).padStart(10)} ${(Number.isNaN(avg(g, r => r.sunWorked)) ? '–' : Math.round(100 * avg(g, r => r.sunWorked)) + ' %').padStart(14)}`)
    }
  }

  // 1. kolo: všechny strategie na stejných partiích.
  const ids = [0, ...Array.from({ length: count }, (_, i) => i + 1)]
  const first = await play(ids.flatMap(strategy => Array.from({ length: maps }, (_, map) => ({ ...common, strategy, map }))), '1. kolo')
  const errors = first.filter(r => r.error)
  const ranked = rankStrategies(first)
  console.log(`\n\n== 1. kolo: ${count} vylosovaných strategií a výchozí povaha, každá ${maps} partií (${common.scenario}, ${common.nations} rody, ${common.turns} tahů)`)
  table([...ranked.slice(0, top), ...ranked.filter(s => s.id === 0 && ranked.indexOf(s) >= top)])

  // 2. kolo: nejlepší na nových partiích; teprve tohle pořadí se počítá.
  const best = ranked.filter(s => s.id).slice(0, top).map(s => s.id)
  let final = ranked
  let second = []
  if (verify > 0 && best.length) {
    second = await play([0, ...best].flatMap(strategy => Array.from({ length: verify }, (_, k) => ({ ...common, strategy, map: 1000 + k }))), '2. kolo')
    errors.push(...second.filter(r => r.error))
    final = rankStrategies(second)
    console.log(`\n\n== 2. kolo: ${best.length} nejlepších a výchozí povaha na ${verify} nových partiích`)
    table(final)
  }

  // Čím se vítězové liší: nejlepší čtvrtina ověřených proti všem vylosovaným.
  const winners = final.filter(s => s.id).slice(0, Math.max(1, Math.ceil(best.length / 4))).map(s => randomStrategy(D, s.id, seed))
  const all = ids.filter(Boolean).map(id => randomStrategy(D, id, seed))
  const mean = (list, f) => list.reduce((a, s) => a + f(s), 0) / list.length
  console.log(`\n== Čím se liší ${winners.length} nejlepších strategií (${winners.map(s => '#' + s.id).join(', ')}) od průměru všech vylosovaných`)
  for (const [key, names, title] of [['research', D.TECHS, 'Výzkum'], ['build', D.BUILDINGS, 'Stavby']]) {
    const shift = all[0][key].map(x => ({ x, d: mean(winners, s => s[key].indexOf(x)) - mean(all, s => s[key].indexOf(x)) })).sort((a, b) => a.d - b.d)
    const show = l => l.map(o => `${names[o.x].name} (${o.d > 0 ? '+' : '−'}${Math.abs(o.d).toFixed(1)})`).join(', ')
    console.log(`${title} – dřív než průměr: ${show(shift.slice(0, 6))}`)
    console.log(`${title} – později než průměr: ${show(shift.slice(-6).reverse())}`)
  }
  const firstBranch = s => D.TRADITIONS[s.traditions[0]].branch
  console.log(`První větev tradic: ${D.BRANCH_IDS.map(b => `${D.BRANCHES[b].name} ${winners.filter(s => firstBranch(s) === b).length}×`).join(', ')}`)
  console.log('Čísla povahy (nejlepší / všichni): ' + Object.keys(KNOBS).map(k => `${k} ${fmt(mean(winners, s => s[k]))} / ${fmt(mean(all, s => s[k]))}`).join(', '))
  console.log('Přepínače (kolik nejlepších je má zapnuté): ' + SWITCHES.map(k => `${k} ${winners.filter(s => s[k]).length}/${winners.length}`).join(', '))
  console.log(`\nPozor: rozdíl u ${winners.length} strategií může být náhoda; za spolehlivý berte jen to, co se opakuje s jiným --seed.`)
  if (errors.length) console.log(`\nChyby v ${errors.length} partiích, první: ${errors[0].error}`)

  const out = flag('out', '')
  if (out) {
    writeFileSync(out, JSON.stringify({ args: { count, maps, top, verify, ...common }, strategies: ids.filter(Boolean).map(id => randomStrategy(D, id, seed)), first, second }, null, 1))
    console.log(`\nVýsledky a všechny vylosované strategie: ${out}`)
  }
}
