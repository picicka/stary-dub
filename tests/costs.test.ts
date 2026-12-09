import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BUILDINGS, BUILDING_IDS, TECHS, UNITS, UNIT_IDS, type BuildingId } from '../src/game/data.ts'
import { createGame } from '../src/game/state.ts'
import { buyItemCost, foundCity, itemCost, unitsOf } from '../src/game/rules.ts'

/** Stupeň výzkumu, který stavbu nebo jednotku odemyká (0 = od začátku). */
const tierOf = (tech?: string): number => (tech ? TECHS[tech as keyof typeof TECHS].tier : 0)
const builds = BUILDING_IDS.filter(b => b !== 'wonder' && b !== 'oak' && b !== 'sling')
const byTier = (t: number): BuildingId[] => builds.filter(b => tierOf(BUILDINGS[b].tech) === t)
const avg = (ids: BuildingId[]): number => ids.reduce((a, b) => a + BUILDINGS[b].cost, 0) / ids.length

/**
 * Běžná výroba města ve chvíli, kdy se stavby daného stupně odemykají (medián ze simulovaných partií počítačů
 * na střední obtížnosti: 5 ve 20. tahu, 7 v 60., 12 ve 100., 16 ve 140., 18 ve 160.).
 */
const TYPICAL_PROD: Record<number, number> = { 0: 5, 1: 5, 2: 6, 3: 8, 4: 11, 5: 14, 6: 17 }

test('ceny staveb: rané stavby zůstávají levné', () => {
  assert.equal(BUILDINGS.monument.cost, 30)
  for (const b of [...byTier(0), ...byTier(1), ...byTier(2)]) assert.ok(BUILDINGS[b].cost <= 60, `${b} stojí ${BUILDINGS[b].cost}`)
})

test('ceny staveb: s každým stupněm výzkumu od druhého jsou stavby v průměru dražší', () => {
  for (let t = 3; t <= 6; t++) assert.ok(avg(byTier(t)) > avg(byTier(t - 1)) * 1.15, `stupeň ${t}: průměr ${avg(byTier(t)).toFixed(0)} proti ${avg(byTier(t - 1)).toFixed(0)} o stupeň níž`)
  // nejdražší běžná stavba stojí aspoň šestkrát víc než totem (dřív jen 3,7krát)
  assert.ok(Math.max(...builds.map(b => BUILDINGS[b].cost)) >= BUILDINGS.monument.cost * 6)
})

test('ceny staveb: pozdní stavba trvá běžnému městu podobně dlouho jako raná (6–15 tahů)', () => {
  for (const b of builds) {
    const t = tierOf(BUILDINGS[b].tech), turns = BUILDINGS[b].cost / TYPICAL_PROD[t]
    assert.ok(turns >= 6 && turns <= 15, `${b} (stupeň ${t}): ${BUILDINGS[b].cost} výroby = ${turns.toFixed(1)} tahu při výrobě ${TYPICAL_PROD[t]}`)
  }
})

test('ceny staveb: od čtvrtého stupně je každá stavba dražší než kterákoli jednotka téhož stupně', () => {
  for (let t = 4; t <= 6; t++) {
    const units = UNIT_IDS.filter(u => !UNITS[u].civilian && tierOf(UNITS[u].tech) === t)
    const dearestUnit = Math.max(...units.map(u => UNITS[u].cost)), cheapestBuilding = Math.min(...byTier(t).map(b => BUILDINGS[b].cost))
    assert.ok(cheapestBuilding > dearestUnit, `stupeň ${t}: nejlevnější stavba ${cheapestBuilding}, nejdražší jednotka ${dearestUnit}`)
  }
})

test('ceny staveb: všechny stavby dohromady stojí aspoň 2 400 výroby a Velký sněm zůstává mimo řadu', () => {
  const sum = builds.reduce((a, b) => a + BUILDINGS[b].cost, 0)
  assert.ok(sum >= 2400 && sum <= 3000, `součet ${sum}`)
  assert.equal(BUILDINGS.wonder.cost, 800)
})

test('ceny staveb: koupě za žaludy a sleva Morvanů se počítají z nové ceny', () => {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  const p = s.players[0]
  assert.equal(itemCost({ kind: 'building', id: 'university' }, p, c), BUILDINGS.university.cost)
  assert.equal(buyItemCost(s, c, { kind: 'building', id: 'university' }), Math.ceil(BUILDINGS.university.cost * 2.6))
  // Morvané staví o 15 % levněji; poškozená stavba se opravuje za zlomek.
  assert.equal(itemCost({ kind: 'building', id: 'university' }, { ...p, nation: 'morv' }, c), Math.round(BUILDINGS.university.cost * 0.85))
  c.ruined = ['university']
  assert.ok(itemCost({ kind: 'building', id: 'university' }, p, c) < BUILDINGS.university.cost / 2)
})
