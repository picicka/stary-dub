import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ERAS, EUREKA, IMPROVEMENTS, NATION_BUILDING, PERSONAS, BRANCHES, BRANCH_IDS, BUILDINGS, NATIONS, PLAYABLE, TECHS, TECH_IDS, TRADITIONS, TRADITION_IDS, UNITS, UNIT_IDS, BUILDING_IDS, unitFor } from '../src/game/data.ts'
import { readFileSync } from 'node:fs'
import { createGame, deserialize, serialize } from '../src/game/state.ts'
import { kinWay, worldText } from '../src/game/world.ts'

/** Slova z lidského světa Starého dubu, která v textech hry nemají co dělat. */
const HUMAN = /(?<!\p{L})(akvadukt|kanalizac|hradb|hradeb|knihovn|univerzit|akademi|tržišt|kasár|karavanseraj|amfiteátr|bašt|lučištn|kopiníc|kopiníkům|šermíř|jezdc|zbrojnoš|beranid|katapult|galér|triér|lod[ěí](?!\p{L})|člun[yůe]|barbar|obléhac|farm(?!á)|želez|kmenov|národ|zlat[oa](?!\p{L})|zlatem|chrám|monument|dělník|osadník|kupec(?!k)|kupce|zvěd)\p{L}*/iu

test('zvířecí svět: každý hratelný národ má svůj druh s vůdcem, městy a vlastním pravidlem', () => {
  for (const n of PLAYABLE) {
    const k = NATIONS[n]
    assert.ok(k.name && k.leader && k.cities.length >= 8 && k.way && k.wayDesc, n)
  }
  assert.equal(new Set(PLAYABLE.map(n => NATIONS[n].name)).size, PLAYABLE.length)
})

test('všechno má zvířecí jméno: žádná jednotka, stavba, technologie ani tradice nezůstala lidská', () => {
  assert.equal(NATIONS.sylv.name, 'Lišky')
  assert.equal(UNITS.warrior.name, 'Rváč')
  assert.equal(BUILDINGS.wonder.name, 'Velký sněm')
  const texts = [
    ...UNIT_IDS.flatMap(id => [UNITS[id].name, UNITS[id].desc]), ...BUILDING_IDS.flatMap(id => [BUILDINGS[id].name, BUILDINGS[id].desc]),
    ...TECH_IDS.flatMap(id => [TECHS[id].name, TECHS[id].unlocks]), ...TRADITION_IDS.flatMap(id => [TRADITIONS[id].name, TRADITIONS[id].desc]),
    ...BRANCH_IDS.flatMap(b => [BRANCHES[b].name, BRANCHES[b].desc]), ...PLAYABLE.flatMap(n => [NATIONS[n].name, NATIONS[n].traitDesc, NATIONS[n].lore]),
    ...Object.values(EUREKA), ...ERAS.map(e => e.name), ...Object.values(IMPROVEMENTS).flatMap(x => [x.name, x.verb]),
  ]
  for (const t of texts) assert.doesNotMatch(t, HUMAN, t)
  assert.ok(kinWay('aur'))
})

test('rody po svém: bez hráče zůstává text obecný, s hráčem mluví slovy jeho rodu a drží pád', async () => {
  const { setViewer } = await import('../src/game/world.ts')
  const text = 'Hrabáči dorazili do města. Vyberte hrabáče, s hrabáči to půjde; o stěhovavých nevíme, bez stěhovavých to nejde.'
  assert.equal(worldText(text), text)
  setViewer('thal')
  assert.equal(worldText(text), 'Rákosníci dorazili do kotviště. Vyberte rákosníky, s rákosníky to půjde; o přeplavcích nevíme, bez přeplavců to nejde.')
  // Předložka před jménem se řídí jménem rodu: „se stěhovavými“ → „s přeplavci“, u křečků „se spižírníky“.
  assert.equal(worldText('Začínáte se stěhovavými.'), 'Začínáte s přeplavci.')
  setViewer('zahi')
  assert.equal(worldText('Začínáte se stěhovavými, s hrabáči to půjde.'), 'Začínáte se spižírníky, se zrnaři to půjde.')
  setViewer('thal')
  // Uvnitř jiných slov se nic nemění.
  assert.equal(worldText('městečko Hrabáčov'), 'městečko Hrabáčov')
  setViewer(null)
})

test('nová i načtená hra mluví zvířecími jmény', () => {
  const b = createGame('sylv', 'normal', 'valley', undefined, 0, [], { nations: 3 })
  assert.equal(NATIONS[b.players[0].nation].name, 'Lišky')
  assert.ok(deserialize(serialize(b)))
  assert.equal(NATIONS.sylv.name, 'Lišky')
})

test('zvířecí svět: každý druh říká jednotkám po svém a po odchodu hráče se jména vrátí', async () => {
  const { setViewer, kinUnitName } = await import('../src/game/world.ts')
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
  // Cizí jméno, které je zároveň obecné (liščí Čenich, krysí Rváč), převod rodu, který se dívá, nepřepíše.
  setViewer('aur')
  const plainText = (t: string) => worldText(t).replace(/\u2060/g, '')
  assert.equal(plainText(`Na poli stojí ${kinUnitName('sylv', 'scout')} a ${kinUnitName('barb', 'warrior')}.`), 'Na poli stojí Čenich a Rváč.')
  assert.equal(plainText('Rváč a Čenich'), 'Pleskač a Potápěč', 'obecná jména v textu se dál převádějí')
  assert.equal(kinUnitName('aur', 'scout'), 'Potápěč', 'vlastní jméno beze značky')
  setViewer('tark')
  // Uvnitř jednoho druhu se žádné jméno neopakuje. Běžná jednotka, kterou rodu nahrazuje rodová, se nepočítá: rod ji nestaví a nese jméno rodové.
  for (const n of PLAYABLE) { setViewer(n); const names = UNIT_IDS.filter(id => unitFor(n, id) === id).map(id => UNITS[id].name); assert.equal(new Set(names).size, names.length, `${n}: ${names.filter((x, i) => names.indexOf(x) !== i).join(', ')}`) }
  setViewer(null)
  assert.equal(UNITS.scout.name, generic)
})

test('zvířecí svět: tradice a jejich větve mají vlastní jména, která se s ničím nekryjí, a popisy bez lidských staveb', () => {
  const taken = [...Object.values(BUILDINGS), ...Object.values(TECHS), ...Object.values(UNITS)].map(x => x.name)
    .concat(PLAYABLE.flatMap(n => [NATIONS[n].trait, NATIONS[n].way!]), BRANCH_IDS.map(b => BRANCHES[b].name))
  const names = TRADITION_IDS.map(id => TRADITIONS[id].name)
  assert.equal(new Set(names).size, names.length)
  for (const n of names) assert.ok(!taken.includes(n), `jméno ${n} už nese něco jiného`)
  for (const id of TRADITION_IDS) assert.doesNotMatch(worldText(TRADITIONS[id].desc), /knihovn|observato|přístav(?!išt)|zlat|Lodě|Dělníci/, id)
})

test('zvířecí svět: jména se navzájem nekryjí a převod výrazů žádné jméno nerozbije', async () => {
  const { setViewer } = await import('../src/game/world.ts')
  const groups: Record<string, string[]> = {
    jednotky: UNIT_IDS.map(id => UNITS[id].name), stavby: BUILDING_IDS.map(id => BUILDINGS[id].name).concat(Object.values(NATION_BUILDING).map(b => b!.name)),
    technologie: TECH_IDS.map(id => TECHS[id].name), tradice: TRADITION_IDS.map(id => TRADITIONS[id].name), větve: BRANCH_IDS.map(b => BRANCHES[b].name),
    povahy: Object.values(PERSONAS).map(x => x.name), vylepšení: Object.values(IMPROVEMENTS).map(x => x.name), věky: ERAS.map(e => e.name),
    vlastnosti: PLAYABLE.flatMap(n => [NATIONS[n].trait, NATIONS[n].way!]),
  }
  const seen = new Map<string, string>()
  for (const [g, names] of Object.entries(groups)) for (const n of names) {
    assert.ok(!seen.has(n) || seen.get(n) === g, `„${n}“ je zároveň ${seen.get(n)} a ${g}`)
    seen.set(n, g)
  }
  // Obecná jména jednotek rod záměrně převádí na svá; všechno ostatní a jména rodu musí zůstat, jak jsou.
  const generic = new Set(groups.jednotky)
  for (const n of [...PLAYABLE, null]) {
    setViewer(n)
    for (const name of [...[...seen.keys()].filter(x => !generic.has(x)), ...UNIT_IDS.map(id => UNITS[id].name)]) assert.equal(worldText(name), name, `${n}: ${name}`)
  }
  // Věty z nápovědy a hlášek mluví zvířecími jmény a drží pád.
  setViewer('aur')
  assert.equal(worldText('Hrabáči dokončili stezku. Vyberte hrabáče, s hrabáči to půjde.'), 'Hlodáči dokončili stezku. Vyberte hlodáče, s hlodáči to půjde.')
  assert.equal(worldText('Kdo město dobude, získá sněm pro sebe. Rváč a Kláda.'), 'Kdo hradiště dobude, získá sněm pro sebe. Pleskač a Podhryz.')
  setViewer('sylv')
  assert.equal(worldText('Stěhovaví dorazili. Vyberte stěhovavé, se stěhovavými to půjde.'), 'Poutníci dorazili. Vyberte poutníky, s poutníky to půjde.')
  setViewer(null)
})

test('žádný text ve zdroji nemluví slovy lidského světa a převod slov rodu je stálý a zachová značky', async () => {
  const { setViewer, worldHtml } = await import('../src/game/world.ts')
  const { readFileSync, readdirSync } = await import('node:fs')
  // Všechny texty rozhraní a pravidel, jak stojí ve zdroji.
  const texts: string[] = []
  for (const dir of ['../src/ui/', '../src/game/', '../src/']) for (const f of readdirSync(new URL(dir, import.meta.url))) {
    if (!f.endsWith('.ts') || f === 'world.ts') continue
    const src = readFileSync(new URL(dir + f, import.meta.url), 'utf8')
    for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) { const t = (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, '§'); if (/[á-ž]/.test(t) && /\s/.test(t) && !/[{}=]{2}|=>/.test(t)) texts.push(t) }
  }
  assert.ok(texts.length > 800)
  for (const t of texts) assert.doesNotMatch(t, HUMAN, t.slice(0, 120))
  for (const n of PLAYABLE) {
    setViewer(n)
    for (const t of texts) {
      const once = worldText(t)
      assert.equal(worldText(once), once, `${n}: druhý převod mění text`)
    }
  }
  setViewer('morv')
  assert.equal(worldText('Krosnář vyšel z města.'), 'Medonoš vyšel ze zimoviště.')
  assert.equal(worldHtml('<b data-tip="Kláda|Město" class="město">kláda 5</b>'), '<b data-tip="Bořič|Zimoviště" class="město">bořič 5</b>')
  setViewer(null)
})
