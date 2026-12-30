import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isMarvel, BUILDINGS, BUILDING_IDS, TECHS, UNITS, UNIT_IDS, buildingDesc, shownBuildings, type BuildingId } from '../src/game/data.ts'
import { createGame } from '../src/game/state.ts'
import { buyItemCost, canBuildBuilding, foundCity, itemCost, unitsOf } from '../src/game/rules.ts'

/** Stupeň výzkumu, který stavbu nebo jednotku odemyká (0 = od začátku). */
const tierOf = (tech?: string): number => (tech ? TECHS[tech as keyof typeof TECHS].tier : 0)
const builds = BUILDING_IDS.filter(b => b !== 'wonder' && b !== 'oak' && b !== 'sling' && !isMarvel(b))
/** Levné přestavby nižší stavby (vysoká síň nad síní svitků…): stojí zhruba polovinu, do srovnání plných cen nepatří. */
const CHEAP_UP: BuildingId[] = ['university', 'bank', 'amphitheater', 'pantry', 'armory']
const full = builds.filter(b => !CHEAP_UP.includes(b))
const byTier = (t: number): BuildingId[] => full.filter(b => tierOf(BUILDINGS[b].tech) === t)
const avg = (ids: BuildingId[]): number => ids.reduce((a, b) => a + BUILDINGS[b].cost, 0) / ids.length

/**
 * Běžná výroba sídla ve chvíli, kdy se stavby daného sloupce stromu odemykají (průměr ze simulovaných partií počítačů
 * na střední obtížnosti, `scripts/tree.mjs`: 4–5 do 40. tahu, 7 v 65., 9 v 85., 10 ve 100., 13,5 ve 120., 16 ve 135., 17 ve 145.).
 */
const TYPICAL_PROD: Record<number, number> = { 0: 5, 1: 5, 2: 5, 3: 7, 4: 9, 5: 10, 6: 13.5, 7: 16, 8: 17 }

test('ceny staveb: rané stavby zůstávají levné', () => {
  assert.equal(BUILDINGS.monument.cost, 30)
  for (const b of [...byTier(0), ...byTier(1), ...byTier(2)]) assert.ok(BUILDINGS[b].cost <= 60, `${b} stojí ${BUILDINGS[b].cost}`)
  // První stavby za výzkum jsou už v prvním sloupci.
  assert.ok(byTier(1).length >= 3)
})

test('ceny staveb: pozdní stavby jsou v průměru výrazně dražší než rané', () => {
  const early = full.filter(b => tierOf(BUILDINGS[b].tech) <= 3), mid = full.filter(b => [4, 5].includes(tierOf(BUILDINGS[b].tech))), late = full.filter(b => tierOf(BUILDINGS[b].tech) >= 6)
  assert.ok(avg(mid) > avg(early) * 1.5, `střed ${avg(mid).toFixed(0)} proti ${avg(early).toFixed(0)}`)
  assert.ok(avg(late) > avg(mid) * 1.5, `konec ${avg(late).toFixed(0)} proti ${avg(mid).toFixed(0)}`)
  // nejdražší běžná stavba stojí aspoň šestkrát víc než totem (dřív jen 3,7krát)
  assert.ok(Math.max(...builds.map(b => BUILDINGS[b].cost)) >= BUILDINGS.monument.cost * 6)
})

test('ceny staveb: pozdní stavba trvá běžnému městu podobně dlouho jako raná (6–15 tahů), levná přestavba 4–9', () => {
  for (const b of builds) {
    const t = tierOf(BUILDINGS[b].tech), turns = BUILDINGS[b].cost / TYPICAL_PROD[t], cheap = CHEAP_UP.includes(b)
    assert.ok(cheap ? turns >= 4 && turns <= 9 : turns >= 6 && turns <= 15, `${b} (sloupec ${t}): ${BUILDINGS[b].cost} výroby = ${turns.toFixed(1)} tahu při výrobě ${TYPICAL_PROD[t]}`)
  }
})

test('ceny staveb: od pátého sloupce je každá plná stavba dražší než kterákoli jednotka téhož sloupce', () => {
  for (let t = 5; t <= 8; t++) {
    const units = UNIT_IDS.filter(u => !UNITS[u].civilian && tierOf(UNITS[u].tech) === t)
    const dearestUnit = Math.max(...units.map(u => UNITS[u].cost)), cheapestBuilding = Math.min(...byTier(t).map(b => BUILDINGS[b].cost))
    assert.ok(cheapestBuilding > dearestUnit, `sloupec ${t}: nejlevnější stavba ${cheapestBuilding}, nejdražší jednotka ${dearestUnit}`)
  }
})

test('přestavby: jdou postavit jen nad nižší stavbou řady, stojí zhruba polovinu plné pozdní stavby a sídlo ukazuje nejvyšší stupeň', () => {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const b of CHEAP_UP) {
    const d = BUILDINGS[b], base = d.upgrades!
    assert.ok(base, `${b} je přestavba`)
    // Zhruba polovina toho, co stojí plné stavby od šestého sloupce výš (kam přestavby patří).
    const ratio = d.cost / avg(full.filter(f => tierOf(BUILDINGS[f].tech) >= 6))
    assert.ok(ratio >= 0.3 && ratio <= 0.65, `${b}: ${d.cost} je ${(ratio * 100).toFixed(0)} % plné ceny pozdní stavby`)
    s.players[0].techs.push(d.tech!)
    c.buildings = []
    assert.equal(canBuildBuilding(s, c, b), false, `${b} bez stavby ${base}`)
    c.buildings = [base]
    assert.equal(canBuildBuilding(s, c, b), true, `${b} nad stavbou ${base}`)
    assert.deepEqual(shownBuildings([base, b]), [b])
    assert.match(buildingDesc(b), /Přestavba/)
  }
  assert.equal(BUILDINGS.bastion.upgrades, 'walls')
  assert.equal(BUILDINGS.sewer.upgrades, 'aqueduct')
  assert.deepEqual(shownBuildings(['walls', 'monument', 'bastion', 'aqueduct']), ['monument', 'bastion', 'aqueduct'])
})

test('ceny staveb: všechny stavby dohromady stojí aspoň 2 400 výroby a Velký sněm zůstává mimo řadu', () => {
  const sum = builds.reduce((a, b) => a + BUILDINGS[b].cost, 0)
  assert.ok(sum >= 2400 && sum <= 3200, `součet ${sum}`)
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

test('jednotka za obyvatele (TUNE.unitPop): bere obyvatele, sídlo s jedním ji nevyrobí, při 2 jen bojové', async () => {
  const { TUNE } = await import('../src/game/data.ts')
  const { buyItem, canBuildUnit } = await import('../src/game/rules.ts')
  const s = createGame('tark', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  s.players[0].gold = 9999
  const keep = { unitPop: TUNE.unitPop, unitPopBack: TUNE.unitPopBack }
  try {
    TUNE.unitPop = 1; TUNE.unitPopBack = 0
    c.pop = 1
    assert.equal(canBuildUnit(s, c, 'warrior'), false)
    c.pop = 3
    assert.equal(buyItem(s, c, { kind: 'unit', id: 'warrior' }), true)
    assert.equal(c.pop, 2)
    TUNE.unitPop = 2
    assert.equal(buyItem(s, c, { kind: 'unit', id: 'worker' }), true)
    assert.equal(c.pop, 2)
    // Vracení: rozpuštění ve vlastním sídle obyvatele vrátí, bez přepínače ne.
    const { disbandUnit, makeUnit } = await import('../src/game/rules.ts')
    disbandUnit(s, makeUnit(s, 0, 'warrior', c.x, c.y))
    assert.equal(c.pop, 2)
    TUNE.unitPopBack = 1
    disbandUnit(s, makeUnit(s, 0, 'warrior', c.x, c.y))
    assert.equal(c.pop, 3)
  } finally { Object.assign(TUNE, keep) }
})
