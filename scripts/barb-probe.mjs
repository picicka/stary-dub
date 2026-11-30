// Měření: jak často barbaři vyrazí na jednotku, která jde kolem jejich tábora.
// Hra se nechá dohrát počítači do zvoleného tahu, pak se ke každému táboru zkusmo postaví cizí jednotka
// ve vzdálenosti 1–3 pole a tři kola obchází tábor. Počítá se, jak často byla napadena a v jaké síle tábor byl.
//   node scripts/barb-probe.mjs [svět folk|beasts] [počet semínek] [tahy, např. 12,30]
import { createGame, endTurn, serialize, deserialize } from '../src/game/state.ts'
import { aiTurn } from '../src/game/ai.ts'
import { drainEvents, makeUnit, unitsOf, unitsAt, cityAt, idx, tilesWithin, moveUnit } from '../src/game/rules.ts'
import { TERRAIN, DIFFICULTY } from '../src/game/data.ts'
import { hexDist } from '../src/game/hex.ts'
import { barbId } from '../src/game/types.ts'

const world = process.argv[2] || 'folk'
const seeds = +(process.argv[3] || 6)
const TURNS = (process.argv[4] || '12,30,60').split(',').map(Number)
const TYPES = ['warrior', 'settler', 'spearman']
const ring = (s, cx, cy, d) => tilesWithin(s, cx, cy, d).filter(([x, y]) => hexDist(x, y, cx, cy) === d && TERRAIN[s.tiles[idx(s, x, y)].t].passable && !unitsAt(s, x, y).length && !cityAt(s, x, y))

for (const diff of Object.keys(DIFFICULTY)) {
  const stat = {}
  const camp = { n: 0, guard: 0, raiders: 0 }
  for (let seed = 1; seed <= seeds; seed++) {
    const s = createGame('aur', diff, 'random', seed * 101, 0, [], { nations: 4, world })
    for (const stop of TURNS) {
      while (!s.over && s.turn < stop) { aiTurn(s, 0); endTurn(s); drainEvents() }
      if (s.over) break
      const json = serialize(s)
      const camps = s.tiles.map((t, i) => (t.special === 'camp' ? i : -1)).filter(i => i >= 0)
      for (const ci of camps) {
        const cx = ci % s.W, cy = (ci / s.W) | 0
        const b = unitsOf(s, barbId(s)).filter(u => u.home === ci)
        camp.n++; camp.guard += b.some(u => u.x === cx && u.y === cy) ? 1 : 0; camp.raiders += b.filter(u => u.x !== cx || u.y !== cy).length
        for (const type of TYPES) for (const d of [1, 2, 3]) {
          const g = deserialize(json)
          // Okolí bez cizích jednotek, ať se měří jen reakce na příchozího.
          if (g.units.some(u => u.owner !== barbId(g) && hexDist(u.x, u.y, cx, cy) <= 6) || g.cities.some(c => hexDist(c.x, c.y, cx, cy) <= 6)) continue
          const spots = ring(g, cx, cy, d)
          if (!spots.length) continue
          const w = makeUnit(g, 0, type, spots[0][0], spots[0][1])
          let hit = false
          for (let k = 0; k < 3 && !hit; k++) {
            g.players[0].human = true
            endTurn(g)
            hit = !g.units.includes(w) || w.hp < 100 || drainEvents().some(e => e.e === 'attack' && false)
            if (hit) break
            // Krok dál po stejné kružnici.
            const next = ring(g, cx, cy, d).find(([x, y]) => hexDist(x, y, w.x, w.y) === 1)
            if (next) moveUnit(g, w, next[0], next[1])
          }
          const key = `T${stop} ${type} d${d}`
          stat[key] ??= [0, 0]
          stat[key][0] += hit ? 1 : 0; stat[key][1]++
        }
      }
    }
  }
  console.log(`\n${diff}: táborů ${camp.n}, se stráží ${(camp.guard / camp.n * 100).toFixed(0)} %, nájezdníků na tábor ${(camp.raiders / camp.n).toFixed(2)}`)
  for (const stop of TURNS) for (const type of TYPES) console.log(`  T${stop} ${type.padEnd(9)} ` + [1, 2, 3].map(d => { const v = stat[`T${stop} ${type} d${d}`]; return v ? `d${d} ${String(Math.round(v[0] / v[1] * 100)).padStart(3)} % (${v[1]})` : `d${d} –`.padEnd(14) }).join('   '))
}
