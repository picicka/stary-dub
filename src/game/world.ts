// Rody po svém: každý rod říká jednotkám a svým sídlům vlastními slovy (viz ZVIRATA.md). Tabulky v data.ts drží obecná
// zvířecí jména; setViewer je vymění za jména rodu, jehož očima se hráč dívá, a worldText totéž udělá v běžícím textu.
import { NATIONS, TECHS, UNITS, type NationId, type TechId, type UnitId } from './data.ts'

/** Úvod světa pro encyklopedii a menu. */
export const WORLD_DESC = 'Lidé z kraje odešli. Osm zvířecích říší se pře o Starý dub uprostřed hvozdu – kdo pod ním svolá Velký sněm, tomu se ostatní podřídí.'

/**
 * Jména jednotek podle druhu: každé zvíře si říká po svém (čenich mají šelmy, sova má bystrozrak, bobr potápěče).
 * Co tu druh nemá, jmenuje se obecně (UNIT_B). Rod a číslo drží s obecným jménem, aby seděly věty, které hra skládá.
 */
const KIN_UNITS: Partial<Record<NationId, Partial<Record<UnitId, string>>>> = {
  // Bobři: voda, zuby, klády a hráze.
  aur: { settler: 'Hrázaři', worker: 'Hlodáči', trader: 'Nůšař', scout: 'Potápěč', warrior: 'Pleskač', spearman: 'Kůlař', archer: 'Vrhač třísek', crossbow: 'Vrhač polen', chariot: 'Peřejník', swordsman: 'Zubáč', manatarms: 'Kůrník', knight: 'Hrázný', catapult: 'Kácič', trebuchet: 'Stromolam', ram: 'Podhryz', galley: 'Plť', trireme: 'Plovoucí hráz' },
  // Jezevci: drápy, podzemí, umíněnost.
  khar: { settler: 'Hloubiči', worker: 'Kutáči', trader: 'Tlumokář', scout: 'Slídil', warrior: 'Drápáč', spearman: 'Trnáč', archer: 'Vrhač hrud', crossbow: 'Vrhač kamení', horseman: 'Dusal', axeman: 'Drápník', manatarms: 'Krunýřník', knight: 'Pruhatec', catapult: 'Podkopník', trebuchet: 'Podkopmistr', ram: 'Rozrývač', galley: 'Necky', trireme: 'Koryto' },
  // Vydry: peřeje, oblázky, mušle.
  thal: { settler: 'Přeplavci', worker: 'Rákosníci', trader: 'Mušlař', scout: 'Proudař', warrior: 'Oblázkář', hoplite: 'Mušlonoš', archer: 'Vrhač mušlí', crossbow: 'Harpunář', horseman: 'Kluzák', swordsman: 'Ostrozub', manatarms: 'Lasturník', knight: 'Vírník', catapult: 'Škeblomet', trebuchet: 'Přílivový prak', ram: 'Splavník', galley: 'Vodní hlídka', trireme: 'Proudová stráž' },
  // Lišky: psovité šelmy – čenich jim patří; lest a les.
  sylv: { settler: 'Poutníci', worker: 'Hrabáči', trader: 'Handlíř', scout: 'Čenich', warrior: 'Rafan', spearman: 'Ostnáč', hunter: 'Stopař', crossbow: 'Vrhač žaludů', horseman: 'Úskočník', swordsman: 'Drápník', manatarms: 'Pancéřník', knight: 'Rudochvost', catapult: 'Šiškomet', trebuchet: 'Žhavomet', ram: 'Podpalovač', galley: 'Kánoe', trireme: 'Válečná kánoe' },
  // Vlci: smečka, tesáky, pláň.
  tark: { settler: 'Kočovníci', worker: 'Hrabáči', trader: 'Soumar', scout: 'Čenich', warrior: 'Tesák', spearman: 'Ostnohřbet', archer: 'Vrhač kostí', crossbow: 'Kostěný střelec', raider: 'Štvanec', swordsman: 'Trhač', manatarms: 'Ocelozub', knight: 'Stepní vichr', catapult: 'Kostěný prak', trebuchet: 'Lebkomet', ram: 'Kládonoš', galley: 'Kožený člun', trireme: 'Dlouhý člun' },
  // Křečci: líce, zrní, spižírny.
  zahi: { settler: 'Spižírníci', worker: 'Zrnaři', trader: 'Hokynář', scout: 'Čmuchal', warrior: 'Lícník', spearman: 'Osinář', camel: 'Lícní střelec', crossbow: 'Ořechomet', horseman: 'Kolař', swordsman: 'Hryzal', manatarms: 'Slupkáč', knight: 'Zlatolíc', catapult: 'Ořechový prak', trebuchet: 'Kaštanomet', ram: 'Válec', galley: 'Skořápka', trireme: 'Tykev' },
  // Medvědi: tlapy, med, skály.
  morv: { settler: 'Brtníci', worker: 'Kamenáři', trader: 'Medonoš', scout: 'Větřil', warrior: 'Tlapáč', spearman: 'Kůlonoš', archer: 'Balvanář', crossbow: 'Skalomet', horseman: 'Dupák', swordsman: 'Drtič', manatarms: 'Skalák', knight: 'Hromotluk', catapult: 'Balvanomet', ballista: 'Sosnomet', trebuchet: 'Horotřas', ram: 'Bořič', galley: 'Kmen', trireme: 'Dvojkmen' },
  // Sovy: oči, křídla, noc.
  lume: { settler: 'Hnízdiči', worker: 'Větvičkáři', trader: 'Brašnář', scout: 'Bystrozrak', templar: 'Strážce svitků', spearman: 'Zobáč', archer: 'Brkostřel', crossbow: 'Noční střelec', horseman: 'Střemhlav', swordsman: 'Spár', manatarms: 'Výr', knight: 'Noční lovec', catapult: 'Kamenonoš', trebuchet: 'Hromonoš', ram: 'Klovač', galley: 'Letka', trireme: 'Noční letka' },
}
// Běžnou jednotku, kterou rodu nahrazuje jeho rodová, rod nestaví: kde na ni text narazí (výzkum, hlášení), stojí jméno rodové.
for (const [n, own] of Object.entries(KIN_UNITS) as [NationId, Partial<Record<UnitId, string>>][]) {
  const u = NATIONS[n].unique, base = UNITS[u].replaces
  if (base) own[base] = own[u] ?? UNITS[u].name
}
/** Co vrhá základní střelec rodu (4. pád, do popisu jednotky místo obecných kamenů). */
const KIN_AMMO: Partial<Record<NationId, string>> = { aur: 'třísky', khar: 'hroudy', thal: 'mušle', tark: 'kosti', zahi: 'zrní', morv: 'balvany', lume: 'brka' }
/**
 * Jméno jednotky, jak jí říká daný rod. Cizí jméno, které se shoduje s obecným (liščí Čenich, krysí Rváč), by worldText
 * přepsal na jméno rodu, který se dívá; proto dostane dovnitř neviditelný spojovač slov (U+2060) a převod ho mine.
 */
export function kinUnitName(nation: NationId, id: UnitId): string {
  const name = KIN_UNITS[nation]?.[id] ?? GENERIC[id]
  return nation !== viewer && unitMap.has(name) ? `${name[0]}⁠${name.slice(1)}` : name
}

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

/** Obecná jména jednotek (z tabulky, než je setViewer vymění za jména rodu). */
const GENERIC = Object.fromEntries(Object.entries(UNITS).map(([id, u]) => [id, u.name])) as Record<UnitId, string>
const low = (x: string) => x[0].toLowerCase() + x.slice(1)
const cap = (x: string) => x[0].toUpperCase() + x.slice(1)

/** Pády množného jména tlupy (Hrabáči, Poutníci, Přeplavci, Stěhovaví): [1., 4., 2., 3., 6., 7.]. */
function herd(n: string): string[] {
  const cut = (k: number) => n.slice(0, -k)
  if (n.endsWith('aví')) return [n, `${cut(1)}é`, `${cut(1)}ých`, `${cut(1)}ým`, `${cut(1)}ých`, `${cut(1)}ými`]
  if (n.endsWith('íci')) return [n, `${cut(2)}ky`, `${cut(2)}ků`, `${cut(2)}kům`, n + 'ch', `${cut(2)}ky`]
  return [n, `${cut(1)}e`, `${cut(1)}ů`, `${cut(1)}ům`, `${cut(1)}ích`, n]
}
const INSTR = 5, LOC = 4
/** Předložky, po kterých stojí 7. a 6. pád; podle nich se rozliší tvary, které má obecné jméno stejné (Hrabáči, Stěhovavých). */
const BEFORE_INSTR = /(?:^|[^\p{L}])(?:s|se|za|před|nad|pod|mezi)[  ]$/iu
const BEFORE_LOC = /(?:^|[^\p{L}])(?:o|v|ve|na|při|po)[  ]$/iu

/** Jména jednotek v běžícím textu: obecné jméno → jméno rodu; dělníci a stěhovaví ve všech pádech. */
let unitRe: RegExp | null = null
let unitMap = new Map<string, string[]>()
function buildUnitTerms(own: Partial<Record<UnitId, string>> | undefined): void {
  unitRe = null
  unitMap = new Map()
  if (!own) return
  // Obecné jméno, které je součástí jiného jména, se samo nepřevádí – rozbilo by ho.
  const names = [...Object.values(GENERIC), ...Object.values(own)]
  const inside = (w: string) => names.some(n => n !== w && new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, 'u').test(n))
  for (const id of Object.keys(own) as UnitId[]) {
    const to = own[id]!, from = GENERIC[id]
    if (to === from || inside(from)) continue
    if (id === 'worker' || id === 'settler') {
      const g = herd(from), k = herd(to)
      g.forEach((form, i) => {
        // Tvar se stejným zápisem v jiném pádě dostane všechny kandidáty a vybere se podle předložky.
        const cands = g.map((f, j) => (f === form ? j : -1)).filter(j => j >= 0)
        const pick = cands.map(j => k[j])
        unitMap.set(form, cands.length > 1 ? [...pick, String(cands)] : pick)
        unitMap.set(low(form), cands.length > 1 ? [...pick.map(low), String(cands)] : pick.map(low))
      })
    } else { unitMap.set(from, [to]); unitMap.set(low(from), [low(to)]) }
  }
  // Před jménem může stát předložka „s/se“: bere se s ním, protože její tvar závisí na jménu rodu (se spižírníky, s kočovníky).
  if (unitMap.size) unitRe = new RegExp(`(?<![\\p{L}])(?:([sS])e?([ \u00a0]))?(${[...unitMap.keys()].sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`, 'gu')
}
function replaceUnits(text: string): string {
  if (!unitRe) return text
  return text.replace(unitRe, (_m: string, s: string | undefined, gap: string | undefined, w: string, at: number, all: string) => {
    const v = unitMap.get(w)!
    let out = v[0]
    if (v.length > 1) {
      const cands = v[v.length - 1].split(',').map(Number), before = all.slice(Math.max(0, at - 8), at)
      const want = s ? INSTR : BEFORE_INSTR.test(before) ? INSTR : BEFORE_LOC.test(before) ? LOC : -1
      const i = cands.indexOf(want)
      out = v[i >= 0 ? i : 0]
    }
    return s ? `${s}${/^[sšzž]/i.test(out) ? 'e' : ''}${gap}${out}` : out
  })
}

const viewSaved: (() => void)[] = []
let viewer: NationId | null = null
/** Čí jména jednotek a slovo pro sídlo se mají v textech používat (rod hráče, který se dívá). */
export function setViewer(nation: NationId | null): void {
  if (nation === viewer) return
  viewer = nation
  // Jména jednotek po svém: nejdřív zpět obecná, pak jména rodu; s nimi i texty „co technologie odemyká“.
  while (viewSaved.length) viewSaved.pop()!()
  const own = nation ? KIN_UNITS[nation] : undefined
  if (own) {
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
  // Střelec každého rodu vrhá to, podle čeho se jmenuje.
  const ammo = nation ? KIN_AMMO[nation] : undefined
  if (ammo) {
    const old = UNITS.archer.desc
    UNITS.archer.desc = old.replace('kameny', ammo)
    viewSaved.push(() => { UNITS.archer.desc = old })
  }
  buildUnitTerms(own)
  const w = nation ? CITY_WORD[nation] : undefined
  cityTerms = []
  textCache.clear()
  if (!w) return
  // Od nejdelšího tvaru, ať „městech“ nezůstane napůl; předložka „ve městě“ se řídí novým slovem.
  const order = CITY_FORMS.map((f, i) => [f, w[i]] as [string, string]).sort((a, b) => b[0].length - a[0].length)
  const ve = /^(s[^aeiouyáéíóúůý]|z[^aeiouyáéíóúůý]|v|f|hn)/.test(w[3]) ? 've' : 'v'
  cityTerms.push([/(?<![\p{L}])ve městě(?![\p{L}])/gu, `${ve} ${w[3]}`], [/(?<![\p{L}])Ve městě(?![\p{L}])/gu, `${cap(ve)} ${w[3]}`])
  // Vokalizace předložek: „z zimoviště“ → „ze zimoviště“, „s sklady“ → „se sklady“.
  for (const [prep, re] of [['z', /^[zsšž]/], ['s', /^[szšž]/], ['k', /^[k]/]] as [string, RegExp][]) for (const [f, to] of order) {
    if (!re.test(to)) continue
    const full = prep === 'k' ? 'ke' : `${prep}e`
    cityTerms.push([new RegExp(`(?<![\\p{L}])${prep}[  ]${f}(?![\\p{L}])`, 'gu'), `${full} ${to}`], [new RegExp(`(?<![\\p{L}])${prep.toUpperCase()}[  ]${f}(?![\\p{L}])`, 'gu'), `${cap(full)} ${to}`])
  }
  for (const [f, to] of order) cityTerms.push([new RegExp(`(?<![\\p{L}])${f}(?![\\p{L}])`, 'gu'), to], [new RegExp(`(?<![\\p{L}])${cap(f)}(?![\\p{L}])`, 'gu'), cap(to)])
}

/** Rod hráče, jehož očima se texty a ikony ukazují. */
export const currentViewer = (): NationId | null => viewer

// Převedené texty: rozhraní se překresluje často a pořád stejnými větami. Zahodí se při změně hráče.
const textCache = new Map<string, string>()

/** Text z pravidel či rozhraní slovy rodu, který se dívá (jména jednotek, slovo pro sídlo). Opakovaný převod už nic nemění. */
export function worldText(text: string): string {
  if (!viewer) return text
  const known = textCache.get(text)
  if (known !== undefined) return known
  if (textCache.size > 4000) textCache.clear()
  let out = replaceUnits(text)
  for (const [re, to] of cityTerms) out = out.replace(re, to)
  textCache.set(text, out)
  return out
}

/** Hotové HTML rozhraní slovy rodu: převede texty mezi značkami a bublinové nápovědy, značky nechá být. */
export function worldHtml(html: string): string {
  if (!viewer) return html
  return html.replace(/<[^>]*>|[^<]+/g, part => (part[0] !== '<' ? worldText(part)
    : part.replace(/(\s(?:data-tip|title|alt|placeholder)=")([^"]*)/g, (_, attr: string, val: string) => attr + worldText(val))))
}

/** Pravidlo, kterým rod hraje jinak. */
export function kinWay(nation: NationId): { name: string; desc: string } | null {
  const n = NATIONS[nation]
  return n?.way ? { name: n.way, desc: n.wayDesc ?? '' } : null
}
/** Barvy srsti rodu pro kresbu jednotek. */
export function kinFur(nation: NationId): [number, number] | null {
  const n = NATIONS[nation]
  return n ? [n.fur, n.furDark] : null
}
