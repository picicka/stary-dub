import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { attack, declareWar, drainEvents, foundCity, idx, isWater, makeUnit, neighbors, unitsAt, unitsOf, updateVisibility } from '../src/game/rules.ts'
import { UNITS } from '../src/game/data.ts'

test('vyhlášení války hráči zařadí okno s vůdcem; hráčovo vlastní vyhlášení ne', () => {
  const s = createGame('thal', 'normal', 'valley', 3, 0, [], { nations: 3 })
  s.popups = []
  declareWar(s, 1, 0)
  assert.deepEqual(s.popups.map(p => [p.pid, p.war?.by]), [[0, 1]])
  declareWar(s, 0, 2)
  assert.equal(s.popups.length, 1, 'počítači se okno neposílá')
})

test('útok nese, komu patřil, a dobytí, komu sídlo patřilo – napadený je uvidí i bez výhledu', () => {
  const s = createGame('thal', 'normal', 'valley', 3, 0, [], { nations: 3 })
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) if (u.owner === 0) s.units.splice(s.units.indexOf(u), 1)
  declareWar(s, 1, 0)
  const [x, y] = neighbors(s, c.x, c.y).find(n => !isWater(s.tiles[idx(s, n[0], n[1])]) && s.tiles[idx(s, n[0], n[1])].t !== 'mountain' && !unitsAt(s, n[0], n[1]).length)!
  const a = makeUnit(s, 1, 'warrior', x, y)
  updateVisibility(s, 1)
  drainEvents()
  let fell = false
  for (let k = 0; k < 60 && !fell; k++) {
    a.moves = UNITS.warrior.move; a.attacked = false; a.hp = 100
    assert.ok(attack(s, a, c.x, c.y))
    const ev = drainEvents()
    const hit = ev.find(e => e.e === 'attack')
    assert.ok(hit && hit.e === 'attack' && hit.vs === 0)
    const cap = ev.find(e => e.e === 'capture')
    if (cap && cap.e === 'capture') { fell = true; assert.equal(cap.from, 0); assert.equal(cap.by, 1) }
  }
  assert.ok(fell, 'sídlo padlo')
})
