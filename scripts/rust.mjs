// Růst sídel: jak rychle přibývají obyvatelé a co s tím udělá změna pravidel. Hraje celé partie počítače skutečnými pravidly hry.
//   node scripts/rust.mjs [partií=24] [--turns 200] [--only základ,strop+2] [--set klíč=hodnota,…] [--jobs n]
// Bez --set projede varianty z VARIANTS níž (ty se dají upravovat); s --set jen základ a zadanou změnu.
// Klíče: cokoli z TUNE (growthCost, cityFood, unitPop…), popCap0, popCap1, aqueductKeep neumí (je v pravidlech napevno),
//        terrain.<pole>.food, imp.<vylepšení>.food, season.<klíč> (např. season.harvest).
// Stejné číslo partie = stejná mapa, rody a losy ve všech variantách, takže se varianty dají srovnávat po dvojicích.
import { fork } from 'node:child_process'
import { cpus } from 'node:os'
import { fileURLToPath } from 'node:url'

const VARIANTS = [
  ['základ', {}],
  ['růst o 20 % levnější', { growthCost: 0.8 }],
  ['růst o 20 % dražší', { growthCost: 1.2 }],
  ['bez jídla navíc pro sídlo', { cityFood: 0 }],
  ['+2 jídlo každému sídlu', { cityFood: 2 }],
  ['záhon +2 místo +1', { 'imp.farm.food': 2 }],
  ['louka 3 jídla místo 2', { 'terrain.grass.food': 3 }],
  ['strop 8 a 14 místo 6 a 12', { popCap0: 8, popCap1: 14 }],
  ['bez stropu obyvatel', { popCap0: 99, popCap1: 99 }],
  ['jednotky obyvatele neberou', { unitPop: 0 }],
  ['každá jednotka bere obyvatele', { unitPop: 1 }],
  ['bez vracení obyvatele', { unitPopBack: 0 }],
  ['jednotka bere obyvatele, bez jídla navíc', { unitPop: 1, cityFood: 0 }],
  ['jednotka bere obyvatele, +2 jídlo sídlu', { unitPop: 1, cityFood: 2 }],
  ['jednotka bere obyvatele, růst o 20 % levnější', { unitPop: 1, growthCost: 0.8 }],
]
const MARKS = [50, 100, 150, 200]
const args = process.argv.slice(2)
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d }

async function runGame({ id, set, turns }) {
  const { createGame, aiRound } = await import('../src/game/state.ts')
  const R = await import('../src/game/rules.ts')
  const { NATIONS, PLAYABLE, TUNE, TERRAIN, IMPROVEMENTS } = await import('../src/game/data.ts')
  for (const [k, v] of Object.entries(set)) {
    const [a, b, c] = k.split('.')
    if (k === 'popCap0') R.POP_CAP[0] = v; else if (k === 'popCap1') R.POP_CAP[1] = v
    else if (a === 'terrain' && TERRAIN[b] && c in TERRAIN[b]) TERRAIN[b][c] = v
    else if (a === 'imp' && IMPROVEMENTS[b] && c in IMPROVEMENTS[b]) IMPROVEMENTS[b][c] = v
    else if (a === 'season' && b in R.SEASON) R.SEASON[b] = v
    else if (k in TUNE) TUNE[k] = typeof TUNE[k] === 'boolean' ? !!v : v
    else throw new Error('neznámý klíč ' + k)
  }
  const rnd = (() => { let x = id * 2654435761 >>> 0; return () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), x | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()
  const landform = ['continent', 'continents', 'islands'][id % 3]
  const s = createGame(PLAYABLE[Math.floor(rnd() * PLAYABLE.length)], 'normal', 'random', 1 + Math.floor(rnd() * 999983), Math.floor(rnd() * 8), [], { nations: 3 + id % 3, maxTurns: turns, map: { barbarians: 2, landform, size: 0 } })
  const barb = s.players.length - 1
  for (const p of s.players) if (p.id !== barb) { p.human = false; p.personality = NATIONS[p.nation].persona }
  s.notes = []
  // Na každý počet obyvatel: tahy sídel při růstu, na stropu a v hladu, součet čistého jídla, počet přírůstků a tah, kdy sídlo počtu dosáhlo.
  const by = {}, at = {}, seen = new Map()
  const cell = n => (by[n] ??= { grow: 0, cap: 0, hungry: 0, food: 0, ups: 0, age: 0, reached: 0 })
  while (!s.over && s.turn <= turns + 1) {
    aiRound(s)
    R.drainEvents(); s.notes = []
    const mine = s.cities.filter(c => c.owner !== barb && !c.state && s.players[c.owner].alive)
    for (const c of mine) {
      const prev = seen.get(c.id)
      if (!prev) seen.set(c.id, { pop: c.pop, born: s.turn, max: c.pop })
      else {
        if (c.pop === prev.pop + 1) { cell(prev.pop).ups++; if (c.pop > prev.max) { prev.max = c.pop; const r = cell(c.pop); r.age += s.turn - prev.born; r.reached++ } }
        prev.pop = c.pop
      }
      const net = R.cityYields(s, c).foodNet, k = cell(c.pop)
      if (c.pop >= R.popCap(s, c)) k.cap++
      else { k.grow++; k.food += net; if (net <= 0) k.hungry++ }
    }
    if (MARKS.includes(s.turn)) at[s.turn] = { pop: mine.reduce((a, c) => a + c.pop, 0), cities: mine.length, rods: s.players.filter(p => p.id !== barb && p.alive).length }
  }
  return { by, at }
}

if (args.includes('--worker')) {
  process.on('message', async job => { process.send(await runGame(job)) })
} else {
  const games = Number(args.find(a => /^\d+$/.test(a)) ?? 24), turns = Number(flag('turns', 200))
  const custom = Object.fromEntries(flag('set', '').split(',').filter(Boolean).map(kv => { const [k, v] = kv.split('='); return [k, Number(v)] }))
  const only = flag('only', '').split(',').filter(Boolean)
  const variants = Object.keys(custom).length ? [VARIANTS[0], [flag('set', ''), custom]] : VARIANTS.filter(v => !only.length || only.includes(v[0]))
  const jobs = variants.flatMap(([name, set]) => Array.from({ length: games }, (_, i) => ({ name, id: i + 1, set, turns })))
  const out = new Map(variants.map(v => [v[0], []]))
  const queue = jobs.slice()
  console.error(`${variants.length} variant × ${games} partií…`)
  // Každá partie ve vlastním procesu: přepsaná pravidla se tak nepřenesou do další varianty.
  await Promise.all(Array.from({ length: Math.min(queue.length, Number(flag('jobs', Math.max(1, cpus().length - 3)))) }, () => (async () => {
    for (let job; (job = queue.shift());) {
      const r = await new Promise((ok, bad) => { const w = fork(fileURLToPath(import.meta.url), ['--worker']); w.once('message', m => { ok(m); w.kill() }); w.once('exit', c => c && bad(new Error('partie spadla: ' + job.name + ' ' + job.id))); w.send(job) })
      out.get(job.name).push(r)
    }
  })()))
  const sum = (rs, n, k) => rs.reduce((a, r) => a + (r.by[n]?.[k] ?? 0), 0)
  const f = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d).replace('.', ',') : '–')
  const table = rows => { const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length))); for (const r of rows) console.log(r.map((c, i) => (i ? String(c).padStart(w[i]) : String(c).padEnd(w[i]))).join('  ')) }
  // Jídlo na dalšího obyvatele podle pravidel (bez slevy bobrů a přirážky vlků).
  const need = (n, m = 1) => Math.floor((11 + 6 * (n - 1) + Math.pow(n - 1, 1.5)) * m)
  const base = out.get(variants[0][0])
  console.log(`\nZáklad: růst podle počtu obyvatel (${games} partií, ${turns} tahů, 3–5 rodů, všechna sídla rodů)`)
  table([['obyv.', 'jídla na dalšího', 'čisté jídlo/tah', 'tahů na dalšího', 'z toho bez růstu %', 'tahů na stropu %', 'věk sídla při dosažení', 'jednotka za obyv.: tahů na dorůst'],
    ...Array.from({ length: 16 }, (_, i) => i + 1).filter(n => sum(base, n, 'grow') > 50).map(n => {
      const g = sum(base, n, 'grow'), c = sum(base, n, 'cap'), ups = sum(base, n, 'ups'), prev = sum(base, n - 1, 'grow')
      return [n, need(n), f(sum(base, n, 'food') / g), f(g / ups), f(100 * sum(base, n, 'hungry') / g, 0), f(100 * c / (g + c), 0), f(sum(base, n, 'age') / sum(base, n, 'reached'), 0), n > 1 && prev ? f(need(n - 1) / (sum(base, n - 1, 'food') / prev)) : '–']
    })])
  console.log('\nVarianty: obyvatel na sídlo a na rod v čase, podíl tahů sídel na stropu a bez růstu')
  const avg = (rs, t, k) => rs.reduce((a, r) => a + (r.at[t]?.pop ?? 0), 0) / rs.reduce((a, r) => a + (r.at[t]?.[k] ?? 0), 0)
  const all = (rs, k) => Object.keys(Object.assign({}, ...rs.map(r => r.by))).reduce((a, n) => a + sum(rs, n, k), 0)
  table([['varianta', ...MARKS.filter(t => t <= turns).map(t => `na sídlo t${t}`), `na rod t${Math.min(turns, 200)}`, 'proti základu', 'na stropu %', 'bez růstu %'],
    ...variants.map(([name]) => { const rs = out.get(name), end = MARKS.filter(t => t <= turns).at(-1), g = all(rs, 'grow'), c = all(rs, 'cap')
      return [name, ...MARKS.filter(t => t <= turns).map(t => f(avg(rs, t, 'cities'))), f(avg(rs, end, 'rods')), f(100 * (avg(rs, end, 'rods') / avg(base, end, 'rods') - 1), 0) + ' %', f(100 * c / (g + c), 0), f(100 * all(rs, 'hungry') / g, 0)] })])
}
