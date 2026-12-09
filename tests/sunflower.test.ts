import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SUNFLOWER, TUNE, type NationId } from '../src/game/data.ts'
import { createGame } from '../src/game/state.ts'
import {
  assignWorkers, canWork, cityYields, foundCity, idx, impOptions, improvementsFor, makeUnit, neighbors, recommendJob, seasonAt, tileJobs, tileYield, unitsOf, SUNFLOWER_TEXT,
} from '../src/game/rules.ts'
import type { GameState } from '../src/game/types.ts'

const TURN = { spring: 5, summer: 10, autumn: 16, winter: 21 } as const
const game = (nation: NationId) => createGame(nation, 'normal', 'valley', 7, 0, [], { nations: 3 })
/** Založí sídlo hráče 0 a z jednoho sousedního pole udělá holou poušť v jeho území. */
const withDesert = (s: GameState) => {
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  const [x, y] = neighbors(s, c.x, c.y).find(([nx, ny]) => !s.units.some(u => u.x === nx && u.y === ny))!
  const i = idx(s, x, y), t = s.tiles[i]
  t.t = 'desert'; t.forest = false; t.res = null; t.river = 0; t.imp = null; t.special = null; t.owner = 0; t.city = c.id
  delete t.road
  return { c, i, t, x, y }
}

test('turny v testu odpovídají ročním obdobím', () => {
  for (const [sn, turn] of Object.entries(TURN)) assert.equal(seasonAt(turn), sn)
})

test('slunečnice rodí jen v létě a na podzim', () => {
  const s = game('aur')
  const { i, t } = withDesert(s)
  t.imp = 'sunflower'
  s.turn = TURN.spring; assert.deepEqual(tileYield(s, i, 0), { food: 0, prod: 0, gold: 0 })
  s.turn = TURN.summer; assert.deepEqual(tileYield(s, i, 0), { food: SUNFLOWER.summerFood, prod: 0, gold: 0 })
  // Na podzim olej (výroba) a sklizeň dá žalud místo jídla.
  s.turn = TURN.autumn; assert.deepEqual(tileYield(s, i, 0), { food: 0, prod: SUNFLOWER.autumnProd, gold: SUNFLOWER.harvestGold })
  s.turn = TURN.winter; assert.deepEqual(tileYield(s, i, 0), { food: 0, prod: 0, gold: 0 })
  // Vypleněné pole nedá nic ani v létě.
  s.turn = TURN.summer; t.ruin = true
  assert.deepEqual(tileYield(s, i, 0), { food: 0, prod: 0, gold: 0 })
  // Bez ročních období (jen měření) dává stálý výnos.
  delete t.ruin
  TUNE.seasons = false
  try { assert.deepEqual(tileYield(s, i, 0), { food: SUNFLOWER.flat, prod: 0, gold: 0 }) } finally { TUNE.seasons = true }
})

test('křečci mají z pouště žalud navíc po celý rok', () => {
  const s = game('zahi')
  const { i, t } = withDesert(s)
  t.imp = 'sunflower'
  s.turn = TURN.summer; assert.deepEqual(tileYield(s, i, 0), { food: SUNFLOWER.summerFood, prod: 0, gold: 1 })
  s.turn = TURN.autumn; assert.deepEqual(tileYield(s, i, 0), { food: 0, prod: SUNFLOWER.autumnProd, gold: SUNFLOWER.harvestGold + 1 })
  s.turn = TURN.winter; assert.deepEqual(tileYield(s, i, 0), { food: 0, prod: 0, gold: 1 })
})

test('slunečnice jdou jen na poušť; u řeky a na obilí je na výběr záhon', () => {
  const s = game('aur')
  const { i, t, x, y } = withDesert(s)
  const p = s.players[0]
  assert.deepEqual(impOptions(t, p), ['sunflower'])
  // Bez Stružek je hrabáči neumějí a pole jim nikdo neporadí.
  p.techs = p.techs.filter(k => k !== 'irrigation')
  if (!p.techs.includes('agriculture')) p.techs.push('agriculture')
  assert.deepEqual(improvementsFor(s, t, p), [])
  assert.equal(recommendJob(s, i, 0), null)
  const w = makeUnit(s, 0, 'worker', x, y)
  assert.equal(canWork(s, w, 'sunflower'), false)
  p.techs.push('irrigation')
  assert.equal(recommendJob(s, i, 0), 'sunflower')
  assert.equal(canWork(s, w, 'sunflower'), true)
  assert.equal(tileJobs(s, i, 0).find(j => j.job === 'sunflower')!.effect, SUNFLOWER_TEXT)
  // U řeky záhon napřed (rodí celý rok), slunečnice jako druhá možnost.
  t.river = 1
  assert.deepEqual(impOptions(t, p), ['farm', 'sunflower'])
  assert.equal(recommendJob(s, i, 0), 'farm')
  t.river = 0; t.res = 'wheat'
  assert.deepEqual(impOptions(t, p), ['farm', 'sunflower'])
  // Jinde než na poušti nerostou.
  t.res = null
  for (const tt of ['grass', 'plains', 'hills'] as const) { t.t = tt; assert.ok(!impOptions(t, p).includes('sunflower'), tt) }
})

test('obyvatelé na slunečnice v létě přejdou a v zimě odejdou; sušárna na ně nepůsobí', () => {
  const s = game('aur')
  const { c, i, t } = withDesert(s)
  t.imp = 'sunflower'
  c.pop = 1
  s.turn = TURN.summer; assignWorkers(s, c)
  assert.deepEqual(c.worked, [i])
  const food = cityYields(s, c).food
  c.buildings.push('dryer')
  assert.equal(cityYields(s, c).food, food)
  s.turn = TURN.winter; assignWorkers(s, c)
  assert.ok(!c.worked.includes(i))
  s.turn = TURN.spring; assignWorkers(s, c)
  assert.ok(!c.worked.includes(i))
})
