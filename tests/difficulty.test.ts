import { test } from 'node:test'
import { oakOf } from '../src/game/oak.ts'
import assert from 'node:assert/strict'
import { createGame, endTurn } from '../src/game/state.ts'
import { DIFFICULTY, OAK, TECH_IDS, type Difficulty } from '../src/game/data.ts'
import type { BuildItem } from '../src/game/types.ts'
import { aiTurn } from '../src/game/ai.ts'
import { citiesOf, foundCity, makeUnit, unitsOf, drainEvents, beginTurn, killUnit, tilesWithin, unitsAt, idx } from '../src/game/rules.ts'
import { barbTurn } from '../src/game/ai.ts'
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
    assert.ok(b.every <= a.every && b.reach >= a.reach && b.alarm >= a.alarm && b.pack >= a.pack && b.bold >= a.bold && b.tough >= a.tough, LEVELS[i])
  }
  assert.equal(DIFFICULTY.easy.barb.alarm, 0, 'na lehké brloh poplach nevyhlašuje')
})

/** Tábor jen se stráží, dvě pole od něj projde cizí rváč. Vrací, zda brloh během dvou kol vyslal nájezdníka. */
function alarmRaised(level: Difficulty): boolean {
  const s = createGame('aur', level)
  const barb = barbId(s)
  const camp = s.tiles.findIndex(t => t.special === 'camp')
  const cx = camp % s.W, cy = (camp / s.W) | 0
  for (const u of [...s.units]) if (u.owner === barb || hexDist(u.x, u.y, cx, cy) <= 8) killUnit(s, u)
  const guard = makeUnit(s, barb, 'warrior', cx, cy)
  guard.home = camp
  const spot = tilesWithin(s, cx, cy, 2).find(([x, y]) => hexDist(x, y, cx, cy) === 2 && TERRAIN[s.tiles[idx(s, x, y)].t].passable && !unitsAt(s, x, y).length)!
  const w = makeUnit(s, 0, 'warrior', spot[0], spot[1])
  // Tah mimo běžný rytmus posil, ať se měří jen poplach.
  s.turn = 10
  while ([0, 1].some(k => (s.turn + k + camp) % DIFFICULTY[level].barb.every === 0)) s.turn++
  for (let k = 0; k < 2; k++) { beginTurn(s, barb); barbTurn(s); s.turn++ }
  drainEvents()
  return unitsOf(s, barb).filter(u => u.home === camp).length > 1 || !s.units.includes(w) || w.hp < 100
}

test('obtížnost: kolemjdoucí vyvolá v táboře poplach, jen na lehké ne', () => {
  assert.equal(alarmRaised('easy'), false)
  for (const level of ['normal', 'hard', 'brutal'] as Difficulty[]) assert.equal(alarmRaised(level), true, level)
})
