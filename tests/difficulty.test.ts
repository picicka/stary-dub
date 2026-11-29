import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, endTurn } from '../src/game/state.ts'
import { DIFFICULTY, TECH_IDS, type Difficulty } from '../src/game/data.ts'
import type { BuildItem } from '../src/game/types.ts'
import { aiTurn } from '../src/game/ai.ts'
import { citiesOf, foundCity, makeUnit, unitsOf, drainEvents } from '../src/game/rules.ts'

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

/** Počítač s jedním vyspělým městem, které může začít Sluneční chrám. Vrací, co si město vybralo. */
function wonderChoice(level: Difficulty): string {
  const s = createGame('aur', level)
  const p = s.players[1]
  const c = citiesOf(s, 1)[0] ?? foundCity(s, unitsOf(s, 1).find(u => u.type === 'settler')!)!
  p.techs = [...TECH_IDS]
  p.research = null
  s.turn = 130
  c.pop = 6; c.build = null; c.prod = 0
  c.buildings = c.buildings.filter(b => b !== 'walls' && b !== 'bastion')
  for (let i = 0; i < 4; i++) makeUnit(s, 1, 'worker', c.x, c.y)
  drainEvents()
  const seen = new Set<string>()
  // Město se rozhoduje pokaždé, když nemá rozestavěno; stačí první volby.
  for (let i = 0; i < 3 && !seen.has('wonder'); i++) {
    aiTurn(s, 1)
    const b = c.build as BuildItem | null
    if (b?.kind === 'building') { seen.add(b.id); c.buildings.push(b.id) }
    c.build = null; c.prod = 0
  }
  return [...seen].join(',')
}

test('obtížnost: před chrámem staví počítač hradby, chytrý i bašty, neopatrný nic', () => {
  assert.equal(wonderChoice('easy'), 'wonder')
  assert.equal(wonderChoice('normal'), 'walls,wonder')
  assert.equal(wonderChoice('hard'), 'walls,bastion,wonder')
})

test('obtížnost: na každém stupni odehrají počítače 40 kol bez chyby', () => {
  for (const level of LEVELS) {
    const s = createGame('aur', level)
    for (let i = 0; i < 40 && !s.over; i++) { aiTurn(s, 0); endTurn(s); drainEvents() }
    assert.ok(citiesOf(s, 1).length >= 1, level)
  }
})
