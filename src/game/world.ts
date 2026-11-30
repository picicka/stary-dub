// Svět hry: lidské národy, nebo zvířecí říše (viz ZVIRATA.md).
// Zvířecí svět je převlek nad stejnými pravidly: každý druh je jeden z národů pod jiným jménem a s jiným příběhem.
// Jména a popisy jednotek, staveb, technologií a národů se při přepnutí světa vymění přímo v tabulkách z data.ts,
// takže je zbytek hry čte beze změny; pravidla se podle jmen nikdy neřídí. Světy se nemíchají – v jednu chvíli platí jeden.
import {
  BUILDINGS, IMPROVEMENTS, NATIONS, NATION_BUILDING, RESOURCES, SCENARIOS, TECHS, UNITS, PERSONAS,
  type BuildingId, type ImprovementId, type NationId, type PersonaId, type ResourceId, type ScenarioId, type TechId, type UnitId,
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
    trait: 'Vládkyně vln', traitDesc: 'Začínají s Plavbou. Pobřežní vody dávají +1 zlato, vory mají +1 pohyb a rodí se zkušené. Nákup za žaludy je o 30 % levnější.',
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
    lore: 'Běžci z nekonečných plání. Jeden vlk je zvěd, tři jsou hlídka a devět je konec tvého stáda.',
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
    way: 'Velikost a zimní spánek', wayDesc: 'Jednotky stojí o polovinu víc a mají o 40 % víc síly. Každých dvacet tahů na tři tahy usnou: sídla nevyrábějí, ale všechno se doléčí a sídla se brání o polovinu lépe.',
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
    name: 'Svobodný kmen', adjective: 'svobodný', leader: '', title: '', fur: 0xb3bac9, furDark: 0x8a90a2, trait: '', traitDesc: '', way: '', wayDesc: '', lore: '',
    cities: ['Myší Důl', 'Ježkov', 'Oříškov', 'Hraboší', 'Plší Dutina', 'Rejskov', 'Sýkorčí', 'Veverčí Hnízdo'],
  },
}

type Names = [name: string, desc?: string]
const UNIT_B: Partial<Record<UnitId, Names>> = {
  settler: ['Stěhovaví', 'Založí nové město.'],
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
  ballista: ['Velká kuše', 'Dobývá na dálku s dostřelem 3 pole: trojnásobný účinek proti městům, proti jednotkám poloviční.'],
  templar: ['Strážce svitků', 'Stráž místo základní pěchoty: na vlastním území se brání o 25 % lépe.'],
  hunter: ['Stopař', 'Rychlý střelec s delším rozhledem.'],
  ram: ['Kláda', 'Sama neútočí. Stojí-li hned u nepřátelského města, má vaše pěchota při útoku na to město +50 % síly a vaše jednotky hned u města +50 % obrany.'],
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
  aur: { settler: 'Hrázaři', worker: 'Hlodáči', scout: 'Potápěč', warrior: 'Pleskač', spearman: 'Kůlař', archer: 'Vrhač třísek', crossbow: 'Vrhač polen', horseman: 'Peřejník', chariot: 'Dřevovoz', swordsman: 'Zubáč', manatarms: 'Kůrník', knight: 'Hrázný', catapult: 'Kácič', trebuchet: 'Stromolam', ram: 'Podhryz', galley: 'Plť', trireme: 'Plovoucí hráz' },
  // Jezevci: drápy, podzemí, umíněnost.
  khar: { settler: 'Hloubiči', worker: 'Kutáči', scout: 'Slídil', warrior: 'Drápáč', spearman: 'Trnáč', archer: 'Vrhač hrud', crossbow: 'Vrhač kamení', horseman: 'Dusal', swordsman: 'Drápník', axeman: 'Sekáč', manatarms: 'Krunýřník', knight: 'Pruhatec', catapult: 'Podkopník', trebuchet: 'Podkopmistr', ram: 'Rozrývač', galley: 'Necky', trireme: 'Koryto' },
  // Vydry: peřeje, oblázky, mušle.
  thal: { settler: 'Přeplavci', worker: 'Rákosníci', scout: 'Proudař', warrior: 'Oblázkář', spearman: 'Trojzubec', hoplite: 'Mušlonoš', archer: 'Vrhač mušlí', crossbow: 'Harpunář', horseman: 'Kluzák', swordsman: 'Ostrozub', manatarms: 'Lasturník', knight: 'Vírník', catapult: 'Škeblomet', trebuchet: 'Přílivový prak', ram: 'Splavník', galley: 'Vodní hlídka', trireme: 'Proudová stráž' },
  // Lišky: psovité šelmy – čenich jim patří; lest a les.
  sylv: { settler: 'Poutníci', worker: 'Hrabáči', scout: 'Čenich', warrior: 'Rafan', spearman: 'Ostnáč', archer: 'Prakovník', hunter: 'Stopař', crossbow: 'Vrhač žaludů', horseman: 'Úskočník', swordsman: 'Drápník', manatarms: 'Pancéřník', knight: 'Rudochvost', catapult: 'Šiškomet', trebuchet: 'Žhavomet', ram: 'Podpalovač', galley: 'Kánoe', trireme: 'Válečná kánoe' },
  // Vlci: smečka, tesáky, pláň.
  tark: { settler: 'Kočovníci', worker: 'Hrabáči', scout: 'Čenich', warrior: 'Tesák', spearman: 'Ostnohřbet', archer: 'Vrhač kostí', crossbow: 'Kostěný střelec', horseman: 'Štváč', raider: 'Štvanec', swordsman: 'Trhač', manatarms: 'Hřivnáč', knight: 'Stepní vichr', catapult: 'Kostěný prak', trebuchet: 'Lebkomet', ram: 'Kládonoš', galley: 'Kožený člun', trireme: 'Dlouhý člun' },
  // Křečci: líce, zrní, spižírny.
  zahi: { settler: 'Spižírníci', worker: 'Zrnaři', scout: 'Čmuchal', warrior: 'Lícník', spearman: 'Osinář', archer: 'Zrnomet', camel: 'Lícní střelec', crossbow: 'Ořechomet', horseman: 'Kolař', swordsman: 'Hryzal', manatarms: 'Slupkáč', knight: 'Zlatolíc', catapult: 'Ořechový prak', trebuchet: 'Kaštanomet', ram: 'Válec', galley: 'Skořápka', trireme: 'Tykev' },
  // Medvědi: tlapy, med, skály.
  morv: { settler: 'Brtníci', worker: 'Kamenáři', scout: 'Větřil', warrior: 'Tlapáč', spearman: 'Kůlonoš', archer: 'Balvanář', crossbow: 'Skalomet', horseman: 'Dupák', swordsman: 'Drtič', manatarms: 'Skalák', knight: 'Hromotluk', catapult: 'Balvanomet', ballista: 'Sosnomet', trebuchet: 'Horotřas', ram: 'Bořič', galley: 'Kmen', trireme: 'Dvojkmen' },
  // Sovy: oči, křídla, noc.
  lume: { settler: 'Hnízdiči', worker: 'Větvičkáři', scout: 'Bystrozrak', warrior: 'Pařát', templar: 'Strážce svitků', spearman: 'Zobáč', archer: 'Brkostřel', crossbow: 'Noční střelec', horseman: 'Střemhlav', swordsman: 'Spár', manatarms: 'Výr', knight: 'Noční lovec', catapult: 'Kamenonoš', trebuchet: 'Hromonoš', ram: 'Klovač', galley: 'Letka', trireme: 'Noční letka' },
}
/** Jméno jednotky, jak jí říká daný druh (ve zvířecím světě; jinak platné jméno z tabulky). */
export function kinUnitName(nation: NationId, id: UnitId): string { return (current === 'beasts' ? KIN_UNITS[nation]?.[id] ?? UNIT_B[id]?.[0] : undefined) ?? UNITS[id].name }

const BUILDING_B: Partial<Record<BuildingId, Names>> = {
  monument: ['Totem'], granary: ['Zásobárna'], workshop: ['Hrabárna'], market: ['Trh pod lípou'], library: ['Síň svitků'], walls: ['Palisáda'],
  barracks: ['Cvičiště'], temple: ['Svatyně'], aqueduct: ['Strouha'], academy: ['Sovinec'], court: ['Sněmovní pařez'], harbor: ['Přístaviště'],
  bastion: ['Trnitý val'], bank: ['Žaludnice'], wonder: ['Velký sněm', 'Div hvozdu. Kdo jej svolá první a udrží jeho město 15 tahů, vyhrává.'],
  caravanserai: ['Hospoda u stezky'], armory: ['Zbrojná nora'], shipyard: ['Vorařství'], guildhall: ['Cechovní doupě'], university: ['Vysoká síň'],
  amphitheater: ['Zpěvná mýtina'], observatory: ['Hvězdná větev'], sewer: ['Odvodňovací stoka'],
}
const TECH_B: Partial<Record<TechId, [string, string]>> = {
  agriculture: ['Sběr semen', 'Záhony'], husbandry: ['Pastevectví', 'Ohrady (kozli, zvěř)'], mining: ['Hrabání', 'Lomy'], archery: ['Praky', 'Prakovník'],
  sailing: ['Vorařství', 'Vor, přístaviště, plavba'], pottery: ['Proutí a hlína', 'Zásobárna'], wheel: ['Trakař', 'Hrabárna, stezky'], bronze: ['Bodce', 'Bodlinář, kláda, mýcení lesa'],
  masonry: ['Kůly', 'Palisáda'], forestry: ['Okus', 'Pily'], writing: ['Znamení', 'Síň svitků'], fishing: ['Vrše', 'Loviště'],
  mysticism: ['Pověsti', 'Svatyně, slavnosti'], riding: ['Sedlání', 'Běžec'], iron: ['Kamenné ostří', 'Drápník'], tactics: ['Smečková taktika', 'Cvičiště, šik'],
  construction: ['Tesařství', 'Strouha, lávky'], currency: ['Žaludová měna', 'Trh pod lípou, trhové vsi, směna'], navigation: ['Hvězdná plavba', 'Velký vor, plavba přes hlubinu, flotila'],
  philosophy: ['Rozjímání', 'Sovinec'], commerce: ['Výměnný obchod', 'Hospoda u stezky, výnosnější vsi'], armory: ['Krunýře', 'Zbrojná nora, vrhač žaludů, voj'], math: ['Počty', 'Vrhač šišek'],
  irrigation: ['Stružky', 'Záhony u řeky +1 jídlo'], law: ['Zvykové právo', 'Sněmovní pařez'], shipbuilding: ['Stavba vorů', 'Vorařství, loďstvo'], education: ['Učení mláďat', 'Vysoká síň'],
  steel: ['Tvrzený krunýř', 'Pancéřník'], engineering: ['Stavitelství', 'Trnitý val, stoka'], guilds: ['Řemeslné tlupy', 'Cechovní doupě'], architecture: ['Klenby z kořenů', 'Zpěvná mýtina'],
  astronomy: ['Hvězdopravectví', 'Hvězdná větev'], chivalry: ['Čest hvozdu', 'Kopiník na kozlu'], siegecraft: ['Dobývání', 'Velký prak'], banking: ['Úvěr', 'Žaludnice'],
  calendar: ['Kalendář hvozdu', 'Div: Velký sněm'], empire: ['Správa hvozdu', '+1 žalud ve městech, opakovaně'],
}
const RESOURCE_B: Partial<Record<ResourceId, string>> = { horses: 'Kozli', iron: 'Křemen', gold: 'Jantar', wheat: 'Obilí', stone: 'Kámen', fish: 'Ryby', deer: 'Zvěř' }
const IMPROVEMENT_B: Partial<Record<ImprovementId, [string, string]>> = { farm: ['Záhon', 'Založit záhon'], mine: ['Lom', 'Vyhrabat lom'], village: ['Trhová ves', 'Založit trhovou ves'] }
const NATION_BUILDING_B: Partial<Record<NationId, Names>> = {
  aur: ['Bobří hrad'], khar: ['Kutací sluj'], thal: ['Maják na kůlech'], sylv: ['Posvátný háj'], tark: ['Vůdcovo doupě'], zahi: ['Velká spižírna'], morv: ['Kamenná strouha'], lume: ['Skriptorium'],
}
const PERSONA_B: Partial<Record<PersonaId, string>> = { aggressive: 'Rváč', builder: 'Stavitel', expansionist: 'Rozpínavý', scholar: 'Učenec', opportunist: 'Vypočítavý', defender: 'Obránce' }
const SCENARIO_B: Partial<Record<ScenarioId, { name: string; desc: string; intro: string; over: string; ruinsWhere: string }>> = {
  valley: { name: 'Údolí Starého dubu', desc: 'Ručně navržená mapa: jeden kraj, úrodné kouty oddělené horami s průsmyky a opuštěná lidská ves uprostřed.', intro: 'přivádí svůj rod do jednoho z úrodných koutů údolí. Za horami se ale usazují další rody se stejným cílem.', over: 'Nad Údolím Starého dubu', ruinsWhere: 'uprostřed údolí' },
  throne: { name: 'Dubová tvrz', desc: 'Uprostřed údolí stojí pod Starým dubem opevněná tvrz se strážci, kteří nikomu neslouží. Kdo ji dobude a udrží 15 tahů, svolá Velký sněm.', intro: 'přichází do údolí, kterému dosud vládne tvrz pod Starým dubem. Její palisáda je vysoká a strážci nikoho nepustí – zatím.', over: 'Nad Dubovou tvrzí', ruinsWhere: 'uprostřed údolí' },
}

/**
 * Výrazy z pravidel a rozhraní, které ve zvířecím světě znějí jinak. Náhrady drží rod i životnost původního slova
 * (barbaři → krysáci, chrám → sněm, město → … zůstává), aby seděly přísudky ve větách, které hra skládá.
 */
const TERMS: [RegExp, string][] = ([
  ['Slunečního chrámu', 'Velkého sněmu'], ['Slunečnímu chrámu', 'Velkému sněmu'], ['Slunečním chrámem', 'Velkým sněmem'], ['Slunečním chrámu', 'Velkém sněmu'], ['Sluneční chrám', 'Velký sněm'],
  ['Sluneční kalendář', 'Kalendář hvozdu'], ['Starého trůnu', 'Starého dubu'], ['Starý trůn', 'Starý dub'], ['Staré říše', 'Starého hvozdu'], ['staré říše', 'starého hvozdu'], ['Stará říše', 'Starý hvozd'],
  ['Barbaři', 'Krysáci'], ['barbaři', 'krysáci'], ['barbarů', 'krysáků'], ['barbarům', 'krysákům'], ['barbary', 'krysáky'], ['barbarech', 'krysácích'],
  ['Barbarský tábor', 'Krysí brloh'], ['barbarský tábor', 'krysí brloh'], ['barbarského tábora', 'krysího brlohu'], ['barbarské tábory', 'krysí brlohy'], ['barbarských táborů', 'krysích brlohů'], ['barbarský', 'krysí'], ['barbarská', 'krysí'], ['barbarské', 'krysí'],
  ['Piráti', 'Krysí piráti'], ['piráti', 'krysí piráti'],
  ['Městský stát', 'Svobodný kmen'], ['městský stát', 'svobodný kmen'], ['městského státu', 'svobodného kmene'], ['městskému státu', 'svobodnému kmeni'], ['městským státem', 'svobodným kmenem'], ['městské státy', 'svobodné kmeny'], ['městských států', 'svobodných kmenů'], ['Městské státy', 'Svobodné kmeny'],
  ['ruiny Starého dubu', 'trosky lidské vsi'], ['Ruiny Starého dubu', 'Trosky lidské vsi'], ['ruiny', 'trosky'], ['Ruiny', 'Trosky'], ['ruin', 'trosek'],
  ['národy', 'rody'], ['Národy', 'Rody'], ['národů', 'rodů'], ['národům', 'rodům'], ['národech', 'rodech'], ['národem', 'rodem'], ['národu', 'rodu'], ['národa', 'rodu'], ['národ', 'rod'], ['Národ', 'Rod'],
  ['zlata', 'žaludů'], ['zlato', 'žaludy'], ['Zlato', 'Žaludy'], ['zlatem', 'žaludy'],
] as [string, string][]).map(([a, b]) => [new RegExp(`(?<![\\p{L}])${a}(?![\\p{L}])`, 'gu'), b])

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
    for (const [id, name] of Object.entries(own) as [UnitId, string][]) {
      const old = UNITS[id].name
      if (old === name) continue
      UNITS[id].name = name
      viewSaved.push(() => { UNITS[id].name = old })
      for (const tid of Object.keys(TECHS) as TechId[]) {
        const u = TECHS[tid].unlocks
        const nu = u.split(old).join(name).split(low(old)).join(low(name))
        if (nu !== u) { TECHS[tid].unlocks = nu; viewSaved.push(() => { TECHS[tid].unlocks = u }) }
      }
    }
  }
  const w = nation ? CITY_WORD[nation] : undefined
  cityTerms = []
  if (!w) return
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1)
  // Od nejdelšího tvaru, ať „městech“ nezůstane napůl; předložka „ve městě“ se řídí novým slovem.
  const order = CITY_FORMS.map((f, i) => [f, w[i]] as [string, string]).sort((a, b) => b[0].length - a[0].length)
  const ve = /^(s[^aeiouyáéíóúůý]|z[^aeiouyáéíóúůý]|v|f|hn)/.test(w[3]) ? 've' : 'v'
  cityTerms.push([/(?<![\p{L}])ve městě(?![\p{L}])/gu, `${ve} ${w[3]}`], [/(?<![\p{L}])Ve městě(?![\p{L}])/gu, `${cap(ve)} ${w[3]}`])
  for (const [f, to] of order) cityTerms.push([new RegExp(`(?<![\\p{L}])${f}(?![\\p{L}])`, 'gu'), to], [new RegExp(`(?<![\\p{L}])${cap(f)}(?![\\p{L}])`, 'gu'), cap(to)])
}

let current: World = 'folk'
export const currentWorld = (): World => current

/** Text z pravidel či rozhraní ve znění platného světa (v lidském beze změny). */
export function worldText(text: string): string {
  if (current !== 'beasts') return text
  for (const [re, to] of TERMS) text = text.replace(re, to)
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
  for (const [id, [name]] of Object.entries(NATION_BUILDING_B) as [NationId, Names][]) { const nb = NATION_BUILDING[id]; if (nb) { swap(nb, 'name', name); swap(nb, 'desc', worldText(nb.desc)) } }
  for (const [id, name] of Object.entries(PERSONA_B) as [PersonaId, string][]) swap(PERSONAS[id], 'name', name)
  for (const id of Object.keys(SCENARIOS) as ScenarioId[]) {
    const sc = SCENARIOS[id], b = SCENARIO_B[id]
    swap(sc, 'name', b?.name ?? worldText(sc.name)); swap(sc, 'desc', b?.desc ?? worldText(sc.desc)); swap(sc, 'intro', b?.intro ?? worldText(sc.intro))
    swap(sc, 'over', b?.over ?? worldText(sc.over)); swap(sc, 'ruinsWhere', b?.ruinsWhere ?? sc.ruinsWhere)
  }
}
