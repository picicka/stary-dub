// Porovnání nastavení ročních období ve zvířecím světě: pro každou variantu pustí stejnou sadu partií
// (scripts/balance.mjs, stejné mapy i losy) a vypíše, jak si vedly druhy a jak se změnil průběh her.
//   node scripts/season-sweep.mjs [her na kombinaci=10] [--dir /tmp/sweep] [--only "jméno;jméno"] [--report]
// --report jen vyhodnotí už uložené výsledky. Varianty jsou níže v poli VARIANTS.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d }
const per = args.find(a => /^\d+$/.test(a)) ?? '10'
const dir = flag('dir', '/tmp/sweep')
const only = flag('only', '').split(';').filter(Boolean)

const VARIANTS = [
  ['bez období', null],
  ['základ (zima 3)', ''],
  ['zima 5, spánek 3', 'winter=5,spring=5,summer=5'],
  ['zima 5, spánek 5', 'winter=5,spring=5,summer=5,sleepTurns=5'],
  ['zima 7, spánek 3', 'winter=7,spring=4,summer=5'],
  ['pole −2', 'winterFarm=2'],
  ['mráz 10', 'frostbite=10'],
  ['zima 5 + mráz 10', 'winter=5,spring=5,summer=5,frostbite=10'],
  ['vlci +25 %', 'wolfWinter=0.25'],
  ['lišky bez léčky', 'foxWinter=0'],
  ['jezevčí zásoby', 'badgerStore=1'],
  ['sklizeň +2', 'harvest=2'],
  // tuhá zima: sníh na úrodné zemi, led na lovištích, silnější mráz
  ['sníh −1', 'winterSnow=1'],
  ['sníh + led', 'winterSnow=1,winterSea=1'],
  ['mráz 20', 'frostbite=20'],
  ['tuhá zima 5', 'winter=5,spring=5,summer=5,winterSnow=1,winterSea=1,frostbite=10'],
  ['tuhá zima 5 + druhy', 'winter=5,spring=5,summer=5,winterSnow=1,winterSea=1,frostbite=10,badgerStore=1,wolfWinter=0.25,foxWinter=0'],
].filter(v => !only.length || only.includes(v[0]))

const file = name => `${dir}/${name.replace(/[^a-z0-9]+/gi, '_')}_${per}.json`
mkdirSync(dir, { recursive: true })
if (!args.includes('--report')) for (const [name, set] of VARIANTS) {
  if (existsSync(file(name))) continue
  console.error(`▶ ${name}`)
  const a = ['scripts/balance.mjs', per, '--quick', '--world', 'beasts', '--out', file(name)]
  if (set === null) a.push('--no-seasons'); else if (set) a.push('--set', set)
  spawnSync('node', a, { stdio: ['ignore', 'ignore', 'inherit'] })
}

const { NATIONS } = await import('../src/game/data.ts')
const { applyWorld } = await import('../src/game/world.ts')
applyWorld('beasts')
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN)
const f = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '–')
const kins = new Set()
const stats = []
for (const [name, set] of VARIANTS) {
  if (!existsSync(file(name))) continue
  const res = JSON.parse(readFileSync(file(name), 'utf8')), ok = res.filter(r => !r.error)
  const rows = ok.flatMap(r => r.players.map((p, i) => ({ r, p, n: r.players.length, win: r.winner === i, rel: (p.rank - 1) / (r.players.length - 1) })))
  const by = {}
  for (const x of rows) { const k = NATIONS[x.p.nation].name; kins.add(k); (by[k] ??= []).push(x) }
  // Kolik zimních tahů má rok v téhle variantě, ať jde podíl zimních dobytí srovnat s podílem zimy v kalendáři.
  const wl = set && /winter=(\d+)/.exec(set) ? Number(/winter=(\d+)/.exec(set)[1]) : 3
  const caps = ok.flatMap(r => r.captures), winCaps = caps.filter(c => c.t >= 20 && c.t % 20 < wl)
  stats.push({
    name, games: res.length, err: res.length - ok.length, by,
    turn: avg(ok.map(r => r.turn)), temple: ok.filter(r => r.kind === 'chrám').length / ok.length, conquest: ok.filter(r => r.kind === 'dobytí').length / ok.length,
    wars: avg(ok.map(r => r.wars.length)), caps: avg(ok.map(r => r.captures.length)), dead: avg(ok.map(r => r.players.filter(p => !p.alive).length)),
    pop: avg(rows.map(x => x.p.pop)), score: avg(rows.map(x => x.p.score)), techs: avg(rows.map(x => x.p.techs)),
    winCap: caps.length ? winCaps.length / caps.length : NaN, winShare: wl / 20,
    runaway: ok.filter(r => { const v = r.players.map(p => p.score).sort((a, b) => b - a); return v[0] > v[1] * 1.8 }).length / ok.length,
  })
}
const K = [...kins].sort((a, b) => a.localeCompare(b, 'cs'))
const pad = (s, n) => String(s).padEnd(n), lp = (s, n) => String(s).padStart(n)
console.log(`\n=== DRUHY: poměr výher (1,0 = vyvážené) / ø pořadí (0 = první, 1 = poslední); obě sady povah dohromady ===`)
console.log(pad('', 34) + K.map(k => lp(k, 12)).join('') + lp('rozptyl', 9))
for (const st of stats) {
  const ratios = K.map(k => { const l = st.by[k] ?? []; return l.filter(x => x.win).length / l.reduce((a, x) => a + 1 / x.n, 0) })
  const sd = Math.sqrt(avg(ratios.map(r => (r - 1) ** 2)))
  console.log(pad(st.name, 34) + K.map((k, i) => lp(`${f(ratios[i], 1)}/${f(avg((st.by[k] ?? []).map(x => x.rel)))}`, 12)).join('') + lp(f(sd), 9))
}
console.log(`\n=== DRUHY: ø skóre / ø obyvatel ===`)
console.log(pad('', 34) + K.map(k => lp(k, 12)).join(''))
for (const st of stats) console.log(pad(st.name, 34) + K.map(k => lp(`${f(avg((st.by[k] ?? []).map(x => x.p.score)), 0)}/${f(avg((st.by[k] ?? []).map(x => x.p.pop)), 0)}`, 12)).join(''))
console.log(`\n=== PRŮBĚH ===`)
console.log(pad('', 34) + ['her', 'chyb', 'ø konec', 'chrám', 'dobytí', 'ø válek', 'ø dobytí', 'ø vyhl.', 'ø obyv.', 'ø skóre', 'ø tech', 'náskok', 'dobytí v zimě (zima v roce)'].map(h => lp(h, 9)).join(''))
for (const st of stats) console.log(pad(st.name, 34) + [st.games, st.err, f(st.turn, 0), f(st.temple * 100, 0) + ' %', f(st.conquest * 100, 0) + ' %', f(st.wars, 1), f(st.caps, 1), f(st.dead, 2), f(st.pop, 1), f(st.score, 0), f(st.techs, 1), f(st.runaway * 100, 0) + ' %', `${f(st.winCap * 100, 0)} % (${f(st.winShare * 100, 0)} %)`].map(v => lp(v, 9)).join(''))
