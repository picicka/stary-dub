import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BUILDINGS, NATIONS, PLAYABLE, TECHS, TECH_IDS, UNITS, UNIT_IDS, BUILDING_IDS } from '../src/game/data.ts'
import { createGame, deserialize, serialize } from '../src/game/state.ts'
import { KIN, applyWorld, currentWorld, kinWay, worldText } from '../src/game/world.ts'

test('zvířecí svět: každý hratelný národ má svůj druh s vůdcem, městy a vlastním pravidlem', () => {
  for (const n of PLAYABLE) {
    const k = KIN[n]
    assert.ok(k && k.name && k.leader && k.cities.length >= 8 && k.way && k.wayDesc, n)
  }
  assert.equal(new Set(PLAYABLE.map(n => KIN[n]!.name)).size, PLAYABLE.length)
})

test('zvířecí svět: přepnutí vymění jména a návrat je vrátí beze zbytku', () => {
  const before = JSON.stringify([NATIONS, UNITS, BUILDINGS, TECHS])
  applyWorld('beasts')
  assert.equal(currentWorld(), 'beasts')
  assert.equal(NATIONS.sylv.name, 'Lišky')
  assert.equal(UNITS.warrior.name, 'Rváč')
  assert.equal(BUILDINGS.wonder.name, 'Velký sněm')
  // Přejmenované je všechno: žádná jednotka, stavba ani technologie si nenechala lidské jméno.
  const folk = JSON.parse(before) as [typeof NATIONS, typeof UNITS, typeof BUILDINGS, typeof TECHS]
  for (const id of UNIT_IDS) assert.notEqual(UNITS[id].name, folk[1][id].name, `jednotka ${id}`)
  for (const id of BUILDING_IDS) assert.notEqual(BUILDINGS[id].name, folk[2][id].name, `stavba ${id}`)
  for (const id of TECH_IDS) assert.notEqual(TECHS[id].name, folk[3][id].name, `technologie ${id}`)
  assert.ok(kinWay('aur'))
  applyWorld('beasts')
  applyWorld('folk')
  assert.equal(JSON.stringify([NATIONS, UNITS, BUILDINGS, TECHS]), before)
  assert.equal(kinWay('aur'), null)
})

test('zvířecí svět: výrazy z pravidel se převádějí jen ve zvířecím světě a drží pád', () => {
  const text = 'Barbaři vyplenili pole u města. Kharové dostavěli Sluneční chrám! Zaplaťte 30 zlata městskému státu.'
  assert.equal(worldText(text), text)
  applyWorld('beasts')
  assert.equal(worldText(text), 'Krysáci vyplenili pole u města. Kharové dostavěli Velký sněm! Zaplaťte 30 žaludů svobodnému kmeni.')
  // Uvnitř jiných slov se nic nemění.
  assert.equal(worldText('pozlatit národnost'), 'pozlatit národnost')
  applyWorld('folk')
})

test('zvířecí svět: hra si svět pamatuje i po uložení a lidská hra zůstává lidská', () => {
  const b = createGame('sylv', 'normal', 'valley', undefined, 0, [], { nations: 3, world: 'beasts' })
  assert.equal(b.world, 'beasts')
  assert.equal(NATIONS[b.players[0].nation].name, 'Lišky')
  assert.equal(deserialize(serialize(b))!.world, 'beasts')
  const f = createGame('sylv', 'normal', 'valley')
  assert.equal(f.world, undefined)
  assert.equal(NATIONS.sylv.name, 'Sylvané', 'založení lidské hry vrátí lidská jména')
})

test('zvířecí svět: každý druh říká jednotkám po svém a po odchodu hráče se jména vrátí', async () => {
  const { setViewer, kinUnitName } = await import('../src/game/world.ts')
  applyWorld('beasts')
  const generic = UNITS.scout.name
  setViewer('lume')
  assert.equal(UNITS.scout.name, 'Bystrozrak')
  assert.equal(TECHS.riding.unlocks, 'Střemhlav', 'i strom výzkumu mluví jmény druhu')
  setViewer('aur')
  assert.equal(UNITS.scout.name, 'Potápěč')
  setViewer('tark')
  assert.equal(UNITS.scout.name, 'Čenich', 'čenich patří šelmám')
  assert.equal(kinUnitName('lume', 'scout'), 'Bystrozrak', 'jméno cizí jednotky podle jejího druhu')
  // Uvnitř jednoho druhu se žádné jméno neopakuje.
  for (const n of PLAYABLE) { setViewer(n); const names = UNIT_IDS.map(id => UNITS[id].name); assert.equal(new Set(names).size, names.length, `${n}: ${names.filter((x, i) => names.indexOf(x) !== i).join(', ')}`) }
  setViewer(null)
  assert.equal(UNITS.scout.name, generic)
  applyWorld('folk')
  assert.equal(UNITS.scout.name, 'Zvěd')
})
