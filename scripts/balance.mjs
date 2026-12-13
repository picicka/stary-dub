// Hromadná simulace: počítač proti počítači v mnoha partiích napříč mapami, počty rodů a povahami.
// Ukáže, jak si vedou rody, povahy a startovní místa, čím hry končí a jak se soupeři chovají.
//   node scripts/balance.mjs [her na kombinaci=3] [--jobs N] [--out soubor.json] [--only valley|islands|random] [--quick]
//                            [--conquest [--cap 500]]   (hraje se do posledního rodu na mapě, nejdéle do tahu --cap; skóre ani většina sídel nerozhoduje)
//                            [--force thal]   (v každé partii hraje daný rod)
//                            [--no-seasons] [--no-kin]   (pro srovnání bez ročních období, bez vlastních pravidel druhů)
//                            [--set winter=5,spring=5,frostbite=10]   (přepis čísel ze SEASON, KIN_RULES a ATT v rules.ts a z TUNE v data.ts)
import { fork } from 'node:child_process'
import { cpus } from 'node:os'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d }
const WORKER = args.includes('--worker')

// ---------------------------------------------------------------- jedna partie

async function runGame(spec) {
  const { createGame, aiRound } = await import('../src/game/state.ts')
  const R = await import('../src/game/rules.ts')
  const { NATIONS, PERSONA_IDS, PERSONAS, UNITS, PLAYABLE, TUNE } = await import('../src/game/data.ts')
  TUNE.seasons = spec.seasons !== false
  TUNE.kin = spec.kin !== false
  TUNE.lastStanding = !!spec.conquest
  // Ladicí přepisy pravidel: --set winter=5,spring=5,wolfWinter=0.25 (klíče ze SEASON a KIN_RULES).
  for (const [k, v] of Object.entries(spec.set ?? {})) { if (k in R.SEASON) R.SEASON[k] = v; else if (k in R.KIN_RULES) R.KIN_RULES[k] = v; else if (k in R.ATT) R.ATT[k] = v; else if (k in TUNE) TUNE[k] = typeof TUNE[k] === 'boolean' ? !!v : v; else throw new Error('neznámý klíč ' + k) }
  const t0 = Date.now()
  const rnd = (() => { let x = spec.id * 2654435761 >>> 0; return () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), x | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
  const pick = PLAYABLE[Math.floor(rnd() * PLAYABLE.length)]
  const first = spec.force || pick
  const random = spec.scenario === 'random'
  const s = createGame(first, spec.difficulty, spec.scenario, random ? 1 + Math.floor(rnd() * 999983) : undefined, Math.floor(rnd() * 8), [], {
    nations: spec.nations, maxTurns: spec.maxTurns, map: { barbarians: spec.barbarians, ...(random ? { landform: spec.landform, size: 0 } : {}) },
  })
  // Na pevných mapách ať se partie liší aspoň průběhem.
  s.rng = (s.rng ^ Math.floor(rnd() * 0x7fffffff)) | 0
  const barb = s.players.length - 1
  const majors = s.players.filter(p => p.id !== barb)
  // Místo hráče převezme počítač; povaha podle rodu, nebo vylosovaná nezávisle na něm.
  for (const p of majors) {
    p.human = false
    p.personality = spec.persona === 'random' ? PERSONA_IDS[Math.floor(rnd() * PERSONA_IDS.length)] : NATIONS[p.nation].persona
  }
  s.notes = []
  const startOf = majors.map(p => { const u = s.units.find(v => v.owner === p.id && v.type === 'settler'); return u ? [u.x, u.y] : [0, 0] })
  const wars = [], captures = []
  let peace = 0
  const cityOwner = new Map()
  const firstCity = majors.map(() => 0)
  const snap = {}
  // Diplomacie: kolik spojenectví a smluv o hranicích vzniklo a jak se v čase vyvíjely vztahy.
  const dip = { pacts: 0, opens: 0, att: {} }
  let prevPact = new Set(), prevOpen = new Set()
  const attSnap = () => { const v = []; for (const p of majors) for (const q of majors) if (p.id !== q.id && p.alive && q.alive && p.met.includes(q.id)) v.push(p.attitude[q.id] ?? 0); return v }
  let prevWar = majors.map(p => p.war.slice())
  // Projekt Starý dub: kdy byl zasazen první strom, kdy první dospěl, kolik odpalů padlo, kolik sídel zaniklo a kolik stromů bylo pokáceno.
  const oak = { planted: 0, grown: 0, trees: 0, shots: 0, razed: 0, felled: 0 }
  let oakOwners = []
  // Veverky: kolik krádeží a žaludů, kolik jich rody chytily a kolik uteklo s lupem.
  const thief = { steals: 0, stolen: 0, caught: 0, back: 0, fled: 0 }
  // Povýšení: v tazích 50, 100 a 150 se zapíše, co mají živé bojové jednotky (rody zvlášť, krysáci zvlášť).
  const promo = []
  const promoSnap = () => { for (const u of s.units) if (!R.isCivilian(u) && !UNITS[u.type].thief) promo.push({ t: s.turn, who: u.owner === barb ? 'barb' : s.players[u.owner].nation === 'free' ? 'free' : PERSONAS[s.players[u.owner].personality]?.martial ? 'martial' : 'calm', ranged: !!UNITS[u.type].ranged, p: u.promos.join('+') }) }
  let error = null
  try {
    while (!s.over && s.turn <= (spec.conquest ? spec.cap : s.maxTurns + 1)) {
      aiRound(s)
      for (const e of R.drainEvents()) {
        if (e.e === 'acorn') { oak.shots++; if (e.razed) oak.razed++ }
        if (e.e === 'thief') { if (e.kind === 'steal') { thief.steals++; thief.stolen += e.n } else if (e.kind === 'catch') { thief.caught++; thief.back += e.n } else if (e.n > 0) thief.fled++ }
      }
      const trees = s.oaks ?? []
      if (!oak.planted && trees.length) oak.planted = s.turn
      if (!oak.grown && trees.some(o => o.stage >= 3)) oak.grown = s.turn
      for (const pid of oakOwners) if (!trees.some(o => o.owner === pid) && !trees.some(o => !oakOwners.includes(o.owner))) oak.felled++
      for (const o of trees) if (!oakOwners.includes(o.owner)) oak.trees++
      oakOwners = trees.map(o => o.owner)
      for (const p of majors) {
        if (!firstCity[p.id] && R.citiesOf(s, p.id).length) firstCity[p.id] = s.turn
        for (const w of p.war) if (w !== barb && w > p.id && !prevWar[p.id].includes(w)) wars.push({ t: s.turn, a: p.id, b: w })
        for (const w of prevWar[p.id]) if (w !== barb && w > p.id && !p.war.includes(w) && s.players[w].alive && p.alive) peace++
      }
      prevWar = majors.map(p => p.war.slice())
      const pact = new Set(), open = new Set()
      for (const p of majors) for (const q of majors) if (p.id < q.id && p.alive && q.alive) {
        if (R.allied(s, p.id, q.id)) pact.add(p.id + ':' + q.id)
        if (s.turn < (p.openUntil[q.id] ?? 0)) open.add(p.id + ':' + q.id)
      }
      for (const k of pact) if (!prevPact.has(k)) dip.pacts++
      for (const k of open) if (!prevOpen.has(k)) dip.opens++
      prevPact = pact; prevOpen = open
      if (s.turn === 40 || s.turn === 80 || s.turn === 120 || s.turn === 160) dip.att[s.turn] = attSnap()
      for (const c of s.cities) {
        const o = cityOwner.get(c.id)
        if (o !== undefined && o !== c.owner) captures.push({ t: s.turn, from: o, to: c.owner })
        cityOwner.set(c.id, c.owner)
      }
      if (s.turn === 50 || s.turn === 100 || s.turn === 150) promoSnap()
      if (s.turn === 30 || s.turn === 60 || s.turn === 90) snap[s.turn] = majors.map(p => ({ c: R.citiesOf(s, p.id).length, sc: R.score(s, p.id), mil: R.unitsOf(s, p.id).filter(u => !R.isCivilian(u)).length }))
    }
  } catch (e) { error = String(e && e.stack || e).slice(0, 600) }
  const sc = majors.map(p => R.score(s, p.id))
  const order = majors.map(p => p.id).sort((a, b) => (Number(s.players[b].alive) - Number(s.players[a].alive)) || sc[b] - sc[a])
  let kind = 'nedohráno'
  if (s.over) kind = s.over.how === 'wonder' ? 'sněm' : s.over.how === 'score' ? 'skóre' : 'dobytí'
  const winner = s.over ? (s.over.winner >= 0 ? s.over.winner : order[0]) : -1
  return {
    spec, error, ms: Date.now() - t0, turn: s.turn, kind, winner, W: s.W, H: s.H, oak, thief, promo, dip,
    embassies: majors.reduce((n, p) => n + majors.filter(q => q.id > p.id && p.alive && q.alive && R.hasEmbassy(s, p.id, q.id)).length, 0),
    wars, captures, peace, camps: s.mission.campsDestroyed, snap,
    barbCities: s.cities.filter(c => c.owner === barb).length,
    players: majors.map(p => {
      const cs = R.citiesOf(s, p.id)
      return {
        nation: p.nation, persona: p.personality, alive: p.alive, score: sc[p.id], rank: order.indexOf(p.id) + 1, slot: startOf[p.id].join(','),
        cities: cs.length, pop: cs.reduce((a, c) => a + c.pop, 0), techs: p.techs.length, trad: p.traditions.length, gold: p.gold,
        mil: R.unitsOf(s, p.id).filter(u => !R.isCivilian(u)).length, firstCity: firstCity[p.id], wonder: cs.some(c => c.buildings.includes('wonder')),
        took: captures.filter(c => c.to === p.id).length, lost: captures.filter(c => c.from === p.id).length,
        declared: wars.filter(w => w.a === p.id || w.b === p.id).length,
        liked: (() => { const v = majors.filter(q => q.id !== p.id && q.alive && q.met.includes(p.id)).map(q => q.attitude[p.id] ?? 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null })(),
      }
    }),
  }
}

if (WORKER) {
  process.on('message', async spec => { process.send(await runGame(spec)) })
} else {
  // ---------------------------------------------------------------- zadání a rozdělení práce
  globalThis.__data = await import('../src/game/data.ts')
  await import('../src/game/world.ts')
  const per = Number(args.find(a => /^\d+$/.test(a)) ?? 3)
  const only = flag('only', '')
  const quick = args.includes('--quick')
  const maps = [
    { scenario: 'valley', landform: '' }, { scenario: 'islands', landform: '' },
    { scenario: 'random', landform: 'continent' }, { scenario: 'random', landform: 'continents' }, { scenario: 'random', landform: 'islands' },
  ].filter(m => !only || m.scenario === only)
  const counts = quick ? [3, 5] : [2, 3, 4, 6, 8]
  const set = Object.fromEntries(flag('set', '').split(',').filter(Boolean).map(kv => { const [k, v] = kv.split('='); return [k, Number(v)] }))
  const specs = []
  let id = 1
  for (const persona of ['nation', 'random']) for (const m of maps) for (const n of counts) for (let k = 0; k < per; k++) {
    specs.push({ id: id++, ...m, nations: n, persona, difficulty: flag('difficulty', 'normal'), maxTurns: Number(flag('turns', 160)), barbarians: 2, force: flag('force', ''), conquest: args.includes('--conquest'), cap: Number(flag('cap', 500)), seasons: !args.includes('--no-seasons'), kin: !args.includes('--no-kin'), set })
  }
  const jobs = Math.min(specs.length, Number(flag('jobs', Math.max(1, cpus().length - 3))))
  console.error(`${specs.length} partií, ${jobs} procesů…`)
  const t0 = Date.now()
  const results = []
  // Největší partie napřed, ať se práce rozloží rovnoměrně.
  const queue = specs.slice().sort((a, b) => b.nations - a.nations)
  await Promise.all(Array.from({ length: jobs }, () => new Promise(done => {
    const w = fork(fileURLToPath(import.meta.url), ['--worker'])
    const next = () => { const sp = queue.shift(); if (!sp) { w.kill(); done(); return } w.send(sp) }
    w.on('message', r => { results.push(r); if (results.length % 20 === 0) console.error(`  ${results.length}/${specs.length}`); next() })
    w.on('exit', code => { if (code) console.error('proces skončil s kódem', code); done() })
    next()
  })))
  results.sort((a, b) => a.spec.id - b.spec.id)
  const out = flag('out', '')
  if (out) writeFileSync(out, JSON.stringify(results))
  report(results, (Date.now() - t0) / 1000)
}

// ---------------------------------------------------------------- vyhodnocení

function report(res, secs) {
  const { NATIONS, PERSONAS } = globalThis.__data
  const pct = (a, b) => (b ? `${Math.round(100 * a / b)} %` : '–').padStart(5)
  const f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '–').padStart(6)
  const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN)
  const pad = (s, n) => String(s).padEnd(n)
  const ok = res.filter(r => !r.error)
  const mapName = r => (r.spec.scenario === 'random' ? `náhodná/${r.spec.landform}` : r.spec.scenario)
  console.log(`\n=== SIMULACE: ${res.length} partií za ${secs.toFixed(0)} s (průměr ${f1(avg(res.map(r => r.ms / 1000))).trim()} s na partii) ===`)
  const bad = res.filter(r => r.error)
  console.log(`Chyby za běhu: ${bad.length}${bad.length ? '\n' + bad.slice(0, 5).map(r => `  #${r.spec.id} ${mapName(r)} ${r.spec.nations}: ${r.error}`).join('\n') : ''}`)
  console.log(`Nedohrané partie: ${ok.filter(r => r.kind === 'nedohráno').length}`)

  const table = (title, groups, extra = '') => {
    console.log(`\n--- ${title} ---${extra}`)
    console.log(`${pad('', 22)} partií  výher  čekáno  poměr  ø pořadí*  ø skóre  ø měst  ø tech  vyhlazen  ø válek  dobyl  ztratil  sněm`)
    for (const [name, rows] of groups) {
      const n = rows.length
      if (!n) continue
      const wins = rows.filter(x => x.win).length
      const exp = rows.reduce((a, x) => a + 1 / x.n, 0)
      console.log(`${pad(name, 22)} ${String(n).padStart(5)}  ${String(wins).padStart(5)}  ${f1(exp)}  ${f1(wins / exp)}  ${f1(avg(rows.map(x => x.relRank)))}    ${f1(avg(rows.map(x => x.p.score)))}  ${f1(avg(rows.map(x => x.p.cities)))}  ${f1(avg(rows.map(x => x.p.techs)))}     ${pct(rows.filter(x => !x.p.alive).length, n)}   ${f1(avg(rows.map(x => x.p.declared)))} ${f1(avg(rows.map(x => x.p.took)))}   ${f1(avg(rows.map(x => x.p.lost)))}  ${pct(rows.filter(x => x.p.wonder).length, n)}`)
    }
  }
  // Řádek za každého hráče v každé partii; relRank: 0 = první, 1 = poslední.
  const rows = ok.flatMap(r => r.players.map((p, i) => ({ r, p, i, n: r.players.length, win: r.winner === i, relRank: r.players.length > 1 ? (p.rank - 1) / (r.players.length - 1) : 0 })))
  const by = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x) } return [...m].sort((a, b) => String(a[0]).localeCompare(String(b[0]))) }
  const note = '\n(poměr = výhry / očekávané výhry při rovných šancích; 1,0 je vyvážené. *pořadí 0 = první, 1 = poslední)'

  table('RODY s vlastní povahou', by(rows.filter(x => x.r.spec.persona === 'nation'), x => `${NATIONS[x.p.nation].name} (${PERSONAS[x.p.persona].name})`), note)
  table('RODY s vylosovanou povahou (čistý vliv rodu)', by(rows.filter(x => x.r.spec.persona === 'random'), x => NATIONS[x.p.nation].name))
  table('POVAHY vylosované nezávisle na rodu (čistý vliv povahy)', by(rows.filter(x => x.r.spec.persona === 'random'), x => PERSONAS[x.p.persona].name))
  table('POVAHY podle typu mapy (vylosované)', by(rows.filter(x => x.r.spec.persona === 'random'), x => `${mapName(x.r).slice(0, 12)} ${PERSONAS[x.p.persona].name}`))
  table('POŘADÍ NA TAHU (místo v seznamu hráčů)', by(rows, x => `${x.i + 1}. hráč`))

  console.log('\n--- STARTOVNÍ MÍSTA na pevných mapách (souřadnice startu) ---')
  for (const [k, list] of by(rows.filter(x => x.r.spec.scenario !== 'random'), x => `${x.r.spec.scenario} ${x.r.W}×${x.r.H}`)) {
    console.log(`${k}:`)
    for (const [slot, l] of by(list, x => x.p.slot)) {
      const exp = l.reduce((a, x) => a + 1 / x.n, 0), wins = l.filter(x => x.win).length
      console.log(`   start ${pad(slot, 6)} her ${String(l.length).padStart(3)}  výher ${String(wins).padStart(2)} (čekáno ${f1(exp).trim()})  ø pořadí ${f1(avg(l.map(x => x.relRank))).trim()}  ø skóre ${f1(avg(l.map(x => x.p.score))).trim()}  ø měst ${f1(avg(l.map(x => x.p.cities))).trim()}  vyhlazen ${pct(l.filter(x => !x.p.alive).length, l.length).trim()}  1. město v tahu ${f1(avg(l.map(x => x.p.firstCity || 99))).trim()}`)
    }
  }

  console.log('\n--- PRŮBĚH HER podle mapy a počtu rodů ---')
  console.log(`${pad('', 26)} her  sněm  dobytí  skóre   ø konec  ø válek  ø mírů  ø dobytých měst  ø vyhlazených  ø táborů  měst krysáků`)
  for (const [k, l] of by(ok, r => `${pad(mapName(r), 19)} ${r.spec.nations} nár.`)) {
    const c = kind => String(l.filter(r => r.kind === kind).length).padStart(5)
    console.log(`${pad(k, 26)} ${String(l.length).padStart(3)}  ${c('sněm')}  ${c('dobytí')}  ${c('skóre')}   ${f1(avg(l.map(r => r.turn)))}   ${f1(avg(l.map(r => r.wars.length)))}  ${f1(avg(l.map(r => r.peace)))}         ${f1(avg(l.map(r => r.captures.length)))}         ${f1(avg(l.map(r => r.players.filter(p => !p.alive).length)))}    ${f1(avg(l.map(r => r.camps)))}        ${f1(avg(l.map(r => r.barbCities)))}`)
  }
  const kinds = by(ok, r => r.kind).map(([k, l]) => `${k} ${l.length}`).join(', ')
  console.log(`Celkem: ${kinds}. První válka průměrně v tahu ${f1(avg(ok.filter(r => r.wars.length).map(r => r.wars[0].t))).trim()}; bez jediné války ${ok.filter(r => !r.wars.length).length} partií.`)

  console.log('\n--- DIPLOMACIE ---')
  console.log(`Na partii: válek ${f1(avg(ok.map(r => r.wars.length))).trim()}, mírů ${f1(avg(ok.map(r => r.peace))).trim()}, spojenectví ${f1(avg(ok.map(r => r.dip.pacts))).trim()}, smluv o hranicích ${f1(avg(ok.map(r => r.dip.opens))).trim()}, pachových značek na konci ${f1(avg(ok.map(r => r.embassies))).trim()}; vyhlazených rodů ${f1(avg(ok.map(r => r.players.filter(p => !p.alive).length))).trim()}, dobytých sídel ${f1(avg(ok.map(r => r.captures.length))).trim()}.`)
  for (const t of [40, 80, 120, 160]) {
    const v = ok.flatMap(r => r.dip.att[t] ?? [])
    if (v.length) console.log(`Vztahy v tahu ${t}: průměr ${f1(avg(v)).trim()}; nepřátelských (−40 a méně) ${pct(v.filter(x => x <= -40).length, v.length).trim()}, chladných (−15 až −39) ${pct(v.filter(x => x > -40 && x <= -15).length, v.length).trim()}, vstřícných (15 až 39) ${pct(v.filter(x => x >= 15 && x < 40).length, v.length).trim()}, přátelských (40+) ${pct(v.filter(x => x >= 40).length, v.length).trim()}`)
  }
  console.log('Obliba na konci (průměrný vztah ostatních k rodu) a války podle povahy, vylosované povahy:')
  for (const [name, l] of by(rows.filter(x => x.r.spec.persona === 'random'), x => PERSONAS[x.p.persona].name)) {
    const lk = l.map(x => x.p.liked).filter(v => v !== null)
    console.log(`  ${pad(name, 14)} obliba ${f1(avg(lk))}  válek ${f1(avg(l.map(x => x.p.declared)))}  dobyl ${f1(avg(l.map(x => x.p.took)))}  ztratil ${f1(avg(l.map(x => x.p.lost)))}  vyhlazen ${pct(l.filter(x => !x.p.alive).length, l.length)}  poměr výher ${f1(l.filter(x => x.win).length / l.reduce((a, x) => a + 1 / x.n, 0))}`)
  }

  console.log('\n--- PROJEKT STARÝ DUB ---')
  const planted = ok.filter(r => r.oak.planted), grown = ok.filter(r => r.oak.grown), shot = ok.filter(r => r.oak.shots)
  console.log(`Strom zasazen v ${planted.length} z ${ok.length} partií (první průměrně v tahu ${f1(avg(planted.map(r => r.oak.planted))).trim()}), dospěl v ${grown.length} (průměrně v tahu ${f1(avg(grown.map(r => r.oak.grown))).trim()}).`)
  console.log(`Veverky na partii: krádeží ${f1(avg(ok.map(r => r.thief.steals))).trim()}, ukradeno ${f1(avg(ok.map(r => r.thief.stolen))).trim()} žaludů, chyceno ${f1(avg(ok.map(r => r.thief.caught))).trim()} (vráceno ${f1(avg(ok.map(r => r.thief.back))).trim()} žaludů), s lupem uteklo ${f1(avg(ok.map(r => r.thief.fled))).trim()}.`)
  console.log(`Stromů na partii ${f1(avg(ok.map(r => r.oak.trees))).trim()}, ztracených (pokácení, zásah, pád sídla) ${f1(avg(ok.map(r => r.oak.felled))).trim()}. Střílelo se v ${shot.length} partiích: odpalů na partii ${f1(avg(shot.map(r => r.oak.shots))).trim()}, zničených sídel ${f1(avg(shot.map(r => r.oak.razed))).trim()}.`)
  console.log(`Konce partií, kde se střílelo: ${by(shot, r => r.kind).map(([k, l]) => `${k} ${l.length}`).join(', ') || '–'}.`)

  console.log('\n--- POVÝŠENÍ (živé bojové jednotky v tazích 50, 100 a 150) ---')
  const pr = ok.flatMap(r => r.promo ?? [])
  for (const [who, name] of [['martial', 'Výbojné povahy'], ['calm', 'Klidné povahy'], ['barb', 'Krysáci']]) for (const ranged of [false, true]) {
    const l = pr.filter(x => x.who === who && x.ranged === ranged)
    if (!l.length) continue
    const n = k => l.filter(x => x.p.split('+').filter(Boolean).length === k).length
    const top = by(l.filter(x => x.p), x => x.p).sort((a, b) => b[1].length - a[1].length).slice(0, 6).map(([k, v]) => `${k} ${pct(v.length, l.length).trim()}`).join(', ')
    console.log(`${pad(`${name}, ${ranged ? 'střelci' : 'zblízka'}`, 28)} jednotek ${String(l.length).padStart(6)}; bez povýšení ${pct(n(0), l.length).trim()}, jedno ${pct(n(1), l.length).trim()}, dvě ${pct(n(2), l.length).trim()}, tři a víc ${pct(l.length - n(0) - n(1) - n(2), l.length).trim()}`)
    console.log(`    nejčastěji: ${top || '–'}`)
  }
  for (const t of [50, 100, 150]) { const l = pr.filter(x => x.t === t && x.who !== 'barb' && x.who !== 'free'); if (l.length) console.log(`Tah ${t}: povýšenou má ${pct(l.filter(x => x.p).length, l.length).trim()} jednotek rodů, průměrně ${f1(avg(l.map(x => x.p.split('+').filter(Boolean).length))).trim()} povýšení na jednotku.`) }

  console.log('\n--- PODEZŘELÉ CHOVÁNÍ ---')
  const noCity = rows.filter(x => !x.p.firstCity)
  console.log(`Rod, který nikdy nezaložil město: ${noCity.length}${noCity.length ? ' – ' + noCity.slice(0, 8).map(x => `#${x.r.spec.id} ${NATIONS[x.p.nation].name}`).join(', ') : ''}`)
  const late = rows.filter(x => x.p.firstCity > 6)
  console.log(`První město až po 6. tahu: ${late.length}${late.length ? ' – ' + late.slice(0, 8).map(x => `#${x.r.spec.id} ${NATIONS[x.p.nation].name} (tah ${x.p.firstCity}, ${mapName(x.r)})`).join(', ') : ''}`)
  const one = rows.filter(x => x.p.alive && x.p.cities <= 1 && x.r.turn > 100)
  console.log(`Živý rod s nejvýš jedním městem na konci dlouhé hry: ${one.length} z ${rows.length}`)
  const runaway = ok.filter(r => { const v = r.players.map(p => p.score).sort((a, b) => b - a); return v.length > 1 && v[0] > v[1] * 1.8 })
  console.log(`Partie s drtivým náskokem vítěze (skóre aspoň 1,8× druhého): ${runaway.length} z ${ok.length}`)
  const early = ok.filter(r => r.turn < 60)
  console.log(`Partie rozhodnuté před 60. tahem: ${early.length}${early.length ? ' – ' + early.slice(0, 8).map(r => `#${r.spec.id} ${mapName(r)} ${r.spec.nations} nár. tah ${r.turn} ${r.kind}`).join(', ') : ''}`)
}
