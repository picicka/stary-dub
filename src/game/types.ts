import type { MarvelId, TraditionId, ScenarioId, BuildingId, Difficulty, ImprovementId, NationId, PersonaId, PromoId, ResourceId, TechId, TerrainId, UnitId, ProjectId } from './data.ts'

/** Práce hrabáčů: vylepšení pole, cesta, vymýcení lesa, nebo oprava po vyplenění. */
export type JobId = ImprovementId | 'road' | 'clear' | 'repair'

export interface Tile {
  t: TerrainId
  forest: boolean
  res: ResourceId | null
  imp: ImprovementId | null
  /** Vlastník pole (id hráče) nebo -1. */
  owner: number
  /** Město, kterému pole patří, nebo -1. */
  city: number
  variant: number
  /** Zvláštní místo: trosky lidské vsi, krysí brloh, nebo poustevna (`hut`), která prvního příchozího obdaruje. */
  special: 'ruins' | 'camp' | 'hut' | null
  /** Dílna krysího brlohu: rozpracovaná jednotka a kolik výroby už na ni padlo. */
  make?: UnitId
  made?: number
  road?: boolean
  /** Vylepšení je vypleněné: na poli zůstává, ale nefunguje, dokud ho hrabáči neopraví. */
  ruin?: boolean
  /** Vypleněná cesta: nezrychluje a nespojuje města. */
  roadRuin?: boolean
  /** Rozpracovaná práce hrabáčů a kolik tahů zbývá; přeruší-li se, zůstane na poli. */
  job?: JobId
  jobLeft?: number
  /** Zdivočelý hvozd po dopadu obřího žaludu: do tohoto tahu (včetně) pole nejde obdělávat ani vylepšovat a vstup na ně stojí celý pohyb. */
  wild?: number
  /** Řeky na hranách pole: bit d = hrana směrem d (0 = V, dále po směru hodin). */
  river?: number
}

/** Zaměření svobodného kmene: čím odměňuje přátele a spojence. */
export type StateKind = 'prod' | 'gold' | 'food' | 'sci' | 'culture'

/** Úkol svobodného kmene pro jednoho hráče. */
export type StateQuest =
  /** Vypálit krysí brloh na daném poli. */
  | { k: 'camp'; tile: number }
  /** Poslat dar v žaludech. */
  | { k: 'gold'; n: number }
  /** Darovat bojovou jednotku (musí stát hned u města). */
  | { k: 'unit' }
  | { k: 'tech'; id: TechId }
  | { k: 'building'; id: BuildingId }

/** Svobodný kmen: samostatné město, které vzniklo z krysího brlohu. Nerozpíná se a samo neútočí. */
export interface CityState {
  kind: StateKind
  /** Tah vzniku. */
  born: number
  /** Body vztahu jednotlivých hráčů (index = id hráče). */
  rel: number[]
  /** Aktuální úkol pro každého hráče (index = id hráče). */
  quest: (StateQuest | null)[]
  /** Druh posledního úkolu každého hráče, aby se neopakoval dvakrát po sobě. */
  last: string[]
  /** Do kterého tahu je stát s hráčem v nepřátelství (po útoku na něj). */
  foe: number[]
  /** Kdo už stát objevil. */
  met: number[]
  /** Spojenec (id hráče) nebo -1. */
  ally: number
  /** Posádka: jednotky brlohu, které se při usazení staly obranou města (druhy jednotek, nejsilnější první). */
  guard?: UnitId[]
  /** Pán podrobeného kmene (id hráče); bez hodnoty nebo -1 je stát svobodný. */
  lord?: number
  /** Kolik tahů po sobě u podrobeného kmene nestála pánova posádka. */
  alone?: number
}

export type BuildItem = { kind: 'unit'; id: UnitId } | { kind: 'building'; id: BuildingId; /** Div hvozdu: pole, na kterém se staví (index). */ tile?: number } | { kind: 'project'; id: ProjectId }

export type CityFocus = 'food' | 'prod' | 'gold'

export interface City {
  /** Dubová tvrz starého hvozdu (scénář Dubová tvrz): dokud patří strážcům, nikdo nevítězí; kdo ho dobude a udrží, vyhrává. */
  throne?: boolean
  /** Poslední úbytek obyvatel (tah, kolik, proč): mapa ho hráči ukáže u jmenovky města. */
  shrunk?: { t: number; n: number; why: 'hunger' | 'raid' | 'acorn' | 'settler' }
  id: number
  owner: number
  founder: number
  name: string
  x: number
  y: number
  pop: number
  food: number
  prod: number
  culture: number
  radius: number
  build: BuildItem | null
  /** Fronta výroby: co se má stavět po aktuální položce. */
  queue: BuildItem[]
  buildings: BuildingId[]
  hp: number
  capital: boolean
  /** Původní sídlo hráče (id) nebo -1 – rozhoduje o vítězství dobytím. */
  seat: number
  /** Indexy polí, na kterých obyvatelé pracují. */
  worked: number[]
  /** Zaměření města: čemu dávají obyvatelé při výběru polí přednost (bez hodnoty = vyváženě). */
  focus?: CityFocus
  /** Kolik polí už město zabralo kulturou (od toho se odvíjí cena dalšího). */
  grown?: number
  /** Stavby poškozené při dobytí: stojí, ale nefungují, dokud se neopraví (levněji než nová stavba). */
  ruined?: BuildingId[]
  /** O kolik bodů jsou palisády pobořené (0 nebo chybí = stojí celé). */
  wallDmg?: number
  /** Součet životů obránců a palisád na konci majitelova tahu – podle něj se na začátku dalšího ohlásí ztráty. */
  seen?: number
  /** Růst hranic: bez hodnoty vybírá pole město samo, 'manual' = vybírá hráč. */
  border?: 'manual'
  /** Pole, které si hráč vybral jako další k zabrání (index), nebo nic. */
  nextTile?: number
  /** Město je spojené cestou (nebo přístavištěm) s hlavním městem; trhové vsi pak vynášejí víc. */
  linked?: boolean
  /** Svobodný kmen: město patří „barbarskému“ hráči, ale chová se podle vlastních pravidel (viz states.ts). */
  state?: CityState
  /** Právě dobytý svobodný kmen, o jehož osudu dobyvatel `by` ještě nerozhodl (připojit, podrobit, osvobodit). */
  fallen?: { state: CityState; by: number }
  /** Pole, které hráč vybral pro Starý dub nebo žaludový prak, až ho sídlo dostaví (index); jinak vybere sídlo samo. */
  site?: number
  /** Město už v tomto tahu vystřelilo z palisád (na cíl, který vybral hráč). */
  fired?: boolean
}

export interface Unit {
  /** Kolikátý tah jednotka čeká, až jí vlastní jednotky uvolní cestu k cíli (viz moveUnit); jinak chybí. */
  stuck?: number
  id: number
  owner: number
  type: UnitId
  x: number
  y: number
  hp: number
  moves: number
  fortified: boolean
  /** Už tento tah útočila. */
  attacked: boolean
  /** Hráč jednotku pro tento tah odložil. */
  skip: boolean
  sleep: boolean
  vet: boolean
  work: JobId | null
  /** Co mají hrabáči postavit, až dojdou na cíl cesty. */
  todo: JobId | 'found' | null
  /** Hrabáči staví cestu pole po poli až sem. */
  roadTo: [number, number] | null
  xp: number
  promos: PromoId[]
  /** Spojené jednotky: 2 = šik, 3 = voj. Bez hodnoty je jednotka samostatná. */
  size?: number
  /** Jednotka se v tomto tahu přesunula (dobývací stroje pak nestřílejí). */
  moved?: boolean
  /** Opevnění začne platit až od příštího tahu: rozkaz přišel po útoku nebo bez zbylého pohybu. */
  fortWait?: boolean
  /** Opevněna do uzdravení: po doléčení (nebo když se objeví nepřítel) se opevnění zruší a jednotka čeká na rozkaz. */
  heal?: boolean
  /** Plavidlo zamrzlé v ledu spí jen do jara: jakmile led povolí, samo se ozve. */
  thaw?: boolean
  /** Soupeř či krysák smí na vodu (výsadek, nájezd z moře). */
  sea: boolean
  workLeft: number
  goto: [number, number] | null
  /** Doprovod: id vlastní civilní jednotky, kterou tato vojenská jednotka následuje a chrání. */
  escort?: number
  /** Další průjezdní body po dosažení cíle (fronta rozkazů). */
  way: [number, number][]
  /** Automatika: hrabáči sami vylepšují pole, ostatní zkoumají mapu. */
  auto: boolean
  /** Domovský brloh krysáků (index pole) nebo -1. */
  home: number
  /** Automatický průzkum: cizí jednotky, které měla jednotka na dohled po svém posledním kroku (nová ji zastaví). */
  seen?: number[]
  /** Pirátské plavidlo krysáků: kolik tahů už nemá co dělat (po `PIRATE_IDLE` tazích odpluje). */
  idle?: number
  /** Veverka: kolik žaludů nese, kolikrát už kradla (na útěku počítá tahy dál) a komu naposled. */
  loot?: number
  thefts?: number
  robbed?: number
  /** Krosnář: město, kde vznikl (odtud povede stezka), a město, ke kterému jde stezku založit. */
  origin?: number
  tradeTo?: number
}

export interface Player {
  id: number
  /** Technologie, u kterých rod splnil heuréku (jsou pro něj levnější). */
  eureka?: TechId[]
  /** Kolik nepřátelských jednotek rod zničil v boji. */
  kills?: number
  nation: NationId
  human: boolean
  alive: boolean
  gold: number
  research: TechId | null
  /** Běží Projekt Starý dub: věda rodu jde do stromu místo do výzkumu. */
  oakWork?: boolean
  /** Počítač: stromy těchto rodů jeho vojsko nekácí, i když na nich stojí (chce je získat i se sídlem). */
  oakSpare?: number[]
  /** Fronta výzkumu: co zkoumat po aktuální technologii. */
  techQueue: TechId[]
  progress: number
  techs: TechId[]
  explored: number[]
  /** Dočasná viditelnost, neukládá se trvale (přepočítává se). */
  visible: number[]
  war: number[]
  met: number[]
  personality: PersonaId | 'human' | 'barbarian'
  /** Vedlejší úkoly hráče: kolik krysích brlohů vypálil a které úkoly splnil. */
  camps?: number
  questCamps?: boolean
  questCities?: boolean
  /** Síťová hra: hráč odešel a hraje za něj počítač (`human` je po tu dobu false). `sat` = tah, ve kterém ho počítač převzal, `back` = hráč je zpět a od příštího kola hraje sám. */
  away?: boolean
  sat?: number
  back?: boolean
  lastWarTurn: number
  /** Tažení počítače: na které město táhne, zda už vyrazil (jinak shromažďuje vojsko) a odkdy. `pre` = válka ještě nebyla vyhlášena. */
  siege?: { city: number; go: boolean; since: number; pre?: boolean; /** `at` = odkdy se výprava řadí před městem (po úderu odkdy útočí), `hit` = už udeřila. */ at?: number; hit?: boolean } | null
  peaceUntil: number[]
  cityNames: number
  /** Vztah soupeře k jednotlivým hráčům (−100 až 100), index = id hráče. */
  attitude: number[]
  /** Kolikrát rod dokončil opakovatelnou technologii Správa hvozdu (+1 žalud v každém městě za každé dokončení). */
  empire?: number
  /** Nastřádaná kultura rodu na další tradici. */
  culture: number
  traditions: TraditionId[]
  era: number
  /** Do tohoto tahu trvá zlatý věk (+1 výroba, žaludy a kultura v každém městě). */
  goldenUntil: number
  /** Do tohoto tahu soupeř daného hráče nenapadne (spojenectví), index = id hráče. */
  pactUntil: number[]
  /** Do tohoto tahu platí smlouva o otevřených hranicích s daným hráčem (vede se u obou stran stejně), index = id hráče. */
  openUntil: number[]
  /** Vyslanectví s daným hráčem (1 = stojí; vede se u obou stran stejně), index = id hráče. */
  embassy: number[]
  /** Kolik obřích žaludů už rod odpálil. */
  shots?: number
  /** Kolik sídel rod srovnal se zemí obřím žaludem (počítá se do skóre). */
  razedCities?: number
  /** S daným hráčem už proběhla výměna pohledu na města (1 = ano), index = id hráče. */
  viewed: number[]
  /** Paměť vztahů: co naposled změnilo vztah rodu k danému hráči (tah, o kolik, proč), klíč = id hráče. */
  memo?: Record<number, AttitudeMemo[]>
}

/** Záznam v paměti vztahů; stejný důvod po sobě se sčítá do jednoho záznamu. */
export interface AttitudeMemo { t: number; by: number; why: string }

/** Obchod se surovinou: prodávající dostává `gpt` žaludů za tah, kupující má k surovině přístup. */
export interface Deal { seller: number; buyer: number; res: ResourceId; gpt: number; until: number }

/**
 * Obchodní stezka rodu `owner` z jeho města `from` do města `to` (id měst). `path` = pole trasy od města k městu,
 * `down` = do kterého tahu po přepadení nevynáší.
 */
export interface Route { owner: number; from: number; to: number; path: number[]; since: number; down?: number }

/** Zpráva pro hráče `pid`. */
export interface Note { pid: number; turn: number; text: string; kind: 'info' | 'good' | 'bad' | 'war'; x?: number; y?: number; /** Zpráva čeká na hráčovo rozhodnutí (ve výpisu má výstražný trojúhelník). */ act?: boolean; /** Obrázek místo tečky (soubor z ui/ bez přípony, např. ikona divu). */ img?: string }

export interface Mission {
  ruinsBy: number
  /** Tábory vypálené všemi rody dohromady (jen pro přehledy). Úkoly táborů a měst si vede každý hráč zvlášť. */
  campsDestroyed: number
  /** Jen ve starších uložených hrách; nové hry mají úkoly u hráče. */
  questCities?: boolean
  questCamps?: boolean
  questRuins: boolean
  /** Kolik svobodných kmenů už za hru vzniklo. */
  states?: number
  /** Kdo drží dostavěný Velký sněm (-1 = nestojí) a od kterého tahu. */
  wonderBy: number
  wonderSince?: number
  /** Kdo splnil vedlejší úkol (id hráče), kvůli skóre. */
  citiesBy?: number
  campsBy?: number
}

/** Starý dub rodu `owner`: roste na poli `tile` u sídla `city`. `stage` 0–3 (3 = dospělý), `grow` = kolik tahů už roste v tomto stupni. */
export interface Oak { owner: number; tile: number; stage: number; /** Věda vložená do projektu; stupeň roste po třetinách ceny. */ sci: number; /** Projekt stojí, protože rod nemá žaludy na poplatek. */ stalled?: boolean; /** Rody, které o stromu vědí (majitel vždy). Chybí-li seznam, vědí o něm všichni: dospělý dub a starší uložené hry. */ known?: number[] }
/** Velký žaludový prak rodu `owner` na poli `tile` u sídla `city`; od tahu `ready` smí znovu střílet. */
/** Hotový div hvozdu na poli `tile`. Patří tomu, komu patří pole; `ruin` = vypleněný, neplatí, dokud ho hrabáči neopraví. `by` = kdo ho postavil a kdy. */
export interface Marvel { id: MarvelId; tile: number; by: number; turn: number; ruin?: boolean }
export interface Sling { owner: number; city: number; tile: number; ready: number }

/** Konec hry. `title` a `text` platí pro vítěze (nebo pro poražené, když nevyhrál člověk); `other` čtou lidští hráči, kteří nevyhráli. */
export interface GameOver { won: boolean; winner: number; kind: 'conquest' | 'wonder' | 'score' | 'defeat'; /** Čím hra skončila (i když vyhrál počítač). */ how?: 'conquest' | 'wonder' | 'score'; title: string; text: string; other?: string }

/** Nabídka od `from` hráči `to`: mír, pozvání do války proti `vs`, otevření hranic, vyslanectví, nebo výměna pohledu na města. */
export interface PeaceOffer { from: number; to: number; kind?: 'peace' | 'ally' | 'borders' | 'embassy' | 'view'; vs?: number }

export interface GameState {
  /** Hra bez havěti (nastavení „Havěť: žádná“): veverky se neobjevují. */
  noSquirrels?: boolean
  /** Nastavení havěti 1 = málo, 3 = hodně (bez údaje běžně): veverky chodí o polovinu řidčeji, nebo o třetinu častěji. */
  vermin?: 1 | 3
  /** Od kterého tahu smí z lesa vylézt další veverka. */
  squirrelAt?: number
  version: number
  seed: number
  scenario: ScenarioId
  rng: number
  turn: number
  /** Lidský hráč, který je právě na tahu. */
  cur: number
  maxTurns: number
  /**
   * Souběžné tahy (síťová hra): hráči, kteří se ještě nepotkali, táhnou zároveň; kteří se znají, střídají se mezi sebou.
   * `groups[pid]` = skupina hráče v tomto kole (nejnižší id ve skupině), `done` = kdo už kolo ukončil, `begun` = komu kolo začalo.
   */
  simul?: boolean
  groups?: number[]
  done?: number[]
  begun?: number[]
  /** Kdo kolo ukončil, ale jeho konec tahu se ještě nevyhodnotil – může se k tahu vrátit, dokud táhnou ostatní. */
  held?: number[]
  difficulty: Difficulty
  W: number
  H: number
  tiles: Tile[]
  players: Player[]
  cities: City[]
  units: Unit[]
  nextId: number
  notes: Note[]
  mission: Mission
  over: GameOver | null
  offers: PeaceOffer[]
  deals: Deal[]
  routes: Route[]
  /** Kdo drží většinu cizích sídelních měst a od kterého tahu (odpočet vítězství dobytím). */
  conquest?: { by: number; since: number } | null
  /** Staré duby rodů (Projekt Starý dub) a žaludové praky. Ve starších uložených hrách chybí. */
  oaks?: Oak[]
  slings?: Sling[]
  /** Divy hvozdu, které už na světě stojí. */
  marvels?: Marvel[]
  /** Sídelní města zničená obřím žaludem: čí sídlo to bylo (`seat`) a kdo ho rozstřílel (`by`) – střelci se počítá jako dobyté. */
  razed?: { seat: number; by: number }[]
  /** Kdo vstoupil do kterého věku první (id hráče, index = věk). */
  eraFirst: number[]
  /** Zprávy, které má rozhraní ukázat hráči `pid` v okně (nový věk apod.). */
  popups: { pid: number; title: string; text: string; /** Hráčovo sídlo dobyl jiný rod: okno s dobyvatelem; jméno sídla je v `text`. */ fall?: { by: number; city: number }; /** Velký sněm získal jiný rod: okno s vůdcem a odpočtem místo obyčejné zprávy. */ wonder?: { by: number; taken?: boolean }; /** Starý dub: okno se sovou (zasazení, první odpal). */ oak?: { by: number; kind: 'planted' | 'first' }; /** Rod vyhlásil hráči válku: okno s vůdcem. */ war?: { by: number } }[]
  tutorial: string[]
}

/** Události pro vykreslovací vrstvu (animace). Nejsou součástí uložené hry. */
export type GameEvent =
  | { e: 'move'; unit: number; owner: number; path: [number, number][] }
  | { e: 'attack'; unit: number; owner: number; from: [number, number]; to: [number, number]; ranged: boolean; dmgDef: number; dmgAtt: number; city: boolean; /** Životy po ráně: napadená jednotka (u sídla žádná) a útočník; ukazatele zdraví je ukážou hned. */ target?: number; hp?: [number, number]; /** U útoku na sídlo: kolik životů obránců a palisád zbylo po ráně (štítek sídla to ukáže hned). */ left?: [number, number]; /** Komu útok patřil (vlastník napadené jednotky nebo sídla): napadený ho vidí vždy. */ vs?: number; /** Střílí dobývací stroj (letí kámen, ne šípy). */ siege?: boolean; /** Typ útočníka (ve zvířecím světě podle něj letí kámen, kost, žalud…). */ kind?: UnitId }
  /** Jednotka zmizela z mapy. `leave` = neumřela, jen odešla (veverka utekla, piráti odpluli, rozpuštění, dar): kreslí se odchod, ne pád. */
  | { e: 'die'; unit: number; x: number; y: number; leave?: true }
  /** Krysák z brlohu odchází za palisády nově vzniklého svobodného kmene (stává se posádkou). */
  | { e: 'settle'; unit: number; x: number; y: number; to: [number, number] }
  | { e: 'cityShot'; from: [number, number]; to: [number, number]; dmg: number; /** Zasažená jednotka a její životy po ráně. */ target?: number; hp?: number }
  | { e: 'found'; city: number; x: number; y: number }
  /** Krosnář založil obchodní stezku mezi sídly `from` a `to` (čísla sídel). */
  | { e: 'route'; owner: number; from: number; to: number }
  | { e: 'capture'; city: number; x: number; y: number; by: number; /** Komu sídlo patřilo: ten o pádu ví vždy. */ from?: number }
  | { e: 'spawn'; unit: number; x: number; y: number }
  /** Veverka: ukradla `n` žaludů hráči `pid`, hráč `pid` ji chytil i s `n` žaludy, nebo utekla s `n` žaludy hráče `pid`. */
  | { e: 'thief'; kind: 'steal' | 'catch' | 'flee'; pid: number; n: number }
  | { e: 'sound'; id: string }
  | { e: 'shrink'; city: number; x: number; y: number; n: number; why: 'hunger' | 'raid' | 'acorn' | 'settler' }
  /** Odpal obřího žaludu z praku na pole; `razed` = zásah zničil sídlo. */
  | { e: 'acorn'; from: [number, number]; to: [number, number]; by: number; razed?: boolean }
  /** Zvířecí svět: začalo nové roční období (mapa se přemaluje). */
  | { e: 'season'; season: 'spring' | 'summer' | 'autumn' | 'winter' }

/** Id krysáků: vždy poslední hráč v seznamu, za všemi rody. */
export const barbId = (s: { players: unknown[] }): number => s.players.length - 1
