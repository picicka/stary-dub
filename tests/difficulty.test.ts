import { test } from 'node:test'
import { oakOf } from '../src/game/oak.ts'
import assert from 'node:assert/strict'
import { createGame, endTurn } from '../src/game/state.ts'
import { DIFFICULTY, LAIR, OAK, TECH_IDS, UNITS, type Difficulty } from '../src/game/data.ts'
import type { BuildItem } from '../src/game/types.ts'
import { aiTurn } from '../src/game/ai.ts'
import { citiesOf, foundCity, makeUnit, unitsOf, drainEvents, beginTurn, killUnit, tilesWithin, unitsAt, idx, isWater, moveUnit, neighbors, tileYield } from '../src/game/rules.ts'
import { barbTurn, lairWork } from '../src/game/ai.ts'
import { TERRAIN } from '../src/game/data.ts'
import { hexDist } from '../src/game/hex.ts'
import { barbId } from '../src/game/types.ts'

const LEVELS = Object.keys(DIFFICULTY) as Difficulty[]

test('obtížnost: čtyři stupně, výhoda i chytrost rostou', () => {
  assert.deepEqual(LEVELS, ['easy', 'normal', 'hard', 'brutal'])
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(DIFFICULTY[LEVELS[i]].aiMult >= DIFFICULTY[LEVELS[i - 1]].aiMult)
    assert.ok(DIFFICULTY[LEVELS[i]].brain >= DIFFICULTY[LEVELS[i - 1]].brain)
  }
  assert.equal(DIFFICULTY.normal.aiMult, 1)
  assert.equal(DIFFICULTY.hard.brain, DIFFICULTY.brutal.brain, 'krutá přidává jen násobič')
})

/** Počítač s jedním vyspělým městem založí Projekt Starý dub. Vrací, čím sídlo u stromu opevní. */
function wonderChoice(level: Difficulty): string {
  const s = createGame('aur', level)
  const p = s.players[1]
  const c = citiesOf(s, 1)[0] ?? foundCity(s, unitsOf(s, 1).find(u => u.type === 'settler')!)!
  p.techs = [...TECH_IDS]
  p.research = null
  // Dost času na růst stromu, žaludy na poplatek a strouha, ať město nestojí na stropu obyvatel: jinak má počítač jiné starosti.
  s.turn = 130; s.maxTurns = 200; p.gold = 2000
  c.pop = 6; c.build = null; c.prod = 0
  c.buildings = [...c.buildings.filter(b => b !== 'walls' && b !== 'bastion' && b !== 'aqueduct'), 'aqueduct']
  for (let i = 0; i < 4; i++) makeUnit(s, 1, 'worker', c.x, c.y)
  drainEvents()
  const seen = new Set<string>()
  // Město se rozhoduje pokaždé, když nemá rozestavěno; stačí první volby.
  // Projekt je pro test levný: malé sídlo má vědy málo a na lehké obtížnosti by strom do konce hry nestihl.
  const base = OAK.cost
  OAK.cost = 60
  try {
    for (let i = 0; i < 8; i++) {
      aiTurn(s, 1)
      const b = c.build as BuildItem | null
      if (b?.kind === 'building') { if (b.id === 'walls' || b.id === 'bastion') seen.add(b.id); c.buildings.push(b.id) }
      c.build = null; c.prod = 0
    }
  } finally { OAK.cost = base }
  // Se žaludy na poplatek počítač stavby rovnou dokupuje: rozhoduje, co v sídle nakonec stojí.
  for (const b of ['walls', 'bastion']) if (c.buildings.includes(b as never)) seen.add(b)
  return [...['walls', 'bastion'].filter(b => seen.has(b)), ...(oakOf(s, 1) ? ['oak'] : [])].join(',')
}

test('obtížnost: sídlo u Starého dubu počítač opevní palisádami, chytrý i trnitým valem, neopatrný ničím', () => {
  assert.equal(wonderChoice('easy'), 'oak')
  assert.equal(wonderChoice('normal'), 'walls,oak')
  assert.equal(wonderChoice('hard'), 'walls,bastion,oak')
})

test('obtížnost: na každém stupni odehrají počítače 40 kol bez chyby', () => {
  for (const level of LEVELS) {
    const s = createGame('aur', level)
    for (let i = 0; i < 40 && !s.over; i++) { aiTurn(s, 0); endTurn(s); drainEvents() }
    assert.ok(citiesOf(s, 1).length >= 1, level)
  }
})

test('obtížnost: krysáci jsou s každým stupněm útočnější', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    const a = DIFFICULTY[LEVELS[i - 1]].barb, b = DIFFICULTY[LEVELS[i]].barb
    assert.ok(b.work >= a.work && b.reach >= a.reach && b.alarm >= a.alarm && b.pack >= a.pack && b.bold >= a.bold && b.tough >= a.tough, LEVELS[i])
  }
  assert.equal(DIFFICULTY.easy.barb.alarm, 0, 'na lehké brloh poplach nevyhlašuje')
})

/** Brloh jen se stráží, bez cizích jednotek do 8 polí; tah 10. */
function lairWorld(level: Difficulty) {
  const s = createGame('aur', level)
  const barb = barbId(s)
  const camp = s.tiles.findIndex(t => t.special === 'camp')
  const cx = camp % s.W, cy = (camp / s.W) | 0
  for (const u of [...s.units]) if (u.owner === barb || hexDist(u.x, u.y, cx, cy) <= 8) killUnit(s, u)
  const guard = makeUnit(s, barb, 'warrior', cx, cy)
  guard.home = camp
  s.turn = 10
  const free = (d: number) => tilesWithin(s, cx, cy, d).find(([x, y]) => hexDist(x, y, cx, cy) === d && TERRAIN[s.tiles[idx(s, x, y)].t].passable && !isWater(s.tiles[idx(s, x, y)]) && !unitsAt(s, x, y).length)!
  return { s, barb, camp, cx, cy, guard, free }
}

/** Dvě pole od brlohu projde cizí rváč. Vrací, zda brloh začal pracovat rychleji. */
function alarmRaised(level: Difficulty): boolean {
  const { s, camp, free } = lairWorld(level)
  const calm = lairWork(s, camp).rate
  const spot = free(2)
  makeUnit(s, 0, 'warrior', spot[0], spot[1])
  return lairWork(s, camp).rate > calm
}

test('brloh jednotku vyrábí: vyleze až po zaplacení ceny a v tahu zrodu netáhne', () => {
  const { s, barb, camp, cx, cy } = lairWorld('normal')
  const rate = lairWork(s, camp).rate
  assert.equal(rate, DIFFICULTY.normal.barb.work)
  let turns = 0
  while (unitsOf(s, barb).filter(u => u.home === camp).length < 2) { beginTurn(s, barb); barbTurn(s); s.turn++; turns++; assert.ok(turns < 30) }
  const born = unitsOf(s, barb).find(u => u.home === camp && !(u.x === cx && u.y === cy))!
  assert.equal(turns, Math.ceil(UNITS[born.type].cost / rate), 'trvá to cenu dělenou výkonem brlohu')
  assert.equal(hexDist(born.x, born.y, cx, cy), 1, 'nová jednotka stojí u brlohu, nikam nedošla')
  assert.ok(born.moves === UNITS[born.type].move && !born.attacked, 'v tahu zrodu netáhla ani neútočila')
  assert.equal(s.tiles[camp].make, undefined)
  drainEvents()
})

test('brloh: krysáci hrabáče zajmou, ti brlohu přidávají výrobu a dají se osvobodit', () => {
  const { s, barb, camp, cx, cy, free } = lairWorld('easy')
  const calm = lairWork(s, camp).rate
  const [wx, wy] = free(3)
  const w = makeUnit(s, 0, 'worker', wx, wy)
  const [rx, ry] = neighbors(s, wx, wy).find(([x, y]) => TERRAIN[s.tiles[idx(s, x, y)].t].passable && !isWater(s.tiles[idx(s, x, y)]) && !unitsAt(s, x, y).length)!
  const raider = makeUnit(s, barb, 'warrior', rx, ry)
  raider.home = camp
  assert.ok(moveUnit(s, raider, wx, wy))
  assert.ok(s.units.includes(w) && w.owner === barb && w.home === camp, 'hrabáči jsou zajatí, ne zabití')
  killUnit(s, raider)
  for (let k = 0; k < 4; k++) { beginTurn(s, barb); barbTurn(s); s.turn++ }
  assert.ok(hexDist(w.x, w.y, cx, cy) <= LAIR.radius, 'zajatci došli k brlohu')
  const prod = tileYield(s, idx(s, w.x, w.y), barb).prod
  assert.ok(prod > 0 && tilesWithin(s, cx, cy, LAIR.radius).every(([x, y]) => isWater(s.tiles[idx(s, x, y)]) || tileYield(s, idx(s, x, y), barb).prod <= prod), 'pracují na nejvýnosnějším poli')
  assert.equal(lairWork(s, camp).rate, calm + prod)
  // Osvobození: vojsko rodu vstoupí na jejich pole.
  for (const u of unitsOf(s, barb)) if (u !== w) killUnit(s, u)
  const [fx, fy] = neighbors(s, w.x, w.y).find(([x, y]) => TERRAIN[s.tiles[idx(s, x, y)].t].passable && !isWater(s.tiles[idx(s, x, y)]) && !unitsAt(s, x, y).length && s.tiles[idx(s, x, y)].special !== 'camp')!
  const hero = makeUnit(s, 0, 'warrior', fx, fy)
  assert.ok(moveUnit(s, hero, w.x, w.y))
  assert.ok(w.owner === 0 && w.home === -1)
  drainEvents()
})

test('brloh: nájezdník dojde na cizí vylepšené pole, vždy ho vyplení a brloh za to dostane výrobu', () => {
  const { s, barb, camp, free } = lairWorld('normal')
  const [fx, fy] = free(3), fi = idx(s, fx, fy)
  // Jediné vylepšení v dosahu, ať je cíl jednoznačný.
  for (const t of s.tiles) if (t.imp) t.imp = null
  Object.assign(s.tiles[fi], { owner: 0, imp: 'farm', forest: false })
  const [rx, ry] = free(1)
  const raider = makeUnit(s, barb, 'warrior', rx, ry)
  raider.home = camp
  const before = s.tiles[camp].made ?? 0
  let work = 0, turns = 0
  while (!s.tiles[fi].ruin) { beginTurn(s, barb); work += lairWork(s, camp).room ? lairWork(s, camp).rate : 0; barbTurn(s); s.turn++; assert.ok(++turns < 8, 'nájezdník pole do pár tahů vyplení') }
  assert.ok(raider.x === fx && raider.y === fy)
  const born = unitsOf(s, barb).filter(u => u.home === camp).length > 2 ? 1 : 0
  assert.ok(born === 0, 'za tu chvíli brloh nic nedokončil')
  assert.equal((s.tiles[camp].made ?? 0) - before, work + LAIR.pillage)
  drainEvents()
})

test('obtížnost: kolemjdoucí vyvolá v táboře poplach, jen na lehké ne', () => {
  assert.equal(alarmRaised('easy'), false)
  for (const level of ['normal', 'hard', 'brutal'] as Difficulty[]) assert.equal(alarmRaised(level), true, level)
})
