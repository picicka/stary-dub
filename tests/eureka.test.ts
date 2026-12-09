import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { EUREKA, EUREKA_BONUS, EUREKA_SHARE, SCI, TECHS, TECH_IDS } from '../src/game/data.ts'
import { checkEurekas, citiesOf, cityYields, eurekaMet, foundCity, gamePace, techCost, unitsOf } from '../src/game/rules.ts'

const game = (nation: 'aur' | 'lume' = 'aur', opts = {}) => {
  const s = createGame(nation, 'normal', 'valley', 7, 0, [], opts)
  foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
  return { s, p: s.players[0], c: citiesOf(s, 0)[0] }
}

test('heuréka: každá technologie kromě opakovatelné má úkol', () => {
  for (const t of TECH_IDS) assert.equal(!!EUREKA[t], !TECHS[t].repeat, t)
})

test('heuréka: splněný úkol zlevní technologii o 40 %, jen jednou a jen neobjevenou', () => {
  const { s, p } = game()
  p.techs = p.techs.filter(t => t !== 'currency')
  const full = techCost(p, 'currency', s)
  assert.ok(!eurekaMet(s, p, 'currency'))
  p.gold = 100
  checkEurekas(s, p)
  assert.ok(p.eureka!.includes('currency'))
  assert.equal(techCost(p, 'currency', s), Math.round(full * (1 - EUREKA_SHARE)))
  // Podruhé se nepřipíše a utracené žaludy slevu nevezme.
  p.gold = 0
  checkEurekas(s, p)
  assert.equal(p.eureka!.filter(t => t === 'currency').length, 1)
  assert.equal(techCost(p, 'currency', s), Math.round(full * (1 - EUREKA_SHARE)))
  // Objevená technologie už heuréku nedostane.
  p.techs.push('banking'); p.gold = 300
  checkEurekas(s, p)
  assert.ok(!p.eureka!.includes('banking'))
})

test('heuréka: zničená jednotka odemkne Lukostřelbu, druhé město Kolo', () => {
  const { s, p } = game()
  assert.ok(!eurekaMet(s, p, 'archery'))
  p.kills = 1
  assert.ok(eurekaMet(s, p, 'archery'))
  assert.ok(!eurekaMet(s, p, 'wheel'))
})

test('heuréka: Lumenové mají slevu 50 %', () => {
  const { s, p } = game('lume')
  assert.equal(EUREKA_BONUS.nation, 'lume')
  p.techs = p.techs.filter(t => t !== 'currency')
  const full = techCost(p, 'currency', s)
  p.gold = 100
  checkEurekas(s, p)
  assert.equal(techCost(p, 'currency', s), Math.round(full * (1 - EUREKA_BONUS.share)))
})

test('věda města: půl bodu za obyvatele, knihovna a univerzita pevně, akademie procentem', () => {
  const { s, c } = game()
  c.pop = 8
  const base = cityYields(s, c).sci
  assert.equal(base, Math.ceil(8 * SCI.perPop) + 2, 'obyvatelé + hlavní město')
  c.buildings.push('library')
  assert.equal(cityYields(s, c).sci, base + SCI.library)
  c.buildings.push('university')
  assert.equal(cityYields(s, c).sci, base + SCI.library + SCI.university)
  // Větší město nedostane ze staveb víc.
  c.pop = 12
  assert.equal(cityYields(s, c).sci, Math.ceil(12 * SCI.perPop) + 2 + SCI.library + SCI.university)
  c.buildings.push('academy')
  assert.equal(cityYields(s, c).sci, Math.round((6 + 2 + SCI.library + SCI.university + 3) * (1 + SCI.academy)))
})

test('délka hry mění cenu výzkumu úměrně', () => {
  const long = game('aur', { maxTurns: 220 }), std = game('aur')
  assert.equal(gamePace(std.s), 1)
  assert.equal(techCost(std.p, 'pottery', std.s), TECHS.pottery.cost)
  assert.equal(techCost(long.p, 'pottery', long.s), Math.round(TECHS.pottery.cost * 220 / 160))
})

test('národní stavba: jiné jméno a přínos navíc, uložená pod běžnou stavbou', async () => {
  const { NATION_BUILDING, PLAYABLE, buildingName, BUILDINGS } = await import('../src/game/data.ts')
  for (const n of PLAYABLE) assert.ok(NATION_BUILDING[n] && BUILDINGS[NATION_BUILDING[n]!.base], `${n} má rodovou stavbu`)
  const { s, c } = game('lume')
  const before = cityYields(s, c).sci
  c.buildings.push('library')
  // Síň svitků +3, vlastnost sov +1 a čtvrtina vědy sídla navíc, Svitkovna +1.
  assert.equal(cityYields(s, c).sci, Math.round((before + SCI.library + SCI.owlFlat + 1) * (1 + SCI.owlShare)))
  assert.equal(buildingName('library', 'lume'), 'Svitkovna')
  assert.equal(buildingName('library', 'aur'), 'Síň svitků')
})

test('národní jednotka nestárne: s věkem jí roste síla i cena, cizí ani běžné ne', async () => {
  const { uniqueScale, unitStats, itemCost } = await import('../src/game/rules.ts')
  const { UNITS, UNIQUE_SCALE } = await import('../src/game/data.ts')
  const { p } = game('lume')
  assert.equal(uniqueScale(p, 'templar'), 1)
  p.era = 3
  assert.equal(uniqueScale(p, 'templar'), 1 + 3 * UNIQUE_SCALE)
  assert.equal(unitStats(p, 'templar').str, Math.round(UNITS.templar.str * (1 + 3 * UNIQUE_SCALE) * 10) / 10)
  assert.equal(itemCost({ kind: 'unit', id: 'templar' }, p), Math.round(UNITS.templar.cost * (1 + 3 * UNIQUE_SCALE)))
  assert.equal(uniqueScale(p, 'warrior'), 1)
  assert.equal(uniqueScale(p, 'hoplite'), 1, 'cizí národní jednotka se neškáluje')
})
