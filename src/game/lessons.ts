// Výuková mise První kroky: pevný sled lekcí pro hráče, který tahovou strategii nikdy nehrál.
// Lekce se odškrtne sama, jakmile hráč udělá, co říká; splněné si hra pamatuje v `s.tutorial` (příkaz `tip`).
import { citiesOf, unitsOf } from './rules.ts'
import { unitFor } from './data.ts'
import { tipKey } from './commands.ts'
import type { GameState } from './types.ts'

export interface Lesson {
  id: string
  title: string
  /** Co přesně udělat, nebo na co se podívat. */
  text: string
  /** Proč: pojem, který lekce vysvětluje. */
  why: string
  /** Prvek rozhraní, na který ukáže šipka (selektor CSS). Víc selektorů oddělených ` || `: platí první, který je na obrazovce. */
  point?: string
  /** Výkladová lekce: nic se neplní, hráč ji odklikne tlačítkem Dál. */
  info?: boolean
  done: (s: GameState, pid: number) => boolean
}

const never = (): boolean => false
/** Číslo v řádku výnosů v panelu města (1 = obyvatelé, 2 = jídlo, 3 = výroba); dokud je panel zavřený, ukáže šipka na město na mapě. */
const cityYield = (n: number): string => `#city .yields span:nth-child(${n}) || .citylabel`

// Jména jednotek stojí v 1. pádě: jen tak je `worldText` přepíše na jména rodu, který se dívá (Čenich je u bobrů Potápěč).
export const LESSONS: Lesson[] = [
  { id: 'found', title: 'Založte první město', point: '[data-a="unit"][data-v="found"]',
    text: 'Na mapě stojí váš rod: stěhovaví, kteří nesou domov, a jeden strážce. Klikněte na stěhovavé a v panelu dole zvolte Založit město (klávesa B).',
    why: 'Město je srdce rodu. Vyrábí jednotky a stavby, živí obyvatele a pole kolem něj jsou vaše území.',
    done: (s, pid) => citiesOf(s, pid).length > 0 },
  { id: 'build', title: 'Dejte městu práci', point: '.citylabel',
    text: 'Klikněte na své město. Vlevo se otevře jeho panel s nabídkou – vyberte v ní rychlého průzkumníka, položku Čenich. Panel zavřete křížkem nebo klávesou Esc.',
    why: 'Město každý tah přidá trochu výroby. Až jí nastřádá tolik, kolik věc stojí, je hotovo. U každé položky vidíte, za kolik tahů to bude.',
    done: (s, pid) => citiesOf(s, pid).some(c => c.build) || unitsOf(s, pid).length > 2 },
  { id: 'research', title: 'Zvolte výzkum', point: '#topbar .research',
    text: 'Klikněte nahoře na ukazatel výzkumu (klávesa T) a vyberte technologii označenou žárovkou – tu doporučuje rádce.',
    why: 'Každá technologie odemkne něco nového: jednotku, stavbu nebo vylepšení polí.',
    done: (s, pid) => !!s.players[pid].research },
  { id: 'move', title: 'Rozhlédněte se',
    text: 'Klikněte na svou bojovou jednotku u města a potom na některé zvýrazněné pole – dojde tam ještě v tomto tahu. Kliknutím dál ji pošlete na cestu přes více tahů.',
    why: 'Tmavá místa mapy jste ještě neviděli. Mapu posouváte tažením myší nebo klávesami WASD a kolečkem ji přibližujete.',
    done: (s, pid) => { const c = citiesOf(s, pid)[0]; return !!c && unitsOf(s, pid).some(u => u.x !== c.x || u.y !== c.y) } },
  { id: 'endturn', title: 'Ukončete tah', point: '#endturn',
    text: 'Tah ukončíte velkým tlačítkem vpravo dole (klávesa Enter). Čeká-li ještě některá jednotka na rozkaz, tlačítko vás nejdřív zavede k ní; tah pak ukončí Shift + Enter. Potom táhnou soupeři a přijde váš další tah.',
    why: 'Hra běží po tazích. Za jeden tah se jednotka pohne jen o kousek a město vyrobí jen trochu, takže větší věci trvají několik tahů. Nikdo vás nehoní: tah trvá, dokud ho sami neukončíte.',
    done: s => s.turn >= 2 },

  // Suroviny: pět výkladových lekcí, šipka pokaždé ukáže na číslo, o kterém je řeč.
  { id: 'food', title: 'Jídlo: z něj město roste', info: true, point: cityYield(2),
    text: 'Rod hospodaří s pěti surovinami a všechny přibývají na začátku každého tahu. První je jídlo. Klikněte na město – šipka pak v jeho panelu ukáže, kolik jídla za tah zbývá.',
    why: 'Každý obyvatel obdělává jedno pole u města a nosí z něj, co pole dává; louky dávají nejvíc jídla. Sám sní 2 jídla za tah. Přebytek se střádá, a když je ho dost, přibude obyvatel – a ten obdělá další pole.',
    done: never },
  { id: 'prod', title: 'Výroba: za ni se staví', info: true, point: cityYield(3),
    text: 'Hned vedle jídla je v panelu města výroba. Každý tah se přičte k tomu, co město právě staví: k jednotce nebo ke stavbě.',
    why: 'Výrobu nosí obyvatelé z plání, lesů a pahorků. Čím víc jí město má, tím dřív je hotovo: věc za 22 výroby trvá při 5 výroby za tah pět tahů, při 15 jen dva. Ve výuce vyrábějí vaše města třikrát rychleji než v běžné hře, ať nečekáte.',
    done: never },
  { id: 'gold', title: 'Žaludy: pokladna rodu', info: true, point: '#topbar .stat[data-a="economy"]',
    text: 'Žaludy jsou peníze celého rodu. Vlevo nahoře vidíte, kolik jich máte, a za tím, o kolik se pokladna změní příští tah.',
    why: 'Žaludy nosí hlavně pobřežní vody, trhové vsi a obchod. Platí se z nich údržba staveb a většího vojska. Za žaludy také ve městě koupíte rozestavěnou věc hned, bez čekání.',
    done: never },
  { id: 'sci', title: 'Věda: žene výzkum', info: true, point: '#topbar .stat[data-a="economy"] ~ .stat[data-a="economy"] || #topbar .research',
    text: 'Baňka nahoře ukazuje vědu za tah. Každý tah se přičte k technologii, kterou právě zkoumáte; pruh vedle říká, kolik tahů ještě zbývá.',
    why: 'Každí dva obyvatelé dávají 1 vědu a něco přidá hlavní město. Větší města a učené stavby proto znamenají rychlejší výzkum.',
    done: never },
  { id: 'culture', title: 'Kultura: hranice a tradice', info: true, point: '#topbar [data-a="trad-open"]',
    text: 'Poslední surovina je kultura. Nahoře vidíte, kolik jí rod nastřádal a kolik stojí další tradice.',
    why: 'Kulturu dávají města a stavby jako totem. Dělá dvě věci: město si za ni samo přibírá další pole kolem sebe a celý rod si za ni vybírá tradice, trvalé výhody.',
    done: never },

  { id: 'scout', title: 'Pošlete průzkumníka do světa', point: '#unitpanel[data-type="scout"] [data-a="unit"][data-v="auto"]',
    text: 'Ukončujte tahy, dokud město průzkumníka nedokončí – strážce u města zatím nechte doma. Pak průzkumníka vyberte a dejte mu rozkaz Zkoumat (klávesa E): mapu bude odkrývat sám. Městu mezitím zadejte další výrobu: hrabáče.',
    why: 'V neznámu leží místa pro další města, poustevny s dary i krysí brlohy. Kdo zná okolí, lépe se rozhoduje.',
    done: (s, pid) => unitsOf(s, pid).some(u => u.auto && u.type === unitFor(s.players[pid].nation, 'scout')) },
  { id: 'improve', title: 'Hrabáči: z pole dostanete víc', point: '#unitpanel[data-type="worker"] [data-a="unit"][data-v="auto"]',
    text: 'Postavte ve městě hrabáče. Až budou hotoví, vyberte je a dejte jim rozkaz Automaticky (klávesa E): sami vylepší pole, která městu pomohou nejvíc. Chcete-li je vodit sami, klikněte s nimi na pole a vyberte práci.',
    why: 'Hrabáči vylepšují pole, aby dávala víc: záhon přidá poli 1 jídlo, lom a dřevárna 1 výrobu, ohrada 1 jídlo i 1 výrobu, trhová ves 1 žalud. To je navíc každý tah, dokud město stojí, a proto se hrabáči vyplatí mezi prvními. Druhy vylepšení odemyká výzkum; vylepšení se počítá jen na poli, které některý obyvatel obdělává.',
    done: (s, pid) => unitsOf(s, pid).some(u => u.type === 'worker' && (u.auto || u.workLeft > 0)) || s.tiles.some(t => t.owner === pid && !!t.imp) },
  { id: 'settle', title: 'Založte druhé město',
    text: 'Postavte ve městě stěhovavé. Blikající světlé značky na mapě ukazují dobrá místa: klikněte na stěhovavé, potom na značku, a po příchodu se sami usadí.',
    why: 'Každé město má vlastní jídlo, výrobu, vědu i kulturu. Dvě města proto zvládnou dvakrát tolik než jedno a rod, který se nerozrůstá, zaostane.',
    done: (s, pid) => citiesOf(s, pid).length > 1 },
  { id: 'tradition', title: 'Vyberte tradici', point: '#topbar [data-a="trad-open"]',
    text: 'Až se ukazatel kultury nahoře rozsvítí, klikněte na něj (klávesa C) a jednu tradici si vyberte. Do té doby hrajte dál.',
    why: 'Tradice je trvalá výhoda pro celý rod: víc jídla, výroby, vědy nebo silnější vojsko. Každá další stojí víc kultury.',
    done: (s, pid) => s.players[pid].traditions.length > 0 },

  { id: 'fight', title: 'Boj: síla proti síle', info: true, point: '#unitpanel .stats',
    text: 'Vyberte bojovou jednotku. V panelu dole má dvě čísla: životy (srdce, nejvýš 100) a sílu. Boj zblízka je výměna ran: obě strany ztratí životy a komu dojdou, ten padne.',
    why: 'Rozhoduje poměr sil. Stejně silné jednotky si vezmou každá asi 28 životů. Dvakrát silnější vezme slabší kolem 62 a sama ztratí jen 13. Náhoda výsledek posune nejvýš o 15 %, takže boj jde spočítat předem.',
    done: never },
  { id: 'fight2', title: 'Boj: co sílu mění', info: true,
    text: 'Než zaútočíte, najeďte s vybranou jednotkou myší na nepřítele: dole uprostřed hra ukáže sílu útoku proti obraně a odhad ztrát obou stran. Vyjde-li to špatně, neútočte.',
    why: 'Obránci pomáhá terén: pahorkatina, les i opevnění přidávají každé čtvrtinu síly a útok přes řeku pětinu ubírá. Zraněná jednotka je slabší, až o třetinu – proto se vyplatí útočit ve dvou po sobě a zraněné nechat tah stát, ať se léčí.',
    done: never },
  { id: 'camp', title: 'Vypalte krysí brloh',
    text: 'V divočině táboří krysáci. Postavte druhou bojovou jednotku a pošlete obě k brlohu, který průzkumník odkryl. Zaútočíte tak, že jednotku vyberete a kliknete na nepřítele v červeném rámečku; až stráž padne, vstupte na brloh.',
    why: 'Stráž brlohu je opevněná, takže první útok bolí. Druhá jednotka udeří do zraněné stráže a dorazí ji. Vypálený brloh přinese žaludy a krysáci z něj přestanou vyrážet.',
    done: (s, pid) => (s.players[pid].camps ?? 0) > 0 },
  { id: 'promo', title: 'Povyšte jednotku', point: '#unitpanel .promo',
    text: 'Bojem jednotka sbírá zkušenosti: 4 za útok, další 3 za zabití a 2, když se ubrání. Při 10 zkušenostech čeká na povýšení – vyberte ji a v jejím panelu zvolte jedno ze čtyř.',
    why: 'Výcvik přidá 15 % síly vždy, Zocelení 20 % při obraně, Ranhojič léčí každý tah a Pochodník přidá pohyb. Povýšení navíc hned vyléčí 25 životů. Zkušená jednotka je cennější než nová, tak ji neposílejte do předem prohraného boje.',
    done: (s, pid) => unitsOf(s, pid).some(u => u.promos.length > 0) },
  { id: 'end', title: 'To hlavní už umíte', info: true,
    text: 'Umíte založit město, hospodařit se surovinami, zkoumat, vylepšovat pole i bojovat. Za horami sídlí druhý rod; v této misi na vás nezaútočí, v běžné hře ano. Partii můžete dohrát, nebo v Menu začít novou hru – v ní města vyrábějí třikrát pomaleji než tady, takže první jednotky trvají déle.',
    why: 'V plné hře jde o to přečkat ostatní rody: dobýt jejich sídelní města, nebo vypěstovat Starý dub, jehož praky dostřelí kamkoli. Rádce se žárovkou vám bude radit dál a vše najdete v Menu pod Jak hrát.',
    done: never },
]

/** Lekce, která je teď na řadě (první nesplněná), a její pořadí; `null` mimo výuku a po jejím konci. */
export function lessonNow(s: GameState, pid: number): { n: number; lesson: Lesson } | null {
  if (s.scenario !== 'tutorial') return null
  const n = LESSONS.findIndex(l => !s.tutorial.includes(tipKey(pid, `lesson:${l.id}`)))
  return n < 0 ? null : { n, lesson: LESSONS[n] }
}

/** Lekce, které hráč právě splnil a hra je ještě nemá zapsané – v jakémkoli pořadí, ať nikdo nečeká na krok, který už udělal. */
export function lessonsDone(s: GameState, pid: number): Lesson[] {
  if (s.scenario !== 'tutorial') return []
  return LESSONS.filter(l => !s.tutorial.includes(tipKey(pid, `lesson:${l.id}`)) && l.done(s, pid))
}
