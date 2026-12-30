import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { availableBuilds, cityYields, drainEvents, foundCity, playerIncome, unitsOf } from '../src/game/rules.ts'
import type { BuildItem } from '../src/game/types.ts'

function town(techs = true) {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  if (techs) s.players[0].techs.push('currency', 'mysticism')
  drainEvents()
  return { s, c }
}
const WEALTH: BuildItem = { kind: 'project', id: 'wealth' }, FEAST: BuildItem = { kind: 'project', id: 'culture' }
const MONUMENT: BuildItem = { kind: 'building', id: 'monument' }

test('projekty: obchodování mění polovinu výroby na žaludy, slavnosti čtvrtinu na kulturu', () => {
  const { s, c } = town()
  assert.ok(availableBuilds(s, c).some(it => it.kind === 'project' && it.id === 'wealth'), 'projekt je v nabídce výroby')
  const base = cityYields(s, c), income = playerIncome(s, 0).gold
  assert.equal(exec(s, 0, { t: 'build', city: c.id, item: WEALTH }).ok, true)
  assert.equal(cityYields(s, c).gold, base.gold + Math.floor(base.prod / 2))
  assert.equal(playerIncome(s, 0).gold, income + Math.floor(base.prod / 2), 'žaludy z projektu je vidět v příjmu říše')
  assert.equal(exec(s, 0, { t: 'build', city: c.id, item: FEAST }).ok, true)
  assert.deepEqual(c.build, FEAST, 'druhý projekt první nahradí')
  assert.equal(cityYields(s, c).culture, base.culture + Math.floor(base.prod / 4))
  assert.equal(cityYields(s, c).gold, base.gold)
})

test('projekty: běží trvale, výrobu nestřádají a město kvůli nim nečeká na rozkaz', () => {
  const { s, c } = town()
  exec(s, 0, { t: 'build', city: c.id, item: WEALTH })
  const prod = c.prod
  for (let k = 0; k < 3; k++) assert.equal(exec(s, 0, { t: 'endTurn' }).ok, true)
  assert.deepEqual(c.build, WEALTH, 'projekt po třech tazích pořád běží')
  assert.equal(c.prod, prod, 'výroba se nestřádá')
})

test('projekty: stavba projekt vystřídá a po jejím dokončení se k němu město vrátí', () => {
  const { s, c } = town()
  exec(s, 0, { t: 'build', city: c.id, item: WEALTH })
  assert.equal(exec(s, 0, { t: 'build', city: c.id, item: MONUMENT }).ok, true)
  assert.deepEqual(c.build, MONUMENT, 'staví se totem')
  assert.deepEqual(c.queue, [WEALTH], 'projekt čeká na konci fronty')
  c.pop = 4 // bojová jednotka bere sídlu obyvatele
  exec(s, 0, { t: 'build', city: c.id, item: { kind: 'unit', id: 'warrior' } })
  assert.deepEqual(c.queue.map(q => q.kind), ['unit', 'project'], 'další položka se řadí před projekt')
  c.prod = 999
  exec(s, 0, { t: 'endTurn' }); exec(s, 0, { t: 'endTurn' })
  assert.ok(c.buildings.includes('monument'))
  assert.deepEqual(c.build, WEALTH, 'po dostavění všeho se město vrátilo k projektu')
  assert.equal(exec(s, 0, { t: 'buy', city: c.id } as never).ok, false, 'projekt koupit nejde')
})

test('projekty: odemyká je výzkum – obchodování Měna, slavnosti Mystika', () => {
  const { s, c } = town(false)
  assert.equal(availableBuilds(s, c).some(it => it.kind === 'project'), false, 'bez technologií žádný projekt v nabídce není')
  assert.equal(exec(s, 0, { t: 'build', city: c.id, item: WEALTH }).ok, false, 'a spustit ho nejde')
  s.players[0].techs.push('currency')
  assert.deepEqual(availableBuilds(s, c).filter(it => it.kind === 'project'), [WEALTH])
  s.players[0].techs.push('mysticism')
  assert.equal(availableBuilds(s, c).filter(it => it.kind === 'project').length, 2)
})
