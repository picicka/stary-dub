import type { TraditionId, ScenarioId, BuildingId, Difficulty, ImprovementId, NationId, PersonaId, PromoId, ResourceId, TechId, TerrainId, UnitId, ProjectId } from './data.ts'

/** Práce dělníků: vylepšení pole, cesta, vymýcení lesa, nebo oprava po vyplenění. */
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
  /** Zvláštní místo: ruiny Starého trůnu, barbarský tábor, nebo kmenová vesnice (`hut`), která prvního příchozího obdaruje. */
  special: 'ruins' | 'camp' | 'hut' | null
  road?: boolean
  /** Vylepšení je vypleněné: na poli zůstává, ale nefunguje, dokud ho dělníci neopraví. */
  ruin?: boolean
  /** Vypleněná cesta: nezrychluje a nespojuje města. */
  roadRuin?: boolean
  /** Rozpracovaná práce dělníků a kolik tahů zbývá; přeruší-li se, zůstane na poli. */
  job?: JobId
  jobLeft?: number
  /** Řeky na hranách pole: bit d = hrana směrem d (0 = V, dále po směru hodin). */
  river?: number
}

/** Zaměření městského státu: čím odměňuje přátele a spojence. */
export type StateKind = 'prod' | 'gold' | 'food' | 'sci' | 'culture'

/** Úkol městského státu pro jednoho hráče. */
export type StateQuest =
  /** Vypálit barbarský tábor na daném poli. */
  | { k: 'camp'; tile: number }
  /** Poslat dar ve zlatě. */
  | { k: 'gold'; n: number }
  /** Darovat bojovou jednotku (musí stát hned u města). */
  | { k: 'unit' }
  | { k: 'tech'; id: TechId }
  | { k: 'building'; id: BuildingId }

/** Městský stát: samostatné město, které vzniklo z barbarského tábora. Nerozpíná se a samo neútočí. */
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
  /** Posádka: jednotky tábora, které se při usazení staly obranou města (druhy jednotek, nejsilnější první). */
  guard?: UnitId[]
  /** Pán podrobeného státu (id hráče); bez hodnoty nebo -1 je stát svobodný. */
  lord?: number
  /** Kolik tahů po sobě u podrobeného státu nestála pánova posádka. */
  alone?: number
}

export type BuildItem = { kind: 'unit'; id: UnitId } | { kind: 'building'; id: BuildingId } | { kind: 'project'; id: ProjectId }

export type CityFocus = 'food' | 'prod' | 'gold'

export interface City {
  /** Trůnní město staré říše (scénář Trůnní město): dokud patří strážcům, nikdo nevítězí; kdo ho dobude a udrží, vyhrává. */
  throne?: boolean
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
  /** O kolik bodů jsou hradby pobořené (0 nebo chybí = stojí celé). */
  wallDmg?: number
  /** Součet životů obránců a hradeb na konci majitelova tahu – podle něj se na začátku dalšího ohlásí ztráty. */
  seen?: number
  /** Růst hranic: bez hodnoty vybírá pole město samo, 'manual' = vybírá hráč. */
  border?: 'manual'
  /** Pole, které si hráč vybral jako další k zabrání (index), nebo nic. */
  nextTile?: number
  /** Město je spojené cestou (nebo přístavem) s hlavním městem; trhové vsi pak vynášejí víc. */
  linked?: boolean
  /** Městský stát: město patří „barbarskému“ hráči, ale chová se podle vlastních pravidel (viz states.ts). */
  state?: CityState
  /** Právě dobytý městský stát, o jehož osudu dobyvatel `by` ještě nerozhodl (připojit, podrobit, osvobodit). */
  fallen?: { state: CityState; by: number }
  /** Město už v tomto tahu vystřelilo z hradeb (na cíl, který vybral hráč). */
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
  /** Co mají dělníci postavit, až dojdou na cíl cesty. */
  todo: JobId | 'found' | null
  /** Dělníci staví cestu pole po poli až sem. */
  roadTo: [number, number] | null
  xp: number
  promos: PromoId[]
  /** Spojené jednotky: 2 = šik, 3 = voj. Bez hodnoty je jednotka samostatná. */
  size?: number
  /** Jednotka se v tomto tahu přesunula (obléhací stroje pak nestřílejí). */
  moved?: boolean
  /** Opevnění začne platit až od příštího tahu: rozkaz přišel po útoku nebo bez zbylého pohybu. */
  fortWait?: boolean
  /** Soupeř či barbar smí na vodu (výsadek, nájezd z moře). */
  sea: boolean
  workLeft: number
  goto: [number, number] | null
  /** Doprovod: id vlastní civilní jednotky, kterou tato vojenská jednotka následuje a chrání. */
  escort?: number
  /** Další průjezdní body po dosažení cíle (fronta rozkazů). */
  way: [number, number][]
  /** Automatika: dělníci sami vylepšují pole, ostatní zkoumají mapu. */
  auto: boolean
  /** Domovský tábor barbarů (index pole) nebo -1. */
  home: number
  /** Kupec: město, kde vznikl (odtud povede stezka), a město, ke kterému jde stezku založit. */
  origin?: number
  tradeTo?: number
}

export interface Player {
  id: number
  /** Technologie, u kterých národ splnil heuréku (jsou pro něj levnější). */
  eureka?: TechId[]
  /** Kolik nepřátelských jednotek národ zničil v boji. */
  kills?: number
  nation: NationId
  human: boolean
  alive: boolean
  gold: number
  research: TechId | null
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
  /** Vedlejší úkoly hráče: kolik barbarských táborů vypálil a které úkoly splnil. */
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
  /** Kolikrát národ dokončil opakovatelnou technologii Správa říše (+1 zlato v každém městě za každé dokončení). */
  empire?: number
  /** Nastřádaná kultura národa na další tradici. */
  culture: number
  traditions: TraditionId[]
  era: number
  /** Do tohoto tahu trvá zlatý věk (+1 výroba, zlato a kultura v každém městě). */
  goldenUntil: number
  /** Do tohoto tahu soupeř daného hráče nenapadne (spojenectví), index = id hráče. */
  pactUntil: number[]
  /** Do tohoto tahu platí smlouva o otevřených hranicích s daným hráčem (vede se u obou stran stejně), index = id hráče. */
  openUntil: number[]
  /** Vyslanectví s daným hráčem (1 = stojí; vede se u obou stran stejně), index = id hráče. */
  embassy: number[]
  /** S daným hráčem už proběhla výměna pohledu na města (1 = ano), index = id hráče. */
  viewed: number[]
}

/** Obchod se surovinou: prodávající dostává `gpt` zlata za tah, kupující má k surovině přístup. */
export interface Deal { seller: number; buyer: number; res: ResourceId; gpt: number; until: number }

/**
 * Obchodní stezka národa `owner` z jeho města `from` do města `to` (id měst). `path` = pole trasy od města k městu,
 * `down` = do kterého tahu po přepadení nevynáší.
 */
export interface Route { owner: number; from: number; to: number; path: number[]; since: number; down?: number }

/** Zpráva pro hráče `pid`. */
export interface Note { pid: number; turn: number; text: string; kind: 'info' | 'good' | 'bad' | 'war'; x?: number; y?: number; /** Zpráva čeká na hráčovo rozhodnutí (ve výpisu má výstražný trojúhelník). */ act?: boolean }

export interface Mission {
  ruinsBy: number
  /** Tábory vypálené všemi národy dohromady (jen pro přehledy). Úkoly táborů a měst si vede každý hráč zvlášť. */
  campsDestroyed: number
  /** Jen ve starších uložených hrách; nové hry mají úkoly u hráče. */
  questCities?: boolean
  questCamps?: boolean
  questRuins: boolean
  /** Kolik městských států už za hru vzniklo. */
  states?: number
  /** Kdo drží dostavěný Sluneční chrám (-1 = nestojí) a od kterého tahu. */
  wonderBy: number
  wonderSince?: number
  /** Kdo splnil vedlejší úkol (id hráče), kvůli skóre. */
  citiesBy?: number
  campsBy?: number
}

/** Konec hry. `title` a `text` platí pro vítěze (nebo pro poražené, když nevyhrál člověk); `other` čtou lidští hráči, kteří nevyhráli. */
export interface GameOver { won: boolean; winner: number; kind: 'conquest' | 'wonder' | 'score' | 'defeat'; /** Čím hra skončila (i když vyhrál počítač). */ how?: 'conquest' | 'wonder' | 'score'; title: string; text: string; other?: string }

/** Nabídka od `from` hráči `to`: mír, pozvání do války proti `vs`, otevření hranic, vyslanectví, nebo výměna pohledu na města. */
export interface PeaceOffer { from: number; to: number; kind?: 'peace' | 'ally' | 'borders' | 'embassy' | 'view'; vs?: number }

export interface GameState {
  version: number
  seed: number
  scenario: ScenarioId
  rng: number
  turn: number
  /** Lidský hráč, který je právě na tahu. */
  cur: number
  maxTurns: number
  /** Svět hry: lidské národy (výchozí), nebo zvířecí říše. */
  world?: 'folk' | 'beasts'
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
  /** Kdo vstoupil do kterého věku první (id hráče, index = věk). */
  eraFirst: number[]
  /** Zprávy, které má rozhraní ukázat hráči `pid` v okně (nový věk apod.). */
  popups: { pid: number; title: string; text: string; /** Sluneční chrám získal jiný národ: okno s vůdcem a odpočtem místo obyčejné zprávy. */ wonder?: { by: number; taken?: boolean } }[]
  tutorial: string[]
}

/** Události pro vykreslovací vrstvu (animace). Nejsou součástí uložené hry. */
export type GameEvent =
  | { e: 'move'; unit: number; owner: number; path: [number, number][] }
  | { e: 'attack'; unit: number; owner: number; from: [number, number]; to: [number, number]; ranged: boolean; dmgDef: number; dmgAtt: number; city: boolean; /** Střílí obléhací stroj (letí kámen, ne šípy). */ siege?: boolean; /** Typ útočníka (ve zvířecím světě podle něj letí kámen, kost, žalud…). */ kind?: UnitId }
  | { e: 'die'; unit: number; x: number; y: number }
  /** Barbar z tábora odchází za hradby nově vzniklého městského státu (stává se posádkou). */
  | { e: 'settle'; unit: number; x: number; y: number; to: [number, number] }
  | { e: 'cityShot'; from: [number, number]; to: [number, number]; dmg: number }
  | { e: 'found'; city: number; x: number; y: number }
  | { e: 'capture'; city: number; x: number; y: number; by: number }
  | { e: 'spawn'; unit: number; x: number; y: number }
  | { e: 'sound'; id: string }
  /** Zvířecí svět: začalo nové roční období (mapa se přemaluje). */
  | { e: 'season'; season: 'spring' | 'summer' | 'autumn' | 'winter' }

/** Id barbarů: vždy poslední hráč v seznamu, za všemi národy. */
export const barbId = (s: { players: unknown[] }): number => s.players.length - 1
