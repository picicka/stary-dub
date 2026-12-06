import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { citiesOf, foundCity, unitsOf } from '../src/game/rules.ts'
import { techIcons, techNow } from '../src/ui/techGain.ts'

test('výzkum: ikony podle toho, co technologie odemyká', () => {
  assert.deepEqual(techIcons('writing'), ['sci'])
  assert.ok(techIcons('masonry').includes('shield'))
  assert.ok(techIcons('pottery').includes('food'))
})

test('výzkum: co technologie hned přidá vašim městům, bez stavění', () => {
  const s = createGame('aur', 'normal', 'valley', 7, 0, [], { nations: 2 })
  foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
  const p = s.players[0], n = p.techs.length
  assert.deepEqual(techNow(s, 0, 'writing'), {}, 'knihovnu je třeba postavit')
  assert.equal(techNow(s, 0, 'empire').gold, 1, 'Správa hvozdu: +1 žalud v jediném městě')
  assert.equal(p.techs.length, n, 'technologie se po výpočtu odebere')
  assert.equal(p.empire ?? 0, 0)
  void citiesOf
})
