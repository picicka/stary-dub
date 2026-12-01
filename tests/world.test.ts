import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ERAS, EUREKA, IMPROVEMENTS, NATION_BUILDING, PERSONAS, BRANCHES, BRANCH_IDS, BUILDINGS, NATIONS, PLAYABLE, TECHS, TECH_IDS, TRADITIONS, TRADITION_IDS, UNITS, UNIT_IDS, BUILDING_IDS } from '../src/game/data.ts'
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
  assert.equal(TECHS.navigation.unlocks.split(',')[0], 'Plovoucí hráz', 'delší jméno má přednost: žádný „Velký plť“')
  assert.match(TECHS.shipbuilding.unlocks, /^Vorárna/, 'jméno jednotky se nepřepisuje uvnitř jiného slova')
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

test('zvířecí svět: tradice a jejich větve mají vlastní jména, která se s ničím nekryjí, a popisy bez lidských staveb', () => {
  const before = JSON.stringify([BRANCHES, TRADITIONS])
  const folk = JSON.parse(before) as [typeof BRANCHES, typeof TRADITIONS]
  applyWorld('beasts')
  for (const b of BRANCH_IDS) assert.notEqual(BRANCHES[b].name, folk[0][b].name, `větev ${b}`)
  for (const id of TRADITION_IDS) assert.notEqual(TRADITIONS[id].name, folk[1][id].name, `tradice ${id}`)
  const taken = [...Object.values(BUILDINGS), ...Object.values(TECHS), ...Object.values(UNITS)].map(x => x.name)
    .concat(Object.values(KIN).flatMap(k => [k!.trait, k!.way]), BRANCH_IDS.map(b => BRANCHES[b].name))
  const names = TRADITION_IDS.map(id => TRADITIONS[id].name)
  assert.equal(new Set(names).size, names.length)
  for (const n of names) assert.ok(!taken.includes(n), `jméno ${n} už nese něco jiného`)
  for (const id of TRADITION_IDS) assert.doesNotMatch(worldText(TRADITIONS[id].desc), /knihovn|observato|přístav(?!išt)|zlat|Lodě|Dělníci/, id)
  applyWorld('folk')
  assert.equal(JSON.stringify([BRANCHES, TRADITIONS]), before)
})

test('zvířecí svět: jména se navzájem nekryjí a převod výrazů žádné jméno nerozbije', async () => {
  const { setViewer } = await import('../src/game/world.ts')
  applyWorld('beasts')
  const groups: Record<string, string[]> = {
    jednotky: UNIT_IDS.map(id => UNITS[id].name), stavby: BUILDING_IDS.map(id => BUILDINGS[id].name).concat(Object.values(NATION_BUILDING).map(b => b!.name)),
    technologie: TECH_IDS.map(id => TECHS[id].name), tradice: TRADITION_IDS.map(id => TRADITIONS[id].name), větve: BRANCH_IDS.map(b => BRANCHES[b].name),
    povahy: Object.values(PERSONAS).map(x => x.name), vylepšení: Object.values(IMPROVEMENTS).map(x => x.name), věky: ERAS.map(e => e.name),
    vlastnosti: PLAYABLE.flatMap(n => [KIN[n]!.trait, KIN[n]!.way]),
  }
  const seen = new Map<string, string>()
  for (const [g, names] of Object.entries(groups)) for (const n of names) {
    assert.ok(!seen.has(n) || seen.get(n) === g, `„${n}“ je zároveň ${seen.get(n)} a ${g}`)
    seen.set(n, g)
  }
  for (const n of [...PLAYABLE, null]) {
    setViewer(n)
    for (const name of [...seen.keys(), ...UNIT_IDS.map(id => UNITS[id].name)]) assert.equal(worldText(name), name, `${n}: ${name}`)
  }
  // Věty z nápovědy a hlášek mluví zvířecími jmény a drží pád.
  setViewer('aur')
  assert.equal(worldText('Dělníci dokončili cestu. Vyberte dělníky, s dělníky to půjde.'), 'Hlodáči dokončili stezku. Vyberte hlodáče, s hlodáči to půjde.')
  assert.equal(worldText('Koně potřebují ohradu a železo důl – teprve pak můžete stavět jízdu.'), 'Kozli potřebují ohradu a křemen lom – teprve pak můžete stavět rychlé útočníky.')
  assert.equal(worldText('Kdo město dobude, získá chrám pro sebe. Hradby −5.'), 'Kdo hradiště dobude, získá sněm pro sebe. Palisády −5.')
  assert.equal(worldText('Most přes řeku přijde až se Stavitelstvím.'), 'Lávka přes řeku přijde až s Tesařstvím.')
  setViewer('sylv')
  assert.equal(worldText('Osadníci dorazili. Vyberte osadníky.'), 'Poutníci dorazili. Vyberte poutníky.')
  assert.doesNotMatch(Object.values(EUREKA).map(worldText).join(' '), /koně|farm|důl|doly|monument|přístav(?!išt)|tržišt|kasárn|knihovn|lodě|akademi|želez|akvadukt|chrám|univerzit|jízdní|observato|barbar|národ|zlat/)
  setViewer(null)
  applyWorld('folk')
  assert.equal(ERAS[1].name, 'Bronzový věk')
  assert.equal(worldText('Dělníci dokončili cestu.'), 'Dělníci dokončili cestu.')
})

test('zvířecí svět: převod textů je stálý, zachová značky a nenechá lidská jména staveb, lodí ani vojáků', async () => {
  const { setViewer, worldHtml } = await import('../src/game/world.ts')
  const { readFileSync, readdirSync } = await import('node:fs')
  // Všechny texty rozhraní a pravidel, jak stojí ve zdroji.
  const texts: string[] = []
  for (const dir of ['../src/ui/', '../src/game/', '../src/']) for (const f of readdirSync(new URL(dir, import.meta.url))) {
    if (!f.endsWith('.ts') || /^(data|world|mapgen)\.ts$/.test(f)) continue
    const src = readFileSync(new URL(dir + f, import.meta.url), 'utf8')
    for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) { const t = (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, '§'); if (/[á-ž]/.test(t) && !/[{}=]{2}|=>/.test(t)) texts.push(t) }
  }
  assert.ok(texts.length > 800)
  const human = /(?<!\p{L})(akvadukt|kanalizac|hradb|hradeb|knihovn|univerzit|akademi|tržišt|kasár|karavanseraj|amfiteátr|bašt|lučištn|kopiníc|kopiníkům|šermíř|jezdc|zbrojnoš|beranid|katapult|galér|triér|lod[ěí](?!\p{L})|člun[yůe]|barbar|obléhac|farm(?!á)|železo|kmenov)\p{L}*/iu
  applyWorld('beasts')
  for (const n of PLAYABLE) {
    setViewer(n)
    for (const t of texts) {
      const once = worldText(t)
      assert.equal(worldText(once), once, `${n}: druhý převod mění text`)
      // Jména druhů smějí znít podobně (Dlouhý člun), v běžném textu ale lidské slovo zůstat nesmí.
      assert.doesNotMatch(once, human, `${n}: ${once.slice(0, 120)}`)
    }
  }
  setViewer('morv')
  assert.equal(worldText('Kupec vyšel z města.'), 'Medonoš vyšel ze zimoviště.')
  assert.equal(worldHtml('<b data-tip="Hradby|Město" class="chrám">hradby 5</b>'), '<b data-tip="Palisády|Zimoviště" class="chrám">palisády 5</b>')
  setViewer(null)
  applyWorld('folk')
  assert.equal(worldHtml('<b data-tip="Hradby">hradby</b>'), '<b data-tip="Hradby">hradby</b>')
})
