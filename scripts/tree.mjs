// Měření stromu výzkumu: kolik staveb má sídlo v průběhu hry k dispozici, jak dlouho by je stavělo a kdy rody objevují technologie. node scripts/tree.mjs [počet partií]
const R = new URL("../src/game/", import.meta.url).pathname
const { createGame, endTurn } = await import(R + 'state.ts')
const { aiTurn } = await import(R + 'ai.ts')
const { citiesOf, drainEvents, cityYields, canBuildBuilding } = await import(R + 'rules.ts')
const { MARVEL_IDS, BUILDINGS, BUILDING_IDS, TECHS, TECH_IDS, UNITS } = await import(R + 'data.ts')
const SKIP = new Set(['oak', 'sling', 'shelter', 'wonder', ...MARVEL_IDS])
const nations = ['aur', 'khar', 'thal', 'sylv', 'tark', 'zahi', 'morv', 'lume']
const N = +process.argv[2] || 8
const buckets = {} // turn bucket -> {n, avail, cost, prod, turns, built, techs, pn}
const techTurn = {}; const firstKinds = {}
const bTurn = {} // building -> turns when built (first in a nation)
for (let g = 0; g < N; g++) {
  const s = createGame(nations[g % 8], 'normal', 'valley', 1000 + g * 7, 0, [], { nations: 4 })
  const seen = s.players.map(() => new Set())
  const prevBuild = new Map()
  while (!s.over && s.turn <= s.maxTurns) {
    aiTurn(s, 0); endTurn(s); drainEvents()
    for (const p of s.players) {
      if (!p.alive || p.nation === 'barb' || p.nation === 'free') continue
      for (const t of p.techs) if (!seen[p.id].has(t)) { seen[p.id].add(t); (techTurn[t] ??= []).push(s.turn) }
      const b = Math.floor((s.turn - 1) / 10) * 10
      const B = buckets[b] ??= { n: 0, avail: 0, cost: 0, prod: 0, turns: 0, built: 0, techs: 0, pn: 0, pop: 0, cities: 0, idle0: 0, capAvail: 0, capN: 0, capTurns: 0 }
      B.techs += p.techs.length; B.pn++
      const cs = citiesOf(s, p.id); B.cities += cs.length
      for (const c of cs) {
        const av = BUILDING_IDS.filter(id => !SKIP.has(id) && canBuildBuilding(s, c, id))
        const cost = av.reduce((a, id) => a + BUILDINGS[id].cost, 0)
        const prod = Math.max(1, cityYields(s, c).prod)
        B.n++; B.avail += av.length; B.cost += cost; B.prod += prod; B.turns += cost / prod; B.pop += c.pop
        B.built += c.buildings.filter(id => !SKIP.has(id)).length
        if (av.length === 0) B.idle0++
        if (c.capital) { B.capN++; B.capAvail += av.length; B.capTurns += cost / prod }
        // co se staví v prvních 40 tazích
        if (s.turn <= 40 && c.build) {
          const k = c.build.kind === 'unit' ? (UNITS[c.build.id].civilian ? 'civil:' + c.build.id : 'voj') : c.build.kind
          const fb = Math.floor((s.turn - 1) / 10) * 10
          ;(firstKinds[fb] ??= {})[k] = ((firstKinds[fb] ??= {})[k] || 0) + 1
        }
        for (const id of c.buildings) { const key = p.id + ':' + g + ':' + id; if (!prevBuild.has(key)) { prevBuild.set(key, 1); (bTurn[id] ??= []).push(s.turn) } }
      }
    }
  }
}
const med = a => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1] }
console.log('tahy | techů | sídel/rod | pop | výroba | postaveno | k dispozici | nedostavěná cena | tahů na dostavění všeho | sídel bez čehokoli ke stavbě % | hl. sídlo: k dispozici / tahů')
for (const b of Object.keys(buckets).map(Number).sort((a, c) => a - c)) {
  const B = buckets[b]
  console.log(`${String(b + 1).padStart(3)}–${String(b + 10).padEnd(3)} | ${(B.techs / B.pn).toFixed(1).padStart(4)} | ${(B.cities / B.pn).toFixed(1)} | ${(B.pop / B.n).toFixed(1).padStart(4)} | ${(B.prod / B.n).toFixed(1).padStart(4)} | ${(B.built / B.n).toFixed(1).padStart(4)} | ${(B.avail / B.n).toFixed(1).padStart(4)} | ${(B.cost / B.n).toFixed(0).padStart(4)} | ${(B.turns / B.n).toFixed(0).padStart(4)} | ${(100 * B.idle0 / B.n).toFixed(0).padStart(3)} | ${(B.capAvail / B.capN).toFixed(1)} / ${(B.capTurns / B.capN).toFixed(0)}`)
}
console.log('\nprvních 40 tahů – co sídla právě stavějí (podíl sídlo-tahů)')
for (const b of Object.keys(firstKinds)) { const o = firstKinds[b]; const tot = Object.values(o).reduce((a, c) => a + c, 0); console.log(b, Object.entries(o).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / tot).toFixed(0)}%`).join(', ')) }
console.log('\ntechnologie: medián tahu objevu (kolik rodů)')
console.log(TECH_IDS.filter(t => techTurn[t]).sort((a, c) => med(techTurn[a]) - med(techTurn[c])).map(t => `${TECHS[t].name} [${TECHS[t].tier}] ${med(techTurn[t])} (${techTurn[t].length})`).join('\n'))
console.log('\nstavby: medián tahu první stavby v rodu (kolik rodů)')
console.log(Object.keys(bTurn).sort((a, c) => med(bTurn[a]) - med(bTurn[c])).map(t => `${BUILDINGS[t].name} ${med(bTurn[t])} (${bTurn[t].length})`).join('\n'))
