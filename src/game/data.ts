// Herní data: terén, suroviny, jednotky, budovy, technologie, rody.
// Čistá data bez závislosti na Phaseru.

export type ScenarioId = 'valley' | 'islands' | 'random' | 'pass' | 'river' | 'throne' | 'oak' | 'tutorial'
export interface ScenarioDef { name: string; short: string; desc: string; intro: string; inPlace: string; over: string; ruinsWhere: string; /** Pevný počet rodů (Souboj). */ nations?: number; /** Doporučená délka hry v tazích. */ turns?: number; /** Hra začíná až v tomto tahu: do té doby ji za všechny odehraje počítač a hráč dostane dospělý Starý dub a praky. */ oakAt?: number; /** Místo trosek stojí město starého hvozdu; kdo ho dobude a udrží, vyhrává. */ throne?: boolean }
export const SCENARIOS: Record<ScenarioId, ScenarioDef> = {
  // Výuka se spouští z úvodní obrazovky, ve výběru scénářů není (viz `lessons.ts`).
  tutorial: {
    name: 'První kroky', short: 'Výuka', desc: 'Výuková mise na malé mapě: rádce vás krok za krokem provede založením města, výrobou, výzkumem, průzkumem i prvním bojem. Soused za horami na vás nezaútočí.',
    intro: 'přivádí svůj rod do klidného údolí. Za horami sídlí jediný soused a ten vás nechá na pokoji.',
    inPlace: 'v údolí', over: 'Nad údolím', ruinsWhere: 'na pahorku mezi oběma údolími', nations: 2,
  },
  valley: {
    name: 'Údolí Starého dubu', short: 'Údolí', desc: 'Ručně navržená mapa: jeden kraj, úrodné kouty oddělené horami s průsmyky a opuštěná lidská ves uprostřed.',
    intro: 'přivádí svůj rod do jednoho z úrodných koutů údolí. Za horami se ale usazují další rody se stejným cílem.',
    inPlace: 'v Údolí', over: 'Nad Údolím Starého dubu', ruinsWhere: 'uprostřed údolí',
  },
  islands: {
    name: 'Souostroví Sedmi větrů', short: 'Souostroví', desc: 'Každý rod začíná na jednom z velkých ostrovů (pokaždé na jiném) a všichni už umějí plout. K ruinám, k soupeřům i na menší ostrovy se dostanete jen po moři; krysí piráti tu mají žně.',
    intro: 'přistává se svým lidem na jednom z velkých ostrovů. Na dalších se usazují soupeři a o prostřední ostrov s ruinami se strhne závod po moři.',
    inPlace: 'v Souostroví', over: 'Nad Souostrovím Sedmi větrů', ruinsWhere: 'na prostředním ostrově',
  },
  random: {
    name: 'Neznámá země', short: 'Neznámá země', desc: 'Pokaždé jiná, náhodně vytvořená země. Nevíte, kde leží moře, hory ani soupeři – průzkum je tu důležitější než kdekoli jinde.',
    intro: 'vede svůj lid do země, kterou nikdo nezmapoval. Někde v ní hledají nový domov i další rody.',
    inPlace: 'v této zemi', over: 'Nad Neznámou zemí', ruinsWhere: 'kdesi mezi vámi a soupeři',
  },
  pass: {
    name: 'Souboj v průsmyku', short: 'Průsmyk', desc: 'Malá mapa pro dva: dvě úrodná údolí, mezi nimi horský hřeben se dvěma průsmyky a ruinami uprostřed. Krátká a ostrá hra – kdo ovládne průsmyky, ovládne údolí.',
    intro: 'obsazuje jedno ze dvou údolí. Za hřebenem se usadil jediný soupeř a přes hory vedou jen dva průsmyky.',
    inPlace: 'v průsmyku', over: 'Nad průsmykem', ruinsWhere: 'na pahorku mezi oběma údolími', nations: 2, turns: 100,
  },
  river: {
    name: 'Velká řeka', short: 'Řeka', desc: 'Říční údolí uprostřed pouště. Úrodná je jen niva podél řeky – všude jinde písek a skály. Města se řadí podél toku a o každé pole u vody se bojuje.',
    intro: 'přivádí svůj lid k Velké řece. Zelený pás nivy je úzký a o místo u vody stojí i další rody.',
    inPlace: 'u Velké řeky', over: 'Nad Velkou řekou', ruinsWhere: 'u řeky mezi vámi a soupeři',
  },
  throne: {
    name: 'Dubová tvrz', short: 'Dubová tvrz', desc: 'Uprostřed údolí stojí pod Starým dubem opevněná tvrz se strážci, kteří nikomu neslouží. Kdo ji dobude a udrží 15 tahů, svolá Velký sněm.',
    intro: 'přichází do údolí, kterému dosud vládne tvrz pod Starým dubem. Její palisáda je vysoká a strážci nikoho nepustí – zatím.',
    inPlace: 'v Údolí', over: 'Nad Dubovou tvrzí', ruinsWhere: 'uprostřed údolí', throne: true,
  },
  oak: {
    name: 'Zkouška Starého dubu', short: 'Zkouška dubu', desc: 'Rozehraná partie v údolí: do 120. tahu ji za vás odehraje počítač. Převezmete rod s dospělým Starým dubem, dvěma nabitými žaludovými praky a plnou pokladnou; nejsilnějšímu soupeři právě dorůstá vlastní strom. Na vyzkoušení odpalů, kácení a konce hry.',
    intro: 'přebírá rod ve chvíli, kdy Starý dub dospěl a praky jsou nabité. Za horami dorůstá druhý strom.',
    inPlace: 'v Údolí', over: 'Nad Údolím Starého dubu', ruinsWhere: 'uprostřed údolí', oakAt: 120,
  },
}
/** Jméno města starého hvozdu ve scénáři Dubová tvrz a po kolika tazích se jeho posádka doplňuje. */
export const THRONE_NAME = 'Starý dub'
export const THRONE_REFILL = 8
export const SCENARIO_IDS = Object.keys(SCENARIOS) as ScenarioId[]

export type TerrainId = 'ocean' | 'coast' | 'grass' | 'plains' | 'desert' | 'hills' | 'mountain'
export type ResourceId = 'wheat' | 'horses' | 'iron' | 'gold' | 'stone' | 'fish' | 'deer'
export type ImprovementId = 'farm' | 'mine' | 'pasture' | 'lumber' | 'village' | 'fishery' | 'sunflower'
export type NationId = 'aur' | 'khar' | 'thal' | 'sylv' | 'tark' | 'zahi' | 'morv' | 'lume' | 'barb' | 'free'
export type UnitId =
  | 'settler' | 'worker' | 'scout' | 'warrior' | 'spearman' | 'archer' | 'horseman'
  | 'swordsman' | 'catapult' | 'chariot' | 'axeman' | 'hoplite' | 'hunter' | 'galley' | 'trireme'
  | 'manatarms' | 'knight' | 'trebuchet' | 'ram' | 'tower' | 'crossbow'
  | 'raider' | 'camel' | 'ballista' | 'templar' | 'trader' | 'squirrel' | 'swan' | 'guinea'
/** Trvalý projekt města: nic se nepostaví, výroba se průběžně mění na něco jiného. */
export type ProjectId = 'wealth' | 'culture'
export interface ProjectDef { name: string; desc: string; icon: string; /** Jaký díl výroby města projekt promění. */ rate: number; gives: 'gold' | 'culture'; /** Technologie, která projekt odemyká. */ tech: TechId }
export const PROJECTS: Record<ProjectId, ProjectDef> = {
  wealth: { name: 'Obchodování', desc: 'Město nic nestaví a polovinu své výroby mění na žaludy.', icon: 'gold', rate: 0.5, gives: 'gold', tech: 'currency' },
  culture: { name: 'Slavnosti', desc: 'Město nic nestaví a čtvrtinu své výroby mění na kulturu.', icon: 'culture', rate: 0.25, gives: 'culture', tech: 'mysticism' },
}

export type BuildingId =
  | 'monument' | 'granary' | 'workshop' | 'market' | 'library' | 'walls' | 'barracks'
  | 'temple' | 'aqueduct' | 'academy' | 'court' | 'harbor' | 'bastion' | 'bank' | 'wonder' | 'oak' | 'sling' | MarvelId
  | 'caravanserai' | 'armory' | 'shipyard' | 'guildhall' | 'university' | 'amphitheater' | 'observatory' | 'sewer' | 'mill' | 'dryer' | 'sawmill' | 'pantry' | 'shelter'
export type TechId =
  | 'agriculture' | 'husbandry' | 'mining' | 'archery'
  | 'pottery' | 'bronze' | 'writing' | 'wheel' | 'masonry' | 'forestry'
  | 'riding' | 'iron' | 'currency' | 'mysticism' | 'tactics' | 'construction'
  | 'math' | 'philosophy' | 'law' | 'irrigation'
  | 'astronomy' | 'sailing' | 'navigation'
  | 'steel' | 'engineering' | 'chivalry' | 'siegecraft' | 'banking'
  | 'fishing' | 'commerce' | 'armory' | 'shipbuilding' | 'guilds' | 'education' | 'architecture' | 'calendar' | 'empire'

export interface Yields { food: number; prod: number; gold: number }

export interface TerrainDef { name: string; food: number; prod: number; gold: number; move: number; land: boolean; passable: boolean; defense: number }
export const TERRAIN: Record<TerrainId, TerrainDef> = {
  ocean: { name: 'Oceán', food: 1, prod: 0, gold: 0, move: 1, land: false, passable: false, defense: 0 },
  coast: { name: 'Pobřežní vody', food: 1, prod: 0, gold: 1, move: 1, land: false, passable: false, defense: 0 },
  grass: { name: 'Louky', food: 2, prod: 0, gold: 0, move: 1, land: true, passable: true, defense: 0 },
  plains: { name: 'Pláně', food: 1, prod: 1, gold: 0, move: 1, land: true, passable: true, defense: 0 },
  desert: { name: 'Poušť', food: 0, prod: 0, gold: 0, move: 1, land: true, passable: true, defense: 0 },
  hills: { name: 'Pahorkatina', food: 0, prod: 2, gold: 0, move: 2, land: true, passable: true, defense: 0.25 },
  mountain: { name: 'Hory', food: 0, prod: 0, gold: 0, move: 9, land: true, passable: false, defense: 0 },
}

export interface ResourceDef { name: string; food: number; prod: number; gold: number; improvement: ImprovementId | null; tech?: TechId; strategic?: boolean }
export const RESOURCES: Record<ResourceId, ResourceDef> = {
  wheat: { name: 'Obilí', food: 1, prod: 0, gold: 0, improvement: 'farm' },
  horses: { name: 'Kozli', food: 0, prod: 1, gold: 0, improvement: 'pasture', strategic: true },
  iron: { name: 'Křemen', food: 0, prod: 1, gold: 0, improvement: 'mine', tech: 'bronze', strategic: true },
  gold: { name: 'Doubrava', food: 0, prod: 0, gold: 2, improvement: 'mine' },
  stone: { name: 'Kámen', food: 0, prod: 1, gold: 0, improvement: 'mine' },
  fish: { name: 'Ryby', food: 2, prod: 0, gold: 0, improvement: null },
  deer: { name: 'Zvěř', food: 1, prod: 0, gold: 0, improvement: 'pasture' },
}

export interface ImprovementDef { name: string; verb: string; turns: number; tech: TechId; food: number; prod: number; gold: number }
export const IMPROVEMENTS: Record<ImprovementId, ImprovementDef> = {
  farm: { name: 'Záhon', verb: 'Založit záhon', turns: 6, tech: 'agriculture', food: 1, prod: 0, gold: 0 },
  mine: { name: 'Lom', verb: 'Vyhrabat lom', turns: 7, tech: 'mining', food: 0, prod: 1, gold: 0 },
  pasture: { name: 'Ohrada', verb: 'Postavit ohradu', turns: 6, tech: 'husbandry', food: 1, prod: 1, gold: 0 },
  lumber: { name: 'Dřevárna', verb: 'Postavit dřevárnu', turns: 6, tech: 'forestry', food: 0, prod: 1, gold: 0 },
  village: { name: 'Trhová ves', verb: 'Založit trhovou ves', turns: 7, tech: 'currency', food: 0, prod: 0, gold: 1 },
  fishery: { name: 'Loviště', verb: 'Zřídit loviště', turns: 6, tech: 'fishing', food: 1, prod: 0, gold: 0 },
  // Výnos slunečnic se řídí ročním obdobím (viz SUNFLOWER), stálý nemají žádný.
  sunflower: { name: 'Slunečnicové pole', verb: 'Osít slunečnice', turns: 6, tech: 'irrigation', food: 0, prod: 0, gold: 0 },
}
/**
 * Slunečnicové pole roste jen na poušti a rodí jen půl roku: v létě semínka k jídlu, na podzim se z nich lisuje olej
 * (výroba) a sklizeň přidá žaludy místo jídla; na jaře a v zimě nedá nic. `flat` je stálý výnos jídla ve hře bez ročních období.
 */
export const SUNFLOWER = { summerFood: 6, autumnProd: 2, harvestGold: 1, flat: 2 }
/** Vymýcení lesa: les zmizí a nejbližší město dostane jednorázově výrobu. */
export const CLEAR = { name: 'Vymýcení lesa', verb: 'Vymýtit les', turns: 3, tech: 'bronze' as TechId, prod: 20 }
/** Oprava vypleněného vylepšení či cesty trvá polovinu původní doby. */
export const REPAIR = { name: 'Oprava', verb: 'Opravit' }
/** O kolik tahů déle trvá přestavba stojícího vylepšení na jiné. */
export const REPLACE_TURNS = 2
/** Kolik žaludů přinese vyplenění pole. */
export const PILLAGE_GOLD = 10
/** Slovo žalud ve tvaru podle počtu: 1 žalud, 2–4 žaludy, 5 žaludů. */
export const acornWord = (n: number): string => { n = Math.abs(n); return n === 1 ? 'žalud' : n >= 2 && n <= 4 ? 'žaludy' : 'žaludů' }
/** Od této technologie dávají trhové vsi +1 žalud navíc ve městě spojeném s hlavním městem. */
export const LINK_TECH: TechId = 'commerce'

/** Tradice: trvalé výhody, které si rod vybírá za nastřádanou kulturu. Jsou ve čtyřech větvích; v každé se postupuje odshora. */
export type TraditionId =
  | 'militia' | 'warrior' | 'raiders' | 'campaign'
  | 'stores' | 'settlers' | 'builders' | 'craft'
  | 'scribes' | 'feasts' | 'chroniclers' | 'stargazers'
  | 'trade' | 'merchants' | 'sea' | 'fishers'
export type BranchId = 'war' | 'land' | 'lore' | 'trade'
export const BRANCHES: Record<BranchId, { name: string; desc: string }> = {
  war: { name: 'Dráp', desc: 'Obrana měst, útok a kořist.' },
  land: { name: 'Hrouda', desc: 'Jídlo, výroba, práce na polích a nová města.' },
  lore: { name: 'Paměť', desc: 'Věda, kultura a hranice.' },
  trade: { name: 'Stezka a proud', desc: 'Žaludy, vsi, plavidla a rybolov.' },
}
export const BRANCH_IDS = Object.keys(BRANCHES) as BranchId[]
/** Pořadí v tomto zápisu je pořadí ve větvi. */
export const TRADITIONS: Record<TraditionId, { name: string; desc: string; branch: BranchId }> = {
  militia: { name: 'Stráž prahu', desc: 'Každé město hned dostane pěší posádku zdarma a nová města ji dostanou při založení. +15 % k obraně všech měst.', branch: 'war' },
  warrior: { name: 'Zákon tesáku', desc: 'Pozemní vojsko má +1 pohyb a +10 % síly při útoku. Vojenské jednotky stojí o 15 % méně výroby a nové začínají s 5 zkušenostmi.', branch: 'war' },
  raiders: { name: 'Právo kořisti', desc: 'Plenění přináší dvojnásobek žaludů a plenící jednotce vyléčí 15 životů.', branch: 'war' },
  campaign: { name: 'Lízání ran', desc: 'Odpočívající jednotky se mimo vlastní území léčí o 10 životů za tah rychleji.', branch: 'war' },
  stores: { name: 'Plné komory', desc: '+1 jídlo v každém městě.', branch: 'land' },
  settlers: { name: 'Početné vrhy', desc: 'Nově založená města začínají se 2 obyvateli.', branch: 'land' },
  builders: { name: 'Pilné tlapky', desc: 'Každá práce na poli je hotová o tah dřív.', branch: 'land' },
  craft: { name: 'Dílny pod kořeny', desc: '+1 výroba v každém městě.', branch: 'land' },
  scribes: { name: 'Škola znamení', desc: '+1 věda v každém městě, se síní svitků +2.', branch: 'lore' },
  feasts: { name: 'Zpěvy za úplňku', desc: '+2 kultura v každém městě – další tradice i hranice přijdou dřív.', branch: 'lore' },
  chroniclers: { name: 'Pachové značky', desc: 'Další pole stojí města o čtvrtinu kultury méně.', branch: 'lore' },
  stargazers: { name: 'Počtáři hvězd', desc: '+1 věda v každém městě, s hvězdnou větví +3.', branch: 'lore' },
  trade: { name: 'Žaludové stezky', desc: '+2 žaludy v každém městě.', branch: 'trade' },
  merchants: { name: 'Kramáři', desc: 'Každá trhová ves dává +1 žalud.', branch: 'trade' },
  sea: { name: 'Znalost proudů', desc: 'Plavidla i jednotky na vodě mají +1 pohyb.', branch: 'trade' },
  fishers: { name: 'Vršaři', desc: 'Loviště dávají +1 jídlo a přístaviště +1 žalud.', branch: 'trade' },
}
/** Válečná větev: sleva na vojenské jednotky s Válečnickým kodexem a bonus Domobrany k obraně měst. */
export const WAR_TRADITION = { unitDiscount: 0.15, cityDefense: 0.15, attack: 0.1, move: 1 }
export const TRADITION_IDS = Object.keys(TRADITIONS) as TraditionId[]
/** Tradice jedné větve v pořadí, v jakém se přijímají. */
export const branchOf = (b: BranchId): TraditionId[] => TRADITION_IDS.filter(t => TRADITIONS[t].branch === b)
/** Kolik kultury stojí další tradice, když jich rod už má `n`. Všechny se za hru stihnout nemají. */
export const traditionCost = (n: number): number => 30 + 30 * n + 12 * n * n

/** Věky: do dalšího se vstupuje počtem objevených technologií. */
export const ERAS = [
  { name: 'Věk úsvitu', techs: 0 },
  { name: 'Věk bodců', techs: 6 },
  { name: 'Věk ostří', techs: 12 },
  { name: 'Věk sněmů', techs: 18 },
  { name: 'Věk krunýřů', techs: 24 },
]
export const GOLDEN_TURNS = 10

/** Laditelné volby pro simulace (scripts/…): výchozí hodnoty = pravidla hry. */
export const TUNE = {
  /** Kolik cizích sídel je třeba k dobytí: 'majority' = nadpoloviční většina, 'third' = třetina (nejméně 1), 'half' = polovina zaokrouhlená nahoru. */
  seatNeed: 'majority' as 'majority' | 'third' | 'half',
  conquestTurns: 5,
  /** Jen pro měření: 0 = počítač divy hvozdu nestaví (srovnávací běh). */
  marvels: 1,
  /** Jen pro měření: hra nekončí na skóre ani držením většiny sídel, vyhrává až poslední rod na mapě. */
  lastStanding: false,
  /** O kolik polí je pro počítač sídelní město lákavější cíl než obyčejné. */
  seatFocus: 8,
  /** Životy města bez palisád a oprava za tah. */
  /** Cena výzkumu podle věku světa (po vzoru Civilizace VI): o tento díl dražší technologie z věku, kam průměrný rod ještě nedošel, a o stejný díl levnější ze staršího. 0 = vypnuto. */
  techEra: 0,
  cityHp: 200,
  cityHeal: 10,
  /** Roční období (viz SEASON v rules.ts). Vypíná se jen pro srovnání v testech a měření; medvědí zimní spánek platí dál. */
  /** Strom na poli, které získá jiný rod, připadne jemu (false = strom zaniká). */
  oakCapture: true,
  /** Pachová značka sazenici neprozradí (false = rod se značkou o ní ví hned). */
  oakHidden: true,
  seasons: true,
  /** Vlastní pravidla druhů (hráze, smečka, zásoby, zimní spánek…). Vypíná se jen pro srovnání v testech a měření. */
  kin: true,
  /** Diplomacie ve výzkumu: 1 = pachovou značku smí nabídnout jen rod, který zná Znamení; 2 = navíc otevřené hranice a spojenectví jen rod, který zná Zvykové právo (změřeno a zamítnuto, viz NAPADY.md); 0 = vypnuto. */
  diploTech: 1,
  /** Jednotka stojí sídlo obyvatele (jako stěhovaví) a sídlo s jedním ji nevyrobí: 0 = jen stěhovaví, 1 = každá jednotka, 2 = jen bojové (hrabáči a krosnář ne). */
  unitPop: 2,
  /** K unitPop: 1 = jednotka rozpuštěná ve vlastním sídle mu obyvatele vrátí (do stropu obyvatel). */
  unitPopBack: 1,
  /** Násobek jídla na dalšího obyvatele (jen pro měření růstu, scripts/rust.mjs). */
  growthCost: 1,
  /** Jídlo, které má každé sídlo navíc ke středu a polím. */
  cityFood: 1,
}

/** Cesta: v lese a pahorkatině se staví déle; řeku překlene až lávka, která umí rod s Tesařstvím. */
export const ROAD = { name: 'Stezka', verb: 'Vyšlapat stezku', turns: 2, rough: 3, tech: 'wheel' as TechId, bridgeTech: 'construction' as TechId }

/**
 * Obchodní stezky. Krosnář dojde k jinému městu a založí stezku z města, kde vznikl; ta pak vynáší žaludy každý tah.
 * Výnos = `base` + vzdálenost (1 za každých `distStep` polí trasy, nejvýš `distMax`) + suroviny, které má cílové město
 * a výchozí ne (nejvýš `resMax`) + `foreign` za cizí město. Majitel cizího cílového města dostává `partner`.
 */
export const TRADE = {
  tech: 'currency' as TechId,
  base: 2, distStep: 5, distMax: 3, resMax: 3, foreign: 2, partner: 2,
  /** Stezka do cizího rodu vynáší víc, když s ním máte pachovou značku a otevřené hranice. */
  embassy: 1, open: 1,
  /** Stezka do svobodného kmene: tolik toho, čím kmen je, pro výchozí sídlo, a bod vztahu jednou za `tribeRel` tahů (do hranice spojenectví). */
  tribe: 2, tribeRel: 8,
  /** Zdrojů strategické suroviny, které přiveze stezka do cizího sídla s ložiskem (0 = vypnuto); 1 = vlastní stezka do sídla rodu je smlouva, kterou válka porušuje. */
  carry: 1, treaty: 1,
  /** Počet stezek rodu: `slots` + jedna za každý karavanseraj. */
  slots: 2, slotBuilding: 'caravanserai' as BuildingId,
  /** Nejdelší trasa v polích. */
  maxPath: 40,
  /** Přepadení: kořist v žaludech a na kolik tahů stezka přestane vynášet. */
  loot: 20, downTurns: 8,
  /** Křečci (Kupecké stezky): o kolik vynáší každá jejich stezka víc. */
  hamster: 1,
}

/** Povýšení: Výcvik přidává sílu vždy, Zocelení jen napadené jednotce (díl síly za každé povýšení). */
export const PROMO_DRILL = 0.15, PROMO_GUARD = 0.2
export type PromoId = 'drill' | 'guard' | 'medic' | 'march'
export const PROMOS: Record<PromoId, { name: string; desc: string }> = {
  drill: { name: 'Výcvik', desc: '+15 % síly vždy: když jednotka útočí (zblízka i střelbou), i když je napadena.' },
  guard: { name: 'Zocelení', desc: '+20 % síly, když je jednotka napadena. S Výcvikem se sčítá.' },
  medic: { name: 'Ranhojič', desc: 'Léčí se o 10 životů každý tah, i když šla nebo bojovala, i v zimě na cizím území. K léčení odpočinkem se přičítá.' },
  march: { name: 'Pochodník', desc: '+1 pohyb a terén ji nezdrží: les, kopce, houští ani brod přes řeku.' },
}
export const PROMO_IDS = Object.keys(PROMOS) as PromoId[]
/** Kolikrát smí jednotka vzít totéž povýšení; účinky se sčítají. */
export const PROMO_MAX = 2
/** Zkušenosti potřebné na 1., 2. a 3. povýšení. */
export const XP_LEVELS = [10, 25, 45]

export interface UnitDef {
  name: string
  desc: string
  cost: number
  move: number
  str: number
  ranged?: number
  range?: number
  civilian?: boolean
  mounted?: boolean
  tech?: TechId
  needs?: ResourceId
  /** Unikátní jednotka: kterou běžnou nahrazuje a pro koho. Nahrazenou rod nestaví a v textech ani encyklopedii ji nevidí. */
  replaces?: UnitId
  nation?: NationId
  antiMounted?: boolean
  /** Těžká pěchota: bonus proti pěchotě s bodci. */
  antiSpear?: boolean
  siege?: boolean
  /** Stroj, který sám neútočí a jezdí s pěchotou: smí stát na jednom poli s jednou bojovou jednotkou (kláda, věž). */
  engine?: boolean
  /** Kláda: pěchotě útočící na město, u kterého stojí, přidává sílu a hradbám plnou ránu. */
  ram?: boolean
  /** Posed: jednotka na jejím poli při útoku na sousední město přeleze palisády. */
  tower?: boolean
  ignoreTerrain?: boolean
  /** Havěť, která nebojuje: veverka jen krade žaludy (viz `SQUIRREL`). */
  thief?: boolean
  /** Havěť z vody: labuť přiveze morská prasátka nebo veverku a pak žere jídlo ze břehu (viz `SWAN`). Sama neútočí; zbavit se jí jde jen zabitím. */
  swan?: boolean
  sight?: number
  /** Plavidlo: pohybuje se jen po vodě. */
  naval?: boolean
  /** Plavidlo smí na otevřený oceán. */
  ocean?: boolean
  /** Na co lze jednotku za žaludy přezbrojit (první dostupná možnost). */
  upgrade?: UnitId[]
}

export const UNITS: Record<UnitId, UnitDef> = {
  settler: { name: 'Stěhovaví', desc: 'Založí nové město.', cost: 62, move: 2, str: 0, civilian: true },
  trader: { name: 'Krosnář', desc: 'Dojde k jinému sídlu a založí obchodní stezku ze sídla, kde vznikl. Stezka pak každý tah vynáší žaludy; ze svobodného kmene nosí i to, čím kmen je, a sbližuje vás s ním.', cost: 40, move: 2, str: 0, civilian: true, tech: 'currency' },
  worker: { name: 'Hrabáči', desc: 'Vylepšují pole, stavějí stezky a opravují, co nepřítel vyplenil.', cost: 45, move: 2, str: 0, civilian: true },
  scout: { name: 'Čenich', desc: 'Rychlý průzkumník, terén ho nezpomaluje.', cost: 22, move: 3, str: 5, ignoreTerrain: true, sight: 3, upgrade: ['horseman'] },
  warrior: { name: 'Rváč', desc: 'Základní pěchota.', cost: 28, move: 2, str: 8, upgrade: ['swordsman', 'spearman'] },
  spearman: { name: 'Bodlinář', desc: 'Pěchota s bodci, +50 % proti rychlým útočníkům.', cost: 42, move: 2, str: 11, tech: 'bronze', antiMounted: true, upgrade: ['swordsman'] },
  archer: { name: 'Prakovník', desc: 'Vrhá kameny na 2 pole, v boji zblízka slabý.', cost: 40, move: 2, str: 5, ranged: 8, range: 2, tech: 'archery', upgrade: ['crossbow'] },
  crossbow: { name: 'Vrhač žaludů', desc: 'Těžký střelec: vrhá na 2 pole a prorazí i krunýř.', cost: 68, move: 2, str: 8, ranged: 13, range: 2, tech: 'armory' },
  horseman: { name: 'Běžec', desc: 'Rychlý útočník. Vyžaduje kozly.', cost: 58, move: 4, str: 12, mounted: true, tech: 'riding', needs: 'horses', upgrade: ['knight'] },
  swordsman: { name: 'Drápník', desc: 'Těžká pěchota. Vyžaduje křemen. +25 % proti pěchotě s bodci.', cost: 56, move: 2, str: 15, tech: 'iron', needs: 'iron', upgrade: ['manatarms'], antiSpear: true },
  catapult: { name: 'Vrhač šišek', desc: 'Dobývá na dálku: trojnásobný účinek proti městům, proti jednotkám poloviční.', cost: 72, move: 2, str: 4, ranged: 9, range: 2, tech: 'math', siege: true, upgrade: ['trebuchet'] },
  chariot: { name: 'Vozka', desc: 'Rychlý střelecký povoz. Nepotřebuje kozly.', cost: 54, move: 4, str: 7, ranged: 9, range: 2, mounted: true, tech: 'riding', replaces: 'horseman', nation: 'aur' },
  axeman: { name: 'Sekáč', desc: 'Silnější než běžná těžká pěchota a nepotřebuje křemen. +25 % proti pěchotě s bodci.', cost: 52, move: 2, str: 16, tech: 'iron', replaces: 'swordsman', nation: 'khar', upgrade: ['manatarms'], antiSpear: true },
  hoplite: { name: 'Štítonoš', desc: 'Odolná stěna štítů, +50 % proti rychlým útočníkům; spojení v šik či voj se brání o 25 % lépe.', cost: 42, move: 2, str: 13, tech: 'bronze', antiMounted: true, replaces: 'spearman', nation: 'thal' },
  raider: { name: 'Štvanec', desc: 'Lehký útočník plání: levnější a silnější než běžný rychlý útočník. Vyžaduje kozly.', cost: 50, move: 4, str: 13, mounted: true, tech: 'riding', needs: 'horses', replaces: 'horseman', nation: 'tark', upgrade: ['knight'] },
  camel: { name: 'Lícní střelec', desc: 'Střelec v běhu: rychlejší než běžný střelec, zblízka slabý.', cost: 42, move: 3, str: 6, ranged: 8, range: 2, mounted: true, tech: 'archery', replaces: 'archer', nation: 'zahi', upgrade: ['crossbow'] },
  ballista: { name: 'Vrhač kůlů', desc: 'Dobývá na dálku s dostřelem 3 pole: trojnásobný účinek proti městům, proti jednotkám poloviční.', cost: 76, move: 2, str: 4, ranged: 9, range: 3, tech: 'math', siege: true, replaces: 'catapult', nation: 'morv', upgrade: ['trebuchet'] },
  templar: { name: 'Strážce svitků', desc: 'Stráž svitků: na vlastním území se brání o 25 % lépe.', cost: 30, move: 2, str: 9, upgrade: ['swordsman', 'spearman'], replaces: 'warrior', nation: 'lume' },
  hunter: { name: 'Stopař', desc: 'Rychlý střelec s delším rozhledem.', cost: 40, move: 3, str: 6, ranged: 9, range: 2, tech: 'archery', replaces: 'archer', nation: 'sylv', sight: 3, upgrade: ['crossbow'] },
  ram: { name: 'Kláda', desc: 'Do boje nejde a jezdí s pěchotou: smí stát na jednom poli s bojovou jednotkou, která ji kryje. Stojí-li hned u nepřátelského města, má vaše pěchota při útoku na to město +50 % síly, palisády od ní berou plnou ránu a vaše jednotky hned u města mají +50 % obrany.', cost: 40, move: 2, str: 4, tech: 'bronze', siege: true, engine: true, ram: true, upgrade: ['tower'] },
  tower: { name: 'Posed', desc: 'Do boje nejde a jezdí s pěchotou: smí stát na jednom poli s bojovou jednotkou, která z něj vykukuje. Ta při útoku na sousední město přeleze palisády – rána jde rovnou na obránce a palisády městu nepřidají obranu. Proti odvetě i vrhům z palisád se navíc brání o 50 % lépe.', cost: 64, move: 2, str: 6, tech: 'engineering', siege: true, engine: true, tower: true },
  manatarms: { name: 'Pancéřník', desc: 'Pěchota v plném krunýři, nejsilnější v boji zblízka. Vyžaduje křemen. +25 % proti pěchotě s bodci.', cost: 84, move: 2, str: 20, tech: 'steel', needs: 'iron', antiSpear: true },
  knight: { name: 'Trkač na kozlu', desc: 'Těžký rychlý útočník. Vyžaduje kozly.', cost: 88, move: 4, str: 21, mounted: true, tech: 'chivalry', needs: 'horses' },
  trebuchet: { name: 'Velký prak', desc: 'Těžké dobývání na dálku s dostřelem 3 pole: trojnásobný účinek proti městům, proti jednotkám poloviční.', cost: 98, move: 2, str: 5, ranged: 13, range: 3, tech: 'siegecraft', siege: true },
  squirrel: { name: 'Veverka', desc: 'Havěť z lesa: nebojuje, jen krade žaludy u sídel. Kdo ji chytí, dostane všechno, co nakradla.', cost: 0, move: 3, str: 3, ignoreTerrain: true, thief: true, nation: 'barb' },
  guinea: { name: 'Morské prasátko', desc: 'Havěť z moře: vystupuje z labutí a táhne na nejbližší sídlo. Mluví slovensky.', cost: 0, move: 2, str: 9, nation: 'barb' },
  swan: { name: 'Labuť', desc: 'Havěť z vody: přiveze morská prasátka nebo veverku a pak žere jídlo ze břehu, dokud ji někdo nezabije. Sama neútočí, ale brání se; zblízka na ni dosáhne i pěšák ze břehu.', cost: 0, move: 4, str: 4, naval: true, swan: true, nation: 'barb' },
  galley: { name: 'Vor', desc: 'Válečné plavidlo pro boj zblízka. Drží se pobřežních vod.', cost: 46, move: 4, str: 11, tech: 'sailing', naval: true, upgrade: ['trireme'] },
  trireme: { name: 'Velký vor', desc: 'Těžké plavidlo se střelci: vrhá na 2 pole, i na břeh a na města. Smí na hlubinu.', cost: 76, move: 5, str: 12, ranged: 11, range: 2, tech: 'navigation', naval: true, ocean: true, sight: 3 },
}

/** Divy hvozdu: stavby, které stojí na vlastním poli a na světě smí být každá jen jednou (pravidla v `marvel.ts`). */
export type MarvelId = 'dam' | 'anthill' | 'honey' | 'burrow' | 'vault' | 'owlnest' | 'circle' | 'roots' | 'beacon' | 'icecave' | 'mazeroot' | 'mound' | 'scarecrow' | 'belfry' | 'amber' | 'machine'
export interface BuildingDef { name: string; desc: string; cost: number; tech?: TechId; maint: number; /** Přestavba: stavba jde postavit jen v sídle, kde stojí tato nižší stavba téže řady. Nižší stavba zůstává a její účinek platí dál; sídlo jen ukazuje nejvyšší stupeň řady. */ upgrades?: BuildingId }
// Ceny rostou se stupněm výzkumu rychleji než výroba měst: stavby do 2. stupně jsou levné (30–60), od 3. stupně
// zdražují (zhruba +25 %, +50 %, +80 % a +110 % proti původní řadě), aby pozdní stavba trvala městu podobně dlouho
// jako raná a byla dražší než jednotka téhož stupně. Přestavby (`upgrades`) nižší stavby stojí zhruba polovinu:
// sídlo už za základ řady zaplatilo a pozdních staveb bylo víc, než se stihlo postavit (měření v NAPADY.md, 14. 12. 2026).
// Hlídá to tests/costs.test.ts.
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  monument: { name: 'Totem', desc: '+2 kultura (rychlejší růst hranic).', cost: 30, maint: 0 },
  granary: { name: 'Zásobárna', desc: '+2 jídlo.', cost: 48, tech: 'agriculture', maint: 1 },
  workshop: { name: 'Hrabárna', desc: '+2 výroba.', cost: 60, tech: 'mining', maint: 1 },
  mill: { name: 'Vodní mlýnek', desc: '+1 výroba z každého obdělávaného pole u řeky. Jen ve městě u řeky.', cost: 56, tech: 'wheel', maint: 1 },
  market: { name: 'Trh pod lípou', desc: '+2 žaludy a +25 % žaludů města.', cost: 82, tech: 'currency', maint: 0 },
  library: { name: 'Síň svitků', desc: '+3 věda.', cost: 58, tech: 'writing', maint: 1 },
  walls: { name: 'Palisády', desc: 'Palisády se 100 body, které berou rány místo obránců, a +40 % obrana města, dokud stojí.', cost: 50, tech: 'masonry', maint: 0 },
  barracks: { name: 'Cvičiště', desc: 'Nové jednotky jsou veteráni (+15 % síla).', cost: 65, tech: 'tactics', maint: 1 },
  temple: { name: 'Svatyně', desc: '+3 kultura, +1 žalud.', cost: 70, tech: 'mysticism', maint: 0 },
  aqueduct: { name: 'Strouha', desc: 'Město smí růst přes 6 obyvatel (u řeky přes 8) až do 12. Po růstu zůstane městu 40 % zásob jídla.', cost: 98, tech: 'construction', maint: 1 },
  academy: { name: 'Dutina mudrců', desc: '+3 věda a +15 % vědy města.', cost: 132, tech: 'philosophy', maint: 1 },
  court: { name: 'Sněmovní pařez', desc: '+4 žaludy.', cost: 105, tech: 'law', maint: 0 },
  harbor: { name: 'Přístaviště', desc: '+1 jídlo z každého obdělávaného vodního pole a +2 žaludy. Jen v pobřežním městě.', cost: 54, tech: 'sailing', maint: 1 },
  bastion: { name: 'Trnitý val', desc: 'Dalších 100 bodů palisád a +25 % obrana města.', cost: 150, tech: 'engineering', maint: 1, upgrades: 'walls' },
  bank: { name: 'Žaludnice', desc: '+3 žaludy a +20 % žaludů města.', cost: 105, tech: 'banking', maint: 0, upgrades: 'market' },
  caravanserai: { name: 'Hospoda u stezky', desc: '+3 žaludy, je-li město spojené stezkou, řekou nebo přístavištěm s hlavním městem. Rod smí mít o jednu obchodní stezku víc.', cost: 105, tech: 'commerce', maint: 0 },
  armory: { name: 'Zbrojná nora', desc: 'Nové bojové jednotky začínají s 10 zkušenostmi.', cost: 66, tech: 'armory', maint: 1, upgrades: 'barracks' },
  shipyard: { name: 'Vorárna', desc: 'Plavidla se tu stavějí o polovinu rychleji. Jen v pobřežním městě.', cost: 114, tech: 'shipbuilding', maint: 1 },
  guildhall: { name: 'Řemeslné doupě', desc: '+2 výroba a +1 výroba za každé 4 obyvatele.', cost: 172, tech: 'guilds', maint: 1 },
  university: { name: 'Vysoká síň', desc: '+3 věda a +2 výroba (učni).', cost: 100, tech: 'education', maint: 2, upgrades: 'library' },
  amphitheater: { name: 'Zpěvná mýtina', desc: '+4 kultura.', cost: 108, tech: 'architecture', maint: 1, upgrades: 'temple' },
  observatory: { name: 'Hvězdná větev', desc: '+2 věda; další +2, stojí-li město na pahorkatině nebo hned u hor.', cost: 218, tech: 'astronomy', maint: 1 },
  dryer: { name: 'Sušárna', desc: '+1 jídlo z každého obdělávaného záhonu a ohrady.', cost: 60, tech: 'pottery', maint: 1 },
  sawmill: { name: 'Pila', desc: '+1 výroba z každé obdělávané dřevárny a lomu.', cost: 124, tech: 'math', maint: 1 },
  pantry: { name: 'Zimní spíž', desc: '+3 jídlo. V zimě město nepřijde hladem o obyvatele.', cost: 86, tech: 'engineering', maint: 1, upgrades: 'granary' },
  sewer: { name: 'Odvodňovací stoka', desc: 'Město smí růst přes 12 obyvatel.', cost: 198, tech: 'engineering', maint: 1, upgrades: 'aqueduct' },
  shelter: { name: 'Kryt pod kořeny', desc: 'Obří žalud vezme sídlu jen 3\u00a0obyvatele místo 6, sídlo po zásahu nezanikne a přijde jen o\u00a0palisády, ne o\u00a0další stavby.', cost: 200, tech: 'architecture', maint: 1 },
  wonder: { name: 'Velký sněm', desc: 'Div hvozdu. Stavět se nedá; stojí jen v Dubové tvrzi, a kdo ji dobude a udrží 15 tahů, vyhrává.', cost: 800, tech: 'calendar', maint: 0 },
  oak: { name: 'Projekt Starý dub', desc: 'Vědecký projekt, ne stavba: zakládá se ve výzkumu. Sazenici zasadíte hned na kterékoli volné pole svého území a roste vědou rodu místo výzkumu, ve třech stupních. Stojí 600 vědy a 8 žaludů za každý tah; bez žaludů projekt stojí, ale nehroutí se. V zimě strom neroste a věda projektu se mění na žaludy (1 žalud za 2 vědy). Sazenice je tajemství: ví o ní jen spojenec a kdo na ni dohlédne; dospělý dub vidí všichni. Dospělý dub dává rodu obří žaludy pro žaludové praky. Rod smí mít jeden; nepřátelské pěší vojsko ho může pokácet i s vloženou vědou a kdo získá pole pod ním, získá i strom. Pozor: soupeři na dosah, kteří se o rostoucím stromu dozvědí, proti němu vytáhnou do války; lovci stromů i přes smlouvy. Vojsko si připravte předem a cizí čenichy držte dál.', cost: 500, tech: 'calendar', maint: 0 },
  anthill: { name: 'Mraveniště tisíce chodeb', desc: 'Hrabáči rodu dokončí každou práci o\u00a0tah dřív a\u00a0sídlo divu má +1 výrobu za každé 3\u00a0obyvatele. Místo: les.', cost: 130, tech: 'forestry', maint: 0 },
  scarecrow: { name: 'Strašák', desc: 'Havěť se rodu vyhýbá: veverky ani labutě k\u00a0jeho sídlům nechodí. Sídlo divu má +1 jídlo z\u00a0každého obdělávaného záhonu. Místo: pole hned vedle vlastního záhonu.', cost: 130, tech: 'wheel', maint: 0 },
  honey: { name: 'Medová klenba', desc: 'Záhony rodu v\u00a0zimě o\u00a0jídlo nepřicházejí a\u00a0sídlo divu má +2 jídlo. Místo: louka bez lesa.', cost: 170, tech: 'pottery', maint: 0 },
  beacon: { name: 'Světluščí maják', desc: 'Plavidla rodu mají +1 pohyb a\u00a0sídlo divu +3 žaludy. Místo: souš hned u\u00a0vody.', cost: 170, tech: 'navigation', maint: 0 },
  mazeroot: { name: 'Bludný kořen', desc: 'Vojsko rodu, se kterým válčíte, platí na vašem území za každý krok o\u00a0bod pohybu víc. Místo: les.', cost: 170, tech: 'masonry', maint: 0 },
  circle: { name: 'Kamenný kruh úplňku', desc: 'Při dostavění dostane rod kulturu na další tradici. Sídlo divu má +4 kulturu. Místo: pahorkatina, která nesousedí s\u00a0žádným sídlem.', cost: 210, tech: 'mysticism', maint: 0 },
  icecave: { name: 'Ledová sluj', desc: 'Jednotky rodu se v\u00a0zimě léčí odpočinkem i\u00a0mimo vlastní území. Místo: pahorkatina hned u\u00a0hor.', cost: 210, tech: 'tactics', maint: 0 },
  dam: { name: 'Velká bobří hráz', desc: 'Sídlo divu má +1 jídlo z\u00a0každého obdělávaného pole u\u00a0řeky. Místo: pole u\u00a0řeky.', cost: 210, tech: 'construction', maint: 0 },
  mound: { name: 'Mohyla předků', desc: 'Nové bojové jednotky rodu začínají s\u00a010 zkušenostmi navíc. Místo: pláně bez lesa.', cost: 210, tech: 'iron', maint: 0 },
  machine: { name: 'Rezavý stroj', desc: 'Pozůstatek lidí. Sídlo divu staví dobývací stroje dvojnásobnou výrobou. Místo: pole hned vedle vlastního lomu.', cost: 210, tech: 'math', maint: 0 },
  owlnest: { name: 'Soví hnízdo', desc: 'Sídlo divu má +4 vědu a\u00a0všechna sídla rodu vidí o\u00a02\u00a0pole dál. Místo: souš hned u\u00a0hor.', cost: 260, tech: 'philosophy', maint: 0 },
  vault: { name: 'Žaludová pokladnice', desc: 'Pokladna rodu nese úrok: 3\u00a0% žaludů za tah, nejvýš 15. Křečkům se úrok sčítá s\u00a0jejich vlastním. Místo: pole hned vedle vlastního sídla.', cost: 260, tech: 'commerce', maint: 0 },
  roots: { name: 'Paměť kořenů', desc: 'Technologie, kterou už znají aspoň dva jiné rody, stojí o\u00a0čtvrtinu méně vědy. Místo: les, který sousedí aspoň se třemi dalšími lesy.', cost: 310, tech: 'education', maint: 0 },
  burrow: { name: 'Velká krtčí štola', desc: 'Pozemní jednotky rodu projdou chodbou z\u00a0vlastního sídla do jiného vlastního sídla do 6\u00a0polí za jediný tah. Jezevcům chodby dosáhnou o\u00a03\u00a0pole dál. Místo: pahorkatina.', cost: 310, tech: 'engineering', maint: 0 },
  belfry: { name: 'Zvonice v\u00a0rozvalinách', desc: 'Pozůstatek lidí. Zvon varuje před útokem: všechna sídla rodu mají +15\u00a0% obranu. Místo: pahorkatina.', cost: 310, tech: 'steel', maint: 0 },
  amber: { name: 'Jantarová síň', desc: 'Pozůstatek lidí. Rod smí mít o\u00a0jednu obchodní stezku víc a\u00a0každá jeho stezka vynáší +1 žalud. Místo: pole se stezkou.', cost: 360, tech: 'guilds', maint: 0 },
  sling: { name: 'Velký žaludový prak', desc: 'Nepohyblivý prak: vyrobí ho sídlo a postavíte ho na kterékoli volné pole svého území. S dospělým Starým dubem dostřelí obřím žaludem kamkoli na mapě: zásah zničí jednotky, sídlu vezme 6 obyvatel a palisády a kraj zaroste houštím. Odpal stojí 120 žaludů a prak se pak 5 tahů nabíjí. Praků smí být víc.', cost: 200, tech: 'astronomy', maint: 0 },
}

/**
 * Projekt Starý dub: strom dorůstá po stupních (0 sazenice, 1 doubek, 2 dub, 3 Starý dub = dospělý), prak střílí jen s dospělým stromem.
 * `shot` = cena odpalu v žaludech, `reload` = tahy nabíjení, `pop` = kolik obyvatel zásah sídlu vezme (sídlo, které jich víc nemá, zanikne),
 * `splash` = ztráta životů jednotek na sousedních polích, `wild` = kolik tahů zůstane kraj zarostlý houštím, `ruin` = kolik staveb zásah zničí,
 * `attFirst` a `attNext` = o kolik se po prvním a každém dalším odpalu zhorší vztah všech rodů ke střelci.
 */
/**
 * Veverky: druhá havěť vedle krysáků. Nebojují a nic neplení, jen kradou žaludy z pokladnice rodu.
 * `from` = od kterého tahu se objevují, `every` = po kolika tazích podle obtížnosti (na podzim dvakrát častěji, v zimě vůbec),
 * `rich` = kolik žaludů musí rod mít, aby za ním veverka šla, `share` = jaký díl pokladnice při jedné krádeži zmizí
 * (nejméně `min`, nejvíc `max`), `bag` = po kolika krádežích uteče, `reach` = jak daleko za sídlem vyrazí,
 * `lost` = po kolika tazích na útěku zmizí, i když ji někdo pronásleduje.
 */
export const SQUIRREL = { from: 15, every: { easy: 16, normal: 11, hard: 9, brutal: 7 }, rich: 30, share: 0.1, min: 5, max: 25, bag: 2, reach: 12, lost: 6 }
/** Labuť: kolik jídla sežere za každé sousední pole břehu, jak daleko od sídla se drží (ne hned vedle něj) a jak často místo krysáků přiveze veverku. */
export const SWAN = { eat: 2, away: 2, squirrel: 0.35 }
/** `shelterPop`: tolik obyvatel vezme zásah sídlu s Krytem pod kořeny (a sídlo nezanikne). `scoreStage`, `scoreRaze`: body do skóre za každý stupeň vlastního stromu a za každé sídlo srovnané se zemí. */
/** `cost` = věda na celý projekt (v běžné hře; s délkou hry se mění jako technologie), `fee` = žaludy za každý tah, kdy projekt běží, `winterRate` = kolik žaludů dá v zimě jedna věda projektu. */
export const OAK = { stages: 3, cost: 600, fee: 8, winterRate: 0.5, shot: 120, reload: 5, pop: 6, splash: 60, wild: 10, ruin: 2, attFirst: -20, attNext: -10, shelterPop: 3, scoreStage: 10, scoreRaze: 20 }
export const OAK_STAGES = ['Sazenice', 'Doubek', 'Dub', 'Starý dub']

/** Věda města: tolik za obyvatele (zaokrouhleno nahoru), pevný přínos knihovny a univerzity, díl, o který vědu města zvedá akademie, a soví přídavek za síň svitků a svatyni (pevná věda a díl vědy sídla za každou). */
export const SCI = { perPop: 0.5, library: 3, university: 3, universityProd: 2, observatory: 2, observatorySite: 2, academy: 0.15, owlFlat: 1, owlShare: 0.25 }

/** Heuréka: splněný úkol zlevní technologii o tento díl; rod `nation` má díl vyšší. */
export const EUREKA_SHARE = 0.4
export const EUREKA_BONUS = { nation: 'lume' as NationId, share: 0.5 }
/** Úkol každé technologie (pevný, stejný v každé hře). Vyhodnocuje se v pravidlech (`eurekaMet`). */
export const EUREKA: Partial<Record<TechId, string>> = {
  agriculture: 'Mějte na svém území obilí.',
  husbandry: 'Mějte na svém území kozly nebo zvěř.',
  mining: 'Mějte na svém území tři pole pahorkatiny.',
  archery: 'Zničte nepřátelskou jednotku.',
  sailing: 'Založte město na pobřeží.',
  pottery: 'Založte záhon.',
  wheel: 'Mějte dvě města.',
  bronze: 'Vypalte krysí brloh.',
  masonry: 'Vyhrabejte lom.',
  forestry: 'Mějte na svém území čtyři lesní pole.',
  writing: 'Potkejte jiný rod.',
  fishing: 'Mějte na svém území ryby.',
  mysticism: 'Postavte totem.',
  riding: 'Postavte ohradu.',
  iron: 'Vyhrabejte dva lomy.',
  tactics: 'Mějte jednotku s povýšením.',
  construction: 'Mějte město se šesti obyvateli.',
  currency: 'Nastřádejte 100 žaludů.',
  navigation: 'Postavte přístaviště.',
  philosophy: 'Přijměte tři tradice.',
  commerce: 'Postavte trh pod lípou.',
  armory: 'Postavte cvičiště.',
  math: 'Mějte síň svitků ve dvou městech.',
  irrigation: 'Mějte tři záhony.',
  law: 'Mějte čtyři města.',
  shipbuilding: 'Mějte dvě plavidla.',
  education: 'Postavte dutinu mudrců.',
  steel: 'Mějte lom na křemeni.',
  engineering: 'Postavte strouhu.',
  guilds: 'Mějte tři trhové vsi.',
  architecture: 'Mějte svatyni ve dvou městech.',
  astronomy: 'Postavte vysokou síň.',
  chivalry: 'Mějte dva rychlé útočníky.',
  siegecraft: 'Mějte dva dobývací stroje.',
  banking: 'Nastřádejte 300 žaludů.',
  calendar: 'Postavte hvězdnou větev.',
}
/** Běžná délka hry; ceny výzkumu jsou nastavené na ni a s jinou délkou se úměrně mění. Do 14. 12. 2026 to bylo 160 tahů při stejných cenách: strom výzkumu končí kolem 150. tahu a posledních 50 tahů je na Starý dub a praky. */
export const BASE_TURNS = 200
/** Volby délky hry v nové hře. */
export const GAME_LENGTHS: [number, string, string][] = [
  [100, 'Krátká', 'Rychlá partie: výzkum je o polovinu levnější.'],
  [200, 'Běžná', 'Výchozí tempo: strom výzkumu vystačí zhruba na tři čtvrtiny hry, závěr patří Starému dubu a žaludovým prakům.'],
  [250, 'Dlouhá', 'Výzkum je o čtvrtinu dražší, na každý věk je víc času.'],
  [300, 'Epická', 'Výzkum je o polovinu dražší; války a stavby mají v každém věku dost prostoru.'],
]
/**
 * Rodová stavba: obdoba běžné stavby, kterou rod staví místo ní. V seznamu staveb města je uložená pod jménem běžné stavby
 * (`base`), takže vše, co se na ni ptá (úkoly, heuréky, počítač), funguje dál; rod jí jen dává jiné jméno a něco navíc.
 */
export interface NationBuildingDef { base: BuildingId; name: string; desc: string; food?: number; prod?: number; gold?: number; sci?: number; culture?: number; /** Zkušenosti navíc pro nové bojové jednotky. */ xp?: number; /** Sleva na rychlí útočníci stavěné v tomto městě. */ mountedDiscount?: number }
export const NATION_BUILDING: Partial<Record<NationId, NationBuildingDef>> = {
  aur: { base: 'granary', name: 'Bobří hrad', desc: '+3 jídlo a +1 kultura.', food: 1, culture: 1 },
  khar: { base: 'workshop', name: 'Kutací sluj', desc: '+3 výroba a nové bojové jednotky začínají s 5 zkušenostmi navíc.', prod: 1, xp: 5 },
  thal: { base: 'harbor', name: 'Maják na kůlech', desc: '+1 jídlo z každého obdělávaného vodního pole, +4 žaludy a +1 výroba. Jen v pobřežním městě.', gold: 2, prod: 1 },
  sylv: { base: 'monument', name: 'Posvátný háj', desc: '+3 kultura a +1 jídlo.', culture: 1, food: 1 },
  tark: { base: 'barracks', name: 'Vůdcovo doupě', desc: 'Nové jednotky jsou veteráni (+15 % síla) a rychlí útočníci tu stojí o čtvrtinu méně.', mountedDiscount: 0.25 },
  zahi: { base: 'market', name: 'Velká spižírna', desc: '+4 žaludy a +25 % žaludů města.', gold: 2 },
  morv: { base: 'aqueduct', name: 'Kamenná strouha', desc: 'Město smí růst přes 6 obyvatel (u řeky přes 8) až do 12. Po růstu zůstane městu 40 % zásob jídla; +2 výroba.', prod: 2 },
  lume: { base: 'library', name: 'Svitkovna', desc: '+4 věda a +1 kultura.', sci: 1, culture: 1 },
}
/** Rodová stavba, je-li `id` právě ta, kterou rod nahrazuje. */
export function nationBuilding(nation: NationId | undefined, id: BuildingId): NationBuildingDef | null {
  const nb = nation ? NATION_BUILDING[nation] : undefined
  return nb && nb.base === id ? nb : null
}
/** Jméno obrázku stavby (bez přípony): národní stavba má vlastní `b_n_<národ>`. */
export const buildingIcon = (id: BuildingId, nation?: NationId): string => nationBuilding(nation, id) ? `b_n_${nation}` : `b_${id}`
export const buildingName = (id: BuildingId, nation?: NationId): string => nationBuilding(nation, id)?.name ?? BUILDINGS[id].name
export const buildingDesc = (id: BuildingId, nation?: NationId): string => (nationBuilding(nation, id)?.desc ?? BUILDINGS[id].desc) + upgradeNote(id, nation)
/** Dovětek popisu přestavby: kterou stavbu sídlo potřebuje a že o její účinek nepřijde. */
export const upgradeNote = (id: BuildingId, nation?: NationId): string => { const u = BUILDINGS[id].upgrades; return u ? ` Přestavba: jde postavit jen v sídle se stavbou ${buildingName(u, nation)}; její účinek zůstává a tento se k němu přičte.` : '' }
/** Stavby sídla, jak je ukazuje rozhraní: z každé řady přestaveb jen nejvyšší stojící stupeň. */
export const shownBuildings = (built: BuildingId[]): BuildingId[] => built.filter(b => !built.some(o => BUILDINGS[o].upgrades === b))
/** Nižší stupně řady pod stavbou `id` (od nejbližšího), které v sídle stojí. */
export function upgradeBases(id: BuildingId, built: BuildingId[]): BuildingId[] { const out: BuildingId[] = []; for (let u = BUILDINGS[id].upgrades; u && built.includes(u); u = BUILDINGS[u].upgrades) out.push(u); return out }

/** Rodová jednotka nestárne: za každý věk, o který rod pokročil za věk jejího objevu, má o tento díl víc síly i ceny. */
export const UNIQUE_SCALE = 0.2

export interface TechDef { name: string; tier: number; row: number; cost: number; req: TechId[]; unlocks: string; /** Lze zkoumat opakovaně; každé další kolo je dražší. */ repeat?: boolean }
/**
 * Cena technologie podle sloupce stromu (1–9) a opakovatelné Správy hvozdu (10). Ke Kalendáři hvozdu vede 31 z 36
 * technologií, proto jsou sloupce levnější, než byly stupně starého stromu: cesta ke Kalendáři má stát podobně jako dřív.
 */
const C = [0, 16, 32, 48, 72, 96, 128, 168, 216, 270, 500]
/** O kolik zdraží opakovatelná technologie s každým dokončením. */
export const REPEAT_STEP = 150
/**
 * Strom ve vrstvách (14. 12. 2026): devět sloupců, každý předpoklad je přesně ze sloupce těsně před technologií, takže
 * žádná čára nevede přes sloupec a nic nejde přeskočit. Řádky jsou větve: 0 vědění, 1 stezky a žaludy, 2 dřevo a stavby,
 * 3 zbraně, 4 voda – ale větve se proplétají a ke Kalendáři hvozdu se sbíhají všechny kromě kupecké:
 * Kůly vedou k Tesařství, Sedlání a Kůly k Válečnému šiku, Hvězdná plavba k Počtům, Počty ke Stavbě vorů, a Hvězdopravectví
 * (Velký žaludový prak) chce Klenby z kořenů i Dobývání – bez Velkého praku není ani ten žaludový.
 * Mimo cestu zůstává jen kupecký konec (Výměnný obchod, Zvykové právo, Řemeslné tlupy, Úvěr) a Čest hvozdu.
 * První stavby jsou už v 1. sloupci (Zásobárna, Hrabárna, Přístaviště).
 */
export const TECHS: Record<TechId, TechDef> = {
  agriculture: { name: 'Sběr semen', tier: 1, row: 0, cost: C[1], req: [], unlocks: 'Záhony, Zásobárna' },
  husbandry: { name: 'Pastevectví', tier: 1, row: 1, cost: C[1], req: [], unlocks: 'Ohrady (kozli, zvěř)' },
  archery: { name: 'Praky', tier: 1, row: 2, cost: C[1], req: [], unlocks: 'Prakovník' },
  mining: { name: 'Hrabání', tier: 1, row: 3, cost: C[1], req: [], unlocks: 'Lomy, Hrabárna' },
  sailing: { name: 'Vorařství', tier: 1, row: 4, cost: C[1], req: [], unlocks: 'Vor, přístaviště, plavba' },
  writing: { name: 'Znamení', tier: 2, row: 0, cost: C[2], req: ['agriculture'], unlocks: 'Síň svitků, pachová značka' },
  wheel: { name: 'Trakař', tier: 2, row: 1, cost: C[2], req: ['husbandry'], unlocks: 'Vodní mlýnek, stezky' },
  forestry: { name: 'Okus', tier: 2, row: 2, cost: C[2], req: ['archery'], unlocks: 'Dřevárny' },
  bronze: { name: 'Bodce', tier: 2, row: 3, cost: C[2], req: ['mining'], unlocks: 'Bodlinář, kláda, mýcení lesa' },
  fishing: { name: 'Vrše', tier: 2, row: 4, cost: C[2], req: ['sailing'], unlocks: 'Loviště' },
  currency: { name: 'Žaludová měna', tier: 3, row: 0, cost: C[3], req: ['writing', 'wheel'], unlocks: 'Trh pod lípou, trhové vsi, směna, krosnář a obchodní stezky' },
  riding: { name: 'Sedlání', tier: 3, row: 1, cost: C[3], req: ['wheel'], unlocks: 'Běžec' },
  pottery: { name: 'Proutí a hlína', tier: 3, row: 2, cost: C[3], req: ['forestry'], unlocks: 'Sušárna' },
  masonry: { name: 'Kůly', tier: 3, row: 3, cost: C[3], req: ['bronze'], unlocks: 'Palisády' },
  navigation: { name: 'Hvězdná plavba', tier: 3, row: 4, cost: C[3], req: ['fishing'], unlocks: 'Velký vor, plavba přes hlubinu, flotila' },
  mysticism: { name: 'Pověsti', tier: 4, row: 0, cost: C[4], req: ['pottery'], unlocks: 'Svatyně, slavnosti' },
  tactics: { name: 'Válečný šik', tier: 4, row: 1, cost: C[4], req: ['riding', 'masonry'], unlocks: 'Cvičiště, šik' },
  construction: { name: 'Tesařství', tier: 4, row: 2, cost: C[4], req: ['pottery', 'masonry'], unlocks: 'Strouha, lávky' },
  iron: { name: 'Kamenné ostří', tier: 4, row: 3, cost: C[4], req: ['masonry'], unlocks: 'Drápník' },
  math: { name: 'Počty', tier: 4, row: 4, cost: C[4], req: ['currency', 'navigation'], unlocks: 'Vrhač šišek, pila' },
  philosophy: { name: 'Rozjímání', tier: 5, row: 0, cost: C[5], req: ['mysticism'], unlocks: 'Dutina mudrců' },
  commerce: { name: 'Výměnný obchod', tier: 5, row: 1, cost: C[5], req: ['math'], unlocks: 'Hospoda u stezky, výnosnější vsi' },
  irrigation: { name: 'Stružky', tier: 5, row: 2, cost: C[5], req: ['construction'], unlocks: 'Záhony u řeky +1 jídlo, slunečnicová pole na poušti' },
  armory: { name: 'Krunýře', tier: 5, row: 3, cost: C[5], req: ['tactics', 'iron'], unlocks: 'Zbrojná nora, vrhač žaludů, voj' },
  shipbuilding: { name: 'Stavba vorů', tier: 5, row: 4, cost: C[5], req: ['construction', 'math'], unlocks: 'Vorárna, vorstvo' },
  education: { name: 'Učení mláďat', tier: 6, row: 0, cost: C[6], req: ['philosophy'], unlocks: 'Vysoká síň, hrabáči pracují o 2 tahy rychleji' },
  law: { name: 'Zvykové právo', tier: 6, row: 1, cost: C[6], req: ['commerce'], unlocks: 'Sněmovní pařez' },
  engineering: { name: 'Zemní práce', tier: 6, row: 2, cost: C[6], req: ['irrigation', 'shipbuilding'], unlocks: 'Trnitý val, stoka, zimní spíž' },
  steel: { name: 'Tvrzený krunýř', tier: 6, row: 3, cost: C[6], req: ['armory'], unlocks: 'Pancéřník' },
  architecture: { name: 'Klenby z kořenů', tier: 7, row: 0, cost: C[7], req: ['education', 'engineering'], unlocks: 'Zpěvná mýtina, Kryt pod kořeny' },
  guilds: { name: 'Řemeslné tlupy', tier: 7, row: 1, cost: C[7], req: ['law'], unlocks: 'Řemeslné doupě' },
  siegecraft: { name: 'Dobývání', tier: 7, row: 2, cost: C[7], req: ['engineering', 'steel'], unlocks: 'Velký prak' },
  chivalry: { name: 'Čest hvozdu', tier: 7, row: 3, cost: C[7], req: ['steel'], unlocks: 'Trkač na kozlu' },
  // Klenby jsou v předpokladech první schválně: nejkratší cesta (`techPath`) tak vede napřed přes Tesařství a Zemní práce (strouha, stoka) a válečnou větev bere až nakonec.
  astronomy: { name: 'Hvězdopravectví', tier: 8, row: 0, cost: C[8], req: ['architecture', 'siegecraft'], unlocks: 'Hvězdná větev, Velký žaludový prak' },
  banking: { name: 'Úvěr', tier: 8, row: 1, cost: C[8], req: ['guilds'], unlocks: 'Žaludnice' },
  calendar: { name: 'Kalendář hvozdu', tier: 9, row: 0, cost: C[9], req: ['astronomy'], unlocks: 'Projekt Starý dub' },
  // Opakovatelná technologie stojí ve stromu ve sloupci Kalendáře pod ním (viz `techCol`).
  empire: { name: 'Správa hvozdu', tier: 10, row: 2, cost: C[10], req: ['calendar'], unlocks: '+1 žalud ve městech, opakovaně', repeat: true },
}
/** Počet sloupců stromu a sloupec technologie (opakovatelná sdílí poslední sloupec). */
export const TECH_COLS = 9
export const techCol = (t: TechId): number => Math.min(TECHS[t].tier, TECH_COLS)
/** Věk, do kterého technologie patří (0–4): devět sloupců stromu rozložených na pět věků. */
export const techEra = (t: TechId): number => Math.min(ERAS.length - 1, Math.round((TECHS[t].tier - 1) * 0.75))
export const TECH_IDS = Object.keys(TECHS) as TechId[]
export const UNIT_IDS = Object.keys(UNITS) as UnitId[]
export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[]
/** Divy hvozdu a kde smějí stát (slovy; podmínku hlídá `marvelSiteOk` v marvel.ts). Pořadí = pořadí technologií. */
export const MARVEL_SITE: Record<MarvelId, string> = {
  anthill: 'les',
  scarecrow: 'pole hned vedle vlastního záhonu',
  honey: 'louka bez lesa',
  beacon: 'souš hned u\u00a0vody',
  mazeroot: 'les',
  circle: 'pahorkatina, která nesousedí s\u00a0žádným sídlem',
  icecave: 'pahorkatina hned u\u00a0hor',
  dam: 'pole u\u00a0řeky',
  mound: 'pláně bez lesa',
  machine: 'pole hned vedle vlastního lomu',
  owlnest: 'souš hned u\u00a0hor',
  vault: 'pole hned vedle vlastního sídla',
  roots: 'les, který sousedí aspoň se třemi dalšími lesy',
  burrow: 'pahorkatina',
  belfry: 'pahorkatina',
  amber: 'pole se stezkou',
}
export const MARVEL_IDS = Object.keys(MARVEL_SITE) as MarvelId[]
export const isMarvel = (id: string): id is MarvelId => id in MARVEL_SITE
/** Čísla divů: úrok pokladnice, sleva Paměti kořenů a Rezavého stroje, obrana Zvonice, o kolik dál sahají jezevčí chodby se Štolou; `score` = body do skóre za každý držený div (i vypleněný). */
export const MARVEL = { interest: 0.03, interestMax: 15, roots: 0.25, rootsKnown: 2, machine: 1, belfry: 0.15, burrowFar: 3, xp: 10, sight: 2, mazeStep: 1, sitePillage: 0.5, wants: 3, score: 15 }

export interface NationDef {
  name: string
  adjective: string
  leader: string
  title: string
  color: number
  colorDark: number
  css: string
  /** Barvy srsti pro kresbu jednotek. */
  fur: number
  furDark: number
  trait: string
  traitDesc: string
  /** Pravidlo, kterým rod hraje jinak (text pro hráče; samo pravidlo je v rules.ts). */
  way?: string
  wayDesc?: string
  unique: UnitId
  lore: string
  cities: string[]
  /** Tábor rodu při losování soupeřů: střídají se výbojní a stavitelé. */
  temper: 'aggressive' | 'builder'
  /** Povaha rodu, když ho vede počítač. */
  persona: PersonaId
}

/** Povahy soupeřů vedených počítačem. */
export type PersonaId = 'aggressive' | 'builder' | 'expansionist' | 'scholar' | 'opportunist' | 'defender'

export interface PersonaDef {
  name: string
  /** Věta do diplomacie a krátké označení do úvodu mise. */
  desc: string
  label: string
  research: TechId[]
  build: BuildingId[]
  /** Vlastní pořadí tradic; bez něj se volí podle toho, jestli je povaha válečná. */
  traditions?: TraditionId[]
  /** Dává přednost bojovým tradicím a povýšením. */
  martial: boolean
  /** Do kterého tahu ještě posílá stěhovavé. Počet sídel strop nemá: zakládá se, dokud je v dosahu dobré místo. */
  settleUntil: number
  /** Cílová velikost vojska: 1,6 × měst + armyBase + tah / armyPace. */
  armyBase: number
  armyPace: number
  /** Zbrojí na cílovou velikost i v míru. */
  alwaysArm: boolean
  /** Staví Velký sněm i za války. */
  wonderInWar: boolean
  /** Palisády staví i bez ohrožení. */
  wallsAlways: boolean
  /** Chuť na divy hvozdu: kolik divů najednou smí rod stavět (0 = žádný) a jestli je staví i za války. */
  marvels: number
  /** Zlatá rezerva, pod kterou nenakupuje. */
  reserve: number
  /** Kolik zdravých polních jednotek potřebuje, než vytáhne na nepřátelské město. */
  marchAt: number
  /** Vyhlášení války: od kterého tahu, s kolika jednotkami, při jakém poměru sil a s jakou šancí za tah. */
  warFrom: number
  warMil: number
  warRatio: number
  warChance: number
  /** Šance za tah, že napadne rod, který už válčí s někým jiným (0 = nikdy). */
  dogpile: number
  /** Mír hledá, když je jeho síla pod tímto násobkem soupeřovy, nebo po tolika tazích války. */
  peaceRatio: number
  peaceAfter: number
}

/** Pořadí výzkumu srovnané tak, aby každá technologie měla své předpoklady před sebou (chybějící se vloží těsně před ni). */
export function reqFirst(order: TechId[]): TechId[] {
  const out: TechId[] = []
  const add = (t: TechId): void => { if (out.includes(t)) return; for (const r of TECHS[t].req) add(r); out.push(t) }
  for (const t of order) add(t)
  return out
}
/** Klidné pořadí výzkumu a staveb: řídí se jím rádce hráče a automatika sídel. */
export const R_BUILDER: TechId[] = reqFirst(['agriculture', 'pottery', 'mining', 'husbandry', 'archery', 'writing', 'bronze', 'wheel', 'mysticism', 'masonry', 'currency', 'philosophy', 'math', 'construction', 'education', 'engineering', 'astronomy', 'architecture', 'calendar', 'sailing', 'forestry', 'law', 'commerce', 'irrigation', 'guilds', 'banking', 'iron', 'tactics', 'fishing', 'armory', 'steel', 'riding', 'navigation', 'shipbuilding', 'siegecraft', 'chivalry', 'empire'])
const R_WAR: TechId[] = reqFirst(['mining', 'bronze', 'archery', 'agriculture', 'husbandry', 'wheel', 'iron', 'tactics', 'pottery', 'writing', 'currency', 'math', 'armory', 'riding', 'masonry', 'construction', 'steel', 'engineering', 'siegecraft', 'chivalry', 'sailing', 'forestry', 'fishing', 'navigation', 'mysticism', 'irrigation', 'philosophy', 'law', 'commerce', 'education', 'guilds', 'banking', 'shipbuilding', 'astronomy', 'architecture', 'calendar', 'empire'])
export const B_BUILDER: BuildingId[] = ['monument', 'granary', 'library', 'workshop', 'walls', 'mill', 'temple', 'market', 'academy', 'harbor', 'aqueduct', 'dryer', 'sawmill', 'university', 'court', 'caravanserai', 'guildhall', 'observatory', 'amphitheater', 'sewer', 'pantry', 'bank', 'barracks', 'shipyard', 'armory', 'bastion']
const B_WAR: BuildingId[] = ['monument', 'granary', 'barracks', 'workshop', 'mill', 'library', 'walls', 'armory', 'market', 'temple', 'aqueduct', 'dryer', 'sawmill', 'academy', 'guildhall', 'court', 'bastion', 'university', 'caravanserai', 'sewer', 'pantry', 'bank', 'observatory', 'amphitheater', 'harbor', 'shipyard']

export const PERSONAS: Record<PersonaId, PersonaDef> = {
  // Dobyvatel: brzy zbrojí a napadá slabší sousedy.
  aggressive: {
    name: 'Výbojný', desc: 'Výbojný rod: zbrojí od začátku a slabšího souseda napadne.', label: 'výbojný sok',
    research: R_WAR, build: B_WAR, traditions: ['militia', 'warrior', 'raiders', 'campaign', 'stores', 'settlers', 'builders', 'craft'],
    martial: true, settleUntil: 85, armyBase: 5, armyPace: 12, alwaysArm: true, wonderInWar: false, wallsAlways: true, marvels: 0,
    reserve: 60, marchAt: 3, warFrom: 24, warMil: 4, warRatio: 1.3, warChance: 0.22, dogpile: 0, peaceRatio: 0.9, peaceAfter: 26,
  },
  // Stavitel: jde za Starým dubem přes výrobu. Sídla si hlídá jako Obránce (palisády hned, trnitý val brzy), zakládá dlouho a válčí jen s drtivou převahou.
  builder: {
    name: 'Stavitel', desc: 'Rod stavitelů: staví silná sídla za palisádami a Starý dub chce mít dorostlý první.', label: 'trpělivý stavitel',
    research: ['agriculture', 'pottery', 'mining', 'archery', 'husbandry', 'masonry', 'bronze', 'writing', 'wheel', 'mysticism', 'currency', 'philosophy', 'math', 'construction', 'education', 'engineering', 'astronomy', 'architecture', 'calendar', 'sailing', 'forestry', 'law', 'commerce', 'irrigation', 'guilds', 'banking', 'iron', 'tactics', 'fishing', 'armory', 'steel', 'riding', 'navigation', 'shipbuilding', 'siegecraft', 'chivalry', 'empire'],
    build: ['monument', 'walls', 'granary', 'workshop', 'mill', 'library', 'sawmill', 'bastion', 'market', 'dryer', 'temple', 'aqueduct', 'academy', 'harbor', 'university', 'court', 'caravanserai', 'guildhall', 'observatory', 'amphitheater', 'sewer', 'pantry', 'bank', 'barracks', 'shipyard', 'armory'],
    martial: false, settleUntil: 100, armyBase: 3, armyPace: 30, alwaysArm: true, wonderInWar: true, wallsAlways: true, marvels: 2,
    reserve: 90, marchAt: 4, warFrom: 55, warMil: 5, warRatio: 2.0, warChance: 0.1, dogpile: 0, peaceRatio: 0.9, peaceAfter: 26,
  },
  // Osadník: zabere co nejvíc země a budovy dohání později.
  expansionist: {
    name: 'Rozpínavý', desc: 'Rozpínavý rod: zakládá město za městem a zabírá volnou zemi.', label: 'neúnavný zakladatel',
    research: ['agriculture', 'pottery', 'husbandry', 'mining', 'wheel', 'archery', 'bronze', 'writing', 'masonry', 'currency', 'forestry', 'sailing', 'fishing', 'irrigation', 'construction', 'math', 'commerce', 'mysticism', 'iron', 'law', 'philosophy', 'guilds', 'banking', 'riding', 'tactics', 'navigation', 'education', 'engineering', 'astronomy', 'architecture', 'calendar', 'armory', 'steel', 'shipbuilding', 'chivalry', 'siegecraft', 'empire'],
    build: ['granary', 'monument', 'workshop', 'mill', 'market', 'library', 'walls', 'court', 'aqueduct', 'dryer', 'sawmill', 'caravanserai', 'guildhall', 'bank', 'temple', 'harbor', 'sewer', 'pantry', 'university', 'barracks', 'academy', 'amphitheater', 'observatory', 'shipyard', 'armory', 'bastion'],
    martial: false, settleUntil: 100, armyBase: 2, armyPace: 30, alwaysArm: true, wonderInWar: false, wallsAlways: false, marvels: 1,
    reserve: 70, marchAt: 4, warFrom: 45, warMil: 5, warRatio: 1.6, warChance: 0.12, dogpile: 0, peaceRatio: 1.0, peaceAfter: 20,
  },
  // Učenec: věda především, cílem je dojít ke Starému dubu dřív než ostatní. Zakládá dlouho (víc sídel = víc vědy) a sídla si hlídá: obranné technologie brzy, vojsko jako Obránce; na cizí sídla netáhne.
  scholar: {
    name: 'Učenec', desc: 'Rod učenců: žene vědu ke Starému dubu a svá sídla si hlídá.', label: 'zahloubaný učenec',
    research: ['agriculture', 'pottery', 'writing', 'archery', 'mining', 'mysticism', 'bronze', 'husbandry', 'masonry', 'philosophy', 'wheel', 'currency', 'math', 'education', 'construction', 'engineering', 'astronomy', 'architecture', 'calendar', 'law', 'commerce', 'guilds', 'banking', 'irrigation', 'forestry', 'sailing', 'fishing', 'iron', 'tactics', 'armory', 'steel', 'riding', 'navigation', 'shipbuilding', 'siegecraft', 'chivalry', 'empire'],
    build: ['library', 'monument', 'walls', 'granary', 'temple', 'academy', 'workshop', 'mill', 'university', 'bastion', 'market', 'aqueduct', 'dryer', 'sawmill', 'observatory', 'amphitheater', 'court', 'guildhall', 'sewer', 'pantry', 'caravanserai', 'bank', 'harbor', 'barracks', 'shipyard', 'armory'],
    martial: false, settleUntil: 100, armyBase: 3, armyPace: 30, alwaysArm: true, wonderInWar: true, wallsAlways: true, marvels: 2,
    reserve: 80, marchAt: 5, warFrom: 70, warMil: 6, warRatio: 2.5, warChance: 0.05, dogpile: 0, peaceRatio: 1.1, peaceAfter: 16,
  },
  // Vypočítavý: čeká na příležitost a vrhne se na toho, kdo už krvácí jinde; z prohrané války rychle couvne.
  opportunist: {
    name: 'Vypočítavý', desc: 'Vypočítavý rod: udeří, když soupeř válčí jinde, a z prohrané války rychle couvne.', label: 'vypočítavý soused',
    research: ['mining', 'agriculture', 'archery', 'pottery', 'bronze', 'husbandry', 'writing', 'wheel', 'currency', 'math', 'iron', 'masonry', 'riding', 'tactics', 'armory', 'steel', 'mysticism', 'law', 'commerce', 'guilds', 'banking', 'chivalry', 'sailing', 'forestry', 'construction', 'engineering', 'siegecraft', 'philosophy', 'education', 'fishing', 'navigation', 'irrigation', 'astronomy', 'architecture', 'calendar', 'shipbuilding', 'empire'],
    build: ['monument', 'granary', 'workshop', 'mill', 'barracks', 'market', 'library', 'walls', 'temple', 'court', 'caravanserai', 'guildhall', 'bank', 'armory', 'aqueduct', 'dryer', 'sawmill', 'academy', 'university', 'sewer', 'pantry', 'bastion', 'observatory', 'amphitheater', 'harbor', 'shipyard'],
    martial: true, settleUntil: 85, armyBase: 2, armyPace: 24, alwaysArm: true, wonderInWar: false, wallsAlways: false, marvels: 1,
    reserve: 70, marchAt: 3, warFrom: 40, warMil: 4, warRatio: 1.7, warChance: 0.1, dogpile: 0.3, peaceRatio: 1.15, peaceAfter: 14,
  },
  // Obránce: sám nezačíná, ale města má za palisádami a s posádkou.
  defender: {
    name: 'Obránce', desc: 'Rod obránců: válku nezačíná, ale jeho města stojí za palisádami.', label: 'ostražitý obránce',
    research: ['mining', 'agriculture', 'archery', 'masonry', 'pottery', 'bronze', 'husbandry', 'writing', 'wheel', 'construction', 'currency', 'math', 'engineering', 'iron', 'mysticism', 'tactics', 'armory', 'steel', 'philosophy', 'forestry', 'irrigation', 'law', 'education', 'astronomy', 'architecture', 'calendar', 'siegecraft', 'commerce', 'guilds', 'banking', 'riding', 'chivalry', 'sailing', 'fishing', 'navigation', 'shipbuilding', 'empire'],
    build: ['monument', 'walls', 'granary', 'workshop', 'mill', 'barracks', 'library', 'bastion', 'armory', 'temple', 'market', 'aqueduct', 'dryer', 'sawmill', 'guildhall', 'court', 'academy', 'university', 'sewer', 'pantry', 'caravanserai', 'bank', 'observatory', 'amphitheater', 'harbor', 'shipyard'],
    martial: false, settleUntil: 85, armyBase: 3, armyPace: 30, alwaysArm: true, wonderInWar: true, wallsAlways: true, marvels: 1,
    reserve: 80, marchAt: 6, warFrom: 9999, warMil: 99, warRatio: 99, warChance: 0, dogpile: 0, peaceRatio: 1.2, peaceAfter: 12,
  },
}
export const PERSONA_IDS = Object.keys(PERSONAS) as PersonaId[]
for (const k of PERSONA_IDS) PERSONAS[k].research = reqFirst(PERSONAS[k].research)

export const NATIONS: Record<NationId, NationDef> = {
  aur: {
    name: 'Bobři', adjective: 'bobří', leader: 'Hlodana Proutěná', title: 'Paní Velké hráze',
    color: 0xf2c230, colorDark: 0xb8791e, css: '#f2c230', fur: 0x8a5a36, furDark: 0x5f3a26,
    trait: 'Dar řeky', traitDesc: 'Pole u vody dávají +1 jídlo a jejich města potřebují k růstu o 15 % méně jídla.',
    way: 'Hráze', wayDesc: 'Záhon na poli u řeky je hráz a dává +2 jídlo navíc. Jejich jednotky plavou bez voru. Další sídla smějí zakládat jen u řeky nebo u vody.',
    unique: 'chariot',
    lore: 'Stavitelé z říčních niv. Kde teče voda, tam je do zimy hráz, a kde je hráz, tam je do jara hrad.',
    cities: ['Velká Hráz', 'Proutí', 'Vrbina', 'Tůňka', 'Olšany', 'Rákosí', 'Mokřiny', 'Jez'], temper: 'builder', persona: 'builder',
  },
  khar: {
    name: 'Jezevci', adjective: 'jezevčí', leader: 'Brumír Pruhatý', title: 'Starosta Devíti nor',
    color: 0xd6453d, colorDark: 0x8a2433, css: '#e0554d', fur: 0x8a90a2, furDark: 0x3c4058,
    trait: 'Synové kopců', traitDesc: 'Pahorkatina nezpomaluje pohyb, lomy dávají +1 výrobu a v kopcích bojují o 15 % lépe.',
    way: 'Chodby', wayDesc: 'Sídla zakládají jen na pahorkatině nebo hned u ní. Mezi vlastními sídly do šesti polí se jednotka přesune podzemím za jediný tah.',
    unique: 'axeman',
    lore: 'Zarputilí kopáči z pahorků. Co nevyhrabou ze skály, to si vezmou drápem – a pod zemí mají vždycky o jednu chodbu víc, než soused tuší.',
    cities: ['Devět Nor', 'Hlubina', 'Kořenov', 'Pahorek', 'Jílová', 'Temná Sluj', 'Štěrkov', 'Podmol'], temper: 'aggressive', persona: 'aggressive',
  },
  thal: {
    name: 'Vydry', adjective: 'vydří', leader: 'Mokřena Hbitá', title: 'Kněžna peřejí',
    color: 0x3aa0d8, colorDark: 0x235a94, css: '#4bb0e8', fur: 0x8c6a4a, furDark: 0x5a4030,
    trait: 'Vládkyně vln', traitDesc: 'Začínají s Vorařstvím. Pobřežní vody dávají +1 žalud, vory mají +1 pohyb a rodí se zkušené. Nákup za žaludy je o 15 % levnější.',
    way: 'Voda je domov', wayDesc: 'Jejich pozemní jednotky plavou bez voru: vstup do vody je nezdrží a na vodě se brání jako na souši.',
    unique: 'hoplite',
    lore: 'Hravé a bystré kupkyně z peřejí. Kde jiní vidí konec cesty, ony skočí do vody – a svá sídla stavějí tam, kde ostatní neumějí ani stát.',
    cities: ['Peřeje', 'Tůně', 'Oblázkov', 'Rybná', 'Zátoka', 'Vírnice', 'Leknín', 'Brod'], temper: 'builder', persona: 'expansionist',
  },
  sylv: {
    name: 'Lišky', adjective: 'liščí', leader: 'Ryška Tichošlápka', title: 'Strážkyně Nočního hvozdu',
    color: 0xa05ad6, colorDark: 0x5f2f94, css: '#b872ea', fur: 0xd9692a, furDark: 0x8a3a1c,
    trait: 'Lesní stezky', traitDesc: 'Les nezpomaluje pohyb a dřevárny dávají +1 výrobu.',
    way: 'Záloha', wayDesc: 'Liščí jednotku v lese soupeř nevidí, dokud s ní nesousedí. Útok vedený z lesa má +30 % síly.',
    unique: 'hunter',
    lore: 'Lstivé lovkyně z Nočního hvozdu. Nikdy nevíš, kolik jich mezi stromy stojí – dokud nevyjdou všechny naráz.',
    cities: ['Noční Hvozd', 'Kapradí', 'Mechová', 'Doupě', 'Jeřabina', 'Trnka', 'Soumrak', 'Vřesov'], temper: 'aggressive', persona: 'opportunist',
  },
  tark: {
    name: 'Vlci', adjective: 'vlčí', leader: 'Šedohřbet Dlouhý krok', title: 'Vůdce Tisíce tlap',
    color: 0xf08a2c, colorDark: 0xa8551a, css: '#f59a44', fur: 0x8f96aa, furDark: 0x4a5068,
    trait: 'Děti pláně', traitDesc: 'Rychlí útočníci mají +1 pohyb a ohrady dávají +1 jídlo.',
    way: 'Smečka', wayDesc: 'Každá sousední vlastní bojová jednotka přidává +15 % síly (nejvýš +45 %) a Kočovníci stojí o čtvrtinu méně. Sídla ale potřebují k růstu o čtvrtinu víc jídla.',
    unique: 'raider',
    lore: 'Běžci z nekonečných plání. Jeden vlk je stín, tři jsou hlídka a devět je konec tvého stáda.',
    cities: ['Tisíc Tlap', 'Vytí', 'Sněžná', 'Dlouhý Běh', 'Měsíčná', 'Kostrava', 'Vichrov', 'Stopa'], temper: 'aggressive', persona: 'aggressive',
  },
  zahi: {
    name: 'Křečci', adjective: 'křeččí', leader: 'Syslena Plné líce', title: 'Paní zásobáren',
    color: 0x2fc7a8, colorDark: 0x1a7f74, css: '#3fd7b8', fur: 0xe2b77c, furDark: 0xb07f42,
    trait: 'Kupecké stezky', traitDesc: 'Suchá pole dávají +1 žalud a směna surovin vynáší o 1 žalud za tah víc.',
    way: 'Zásoby', wayDesc: 'Neutracené žaludy nesou každý tah 3 % (nejvýš 15) a nákup je o pětinu levnější. Jejich pole nejdou vyplenit, zato jednotky jsou o desetinu slabší.',
    unique: 'camel',
    lore: 'Kupci a hromadiči z obilných polí. V lících unesou víc, než bys čekal, a ve spižírnách mají vždy o zimu napřed.',
    cities: ['Plné Líce', 'Klasov', 'Zrnice', 'Spižírna', 'Strniště', 'Makovice', 'Plevy', 'Mezní'], temper: 'builder', persona: 'opportunist',
  },
  morv: {
    name: 'Medvědi', adjective: 'medvědí', leader: 'Brtník Kamenný hřbet', title: 'Strážce Bílé skály',
    color: 0xe8e6d8, colorDark: 0x9a9788, css: '#eeeadc', fur: 0x6b4a32, furDark: 0x3e2520,
    trait: 'Kamenné základy', traitDesc: 'Stavby jsou o 15 % levnější, kámen dává +1 výrobu a města se brání o 25 % lépe.',
    way: 'Velikost a zimní spánek', wayDesc: 'Jednotky stojí o polovinu víc a mají o 40 % víc síly. Celou zimu prospí: bojové jednotky se nehnou z místa a neútočí, jen se brání, a každý tah se doléčí naplno; hrabáči, stěhovaví a krosnáři nespí. Sídla vyrábějí o čtvrtinu méně a brání se o polovinu lépe.',
    unique: 'ballista',
    lore: 'Rozvážní obři z bílých skal. Nespěchají, a když usnou, je lepší je nebudit – kdo to zkusil, už to nikomu neřekl.',
    cities: ['Bílá Skála', 'Brloh', 'Medná', 'Sluj', 'Malinčí', 'Lososov', 'Hřbet', 'Stará Jeskyně'], temper: 'builder', persona: 'defender',
  },
  lume: {
    name: 'Sovy', adjective: 'soví', leader: 'Húlava Vědoucí', title: 'Opatrovnice Tisíce svitků',
    color: 0xf06aa8, colorDark: 0xa83a70, css: '#f47fb6', fur: 0xcdbfa6, furDark: 0x8a7a66,
    trait: 'Světlo poznání', traitDesc: 'Síň svitků i svatyně dávají +1 vědu a +1 kulturu a každá zvedá vědu sídla o 25 %. Heuréky jim zlevňují výzkum o 50 % místo 40 %.',
    way: 'Křídla', wayDesc: 'Soví jednotky létají: kopce, les, houští, řeky ani pobřežní voda je nezdrží a vidí o pole dál; zblízka jsou o desetinu slabší. Loví hlodavce: proti krysákům a veverkám jsou o polovinu silnější.',
    unique: 'templar',
    lore: 'Učenkyně z dutých stromů. Věří, že říši neudrží dráp, ale paměť – a tak v noci zapisují všechno, co ve dne viděly.',
    cities: ['Tisíc Svitků', 'Dutina', 'Půlnoční', 'Tichá Věž', 'Soumračná', 'Pírkov', 'Sedmihvězd', 'Houkání'], temper: 'builder', persona: 'scholar',
  },
  barb: {
    name: 'Krysáci', adjective: 'krysí', leader: '', title: '',
    color: 0x7a2b3a, colorDark: 0x2c1420, css: '#c0566a', fur: 0x5a5a66, furDark: 0x2c2c36,
    trait: '', traitDesc: '', unique: 'warrior', lore: '', cities: [], temper: 'aggressive', persona: 'aggressive',
  },
  // Svobodné kmeny nejsou hráč: jejich města patří barbarskému hráči, tenhle záznam jim dává jen jméno a barvy.
  free: {
    name: 'Svobodný kmen', adjective: 'svobodný', leader: '', title: '',
    color: 0xa9b6c6, colorDark: 0x5c6878, css: '#b9c6d6', fur: 0xd9772e, furDark: 0x9c4a1c,
    trait: '', traitDesc: '', unique: 'warrior', lore: '',
    cities: ['Myší Důl', 'Ježkov', 'Oříškov', 'Hraboší', 'Plší Dutina', 'Rejskov', 'Sýkorčí', 'Veverčí Hnízdo'], temper: 'builder', persona: 'defender',
  },
}
export const PLAYABLE: NationId[] = ['aur', 'khar', 'thal', 'sylv', 'tark', 'zahi', 'morv', 'lume']
/** Nejvíc rodů v jedné hře (bez krysáků). */
export const MAX_NATIONS = 8

export type Difficulty = 'easy' | 'normal' | 'hard' | 'brutal'
/**
 * `brain` říká, jak chytře počítač hraje: 0 = neopatrně (útočí i v nevýhodě, raněné nestahuje, hráči se spíš vyhýbá),
 * 1 = běžně (hlídá sněm, soustředí palbu), 2 = navíc míří na vedoucí rod a šetří jednotky.
 */
/**
 * Chování krysáků na dané obtížnosti:
 * `work` = kolik výroby za tah brloh přidá na rozpracovanou jednotku, `reach` = na kolik polí štvanec vyrazí za kořistí,
 * `alarm` = okruh kolem brlohu, ve kterém cizí jednotka vyvolá poplach (0 = žádný poplach),
 * `pack` = do kolika jednotek (včetně stráže) brloh při poplachu vyrábí dvojnásobným tempem,
 * `bold` = o kolik ochotněji jdou do nevýhodného boje, `tough` = kolikrát silnější zdravou jednotku už nechají být,
 * `charge` = po doběhnutí ke kořisti udeří hned týmž tahem i do nevýhodné výměny.
 */
/** Dílna krysího brlohu: výroba za vyplenění pole, od kterého tahu brloh pracuje o 1 rychleji a uživí o jednotku víc, do kolika polí od brlohu pracují zajatí hrabáči a o kolik polí blíž se nájezdníkovi zdají cizí hrabáči (`lure`). */
export const LAIR = { pillage: 10, late: 50, radius: 2, lure: 3 }
export interface BarbDef { work: number; reach: number; alarm: number; pack: number; bold: number; tough: number; charge: boolean }
export interface DifficultyDef { name: string; desc: string; aiMult: number; barb: BarbDef; aiAggro: number; aiExtra: number; brain: 0 | 1 | 2 }
export const DIFFICULTY: Record<Difficulty, DifficultyDef> = {
  easy: { name: 'Lehká', desc: 'Soupeři jsou pomalejší, mírumilovnější a bojují neopatrně; krysáci jsou řidší a z brlohu vyrážejí neochotně.', aiMult: 0.85, aiAggro: 0.6, aiExtra: 0, brain: 0,
    barb: { work: 3, reach: 4, alarm: 0, pack: 0, bold: 0, tough: 1.35, charge: false } },
  normal: { name: 'Střední', desc: 'Vyrovnaná hra. Krysáci si všimnou každého, kdo jde kolem jejich brlohu.', aiMult: 1.0, aiAggro: 1.0, aiExtra: 0, brain: 1,
    barb: { work: 4, reach: 6, alarm: 2, pack: 2, bold: 0, tough: 1.5, charge: true } },
  hard: { name: 'Těžká', desc: 'Soupeři hrají chytřeji: míří na toho, kdo vede, a šetří jednotky. K tomu mají malou výhodu ve výrobě i vědě. Krysáci jsou útočnější a pouštějí se i do silnějších.', aiMult: 1.15, aiAggro: 1.4, aiExtra: 1, brain: 2,
    barb: { work: 5, reach: 7, alarm: 3, pack: 2, bold: 6, tough: 1.75, charge: true } },
  brutal: { name: 'Krutá', desc: 'Soupeři hrají stejně chytře jako na těžké a mají velkou výhodu ve výrobě i vědě. Krysáci vyrážejí z táborů ve smečkách.', aiMult: 1.3, aiAggro: 1.5, aiExtra: 1, brain: 2,
    barb: { work: 6, reach: 8, alarm: 3, pack: 3, bold: 10, tough: 2, charge: true } },
}

/** Jednotka, kterou rod skutečně staví místo běžné (unikátní náhrada). */
export function unitFor(nation: NationId, base: UnitId): UnitId {
  for (const id of UNIT_IDS) {
    const d = UNITS[id]
    if (d.replaces === base && d.nation === nation) return id
  }
  return base
}
