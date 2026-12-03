// Svět hry: lidské národy, nebo zvířecí říše (viz ZVIRATA.md).
// Zvířecí svět je převlek nad stejnými pravidly: každý druh je jeden z národů pod jiným jménem a s jiným příběhem.
// Jména a popisy jednotek, staveb, technologií, tradic a národů se při přepnutí světa vymění přímo v tabulkách z data.ts,
// takže je zbytek hry čte beze změny; pravidla se podle jmen nikdy neřídí. Světy se nemíchají – v jednu chvíli platí jeden.
import {
  BRANCHES, BUILDINGS, ERAS, EUREKA, ROAD, IMPROVEMENTS, NATIONS, NATION_BUILDING, RESOURCES, SCENARIOS, TECHS, TRADITIONS, UNITS, PERSONAS,
  type BranchId, type BuildingId, type ImprovementId, type NationId, type PersonaId, type ResourceId, type ScenarioId, type TechId, type TraditionId, type UnitId,
} from './data.ts'

export type World = 'folk' | 'beasts'
export const WORLDS: Record<World, { name: string; desc: string }> = {
  folk: { name: 'Národy', desc: 'Osm lidských národů se utká o Starý trůn.' },
  beasts: { name: 'Zvířata', desc: 'Lidé z kraje odešli. Osm zvířecích říší se pře o Starý dub uprostřed hvozdu – kdo pod ním svolá Velký sněm, tomu se ostatní podřídí.' },
}

/** Zvířecí druh: kterému národu odpovídá a jak se jmenuje. Barvy srsti jsou pro kresbu jednotek. */
interface Kin {
  name: string; adjective: string; leader: string; title: string; trait: string; traitDesc: string; lore: string; cities: string[]
  fur: number; furDark: number
  /** Pravidlo, kterým druh hraje jinak (text pro hráče; samo pravidlo je v rules.ts). */
  way: string; wayDesc: string
}
export const KIN: Partial<Record<NationId, Kin>> = {
  aur: {
    name: 'Bobři', adjective: 'bobří', leader: 'Hlodana Proutěná', title: 'Paní Velké hráze', fur: 0x8a5a36, furDark: 0x5f3a26,
    trait: 'Dar řeky', traitDesc: 'Pole u vody dávají +1 jídlo a jejich města potřebují k růstu o 15 % méně jídla.',
    way: 'Hráze', wayDesc: 'Záhon na poli u řeky je hráz a dává +2 jídlo navíc. Jejich jednotky plavou bez voru. Další sídla smějí zakládat jen u řeky nebo u vody.',
    lore: 'Stavitelé z říčních niv. Kde teče voda, tam je do zimy hráz, a kde je hráz, tam je do jara hrad.',
    cities: ['Velká Hráz', 'Proutí', 'Vrbina', 'Tůňka', 'Olšany', 'Rákosí', 'Mokřiny', 'Jez'],
  },
  khar: {
    name: 'Jezevci', adjective: 'jezevčí', leader: 'Brumír Pruhatý', title: 'Starosta Devíti nor', fur: 0x8a90a2, furDark: 0x3c4058,
    trait: 'Synové kopců', traitDesc: 'Pahorkatina nezpomaluje pohyb, lomy dávají +1 výrobu a v kopcích bojují o 15 % lépe.',
    way: 'Chodby', wayDesc: 'Sídla zakládají jen na pahorkatině nebo hned u ní. Mezi vlastními sídly do šesti polí se jednotka přesune podzemím za jediný tah.',
    lore: 'Zarputilí kopáči z pahorků. Co nevyhrabou ze skály, to si vezmou drápem – a pod zemí mají vždycky o jednu chodbu víc, než soused tuší.',
    cities: ['Devět Nor', 'Hlubina', 'Kořenov', 'Pahorek', 'Jílová', 'Temná Sluj', 'Štěrkov', 'Podmol'],
  },
  thal: {
    name: 'Vydry', adjective: 'vydří', leader: 'Mokřena Hbitá', title: 'Kněžna peřejí', fur: 0x8c6a4a, furDark: 0x5a4030,
    trait: 'Vládkyně vln', traitDesc: 'Začínají s Vorařstvím. Pobřežní vody dávají +1 zlato, vory mají +1 pohyb a rodí se zkušené. Nákup za žaludy je o 30 % levnější.',
    way: 'Voda je domov', wayDesc: 'Jejich pozemní jednotky plavou bez voru: vstup do vody je nezdrží a na vodě se brání jako na souši.',
    lore: 'Hravé a bystré kupkyně z peřejí. Kde jiní vidí konec cesty, ony skočí do vody – a svá sídla stavějí tam, kde ostatní neumějí ani stát.',
    cities: ['Peřeje', 'Tůně', 'Oblázkov', 'Rybná', 'Zátoka', 'Vírnice', 'Leknín', 'Brod'],
  },
  sylv: {
    name: 'Lišky', adjective: 'liščí', leader: 'Ryška Tichošlápka', title: 'Strážkyně Nočního hvozdu', fur: 0xd9692a, furDark: 0x8a3a1c,
    trait: 'Lesní stezky', traitDesc: 'Les nezpomaluje pohyb, lesní pole dávají +1 výrobu a v lese se brání o 25 % lépe.',
    way: 'Záloha', wayDesc: 'Liščí jednotku v lese soupeř nevidí, dokud s ní nesousedí. Útok vedený z lesa má +30 % síly.',
    lore: 'Lstivé lovkyně z Nočního hvozdu. Nikdy nevíš, kolik jich mezi stromy stojí – dokud nevyjdou všechny naráz.',
    cities: ['Noční Hvozd', 'Kapradí', 'Mechová', 'Doupě', 'Jeřabina', 'Trnka', 'Soumrak', 'Vřesov'],
  },
  tark: {
    name: 'Vlci', adjective: 'vlčí', leader: 'Šedohřbet Dlouhý krok', title: 'Vůdce Tisíce tlap', fur: 0x8f96aa, furDark: 0x4a5068,
    trait: 'Děti pláně', traitDesc: 'Rychlí útočníci mají +1 pohyb a ohrady dávají +1 jídlo.',
    way: 'Smečka', wayDesc: 'Každá sousední vlastní bojová jednotka přidává +15 % síly (nejvýš +45 %) a Kočovníci stojí polovinu. Sídla ale potřebují k růstu o čtvrtinu víc jídla.',
    lore: 'Běžci z nekonečných plání. Jeden vlk je stín, tři jsou hlídka a devět je konec tvého stáda.',
    cities: ['Tisíc Tlap', 'Vytí', 'Sněžná', 'Dlouhý Běh', 'Měsíčná', 'Kostrava', 'Vichrov', 'Stopa'],
  },
  zahi: {
    name: 'Křečci', adjective: 'křeččí', leader: 'Syslena Plné líce', title: 'Paní zásobáren', fur: 0xe2b77c, furDark: 0xb07f42,
    trait: 'Kupecké stezky', traitDesc: 'Suchá pole dávají +1 žalud a směna surovin vynáší o 1 žalud za tah víc.',
    way: 'Zásoby', wayDesc: 'Neutracené žaludy nesou každý tah 3 % (nejvýš 15) a nákup je o pětinu levnější. Jejich pole nejdou vyplenit, zato jednotky jsou o desetinu slabší.',
    lore: 'Kupci a hromadiči z obilných polí. V lících unesou víc, než bys čekal, a ve spižírnách mají vždy o zimu napřed.',
    cities: ['Plné Líce', 'Klasov', 'Zrnice', 'Spižírna', 'Strniště', 'Makovice', 'Plevy', 'Mezní'],
  },
  morv: {
    name: 'Medvědi', adjective: 'medvědí', leader: 'Brtník Kamenný hřbet', title: 'Strážce Bílé skály', fur: 0x6b4a32, furDark: 0x3e2520,
    trait: 'Kamenné základy', traitDesc: 'Stavby jsou o 15 % levnější, kámen dává +1 výrobu a města se brání o 25 % lépe.',
    way: 'Velikost a zimní spánek', wayDesc: 'Jednotky stojí o polovinu víc a mají o 40 % víc síly. Celou zimu prospí: sídla nevyrábějí a\u00a0jednotky neútočí, jen se brání; na vlastním území se doléčí a\u00a0sídla se brání o\u00a0polovinu lépe.',
    lore: 'Rozvážní obři z bílých skal. Nespěchají, a když usnou, je lepší je nebudit – kdo to zkusil, už to nikomu neřekl.',
    cities: ['Bílá Skála', 'Brloh', 'Medná', 'Sluj', 'Malinčí', 'Lososov', 'Hřbet', 'Stará Jeskyně'],
  },
  lume: {
    name: 'Sovy', adjective: 'soví', leader: 'Húlava Vědoucí', title: 'Opatrovnice Tisíce svitků', fur: 0xcdbfa6, furDark: 0x8a7a66,
    trait: 'Světlo poznání', traitDesc: 'Síně svitků a svatyně dávají +2 vědu a +1 kulturu. Heuréky jim zlevňují výzkum o 50 % místo 40 %.',
    way: 'Křídla', wayDesc: 'Soví jednotky přelétají řeky i vodu bez zdržení a vidí o pole dál; zblízka jsou o desetinu slabší.',
    lore: 'Učenkyně z dutých stromů. Věří, že říši neudrží dráp, ale paměť – a tak v noci zapisují všechno, co ve dne viděly.',
    cities: ['Tisíc Svitků', 'Dutina', 'Půlnoční', 'Tichá Věž', 'Soumračná', 'Pírkov', 'Sedmihvězd', 'Houkání'],
  },
  barb: { name: 'Krysáci', adjective: 'krysí', leader: '', title: '', fur: 0x5a5a66, furDark: 0x2c2c36, trait: '', traitDesc: '', way: '', wayDesc: '', lore: '', cities: [] },
  free: {
    // Veverky: rezavá srst, ať jsou k poznání vedle šedých krysáků.
    name: 'Svobodný kmen', adjective: 'svobodný', leader: '', title: '', fur: 0xd9772e, furDark: 0x9c4a1c, trait: '', traitDesc: '', way: '', wayDesc: '', lore: '',
    cities: ['Myší Důl', 'Ježkov', 'Oříškov', 'Hraboší', 'Plší Dutina', 'Rejskov', 'Sýkorčí', 'Veverčí Hnízdo'],
  },
}

type Names = [name: string, desc?: string]
const UNIT_B: Partial<Record<UnitId, Names>> = {
  settler: ['Stěhovaví', 'Založí nové město.'],
  trader: ['Krosnář', 'Dojde k jinému sídlu a založí obchodní stezku ze sídla, kde vznikl. Stezka pak každý tah vynáší žaludy.'],
  worker: ['Hrabáči', 'Vylepšují pole, stavějí stezky a opravují, co nepřítel vyplenil.'],
  scout: ['Čenich', 'Rychlý průzkumník, terén ho nezpomaluje.'],
  warrior: ['Rváč', 'Základní pěchota.'],
  spearman: ['Bodlinář', 'Pěchota s bodci, +50 % proti rychlým útočníkům.'],
  archer: ['Prakovník', 'Vrhá kameny na 2 pole, v boji zblízka slabý.'],
  crossbow: ['Vrhač žaludů', 'Těžký střelec: vrhá na 2 pole a prorazí i krunýř.'],
  horseman: ['Běžec', 'Rychlý útočník. Vyžaduje kozly.'],
  swordsman: ['Drápník', 'Těžká pěchota. Vyžaduje křemen. +25 % proti pěchotě s bodci.'],
  catapult: ['Vrhač šišek', 'Dobývá na dálku: trojnásobný účinek proti městům, proti jednotkám poloviční.'],
  chariot: ['Vozka', 'Rychlý střelecký povoz. Nepotřebuje kozly.'],
  axeman: ['Sekáč', 'Silnější než běžná těžká pěchota a nepotřebuje křemen. +25 % proti pěchotě s bodci.'],
  hoplite: ['Štítonoš', 'Odolná hradba štítů, +50 % proti rychlým útočníkům; spojení v šik či voj se brání o 25 % lépe.'],
  raider: ['Štvanec', 'Lehký útočník plání: levnější a silnější než běžný rychlý útočník. Vyžaduje kozly.'],
  camel: ['Lícní střelec', 'Střelec v běhu: rychlejší než běžný střelec, zblízka slabý.'],
  ballista: ['Vrhač kůlů', 'Dobývá na dálku s dostřelem 3 pole: trojnásobný účinek proti městům, proti jednotkám poloviční.'],
  templar: ['Strážce svitků', 'Stráž místo základní pěchoty: na vlastním území se brání o 25 % lépe.'],
  hunter: ['Stopař', 'Rychlý střelec s delším rozhledem.'],
  ram: ['Kláda', 'Do boje nejde a jezdí s pěchotou: smí stát na jednom poli s bojovou jednotkou, která ji kryje. Stojí-li hned u nepřátelského města, má vaše pěchota při útoku na to město +50 % síly, palisády od ní berou plnou ránu a vaše jednotky hned u města mají +50 % obrany.'],
  tower: ['Posed', 'Do boje nejde a jezdí s pěchotou: smí stát na jednom poli s bojovou jednotkou, která z něj vykukuje. Ta při útoku na sousední město přeleze palisády – rána jde rovnou na obránce a palisády městu nepřidají obranu. Proti odvetě i vrhům z palisád se navíc brání o 50 % lépe.'],
  manatarms: ['Pancéřník', 'Pěchota v plném krunýři, nejsilnější v boji zblízka. Vyžaduje křemen. +25 % proti pěchotě s bodci.'],
  knight: ['Kopiník na kozlu', 'Těžký rychlý útočník. Vyžaduje kozly.'],
  trebuchet: ['Velký prak', 'Těžké dobývání na dálku s dostřelem 3 pole: trojnásobný účinek proti městům, proti jednotkám poloviční.'],
  galley: ['Vor', 'Válečné plavidlo pro boj zblízka. Drží se pobřežních vod.'],
  trireme: ['Velký vor', 'Těžké plavidlo se střelci: vrhá na 2 pole, i na břeh a na města. Smí na hlubinu.'],
}
/**
 * Jména jednotek podle druhu: každé zvíře si říká po svém (čenich mají šelmy, sova má bystrozrak, bobr potápěče).
 * Co tu druh nemá, jmenuje se obecně (UNIT_B). Rod a číslo drží s obecným jménem, aby seděly věty, které hra skládá.
 */
const KIN_UNITS: Partial<Record<NationId, Partial<Record<UnitId, string>>>> = {
  // Bobři: voda, zuby, klády a hráze.
  aur: { settler: 'Hrázaři', worker: 'Hlodáči', trader: 'Nůšař', scout: 'Potápěč', warrior: 'Pleskač', spearman: 'Kůlař', archer: 'Vrhač třísek', crossbow: 'Vrhač polen', horseman: 'Peřejník', chariot: 'Dřevovoz', swordsman: 'Zubáč', manatarms: 'Kůrník', knight: 'Hrázný', catapult: 'Kácič', trebuchet: 'Stromolam', ram: 'Podhryz', galley: 'Plť', trireme: 'Plovoucí hráz' },
  // Jezevci: drápy, podzemí, umíněnost.
  khar: { settler: 'Hloubiči', worker: 'Kutáči', trader: 'Tlumokář', scout: 'Slídil', warrior: 'Drápáč', spearman: 'Trnáč', archer: 'Vrhač hrud', crossbow: 'Vrhač kamení', horseman: 'Dusal', swordsman: 'Drápník', axeman: 'Sekáč', manatarms: 'Krunýřník', knight: 'Pruhatec', catapult: 'Podkopník', trebuchet: 'Podkopmistr', ram: 'Rozrývač', galley: 'Necky', trireme: 'Koryto' },
  // Vydry: peřeje, oblázky, mušle.
  thal: { settler: 'Přeplavci', worker: 'Rákosníci', trader: 'Mušlař', scout: 'Proudař', warrior: 'Oblázkář', spearman: 'Trojzubec', hoplite: 'Mušlonoš', archer: 'Vrhač mušlí', crossbow: 'Harpunář', horseman: 'Kluzák', swordsman: 'Ostrozub', manatarms: 'Lasturník', knight: 'Vírník', catapult: 'Škeblomet', trebuchet: 'Přílivový prak', ram: 'Splavník', galley: 'Vodní hlídka', trireme: 'Proudová stráž' },
  // Lišky: psovité šelmy – čenich jim patří; lest a les.
  sylv: { settler: 'Poutníci', worker: 'Hrabáči', trader: 'Handlíř', scout: 'Čenich', warrior: 'Rafan', spearman: 'Ostnáč', archer: 'Prakovník', hunter: 'Stopař', crossbow: 'Vrhač žaludů', horseman: 'Úskočník', swordsman: 'Drápník', manatarms: 'Pancéřník', knight: 'Rudochvost', catapult: 'Šiškomet', trebuchet: 'Žhavomet', ram: 'Podpalovač', galley: 'Kánoe', trireme: 'Válečná kánoe' },
  // Vlci: smečka, tesáky, pláň.
  tark: { settler: 'Kočovníci', worker: 'Hrabáči', trader: 'Soumar', scout: 'Čenich', warrior: 'Tesák', spearman: 'Ostnohřbet', archer: 'Vrhač kostí', crossbow: 'Kostěný střelec', horseman: 'Štváč', raider: 'Štvanec', swordsman: 'Trhač', manatarms: 'Hřivnáč', knight: 'Stepní vichr', catapult: 'Kostěný prak', trebuchet: 'Lebkomet', ram: 'Kládonoš', galley: 'Kožený člun', trireme: 'Dlouhý člun' },
  // Křečci: líce, zrní, spižírny.
  zahi: { settler: 'Spižírníci', worker: 'Zrnaři', trader: 'Hokynář', scout: 'Čmuchal', warrior: 'Lícník', spearman: 'Osinář', archer: 'Zrnomet', camel: 'Lícní střelec', crossbow: 'Ořechomet', horseman: 'Kolař', swordsman: 'Hryzal', manatarms: 'Slupkáč', knight: 'Zlatolíc', catapult: 'Ořechový prak', trebuchet: 'Kaštanomet', ram: 'Válec', galley: 'Skořápka', trireme: 'Tykev' },
  // Medvědi: tlapy, med, skály.
  morv: { settler: 'Brtníci', worker: 'Kamenáři', trader: 'Medonoš', scout: 'Větřil', warrior: 'Tlapáč', spearman: 'Kůlonoš', archer: 'Balvanář', crossbow: 'Skalomet', horseman: 'Dupák', swordsman: 'Drtič', manatarms: 'Skalák', knight: 'Hromotluk', catapult: 'Balvanomet', ballista: 'Sosnomet', trebuchet: 'Horotřas', ram: 'Bořič', galley: 'Kmen', trireme: 'Dvojkmen' },
  // Sovy: oči, křídla, noc.
  lume: { settler: 'Hnízdiči', worker: 'Větvičkáři', trader: 'Brašnář', scout: 'Bystrozrak', warrior: 'Pařát', templar: 'Strážce svitků', spearman: 'Zobáč', archer: 'Brkostřel', crossbow: 'Noční střelec', horseman: 'Střemhlav', swordsman: 'Spár', manatarms: 'Výr', knight: 'Noční lovec', catapult: 'Kamenonoš', trebuchet: 'Hromonoš', ram: 'Klovač', galley: 'Letka', trireme: 'Noční letka' },
}
/** Jméno jednotky, jak jí říká daný druh (ve zvířecím světě; jinak platné jméno z tabulky). */
export function kinUnitName(nation: NationId, id: UnitId): string { return (current === 'beasts' ? KIN_UNITS[nation]?.[id] ?? UNIT_B[id]?.[0] : undefined) ?? UNITS[id].name }

const BUILDING_B: Partial<Record<BuildingId, Names>> = {
  monument: ['Totem'], granary: ['Zásobárna'], workshop: ['Hrabárna'], market: ['Trh pod lípou'], library: ['Síň svitků'], walls: ['Palisády', 'Palisády se 100 body, které berou rány místo obránců, a +40 % obrana města, dokud stojí.'],
  barracks: ['Cvičiště'], temple: ['Svatyně'], aqueduct: ['Strouha'], academy: ['Sovinec'], court: ['Sněmovní pařez'], harbor: ['Přístaviště'],
  bastion: ['Trnitý val', 'Dalších 100 bodů palisád a +25 % obrana města. Vyžaduje palisády.'], bank: ['Žaludnice'], wonder: ['Velký sněm', 'Div hvozdu. Kdo jej svolá první a udrží jeho město 15 tahů, vyhrává.'],
  caravanserai: ['Hospoda u stezky', '+3 žaludy, je-li město spojené stezkou nebo přístavištěm s hlavním městem. Rod smí mít o jednu obchodní stezku víc.'], armory: ['Zbrojná nora'], shipyard: ['Vorárna', 'Plavidla se tu stavějí o polovinu rychleji. Jen v pobřežním městě.'], guildhall: ['Řemeslné doupě'], university: ['Vysoká síň'],
  amphitheater: ['Zpěvná mýtina'], observatory: ['Hvězdná větev'], sewer: ['Odvodňovací stoka', 'Město smí růst přes 12 obyvatel. Vyžaduje strouhu.'],
}
const TECH_B: Partial<Record<TechId, [string, string]>> = {
  agriculture: ['Sběr semen', 'Záhony'], husbandry: ['Pastevectví', 'Ohrady (kozli, zvěř)'], mining: ['Hrabání', 'Lomy'], archery: ['Praky', 'Prakovník'],
  sailing: ['Vorařství', 'Vor, přístaviště, plavba'], pottery: ['Proutí a hlína', 'Zásobárna'], wheel: ['Trakař', 'Hrabárna, stezky'], bronze: ['Bodce', 'Bodlinář, kláda, mýcení lesa'],
  masonry: ['Kůly', 'Palisády'], forestry: ['Okus', 'Dřevárny'], writing: ['Znamení', 'Síň svitků'], fishing: ['Vrše', 'Loviště'],
  mysticism: ['Pověsti', 'Svatyně, slavnosti'], riding: ['Sedlání', 'Běžec'], iron: ['Kamenné ostří', 'Drápník'], tactics: ['Válečný šik', 'Cvičiště, šik'],
  construction: ['Tesařství', 'Strouha, lávky'], currency: ['Žaludová měna', 'Trh pod lípou, trhové vsi, směna, krosnář a obchodní stezky'], navigation: ['Hvězdná plavba', 'Velký vor, plavba přes hlubinu, flotila'],
  philosophy: ['Rozjímání', 'Sovinec'], commerce: ['Výměnný obchod', 'Hospoda u stezky, výnosnější vsi'], armory: ['Krunýře', 'Zbrojná nora, vrhač žaludů, voj'], math: ['Počty', 'Vrhač šišek'],
  irrigation: ['Stružky', 'Záhony u řeky +1 jídlo'], law: ['Zvykové právo', 'Sněmovní pařez'], shipbuilding: ['Stavba vorů', 'Vorárna, loďstvo'], education: ['Učení mláďat', 'Vysoká síň'],
  steel: ['Tvrzený krunýř', 'Pancéřník'], engineering: ['Zemní práce', 'Trnitý val, stoka'], guilds: ['Řemeslné tlupy', 'Řemeslné doupě'], architecture: ['Klenby z kořenů', 'Zpěvná mýtina'],
  astronomy: ['Hvězdopravectví', 'Hvězdná větev'], chivalry: ['Čest hvozdu', 'Kopiník na kozlu'], siegecraft: ['Dobývání', 'Velký prak'], banking: ['Úvěr', 'Žaludnice'],
  calendar: ['Kalendář hvozdu', 'Div: Velký sněm'], empire: ['Správa hvozdu', '+1 žalud ve městech, opakovaně'],
}
const RESOURCE_B: Partial<Record<ResourceId, string>> = { horses: 'Kozli', iron: 'Křemen', gold: 'Doubrava', wheat: 'Obilí', stone: 'Kámen', fish: 'Ryby', deer: 'Zvěř' }
const IMPROVEMENT_B: Partial<Record<ImprovementId, [string, string]>> = { farm: ['Záhon', 'Založit záhon'], mine: ['Lom', 'Vyhrabat lom'], village: ['Trhová ves', 'Založit trhovou ves'], lumber: ['Dřevárna', 'Postavit dřevárnu'] }
const NATION_BUILDING_B: Partial<Record<NationId, Names>> = {
  aur: ['Bobří hrad'], khar: ['Kutací sluj'], thal: ['Maják na kůlech'], sylv: ['Posvátný háj'], tark: ['Vůdcovo doupě', 'Nové jednotky jsou veteráni (+15 % síla) a rychlí útočníci tu stojí o čtvrtinu méně.'], zahi: ['Velká spižírna'], morv: ['Kamenná strouha'], lume: ['Svitkovna'],
}
/**
 * Tradice po zvířecku. Větve jsou čtyři věci, o které se rod opírá: dráp, hrouda, paměť a stezka s proudem.
 * Jména se nekryjí s vlastnostmi druhů, stavbami ani technologiemi; popisy mluví zvířecími jmény staveb.
 * Slova „tradice“ a „kultura“ zůstávají – jsou to pojmy pravidel jako věda nebo výroba.
 */
const BRANCH_B: Record<BranchId, Names> = {
  war: ['Dráp', 'Obrana měst, útok a kořist.'],
  land: ['Hrouda', 'Jídlo, výroba, práce na polích a nová města.'],
  lore: ['Paměť', 'Věda, kultura a hranice.'],
  trade: ['Stezka a proud', 'Žaludy, vsi, plavidla a rybolov.'],
}
const TRADITION_B: Record<TraditionId, [string, string]> = {
  militia: ['Stráž prahu', 'Každé město hned dostane pěší posádku zdarma a nová města ji dostanou při založení. +15 % k obraně všech měst.'],
  warrior: ['Zákon tesáku', 'Pozemní vojsko má +1 pohyb a +10 % síly při útoku. Vojenské jednotky stojí o 15 % méně výroby a nové začínají s 5 zkušenostmi.'],
  raiders: ['Právo kořisti', 'Plenění přináší dvojnásobek žaludů a plenící jednotce vyléčí 15 životů.'],
  campaign: ['Lízání ran', 'Odpočívající jednotky se mimo vlastní území léčí o 10 životů za tah rychleji.'],
  stores: ['Plné komory', '+1 jídlo v každém městě.'],
  settlers: ['Početné vrhy', 'Nově založená města začínají se 2 obyvateli.'],
  builders: ['Pilné tlapky', 'Každá práce na poli je hotová o tah dřív.'],
  craft: ['Dílny pod kořeny', '+1 výroba v každém městě.'],
  scribes: ['Škola znamení', '+1 věda v každém městě, se síní svitků +2.'],
  feasts: ['Zpěvy za úplňku', '+2 kultura v každém městě – další tradice i hranice přijdou dřív.'],
  chroniclers: ['Pachové značky', 'Další pole stojí města o čtvrtinu kultury méně.'],
  stargazers: ['Počtáři hvězd', '+1 věda v každém městě, s hvězdnou větví +3.'],
  trade: ['Žaludové stezky', '+2 žaludy v každém městě.'],
  merchants: ['Kramáři', 'Každá trhová ves dává +1 žalud.'],
  sea: ['Znalost proudů', 'Plavidla i jednotky na vodě mají +1 pohyb.'],
  fishers: ['Vršaři', 'Loviště dávají +1 jídlo a přístaviště +1 žalud.'],
}
/** Věky bez bronzu, železa a rytířů: jmenují se po tom, co zvířata v té době umějí. */
const ERA_B = ['Věk úsvitu', 'Věk bodců', 'Věk ostří', 'Věk sněmů', 'Věk krunýřů']
/** Úkoly k heurékám zvířecími jmény (pravidlo je stejné, viz EUREKA v data.ts). */
const EUREKA_B: Partial<Record<TechId, string>> = {
  husbandry: 'Mějte na svém území kozly nebo zvěř.', pottery: 'Založte záhon.', bronze: 'Vypalte krysí brloh.', masonry: 'Vyhrabejte lom.',
  writing: 'Potkejte jiný rod.', mysticism: 'Postavte totem.', iron: 'Vyhrabejte dva lomy.', currency: 'Nastřádejte 100 žaludů.',
  navigation: 'Postavte přístaviště.', commerce: 'Postavte trh pod lípou.', armory: 'Postavte cvičiště.', math: 'Mějte síň svitků ve dvou městech.',
  irrigation: 'Mějte tři záhony.', shipbuilding: 'Mějte dvě plavidla.', education: 'Postavte sovinec.', steel: 'Mějte lom na křemeni.',
  engineering: 'Postavte strouhu.', architecture: 'Mějte svatyni ve dvou městech.', astronomy: 'Postavte vysokou síň.', chivalry: 'Mějte dva rychlé útočníky.',
  siegecraft: 'Mějte dva dobývací stroje.', banking: 'Nastřádejte 300 žaludů.', calendar: 'Postavte hvězdnou větev.',
}
const PERSONA_B: Partial<Record<PersonaId, string>> = { aggressive: 'Výbojný', builder: 'Stavitel', expansionist: 'Rozpínavý', scholar: 'Učenec', opportunist: 'Vypočítavý', defender: 'Obránce' }
const SCENARIO_B: Partial<Record<ScenarioId, { name: string; desc: string; intro: string; over: string; ruinsWhere: string }>> = {
  valley: { name: 'Údolí Starého dubu', desc: 'Ručně navržená mapa: jeden kraj, úrodné kouty oddělené horami s průsmyky a opuštěná lidská ves uprostřed.', intro: 'přivádí svůj rod do jednoho z úrodných koutů údolí. Za horami se ale usazují další rody se stejným cílem.', over: 'Nad Údolím Starého dubu', ruinsWhere: 'uprostřed údolí' },
  throne: { name: 'Dubová tvrz', desc: 'Uprostřed údolí stojí pod Starým dubem opevněná tvrz se strážci, kteří nikomu neslouží. Kdo ji dobude a udrží 15 tahů, svolá Velký sněm.', intro: 'přichází do údolí, kterému dosud vládne tvrz pod Starým dubem. Její palisáda je vysoká a strážci nikoho nepustí – zatím.', over: 'Nad Dubovou tvrzí', ruinsWhere: 'uprostřed údolí' },
}

/**
 * Výrazy z pravidel a rozhraní, které ve zvířecím světě znějí jinak. Náhrady drží rod i životnost původního slova
 * (barbaři → krysáci, chrám → sněm, město → … zůstává), aby seděly přísudky ve větách, které hra skládá.
 */
const TERMS: [RegExp, string][] = ([
  // Celá spojení, u kterých by záměna slovo po slovu rozbila rod, pád nebo předložku; jdou první.
  ['Stará říše padla a její trůn osiřel', 'Lidé z kraje odešli a Starý dub osiřel'], ['Stará říše se rozpadla a její trůn osiřel', 'Lidé z kraje odešli a Starý dub osiřel'],
  ['osiřel trůn staré říše', 'osiřel Starý dub'], ['jinému trůnu', 'jinému rodu'], ['nejslavnější říše', 'nejslavnější rod'],
  ['V ruinách Starého trůnu', 'V troskách lidské vsi'],
  ['Trůnní město: dobuďte Starý trůn', 'Dubová tvrz: dobuďte ji'], ['Trůnní město', 'Dubová tvrz'], ['Trůnního města', 'Dubové tvrze'],
  ['váš lid', 'váš rod'], ['Váš lid', 'Váš rod'], ['vašem lidu', 'vašem rodu'],
  ['rozvoj říše', 'rozvoj rodu'], ['Rozšiřujte říši', 'Rozšiřujte území'], ['Správu říše', 'Správu hvozdu'], ['Správa říše', 'Správa hvozdu'],
  ['Národní jednotka', 'Rodová jednotka'], ['národní jednotku', 'rodovou jednotku'], ['Národní stavba', 'Rodová stavba'], ['národní stavbu', 'rodovou stavbu'], ['Národní stavby', 'Rodové stavby'], ['Národní obdoby', 'Rodové obdoby'],
  ['Národů:', 'Rodů:'],
  ['Kmenová vesnice vás přijala', 'Poustevníci vás přijali'], ['Kmenová vesnice', 'Poustevna'], ['kmenová vesnice', 'poustevna'],
  ['ve zlatě', 'v žaludech'], ['1 zlato', '1 žalud'],
  ['Stát lze i dobýt', 'Kmen lze i dobýt'], ['Dobytý stát', 'Dobytý kmen'], ['ostatní státy', 'ostatní kmeny'], ['Ostatní státy', 'Ostatní kmeny'], ['zaměření státu', 'zaměření kmene'], ['služeb státu', 'služeb kmene'],
  ['Darovat státu', 'Darovat kmeni'], ['bez ní se stát vzbouří', 'bez ní se kmen vzbouří'], ['stát vám úkoly nezadává', 'kmen vám úkoly nezadává'], ['a stát se bude', 'a kmen se bude'], ['Kdo stát dobude', 'Kdo kmen dobude'], ['ale stát tu nevznikne', 'ale kmen tu nevznikne'],
  ['jezdce a šermíře', 'rychlé útočníky a těžkou pěchotu'], ['jezdci a šermíři', 'rychlí útočníci a těžká pěchota'], ['jezdců či šermířů', 'rychlých útočníků či těžké pěchoty'], ['jízdu a šermíře', 'rychlé útočníky a těžkou pěchotu'],
  ['Šermíři, sekerníci a zbrojnoši mají', 'Těžká pěchota má'], ['Kopiníci mají', 'Pěchota s bodci má'], ['kopiníkům', 'pěchotě s bodci'], ['Lučištníci', 'Střelci'], ['zvědy', 'průzkumníky'],
  ['polí, dolů, pil a dílny', 'polí, lomů, dřeváren a hrabárny'], ['knihovna, univerzita a akademie', 'síň svitků, vysoká síň a sovinec'],
  ['Hradby a Bašty', 'Palisády a Trnitý val'], ['bašty', 'trnitý val'], ['za každý Karavanseraj', 'za každou Hospodu u stezky'], ['Karavanseraj', 'Hospoda u stezky'],
  ['dvě stejné lodě se mohou', 'dvě stejná plavidla se mohou'], ['Lodě se spojují stejně', 'Plavidla se spojují stejně'], ['proti lodím a člunům', 'proti plavidlům a vorům'], ['nejvýš tři lodě', 'nejvýš tři plavidla'], ['nepřátelské lodě', 'nepřátelská plavidla'],
  ['a později triéry, které střílejí', 'a později těžká plavidla, která střílejí'], ['galéry', 'lehká plavidla'], ['triéry', 'těžká plavidla'], ['galérou', 'lehkým plavidlem'],
  ['Na člunech', 'Na vorech'], ['čluny', 'vory'], ['člunům', 'vorům'],
  ['Lodě', 'Plavidla'], ['lodě', 'plavidla'], ['lodí', 'plavidel'], ['lodím', 'plavidlům'], ['loděmi', 'plavidly'], ['Loď', 'Plavidlo'],
  ['Barbar', 'Krysák'], ['barbar', 'krysák'],
  ['Obléhací stroj', 'Dobývací stroj'], ['obléhací stroj', 'dobývací stroj'], ['Jízda', 'Rychlí útočníci'], ['jízda má', 'rychlí útočníci mají'],
  ['objevu Válečnictví', 'objevu Válečného šiku'], ['se Zbrojířstvím', 's Krunýři'], ['objevu Měny', 'objevu Žaludové měny'],
  ['Slunečního chrámu', 'Velkého sněmu'], ['Slunečnímu chrámu', 'Velkému sněmu'], ['Slunečním chrámem', 'Velkým sněmem'], ['Slunečním chrámu', 'Velkém sněmu'], ['Sluneční chrám', 'Velký sněm'],
  ['Sluneční kalendář', 'Kalendář hvozdu'], ['Starého trůnu', 'Starého dubu'], ['Starý trůn', 'Starý dub'], ['Staré říše', 'Starého hvozdu'], ['staré říše', 'starého hvozdu'], ['Stará říše', 'Starý hvozd'],
  ['Barbaři', 'Krysáci'], ['barbaři', 'krysáci'], ['barbarů', 'krysáků'], ['barbarům', 'krysákům'], ['barbary', 'krysáky'], ['barbarech', 'krysácích'],
  ['Barbarský tábor', 'Krysí brloh'], ['barbarský tábor', 'krysí brloh'], ['barbarského tábora', 'krysího brlohu'], ['barbarské tábory', 'krysí brlohy'], ['barbarských táborů', 'krysích brlohů'], ['barbarském táboře', 'krysím brlohu'], ['tábor', 'brloh'], ['tábora', 'brlohu'], ['tábory', 'brlohy'], ['barbarský', 'krysí'], ['barbarská', 'krysí'], ['barbarské', 'krysí'],
  ['zvěd a lodě', 'zvěd a plavidla'], ['(?<![Kk]rysí )piráti', 'krysí piráti'], ['Piráti', 'Krysí piráti'],
  ['Podrobený stát', 'Podrobený kmen'], ['podrobený stát', 'podrobený kmen'], ['podrobeného státu', 'podrobeného kmene'], ['podrobenému státu', 'podrobenému kmeni'],
  ['Městský stát', 'Svobodný kmen'], ['městský stát', 'svobodný kmen'], ['městského státu', 'svobodného kmene'], ['městskému státu', 'svobodnému kmeni'], ['městským státem', 'svobodným kmenem'], ['městské státy', 'svobodné kmeny'], ['městských států', 'svobodných kmenů'], ['Městské státy', 'Svobodné kmeny'],
  ['ruiny Starého dubu', 'trosky lidské vsi'], ['Ruiny Starého dubu', 'Trosky lidské vsi'], ['ruiny', 'trosky'], ['Ruiny', 'Trosky'], ['ruin', 'trosek'],
  ['národy', 'rody'], ['Národy', 'Rody'], ['národů', 'rodů'], ['národům', 'rodům'], ['národech', 'rodech'], ['národem', 'rodem'], ['národu', 'rodu'], ['národa', 'rodu'], ['národ', 'rod'], ['Národ', 'Rod'],
  ['monumenty a chrámy', 'totemy a svatyně'], ['monument, chrám', 'totem, svatyně'], ['Knihovny a chrámy', 'Síně svitků a svatyně'], ['knihovny, univerzity a akademie', 'síně svitků, vysoké síně a sovince'], ['knihovny a akademie', 'síně svitků a sovince'],
  // Samotný „chrám“ je v textech vždy Sluneční chrám, tedy sněm.
  ['s chrámem', 'se sněmem'], ['Chrám', 'Sněm'], ['chrámem', 'sněmem'], ['chrámu', 'sněmu'], ['chrám', 'sněm'], ['monument', 'totem'], ['tržiště', 'trh pod lípou'],
  ['Hradby', 'Palisády'], ['hradby', 'palisády'], ['hradbami', 'palisádami'], ['hradeb', 'palisád'],
  ['Koně a železo můžete', 'Kozly a křemen můžete'], ['Koně a železo je nutné', 'Kozly a křemen je nutné'], ['Koně', 'Kozli'], ['koně', 'kozli'],
  ['Železo', 'Křemen'], ['železo', 'křemen'], ['železa', 'křemene'], ['železem', 'křemenem'],
  ['Obléhací stroje', 'Dobývací stroje'], ['obléhací stroje', 'dobývací stroje'], ['obléhacích strojů', 'dobývacích strojů'], ['jízdní jednotky', 'rychlí útočníci'],
  ['jízda', 'rychlí útočníci'], ['jízdu', 'rychlé útočníky'], ['jízdě', 'rychlým útočníkům'],
  ['dolem', 'lomem'], ['důl', 'lom'], ['doly', 'lomy'], ['se hloubí', 'se hrabou'],
  ['Farma', 'Záhon'], ['farma', 'záhon'], ['farmu', 'záhon'], ['farmy', 'záhony'], ['farmou', 'záhonem'], ['farmám', 'záhonům'],
  ['pila', 'dřevárna'], ['pily', 'dřevárny'], ['pilou', 'dřevárnou'],
  ['přístavem na přístav', 'přístavištěm na přístaviště'], ['Přístav', 'Přístaviště'], ['přístav', 'přístaviště'], ['přístavem', 'přístavištěm'],
  ['akvaduktem', 'strouhou'], ['akvaduktu', 'strouhy'], ['akvadukt', 'strouhu'], ['kanalizací', 'stokou'], ['kanalizaci', 'stoku'], ['kanalizace', 'stoky'],
  ['most, který', 'lávka, která'], ['mostem, který', 'lávkou, kterou'], ['mostem', 'lávkou'], ['Most', 'Lávka'], ['most', 'lávka'],
  ['z cesty', 'ze stezky'], ['z cest', 'ze stezek'], ['Cesta', 'Stezka'], ['cesta', 'stezka'], ['Cesty', 'Stezky'], ['cesty', 'stezky'], ['cestu', 'stezku'], ['cestě', 'stezce'], ['cestou', 'stezkou'], ['cest', 'stezek'],
  // Technologie jmenované přímo v nápovědě.
  ['se Stavitelstvím', 's Tesařstvím'], ['Stavitelství', 'Tesařství'], ['s Navigací', 's Hvězdnou plavbou'], ['Navigaci', 'Hvězdnou plavbu'], ['Navigace', 'Hvězdná plavba'],
  ['Plavbou', 'Vorařstvím'], ['Plavb[auy]', 'Vorařství'], ['Loďařství', 'Stavba vorů'], ['se Zavlažováním', 'se Stružkami'], ['Zavlažování přidá', 'Stružky přidají'],
  ['s Kupectvím', 's Výměnným obchodem'], ['objevu Kupectví', 'objevu Výměnného obchodu'], ['objevu Kola', 'objevu Trakaře'], ['objevu Bronzu', 'objevu Bodců'], ['Bronz', 'Bodce'], ['Matematika', 'Počty'],
  ['kámen a zlato zvyšují', 'kámen a doubrava zvyšují'], ['\\+1 zlato', '+1 žalud'],
  ['zlata', 'žaludů'], ['zlato', 'žaludy'], ['Zlato', 'Žaludy'], ['zlatem', 'žaludy'],
// Mezera ve výrazu platí i pro pevnou mezeru, kterou má část textů přímo ve zdroji.
] as [string, string][]).map(([a, b]) => [new RegExp(`(?<![\\p{L}])${a.replace(/ /g, '[ \u00a0]')}(?![\\p{L}])`, 'gu'), b])

/**
 * Jak druh říká svému sídlu. Všechna slova jsou středního rodu jako „město“ a mají stejný tvar ve 2. pádě jednotného
 * a v 1. pádě množného čísla, takže ve větách, které hra skládá, sedí přídavná jména i slovesa.
 * Tvary: [1. j., 2. j., 3. j., 6. j., 7. j., 2. mn., 3. mn., 6. mn., 7. mn.].
 */
const iste = (s: string): string[] => [`${s}iště`, `${s}iště`, `${s}išti`, `${s}išti`, `${s}ištěm`, `${s}išť`, `${s}ištím`, `${s}ištích`, `${s}išti`]
const eni = (s: string): string[] => [`${s}ení`, `${s}ení`, `${s}ení`, `${s}ení`, `${s}ením`, `${s}ení`, `${s}ením`, `${s}eních`, `${s}eními`]
export const CITY_WORD: Partial<Record<NationId, string[]>> = {
  aur: iste('hrad'), khar: eni('sklep'), thal: iste('kotv'), sylv: iste('noř'), tark: eni('lež'), zahi: iste('sklad'), morv: iste('zimov'),
  lume: ['hnízdo', 'hnízda', 'hnízdu', 'hnízdě', 'hnízdem', 'hnízd', 'hnízdům', 'hnízdech', 'hnízdy'],
  barb: iste('smet'), free: ['sídlo', 'sídla', 'sídlu', 'sídle', 'sídlem', 'sídel', 'sídlům', 'sídlech', 'sídly'],
}
const CITY_FORMS = ['město', 'města', 'městu', 'městě', 'městem', 'měst', 'městům', 'městech', 'městy']
let cityTerms: [RegExp, string][] = []
// Lidská jména jednotek, jak je píše nápověda a hlášky (tabulka je při načtení modulu ještě lidská).
const FOLK_UNITS = Object.fromEntries(Object.entries(UNITS).map(([id, u]) => [id, u.name])) as Record<UnitId, string>
let unitTerms: [RegExp, string][] = []
/** Pády množného jména tlupy (Hrabáči, Poutníci, Přeplavci, Stěhovaví): [1., 4., 2., 3., 6., 7.]. */
function herd(n: string): string[] {
  const cut = (k: number) => n.slice(0, -k)
  if (n.endsWith('aví')) return [n, `${cut(1)}é`, `${cut(1)}ých`, `${cut(1)}ým`, `${cut(1)}ých`, `${cut(1)}ými`]
  if (n.endsWith('íci')) return [n, `${cut(2)}ky`, `${cut(2)}ků`, `${cut(2)}kům`, n + 'ch', `${cut(2)}ky`]
  return [n, `${cut(1)}e`, `${cut(1)}ů`, `${cut(1)}ům`, `${cut(1)}ích`, n]
}
/** Jména jednotek v běžícím textu: první pád podle tabulky, dělníci a osadníci ve všech pádech. */
function buildUnitTerms(): void {
  unitTerms = []
  textCache.clear()
  if (current !== 'beasts') return
  const low = (x: string) => x[0].toLowerCase() + x.slice(1)
  // Lidské jméno, které je součástí některého zvířecího (Kopiník na kozlu, Noční lovec), se nepřevádí – rozbilo by ho.
  const names = [...Object.values(UNITS), ...Object.values(BUILDINGS), ...Object.values(TECHS)].map(x => x.name).concat(Object.values(KIN_UNITS).flatMap(k => Object.values(k ?? {})), Object.values(UNIT_B).map(n => n[0]))
  const add = (from: string, to: string) => {
    if (from === to) return
    const re = new RegExp(`(?<![\\p{L}])${from}(?![\\p{L}])`, 'gu')
    if (!names.some(n => n.search(re) >= 0)) unitTerms.push([re, to])
  }
  for (const [id, stem] of [['worker', 'ělní'], ['settler', 'sadní']] as [UnitId, string][]) {
    const h = herd(UNITS[id].name), f = FOLK_UNITS[id][0]
    for (const [first, w] of [[f, h], [low(f), h.map(low)]] as [string, string[]][]) {
      add(`s ${first}${stem}ky`, `s ${w[5]}`)
      for (const [end, k] of [['ci', 0], ['ky', 1], ['ků', 2], ['kům', 3], ['cích', 4]] as [string, number][]) add(`${first}${stem}${end}`, w[k])
    }
  }
  // Ostatní pády se neskloňují (jména druhů jsou příliš různá), jméno se přistaví ke slovu „jednotka“.
  add('válečníkem a zvědem', `jednotkami ${UNITS.warrior.name} a ${UNITS.scout.name}`); add('Zvědovi', `Jednotce ${UNITS.scout.name}`)
  add('beranidlem', `jednotkou ${UNITS.ram.name}`); add('beranidla', `jednotky ${UNITS.ram.name}`)
  add('obléhací věže', `jednotky ${UNITS.tower.name}`); add('obléhací věží', `jednotkou ${UNITS.tower.name}`); add('beranidlu', `jednotce ${UNITS.ram.name}`)
  add('katapulty', `jednotky ${UNITS.catapult.name}`)
  for (const id of Object.keys(UNITS) as UnitId[]) { add(FOLK_UNITS[id], UNITS[id].name); add(low(FOLK_UNITS[id]), low(UNITS[id].name)) }
}
const viewSaved: (() => void)[] = []
let viewer: NationId | null = null
/** Čí slovo pro sídlo se má v textech používat (druh hráče, který se dívá). */
export function setViewer(nation: NationId | null): void {
  if (nation === viewer) return
  viewer = nation
  // Jména jednotek po svém: nejdřív zpět obecná, pak jména druhu; s nimi i texty „co technologie odemyká“.
  while (viewSaved.length) viewSaved.pop()!()
  const own = current === 'beasts' && nation ? KIN_UNITS[nation] : undefined
  if (own) {
    const low = (x: string) => x[0].toLowerCase() + x.slice(1)
    // Texty „co technologie odemyká“ se převádějí naráz a po celých slovech, od nejdelšího jména:
    // „Velký vor“ se tak nezmění ve „Velký plť“ a „Vorárna“ zůstane vorárnou.
    const map = new Map<string, string>()
    for (const [id, name] of Object.entries(own) as [UnitId, string][]) {
      const old = UNITS[id].name
      if (old === name) continue
      UNITS[id].name = name
      viewSaved.push(() => { UNITS[id].name = old })
      map.set(old, name); map.set(low(old), low(name))
    }
    if (map.size) {
      const re = new RegExp(`(?<![\\p{L}])(${[...map.keys()].sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`, 'gu')
      for (const tid of Object.keys(TECHS) as TechId[]) {
        const u = TECHS[tid].unlocks
        const nu = u.replace(re, m => map.get(m)!)
        if (nu !== u) { TECHS[tid].unlocks = nu; viewSaved.push(() => { TECHS[tid].unlocks = u }) }
      }
    }
  }
  buildUnitTerms()
  const w = nation ? CITY_WORD[nation] : undefined
  cityTerms = []
  textCache.clear()
  if (!w) return
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1)
  // Od nejdelšího tvaru, ať „městech“ nezůstane napůl; předložka „ve městě“ se řídí novým slovem.
  const order = CITY_FORMS.map((f, i) => [f, w[i]] as [string, string]).sort((a, b) => b[0].length - a[0].length)
  const ve = /^(s[^aeiouyáéíóúůý]|z[^aeiouyáéíóúůý]|v|f|hn)/.test(w[3]) ? 've' : 'v'
  cityTerms.push([/(?<![\p{L}])ve městě(?![\p{L}])/gu, `${ve} ${w[3]}`], [/(?<![\p{L}])Ve městě(?![\p{L}])/gu, `${cap(ve)} ${w[3]}`])
  // Vokalizace předložek: „z zimoviště“ → „ze zimoviště“, „s sklady“ → „se sklady“.
  for (const [prep, re] of [['z', /^[zsšž]/], ['s', /^[szšž]/], ['k', /^[k]/]] as [string, RegExp][]) for (const [f, to] of order) {
    if (!re.test(to)) continue
    const full = prep === 'k' ? 'ke' : `${prep}e`
    cityTerms.push([new RegExp(`(?<![\\p{L}])${prep}[ \u00a0]${f}(?![\\p{L}])`, 'gu'), `${full} ${to}`], [new RegExp(`(?<![\\p{L}])${prep.toUpperCase()}[ \u00a0]${f}(?![\\p{L}])`, 'gu'), `${cap(full)} ${to}`])
  }
  for (const [f, to] of order) cityTerms.push([new RegExp(`(?<![\\p{L}])${f}(?![\\p{L}])`, 'gu'), to], [new RegExp(`(?<![\\p{L}])${cap(f)}(?![\\p{L}])`, 'gu'), cap(to)])
}

/** Druh hráče, jehož očima se texty a ikony ukazují (jen ve zvířecím světě). */
export const currentViewer = (): NationId | null => (current === 'beasts' ? viewer : null)

let current: World = 'folk'
export const currentWorld = (): World => current

// Převedené texty: rozhraní se překresluje často a pořád stejnými větami. Zahodí se při změně světa nebo hráče.
const textCache = new Map<string, string>()

/** Text z pravidel či rozhraní ve znění platného světa (v lidském beze změny). Opakovaný převod už nic nemění. */
export function worldText(text: string): string {
  if (current !== 'beasts') return text
  const known = textCache.get(text)
  if (known !== undefined) return known
  if (textCache.size > 4000) textCache.clear()
  const out = convert(text)
  textCache.set(text, out)
  return out
}

/** Hotové HTML rozhraní ve znění platného světa: převede texty mezi značkami a bublinové nápovědy, značky nechá být. */
export function worldHtml(html: string): string {
  if (current !== 'beasts') return html
  return html.replace(/<[^>]*>|[^<]+/g, part => (part[0] !== '<' ? worldText(part)
    : part.replace(/(\s(?:data-tip|title|alt|placeholder)=")([^"]*)/g, (_, attr: string, val: string) => attr + worldText(val))))
}

function convert(text: string): string {
  for (const [re, to] of TERMS) text = text.replace(re, to)
  for (const [re, to] of unitTerms) text = text.replace(re, to)
  for (const [re, to] of cityTerms) text = text.replace(re, to)
  return text
}

/** Pravidlo, kterým druh hraje jinak (jen ve zvířecím světě). */
export function kinWay(nation: NationId): { name: string; desc: string } | null {
  const k = current === 'beasts' ? KIN[nation] : undefined
  return k?.way ? { name: k.way, desc: k.wayDesc } : null
}
/** Barvy srsti druhu pro kresbu jednotek (jen ve zvířecím světě). */
export function kinFur(nation: NationId): [number, number] | null {
  const k = KIN[nation]
  return k ? [k.fur, k.furDark] : null
}

// Původní (lidská) znění, aby se dal svět přepnout zpět.
const saved: (() => void)[] = []
function swap<T extends object, K extends keyof T>(obj: T, key: K, value: T[K]): void {
  const old = obj[key]
  saved.push(() => { obj[key] = old })
  obj[key] = value
}

/** Přepne svět: vymění jména a popisy v datových tabulkách. Volá se při založení či načtení hry a ve výběru nové hry. */
export function applyWorld(world: World = 'folk'): void {
  if (world === current) return
  // Jména podle druhu hráče se vracejí dřív než jména světa.
  setViewer(null)
  while (saved.length) saved.pop()!()
  current = world
  buildUnitTerms()
  if (world !== 'beasts') return
  for (const [id, k] of Object.entries(KIN) as [NationId, Kin][]) {
    const n = NATIONS[id]
    swap(n, 'name', k.name); swap(n, 'adjective', k.adjective); swap(n, 'leader', k.leader); swap(n, 'title', k.title)
    swap(n, 'trait', k.trait); swap(n, 'traitDesc', k.traitDesc); swap(n, 'lore', k.lore); swap(n, 'cities', k.cities)
  }
  for (const [id, [name, desc]] of Object.entries(UNIT_B) as [UnitId, Names][]) { swap(UNITS[id], 'name', name); if (desc) swap(UNITS[id], 'desc', desc) }
  for (const [id, [name, desc]] of Object.entries(BUILDING_B) as [BuildingId, Names][]) { swap(BUILDINGS[id], 'name', name); swap(BUILDINGS[id], 'desc', desc ?? worldText(BUILDINGS[id].desc)) }
  for (const [id, [name, unlocks]] of Object.entries(TECH_B) as [TechId, [string, string]][]) { swap(TECHS[id], 'name', name); swap(TECHS[id], 'unlocks', unlocks) }
  for (const [id, name] of Object.entries(RESOURCE_B) as [ResourceId, string][]) swap(RESOURCES[id], 'name', name)
  for (const [id, [name, verb]] of Object.entries(IMPROVEMENT_B) as [ImprovementId, [string, string]][]) { swap(IMPROVEMENTS[id], 'name', name); swap(IMPROVEMENTS[id], 'verb', verb) }
  for (const [id, [name, desc]] of Object.entries(NATION_BUILDING_B) as [NationId, Names][]) { const nb = NATION_BUILDING[id]; if (nb) { swap(nb, 'name', name); swap(nb, 'desc', desc ?? worldText(nb.desc)) } }
  for (const [id, [name, desc]] of Object.entries(BRANCH_B) as [BranchId, [string, string]][]) { swap(BRANCHES[id], 'name', name); swap(BRANCHES[id], 'desc', desc) }
  for (const [id, [name, desc]] of Object.entries(TRADITION_B) as [TraditionId, [string, string]][]) { swap(TRADITIONS[id], 'name', name); swap(TRADITIONS[id], 'desc', desc) }
  ERA_B.forEach((name, i) => swap(ERAS[i], 'name', name))
  for (const [id, text] of Object.entries(EUREKA_B) as [TechId, string][]) swap(EUREKA, id, text)
  swap(ROAD, 'name', 'Stezka'); swap(ROAD, 'verb', 'Vyšlapat stezku')
  buildUnitTerms()
  for (const [id, name] of Object.entries(PERSONA_B) as [PersonaId, string][]) swap(PERSONAS[id], 'name', name)
  for (const id of Object.keys(SCENARIOS) as ScenarioId[]) {
    const sc = SCENARIOS[id], b = SCENARIO_B[id]
    swap(sc, 'name', b?.name ?? worldText(sc.name)); swap(sc, 'desc', b?.desc ?? worldText(sc.desc)); swap(sc, 'intro', b?.intro ?? worldText(sc.intro))
    swap(sc, 'over', b?.over ?? worldText(sc.over)); swap(sc, 'ruinsWhere', b?.ruinsWhere ?? sc.ruinsWhere)
  }
}
