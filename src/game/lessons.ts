// Výuková mise První kroky: pevný sled lekcí pro hráče, který tahovou strategii nikdy nehrál.
// Lekce se odškrtne sama, jakmile hráč udělá, co říká; splněné si hra pamatuje v `s.tutorial` (příkaz `tip`).
import { citiesOf, unitsOf } from './rules.ts'
import { tipKey } from './commands.ts'
import type { GameState } from './types.ts'

export interface Lesson {
  id: string
  title: string
  /** Co přesně udělat. */
  text: string
  /** Proč: pojem, který lekce vysvětluje. */
  why: string
  /** Prvek rozhraní, na který se má kliknout (selektor CSS); rozhraní ho rozbliká. */
  point?: string
  done: (s: GameState, pid: number) => boolean
}

export const LESSONS: Lesson[] = [
  { id: 'found', title: 'Založte první město', point: '[data-a="unit"][data-v="found"]',
    text: 'Na mapě stojí váš rod: stěhovaví, kteří nesou domov, a rváč, který je hlídá. Klikněte na stěhovavé a v panelu dole zvolte Založit město (klávesa B).',
    why: 'Město je srdce rodu. Vyrábí jednotky a stavby, živí obyvatele a pole kolem něj jsou vaše území.',
    done: (s, pid) => citiesOf(s, pid).length > 0 },
  { id: 'build', title: 'Dejte městu práci',
    text: 'Klikněte na své město. Vlevo se otevře jeho panel s nabídkou – vyberte v ní Čenicha, rychlého průzkumníka. Panel zavřete křížkem nebo klávesou Esc.',
    why: 'Město každý tah přidá trochu výroby. Až jí nastřádá tolik, kolik věc stojí, je hotovo. U každé položky vidíte, za kolik tahů to bude.',
    done: (s, pid) => citiesOf(s, pid).some(c => c.build) || unitsOf(s, pid).length > 2 },
  { id: 'research', title: 'Zvolte výzkum', point: '#topbar .research',
    text: 'Klikněte nahoře na ukazatel výzkumu (klávesa T) a vyberte technologii označenou žárovkou – tu doporučuje rádce.',
    why: 'Věda přibývá každý tah sama. Každá technologie odemkne něco nového: jednotku, stavbu nebo lepší pole.',
    done: (s, pid) => !!s.players[pid].research },
  { id: 'move', title: 'Rozhlédněte se',
    text: 'Klikněte na rváče a potom na některé zvýrazněné pole – dojde tam ještě v tomto tahu. Kliknutím dál ho pošlete na cestu přes více tahů.',
    why: 'Tmavá místa mapy jste ještě neviděli. Mapu posouváte tažením myší nebo klávesami WASD a kolečkem ji přibližujete.',
    done: (s, pid) => { const c = citiesOf(s, pid)[0]; return !!c && unitsOf(s, pid).some(u => u.x !== c.x || u.y !== c.y) } },
  { id: 'endturn', title: 'Ukončete tah', point: '#endturn',
    text: 'Tah ukončíte velkým tlačítkem vpravo dole (klávesa Enter). Čeká-li ještě některá jednotka na rozkaz, tlačítko vás nejdřív zavede k ní; tah pak ukončí Shift + Enter. Potom táhnou soupeři a přijde váš další tah.',
    why: 'Hra běží po tazích. Za jeden tah se jednotka pohne jen o kousek a město vyrobí jen trochu, takže větší věci trvají několik tahů. Nikdo vás nehoní: tah trvá, dokud ho sami neukončíte.',
    done: s => s.turn >= 2 },
  { id: 'scout', title: 'Pošlete čenicha na průzkum', point: '[data-a="unit"][data-v="auto"]',
    text: 'Ukončujte tahy, dokud město čenicha nedokončí. Pak ho vyberte a dejte mu rozkaz Zkoumat (klávesa E) – mapu bude odkrývat sám. Městu mezitím zadejte další výrobu: hrabáče.',
    why: 'V neznámu leží místa pro další města, poustevny s dary i krysí brlohy. Kdo zná okolí, lépe se rozhoduje.',
    done: (s, pid) => unitsOf(s, pid).some(u => u.auto && u.type !== 'worker') },
  { id: 'improve', title: 'Vylepšete pole', point: '[data-a="unit"][data-v="auto"]',
    text: 'Postavte ve městě hrabáče. Až budou hotoví, vyberte je a dejte jim rozkaz Automaticky (klávesa E): sami postaví záhony a lomy tam, kde to městu nejvíc pomůže.',
    why: 'Číslo na štítku města je počet obyvatel. Každý obyvatel obdělává jedno pole v okolí a nosí z něj jídlo, výrobu a žaludy. Vylepšené pole dává víc; z jídla navíc město roste.',
    done: (s, pid) => unitsOf(s, pid).some(u => u.type === 'worker' && (u.auto || u.workLeft > 0)) || s.tiles.some(t => t.owner === pid && !!t.imp) },
  { id: 'settle', title: 'Založte druhé město',
    text: 'Postavte ve městě stěhovavé. Blikající světlé značky na mapě ukazují dobrá místa: klikněte na stěhovavé, potom na značku, a po příchodu se sami usadí.',
    why: 'Každé město vyrábí, zkoumá a živí obyvatele zvlášť. Dvě města zvládnou dvakrát tolik práce než jedno – proto se rod rozrůstá.',
    done: (s, pid) => citiesOf(s, pid).length > 1 },
  { id: 'tradition', title: 'Vyberte tradici', point: '#topbar [data-a="trad-open"]',
    text: 'Města střádají kulturu. Až se její ukazatel nahoře rozsvítí, klikněte na něj (klávesa C) a jednu tradici si vyberte. Do té doby hrajte dál.',
    why: 'Tradice je trvalá výhoda pro celý rod: víc jídla, výroby, vědy nebo silnější vojsko. Kultura také rozšiřuje hranice měst.',
    done: (s, pid) => s.players[pid].traditions.length > 0 },
  { id: 'camp', title: 'Vypalte krysí brloh',
    text: 'V divočině táboří krysáci. Postavte ještě jednoho rváče a pošlete oba k brlohu, který čenich odkryl. Zaútočíte tak, že vyberete rváče a kliknete na nepřítele v červeném rámečku; až stráž padne, vstupte na brloh.',
    why: 'V boji vyhrává silnější a zdravější jednotka a hra vám před útokem ukáže odhad. Dva na jednoho je jistota. Zraněná jednotka se léčí, když tah stojí.',
    done: (s, pid) => (s.players[pid].camps ?? 0) > 0 },
  { id: 'end', title: 'To hlavní už umíte',
    text: 'Umíte založit město, vyrábět, zkoumat, vylepšovat pole i bojovat. Za horami sídlí druhý rod; v této misi na vás nezaútočí, v běžné hře ano. Partii můžete dohrát, nebo v Menu začít novou hru.',
    why: 'V plné hře jde o to přečkat ostatní rody: dobýt jejich sídelní města, nebo vypěstovat Starý dub, jehož praky dostřelí kamkoli. Rádce se žárovkou vám bude radit dál a vše najdete v Menu pod Jak hrát.',
    done: () => false },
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
