// Rozhraní v HTML nad plátnem: lišta, panely, okna, menu, tutoriál.
import { isMarvel, MARVEL } from '../game/data.ts'
import { marvelAt, marvelsOf, siteAt } from '../game/marvel.ts'
import {
  BUILDINGS, BUILDING_IDS, DIFFICULTY, IMPROVEMENTS, PILLAGE_GOLD, NATIONS, PLAYABLE, RESOURCES, TECHS, TECH_IDS, TERRAIN, UNITS, UNIT_IDS, BRANCHES, BRANCH_IDS, branchOf,
  GAME_LENGTHS, EUREKA, UNIQUE_SCALE, NATION_BUILDING, nationBuilding, buildingName, buildingDesc, buildingIcon, type BuildingId, type Difficulty, type ImprovementId, type NationId, type TechId, type UnitId, PROJECTS } from '../game/data.ts'

import { buildWhy, describeAI, lairWork, recommendBuild, siteScore, techAdvice } from '../game/ai.ts'

import { attitudeWord, buyBlock, buyPrice, DEAL_TURNS, GIFT, saleBlock, salePrice, TRADABLE } from '../game/diplo.ts'

import { acornWord, unitFor, SUNFLOWER, ERAS, GOLDEN_TURNS, PERSONAS, PROMOS, ROAD, SCENARIOS, SCENARIO_IDS, TRADITIONS, TRADITION_IDS, XP_LEVELS, traditionCost, type ScenarioId, type TraditionId } from '../game/data.ts'
import { GAIN_KEYS, PER_BONUS, buildingNow, techBuildings, techIcons, techNow } from './techGain.ts'
import { logoHtml, playIntro } from './intro.ts'
import { currentViewer, kinUnitName, kinWay, setViewer, worldHtml, worldText } from '../game/world.ts'
import { generateScenario, handSeed, mapSize, TIERS, tierOf, type Landform } from '../game/mapgen.ts'

import { grade, matchup, roleOf, ROLES, TARGETS, type RoleId, type Target } from '../game/roles.ts'
import { hexCenter, hexDist } from '../game/hex.ts'

import { headcount, militaryAt, swanAppetite, iceBound, warFallout, DAMAGE_SPREAD, attitudeGain, cityDefense, GARRISON_SHARE, slotOf, EMBASSY_ATT, EMBASSY_COST, VIEW_RADIUS, embassyWord, hasEmbassy, OPEN_TURNS, openBorders, isIce, CONQUEST_TURNS, WONDER_TURNS, SIEGE_UNITS, besieged, wonderCity, wonderLeft, seatCount, atWar, availableBuilds, availableTechs, borderCost, borderOptions, borderTarget, popCap, openTraditions, branchDone, buyCost, buyItemBlock, buyItemCost, canBuy, canFoundCity, cityAt, isRuined, REPAIR_COST, attackBlock, PROMO_NO_MOVES, cityWalls, cityTotal, wallMax, WALL_MELEE, WALL_RANGED, cityMaxHp, citiesOf, cityStrength, cityYields, cultureSources, freeUnits, growthNeed, hasTech, idx, cityTargets, escortBlock, escortOf, wardOf, isCivilian, isEmbarked, isNaval, isWater, isWinter, itemCost, itemName, maxMoves, sameItem, playerIncome, previewAttack, resourceVisible, score, tileYield, unitBlockReason, takesPop, disbandGain, unitStrength, unitsAt, unitsOf, UNITS_PER_SOURCE, resourceReport, unitsNeeding, traditionAdvice, techPath, foundBlock, isCoastal, traditionReady, pendingPromos, promoCount, promoChoices, techCost, eurekaShare, unitStats, unitSize, formationName, FORMATION, mergeTargets, splitBlock, tileJobs, jobInfo, jobPending, recommendJob, pillageBlock, upgradeBlock, upgradeCost, upgradeTarget, seasonOf, seasonLeft, seasonKinText, yearOf, SEASON_NAMES, SEASON_TEXT } from '../game/rules.ts'
import { actors, canAct, clearSave, hasSave, humanSeats, readSaveFile, START_TECHS } from '../game/state.ts'
import { cityTradeTargets, routeFree, routePath, routeSlots, routeValue, routeYield, routesOf, tradeTargets, traderHome, yieldText } from '../game/trade.ts'

import { CHAT_MAX, cleanCode } from '../net/session.ts'

import { tipKey } from '../game/commands.ts'
import { LESSONS, lessonNow, lessonsDone } from '../game/lessons.ts'

import { ALLY, bonusText, campOutlook, FATES, fateOptions, FOE_TURNS, FRIEND, giftUnitTarget, guardText, isState, KEEP_RANGE, LORD_LEVEL, QUEST_POINTS, questText, REVOLT_TURNS, STATE_KINDS, stateBonus, stateCities, stateHostile, stateLevel, stateLord, type StateCity, type StateFate } from '../game/states.ts'
import { barbId, type BuildItem, type City, type GameState, type CityFocus, type Note, type Unit } from '../game/types.ts'
import { isMusicOn, isMuted, playTrack, stopTrack, setMusic, setMusicMood, setMusicVolume, setMuted, setSfxVolume, sfx, trackList } from '../audio.ts'
import type { App, Attention } from '../app.ts'
import type { Lens } from '../view/MapScene.ts'

import { cityIconUrl, roleIconUrl, fineIconsOn, setFineIcons, setGore, unitIconUrl } from '../view/nationArt.ts'
import { pediaHtml, PEDIA_TABS, techArtUrl, type PediaTab } from './pedia.ts'

import * as diplo from './diplo.ts'
import { showTrade } from './trade.ts'
import { tribeVoice, voice } from '../game/voice.ts'
import { fateFilm, overFilm, peaceFilm, tribeFilm } from './film.ts'
import { isWild, knownOaks, oakAt, oakCity, oakCost, oakGrown, oakKnown, oakLeft, oakOf, oakPlantBlock, oakStageName, oakWorking, slingAt, slingsOf } from '../game/oak.ts'
import { OAK, TRADE, shownBuildings, upgradeBases, techCol, TECH_COLS } from '../game/data.ts'
import * as help from './help.ts'
import * as settings from './settings.ts'
import { ART, GEMINI, setGemini } from '../view/artMode.ts'
import { buildLabel, buildUrl } from '../build.ts'

/** Složka s obrázky rozhraní včetně základní adresy webu. */
/** Složka obrázků rozhraní; v jemné grafice jejich podoby ve dvojnásobném rozlišení (viz `setUiFine`). */
export let UI = `${import.meta.env.BASE_URL}assets/ui/`
/** Přepne obrázky rozhraní (ikony, portréty, erby) i ikony jednotek a měst na jemné, nebo zpět. */
export function setUiFine(on: boolean): void {
  UI = `${import.meta.env.BASE_URL}${on ? `${ART}ui2` : 'assets/ui'}/`
  setFineIcons(on)
  document.body.classList.toggle('painted', on && GEMINI) // malované ikony se zmenšují hladce (style.css)
}
export const NB = ' '
/** Česká typografie: pevná mezera za jednopísmennými předložkami a spojkami a mezi číslem a jednotkou. */
export function typo(s: string): string {
  return s
    .replace(/(?<=^|[\s(„>])([ksvzouaiKSVZOUAI])[ \t]+(?=\S)/g, `$1${NB}`)
    .replace(/(\d)[ \t]+(?=[%\p{L}])/gu, `$1${NB}`)
    .replace(/ - /g, ' – ')
}
// Texty procházejí worldText: jména jednotek a slovo pro sídlo se vymění za slova rodu, jehož očima se hráč dívá.
/** Jméno stavby uprostřed věty. */
const lowName = (s: string): string => s[0].toLowerCase() + s.slice(1)
const cityNameOf = (s: { cities: { id: number; name: string }[] }, id: number): string => { const c = s.cities.find(o => o.id === id); return c ? ` do města ${c.name}` : '' }
export const esc = (s: string) => typo(worldText(s)).replace(/&/g, '&amp;').replace(/</g, '&lt;')
/**
 * Účinek stavby jen jako čísla s ikonami: z popisu vytáhne výnosy (+2 žaludy, +25 % žaludů), obranu (+40 % obrana)
 * a strop obyvatel (růst přes 6 obyvatel). Když v popisu nic takového není, vrátí prázdný řetězec.
 */
export const effectIcons = (desc: string): string => effectIconList(desc).join(' ')
/** Totéž po položkách (pro stavby, kde se k jednomu výnosu připisuje „za pole“). */
export const effectIconList = (desc: string): string[] => {
  const t = typo(worldText(desc)), out: string[] = []
  for (const m of t.matchAll(/([+−-]?\d+(?:,\d+)?(?:[ \u00a0]%)?)[ \u00a0](žalud\p{L}*|zlat\p{L}*|jídl\p{L}*|výrob\p{L}*|věd\p{L}*|kultur\p{L}*|obran\p{L}*)/gu)) {
    const hit = /^obran/.test(m[2]) ? 'shield' : YIELD_WORDS.find(([re]) => re.test(m[2]))?.[1]
    if (hit) out.push(`${m[1].replace(/ /g, '\u00a0')}${ic(hit, 's')}`)
  }
  const pop = /růst[ \u00a0]přes[ \u00a0](\d+)[ \u00a0]obyvatel/.exec(t)
  if (pop) out.push(`${ic('pop', 's')}&gt;${pop[1]}`)
  return out
}
/** Výnos ve větě nakreslený ikonou: „+1 žalud“ → „+1“ a žalud, „+25 % žaludů“ → „+25 %“ a mince. Bere už ošetřený text z `esc`. */
const YIELD_WORDS: [RegExp, string][] = [[/^(žalud|zlat)/, 'gold'], [/^jídl/, 'food'], [/^výrob/, 'prod'], [/^věd/, 'sci'], [/^kultur/, 'culture']]
export const iconize = (html: string): string => html.replace(/([+−-]?\d+(?:,\d+)?(?:[ \u00a0]%)?)[ \u00a0](žalud\p{L}*|zlat\p{L}*|jídl\p{L}*|výrob\p{L}*|věd\p{L}*|kultur\p{L}*|obyvatel\p{L}*|obran\p{L}*)/gu, (m, n: string, w: string) => {
  const hit = /^obyvatel/.test(w) ? 'pop' : /^obran/.test(w) ? 'shield' : YIELD_WORDS.find(([re]) => re.test(w))?.[1]
  return hit ? `${n}${ic(hit, 's')}` : m
})
/**
 * Řádek bubliny s ikonami místo slov: výnosy a ceny (40 výroby, +2 kultura), čísla jednotky (pohyb 2, síla 5, střelba 8),
 * barevné šipky účinnosti a žárovka u rady rádce. Nápověda k ovládání („Klik: …“) je tlumená. Bere už ošetřený text.
 */
const STAT_ICONS: Record<string, string> = { pohyb: 'move', síla: 'str', střelba: 'rng' }
export const tipLine = (html: string): string => {
  let t = iconize(html)
    .replace(/(^|[\s·(])(pohyb|síla|střelba)[ \u00a0](\d+(?:,\d+)?)/g, (_m, pre: string, w: string, n: string) => `${pre}${ic(STAT_ICONS[w], 's')}${n}`)
    .replace(/▲/g, '<i class="up">▲</i>').replace(/▼/g, '<i class="down">▼</i>')
    .replace(/^Tip rádce:/, `${ic('tip', 's')}Tip rádce:`).replace(/^Tip pro válku:/, `${ic('war', 's')}Tip pro válku:`)
  if (/^(Klik|Kliknutím|Shift)\b/.test(t)) t = `<span class="tip-keys">${t}</span>`
  // Verdikt žádosti nebo akce: proč to nejde, že to druhá strana odmítne, nebo že to přijme. Barevný pruh, ať se nedá přehlédnout.
  const v = /^(Nelze|Odmítnou|Přijmou):\s*(.*)$/.exec(t)
  if (v) t = `<span class="tip-verdict ${v[1] === 'Přijmou' ? 'yes' : v[1] === 'Nelze' ? 'cant' : 'no'}"><b>${v[1] === 'Přijmou' ? '✓' : '✕'} ${v[1]}${v[2] ? ':' : ''}</b>${v[2]}</span>`
  return t
}
/** Atribut s bublinovou nápovědou. Tvar „Nadpis|text“, řádky odděluje \n. */
export const tip = (s: string) => ` data-tip="${typo(worldText(s)).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`
/** Portrét vůdce rodu (`p_b_<rod>`); krysáci a svobodné kmeny vůdce nemají. */
export const portraitUrl = (nation: string): string => `${UI}p_${NATIONS[nation as NationId]?.leader ? 'b_' : ''}${nation}.png`
/** Portrét stařešiny rodu (`p_e_<rod>`, okno Projektu Starý dub); kdo vůdce nemá, nemá ani stařešinu. */
export const elderUrl = (nation: string): string => (NATIONS[nation as NationId]?.leader ? `${UI}p_e_${nation}.png` : portraitUrl(nation))
/** Ikona rozhraní. Platí se žaludy, takže místo mince se kreslí žalud, a obyvatele zastupuje hlava druhu hráče. */
export const ic = (n: string, cls = '') => `<img class="ic ${cls}" src="${UI}ic_${n === 'gold' ? goldIcon() : n === 'pop' ? popIcon() : n}.png" alt="">`
export const goldIcon = (): string => 'acorn'
/** Hlavička obyvatele podle druhu hráče (art/heads.px.js); jinak lidská. */
const popIcon = (): string => { const v = currentViewer(); return v && NATIONS[v]?.leader ? `pop_${v}` : 'pop' }
/** Jméno role. */
export const roleName = (r: RoleId): string => ROLES[r].beast
const TARGET_NAMES: Record<Target, string> = { foot: 'pěchota', spike: 'bodce', fast: 'rychlí', bow: 'střelci', city: 'města' }
const targetName = (t: Target): string => TARGET_NAMES[t]
const GRADE = { up: '▲', even: '●', down: '▼' } as const
const factor = (m: number): string => `×${String(Math.round(m * 100) / 100).replace('.', ',')}`
/** Účinnost proti cílům jedním řádkem textu (do bublinové nápovědy): jen to, čím se jednotka liší od běžné. Prázdná, když sama neútočí nebo se neliší ničím. */
export const matchLine = (id: UnitId): string => {
  const a = TARGETS.map(t => [t, matchup(id, t)] as const).filter((x): x is readonly [Target, number] => x[1] !== null)
  const b = a.filter(([, m]) => grade(m) !== 'even')
  return b.length ? `Účinek: ${b.map(([t, m]) => `${GRADE[grade(m)]} ${targetName(t)} ${factor(m)}`).join(', ')}` : ''
}
/** Druh jednotky hned vedle jména: odznak role, její jméno a u střelců dostřel. Sílu a pohyb ukazují ikony, neopakují se. */
export function roleTag(id: UnitId, nation: NationId): string {
  const role = roleOf(id), d = UNITS[id]
  if (!role) return ''
  const tag = [roleName(role), d.ranged ? `dostřel${NB}${d.range}` : ''].filter(Boolean).join(' · ')
  return `<b class="rtag"${tip(`${roleName(role)}|${ROLES[role].use}`)}><img class="rb" src="${roleIconUrl(role, nation)}" alt="">${esc(tag)}</b>`
}
/** Proti komu je jednotka silná a proti komu slabá (běžný účinek se nevypisuje); s `tag` i druh jednotky před tím (encyklopedie). Používá panel jednotky, výroba i encyklopedie. */
export function roleRow(id: UnitId, nation: NationId, brief = false, tag = false): string {
  const role = roleOf(id), d = UNITS[id]
  if (!role) return ''
  // Jen to, čím se jednotka liší od běžné, a slovy: proti komu je silná a proti komu slabá.
  const cell = (t: Target, m: number): string => {
    const g = grade(m), note = t === 'city' && !d.siege ? `\nPalisády: ${d.ranged ? 'střelba z nich ubere jen polovinu' : 'pěchota i rychlí útočníci z nich ubere jen pětinu, s jednotkou Kláda u města plnou ránu'}.` : ''
    return `<i${tip(`Proti: ${targetName(t)}|${g === 'up' ? 'Silná' : 'Slabá'} (${factor(m)}).${note}`)}>${esc(targetName(t))}</i>`
  }
  const all = TARGETS.map(t => [t, matchup(id, t)] as const).filter((x): x is readonly [Target, number] => x[1] !== null)
  const group = (g: 'up' | 'down'): string => {
    const hit = all.filter(([, m]) => grade(m) === g)
    return hit.length ? `<span class="mu ${g}">${GRADE[g]}${NB}${g === 'up' ? 'Silná' : 'Slabá'} proti: ${hit.map(([t, m]) => cell(t, m)).join(', ')}</span>` : ''
  }
  const cells = group('up') + group('down')
  if (!cells && !tag) return ''
  return `<span class="role">${tag ? roleTag(id, nation) : ''}<span class="mus">${cells}</span></span>`
}
/** Body pohybu mohou být po cestách půlené. */
const mv = (n: number) => String(Math.round(n * 2) / 2).replace('.', ',')
/** Žárovka u doporučené volby. */
// Adresa se skládá až při kreslení: v jemné grafice se bere jemná podoba ikony.
const recWarIcon = (): string => `<img class="rec-ic war" src="${UI}ic_war.png" alt="tip pro válku">`
const recTipIcon = (): string => `<img class="rec-ic" src="${UI}ic_tip.png" alt="tip">`
export const signed = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`)
export const turnsWord = (n: number) => (n === 1 ? 'tah' : n >= 2 && n <= 4 ? 'tahy' : 'tahů')

function h<T extends HTMLElement = HTMLDivElement>(tag: string, attrs: Record<string, string> = {}, html = ''): T {
  const e = document.createElement(tag) as T
  for (const k in attrs) e.setAttribute(k, attrs[k])
  e.innerHTML = html
  return e
}

interface Tip { id: string; title: string; text: string }

/** Číslo s jedním desetinným místem a desetinnou čárkou. */
const dec1 = (n: number): string => (Math.round(n * 10) / 10).toString().replace('.', ',')
/** Co dělá posádka – stejné vysvětlení v okně města, na mapě i v nápovědě. */
const GARRISON_HELP = `Posádka: bojová jednotka ve městě přidá městu ${Math.round(GARRISON_SHARE * 100)} % své základní síly. Sama se nebrání a škodu nebere – rány jdou na palisády a obránce města; když město padne, padne s ním. Z města smí střílet i vyrazit do boje.`
/** Rozpis obrany města po řádcích: základ, násobky (palisády, trnitý val…), posádka. */
function defenseRows(s: GameState, c: City): string {
  const d = cityDefense(s, c)
  const rows = [`Základ ${dec1(d.base)}: 7 + obyvatelé ${dec1(d.pop)} + technologie ${dec1(d.tech)}`]
  for (const q of d.parts) if (q.mul) rows.push(`× ${(Math.round(q.mul * 100) / 100).toString().replace('.', ',')} ${q.label}`)
  for (const q of d.parts) if (q.add) rows.push(`+ ${dec1(q.add)} ${q.label}`)
  if (!d.garrison) rows.push('Posádka: žádná')
  return rows.join('\n')
}
/** Krátká poznámka o posádce na mapě: „, posádka Bodlinář +3,3“. */
function garrisonNote(s: GameState, c: City): string {
  const g = cityDefense(s, c).garrison
  return g ? `, posádka ${UNITS[g.type].name} +${dec1(UNITS[g.type].str * GARRISON_SHARE)}` : ', bez posádky'
}

export class Hud {
  private root = document.getElementById('ui')!
  private top = h('div', { id: 'topbar', class: 'hidden' })
  private notes = h('div', { id: 'notes' })
  private labels = h('div', { id: 'labels' })
  private unitPanel = h('div', { id: 'unitpanel', class: 'panel hidden' })
  private tileInfo = h('div', { id: 'tileinfo', class: 'hidden' })
  private corner = h('div', { id: 'corner', class: 'hidden' })
  private mini = h<HTMLCanvasElement>('canvas', { id: 'minimap', width: '212', height: '136' })
  private endBtn = h<HTMLButtonElement>('button', { id: 'endturn', class: 'btn' })
  private todo = h('div', { id: 'todo' })
  private endWrap = h('div', { id: 'endwrap' })
  private lensBar = h('div', { id: 'lensbar' })
  private cityPanel = h('div', { id: 'city', class: 'panel hidden' })
  private tip = h('div', { id: 'tip', class: 'panel hidden' })
  /** Výuka: šipka u prvku, o kterém lekce mluví, a ten prvek. */
  private arrow = h('div', { id: 'lesson-arrow', class: 'hidden' })
  private arrowAt: Element | null = null
  private waiting = h('div', { id: 'waiting', class: 'hidden' }, 'Soupeři táhnou…')
  private modal = h('div', { id: 'modal', class: 'hidden' })
  readonly menu = h('div', { id: 'menu' })
  private tipBox = h('div', { id: 'tooltip', class: 'hidden' })
  /** Chat síťové hry: zprávy této hry (jen v paměti), počet nepřečtených a okno, které se nepřekresluje s ostatním rozhraním. */
  private chat = h('div', { id: 'chat', class: 'panel hidden' })
  private chatLog: { from: number; text: string }[] = []
  private chatUnread = 0
  private chatOn = false
  private overview = h('div', { id: 'overview', class: 'panel hidden' })
  private overviewOn = (() => { try { return localStorage.getItem('stary-dub-overview') === '1' } catch { return false } })()
  private tipFor: HTMLElement | null = null
  private cityLabels = new Map<number, HTMLElement>()
  private campLabels = new Map<number, HTMLElement>()
  private read = new WeakSet<Note>()
  /** Hlášení, která už na začátku tahu ohlásil zvuk. */
  private announced = new WeakSet<Note>()
  /** Výpis hlášení rozbalený na všechna nepřečtená. */
  private notesAll = false
  private hoverXY: [number, number] = [-1, -1]
  private toastTimer = 0
  private modalKind = ''
  /** Ukazovat ve výrobě města i jednotky, které už mají lepšího nástupce? */
  /** Sbalené oddíly nabídky v panelu sídla (jednotky, stavby, projekty); výchozí stav je rozbaleno. */
  private folded = new Set<string>((() => { try { return (localStorage.getItem('stary-dub-fold') ?? '').split(',').filter(Boolean) } catch { return [] } })())
  private showOldUnits = (() => { try { return localStorage.getItem('stary-dub-oldunits') === '1' } catch { return false } })()
  private pickNation: NationId = 'aur'
  private pickDiff: Difficulty = 'normal'
  private pickScenario: ScenarioId = 'valley'
  private setupStep = 0
  /** Kolik lidí hraje u jednoho počítače a které rody si už vybrali. */
  private pickHumans = 1
  private picks: NationId[] = []
  /** Národů ve hře celkem (lidé + soupeři vedení počítačem). */
  private pickNations = 3
  private pickTurns = 200
  /** Rod, jehož očima encyklopedie ukazuje jednotky: každý rod je má nakreslené i pojmenované po svém. */
  private pediaKin: NationId = 'aur'
  private pediaTab: PediaTab = 'units'
  /** Síťová hra: hráči, kteří na sebe nevidí, táhnou zároveň. */
  private pickSimul = true
  private pickLand: Landform = 'continent'
  private pickSize: -1 | 0 | 1 = 0
  private pickBarb: 0 | 1 | 2 | 3 = 2
  /** Kód náhodné mapy; prázdný = pokaždé jiná. */
  private pickSeed = ''
  /** Nastavuje se hra po síti (hráči se připojí v místnosti) místo hry u jednoho počítače. */
  private netMode = false
  private netCode = ''

  /** Aplikace; čtou ji i oddělené moduly oken (diplo.ts, help.ts, settings.ts). */
  readonly app: App

  constructor(app: App) {
    this.app = app
    this.endWrap.append(this.todo, this.endBtn)
    this.corner.append(this.lensBar, this.mini, this.endWrap)
    this.root.append(this.labels, this.top, this.notes, this.unitPanel, this.tileInfo, this.corner, this.cityPanel, this.tip, this.arrow, this.overview, this.chat, this.waiting, this.modal, this.menu, this.tipBox)
    this.root.addEventListener('mouseover', e => this.showTip((e.target as HTMLElement).closest<HTMLElement>('[data-tip]')))
    this.root.addEventListener('mouseleave', () => this.showTip(null))
    this.root.addEventListener('pointerdown', () => this.showTip(null), { capture: true })
    this.endBtn.onclick = e => this.app.mainAction((e as MouseEvent).shiftKey)
    this.mini.onpointerdown = e => this.miniClick(e)
    this.mini.onpointermove = e => { if (e.buttons & 1) this.miniClick(e) }
    this.root.addEventListener('click', e => this.onClick(e))
    this.root.addEventListener('input', e => { const el = e.target as HTMLInputElement; if (el.id === 'seed') this.pickSeed = el.value.replace(/\D/g, '').slice(0, 6)
      else if (el.id === 'netname') this.app.playerName = el.value
      else if (el.id === 'vol-music') { setMusicVolume(Number(el.value) / 100); if (!isMusicOn()) setMusic(true) }
      else if (el.id === 'vol-sfx') setSfxVolume(Number(el.value) / 100)
      else if (el.id === 'netcode') { this.netCode = cleanCode(el.value); if (el.value !== this.netCode) el.value = this.netCode }
    })
    this.root.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'netcode') { sfx('click'); void this.app.joinGame(this.netCode) } else if (e.key === 'Enter' && !e.isComposing && (e.target as HTMLElement).id === 'roomname') { sfx('click'); this.app.rename((e.target as HTMLInputElement).value) } })
    this.chat.innerHTML = worldHtml(`<h2>${ic('chat', 's')}Chat<button class="x" data-a="chat" data-tip="Zavřít chat">✕</button></h2><div class="log"></div><input id="chatin" type="text" maxlength="${CHAT_MAX}" autocomplete="off" placeholder="Napište zprávu a stiskněte Enter">`)
    this.chat.addEventListener('keydown', e => {
      e.stopPropagation()
      const inp = e.target as HTMLInputElement
      if (e.key === 'Escape') { inp.blur(); this.toggleChat(false) }
      else if (e.key === 'Enter' && inp.value.trim()) { this.app.say(inp.value.trim()); inp.value = '' }
    })
    this.root.addEventListener('wheel', e => { if (!(e.target as HTMLElement).closest('.body, .inner, .log, #menu')) e.preventDefault() }, { passive: false })
  }

  // ------------------------------------------------------------ bublinová nápověda

  private showTip(el: HTMLElement | null): void {
    if (el === this.tipFor) return
    this.tipFor = el
    const raw = el?.dataset.tip
    if (!el || !raw) { this.tipBox.classList.add('hidden'); return }
    // Bublina s tabulkou (skóre): obsah je už bezpečné HTML složené hrou.
    const html = el.dataset.tiphtml
    const cut = raw.indexOf('|')
    // Řádek o heuréce je v bublině zvýrazněný: zlatý rámeček s žárovkou, splněný zeleně.
    const esc1 = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    const safe = (x: string) => x.split('\n').map(l => { const m = /^(Heuréka[^:]*):\s*(.*)$/.exec(l); return m ? `<span class="tip-eu${/Splněno\.$/.test(l) ? ' done' : ''}"><img src="${UI}ic_tip.png" alt=""><b>${esc1(m[1])}</b>${esc1(m[2])}</span>` : tipLine(esc1(l)) }).join('<br>').replace(/<\/span><br>/g, '</span>')
    this.tipBox.innerHTML = html ? `<b>${esc1(raw)}</b>${worldHtml(html)}` : cut >= 0 ? `<b>${safe(raw.slice(0, cut))}</b>${safe(raw.slice(cut + 1))}` : safe(raw)
    this.tipBox.classList.remove('hidden')
    const r = el.getBoundingClientRect()
    const w = this.tipBox.offsetWidth, hh = this.tipBox.offsetHeight
    const W = window.innerWidth, H = window.innerHeight
    let x: number, y: number
    if (r.width > 240 && r.right + 10 + w < W) { x = r.right + 10; y = r.top }
    else { x = r.left + r.width / 2 - w / 2; y = r.bottom + 8; if (y + hh > H - 6) y = r.top - hh - 8 }
    this.tipBox.style.left = `${Math.round(Math.max(6, Math.min(W - w - 6, x)))}px`
    this.tipBox.style.top = `${Math.round(Math.max(6, Math.min(H - hh - 6, y)))}px`
  }

  private unitTip(id: UnitId): string {
    const d = UNITS[id]
    const me = this.app.inGame ? this.me : undefined, st = unitStats(me, id)
    const role = roleOf(id)
    const l = [...(role ? [`${roleName(role)}: ${ROLES[role].use}`, matchLine(id)].filter(Boolean) : []), d.desc, `Cena ${itemCost({ kind: 'unit', id }, me)} výroby · pohyb ${d.move}${d.str ? ` · síla ${st.str}` : ''}${d.ranged ? ` · střelba ${st.ranged} na ${d.range} pole` : ''}`]
    if (d.needs) l.push(`Vyžaduje surovinu: ${RESOURCES[d.needs].name}. Každý zdroj (ložisko s vylepšením na vašem území, koupě, nebo obchodní stezka do cizího sídla, na jehož území surovina leží) uživí ${UNITS_PER_SOURCE} takové jednotky.`)
    if (d.replaces) l.push(`Rodová jednotka. Nestárne: s každým dalším věkem má o ${Math.round(UNIQUE_SCALE * 100)} % víc síly i ceny.`)
    if (d.naval) l.push('Plavidlo: staví se jen v pobřežním městě a pluje jen po vodě.')
    if (takesPop(id)) l.push('Sídlo po dokončení přijde o\u00a01\u00a0obyvatele; musí mít aspoň\u00a02.')
    if (!d.civilian) l.push('Vojsko nad volný limit stojí 1 žalud za tah.')
    return `${d.name}|${l.join('\n')}`
  }

  /** `built`: stavby sídla, kde stavba stojí – bublina pak vypíše i účinek nižších stupňů řady, které pod sebou má. */
  private buildingTip(id: BuildingId, built?: BuildingId[]): string {
    const d = BUILDINGS[id], nat = this.app.inGame ? this.me.nation : undefined
    const nb = nationBuilding(nat, id)
    const bases = built ? upgradeBases(id, built) : []
    if (bases.length) return `${buildingName(id, nat)}|${nationBuilding(nat, id)?.desc ?? d.desc}${bases.map(b => `\n${buildingName(b, nat)} (nižší stupeň, platí dál): ${nationBuilding(nat, b)?.desc ?? BUILDINGS[b].desc}`).join('')}\nÚdržba celé řady ${[id, ...bases].reduce((a, b) => a + BUILDINGS[b].maint, 0)} ${acornWord([id, ...bases].reduce((a, b) => a + BUILDINGS[b].maint, 0))} za tah`
    return `${buildingName(id, nat)}|${buildingDesc(id, nat)}${nb ? `\nRodová stavba (místo: ${d.name}).` : ''}\nCena ${itemCost({ kind: 'building', id }, this.app.inGame ? this.me : undefined)} výroby${d.maint ? ` · údržba ${d.maint} ${acornWord(d.maint)} za tah` : ' · bez údržby'}`
  }

  /**
   * Obsah bubliny technologie: vpravo nahoře cena, pod ní co odemyká – obrázek, jak to vypadá na mapě, jméno a čísla
   * s ikonami (u staveb rovnou přínos pro vaše města). Slovní popisy patří do encyklopedie a návodu.
   */
  private techTipHtml(id: TechId, cost: number, notes: string[]): string {
    const nat = this.pickedNation, me = this.app.inGame ? this.me : undefined
    const n = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',')
    const num = (v: number, icon: string) => `<span class="tv">${v > 0 ? '+' : ''}${n(v)}${ic(icon, 's')}</span>`
    const row = (pic: string, name: string, vals: string, cls = '') => `<div class="tt-row${cls}"><img class="tt-pic" src="${pic}" alt=""><div><b>${esc(name)}</b>${vals ? `<span class="tt-vals">${vals}</span>` : ''}</div></div>`
    const rows: string[] = []
    for (const u of UNIT_IDS) {
      const d = UNITS[u]
      if (d.tech !== id || (d.nation && d.nation !== nat)) continue
      const st = unitStats(me, u)
      const vals = [d.str ? `<span class="tv">${n(st.str)}${ic('str', 's')}</span>` : '', d.ranged ? `<span class="tv">${n(st.ranged)}${ic('rng', 's')}${d.range}</span>` : '', `<span class="tv">${d.move}${ic('move', 's')}</span>`, `<span class="tv">${itemCost({ kind: 'unit', id: u }, me)}${ic('prod', 's')}</span>`].join('')
      rows.push(row(unitIconUrl(u, nat), kinUnitName(nat, u), vals))
    }
    // Stavby: účinek z pravidel nakreslený ikonami (+2 žaludy → +2 a žalud), cena a údržba.
    for (const b of techBuildings(id)) {
      // Výnos za pole či obyvatele (sušárna, pila, mlýnek…) má u čísla „za“ a obrázek pole, pod jménem celou větu
      // a ve hře i to, kolik by stavba dala vašim sídlům právě teď – samotné „+1 jídlo“ vypadalo jako pevný přínos.
      const per = PER_BONUS[b], list = effectIconList(nationBuilding(nat, b)?.desc ?? BUILDINGS[b].desc)
      if (per && list[per.at]) list[per.at] += `<i class="tt-per">za${NB}${per.imps ? per.imps.map(i => `<img src="${UI}i_${i}.png" alt="${IMPROVEMENTS[i].name}">`).join('') : per.label}</i>`
      const fx = list.join(' ')
      const bn = per && this.app.inGame ? buildingNow(this.s, this.my, b) : {}
      const bnVals = GAIN_KEYS.filter(k => bn[k]).map(k => num(bn[k]!, k)).join('')
      const perNote = per ? `<small class="tt-desc">${esc(buildingDesc(b, nat))}${this.app.inGame ? `<br>${bnVals ? `Ve vašich sídlech by teď dala ${bnVals}` : 'Ve vašich sídlech by teď nedala nic: žádné takové pole se neobdělává.'}` : ''}</small>` : ''
      // Div hvozdu: značka divu místo výnosů; co dělá, říká věta pod jménem.
      const marvel = isMarvel(b)
      const vals = [marvel ? `<span class="tv">${ic('marvel', 's')}div</span>` : fx ? `<span class="tv">${fx}</span>` : '', `<span class="tv dim">${itemCost({ kind: 'building', id: b }, me)}${ic('prod', 's')}</span>`]
      if (BUILDINGS[b].maint) vals.push(`<span class="tv dim">−${BUILDINGS[b].maint}${ic('gold', 's')}</span>`)
      // Bez čísel (kasárna, loděnice, div) krátký popis pod jménem.
      rows.push(row(`${UI}${buildingIcon(b, nat)}.png`, buildingName(b, nat), vals.join(''), ' bld') + (per ? perNote : fx && !marvel ? '' : `<small class="tt-desc">${esc(buildingDesc(b, nat))}</small>`))
    }
    for (const pr of Object.values(PROJECTS)) if (pr.tech === id) rows.push(row(`${UI}ic_${pr.icon === 'gold' ? goldIcon() : pr.icon}.png`, pr.name, `<span class="tv">${ic('prod', 's')}→${ic(pr.icon, 's')}</span>`))
    for (const i of Object.keys(IMPROVEMENTS) as ImprovementId[]) {
      const d = IMPROVEMENTS[i]
      if (d.tech !== id) continue
      rows.push(row(`${UI}i_${i}.png`, d.name, i === 'sunflower' ? `<span class="tv dim">léto</span>${num(SUNFLOWER.summerFood, 'food')}<span class="tv dim">podzim</span>${num(SUNFLOWER.autumnProd, 'prod')}${num(SUNFLOWER.harvestGold, 'gold')}` : [d.food ? num(d.food, 'food') : '', d.prod ? num(d.prod, 'prod') : '', d.gold ? num(d.gold, 'gold') : ''].join(''), ' imp'))
    }
    // Co technologie mění mimo stavby a jednotky – jen heslovitě, podrobnosti jsou v encyklopedii.
    const extra: Partial<Record<TechId, string>> = {
      bronze: 'ložiska křemene; mýcení lesa', wheel: 'cesty', education: 'hrabáči pracují o 2 tahy rychleji', irrigation: 'záhony u řeky +1 jídlo; slunečnice jen na poušti', calendar: 'Starý dub a žaludové praky',
      construction: 'mosty přes řeky', tactics: 'šik ze dvou jednotek', armory: 'voj ze tří jednotek', commerce: 'trhové vsi +1 žalud (se stezkou či řekou do hlavního města)',
      empire: '+1 žalud v každém městě za každé dokončení', fishing: 'loviště u ryb',
      sailing: 'nalodění na pobřežní vodu', navigation: 'plavba po oceánu; flotila ze dvou plavidel',
    }
    const more = extra[id] ? `<small class="tt-desc">${iconize(esc(extra[id]!))}</small>` : ''
    // Co technologie hned zlepší ve všech vašich městech dohromady (bez stavění) – třeba Zavlažování.
    const now = this.app.inGame && !this.me.techs.includes(id) ? techNow(this.s, this.my, id) : {}
    const nowVals = GAIN_KEYS.filter(k => now[k]).map(k => num(now[k]!, k)).join('')
    const nowRow = nowVals ? `<div class="tt-now">Hned ve vašich městech: ${nowVals}</div>` : ''
    return `<span class="tt-cost">${cost}${ic('sci', 's')}</span>${rows.join('')}${more}${nowRow}${notes.join('')}`
  }

  get pickedNation(): NationId { return this.app.inGame ? this.me.nation : this.pickNation }

  get modalOpen(): boolean { return !this.modal.classList.contains('hidden') }
  get s() { return this.app.state }
  get me() { return this.app.state.players[this.app.me] }
  /** Id hráče, který se na hru dívá. */
  get my(): number { return this.app.me }
  /** Ostatní rody (bez krysáků). */
  get rivals() { return this.s.players.filter(p => p.id !== barbId(this.s) && p.id !== this.my) }

  // ------------------------------------------------------------ delegované kliky

  private onClick(e: Event): void {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')
    if (!el || (el as HTMLButtonElement).disabled) return
    const a = el.dataset.a!
    const arg = el.dataset.v ?? ''
    const app = this.app
    switch (a) {
      case 'unit': app.unitAction(arg); break
      case 'trade-send': { const [uid, cid] = arg.split(':').map(Number), u = this.s.units.find(o => o.id === uid); if (u && !app.busy) { this.closeModal(); app.orderTrade(u, cid) } break }
      case 'route-cancel': { const [from, to] = arg.split(':').map(Number); e.stopPropagation(); app.routeCancel(from, to); if (this.modalKind === 'trade') this.showTrade(); break }
      case 'tech-open': sfx('click'); this.showTech(); break
      case 'temple-go': { const c = wonderCity(this.s); this.closeModal(); if (c) { sfx('select'); app.scene.centerOn(c.x, c.y); app.scene.ping(c.x, c.y) } break }
      case 'oak': sfx('click'); this.showOak(); break
      case 'economy': sfx('click'); this.showEconomy(); break
      case 'econ-city': { const c = this.s.cities.find(o => o.id === Number(arg)); if (c && !app.busy) { this.closeModal(); sfx('select'); app.openCity(c, true) } break }
      case 'lens': this.lensOpen = false; app.cycleLens(arg as Lens); break
      case 'turn': sfx('click'); app.scene.setTurn(arg === 'l' ? -1 : 1); break
      case 'tilt': sfx('click'); app.scene.setTilted(!app.scene.tilted); this.renderLens(); break
      case 'lensmenu': sfx('click'); this.lensOpen = !this.lensOpen; this.renderLens(); break
      case 'todo': {
        const [k, id] = arg.split(':')
        const a = app.pending().find(o => o.kind === k && (o.kind === 'city' ? o.city.id === Number(id) : o.kind === 'unit' ? o.unit.id === Number(id) : true))
        if (a) app.attend(a)
        break
      }
      case 'oak-aim': app.startAim(Number(arg)); break
      case 'oak-plant': app.startPlant(); break
      case 'oak-work': app.oakWork(arg === '1'); if (this.modalKind === 'tech') this.showTech(); else this.showOak(); break
      case 'oak-card': { const o = oakOf(this.s, this.my); if (!o) app.startPlant(); else if (!oakGrown(o) && !this.me.oakWork) { app.oakWork(true); this.showTech() } else this.showOak(); break }
      case 'oak-go': { const i = Number(arg); this.closeModal(); sfx('select'); app.scene.centerOn(i % this.s.W, (i / this.s.W) | 0); app.scene.ping(i % this.s.W, (i / this.s.W) | 0); break }
      case 'temple': { const c = wonderCity(this.s); if (c && !app.busy) { sfx('select'); app.scene.centerOn(c.x, c.y); app.scene.ping(c.x, c.y) } break }
      case 'overview': sfx('click'); this.toggleOverview(); break
      case 'chat': sfx('click'); this.toggleChat(); break
      case 'ring': app.ring(); break
      case 'ov-city': { const c = this.s.cities.find(o => o.id === Number(arg)); if (c && !app.busy) { sfx('select'); app.openCity(c, true) } break }
      case 'ov-tile': { const i = Number(arg); if (!app.busy) { if (this.modalKind === 'trade' && this.modalOpen) this.closeModal(); sfx('select'); app.scene.centerOn(i % this.s.W, (i / this.s.W) | 0); app.scene.ping(i % this.s.W, (i / this.s.W) | 0) } break }
      case 'ov-unit': { const u = this.s.units.find(o => o.id === Number(arg)); if (u && !app.busy) { sfx('select'); app.select(u, 'always') } break }
      case 'trad-open': sfx('click'); this.showTraditions(); break
      case 'trad': app.chooseTradition(arg as TraditionId); if (traditionReady(this.me)) this.showTraditions(); else this.closeModal(); break
      case 'tech': app.chooseTech(arg as TechId, (e as MouseEvent).shiftKey); this.showTech(); break
      case 'mission': sfx('click'); this.showMission(); break
      case 'diplo': sfx('click'); this.showDiplo(); break
      case 'tradewin': sfx('click'); this.showTrade(); break
      case 'help': sfx('click'); this.showHelp(); break
      case 'log-toggle': sfx('click'); app.setLog(!app.logOn); help.showDiag(this); break
      case 'diag': sfx('click'); help.showDiag(this); break
      case 'diag-save': sfx('click'); app.downloadDiag(); this.toast('Balíček pro diagnostiku je stažený.'); break
      case 'log-save': sfx('click'); app.downloadLog(); break
      case 'pedia': sfx('click'); this.showPedia(arg); break
      case 'close': sfx('click'); this.closeModal(); break
      // Odpověď zůstane v okně prvního setkání (dřív bliklo jen na dvě vteřiny v poli dole a dalo se přehlédnout).
      case 'contact-view': case 'contact-gift': this.showContact(Number(arg), app.diplo(a === 'contact-view' ? 'view' : 'gift', Number(arg), '')); break
      case 'seat': this.seatTaken(); break
      case 'city-close': app.openCity(null); break
      case 'build': {
        const c = app.city
        if (!c) break
        const [kind, id] = arg.split(':')
        app.chooseBuild(c, { kind, id } as BuildItem, (e as MouseEvent).shiftKey)
        break
      }
      case 'q-del': if (app.city) app.queueRemove(app.city, Number(arg)); break
      case 'q-up': if (app.city) app.queuePromote(app.city, Number(arg)); break
      case 'guide': sfx('click'); this.showGuide(Number(arg)); break
      case 'dip': { const [kind, pid, x] = arg.split(':'); this.showDiplo(app.diplo(kind, Number(pid), x ?? '')); break }
      case 'tip-open': this.tipOpen = !this.tipOpen; sfx('click'); this.renderTip(); break
      case 'buy': if (app.city) app.buyNow(app.city); break
      case 'buy-item': { const [kind, id] = arg.split(':'); if (app.city) app.buyNow(app.city, { kind, id } as BuildItem); break }
      case 'advise': if (app.city) app.advise(app.city); break
      case 'focus': if (app.city) app.focusCity(app.city, (arg || null) as CityFocus | null); break
      case 'border': if (app.city) app.borderMode(app.city, arg as 'auto' | 'manual'); break
      case 'mute': setMuted(!isMuted()); if (app.inGame) this.render(); if (this.modalKind === 'sound') this.showSound(); else if (this.modalKind === 'gmenu') this.showGameMenu(); else if (this.modalKind === 'settings') this.showSettings(); break
      case 'music': setMusic(!isMusicOn()); sfx('click'); if (app.inGame) this.render(); if (this.modalKind === 'sound') this.showSound(); else if (this.modalKind === 'gmenu') this.showGameMenu(); else if (this.modalKind === 'settings') this.showSettings(); break
      case 'sound': sfx('click'); this.showSound(); break
      case 'tracks': sfx('click'); settings.showTracks(this); break
      case 'track': { const t = trackList()[Number(arg)]; if (t) { playTrack(t.name); settings.syncTracks() } break }
      case 'track-stop': sfx('click'); stopTrack(); settings.syncTracks(); break
      case 'zoom': app.scene.zoomBy(Number(arg)); if (this.modalKind === 'gmenu') this.showGameMenu(); break
      case 'menu': sfx('click'); this.showGameMenu(); break
      case 'about': sfx('click'); this.showAbout(); break
      case 'intro': playIntro(this.menu, true); break
      case 'quit': this.confirm('Odejít do hlavního menu?', !app.net ? 'Hra je průběžně ukládána, můžete v ní později pokračovat.' : app.net.role === 'host' ? 'Hru po síti tím přerušíte všem. Zůstane uložená: až zvolíte Pokračovat, místnost se otevře znovu a spoluhráči se vrátí stejným kódem.' : 'Ze hry odejdete. Dokud ji hostitel má otevřenou, můžete se z hlavního menu vrátit na své místo.', 'Odejít', () => app.quitToMenu()); break
      case 'tip-ok': this.tipOpen = false; sfx('click'); this.app.tipRead(arg); break
      case 'tip-off': app.toggleHints(false); break
      case 'kresba': sfx('click'); setGemini(arg === '1' || arg === '4' ? arg : '0'); break
      case 'drsne': sfx('click'); setGore(arg === '1'); break
      case 'gfx': {
        const fine = arg === '1'
        if (fine === app.scene.fine) break
        sfx('click'); app.scene.setFine(fine); setUiFine(fine)
        if (app.inGame) this.render()
        if (this.modalKind === 'gmenu') this.showGameMenu(); else if (this.modalKind === 'settings') this.showSettings()
        break
      }
      case 'grid': sfx('click'); app.scene.setGrid(!app.scene.grid); if (this.modalKind === 'gmenu') this.showGameMenu(); else if (this.modalKind === 'settings') this.showSettings(); break
      case 'yields': app.toggleYields(); if (this.modalKind === 'gmenu') this.showGameMenu(); else if (this.modalKind === 'settings') this.showSettings(); break
      case 'badges': sfx('click'); app.scene.setBadges(!app.scene.badges); if (this.modalKind === 'gmenu') this.showGameMenu(); else if (this.modalKind === 'settings') this.showSettings(); break
      case 'fold': sfx('click'); if (this.folded.has(arg)) this.folded.delete(arg); else this.folded.add(arg); try { localStorage.setItem('stary-dub-fold', [...this.folded].join(',')) } catch { /* nic */ } this.render(); break
      case 'old-units': sfx('click'); this.showOldUnits = !this.showOldUnits; try { localStorage.setItem('stary-dub-oldunits', this.showOldUnits ? '1' : '0') } catch { /* nic */ } this.render(); break
      case 'settings': sfx('click'); this.showSettings(); break
      case 'hints': app.toggleHints(); if (this.modalKind === 'gmenu') this.showGameMenu(); break
      case 'notes-more': sfx('click'); this.notesAll = !this.notesAll; this.renderNotes(); break
      case 'note': {
        const n = this.s.notes[Number(arg)]
        if (n) { this.read.add(n); if (n.x !== undefined && n.y !== undefined) { app.scene.centerOn(n.x, n.y); app.scene.ping(n.x, n.y) } }
        this.renderNotes()
        break
      }
      case 'citylabel': {
        const c = this.s.cities.find(o => o.id === Number(arg))
        if (c?.fallen?.by === this.my && !app.busy) { sfx('click'); this.showFate(c) }
        else if (c && c.owner === this.my && !app.busy) { sfx('select'); app.openCity(c) }
        else if (isState(c)) { sfx('click'); this.showState(c) }
        break
      }
      case 'state-open': { const c = this.s.cities.find(o => o.id === Number(arg)); if (isState(c)) { this.showState(c); app.scene.centerOn(c.x, c.y) } break }
      case 'state-gift': app.stateGift(Number(arg)); break
      case 'state-fate': { const [id, fate] = String(arg).split(':'); app.stateFate(Number(id), fate as StateFate); break }
      case 'state-camp': { const i = Number(arg); this.closeModal(); app.scene.centerOn(i % this.s.W, (i / this.s.W) | 0); app.scene.ping(i % this.s.W, (i / this.s.W) | 0); break }
      case 'war': this.confirm('Vyhlásit válku?', `Opravdu chcete vyhlásit válku rodu ${NATIONS[this.s.players[Number(arg)].nation].name}?${this.warFalloutText(Number(arg))}`, 'Vyhlásit válku', () => { app.declare(Number(arg)); this.showDiplo() }); break
      case 'peace': { const r = app.proposePeace(Number(arg)); if (!r.ok && r.text && !this.s.players[Number(arg)].human) diplo.showPeaceRefused(this, Number(arg), r.text); else this.showDiplo(r.text); break }
      case 'offer-yes': app.answerOffer(Number(arg), true); this.closeModal(); this.checkOffers(); break
      case 'offer-no': app.answerOffer(Number(arg), false); this.closeModal(); this.checkOffers(); break
      case 'm-new': sfx('click'); this.netMode = false; this.setupStep = 0; this.picks = []; this.showSetup(); break
      case 'm-net': sfx('click'); this.showNet(); break
      case 'file-save': sfx('click'); app.saveToFile(); this.toast('Hra je uložená do souboru. Načtete ji v hlavním menu.'); break
      case 'file-load': sfx('click'); void this.loadFile(arg === 'net'); break
      case 'file-play': { const f = this.loaded; this.loaded = null; if (f) { sfx('found'); app.playLoaded(f.state) } break }
      case 'file-host': { const f = this.loaded; this.loaded = null; if (f) { sfx('click'); void app.hostLoaded(f.state, f.names) } break }
      case 'seat-free': sfx('click'); app.releaseSeat(Number(arg)); if (this.modalKind === 'gmenu') this.showGameMenu(); break
      case 'seat-ai': { const [pid, on] = String(arg).split(':').map(Number); sfx('click'); app.setComputer(pid, on === 1); if (this.modalKind === 'gmenu') this.showGameMenu(); break }
      case 'seat-move': { const [from, to] = String(arg).split(':').map(Number); sfx('click'); app.movePlayer(from, to); if (this.modalKind === 'gmenu') this.showGameMenu(); break }
      case 'n-move': { const [seat, nation] = String(arg).split(':'); const n = app.net; if (n?.role === 'host') { sfx('select'); n.pick(nation as NationId, Number(seat)) } break }
      case 'n-host': sfx('click'); this.netMode = true; this.setupStep = 0; this.picks = []; this.pickNations = Math.max(this.pickNations, 2); this.showSetup(); break
      case 'n-open': {
        sfx('click')
        const random = this.pickScenario === 'random'
        const n = this.pickNations
        void app.hostGame({
          difficulty: this.pickDiff, scenario: this.pickScenario, max: n,
          opts: { nations: n, maxTurns: this.pickTurns, simul: this.pickSimul, map: { barbarians: this.pickBarb, ...(random ? { landform: this.pickLand, size: this.pickSize } : {}) } },
          seed: random && this.pickSeed ? Number(this.pickSeed) : undefined,
          info: `${SCENARIOS[this.pickScenario].name} · ${n} ${n < 5 ? 'rody' : 'rodů'} · obtížnost ${DIFFICULTY[this.pickDiff].name.toLowerCase()} · ${this.pickTurns} tahů · ${this.pickSimul ? 'souběžné tahy mimo dohled' : 'tahy po řadě'}`,
        })
        break
      }
      case 'net-log': sfx('click'); app.downloadNetLog(); break
      case 'n-join': sfx('click'); void app.joinGame(this.netCode); break
      case 'n-rejoin': sfx('click'); void app.joinGame(arg); break
      case 'n-pick': sfx('select'); app.net?.pick(arg as NationId); break
      case 'n-name': sfx('click'); app.rename(this.menu.querySelector<HTMLInputElement>('#roomname')?.value ?? ''); break
      case 'n-prepared': { const n = app.net; if (n?.role === 'client') { sfx('select'); n.prepare(arg === '1') } break }
      case 'n-start':
        if (hasSave() && !app.netResumes) this.confirm('Spustit hru po síti?', 'Rozehraná mise se tím přepíše. Chcete-li si ji nechat, uložte ji nejdřív ve hře v Menu do souboru.', 'Spustit hru', () => { sfx('found'); app.netStart() })
        else { sfx('found'); app.netStart() }
        break
      case 'n-bot': { const n = app.net; if (n?.role === 'host') { sfx('click'); n.addBot() } break }
      case 'n-bot-x': { const n = app.net; if (n?.role === 'host') { sfx('click'); n.removeBot(Number(arg)) } break }
      case 'n-bot-n': { const n = app.net; if (n?.role === 'host') { sfx('select'); n.cycleBot(Number(arg)) } break }
      case 'n-leave': sfx('click'); app.leaveNet(); this.showNet(); break
      case 'n-copy': sfx('click'); void navigator.clipboard?.writeText(app.joinUrl).then(() => { el.textContent = 'Zkopírováno' }, () => { this.menu.querySelector<HTMLInputElement>('#neturl')?.select() }); break
      case 'm-next': sfx('click'); this.setupStep = 1; this.picks = []; this.showSetup(); break
      case 'm-humans': this.pickHumans = Number(arg); sfx('click'); this.showSetup(); break
      case 'm-nations': this.pickNations = Number(arg); this.pickHumans = Math.min(this.pickHumans, this.pickNations); if (SCENARIOS[this.pickScenario].nations && SCENARIOS[this.pickScenario].nations !== this.pickNations) this.pickScenario = 'valley'; sfx('click'); this.showSetup(); break
      case 'm-turns': this.pickTurns = Number(arg); sfx('click'); this.showSetup(); break
      case 'pedia-kin': {
        sfx('click')
        this.pediaKin = arg as NationId
        const top = this.modal.querySelector<HTMLElement>('.pscroll')?.scrollTop ?? 0
        this.showPedia(this.pediaTab)
        const sc = this.modal.querySelector<HTMLElement>('.pscroll')
        if (sc) sc.scrollTop = top
        break
      }
      case 'm-simul': this.pickSimul = arg === '1'; sfx('click'); this.showSetup(); break
      case 'm-land': this.pickLand = arg as Landform; sfx('click'); this.showSetup(); break
      case 'm-size': this.pickSize = Number(arg) as -1 | 0 | 1; sfx('click'); this.showSetup(); break
      case 'm-barb': this.pickBarb = Number(arg) as 0 | 1 | 2 | 3; sfx('click'); this.showSetup(); break
      case 'm-back-title': sfx('click'); this.showTitle(); break
      case 'm-tutorial': {
        sfx('click')
        const go = () => app.newGame(['aur'], 'easy', 'tutorial')
        // Výuka začíná jedním kliknutím, a tak se na rozehranou misi nejdřív zeptá.
        if (hasSave()) this.confirm('Začít výuku?', 'Rozehraná mise se výukou přepíše. Chcete-li si ji nechat, uložte ji nejdřív ve hře v Menu do souboru.', 'Začít výuku', go)
        else go()
        break
      }
      case 'm-continue':
        sfx('click')
        if (!app.continueGame()) {
          // Uložení, které nejde přečíst, by nechalo tlačítko, které nic nedělá.
          clearSave(); this.showTitle()
          this.showNotice('Uloženou misi se nepodařilo načíst', 'Uložení je poškozené nebo pochází z jiné verze hry, a tak bylo odstraněno.')
        }
        break
      case 'm-help': sfx('click'); this.showGuide(0); break
      case 'm-back': sfx('click'); if (this.picks.length) { this.pickNation = this.picks.pop()!; this.showSetup() } else if (this.setupStep === 1) { this.setupStep = 0; this.showSetup() } else if (this.netMode) this.showNet(); else this.showTitle(); break
      case 'm-nation': if (!this.picks.includes(arg as NationId)) { this.pickNation = arg as NationId; sfx('select'); this.showSetup() } break
      case 'm-diff': this.pickDiff = arg as Difficulty; sfx('click'); this.showSetup(); break
      case 'm-start': {
        // Hráči si vybírají rod jeden po druhém; po posledním hra začne.
        this.picks.push(this.pickNation)
        if (this.picks.length < this.pickHumans) { sfx('select'); this.pickNation = PLAYABLE.find(n => !this.picks.includes(n))!; this.showSetup(); break }
        const nations = this.picks.slice()
        const go = () => {
          sfx('found')
          this.picks = []
          const random = this.pickScenario === 'random'
          app.newGame(nations, this.pickDiff, this.pickScenario, {
            nations: this.pickNations, maxTurns: this.pickTurns,
            map: { barbarians: this.pickBarb, ...(random ? { landform: this.pickLand, size: this.pickSize } : {}) },
          }, random && this.pickSeed ? Number(this.pickSeed) : undefined)
        }
        // Při odmítnutí zůstane výběr tak, jak byl před kliknutím.
        if (hasSave()) { this.picks.pop(); this.confirm('Začít novou hru?', 'Rozehraná mise se tím přepíše. Chcete-li si ji nechat, uložte ji nejdřív ve hře v Menu do souboru.', 'Začít novou hru', go) }
        else go()
        break
      }
      case 'm-scen': {
        // Délka doporučená předchozím scénářem se vrátí na běžnou, pokud ji hráč mezitím nezměnil.
        if (SCENARIOS[this.pickScenario].turns === this.pickTurns && !SCENARIOS[arg as ScenarioId].turns) this.pickTurns = 200
        this.pickScenario = arg as ScenarioId
        // Scénář s pevným počtem rodů a doporučenou délkou si obojí nastaví sám.
        const sd = SCENARIOS[this.pickScenario]
        if (sd.nations) { this.pickNations = sd.nations; this.pickHumans = Math.min(this.pickHumans, sd.nations) }
        if (sd.turns) this.pickTurns = sd.turns
        sfx('select'); this.showSetup(); break
      }
      case 'over-menu': this.modalKind = ''; this.closeModal(); app.quitToMenu(); break
    }
  }

  // ------------------------------------------------------------ menu

  /** Okno se zvukem: hlasitost hudby a zvuků, vypnutí hudby, ztlumení všeho a název hrané skladby. */
  showSound(): void { settings.showSound(this) }

  /** Nastavení z úvodní obrazovky: grafika a zvuk (ve hře je totéž v menu). */
  showSettings(): void { settings.showSettings(this) }

  /**
   * Menu ve hře: všechno, co se nemění každý tah (nastavení, nápověda, informace, odchod), aby horní lišta
   * zůstala jen pro stav říše a okna, která hráč otevírá pořád.
   */
  showGameMenu(): void { settings.showGameMenu(this) }

  /** Informace o hře: co to je, v jaké verzi, jak se ukládá a z čeho je postavená. */
  showAbout(): void { help.showAbout(this) }

  /** Hra právě načtená ze souboru, než hráč zvolí, jak v ní pokračovat. */
  private loaded: { state: GameState; names: string[] } | null = null

  /** Načte hru ze souboru. S jedinou lidskou pozicí rovnou pokračuje; jinak (nebo z obrazovky sítě) nabídne, jak hrát. */
  private async loadFile(net: boolean): Promise<void> {
    const text = await this.app.pickFile()
    if (text === null) return
    const f = readSaveFile(text)
    if (!f) { this.showLoadError(net); return }
    const seats = humanSeats(f.state).filter(pid => f.state.players[pid].alive)
    if (f.state.over) { this.showLoadError(net, 'Tahle hra už skončila.'); return }
    if (net) { void this.app.hostLoaded(f.state, f.names); return }
    if (seats.length < 2) { sfx('found'); this.app.playLoaded(f.state); return }
    this.loaded = f
    this.showLoaded()
  }

  private showLoadError(net: boolean, why = 'Soubor se nepodařilo načíst: není to uložená hra Starého dubu, nebo je z jiné verze hry.'): void {
    if (net) { this.showNet('', why); return }
    this.setGameUi(false)
    this.menu.className = 'setup'
    this.menu.innerHTML = worldHtml(`<h2>Načíst hru</h2><div class="neterr">${esc(why)}</div><div class="setuprow"><button class="btn big" data-a="m-back-title">Zpět</button><button class="btn big" data-a="file-load">Vybrat jiný soubor</button></div>`)
    this.menuFocus()
  }

  /** Načtená hra s víc lidskými pozicemi: u jednoho počítače, nebo po síti. */
  private showLoaded(): void {
    const f = this.loaded
    if (!f) return
    const s = f.state
    this.setGameUi(false)
    this.modal.classList.add('hidden')
    this.menu.className = 'setup'
    const rows = humanSeats(s).filter(pid => s.players[pid].alive).map(pid => {
      const p = s.players[pid], n = NATIONS[p.nation]
      return `<div class="member" style="--c:${n.css}"><img src="${UI}em_${p.nation}.png" alt=""><b>${esc(f.names[pid] || 'Hráč')}</b><span>${n.name}</span><small>${esc(p.away ? 'naposled hrál počítač' : '')}</small></div>`
    }).join('')
    this.menu.innerHTML = worldHtml(`
      <h2>Načtená hra</h2>
      <div class="lead">${esc(`Tah ${Math.min(s.turn, s.maxTurns)} z ${s.maxTurns}. Ve hře jsou tyto pozice hráčů:`)}</div>
      <div class="members">${rows}</div>
      <div class="netbox two">
        <div class="panel"><h3>U jednoho počítače</h3><p>${esc('Hráči se u tohoto počítače střídají, jak na ně přijde tah.')}</p><button class="btn big" data-a="file-play">Hrát tady</button></div>
        <div class="panel"><h3>Po síti</h3><p>${esc('Otevřete místnost a hráči si pozice rozeberou – i jinak než posledně. Co zůstane volné, povede počítač, dokud se někdo nepřipojí.')}</p><button class="btn big" data-a="file-host">Hostit po síti</button></div>
      </div>
      <div class="setuprow"><button class="btn big" data-a="m-back-title">Zpět</button></div>`)
    this.menuFocus()
  }

  showTitle(): void {
    setMusicMood('menu')
    this.setGameUi(false)
    this.modal.classList.add('hidden')
    this.menu.className = ''
    setViewer(null)
    this.menu.innerHTML = worldHtml(`
      <div class="title">${logoHtml()}<div class="subtitle">${esc('Hexová tahová strategie o Starý dub uprostřed hvozdu')}</div></div>
      <div class="buttons">
        ${hasSave() ? `<button class="btn main" data-a="m-continue">Pokračovat v${NB}misi</button>` : ''}
        ${this.app.rejoinCode ? `<button class="btn" data-a="n-rejoin" data-v="${this.app.rejoinCode}">Vrátit se do hry po síti</button>` : ''}
        <button class="btn${hasSave() ? '' : ' main'}" data-a="m-new">Nová hra</button>
        <button class="btn" data-a="m-tutorial"${tip(`Výuka: ${SCENARIOS.tutorial.name}|${SCENARIOS.tutorial.desc}`)}>Výuka: první kroky</button>
        <button class="btn" data-a="m-net">Hra po síti</button>
        <button class="btn" data-a="file-load"${tip('Načíst hru ze souboru|Soubor vznikne ve hře v Menu tlačítkem Uložit do souboru. Jde v něm pokračovat tady i po síti.')}>Načíst hru ze souboru</button>
        <button class="btn" data-a="pedia" data-v="guide">Jak hrát a${NB}encyklopedie</button>
        <div class="minor">
          <button class="btn" data-a="settings">Nastavení</button>
          <button class="btn" data-a="about">O${NB}hře</button>
          <button class="btn" data-a="intro"${tip('Úvod|Přehraje úvodní filmeček o kraji, ze kterého odešli lidé.')}>Úvod</button>
        </div>
      </div>
      <div class="credit">Šest scénářů · osm rodů · až osm hráčů<small>${buildHtml()}</small></div>`)
    this.menuFocus()
    this.menu.querySelector<HTMLElement>('.btn.main')?.focus()
  }

  // ------------------------------------------------------------ hra po síti

  /** Rozcestník síťové hry: založit místnost, nebo se připojit kódem. */
  showNet(code = '', err = ''): void {
    if (code) this.netCode = cleanCode(code)
    this.setGameUi(false)
    this.modalKind = ''
    this.modal.classList.add('hidden')
    this.menu.className = 'setup'
    const back = this.app.rejoinCode
    this.menu.innerHTML = worldHtml(`
      <h2>Hra po síti</h2>
      <div class="lead">${esc('Jeden z vás hru založí a ostatním pošle kód místnosti nebo odkaz. Hraje se napřímo mezi vašimi prohlížeči, bez herního serveru. Tahy se střídají: kdo není na řadě, dívá se.')}</div>
      ${err ? `<div class="neterr">${esc(err)}</div><div class="nethelp">${esc('Nejde to ani napodruhé? Stáhněte záznam o spojení a pošlete ho autorovi hry – je v něm, kde přesně se spojení zadrhlo. Totéž ať udělá hostitel v místnosti.')}<button class="btn small" data-a="net-log">Stáhnout záznam o spojení</button></div>` : ''}
      <div class="setuprow"><span>Vaše jméno:</span><input id="netname" class="seed wide" maxlength="20" placeholder="jak vás uvidí ostatní" value="${esc(this.app.playerName).replace(/"/g, '&quot;')}"></div>
      <div class="netbox">
        <div class="panel"><h3>Založit hru</h3><p>${esc('Zvolíte mapu a pravidla, otevřete místnost a počkáte na spoluhráče. Místa, která neobsadí lidé, povede počítač.')}</p>
          <button class="btn big" data-a="n-host">Založit hru</button></div>
        <div class="panel"><h3>Připojit se</h3><p>${esc('Zadejte kód, který vám poslal hostitel.')}</p>
          <div class="setuprow"><input id="netcode" class="seed code" maxlength="5" placeholder="KÓD" autocomplete="off" spellcheck="false" value="${this.netCode}"><button class="btn big" data-a="n-join">Připojit se</button></div>
          ${back && back !== this.netCode ? `<button class="btn" data-a="n-rejoin" data-v="${back}">Vrátit se do hry ${back}</button>` : ''}</div>
        <div class="panel"><h3>Pokračovat z uložené hry</h3><p>${esc('Načtete soubor s uloženou hrou a otevřete nad ní místnost. Hráči si rozeberou pozice; co zůstane volné, povede počítač, dokud se někdo nepřipojí.')}</p>
          <button class="btn big" data-a="file-load" data-v="net">Načíst soubor a hostit</button></div>
      </div>
      <div class="setuprow"><button class="btn big" data-a="m-back-title">Zpět</button></div>`)
    this.menuFocus()
  }

  showConnecting(text: string): void {
    this.setGameUi(false)
    this.menu.className = 'setup'
    this.menu.innerHTML = worldHtml(`<h2>Hra po síti</h2><div class="lead" style="margin-top:18vh;font-size:26px">${esc(text)}</div><div class="setuprow"><button class="btn big" data-a="n-leave">Zrušit</button></div>`)
    this.menuFocus()
  }

  /** Místnost: kdo je připojen, výběr rodů; hostitel odtud hru spouští. */
  showLobby(): void {
    const net = this.app.net
    const l = net?.lobby()
    if (!net || !l) return
    this.setGameUi(false)
    this.menu.className = 'setup'
    const host = net.role === 'host'
    const mine = l.members[l.you]?.nation ?? PLAYABLE[0]
    const rows = l.members.map((m, i) => {
      const n = NATIONS[m.nation]
      return `<div class="member" style="--c:${n.css}"><img src="${UI}em_${m.nation}.png" alt=""><b>${esc(m.name)}</b><span>${n.name}</span><small>${[m.host ? 'hostitel' : '', i === l.you ? 'vy' : ''].filter(Boolean).join(', ')}</small>${m.host ? '' : `<small class="${m.prepared ? 'prep' : ''}">${m.prepared ? 'připraven' : 'ještě vybírá'}</small>`}${host && l.slots && i !== l.you ? l.slots.filter(sl => !sl.dead && !l.members.some(o => o.nation === sl.nation)).map(sl => `<button class="btn" data-a="n-move" data-v="${i}:${sl.nation}"${tip(`Přesadit hráče|${m.name} bude hrát za rod ${NATIONS[sl.nation].name}.`)}><img src="${UI}em_${sl.nation}.png" alt="" style="width:20px;height:20px;vertical-align:-4px">${NATIONS[sl.nation].name}</button>`).join('') : ''}</div>`
    }).join('') + l.bots.map((b, i) => {
      const n = NATIONS[b]
      return `<div class="member bot" style="--c:${n.css}"><img src="${UI}em_${b}.png" alt=""><b>Počítač</b><span>${n.name}</span><small>${esc(PERSONAS[n.persona].name.toLowerCase())}</small>${host && !l.slots ? `<button class="btn" data-a="n-bot-n" data-v="${i}"${tip('Jiný rod|Dá soupeři další volný rod.')}>Jiný rod</button><button class="btn" data-a="n-bot-x" data-v="${i}"${tip('Odebrat soupeře')}>✕</button>` : ''}</div>`
    }).join('')
    const slots = l.slots?.filter(sl => !sl.dead)
    const free = slots ? slots.filter(sl => !l.members.some(m => m.nation === sl.nation)).length : l.max - l.members.length - l.bots.length
    const tiles = (slots ? slots.map(sl => sl.nation) : PLAYABLE).map(id => {
      const n = NATIONS[id]
      const by = l.members.findIndex(m => m.nation === id)
      const bot = l.bots.includes(id)
      const taken = bot || (by >= 0 && by !== l.you)
      return `<button class="ntile panel small ${id === mine ? 'sel' : ''} ${taken ? 'taken' : ''}" style="--c:${n.css}" data-a="n-pick" data-v="${id}" ${taken ? `disabled${tip(bot ? 'Tento rod vede počítač.' : `Tento rod si vybral hráč ${l.members[by].name}.`)}` : ''}>
        <img class="p" src="${portraitUrl(id)}" alt=""><span><img class="e" src="${UI}em_${id}.png" alt="">${n.name}</span>${slots ? `<small>${esc(slots.find(sl => sl.nation === id)?.name ? `naposled ${slots.find(sl => sl.nation === id)!.name}` : 'pozice z uložené hry')}</small>` : ''}</button>`
    }).join('')
    const n = NATIONS[mine], u = UNITS[n.unique]
    const detail = `<div class="ndetail panel" style="--c:${n.css}">
        <img class="p" src="${portraitUrl(mine)}" alt="">
        <div class="who"><h3><img class="e" src="${UI}em_${mine}.png" alt="">${n.name}</h3><div class="leader">${esc(`${n.leader}, ${n.title.toLowerCase()}`)}</div><div class="lore">${esc(n.lore)}</div></div>
        <div class="traits"><div class="trait"><b>${esc(n.trait)}</b>${esc(n.traitDesc)}</div>
          <div class="trait"><img src="${unitIconUrl(n.unique, mine)}" alt=""><b>${esc(u.name)}</b>${esc(u.desc)}</div>
          ${kinWay(mine) ? `<div class="trait way"><b>${esc(kinWay(mine)!.name)}</b>${esc(kinWay(mine)!.desc)}</div>` : ''}
          ${NATION_BUILDING[mine] ? `<div class="trait"><img src="${UI}b_n_${mine}.png" alt=""><b>${esc(NATION_BUILDING[mine]!.name)}</b>${esc(NATION_BUILDING[mine]!.desc)} (místo: ${BUILDINGS[NATION_BUILDING[mine]!.base].name})</div>` : ''}</div>
      </div>`
    const guests = l.members.filter(m => !m.host), waits = guests.filter(m => !m.prepared).map(m => m.name)
    const prepared = !!l.members[l.you]?.prepared
    const scroll = this.menu.scrollTop
    // Místnost se překresluje i změnou u jiného hráče: rozepsané jméno a kurzor v něm zůstanou.
    const typed = this.menu.querySelector<HTMLInputElement>('#roomname')
    const draft = typed && { value: typed.value, from: typed.selectionStart, to: typed.selectionEnd }
    this.menu.innerHTML = worldHtml(`
      <h2>Místnost <span class="roomcode">${l.code}</span></h2>
      <div class="lead">${esc(l.info)}</div>
      ${host ? `<div class="setuprow"><span>Pošlete spoluhráčům kód nebo odkaz:</span><input id="neturl" class="seed url" readonly value="${this.app.joinUrl}"><button class="btn" data-a="n-copy">Kopírovat odkaz</button></div>` : ''}
      <div class="setuprow"><span>Vaše jméno:</span><input id="roomname" class="seed wide" maxlength="20" autocomplete="off" aria-label="Vaše jméno" placeholder="jak vás uvidí ostatní"><button class="btn" data-a="n-name">Změnit jméno</button></div>
      <div class="members">${rows}</div>
      ${host && free > 0 && !slots ? `<div class="setuprow"><button class="btn" data-a="n-bot"${tip('Přidat soupeře|Obsadí jedno volné místo rodem, který povede počítač. Rod pak můžete změnit.')}>Přidat soupeře vedeného počítačem</button></div>` : ''}
      <div class="setupinfo">${esc(slots ? (free > 0 ? `${free === 1 ? 'Jedna pozice je volná' : `Volné pozice: ${free}`}. Co při spuštění zůstane volné, povede počítač; kdo se připojí později stejným kódem, pozici si vezme.` : 'Všechny pozice jsou obsazené.') : free > 0 ? `${free === 1 ? 'Zbývá jedno volné místo' : free < 5 ? `Zbývají ${free} volná místa` : `Zbývá ${free} volných míst`} pro další hráče. Co při spuštění zůstane volné, povede počítač s vylosovaným rodem.` : l.bots.length ? 'Všechna místa jsou obsazená.' : 'Všechna místa jsou obsazená lidmi.')}</div>
      <div class="ntiles pick">${tiles}</div>
      ${detail}
      <div class="setupinfo">${esc(slots ? (host ? 'Každý si vybere pozici, za kterou bude hrát – nemusí to být ta, kterou měl posledně. Pak hru spusťte.' : 'Vyberte si pozici, potvrďte, že jste připraveni, a počkejte, až hostitel hru spustí.') : host ? (l.members.length < 2 ? 'Počkejte, až se připojí aspoň jeden spoluhráč.' : 'Až budou všichni připraveni, spusťte hru. Později už se nikdo nový nepřipojí.') : 'Vyberte si rod, potvrďte, že jste připraveni, a počkejte, až hostitel hru spustí.')}</div>
      ${guests.length ? `<div class="setupinfo ${waits.length ? '' : 'prep'}">${waits.length ? `Čeká se na: ${esc(waits.join(', '))}` : 'Všichni hráči jsou připraveni.'}</div>` : ''}
      <div class="setuprow"><button class="btn big" data-a="n-leave">${host ? 'Zavřít místnost' : 'Odejít'}</button>${host ? `<button class="btn big" data-a="n-start" ${l.members.length < 2 && !slots ? 'disabled' : ''}>${slots ? 'Pokračovat ve hře' : 'Spustit hru'}</button>` : `<button class="btn big ${prepared ? 'on' : ''}" data-a="n-prepared" data-v="${prepared ? 0 : 1}">${prepared ? 'Ještě počkat' : 'Připraven ke hře'}</button>`}</div>
      <div class="nethelp">${esc(host ? 'Někomu se nedaří připojit? Záznam o spojení ukáže, jestli jeho pokus k vám vůbec dorazil.' : 'Zlobí spojení? Záznam o něm pomůže najít příčinu.')}<button class="btn small" data-a="net-log">Stáhnout záznam o spojení</button></div>`)
    const name = this.menu.querySelector<HTMLInputElement>('#roomname')!
    name.value = draft?.value ?? this.app.playerName
    this.menuFocus()
    if (draft && document.activeElement === name) name.setSelectionRange(draft.from, draft.to)
    this.menu.scrollTop = scroll
  }

  private showSetup(): void {
    this.menu.className = 'setup'
    if (this.netMode) this.pickHumans = 1
    const multi = this.pickHumans > 1
    if (this.picks.includes(this.pickNation)) this.pickNation = PLAYABLE.find(n => !this.picks.includes(n))!
    const who = this.picks.length + 1
    const last = who >= this.pickHumans
    // Volba, která teď nejde (vrátí-li `off` důvod), je zašedlá, nejde na ni kliknout a důvod řekne bublina.
    const seg = (a: string, cur: string | number, opts: [string | number, string][], off?: (v: string | number) => string | undefined) => `<div class="seg">${opts.map(([v, label]) => {
      const why = v === cur ? undefined : off?.(v)
      return why ? `<button class="off" aria-disabled="true"${tip(`Teď nejde|${why}`)}>${label}</button>` : `<button class="${v === cur ? 'on' : ''}" data-a="${a}" data-v="${v}">${label}</button>`
    }).join('')}</div>`
    const tiles = PLAYABLE.map(id => {
      const n = NATIONS[id]
      const taken = this.picks.indexOf(id)
      return `<button class="ntile panel ${id === this.pickNation ? 'sel' : ''} ${taken >= 0 ? 'taken' : ''}" style="--c:${n.css}" data-a="m-nation" data-v="${id}" ${taken >= 0 ? `disabled${tip(`Tento rod si vybral ${taken + 1}. hráč.`)}` : ''}>
        <img class="p" src="${portraitUrl(id)}" alt=""><span><img class="e" src="${UI}em_${id}.png" alt="">${n.name}</span></button>`
    }).join('')
    const id = this.pickNation, n = NATIONS[id], u = UNITS[n.unique]
    // Popis rodu mluví jeho vlastními slovy (jména jednotek a sídla), stejně jako potom hra.
    setViewer(this.setupStep > 0 ? id : null)
    const detail = `<div class="ndetail panel" style="--c:${n.css}">
        <img class="p" src="${portraitUrl(id)}" alt="">
        <div class="who"><h3><img class="e" src="${UI}em_${id}.png" alt="">${n.name}</h3><div class="leader">${esc(`${n.leader}, ${n.title.toLowerCase()}`)}</div><div class="lore">${esc(n.lore)}</div>
          ${START_TECHS[id]?.length ? `<div class="starts">${ic('sci', 's')}Začíná se znalostí: ${START_TECHS[id]!.map(t => TECHS[t].name).join(', ')}</div>` : ''}</div>
        <div class="traits"><div class="trait"><b>${esc(n.trait)}</b>${esc(n.traitDesc)}</div>
          <div class="trait"><img src="${unitIconUrl(n.unique, id)}" alt=""><b>${esc(u.name)}</b>${esc(u.desc)}</div>
          ${kinWay(id) ? `<div class="trait way"><b>${esc(kinWay(id)!.name)}</b>${esc(kinWay(id)!.desc)}</div>` : ''}
          ${NATION_BUILDING[id] ? `<div class="trait"><img src="${UI}b_n_${id}.png" alt=""><b>${esc(NATION_BUILDING[id]!.name)}</b>${esc(NATION_BUILDING[id]!.desc)} (místo: ${BUILDINGS[NATION_BUILDING[id]!.base].name})</div>` : ''}</div>
      </div>`
    const players = this.pickNations
    const [lo, hi] = TIERS[tierOf(players)]
    const scens = SCENARIO_IDS.filter(sid => sid !== 'tutorial').map(sid => {
      const random = sid === 'random'
      const sz = mapSize(sid, { players, ...(random ? { landform: this.pickLand, size: this.pickSize } : {}) })
      return `<button class="scen panel ${sid === this.pickScenario ? 'sel' : ''}" data-a="m-scen" data-v="${sid}">
        <canvas width="120" height="78" data-scen="${sid}"></canvas><div><h3>${esc(SCENARIOS[sid].name)}</h3><div class="lore">${esc(SCENARIOS[sid].desc)}</div>
        <div class="fit">${esc(random ? `Mapa vznikne přesně pro ${players} ${players < 5 ? 'rody' : 'rodů'} · ${sz.W} × ${sz.H} polí` : SCENARIOS[sid].nations ? `Jen pro ${SCENARIOS[sid].nations} rody · ${sz.W} × ${sz.H} polí · doporučeno ${SCENARIOS[sid].turns} tahů` : `Mapa pro ${lo}–${hi} ${hi < 5 ? 'rody' : 'rodů'} · ${sz.W} × ${sz.H} polí`)}</div></div></button>`
    }).join('')
    const scroll = this.menu.scrollTop, scensScroll = this.menu.querySelector('.scens.many')?.scrollTop ?? 0
    const sd = SCENARIOS[this.pickScenario]
    const ai = players - this.pickHumans
    const humansInfo = this.netMode ? 'Do místnosti se vejde tolik hráčů, kolik je rodů. Rody, které si nikdo nevezme, povede počítač (vylosují se ze zbylých).' : `${this.pickHumans === 1 ? 'Hrajete sami' : `U počítače se střídá ${this.pickHumans} hráčů; mezi tahy mapu zakryje opona`}${ai ? ` a ${ai === 1 ? 'jeden rod vede' : ai < 5 ? `${ai} rody vede` : `${ai} rodů vede`} počítač (vylosují se ze zbylých).` : '. Všechny rody vedou lidé.'}`
    // Možnosti hry v pravém sloupci: popisek vlevo, volba vpravo; `info` je vysvětlující řádek pod skupinou.
    // Na nízké obrazovce se vysvětlující řádky schovají (viz styl) a jejich text zůstane v nápovědě nad popiskem.
    const opt = (label: string, body: string, cls = '', why = '') => `<div class="opt ${cls}"><span${why ? tip(`${label.replace(/:$/, '')}|${why}`) : ''}>${label}</span>${body}</div>`
    const info = (text: string) => `<div class="optinfo">${esc(text)}</div>`
    const landInfo = { continent: 'Jeden členitý kontinent: všichni jsou propojeni po souši.', continents: 'Několik pevnin oddělených mořem: sousedy máte po souši, zbytek světa až za vodou.', islands: 'Každý rod na vlastním ostrově: bez plavidel se nikam nedostanete.' }[this.pickLand]
    const diffInfo = `${DIFFICULTY[this.pickDiff].desc} Hra trvá nejvýš ${this.pickTurns} tahů, pak rozhodne skóre. ${GAME_LENGTHS.find(g => g[0] === this.pickTurns)?.[2] ?? ''}`
    const randomRows = this.pickScenario !== 'random' ? '' : `
      ${opt('Krajina:', seg('m-land', this.pickLand, [['continent', 'Pevnina'], ['continents', 'Kontinenty'], ['islands', 'Souostroví']]), 'tight', landInfo)}
      ${opt('Velikost:', seg('m-size', this.pickSize, [[-1, 'Menší'], [0, 'Běžná'], [1, 'Větší']]))}
      <div class="opt"><span${tip('Kód mapy|Číslo, ze kterého mapa vzniká. Stejný kód a stejné nastavení dají stejnou zemi – hodí se na odvetu. Prázdné pole = pokaždé jiná mapa; kód odehrané hry najdete v okně Mise.')}>Kód mapy:</span><input id="seed" class="seed" inputmode="numeric" maxlength="6" placeholder="náhodný" value="${this.pickSeed}"></div>
      ${info(landInfo)}`
    this.menu.innerHTML = worldHtml(this.setupStep === 0 ? `
      <h2>${this.netMode ? 'Nová hra po síti' : 'Nová hra'}</h2>
      <div class="lead">${esc('Lidé z kraje odešli a Starý dub zůstal bez pána. Kolik rodů se o něj utká a kde?')}</div>
      <div class="setupgrid">
        <div class="scens many">${scens}</div>
        <div class="opts panel">
          ${opt('Rodů:', seg('m-nations', players, [2, 3, 4, 5, 6, 7, 8].map(k => [k, String(k)]), v => (sd.nations && v !== sd.nations ? `Scénář ${sd.name} je jen pro ${sd.nations} rody. Pro jiný počet zvolte jiný scénář.` : undefined)))}
          ${this.netMode ? '' : opt(`Z${NB}toho lidí:`, seg('m-humans', this.pickHumans, Array.from({ length: players }, (_, k) => [k + 1, String(k + 1)])), '', humansInfo)}
          ${info(humansInfo)}${randomRows}
          ${opt('Obtížnost:', seg('m-diff', this.pickDiff, (Object.keys(DIFFICULTY) as Difficulty[]).map(d => [d, DIFFICULTY[d].name])), '', diffInfo)}
          ${opt('Délka hry:', seg('m-turns', this.pickTurns, GAME_LENGTHS.map(([n, name]) => [n, `${name}<small>${n}${NB}tahů</small>`] as [number, string])), 'turns')}
          ${opt('Havěť:', seg('m-barb', this.pickBarb, [[0, 'Žádná'], [1, 'Málo'], [2, 'Běžně'], [3, 'Hodně']]))}
          ${info(diffInfo)}
          ${this.netMode ? `${opt('Tahy:', seg('m-simul', this.pickSimul ? '1' : '0', [['1', 'Souběžné mimo dohled'], ['0', 'Po řadě']]))}
          ${info(this.pickSimul ? 'Hráči, kteří na sebe nevidí, táhnou zároveň – nikdo nečeká. Kdo má jednotku nebo sídlo druhého na dohled, od dalšího tahu se s ním střídá; když se z dohledu ztratí, táhnou zase zároveň.' : 'Hráči táhnou jeden po druhém od začátku hry.')}` : ''}
          <div class="optbtns"><button class="btn big" data-a="m-back">Zpět</button>${this.netMode ? '<button class="btn big" data-a="n-open">Otevřít místnost</button>' : '<button class="btn big" data-a="m-next">Dál: výběr rodu</button>'}</div>
        </div>
      </div>` : `
      <h2>${multi ? `${who}. hráč: vyberte svůj rod` : 'Vyberte svůj rod'}</h2>
      <div class="lead">${esc(`${sd.name}, ${players} ${players < 5 ? 'rody' : 'rodů'}, obtížnost ${DIFFICULTY[this.pickDiff].name.toLowerCase()}. Každý rod má výjimečnou vlastnost, rodovou jednotku a rodovou stavbu.`)}</div>
      <div class="ntiles pick">${tiles}</div>
      ${detail}
      <div class="setupinfo">${esc(multi ? `Vybráno: ${this.picks.map((x, k) => `${k + 1}. hráč – ${NATIONS[x].name}`).join(', ') || 'zatím nikdo'}.` : ai ? 'Soupeři se vylosují ze zbylých rodů.' : '')}</div>
      <div class="setuprow"><button class="btn big" data-a="m-back">Zpět</button><button class="btn big" data-a="m-start">${last ? 'Začít hru' : `Dál: ${who + 1}. hráč`}</button></div>`)
    this.menuFocus()
    this.menu.scrollTop = scroll
    const scensEl = this.menu.querySelector('.scens.many')
    if (scensEl) scensEl.scrollTop = scensScroll
    this.drawScenarioPreviews()
  }

  private previewCache = new Map<string, { W: number; H: number; cols: string[] }>()

  /** Malý náhled mapy scénáře ve velikosti pro zvolený počet rodů; náhodná země zůstává tajemstvím. */
  private drawScenarioPreviews(): void {
    for (const cv of this.menu.querySelectorAll<HTMLCanvasElement>('canvas[data-scen]')) {
      const id = cv.dataset.scen as ScenarioId
      const g = cv.getContext('2d')!
      g.fillStyle = '#0b1020'; g.fillRect(0, 0, cv.width, cv.height)
      if (id === 'random') {
        g.fillStyle = '#1f4f9c'; g.fillRect(0, 0, cv.width, cv.height)
        g.fillStyle = '#f2c230'; g.font = '48px "Dub nadpis", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'
        g.fillText('?', cv.width / 2, cv.height / 2 + 2)
        continue
      }
      const key = `${id}:${tierOf(this.pickNations)}`
      let pv = this.previewCache.get(key)
      if (!pv) {
        const sc = generateScenario(handSeed(id, tierOf(this.pickNations)), id, { players: this.pickNations })
        const cols = sc.tiles.map(t => (t.special === 'ruins' ? '#f2c230' : t.river && t.t !== 'desert' && id === 'river' ? '#3d7bd0' : t.forest ? '#2f7a3a' : Hud.MINI[t.t]))
        // Dubová tvrz stojí tam, kde jinde trosky.
        if (SCENARIOS[id].throne) cols[sc.ruins[1] * sc.W + sc.ruins[0]] = '#f2c230'
        for (const [x, y] of sc.starts) cols[y * sc.W + x] = '#ffffff'
        pv = { W: sc.W, H: sc.H, cols }
        this.previewCache.set(key, pv)
      }
      const cw = cv.width / (pv.W + 0.5), ch = cv.height / pv.H
      for (let i = 0; i < pv.cols.length; i++) {
        const x = i % pv.W, y = (i / pv.W) | 0
        g.fillStyle = pv.cols[i]; g.fillRect(x * cw + (y & 1) * cw / 2, y * ch, cw + 0.5, ch + 0.5)
      }
    }
  }

  private setGameUi(on: boolean): void {
    for (const e of [this.top, this.corner]) e.classList.toggle('hidden', !on)
    if (!on) for (const e of [this.unitPanel, this.tileInfo, this.cityPanel, this.tip, this.arrow, this.overview, this.waiting]) e.classList.add('hidden')
    this.notes.classList.toggle('hidden', !on)
    this.labels.classList.toggle('hidden', !on)
    this.menu.classList.toggle('hidden', on)
  }

  enterGame(): void {
    this.setGameUi(true)
    for (const el of this.cityLabels.values()) el.remove()
    this.cityLabels.clear()
    this.fateAsked.clear() // čísla měst začínají v každé hře znovu
    this.read = new WeakSet()
    // Minimapa se přizpůsobí velikosti mapy.
    this.mini.width = 8 + Math.ceil((this.s.W + 0.5) * this.miniCell); this.mini.height = 6 + this.s.H * this.miniCell
    // Po načtení uložené hry zůstanou vidět zprávy z posledního tahu (a z tahu před ním, kdyby letos ještě nic nepřišlo); starší nezahlcují.
    { const mine = this.s.notes.filter(n => n.pid === this.my); const last = mine.some(n => n.turn >= this.s.turn) ? this.s.turn : this.s.turn - 1; for (const n of this.s.notes) if (n.turn < last) this.read.add(n) }
    if (this.modalKind !== 'handover') this.modal.classList.add('hidden')
  }

  // ------------------------------------------------------------ vykreslení

  render(): void {
    // Slovo pro sídlo podle druhu hráče, který se dívá (zvířecí svět).
    setViewer(this.app.inGame ? this.me.nation : null)
    if (!this.app.inGame) return
    if (this.tipFor && !this.tipFor.isConnected) this.showTip(null)
    this.renderTop()
    this.renderNotes()
    this.renderUnit()
    this.renderCity()
    this.renderEnd()
    this.renderNet()
    this.renderOverview()
    this.renderLabels()
    // Až po štítcích měst: šipka výuky na ně ukazuje.
    this.renderTip()
    this.drawMini()
    this.hover(this.hoverXY[0], this.hoverXY[1])
  }

  private renderTop(): void {
    const s = this.s, p = this.me
    this.renderLens()
    const n = NATIONS[p.nation]
    const inc = playerIncome(s, this.my)
    const cult = citiesOf(s, this.my).reduce((a, c) => a + cityYields(s, c).culture, 0)
    const mil = unitsOf(s, this.my).filter(u => !isCivilian(u)).length
    let research: string
    const tree = oakOf(s, this.my)
    if (tree && oakWorking(s, this.my)) {
      const cost = oakCost(s)
      research = `<div class="research" data-a="oak"${tip(`Projekt Starý dub|${tree.sci} / ${cost} vědy, do dospělosti asi ${oakLeft(s, tree)} ${turnsWord(oakLeft(s, tree))}.\nVěda rodu jde do stromu místo výzkumu; projekt stojí ${OAK.fee} žaludů za tah. V${NB}zimě strom neroste a věda se mění na žaludy.\nKliknutím otevřete přehled projektu.`)}><img src="${UI}b_oak.png" alt="" style="height:20px;image-rendering:pixelated;vertical-align:-4px;margin-right:4px"><span>Starý dub</span><div class="bar"><i style="width:${Math.min(100, 100 * tree.sci / cost)}%"></i></div></div>`
    } else if (p.research) {
      const t = TECHS[p.research]
      const tc = techCost(p, p.research, this.s)
      const left = Math.max(1, Math.ceil((tc - p.progress) / Math.max(1, inc.sci)))
      research = `<div class="research" data-a="tech-open"${tip(`Výzkum: ${t.name}|${p.progress} / ${tc} bodů vědy, hotovo za ${left} ${turnsWord(left)}.\nOdemyká: ${t.unlocks}.${p.techQueue.length ? `\nPotom: ${p.techQueue.map(q => TECHS[q].name).join(' → ')}.` : ''}\nKliknutím otevřete strom technologií (T).`)}>${ic('sci')}<span>${t.name}</span><div class="bar"><i style="width:${Math.min(100, 100 * p.progress / tc)}%"></i></div><small>${left}${NB}${turnsWord(left)}</small></div>`
    } else {
      const any = availableTechs(p).length > 0
      research = `<div class="research ${any && citiesOf(s, this.my).length ? 'need' : ''}" data-a="tech-open"${tip('Výzkum|Kliknutím otevřete strom technologií (T) a zvolte, co zkoumat.')}>${ic('sci')}<span>${any ? 'Zvolte výzkum' : 'Vše objeveno'}</span></div>`
    }
    this.top.innerHTML = worldHtml(`
      <div class="nation" style="color:${n.css}"${tip(`${n.name} – ${n.trait}|${n.traitDesc}\nRodová jednotka: ${UNITS[n.unique].name}. ${UNITS[n.unique].desc}${NATION_BUILDING[p.nation] ? `\nRodová stavba: ${NATION_BUILDING[p.nation]!.name}. ${NATION_BUILDING[p.nation]!.desc}` : ''}`)}><img src="${UI}em_${p.nation}.png" alt="">${n.name}</div>
      <div class="stat clickable${inc.gold < 0 ? ' neg' : ''}" data-a="economy"${tip(`Pokladna: ${p.gold} žaludů|Města vynášejí: +${inc.gold + inc.maint + inc.upkeep - inc.trade - inc.routes}\nÚdržba budov: −${inc.maint}\nŽold vojska: −${inc.upkeep} (jednotek ${mil}, zdarma ${freeUnits(s, this.my)})${inc.trade ? `\nObchod se surovinami: ${signed(inc.trade)}` : ''}${routeSlots(s, this.my) ? `\nObchodní stezky: ${signed(inc.routes)} (${routesOf(s, this.my).length} / ${routeSlots(s, this.my)}; seznam je v Přehledu)` : ''}\nCelkem za tah: ${signed(inc.gold)}\nZa žaludy lze ve městě dokončit výrobu ihned. Prázdná pokladna brzdí výzkum.\nKliknutím otevřete rozpad po sídlech.`)}>${ic('gold')}${p.gold} <small>${inc.gold < 0 ? '▼' : ''}${signed(inc.gold)}</small></div>
      <div class="stat clickable" data-a="economy"${tip('Věda za tah|Každí dva obyvatelé dávají 1 vědu; víc přidává hlavní město, síně svitků, vysoké síně a dutiny mudrců.\nKliknutím otevřete rozpad po sídlech.')}>${ic('sci')}<small>${signed(inc.sci)}</small></div>
      <div class="stat clickable ${traditionReady(p) ? 'need' : ''}" data-a="trad-open"${tip(`Kultura: ${p.culture} / ${traditionCost(p.traditions.length)}|Města dohromady dávají ${signed(cult)} kultury za tah. Za nastřádanou kulturu si rod vybírá tradice – trvalé výhody (máte ${p.traditions.length}).${traditionReady(p) ? '\nMůžete zvolit novou tradici!' : cult > 0 ? `\nDalší tradice za ${Math.max(1, Math.ceil((traditionCost(p.traditions.length) - p.culture) / cult))} tahů.` : ''}\nKaždé město navíc svou kulturou rozšiřuje hranice. Kliknutím otevřete tradice (C).`)}>${ic('culture')}${p.culture}<small>/${traditionCost(p.traditions.length)}</small></div>
      <div class="stat clickable" data-a="mission"${tip(`${ERAS[p.era].name}|${p.era < ERAS.length - 1 ? `Další věk (${ERAS[p.era + 1].name}) při ${ERAS[p.era + 1].techs} technologiích, máte ${p.techs.length}. Vstup do věku přináší žaludy a kulturu; kdo je první, získá zlatý věk.` : 'Dosáhli jste posledního věku.'}${s.turn < p.goldenUntil ? `\nZlatý věk: ještě ${p.goldenUntil - s.turn} tahů (+1 výroba, žaludy a kultura v každém městě).` : ''}`)}>${s.turn < p.goldenUntil ? '<b style="color:var(--gold)">★</b> ' : ''}${ERAS[p.era].name.replace(/^Věk | věk$/, '').replace(/^./, ch => ch.toUpperCase())}</div>
      ${research}
      ${this.resourceChips()}
      <div class="stat"${tip(`Tah ${Math.min(s.turn, s.maxTurns)} z ${s.maxTurns}|Po posledním tahu rozhodne o vítězi skóre.`)}>${ic('turn')}${Math.min(s.turn, s.maxTurns)}${NB}/${NB}${s.maxTurns}</div>
      ${this.seasonChip()}
      ${this.templeChip()}
      ${this.oakChip()}
      <div class="stat" data-tip="Skóre" data-tiphtml="${this.scoreRows().replace(/&/g, '&amp;').replace(/"/g, '&quot;')}<p class=&quot;tip-note&quot;>${esc(typo(`Technologie 6 bodů, město 12, obyvatel 4, budova 3, div hvozdu ${MARVEL.score}, pole území 0,5, dobyté město 20 navíc, síla vojska (3 body za každých 10), splněné vedlejší úkoly 20–25.`))}</p>">${ic('star')}${score(s, this.my)}</div>
      ${this.netChip()}
      ${this.app.net ? `<button class="tbtn ${this.chatOn ? 'on' : ''}${this.chatUnread ? ' unread' : ''}" data-a="chat"${tip('Chat (Y)|Zprávy mezi hráči této hry.')}>${ic('chat', 's')}${this.chatUnread ? `<b>${this.chatUnread}</b>` : ''}</button><button class="tbtn" data-a="ring"${tip('Zazvonit na ostatní|Ostatním hráčům zazní zvonek a ukáže se, kdo zvoní – hodí se, když se na někoho čeká.')}>${ic('bell', 's')}</button>` : ''}
      <div class="spacer"></div>
      <button class="tbtn ${this.overviewOn ? 'on' : ''}" data-a="overview"${tip('Přehled měst a jednotek (L)|Postranní seznam: co která města stavějí a co dělají jednotky. Kliknutím na řádek na ně skočíte. Zůstává otevřený, dokud ho nevypnete.')}>${ic('pop', 's')}<span class="lbl">Přehled</span></button>
      <button class="tbtn" data-a="mission" data-tip="Cíle mise (M)">${ic('flag', 's')}<span class="lbl">Mise</span></button>
      <button class="tbtn" data-a="tradewin"${tip('Obchod|Mapka obchodních stezek a soupis: odkud kam vedou a co nosí vám a druhé straně; směna surovin a kam zavést další stezku.')}>${ic('trade', 's')}<span class="lbl">Obchod</span></button>
      <button class="tbtn" data-a="diplo"${tip('Diplomacie|Přehled soupeřů, vyhlášení války a nabídka míru.')}><img class="ic dp s" src="${UI}dp_${this.me.war.length ? 'war' : 'peace'}.png" alt=""><span class="lbl">Diplomacie</span></button>
      <button class="tbtn" data-a="tracks" aria-label="Přehrávač skladeb"${tip('Přehrávač skladeb|Co právě hraje a všechny skladby hry: pustíte je kliknutím na řádek.')}>${ic('sound', 's')}</button>
      <button class="tbtn" data-a="menu"${tip('Menu (Esc bez výběru)|Nastavení tipů, přiblížení a zvuku, nápověda, encyklopedie, informace o hře a odchod do hlavního menu.')}>${isMuted() ? ic('mute', 's') : ''}Menu</button>`)
  }

  /** Zvířecí svět: roční období, kolik tahů ještě potrvá a co přináší. */
  private seasonChip(): string {
    const s = this.s, sn = seasonOf(s)
    if (!sn) return ''
    const { left, next } = seasonLeft(s)
    const own = seasonKinText(this.me, sn), ahead = seasonKinText(this.me, next)
    const soon = next === 'winter' && left <= 2
    return `<div class="stat season ${sn}${soon ? ' soon' : ''}"${tip(`${SEASON_NAMES[sn]}, ${yearOf(s)}. rok|${SEASON_TEXT[sn]}${own ? `\n${own}` : ''}\nPotrvá ještě ${left}${NB}${turnsWord(left)}, potom přijde ${SEASON_NAMES[next].toLowerCase()}: ${SEASON_TEXT[next].replace(/^./, c => c.toLowerCase())}${ahead ? ` ${ahead}` : ''}\nRok má 20\u00a0tahů: jaro 6, léto 6, podzim 5 a\u00a0zima 3.`)}>${ic(sn)}${SEASON_NAMES[sn]}<small>${left}</small></div>`
  }

  private netChip(): string {
    const net = this.app.net, l = net?.lobby()
    if (!net || !l) return ''
    const s = this.s
    const rows = l.members.map((m, i) => `${net.online(i) ? '●' : '○'} ${m.name} – ${NATIONS[m.nation].name}${i === l.you ? ' (vy)' : ''}${m.host ? ' (hostitel)' : ''}${net.online(i) ? '' : ' – bez spojení'}${m.open ? ' – volné místo' : ''}${s.players[i]?.away ? ' – hraje počítač' : ''}${s.cur === i && !s.over ? ' – na tahu' : ''}`)
    const off = l.members.some((_, i) => !net.online(i)) || !net.ready
    return `<div class="stat"${tip(`Hra po síti – místnost ${l.code}|${rows.join('\n')}${net.role === 'host' ? '\nHráč, kterému vypadne spojení, se vrátí stejným kódem. Je-li zrovna na tahu, můžete jeho rod předat počítači. Jeho místo můžete v Menu uvolnit pro někoho jiného.' : ''}`)}><b style="color:${off ? 'var(--bad)' : 'var(--good)'}">●</b> ${l.code}</div>`
  }

  // ------------------------------------------------------------ chat

  /** `focus` = kurzor do pole zprávy; okno otevřené příchozí zprávou ho nebere, aby hráči nepřerušilo psaní ani klávesy. */
  toggleChat(on = !this.chatOn, focus = true): void {
    this.chatOn = on && !!this.app.net
    this.chat.classList.toggle('hidden', !this.chatOn)
    if (this.chatOn) { this.chatUnread = 0; this.drawChat(); if (focus) this.chat.querySelector<HTMLInputElement>('#chatin')?.focus() }
    if (this.app.inGame) this.renderTop()
  }

  /** Nová zpráva (vlastní i cizí). Cizí zpráva otevře zavřené okno chatu (bez přesunu kurzoru); divákovi se jen přičte k nepřečteným. */
  addChat(from: number, text: string): void {
    this.chatLog.push({ from, text })
    if (this.chatLog.length > 200) this.chatLog.shift()
    if (this.chatOn) this.drawChat()
    else if (from !== this.my && this.app.inGame && !this.app.watching) { this.toggleChat(true, false); return }
    else if (from !== this.my) { this.chatUnread += 1; this.toast(`${this.chatName(from)}: ${text}`) }
    if (this.app.inGame) this.renderTop()
  }

  /** Spoluhráč zvoní: okno s tím, kdo zvoní. Rozdělané okno (diplomacie, město…) ani psaní nepřeruší, pak stačí krátké oznámení. */
  showRing(from: number): void {
    const p = this.s.players[from]
    const who = `${this.chatName(from)}${p ? ` (${NATIONS[p.nation].name})` : ''}`
    const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement
    if (this.modalOpen || typing) { this.toast(`${who} na vás zvoní.`); return }
    this.open('ring', `${ic('bell')}Zvoní na vás`, `<p style="font-size:21px;line-height:1.3">${esc(`${who} na vás zvoní – nejspíš čeká, až dohrajete tah nebo se ozvete v\u00A0chatu.`)}</p>`, `<button class="btn big" data-a="close">Rozumím</button>`, '560px')
  }

  clearChat(): void { this.chatLog = []; this.chatUnread = 0; this.toggleChat(false) }

  chatName(pid: number): string { return this.app.seatName(pid) || NATIONS[this.s.players[pid]?.nation]?.name || 'Hráč' }

  private drawChat(): void {
    const log = this.chat.querySelector<HTMLElement>('.log')!
    log.innerHTML = worldHtml(this.chatLog.map(m => `<div><b style="color:${NATIONS[this.s.players[m.from]?.nation]?.css ?? 'var(--text)'}">${esc(this.chatName(m.from))}:</b> ${esc(m.text)}</div>`).join('') || '<div class="sub">Zatím tu nic není. Zprávu uvidí všichni hráči.</div>')
    log.scrollTop = log.scrollHeight
  }

  markNotesRead(): void { for (const n of this.s.notes) if (n.pid === this.my) this.read.add(n); this.notesAll = false }

  /**
   * Začátek tahu: nová důležitá hlášení (válka, špatná zpráva, čeká na rozhodnutí) ohlásí jeden zvuk, ten nejzávažnější.
   * Vrací, zda zazněl, ať se nepřekrývá se zvukem nového tahu. Dobré a běžné zprávy jsou tiché.
   */
  announceNotes(): boolean {
    let top = 0
    for (const n of this.s.notes) {
      if (n.pid !== this.my || this.read.has(n) || this.announced.has(n)) continue
      this.announced.add(n)
      top = Math.max(top, n.kind === 'war' ? 2 : n.kind === 'bad' || n.act ? 1 : 0)
    }
    if (top) sfx(top === 2 ? 'war' : 'alert')
    return top > 0
  }

  private renderNotes(): void {
    const all = this.s.notes
    // Tři úrovně: důležité (válka, špatná zpráva, čeká na rozhodnutí) se nevytlačí a mají víc řádků,
    // dobré a běžné mají jeden řádek a běžné se nad dvě schovají pod „další“.
    const unread = all.map((n, i) => ({ n, i, tier: n.act || n.kind === 'war' || n.kind === 'bad' ? 1 : n.kind === 'good' ? 2 : 3 })).filter(o => o.n.pid === this.my && !this.read.has(o.n))
    const pick = (tier: number, max: number) => unread.filter(o => o.tier === tier).slice(-max)
    const shown = this.notesAll ? unread.slice(-14) : [...pick(1, 5), ...pick(2, 3), ...pick(3, 2)].sort((a, b) => a.i - b.i)
    const hidden = unread.length - shown.length
    // Na obrazovce je jen první věta; celé znění má bublina.
    const head = (t: string): [string, string] => { const m = /^(.{12,}?[.!?…])\s+(?=[\p{Lu}„(])/u.exec(t); return m ? [m[1], t.slice(m[0].length)] : [t, ''] }
    const icon = (n: Note) => n.act ? 'warn' : n.kind === 'war' ? 'war' : n.kind === 'bad' ? 'bell' : n.kind === 'good' ? 'check' : ''
    const more = hidden > 0 || this.notesAll ? `<div class="note more" data-a="notes-more"${tip(this.notesAll ? 'Ukázat jen důležité a nejnovější' : 'Ukázat všechny nepřečtené zprávy')}>${this.notesAll ? '▴ méně' : `▾ další (${hidden})`}</div>` : ''
    this.notes.innerHTML = worldHtml(shown.map(o => {
      const [h, rest] = o.n.act ? [o.n.text, ''] : head(o.n.text)
      const hint = `${o.n.act ? `Čeká na vaše rozhodnutí.${o.n.x !== undefined ? ' ' : ''}` : ''}${o.n.x !== undefined ? `Kliknutím ukážete místo na${NB}mapě.` : ''}`
      const ico = icon(o.n)
      return `<div class="note t${o.tier} ${o.n.kind}${o.n.act ? ' act' : ''}" data-a="note" data-v="${o.i}"${tip(`${h}|${[rest, hint].filter(Boolean).join('\n') || 'Kliknutím zprávu zavřete.'}`)}>${o.n.img ? `<img class="nimg" src="${UI}${o.n.img}.png" alt="">` : ico ? ic(ico, 's') : '<i class="dot"></i>'}<span class="tx">${esc(h)}${rest ? '<i class="rest">…</i>' : ''}</span></div>`
    }).join('') + more)
  }

  toast(text: string): void {
    this.tileInfo.classList.remove('hidden')
    this.tileInfo.innerHTML = worldHtml(`<span class="pv">${esc(text)}</span>`)
    window.clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => { this.toastTimer = 0; this.hover(this.hoverXY[0], this.hoverXY[1]) }, 2200)
  }

  private unitIcon(type: UnitId, owner: number): string { return unitIconUrl(type, this.s.players[owner].nation) }

  private renderUnit(): void {
    const u = this.app.unit
    if (!u) { this.unitPanel.classList.add('hidden'); return }
    const s = this.s
    const d = UNITS[u.type]
    const civ = isCivilian(u)
    const emb = isEmbarked(s, u)
    // Obsah tlačítka: obrázek, popisek a zkratka přitažená k pravému kraji, ať tlačítka v mřížce lícují.
    const face = (label: string, key = '', icon = '') => `${icon ? ic(icon, 's') : '<i class="ic s"></i>'}<span class="lb">${label}</span>${key ? `<kbd>${key}</kbd>` : ''}`
    const wbtn = (a: string, label: string, key = '', icon = '', dis = false, title = '') => btn(a, label, key, icon, dis, title).replace('class="btn"', 'class="btn wide"')
    const btn = (a: string, label: string, key = '', icon = '', dis = false, title = '') => `<button class="btn" data-a="unit" data-v="${a}" ${dis ? 'disabled' : ''} data-tip="${esc(title)}">${face(label, key, icon)}</button>`
    // Tlačítko jen s obrázkem a klávesou v rohu; jméno a vysvětlení říká bublina.
    const obtn = (a: string, name: string, key = '', icon = '', dis = false, title = '', cls = '', extra = '') => { const k = key ? ` (${key})` : '', bar = title.indexOf('|'); return `<button class="btn ico ${cls}" data-a="unit" data-v="${a}" ${dis ? 'disabled' : ''} data-tip="${esc(bar >= 0 ? `${title.slice(0, bar)}${k}${title.slice(bar)}` : `${name}${k}|${title}`)}">${extra}${ic(icon)}${key ? `<kbd>${key.replace('Shift+', '⇧')}</kbd>` : ''}</button>` }
    // Akce, které umí jen tahle jednotka (acts), a rozkazy společné všem (orders): každá skupina má vlastní mřížku.
    const acts: string[] = []
    const orders: string[] = []
    if (u.type === 'settler') { const err = canFoundCity(s, u); acts.push(obtn('found', 'Založit město', 'B', 'flag', false, err ?? 'Založí město na tomto poli.')) }
    if (u.type === 'worker') {
      if (u.work) acts.push(`<span class="wide">${jobInfo(u.work).name}: ještě ${u.workLeft}${NB}${turnsWord(u.workLeft)}${u.roadTo ? ', pak stezka dál' : ''}</span>`)
      else {
        // Co lze postavit na poli, kde hrabáči stojí – i s důvodem, proč něco nejde. Rádce označí, co se tu hodí nejvíc.
        const recJob = this.app.hints ? recommendJob(s, idx(s, u.x, u.y), this.my) : null
        const t0 = s.tiles[idx(s, u.x, u.y)]
        for (const j of tileJobs(s, idx(s, u.x, u.y), this.my)) {
          // Rozdělanou práci tlačítko pojmenuje, ať je jasné, co na poli zbývá dodělat.
          const pending = jobPending(t0) && t0.job === j.job
          const verb = pending ? `Dokončit: ${jobInfo(j.job).name.toLowerCase()}` : j.job === 'repair' ? j.name : jobInfo(j.job).verb
          const tt = `${verb}|${j.effect ? `${j.effect[0].toUpperCase()}${j.effect.slice(1)}.\n` : ''}${pending ? 'Dokončení' : 'Stavba'} trvá ${j.turns} ${turnsWord(j.turns)}.${j.job === recJob ? '\nRádce: tohle se tu hodí nejvíc.' : ''}${j.ok ? '' : `\nNelze: ${j.why}.`}`
          if (j.ok || j.why !== 'už stojí') acts.push(obtn(`imp:${j.job}`, verb, '', j.job === 'road' ? 'road' : `j_${j.job}`, !j.ok || u.moves <= 0, tt, j.job === recJob ? 'rec' : '', j.job === recJob ? recTipIcon() : ''))
        }
        if (!emb && hasTech(this.me, ROAD.tech)) acts.push(obtn('roadto', 'Stezka až do…', 'R', 'roadto', false, 'Kliknete na cílové pole a hrabáči postaví stezku pole po poli až tam. Sami se přesouvají, dokud není hotovo.', this.app.roadMode ? 'on' : ''))
      }
    }
    // Krosnář: města, kam může vést obchodní cestu, od nejvýnosnějšího.
    let tradeHint = ''
    if (u.type === 'trader') {
      const home = traderHome(s, u)
      const tg = home ? tradeTargets(s, u) : []
      for (const t of tg.slice(0, 4)) {
        const y = routeValue(s, this.my, home!, t.city, routePath(s, this.my, home!, t.city)!)
        const near = hexDist(u.x, u.y, t.city.x, t.city.y) <= 1
        const st = isState(t.city) ? t.city.state : null, brings = TRADABLE.filter(r => resourceVisible(this.me, r) && s.tiles.some(x => x.city === t.city.id && x.res === r))
        acts.push(wbtn(`trade:${t.city.id}`, `${esc(t.city.name)} +${t.gold}${y.goods ? ` ${ic(STATE_KINDS[y.goods[0]].icon, 's')}+${y.goods[1]}` : ''}`, '', 'trade', false, `Obchodní stezka ${home!.name} – ${t.city.name}|${y.parts.map(([n, v]) => `${n}: +${v}`).join('\n')}\nCelkem ${yieldText(y)} za tah${y.partner ? `, majitel města dostane +${y.partner}` : ''}.${st ? `\nKmen: dokud stezka běží, vztah +1 každých ${TRADE.tribeRel} tahů (do ${ALLY} bodů; teď ${st.rel[this.my] ?? 0}).` : t.city.owner !== this.my ? `\nPachová značka a otevřené hranice s tímto rodem přidají stezce po žaludu. Vztah roste; kdo má stezku a vyhlásí válku, porušuje smlouvu.` : ''}${brings.length && t.city.owner !== this.my ? `\nPřiveze surovinu: ${brings.map(r => RESOURCES[r].name.toLowerCase()).join(', ')} (uživí ${UNITS_PER_SOURCE} jednotky).` : ''}\n${near ? 'Krosnář stojí u města: stezku založí hned a tím zanikne.' : 'Krosnář k městu dojde sám, stezku založí a tím zanikne.'}`))
      }
      tradeHint = !home ? 'Krosnář nemá město, ze kterého by stezka vedla.'
        : u.tradeTo !== undefined ? `Krosnář jde založit obchodní stezku ${home.name} – ${s.cities.find(c => c.id === u.tradeTo)?.name ?? '?'}.`
        : tg.length ? `Vyberte město níže, nebo klikněte na cizí město na mapě: krosnář k němu dojde a založí obchodní stezku z města ${home.name}. Vzdálenější město, cizí rod a suroviny, které doma nemáte, vynášejí víc; svobodný kmen přidá sídlu to, čím je, a stezka vás s ním sbližuje.`
        : `Z města ${home.name} teď není kam obchodní stezku vést: žádné známé město v dosahu, se kterým nejste ve válce.`
    }
    // Povýšení a přezbrojení.
    const pend = pendingPromos(u)
    const promoRow = pend > 0 ? `<div class="promo"><b>${ic('xp', 's')}Povýšení${pend > 1 ? ` (${pend}×)` : ''} – vyberte:</b>${promoChoices(u).map(id => { const twice = promoCount(u, id) > 0; return `<button class="btn small" data-a="unit" data-v="promo:${id}" ${u.moves <= 0 ? 'disabled' : ''}${tip(`${PROMOS[id].name}${twice ? ' podruhé' : ''}|${PROMOS[id].desc}${twice ? '\nJednotka ho už má; podruhé se účinek sečte.' : ''}\nPovýšení vyléčí 25 životů a stojí 1 bod pohybu.${u.moves <= 0 ? `\nNelze: ${PROMO_NO_MOVES}` : ''}`)}>${PROMOS[id].name}${twice ? ' II' : ''}</button>` }).join('')}</div>` : ''
    const upT = civ ? null : upgradeTarget(s, u)
    if (upT) {
      const why = upgradeBlock(s, u)
      acts.push(`<button class="btn wide${why ? '' : ' upok'}" data-a="unit" data-v="upgrade" ${why ? 'disabled' : ''}${tip(`Přezbrojit: ${UNITS[upT].name}|${UNITS[upT].desc}\nSíla ${UNITS[upT].str}${UNITS[upT].ranged ? `, střelba ${UNITS[upT].ranged}` : ''}, pohyb ${UNITS[upT].move}. Zkušenosti a povýšení zůstanou.\nCena ${upgradeCost(s, u)} žaludů, spotřebuje tah.${why ? `\nNelze: ${why}` : ''}`)}>${face(`${UNITS[upT].name} ${ic('gold', 's')}${upgradeCost(s, u)}`, 'U', 'up')}</button>`)
      const same = unitsOf(s, this.my).filter(o => o.type === u.type && !upgradeBlock(s, o))
      if (same.length > 1) acts.push(obtn('upgradeall', `Přezbrojit všechny (${same.length})`, '', 'up', false, `Přezbrojí všech ${same.length} jednotek tohoto druhu, které stojí na vašem území a mají pohyb – dokud stačí žaludy (${upgradeCost(s, u)} za kus).`))
    }
    // Dar jednotky svobodnému kmeni, který o ni stojí a u kterého jednotka stojí.
    const gift = civ ? null : giftUnitTarget(s, u)
    if (gift) acts.push(obtn('stategive', 'Darovat kmeni', '', 'peace', false, `Darovat svobodnému kmeni ${gift.name}|Jednotka přejde do služeb kmene (přijdete o ni) a váš vztah vzroste o ${QUEST_POINTS.unit}.`))
    const ward = wardOf(s, u)
    const guard = civ ? escortOf(s, u) : undefined
    const resting = u.fortified || u.sleep || u.work || u.goto || u.auto || u.roadTo || ward
    if (resting) orders.push(btn('wake', ward ? 'Zrušit doprovod' : u.auto ? 'Zrušit automatiku' : u.roadTo ? 'Zrušit stavbu stezky' : u.work ? 'Přerušit práci' : u.goto ? 'Zrušit cestu' : 'Probudit', '', 'bell', false, 'Jednotka zruší dosavadní rozkaz a počká na nový.'))
    else {
      if (u.type === 'worker') orders.push(obtn('auto', 'Automaticky', 'E', 'work', false, 'Automatika|Hrabáči budou sami chodit po vašem území a stavět vylepšení, která se zrovna hodí. Před nepřítelem utečou do města.'))
      else if ((u.type === 'scout' || isNaval(u) || !civ) && !UNITS[u.type].siege && !iceBound(s, u)) orders.push(obtn('auto', 'Zkoumat', 'E', 'move', false, 'Automatický průzkum|Jednotka bude sama odkrývat neznámá pole, dokud je co zkoumat. Nepříteli se vyhýbá; pod polovinou životů počká, než se doléčí. Když ji někdo napadne nebo se na dohled objeví nová cizí jednotka, zastaví se a čeká na rozkaz.'))
      if (!civ && !emb) orders.push(obtn('fortify', 'Opevnit', 'F', 'shield', false, u.attacked || u.moves <= 0 ? '+25 % k obraně, jednotka čeká. Protože v tomto tahu útočila nebo už nemá pohyb, začne opevnění platit až od příštího tahu.' : '+25 % k obraně, jednotka čeká. Platí hned.'))
      if (!civ && !emb && u.hp < 100) orders.push(obtn('heal', 'Do uzdravení', 'Shift+F', 'hp', false, 'Opevnit do uzdravení|Jednotka se opevní (+25 % k obraně) a léčí. Jakmile má zase 100 životů, sama se ozve a čeká na rozkaz. Ozve se i dřív, když se objeví nepřítel na dohled.'))
      // Spojení se sousední stejnou jednotkou a rozdělení zpět.
      if (!civ && mergeTargets(s, u).length) { const n = unitSize(u) + unitSize(mergeTargets(s, u)[0]); orders.push(obtn('merge', 'Spojit', 'J', 'merge', false, `${formationName(n, isNaval(u))}|Jednotka se připojí k sousední stejné jednotce. Vznikne jedna jednotka na jednom poli se silou +${Math.round(((FORMATION[n] ?? 1) - 1) * 100)} %. Životy se zprůměrují, zkušenosti se berou od zkušenější. Žold i suroviny se dál počítají za každou zvlášť. Stojí zbytek tahu.`)) }
      if (!civ && unitSize(u) > 1) { const why = splitBlock(s, u); orders.push(obtn('split', 'Rozdělit', '', 'split', !!why, `Rozdělit ${formationName(unitSize(u), isNaval(u)).toLowerCase()}|Jednotky se rozestoupí na volná sousední pole, každá se stejnými životy a zkušenostmi. Jde jen na vlastním území.${why ? `\nNelze: ${why}` : ''}`)) }
      if (!civ && !pillageBlock(s, u)) orders.push(obtn('pillage', 'Vyplenit', 'P', 'fire', false, `Vyplenit pole|Vylepšení (napodruhé stezka) na tomto poli přestane fungovat, dokud ho nepřítel neopraví. Stojí zbytek tahu a přinese ${PILLAGE_GOLD} žaludů. Vypleněný lom či ohrada nedodává surovinu, vypleněná stezka přeruší spojení měst.`))
      if (!civ && !isNaval(u) && unitsOf(s, this.my).some(o => slotOf(o) !== 'mil' && Math.abs(o.x - u.x) <= 1 && Math.abs(o.y - u.y) <= 1 && !escortBlock(s, u, o))) orders.push(obtn('escort', 'Doprovázet', 'G', 'escort', false, 'Doprovod|Jednotka se sváže s vaší civilní jednotkou nebo strojem (kláda, posed) na stejném nebo sousedním poli: půjde všude s ním a bude ho chránit, dokud jí nedáte jiný rozkaz.'))
      if (iceBound(s, u)) orders.push(obtn('sleep', 'Spát do jara', 'Z', 'winter', false, 'Plavidlo se přestane hlásit o rozkaz, dokud led nepovolí. Na jaře se samo ozve; dřív ho probudí jen nepřítel na dohled.'))
      else orders.push(obtn('sleep', 'Spát', 'Z', 'sleep', false, 'Jednotka zůstane stát a nehlásí se o rozkaz, dokud ji neprobudíte.'))
      orders.push(obtn('skip', 'Přeskočit', 'X', 'skip', false, 'Jednotka tento tah vynechá.'))
    }
    const eta = this.app.gotoEta
    const frozen = iceBound(s, u)
    const thaw = frozen ? seasonLeft(s).left : 0
    const status = [frozen ? (u.thaw && u.sleep ? 'spí do jara' : 'v ledu') : ward ? `doprovází: ${UNITS[ward.type].name}` : guard ? `chrání je: ${UNITS[guard.type].name}` : u.auto ? 'automatika' : u.roadTo ? 'staví stezku' : u.todo === 'found' ? 'jde založit město' : u.tradeTo !== undefined ? 'jde založit obchodní stezku' : u.todo ? 'jde za prací' : u.work ? 'pracuje' : u.fortified ? `${u.fortWait ? 'opevňuje se – bonus od příštího tahu' : 'opevněna, +25 % obrana'}${u.heal ? ', do uzdravení' : ''}` : u.sleep ? 'spí' : u.goto ? `na cestě${eta > 0 ? `, dorazí za ${eta} ${turnsWord(eta)}` : ''}${u.way.length ? `, pak ještě ${u.way.length} ${u.way.length === 1 ? 'bod' : u.way.length < 5 ? 'body' : 'bodů'}` : ''}` : u.moves <= 0 ? 'bez pohybu' : '', emb ? 'naloděna' : '', !civ && d.siege && d.ranged && u.moved ? 'po přesunu, střílet může až příští tah' : ''].filter(Boolean).join(', ')
    // Šik a voj: síla se násobí, jméno to říká.
    const size = unitSize(u), fm = FORMATION[size] ?? 1
    const one = (v: number) => Math.round(v * fm * 10) / 10
    const title = size > 1 ? `${formationName(size, isNaval(u))}: ${d.name}` : d.name
    const str = d.str ? `<span data-tip="Síla zblízka${size > 1 ? ` (${formationName(size, isNaval(u)).toLowerCase()}: ${size} jednotky, +${Math.round((fm - 1) * 100)} %)` : ''}">${ic('str', 's')}${one(unitStats(this.s.players[u.owner], u.type).str)}${u.vet ? '★' : ''}</span>` : ''
    const rng = d.ranged ? `<span data-tip="Střelecká síla, dostřel ${d.range}">${ic('rng', 's')}${one(unitStats(this.s.players[u.owner], u.type).ranged)}</span>` : ''
    this.unitPanel.classList.remove('hidden')
    // Druh jednotky bez rodové obměny: šipka výuky podle něj pozná průzkumníka a hrabáče.
    this.unitPanel.dataset.type = UNITS[u.type].replaces ?? u.type
    this.unitPanel.style.setProperty('--c', NATIONS[this.s.players[u.owner].nation].css)
    this.unitPanel.innerHTML = worldHtml(`
      <div class="head"><img class="portrait" src="${emb ? unitIconUrl('boat', this.me.nation) : this.app.scene.portrait(u.id) || this.unitIcon(u.type, u.owner)}" alt=""${tip(`${d.name}|${d.desc}${u.vet ? '\nVeterán (+15 % síla).' : ''}`)}>
        <button class="btn small danger drop" data-a="unit" data-v="disband"${tip(disbandGain(this.s, u) ? `Rozpustit jednotku|Sídlo získá zpět ${disbandGain(this.s, u) === 1 ? '1\u00a0obyvatele' : `${disbandGain(this.s, u)}\u00a0obyvatele`}.` : 'Rozpustit jednotku')}>✕</button>
        <div style="flex:1;min-width:0"><h3>${title}${this.rankMark(u)}${roleTag(u.type, this.s.players[u.owner].nation)}</h3>${status ? `<div class="state">${status}</div>` : ''}
          <div class="stats"><span data-tip="Zdraví">${ic('hp', 's')}<span class="hpnum">${u.hp}</span></span>${str}${rng}<span data-tip="Pohyb">${ic('move', 's')}${mv(u.moves)}${NB}/${NB}${maxMoves(s, u)}</span>${civ ? '' : `<span${tip(`Zkušenosti: ${u.xp}|Jednotka je získává bojem. Povýšení při ${XP_LEVELS.join(', ')} bodech.${u.promos.length ? `\nMá: ${u.promos.map(x => `${PROMOS[x].name} (${PROMOS[x].desc})`).join(' ')}` : ''}`)}>${ic('xp', 's')}${u.xp}${XP_LEVELS[u.promos.length] ? `${NB}/${NB}${XP_LEVELS[u.promos.length]}` : ''}</span>`}</div>
          <div class="bar hp ${u.hp < 40 ? 'low' : ''}" style="margin-top:4px"><i style="width:${u.hp}%"></i></div>
        </div></div>
      ${roleRow(u.type, this.s.players[u.owner].nation)}
      <div class="desc">${frozen ? `${ic('winter', 's')} ${esc(`Zamrzlo v ledu, pohne se až na jaře (za ${thaw} ${turnsWord(thaw)})${d.ranged ? '; střílet může dál' : ''}. Zblízka ho lze napadnout po ledu.`)}` : ''}${emb ? esc(`Na vorech: nemůže útočit a brání se slabě (síla ${this.me.nation === 'thal' ? 8 : 4}). Vylodění ukončí tah.`) : ''}</div>
      <div class="desc hint">${esc(this.app.roadMode ? 'Klikněte na pole, kam má stezka vést.' : tradeHint ? tradeHint : u.type === 'settler' && this.app.hints ? 'Blikající světlé značky ukazují dobrá místa pro město (největší značka je nejlepší). Klikněte na některé a stěhovaví tam dojdou a usadí se.' : u.type === 'worker' && !u.work && this.app.hints ? 'Pole s blikající světlou značkou lze vylepšit: klikněte na ně a hrabáči tam dojdou a pustí se do práce.' : u.goto ? 'Shift + klik přidá další průjezdní bod.' : '')}</div>
      ${promoRow}
      ${acts.length ? `<div class="actions own">${acts.join('')}</div>` : ''}
      <div class="actions">${orders.join('')}</div>`)
  }

  private itemIcon(it: BuildItem, owner: number): string { return it.kind === 'unit' ? this.unitIcon(it.id, owner) : it.kind === 'project' ? `${UI}ic_${PROJECTS[it.id].icon === 'gold' ? goldIcon() : PROJECTS[it.id].icon}.png` : `${UI}${buildingIcon(it.id, this.s.players[owner]?.nation)}.png` }
  /** Co projekt městu za tah dává, slovy (např. „+4 žaludů za tah“). */
  private projectGain(it: BuildItem, prod: number): string { if (it.kind !== 'project') return ''; const pr = PROJECTS[it.id], n = Math.floor(prod * pr.rate); return `+${n} ${pr.gives === 'gold' ? acornWord(n) : 'kultury'} za tah` }

  private renderCity(): void {
    const c = this.app.city
    if (!c || c.owner !== this.my) { this.cityPanel.classList.add('hidden'); this.notes.classList.remove('hidden'); return }
    const s = this.s
    const y = cityYields(s, c)
    const need = growthNeed(s, c)
    // Labuť u břehu ujídá ze zásoby i z přírůstku: růst se počítá z toho, co po ní zbude.
    const bite = Math.min(swanAppetite(s, c), Math.max(0, Math.floor(c.food + y.foodNet)))
    const growT = y.foodNet - bite > 0 ? Math.ceil((need - c.food) / (y.foodNet - bite)) : 0
    const turns = (it: BuildItem) => Math.max(1, Math.ceil((itemCost(it, this.me, c) - c.prod) / Math.max(1, y.prod)))
    const scroll = this.cityPanel.querySelector('.inner')?.scrollTop ?? 0
    const qScroll = this.cityPanel.querySelector('.queue')?.scrollTop ?? 0
    const shots = cityTargets(s, c).filter(t => this.me.visible[idx(s, t.x, t.y)]).length
    const rec = this.app.hints ? recommendBuild(s, c) : null
    // Druhá rada „pro válku“: jen když se liší od první.
    const recWar0 = this.app.hints ? recommendBuild(s, c, 'war') : null
    const recWar = recWar0 && !sameItem(recWar0, rec) ? recWar0 : null
    const atWarNow = this.me.war.some(w => w !== barbId(s))
    const cs = cultureSources(c, this.me, s.turn)
    // Hranice: město zabírá pole po jednom, každé další je dražší.
    const bCost = borderCost(s, c), bOpts = borderOptions(s, c), bNext = borderTarget(s, c)
    const cultT = Math.max(1, Math.ceil((bCost - c.culture) / Math.max(1, y.culture)))
    const manual = c.border === 'manual'
    const cap = popCap(s, c)
    // Koupě rovnou ze seznamu: tlačítko s cenou, neaktivní s důvodem v nápovědě.
    const buyBtn = (it: BuildItem) => {
      if (it.kind === 'building' && it.id === 'wonder') return ''
      const why = buyItemBlock(s, c, it), bc = buyItemCost(s, c, it)
      return `<button class="btn small buyit" data-a="buy-item" data-v="${it.kind}:${it.id}" ${why ? 'disabled' : ''}${tip(why ? `Koupit za ${bc} žaludů|${why}` : `Koupit za ${bc} žaludů|Vznikne hned. Rozestavěná výroba a fronta zůstanou, jak jsou. Máte ${this.me.gold} žaludů.`)}>${ic('gold', 's')}${bc}</button>`
    }
    let acc = c.build && c.build.kind !== 'project' ? turns(c.build) : 0
    const queue = c.queue.map((it, i) => {
      if (it.kind === 'project') return `<div class="qitem"><b>${i + 2}.</b><img src="${this.itemIcon(it, this.my)}" alt=""><span class="n">${itemName(it, this.me.nation)}</span><span class="c">trvale</span>
        <button class="btn small" data-a="q-del" data-v="${i}"${tip('Odebrat z fronty')}>✕</button></div>`
      acc += Math.max(1, Math.ceil(itemCost(it, this.me, c) / Math.max(1, y.prod)))
      return `<div class="qitem"><b>${i + 2}.</b><img src="${this.itemIcon(it, this.my)}" alt=""><span class="n">${itemName(it, this.me.nation)}</span><span class="c">${acc}${NB}t.</span>
        ${buyBtn(it)}
        <button class="btn small" data-a="q-up" data-v="${i}"${tip('Stavět hned|Položka přeskočí na začátek, dosavadní výroba se zařadí za ni.')}>▲</button>
        <button class="btn small" data-a="q-del" data-v="${i}"${tip('Odebrat z fronty')}>✕</button></div>`
    }).join('')
    let cur = `<div class="current idle"${tip('Město nic nestaví|Výroba se zatím mění na žaludy. Klik na položku v nabídce ji zařadí do fronty, Shift + klik ji začne stavět hned.')}>${ic('warn')}<div class="n"><b>Vyberte, co stavět</b></div></div>`
    if (c.build?.kind === 'project') {
      cur = `<div class="current"><img src="${this.itemIcon(c.build, this.my)}" alt=""><div class="n"><b>${itemName(c.build, this.me.nation)}</b>
        <div class="sub">${esc(`${this.projectGain(c.build, y.prod)} · běží, dokud nezvolíte něco jiného`)}</div></div>
        <button class="btn small" data-a="q-del" data-v="-1"${tip('Ukončit|Město projekt ukončí; na řadu přijde další položka z fronty.')}>✕</button></div>`
    } else if (c.build) {
      const cost = itemCost(c.build, this.me, c), t = turns(c.build), bc = buyCost(s, c)
      const wonder = c.build.kind === 'building' && c.build.id === 'wonder'
      cur = `<div class="current"><img src="${this.itemIcon(c.build, this.my)}" alt=""><div class="n"><b>${itemName(c.build, this.me.nation)}</b>
        <div class="sub"><div class="bar prod"><i style="width:${Math.min(100, 100 * c.prod / cost)}%"></i></div>${c.prod}${NB}/${NB}${cost} · ${t}${NB}${turnsWord(t)}</div></div>
        ${wonder ? '' : `<button class="btn small" data-a="buy" ${canBuy(s, c) ? '' : 'disabled'}${tip(`Koupit za ${bc} žaludů|Dokončí rozestavěnou položku ihned. Máte ${this.me.gold} žaludů.`)}>${ic('gold', 's')}${bc}</button>`}
        <button class="btn small" data-a="q-del" data-v="-1"${tip('Zrušit|Přestane stavět tuto položku; na řadu přijde další z fronty. Nastřádaná výroba zůstane.')}>✕</button></div>`
    }
    const row = (it: BuildItem) => {
      const isCur = sameItem(c.build, it)
      if (it.kind === 'project') {
        // Projekt: nic nestojí a nikdy neskončí, město jím jen mění výrobu na žaludy nebo kulturu.
        const pr = PROJECTS[it.id], queued = c.queue.some(q => sameItem(q, it))
        return `<div class="buildrow"><button class="build ${isCur ? 'cur' : ''}" data-a="build" data-v="${it.kind}:${it.id}"${tip(`${pr.name}|${pr.desc}\nBěží, dokud nezvolíte něco jiného; zařazený do fronty přijde na řadu, až město dostaví vše ostatní.\nKlik: zařadit na konec · Shift + klik: spustit hned`)}><img src="${this.itemIcon(it, this.my)}" alt="">
          <span class="n"><span class="l1">${pr.name}${queued ? ' <em class="inq">ve frontě</em>' : ''}</span><span class="l2">${iconize(esc(pr.desc))}</span></span><span class="c">${esc(this.projectGain(it, y.prod).replace(' za tah', ''))}<br>za tah</span></button><span class="buyit none"></span></div>`
      }
      const def = it.kind === 'unit' ? UNITS[it.id] : BUILDINGS[it.id]
      const nm = it.kind === 'building' ? buildingName(it.id, this.me.nation) + (nationBuilding(this.me.nation, it.id) ? '<i class="nb">★</i>' : '') + (isMarvel(it.id) ? ` ${ic('marvel', 's')}` : '') : def.name
      const ds = it.kind === 'building' ? buildingDesc(it.id, this.me.nation) : def.desc
      const isRec = sameItem(rec, it)
      const isWarRec = sameItem(recWar, it)
      const inQ = c.queue.filter(q => sameItem(q, it)).length
      const tt = (it.kind === 'unit' ? this.unitTip(it.id) : this.buildingTip(it.id)) 
      const keys = '\nKlik: zařadit do fronty · Shift + klik: stavět hned'
      // Síla, střelba a pohyb ikonami, stejně jako v panelu jednotky.
      // Každá položka má dva řádky stejné výšky: jméno s rolí a pod ním čísla (bojové jednotky) nebo krátký účinek. Proti komu je silná a slabá, říká bublina.
      const extra = it.kind === 'unit' ? `<span class="ustats">${UNITS[it.id].str ? `<span${tip('Síla zblízka')}>${ic('str', 's')}${unitStats(this.me, it.id).str}</span>` : ''}${UNITS[it.id].ranged ? `<span${tip(`Střelecká síla, dostřel ${UNITS[it.id].range}`)}>${ic('rng', 's')}${unitStats(this.me, it.id).ranged}</span>` : ''}<span${tip('Pohyb')}>${ic('move', 's')}${UNITS[it.id].move}</span></span>` : ''
      return `<div class="buildrow"><button class="build ${isCur ? 'cur' : ''} ${isRec ? 'rec' : ''}" data-a="build" data-v="${it.kind}:${it.id}"${tip(tt + (isRec ? `\nTip rádce: ${buildWhy(s, c, it) || 'tohle se sídlu teď hodí nejvíc'}.` : '') + (isWarRec ? `\nTip pro válku: ${buildWhy(s, c, it, 'war') || (atWarNow ? 'jste ve válce – tohle posílí vojsko' : 'chystáte-li se válčit, začněte tímhle')}.` : '') + keys)}>${isRec ? recTipIcon() : ''}${isWarRec ? recWarIcon() : ''}<img src="${this.itemIcon(it, this.my)}" alt="">
        <span class="n"><span class="l1">${isRuined(c, it) ? `<em class="fix">Opravit:</em> ` : ''}${nm}${it.kind === 'unit' ? roleTag(it.id, this.me.nation) : ''}${inQ ? ` <em class="inq">ve frontě${inQ > 1 ? ` ${inQ}×` : ''}</em>` : ''}</span><span class="l2">${it.kind === 'unit' && roleOf(it.id) ? extra : iconize(esc(ds))}</span></span><span class="c">${it.kind === 'unit' && takesPop(it.id) ? `<em class="popcost"${tip('Sídlo po dokončení přijde o\u00a01\u00a0obyvatele')}>−1${ic('pop', 's')}</em>` : ''}${ic('prod', 's')}${itemCost(it, this.me, c)}<br>${turns(it)}${NB}${turnsWord(turns(it))}</span></button>${isCur ? '<span class="buyit none"></span>' : buyBtn(it) || '<span class="buyit none"></span>'}</div>`
    }
    const opts = availableBuilds(s, c)
    // Projekty, které rod ještě nevyzkoumal, se nevypisují; bez jediného dostupného zmizí celý oddíl.
    const projOpts = opts.filter(o => o.kind === 'project')
    // Starší jednotky: město umí postavit jejich nástupce (v řetězu přezbrojení), který je ve všem aspoň stejně dobrý
    // a umí totéž. Čenich ani bodlinář tak nezmizí kvůli jezdci či šermíři – ti jejich úlohu nezastanou; kláda ani kvůli věži.
    const unitOpts = opts.filter(o => o.kind === 'unit')
    const covers = (a: UnitId, b: UnitId): boolean => {
      const x = UNITS[a], y = UNITS[b]
      // Rodová jednotka nestárne, takže se mezi starší neschovává.
      if (x.nation) return false
      return y.str >= x.str && (y.ranged ?? 0) >= (x.ranged ?? 0) && (y.range ?? 0) >= (x.range ?? 0) && y.move >= x.move && (y.sight ?? 0) >= (x.sight ?? 0)
        && !!y.naval === !!x.naval && !!y.civilian === !!x.civilian && (!x.antiMounted || !!y.antiMounted) && (!x.ignoreTerrain || !!y.ignoreTerrain) && (!x.siege || !!y.siege) && (!x.ocean || !!y.ocean) && !!x.ram === !!y.ram
    }
    const successors = (id: UnitId, seen = new Set<UnitId>()): UnitId[] => {
      const out: UnitId[] = []
      for (const t of UNITS[id].upgrade ?? []) {
        if (seen.has(t)) continue
        seen.add(t)
        // národní jednotka, která cíl přezbrojení nahrazuje, se počítá místo něj
        out.push(t, ...UNIT_IDS.filter(o => UNITS[o].replaces === t), ...successors(t, seen))
      }
      return out
    }
    const older = unitOpts.filter(o => successors(o.id as UnitId).some(n => n !== o.id && unitOpts.some(q => q.id === n) && covers(o.id as UnitId, n)))
    const blocked = UNIT_IDS.filter(id => {
      const d = UNITS[id]
      if (d.nation && d.nation !== this.me.nation) return false
      if (unitFor(this.me.nation, id) !== id) return false
      return (!d.tech || hasTech(this.me, d.tech)) && !opts.some(o => o.kind === 'unit' && o.id === id)
    }).map(id => `<div class="build off"${tip(this.unitTip(id))}><img src="${this.unitIcon(id, this.my)}" alt=""><span class="n"><span class="l1">${UNITS[id].name}</span><span class="l2">${esc(unitBlockReason(s, c, id) ?? '')}</span></span></div>`).join('')
    // Přestavby, které rod už umí, ale sídlu chybí nižší stavba řady: ukážou se šedě s důvodem, ať je vidět, kam řada vede.
    const blockedB = BUILDING_IDS.filter(id => { const d = BUILDINGS[id]; return d.upgrades && d.tech && hasTech(this.me, d.tech) && !c.buildings.includes(id) && !c.buildings.includes(d.upgrades) })
      .map(id => `<div class="build off"${tip(this.buildingTip(id))}><img src="${UI}${buildingIcon(id, this.me.nation)}.png" alt=""><span class="n"><span class="l1">${buildingName(id, this.me.nation)}</span><span class="l2">${esc(`Vyžaduje stavbu ${buildingName(BUILDINGS[id].upgrades!, this.me.nation)}`)}</span></span></div>`).join('')
    const ruins = (c.ruined ?? []).map(b => `<span class="ruined"${tip(`${buildingName(b, this.me.nation)} – poškozeno|Stavba byla poškozena při dobytí města a nefunguje. Opravíte ji ve výrobě města za ${Math.round(REPAIR_COST * 100)} % ceny.`)}><img src="${UI}b_${b}.png" alt="">${BUILDINGS[b].name}</span>`).join('')
    const built = c.buildings.length || ruins ? shownBuildings(c.buildings).map(b => `<span${tip(this.buildingTip(b, c.buildings))}><img src="${UI}${buildingIcon(b, this.me.nation)}.png" alt="">${buildingName(b, this.me.nation)}${nationBuilding(this.me.nation, b) ? '<i class="nb">★</i>' : ''}</span>`).join('') + ruins : '<span style="border:none;color:var(--muted)">zatím žádné</span>'
    const maxHp = cityMaxHp(c), wMax = wallMax(c), wNow = cityWalls(c), wDmg = wMax - wNow
    // Rozbalovací oddíly nabídky: nadpis je tlačítko, stav si hra pamatuje.
    const open = (k: string) => !this.folded.has(k)
    const fold = (k: string, label: string) => `<button class="fold" data-a="fold" data-v="${k}" aria-expanded="${open(k)}"${tip(open(k) ? 'Sbalit' : 'Rozbalit')}><i>${open(k) ? '▾' : '▸'}</i>${label}</button>`
    this.cityPanel.classList.remove('hidden')
    this.notes.classList.add('hidden')
    this.cityPanel.innerHTML = worldHtml(`
      <h2>${c.capital ? ic('star') : ''}${esc(c.name)}<button class="x" data-a="city-close" data-tip="Zavřít (Esc)">✕</button></h2>
      <div class="top">
      <div class="yields">
        <span${tip(`Obyvatelé: ${c.pop}|Každý obyvatel obdělává jedno pole, sní 2 jídla; každí dva obyvatelé dávají 1 vědu. K dalšímu růstu chybí ${Math.max(0, need - c.food)} jídla.\nPole ve zlatém rámu s hlavou obyvatele město obdělává; ztmavená pole městu patří, ale nikdo na nich nepracuje.${cap === Infinity ? '' : `\nStrop: ${cap} obyvatel – výš město poroste, až v něm bude stát ${buildingName(c.buildings.includes('aqueduct') ? 'sewer' : 'aqueduct', this.me.nation)}.`}`)}>${ic('pop')}${c.pop}${c.pop >= cap ? `<small style="color:var(--bad)">/${cap}</small>` : ''}</span>
        <span${tip(`Jídlo: ${signed(y.foodNet)} za tah|Město vyprodukuje ${y.food}, obyvatelé snědí ${c.pop * 2}. Přebytek se střádá na růst (${c.food} / ${need}).${bite ? `\nLabuť u břehu sežere tento tah ${bite} jídla. Dokud ji nezabijete, město ${y.foodNet - bite > 0 ? 'roste pomaleji' : 'neroste'}.` : ''}`)}>${ic('food')}${signed(y.foodNet)}${bite ? ` <b style="color:var(--bad)">−${bite}</b>` : ''}</span>
        <span${tip(`Výroba: ${y.prod} za tah|Z obdělávaných polí, lomů, dřeváren a hrabárny. Jde na stavbu budov a jednotek; bez zadání se půlka mění na žaludy.`)}>${ic('prod')}${y.prod}</span>
        <span${tip(`Žaludy: ${y.gold} za tah|Hrubý výnos města před odečtením údržby budov a žoldu.`)}>${ic('gold')}${y.gold}</span>
        <span${tip(`Věda: ${y.sci} za tah|1 za každé dva obyvatele, navíc hlavní město, síň svitků, vysoká síň a dutina mudrců.`)}>${ic('sci')}${y.sci}</span>
        <span${tip(`Kultura: +${y.culture} za tah|${cs.map(([n, v]) => `${n}: +${v}`).join('\n')}\nNastřádáno ${c.culture}, další pole stojí ${bCost}. Kultura rozšiřuje hranice města pole po poli a sčítá se i rodu na tradice.`)}>${ic('culture')}+${y.culture}</span>
        <span${tip(`Obrana města: ${Math.round(cityStrength(s, c))}|${defenseRows(s, c)}\n\nRoste s počtem obyvatel a technologií, palisády dávají +40 %, trnitý val dalších +25 %, jen dokud stojí. ${GARRISON_HELP} Město samo střílí na nepřátele do 2 polí a každý tah si opraví 10 životů obránců i 10 bodů palisád – ne však v obležení, tedy když u něj stojí aspoň ${SIEGE_UNITS} nepřátelské bojové jednotky.`)}>${ic('shield')}${Math.round(cityStrength(s, c))}</span>
      </div>
      <div class="sub">${ic('food', 's')}<div class="bar food"><i style="width:${Math.min(100, 100 * c.food / need)}%"></i></div>${c.pop >= cap ? `<span style="color:var(--bad)">strop ${cap}: chybí ${lowName(buildingName(c.buildings.includes('aqueduct') ? 'sewer' : 'aqueduct', this.me.nation))}</span>` : y.foodNet > 0 ? `růst za ${growT}${NB}${turnsWord(growT)}` : y.foodNet < 0 ? '<span style="color:var(--bad)">hladoví!</span>' : 'neroste'}</div>
      ${c.hp < maxHp || wDmg ? `<div class="sub">${ic('hp', 's')}<div class="bar hp low"><i style="width:${100 * c.hp / maxHp}%"></i></div>obránci ${c.hp}${NB}/${NB}${maxHp}${besieged(s, c) ? ' · <span style="color:var(--bad)">v obležení, neopravuje se</span>' : ''}</div>` : ''}
      ${wMax ? `<div class="sub"${tip(`Palisády: ${wNow} / ${wMax}|Dokud stojí, berou rány místo obránců: od pěchoty jen ${Math.round(WALL_MELEE * 100)} % škody (s jednotkou Kláda plnou), od střelců ${Math.round(WALL_RANGED * 100)} %, od dobývacích strojů plnou. Stojící palisády navíc zvyšují obranu města.`)}>${ic('shield', 's')}<div class="bar wall"><i style="width:${100 * wNow / wMax}%"></i></div>palisády ${wNow}${NB}/${NB}${wMax}</div>` : ''}
      ${shots ? `<div class="sub" style="color:${c.fired ? 'var(--muted)' : 'var(--war)'}"${tip('Střelba z palisád|Klikněte na cíl v červeném rámu na mapě; jinak město vystřelí samo na konci tahu. Střílí jednou za tah.')}>${ic('rng', 's')}${c.fired ? 'palisády už střílely' : esc(`v dostřelu ${shots} – klikněte na cíl`)}</div>` : ''}
      <div class="sub"${tip(`Kultura a hranice|Město střádá +${y.culture} kultury za tah (${cs.map(([n, v]) => `${n.toLowerCase()} ${v}`).join(', ')}). Za kulturu zabírá okolní pole po jednom, nejdál 3 pole od města; každé další je dražší. Obdělávat jde každé zabrané pole.`)}>${ic('culture', 's')}<div class="bar cult"><i style="width:${bOpts.length ? Math.min(100, 100 * c.culture / bCost) : 100}%"></i></div>${!bOpts.length ? 'hranice jsou největší možné' : c.culture >= bCost && bNext < 0 ? '<span style="color:var(--gold)">vyberte pole na mapě</span>' : `další pole za ${cultT}${NB}${turnsWord(cultT)} (${c.culture}${NB}/${NB}${bCost})`}
        <button class="btn small ${manual ? 'on' : ''}" data-a="border" data-v="${manual ? 'auto' : 'manual'}"${tip(manual ? 'Hranice: vybíráte sami|Fialově označená pole může město zabrat; kliknutím na mapě zvolíte, které bude další. Kliknutím sem vrátíte výběr městu.' : 'Hranice: vybírá město|Město si bere nejdřív pole se surovinami, pak pole u řeky a výnosná pole, bližší před vzdálenějšími. Fialový rám na mapě ukazuje, které přijde příště. Kliknutím sem si začnete pole vybírat sami.')}>${manual ? 'Ručně' : 'Samo'}</button></div>
      <div class="seg focus">${([['', 'Vyváženě', '', `Vyváženě|Obyvatele rozmístí město samo: malé město hlavně roste, větší víc vyrábí.${!c.focus && c.pop >= cap ? '\nPrávě teď stojí na stropu obyvatel, proto dává přednost výrobě.' : ' Na stropu obyvatel dá přednost výrobě.'}`], ['food', 'Jídlo', 'food', 'Zaměření na jídlo|Obyvatelé obsadí nejúrodnější pole, město rychleji roste.'], ['prod', 'Výroba', 'prod', 'Zaměření na výrobu|Obyvatelé obsadí pole s nejvyšší výrobou. Město přitom nenechají hladovět.'], ['gold', 'Žaludy', 'gold', 'Zaměření na žaludy|Obyvatelé obsadí nejvýnosnější pole. Město přitom nenechají hladovět.']] as const).map(([v, l, i, t]) => `<button class="${(c.focus ?? '') === v ? 'on' : ''}" data-a="focus" data-v="${v}"${tip(t)}>${i ? ic(i, 's') : ''}${l}</button>`).join('')}</div>
      ${cur}${queue ? `<div class="queue">${queue}</div>` : ''}
      </div>
      <div class="inner">
      <h4 class="withchk">${fold('units', 'Jednotky')}${older.length ? `<button class="chk ${this.showOldUnits ? 'on' : ''}" data-a="old-units"${tip(`Starší jednotky|Jednotky, které město umí nahradit lepší jednotkou téhož druhu: ${older.map(o => UNITS[o.id as UnitId].name).join(', ')}. Bývají levnější, proto jdou zobrazit.`)}><i></i>starší (${older.length})</button>` : ''}</h4>
      ${open('units') ? unitOpts.filter(o => this.showOldUnits || !older.includes(o) || sameItem(c.build, o) || sameItem(rec, o) || c.queue.some(q => sameItem(q, o))).map(row).join('') + blocked : ''}
      <h4>${fold('buildings', 'Budovy')}</h4>
      ${open('buildings') ? (opts.filter(o => o.kind === 'building').map(row).join('') || '<div class="sub">Vše dostupné je postaveno.</div>') + blockedB : ''}
      ${projOpts.length ? `<h4${tip('Projekty|Když město nemá co stavět: projekt běží trvale a mění výrobu na žaludy nebo kulturu.')}>${fold('projects', 'Projekty')}</h4>${open('projects') ? projOpts.map(row).join('') : ''}` : ''}
      <h4>Postaveno</h4>
      <div class="built">${built}</div>
      </div>`)
    const inner = this.cityPanel.querySelector('.inner')
    if (inner) inner.scrollTop = scroll
    const q = this.cityPanel.querySelector('.queue')
    if (q) q.scrollTop = qScroll
  }

  /** Síťová hra: pruh s tím, na koho se čeká, a stav spojení. */
  private renderNet(): void {
    const net = this.app.net
    if (!net) return
    const s = this.s
    let text = ''
    if (!net.ready) text = 'Spojení s hostitelem je přerušeno, obnovuji… Hru si můžete uložit v Menu do souboru.'
    else if (!s.over && !this.app.myTurn) {
      const names = actors(s).map(id => { const p = s.players[id], who = this.app.seatName(id); return `${NATIONS[p.nation].name}${who ? ` (${who})` : ''}${net.online(id) ? '' : ' – bez spojení'}` })
      text = `${canAct(s, this.my) ? '' : s.simul && (s.done ?? []).includes(this.my) ? 'Tah jste ukončili. ' : ''}${names.length > 1 ? 'Na tahu jsou' : 'Na tahu'}: ${names.join(', ')}`
    }
    if (text) this.waiting.textContent = typo(text)
    if (text || !this.app.busy) this.waiting.classList.toggle('hidden', !text)
  }

  private renderEnd(): void {
    if (this.app.net && !this.app.myTurn) {
      const force = this.app.canForceEnd
      this.endBtn.classList.toggle('attn', false)
      if (this.app.canResume) {
        this.endBtn.innerHTML = worldHtml(`Vrátit se k tahu<small>${esc('ostatní ještě táhnou')}</small>`)
        this.endBtn.disabled = this.app.busy
        return
      }
      this.endBtn.innerHTML = worldHtml(force ? `Předat rod počítači<small>${esc('hráč na tahu nemá spojení')}</small>` : this.me.away ? `Hraje za vás počítač<small>${esc('od příštího tahu hrajete zase vy')}</small>` : `${this.s.simul && (this.s.done ?? []).includes(this.my) ? 'Čekáte na ostatní' : 'Čekáte na tah'}<small>${esc('mapu si zatím můžete prohlížet')}</small>`)
      this.endBtn.disabled = !force || this.app.busy
      return
    }
    const a = this.app.attention()
    const map: Record<string, [string, string]> = {
      research: ['Zvolit výzkum', 'vědci čekají'],
      tradition: ['Zvolit tradici', 'kultura nastřádána'],
      city: ['Zvolit výrobu', a.kind === 'city' ? a.city.name : ''],
      unit: ['Další jednotka', a.kind === 'unit' ? `${UNITS[a.unit.type].name} čeká na rozkaz` : ''],
      end: ['Ukončit tah', 'Enter'],
    }
    const [label, sub] = map[a.kind]
    this.endBtn.classList.toggle('attn', a.kind !== 'end')
    this.renderTodo()
    this.endBtn.innerHTML = worldHtml(`${label}<small>${esc(sub)}${a.kind !== 'end' ? ' · Shift+Enter ukončí tah' : ''}</small>`)
    this.endBtn.disabled = this.app.busy
  }

  /** Seznam všeho, co ještě čeká na rozkaz: ukáže se po najetí na hlavní tlačítko, kliknutím se na položku skočí. */
  private renderTodo(): void {
    const list = this.app.myTurn && !this.s.over ? this.app.pending() : []
    this.endWrap.classList.toggle('has', list.length > 1)
    if (list.length <= 1) { this.todo.innerHTML = ''; return }
    const MAX = 9
    const row = (a: Attention): string => {
      if (a.kind === 'research') return `<button data-a="todo" data-v="research">${ic('sci', 's')}<span>Zvolit výzkum</span></button>`
      if (a.kind === 'tradition') return `<button data-a="todo" data-v="tradition">${ic('culture', 's')}<span>Zvolit tradici</span></button>`
      if (a.kind === 'city') return `<button data-a="todo" data-v="city:${a.city.id}">${ic('prod', 's')}<span>${esc(a.city.name)}</span><small>bez výroby</small></button>`
      if (a.kind === 'unit') { const u = a.unit, c = cityAt(this.s, u.x, u.y); return `<button data-a="todo" data-v="unit:${u.id}"${u.id === this.app.selUnit ? ' class="cur"' : ''}><img src="${this.unitIcon(u.type, this.my)}" alt=""><span>${esc(UNITS[u.type].name)}</span><small>${c ? esc(c.name) : `${u.moves}${NB}${ic('move', 's')}`}</small></button>` }
      return ''
    }
    const count = `<b class="cnt"${tip(`Čeká na rozkaz: ${list.length}|Najetím na tlačítko se ukáže seznam, kliknutím na řádek na položku skočíte.`)}>${list.length}</b>`
    this.todo.innerHTML = worldHtml(`<div class="list"><h5>Čeká na rozkaz (${list.length})</h5>${list.slice(0, MAX).map(row).join('')}${list.length > MAX ? `<p>a${NB}dalších ${list.length - MAX}</p>` : ''}</div>${count}`)
  }

  /** Pohledy na mapu nad mapkou: přepínač výnosů a rozevírací seznam pohledů. */
  private lensOpen = false
  private renderLens(): void {
    const sc = this.app.scene
    const LENSES: [string, string, string, string][] = [
      ['work', 'j_farm', 'Práce pro hrabáče', 'Vlastní pole, kde je co dělat: zlatě surovina bez vylepšení, červeně oprava, zeleně ostatní.'],
      ['danger', 'war', 'Nebezpečí příští tah', 'Sytě červeně pole, kam příští tah dojde nepřátelské vojsko, které vidíte; slabě pole, na která odtud zaútočí zblízka. Střelbu na dálku pohled nepočítá.'],
      ['owner', 'flag', 'Území rodů', 'Každé pole v barvě rodu, kterému patří.'],
      ['trade', 'trade', 'Obchodní stezky', 'Čáry stezek na mapě: vaše zlatě, cizí v barvě rodu, stojící šedě. Světlé body tečou od výchozího sídla k cíli.'],
      ['settle', `<img class="ic s" src="${unitIconUrl('settler', this.s.players[this.my].nation)}" alt="">`, 'Místa pro sídlo', 'Kde lze založit sídlo a jak dobré to místo je: zeleně nejlepší, žlutě slušná, oranžově slabá; číslo je hodnocení místa (úroda okolí, voda, suroviny). Pole bez barvy sídlo nést nemůže.'],
    ]
    const cur = LENSES.find(l => l[0] === sc.lens)
    const item = (a: string, v: string, on: boolean, icon: string, name: string, t: string) => `<button class="${on ? 'on' : ''}" data-a="${a}" data-v="${v}"${tip(`${name}|${t}`)}>${icon.startsWith('<') ? icon : ic(icon, 's')}<span>${esc(name)}</span></button>`
    // Jedno tlačítko s okem: rozevírá seznam s výnosy i všemi pohledy; svítí, když je něco zapnuté.
    const html = `<button class="tbtn${cur || sc.yields || sc.tilted ? ' on' : ''}" data-a="lensmenu"${tip('Pohledy na mapu|Výnosy polí (V) a podbarvení mapy (O): práce pro hrabáče, nebezpečí, území rodů, obchodní stezky, místa pro sídlo.')}><img class="ic s" src="${UI}dp_view.png" alt=""></button>${sc.tilted ? `<span class="compass"${tip('Střelka|Ukazuje na sever desky. Deska se otáčí klávesami , a .')}>S</span>` : ''}`
      + (this.lensOpen ? `<div class="lensmenu">${item('yields', 'yields', sc.yields, 'food', 'Výnosy polí', 'Ikony jídla, výroby a žaludů na každém poli. Dají se zapnout spolu s kterýmkoli pohledem.')}${item('tilt', 'tilt', sc.tilted, `<img class="ic s" src="${UI}dp_view.png" alt="">`, 'Leporelo (Q)', 'Deska se nakloní a figurky se na ní postaví jako vystřihovánky na špejli. Zkušební pohled.')}${sc.tilted ? item('turn', 'l', false, `<img class="ic s" src="${UI}dp_view.png" alt="">`, 'Otočit vlevo (,)', 'Otočí desku o šestinu kruhu doleva.') + item('turn', 'r', false, `<img class="ic s" src="${UI}dp_view.png" alt="">`, 'Otočit vpravo (.)', 'Otočí desku o šestinu kruhu doprava.') : ''}${LENSES.map(([v, icon, name, t]) => item('lens', v, sc.lens === v, icon, name, t)).join('')}</div>` : '')
    if (this.lensBar.dataset.html !== html) { this.lensBar.innerHTML = html; this.lensBar.dataset.html = html }
  }

  /** Rozpad hospodářství po sídlech: otevírá se kliknutím na žaludy nebo vědu v horní liště. */
  showEconomy(): void {
    const s = this.s, p = this.me, inc = playerIncome(s, this.my)
    const cs = citiesOf(s, this.my)
    const rows = cs.map(c => ({ c, y: cityYields(s, c), maint: c.buildings.reduce((a, b) => a + BUILDINGS[b].maint, 0) }))
    const sum = (f: (r: typeof rows[number]) => number) => rows.reduce((a, r) => a + f(r), 0)
    const num = (v: number, plain = false) => `<td class="${v < 0 ? 'neg' : v > 0 && !plain ? 'pos' : ''}">${plain ? v : signed(v)}</td>`
    const mil = headcount(unitsOf(s, this.my).filter(u => !isCivilian(u))), free = freeUnits(s, this.my)
    const table = `<table class="econ"><tr><th>Sídlo</th><th>${ic('pop', 's')}</th><th>${ic('food', 's')}</th><th>${ic('prod', 's')}</th><th>${ic('gold', 's')}</th><th>${ic('sci', 's')}</th><th>${ic('culture', 's')}</th><th${tip('Údržba staveb')}>údržba</th></tr>
      ${rows.map(r => `<tr data-a="econ-city" data-v="${r.c.id}"><td class="nm">${r.c.capital ? '★ ' : ''}${esc(r.c.name)}</td>${num(r.c.pop, true)}${num(r.y.foodNet)}${num(r.y.prod, true)}${num(r.y.gold)}${num(r.y.sci)}${num(r.y.culture)}${num(-r.maint)}</tr>`).join('')}
      <tr class="tot"><td class="nm">Celkem</td>${num(sum(r => r.c.pop), true)}<td></td>${num(sum(r => r.y.prod), true)}${num(sum(r => r.y.gold))}${num(sum(r => r.y.sci))}${num(sum(r => r.y.culture))}${num(-inc.maint)}</tr></table>`
    const line = (label: string, v: number, note = '') => v || !note ? `<tr><td class="nm">${esc(label)}${note ? ` <small>${esc(note)}</small>` : ''}</td>${num(v)}</tr>` : ''
    const gold = `<table class="econ sums">
      ${line('Sídla vynášejí', sum(r => r.y.gold))}
      ${line('Údržba staveb', -inc.maint)}
      ${line('Žold vojska', -inc.upkeep, `jednotek ${mil}, zdarma ${free}`)}
      ${inc.trade ? line('Obchod se surovinami', inc.trade) : ''}
      ${inc.routes ? line('Obchodní stezky', inc.routes) : ''}
      <tr class="tot"><td class="nm">Žaludy za tah</td>${num(inc.gold)}</tr></table>`
    const warn = inc.gold < 0 ? `<p class="sub" style="color:var(--bad)">${esc(p.gold + inc.gold < 0 ? 'Pokladna příští tah nevystačí: prázdná pokladna brzdí výzkum.' : `Pokladna vydrží ${Math.floor(p.gold / -inc.gold)}${NB}${turnsWord(Math.floor(p.gold / -inc.gold))}.`)}</p>` : ''
    this.open('economy', `${ic('gold')}Hospodářství`, cs.length ? `${table}<h4>Žaludy: v pokladně ${p.gold}</h4>${gold}${warn}` : `<p>${esc('Zatím nemáte žádné sídlo.')}</p>`, undefined, '720px')
  }

  setWaiting(on: boolean): void {
    if (on) this.waiting.textContent = 'Soupeři táhnou…'
    this.waiting.classList.toggle('hidden', !on)
    this.endBtn.disabled = on
  }

  // ------------------------------------------------------------ tutoriál

  private nextTip(): Tip | null {
    const s = this.s, me = this.me
    if (!this.app.hints) return null
    const done = (id: string) => s.tutorial.includes(tipKey(this.my, id))
    const cities = citiesOf(s, this.my)
    const units = unitsOf(s, this.my)
    const tips: [string, boolean, string, string][] = [
      ['welcome', cities.length === 0 && units.some(u => u.type === 'settler'), 'Založte město',
        'Vítejte, vládče! Klikněte na stěhovavé a zvolte Založit město (klávesa B). Místo, kde stojí, je úrodné. Blikající světlé značky na mapě ukazují další dobrá místa – kliknutím tam stěhovavé pošlete a sami se usadí.'],
      ['production', cities.some(c => !c.build), 'Výroba ve městě',
        'Město čeká na rozkazy. Klikněte na něj a vyberte, co stavět. Na začátek se hodí rváč nebo čenich, potom hrabáči a stěhovaví pro další město.'],
      ['research', cities.length > 0 && !me.research && !oakWorking(s, me.id), 'Výzkum',
        'Zvolte, co mají vaši učenci zkoumat – klikněte na ukazatel vědy nahoře (klávesa T). Technologie odemykají jednotky, budovy a vylepšení polí.'],
      ['move', cities.length > 0 && s.turn <= 4, 'Pohyb a průzkum',
        'Jednotku vyberete kliknutím. Zvýrazněná pole jsou v dosahu ještě tento tah; kliknutím na vzdálenější pole pošlete jednotku na cestu přes více tahů. Jednotce Čenich stačí dát rozkaz Zkoumat (klávesa E) a mapu odkryje sám. Mapu posouváte tažením či klávesami WASD, kolečkem přibližujete.'],
      ['queue', cities.some(c => c.build && !c.queue.length) && s.turn >= 3, 'Fronta výroby',
        'Ve městě můžete naplánovat víc staveb za sebou: každé kliknutí na položku ji přidá do fronty, Shift + klik ji začne stavět hned. Město pak nečeká na další rozkaz.'],
      ['endturn', cities.length > 0 && !!me.research && cities.every(c => c.build) && s.turn <= 3, 'Konec tahu',
        'Až rozdáte rozkazy, ukončete tah tlačítkem vpravo dole (Enter). Tlačítko vás samo upozorní, když něco čeká na rozhodnutí.'],
      ['worker', units.some(u => u.type === 'worker'), 'Hrabáči',
        'Hrabáči vylepšují pole ve vašem území: záhony dávají jídlo, lomy výrobu, trhové vsi žaludy. Na rovině si vybíráte, co postavit; žárovka označí, co se městu hodí víc. Nechcete-li je vodit ručně, dejte jim rozkaz Automaticky (klávesa E) – řídí se zaměřením města. Kozli potřebují ohradu a křemen lom – teprve pak můžete stavět rychlé útočníky a těžkou pěchotu.'],
      ['road', hasTech(me, 'wheel') && units.some(u => u.type === 'worker') && cities.length >= 2, 'Stezky',
        'Hrabáči už umějí stavět stezky. Vyberte je, zvolte Stezka do… (klávesa R) a klikněte třeba na sousední město – postaví stezku pole po poli sami. Po stezce stojí každý krok jen půl bodu pohybu. Řeku stezka překlene až lávkou, kterou umí rod s Tesařstvím.'],
      ['tradition', traditionReady(me), 'Tradice',
        'Vaše města nastřádala dost kultury na první tradici. Tradice je trvalá výhoda pro celý rod – víc výroby, jídla, vědy, silnější vojsko a další. Klikněte na ukazatel kultury nahoře (klávesa C) a jednu si vyberte. Každá další stojí víc kultury.'],
      ['promo', units.some(u => pendingPromos(u) > 0), 'Povýšení',
        'Jedna z vašich jednotek nasbírala v boji zkušenosti. Vyberte ji a v jejím panelu zvolte povýšení – třeba silnější útok, obranu nebo pohyb navíc. Povýšení také vyléčí 25 životů a stojí jednotku 1 bod pohybu.'],
      ['pirates', s.units.some(u => u.owner === barbId(s) && UNITS[u.type].naval && me.visible[idx(s, u.x, u.y)]), 'Labuť u břehu',
        'U pobřeží se objevila labuť. Vystoupí z ní morská prasátka a potáhnou na město, nebo veverka zlodějka. Labuť pak žere jídlo ze břehu, dokud ji nezabijete: střelci na ni dostřelí ze břehu a zblízka na ni dosáhne i pěšák.'],
      ['barb', s.units.some(u => u.owner === barbId(s) && me.visible[idx(s, u.x, u.y)]), 'Krysáci',
        'Na obzoru jsou krysáci! Zaútočíte kliknutím na nepřítele v červeném rámečku. Jednotka, která se tah nehýbe, se léčí. Krysí brloh vypálíte tím, že na něj vstoupíte – přinese žaludy.'],
      ['expand', cities.length === 1 && cities[0].pop >= 3 && s.turn > 10, 'Rozšiřujte území',
        'Vaše město roste. Postavte stěhovavé a založte další města – víc měst znamená víc výroby, vědy i skóre. Hranice města rozšiřuje kultura (totem, svatyně).'],
      ['war', me.war.length > 0, 'Válka',
        'Jste ve válce. Města se brání sama a střílejí na 2 pole. K dobytí je třeba porazit obránce města (200 životů) a vstoupit do něj pěchotou; má-li město palisády, berou rány nejdřív ony a pěchota jim bez jednotky Kláda ubírá jen pětinu. Bez dobývacích strojů to skoro nejde: kláda (Bodce) přidá pěchotě u města +50 % síly i obrany, jednotky Vrhač šišek (Počty) palisády rozstřílejí. Město, u kterého stojí aspoň tři vaše bojové jednotky, se přestane opravovat. Mír lze nabídnout v okně Diplomacie.'],
      ['thal', me.nation === 'thal' && s.turn <= 3, NATIONS.thal.trait,
        `${NATIONS.thal.name} jsou doma na moři: plavidla mají rychlejší a zkušenější, pobřežní vody jim nesou žaludy a plout umějí od začátku. Vyplatí se zakládat města přímo na pobřeží – klidně s stěhovavými dojděte k moři, než první město založíte.`],
      ['sail', hasTech(me, 'sailing') && s.turn > 3, 'Vorařství',
        'Umíte plout! Pozemní jednotky teď smějí vstoupit na pobřežní vody – nalodí se na vory (nalodění i vylodění ukončí tah) a obeplují hory i nepřítele. Na vodě se ale skoro neubrání, proto je doprovázejte lehkým plavidlem z pobřežního města.'],
      ['oak', hasTech(me, 'calendar') && !s.oaks?.some(o => o.owner === me.id), 'Projekt Starý dub',
        `Znáte Kalendář hvozdu – můžete zahájit Projekt Starý dub. Je to vědecký projekt: ve stromu technologií (T) klikněte na jeho kartu a vyberte pole pro sazenici. Roste vaší vědou místo výzkumu a stojí ${OAK.fee} žaludů za tah; až dospěje, střílejí Velké žaludové praky obřími žaludy přes celou mapu. Sázejte hluboko ve svém území a postavte na strom stráž: sazenici uvidí spojenci a každý, kdo na ni dohlédne, dospělý dub všichni, a nepřátelské pěší vojsko, které na něm začne tah, ho pokácí. Soupeři na dosah, kteří se o něm dozvědí, proti němu vytáhnou do války; vojsko mějte připravené dřív, než ho zasadíte.`],
    ]
    for (const [id, cond, title, text] of tips) if (cond && !done(id)) return { id, title, text }
    return null
  }

  /** Stav strategických surovin (kozli, křemen) v horní liště. */
  private resourceChips(): string {
    const s = this.s
    return resourceReport(s, this.my).filter(r => RESOURCES[r.res].strategic).map(r => {
      const def = RESOURCES[r.res]
      const nm = def.name, low = nm.toLowerCase()
      const units = unitsNeeding(s, this.my, r.res).join(', ') || 'žádná vaše jednotka (můžete ji ale prodávat v Diplomacii)'
      const imp = def.improvement === 'mine' ? 'lom' : 'ohradu'
      const first = r.improved[0] ?? r.raw[0] ?? -1
      let state: string, mark: string, text: string
      if (!r.known) { state = 'unknown'; mark = '?'; text = `Ložiska zatím nevidíte – odhalí je technologie ${TECHS[def.tech!].name}.` }
      else if (r.cap > 0) { state = r.used >= r.cap ? 'full' : 'have'; mark = `${r.used}/${r.cap}`; text = `Uživíte ${r.cap} ${r.cap === 1 ? 'jednotku' : r.cap < 5 ? 'jednotky' : 'jednotek'}, máte jich ${r.used}${r.used >= r.cap ? ' – další postavíte, až získáte nový zdroj' : ''}. Každý zdroj uživí ${UNITS_PER_SOURCE} jednotky.\nVlastních zdrojů s vylepšením: ${r.improved.length}.${r.raw.length ? ` Dalších ${r.raw.length} na vašem území čeká na ${imp}.` : ''}${r.bought ? ' Jeden zdroj kupujete.' : ''}${r.sold ? ' Jeden zdroj prodáváte.' : ''}` }
      else if (r.raw.length) { state = 'raw'; mark = `chybí ${def.improvement === 'mine' ? 'lom' : 'ohrada'}`; text = `Na vašem území ${r.raw.length === 1 ? 'je 1 ložisko' : `jsou ${r.raw.length} ložiska`}, ale bez vylepšení. Pošlete tam hrabáče postavit ${imp}.` }
      else { state = 'none'; mark = '–'; text = 'Na vašem území není. Hledejte ji na mapě a založte u ní město, nebo ji kupte v Diplomacii.' }
      return `<div class="stat res ${state}${first >= 0 ? ' clickable' : ''}" ${first >= 0 ? `data-a="ov-tile" data-v="${first}"` : ''}${tip(`${nm} – strategická surovina|${text}\nPotřebuje ji: ${units}.${first >= 0 ? '\nKliknutím ukážete ložisko na mapě.' : ''}`)}><i class="resic" style="background-image:url(${UI}r_${r.res}.png)" aria-label="${low}"></i>${state === 'raw' ? `<i class="miss" style="background-image:url(${UI}i_${def.improvement === 'mine' ? 'mine' : 'pasture'}.png)"></i>` : ''}<small>${mark}</small></div>`
    }).join('')
  }

  toggleOverview(): void {
    this.overviewOn = !this.overviewOn
    try { localStorage.setItem('stary-dub-overview', this.overviewOn ? '1' : '0') } catch { /* bez úložiště */ }
    this.render()
  }

  /** Značka hodnosti: jeden šíp za každé povýšení. */
  private rankMark(u: Unit): string {
    const n = Math.min(3, u.promos.length)
    return n ? ` <img class="mk" src="${UI}mk_rank${n}.png" alt=""${tip(`${n}. hodnost|${[...new Set(u.promos)].map(x => `${PROMOS[x].name}${promoCount(u, x) > 1 ? ' ×2' : ''}: ${PROMOS[x].desc}`).join('\n')}`)}>` : ''
  }

  /** Krátký popis toho, co jednotka právě dělá; druhá hodnota = čeká na rozkaz. */
  private unitDoing(u: Unit): [string, boolean] {
    const s = this.s
    if (u.auto) return [u.type === 'worker' ? 'automaticky vylepšuje pole' : 'automaticky zkoumá', false]
    if (u.work) return [`${u.work === 'road' ? 'staví stezku' : `pracují: ${jobInfo(u.work).name.toLowerCase()}`}, ještě ${u.workLeft} ${turnsWord(u.workLeft)}${u.roadTo ? ', pak dál' : ''}`, false]
    if (u.roadTo) return ['staví stezku na dálku', false]
    if (u.todo === 'found') return ['jde založit město', false]
    if (u.tradeTo !== undefined) return [`jde založit obchodní stezku${cityNameOf(s, u.tradeTo)}`, false]
    if (u.todo) return [`jde za prací: ${u.todo === 'road' ? 'cesta' : jobInfo(u.todo).name.toLowerCase()}`, false]
    if (u.goto) { const c = cityAt(s, u.goto[0], u.goto[1]); return [`na cestě${c ? ` do města ${c.name}` : ''}${u.way.length ? ` (+${u.way.length} body)` : ''}`, false] }
    if (u.fortified) { const c = cityAt(s, u.x, u.y); return [u.heal ? `léčí se (${u.hp} životů)` : c ? `posádka: ${c.name}` : u.fortWait ? 'opevňuje se' : 'opevněna', false] }
    if (u.sleep) return ['spí', false]
    if (u.skip) return ['tento tah přeskočena', false]
    if (u.moves <= 0) return ['bez pohybu', false]
    return ['čeká na rozkaz', true]
  }

  /** Stav jednotky pro Přehled: ikona a nejvýš krátké číslo či slovo; celé znění je v bublině. */
  private unitState(u: Unit): [string, string] {
    if (u.auto) return [u.type === 'worker' ? 'work' : 'move', 'auto']
    if (u.work) return [u.work === 'road' ? 'road' : 'work', `${u.workLeft}${NB}t.`]
    if (u.roadTo) return ['roadto', '']
    if (u.todo === 'found') return ['flag', '']
    if (u.tradeTo !== undefined) return ['trade', '']
    if (u.todo) return ['work', '']
    if (u.goto) return ['move', '']
    if (u.fortified) return [u.heal ? 'hp' : 'shield', '']
    if (u.sleep) return ['sleep', '']
    if (u.skip) return ['skip', '']
    if (u.moves <= 0) return ['check', '']
    return ['warn', 'čeká']
  }

  private renderOverview(): void {
    const on = this.overviewOn
    this.overview.classList.toggle('hidden', !on)
    this.root.classList.toggle('with-overview', on)
    if (!on) return
    const s = this.s
    const scroll = this.overview.querySelector('.inner')?.scrollTop ?? 0
    // Suroviny: jen ikona a „využito / na území“; co čeká na vylepšení, je zlaté a klik ukáže pole na mapě.
    const res = resourceReport(s, this.my).filter(r => r.known && (r.improved.length + r.raw.length > 0 || r.bought)).map(r => {
      const def = RESOURCES[r.res], n = r.improved.length + r.raw.length
      const first = r.raw[0] ?? r.improved[0] ?? -1
      const imp = def.improvement === 'mine' ? 'lom' : def.improvement === 'pasture' ? 'ohrada' : 'farma'
      const lines = [n ? `Využíváte ${r.improved.length} z${NB}${n} na území.` : 'Na území ji nemáte.']
      if (r.raw.length) lines.push(`Chybí ${imp}: ${r.raw.length}×.`)
      if (def.strategic && r.cap > 0) lines.push(`Jednotek ${r.used}${NB}/${NB}${r.cap}.`)
      if (r.bought) lines.push('Jeden zdroj kupujete.')
      if (first >= 0) lines.push('Kliknutím ukážete pole na mapě.')
      return `<span class="rc${r.raw.length ? ' raw' : ''}" ${first >= 0 ? `data-a="ov-tile" data-v="${first}"` : ''}${tip(`${def.name}${def.strategic ? ' – strategická surovina' : ''}|${lines.join('\n')}`)}><i class="resic" style="background-image:url(${UI}r_${r.res}.png)"></i>${n ? `${r.improved.length}/${n}` : 'kup.'}${r.raw.length ? '<b>!</b>' : ''}</span>`
    }).join('')
    const cities = citiesOf(s, this.my).map(c => {
      const y = cityYields(s, c)
      const need = growthNeed(s, c)
      const bite = Math.min(swanAppetite(s, c), Math.max(0, Math.floor(c.food + y.foodNet)))
      const grow = y.foodNet - bite > 0 ? `Růst za ${Math.ceil((need - c.food) / (y.foodNet - bite))}${NB}t.` : bite ? 'Jídlo žere labuť.' : y.foodNet < 0 ? 'Hladoví.' : 'Neroste.'
      const hurt = c.hp < cityMaxHp(c)
      let st = `<span class="st idle">${ic('warn', 's')}nestaví</span>`, what = 'Nic nestaví – výroba se mění na žaludy.'
      if (c.build?.kind === 'project') { st = `<span class="st">${esc(this.projectGain(c.build, y.prod).replace(' za tah', ''))}</span>`; what = `${itemName(c.build, this.me.nation)}: ${this.projectGain(c.build, y.prod)}.` }
      else if (c.build) {
        const t = Math.max(1, Math.ceil((itemCost(c.build, this.me, c) - c.prod) / Math.max(1, y.prod)))
        st = `<span class="st">${t}${NB}t.</span>`
        what = `Staví: ${itemName(c.build, this.me.nation)}, ${t}${NB}${turnsWord(t)}.${c.queue.length ? `\nPak: ${c.queue.map(q => itemName(q, this.me.nation)).join(', ')}.` : ''}`
      }
      return `<div class="ov" data-a="ov-city" data-v="${c.id}"${tip(`${c.name}|${what}\n${grow}${hurt ? `\nObránci ${c.hp}${NB}/${NB}${cityMaxHp(c)}.` : ''}\nKliknutím město otevřete.`)}>${c.build ? `<img src="${this.itemIcon(c.build, this.my)}" alt="">` : `<img src="${UI}ic_prod.png" alt="" style="opacity:.4">`}<b class="nm">${c.capital ? '★ ' : ''}${esc(c.name)}</b><span class="xs">${ic('pop', 's')}${c.pop}${y.foodNet - bite < 0 ? `<span class="bad">${ic('food', 's')}!</span>` : ''}${hurt ? `<span class="bad">${ic('hp', 's')}${c.hp}</span>` : ''}</span>${st}</div>`
    }).join('')
    const mine = unitsOf(s, this.my)
    const row = (u: Unit) => {
      const [doing, idle] = this.unitDoing(u)
      const [icon, word] = this.unitState(u)
      const emb = isEmbarked(s, u)
      const up = upgradeTarget(s, u)
      return `<div class="ov ${u.id === this.app.selUnit ? 'sel' : ''}" data-a="ov-unit" data-v="${u.id}"${tip(`${UNITS[u.type].name}|${doing.charAt(0).toUpperCase()}${doing.slice(1)}.\nŽivoty ${u.hp} · pohyb ${mv(u.moves)}${emb ? ' · na moři' : ''}\nKliknutím jednotku vyberete.`)}><img src="${emb ? unitIconUrl('boat', this.me.nation) : this.unitIcon(u.type, this.my)}" alt=""><b class="nm">${UNITS[u.type].name}</b><span class="xs">${this.rankMark(u)}${pendingPromos(u) > 0 ? `<img class="mk" src="${UI}mk_promo.png" alt=""${tip('Čeká na povýšení')}>` : ''}${up ? `<img class="mk${upgradeBlock(s, u) ? ' dim' : ''}" src="${UI}mk_up.png" alt=""${tip(`Lze přezbrojit: ${UNITS[up].name}${upgradeBlock(s, u) ? `|Teď ne: ${upgradeBlock(s, u)}` : ''}`)}>` : ''}${u.hp < 100 ? `<span class="${u.hp < 40 ? 'bad' : 'hurt'}">${ic('hp', 's')}${u.hp}</span>` : ''}</span><span class="st${idle ? ' idle' : ''}">${ic(icon, 's')}${word}</span></div>`
    }
    const civ = mine.filter(u => isCivilian(u)), mil = mine.filter(u => !isCivilian(u))
    const wait = (us: Unit[]) => { const n = us.filter(u => this.unitDoing(u)[1]).length; return n ? `<small class="idle"${tip(`Na rozkaz čeká: ${n}`)}>${ic('warn', 's')}${n}</small>` : '' }
    const nCities = citiesOf(s, this.my).length
    this.overview.innerHTML = worldHtml(`<div class="ovres">${res || '<small>Zatím žádné suroviny.</small>'}<button class="x" data-a="overview"${tip('Zavřít přehled (L)')}>✕</button></div><div class="inner">
      <h4>Města (${nCities})</h4>${cities || '<div class="sub">Zatím žádné.</div>'}
      ${mil.length ? `<h4>Vojsko (${mil.length})${wait(mil)}</h4>${mil.map(row).join('')}` : ''}
      ${civ.length ? `<h4>Civilní (${civ.length})${wait(civ)}</h4>${civ.map(row).join('')}` : ''}
      ${routeSlots(s, this.my) ? `<h4>${esc('Obchodní stezky')} (${routesOf(s, this.my).length}${NB}/${NB}${routeSlots(s, this.my)})</h4>${routesOf(s, this.my).map(r => {
        const a = s.cities.find(c => c.id === r.from), b = s.cities.find(c => c.id === r.to), y = routeYield(s, r)
        return `<div class="ov" data-a="ov-tile" data-v="${r.path[Math.floor(r.path.length / 2)]}"${tip(`Obchodní stezka ${a?.name} – ${b?.name}|${y.parts.map(([n, v]) => `${n}: +${v}`).join('\n')}${y.idle ? `\n${y.idle}.` : ''}\nKliknutím ji ukážete na mapě. Nepřítel, který se postaví na její trasu, ji může přepadnout.`)}><img src="${UI}ic_trade.png" alt=""><b class="nm">${esc(a?.name ?? '?')} – ${esc(b?.name ?? '?')}</b><span class="st${y.idle ? ' idle' : ''}">${y.idle ? `${ic('warn', 's')}stojí` : `${ic('gold', 's')}+${y.gold}${y.goods ? ` ${ic(STATE_KINDS[y.goods[0]].icon, 's')}+${y.goods[1]}` : ''}`}</span><button class="btn small danger" data-a="route-cancel" data-v="${r.from}:${r.to}"${tip('Zrušit stezku|Uvolní místo pro jinou, výnosnější stezku. Krosnář se nevrátí.')}>✕</button></div>`
      }).join('')}` : ''}</div>`)
    const inner = this.overview.querySelector('.inner')
    if (inner) inner.scrollTop = scroll
  }

  private tipOpen = false
  private tipSeen = ''

  /** Výuková mise: zapíše právě splněné lekce a ukáže tu, která je na řadě. Vrací, jestli výuka ještě běží. */
  private renderLesson(): boolean {
    for (const el of this.root.querySelectorAll('.lesson-point')) el.classList.remove('lesson-point')
    this.tip.classList.remove('lesson')
    this.arrowAt = null
    const got = lessonsDone(this.s, this.my).filter(l => this.app.cmd({ t: 'tip', id: `lesson:${l.id}` }).ok)
    if (got.length) { sfx('quest'); this.toast(`Splněno: ${got.map(l => l.title).join(', ')}.`) }
    const now = lessonNow(this.s, this.my)
    if (!now) { this.placeArrow(); return false }
    const { n, lesson } = now, last = n === LESSONS.length - 1
    this.tip.className = 'panel lesson'
    this.tip.innerHTML = worldHtml(`<div class="row"><img src="${UI}em_${this.me.nation}.png" alt=""><div><small>Výuka · krok ${n + 1} z${NB}${LESSONS.length}</small><h4>${esc(lesson.title)}</h4><p>${esc(lesson.text)}</p><p class="why">${esc(lesson.why)}</p>
      <div style="display:flex;gap:6px;justify-content:flex-end"><button class="btn small" data-a="tip-ok" data-v="lesson:${lesson.id}"${last || lesson.info ? '' : tip('Přeskočit krok|Krok se odškrtne i bez splnění a výuka pokračuje dalším.')}>${last ? 'Dokončit výuku' : lesson.info ? 'Rozumím, dál' : 'Přeskočit'}</button></div></div></div>`)
    // První selektor, který je na obrazovce: třeba číslo v panelu města, a dokud je panel zavřený, město na mapě.
    for (const sel of lesson.point?.split(' || ') ?? []) { this.arrowAt = this.root.querySelector(sel); if (this.arrowAt) break }
    this.arrowAt?.classList.add('lesson-point')
    this.placeArrow()
    return true
  }

  /** Postaví šipku výuky k prvku, o kterém lekce mluví: pod prvek v horní půlce obrazovky, jinak nad něj. */
  private placeArrow(): void {
    const el = this.arrowAt, r = el?.isConnected ? el.getBoundingClientRect() : null
    this.arrow.classList.toggle('hidden', !r || !r.width || !this.modal.classList.contains('hidden'))
    if (!r) return
    const up = r.top < window.innerHeight / 2, o = this.root.getBoundingClientRect()
    this.arrow.classList.toggle('up', up)
    this.arrow.style.left = `${r.left + r.width / 2 - o.left}px`
    this.arrow.style.top = `${(up ? r.bottom + 8 : r.top - 8) - o.top}px`
  }

  private renderTip(): void {
    if (this.renderLesson()) return
    const t = this.app.city ? null : this.nextTip()
    if (!t) { this.tip.classList.add('hidden'); return }
    this.tip.classList.remove('hidden')
    // Nová rada se v prvních tazích rozbalí sama, později jen zabliká jako štítek.
    if (t.id !== this.tipSeen) { this.tipSeen = t.id; this.tipOpen = this.s.turn <= 2 }
    this.tip.classList.toggle('mini', !this.tipOpen)
    if (!this.tipOpen) {
      this.tip.innerHTML = worldHtml(`<button class="pill" data-a="tip-open"${tip('Rádce|Kliknutím radu rozbalíte.')}><img src="${UI}em_${this.me.nation}.png" alt="">Rada: ${esc(t.title)}</button>`)
      return
    }
    this.tip.innerHTML = worldHtml(`<button class="x" data-a="tip-open"${tip('Sbalit')}>–</button><div class="row"><img src="${UI}em_${this.me.nation}.png" alt=""><div><h4>Rádce: ${esc(t.title)}</h4><p>${esc(t.text)}</p>
      <div style="display:flex;gap:6px;justify-content:flex-end"><button class="btn small" data-a="tip-off" data-tip="Vypnout rady">Bez rad</button><button class="btn small" data-a="tip-ok" data-v="${t.id}">Rozumím</button></div></div></div>`)
  }

  // ------------------------------------------------------------ popisky na mapě

  cameraMoved(): void { this.positionLabels(false); this.drawMini(false); this.placeArrow() }

  /** Vybraná jednotka dostala ránu: číslo i pruh zdraví v jejím panelu se upraví hned. */
  unitHit(hp: number): void {
    const num = this.unitPanel.querySelector<HTMLElement>('.stats .hpnum')
    const bar = this.unitPanel.querySelector<HTMLElement>('.bar.hp')
    if (num) num.textContent = String(hp)
    if (bar) { bar.classList.toggle('low', hp < 40); const i = bar.querySelector<HTMLElement>('i'); if (i) i.style.width = `${hp}%` }
  }

  /** Sídlo dostalo ránu: pruhy životů a palisád na štítku se upraví hned, ne až po skončení animací. */
  cityHit(x: number, y: number, hp: number, walls: number): void {
    const c = this.s.cities.find(o => o.x === x && o.y === y)
    const el = c && this.cityLabels.get(c.id)
    if (!c || !el) return
    const wm = wallMax(c)
    el.querySelectorAll('.hpb').forEach(b => b.remove())
    el.insertAdjacentHTML('beforeend', `${wm ? `<div class="hpb wall"><i style="width:${100 * walls / wm}%"></i></div>` : ''}<div class="hpb${wm ? ' two' : ''}"><i style="width:${100 * hp / cityMaxHp(c)}%"></i></div>`)
    // Příští překreslení štítku vyjde ze stavu hry.
    el.dataset.html = ''
    el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit')
  }

  private tradeMemo: { key: string; tags: Map<number, string> | null } = { key: '', tags: null }
  /**
   * Štítky obchodu u jmenovek sídel: v mapě obchodu, nebo když je vybraný krosnář. U cíle běžící stezky její výnos,
   * u sídla, kam by stezka šla zavést, zeleně to, co by vynesla (z nejvýhodnějšího vlastního sídla, u krosnáře z jeho).
   */
  private tradeTags(): Map<number, string> | null {
    const s = this.s, sel = s.units.find(u => u.id === this.app.selUnit && u.type === 'trader' && u.owner === this.my)
    if (!sel) return null
    const key = `${s.turn}:${s.routes.map(r => `${r.owner}.${r.from}.${r.to}.${r.down ?? 0}`).join(',')}:${s.cities.length}:${sel?.id ?? -1}:${sel?.origin ?? -1}:${this.me.techs.length}`
    if (this.tradeMemo.key === key) return this.tradeMemo.tags
    const tags = new Map<number, string>()
    const goods = (y: { gold: number; goods?: [string, number] }) => `${ic('gold', 's')}+${y.gold}${y.goods ? `${ic(STATE_KINDS[y.goods[0] as keyof typeof STATE_KINDS].icon, 's')}+${y.goods[1]}` : ''}`
    const name = (id: number) => s.cities.find(c => c.id === id)?.name ?? '?'
    // Běžící stezky: moje u cíle, cizí u mého sídla, do kterého vedou.
    for (const r of s.routes) {
      const y = routeYield(s, r), to = s.cities.find(c => c.id === r.to)
      if (r.owner === this.my) tags.set(r.to, (tags.get(r.to) ?? '') + `<u class="trade${y.idle ? ' idle' : ''}"${tip(`Obchodní stezka ${name(r.from)} – ${name(r.to)}|${y.idle ? `${y.idle}.` : `${y.parts.map(([n, v]) => `${n}: +${v}`).join('\n')}\nCelkem ${yieldText(y)} za tah.`}`)}>${y.idle ? `${ic('warn', 's')}stojí` : goods(y)}</u>`)
      else if (to?.owner === this.my && y.partner) tags.set(r.to, (tags.get(r.to) ?? '') + `<u class="trade"${tip(`Cizí obchodní stezka do sídla ${name(r.to)}|${NATIONS[s.players[r.owner].nation].name} sem vedou stezku: dostáváte +${y.partner} žaludy za tah.`)}>${ic('gold', 's')}+${y.partner}</u>`)
    }
    // Kam by šla zavést další: jen když je volné místo, nebo jde krosnář.
    if (sel || routeFree(s, this.my) > 0) {
      const best = new Map<number, { home: City; y: ReturnType<typeof routeValue> }>()
      for (const home of sel ? [traderHome(s, sel)].filter((c): c is City => !!c) : citiesOf(s, this.my)) for (const t of cityTradeTargets(s, this.my, home)) {
        const y = routeValue(s, this.my, home, t.city, routePath(s, this.my, home, t.city)!), b = best.get(t.city.id)
        if (!b || y.gold + (y.goods?.[1] ?? 0) > b.y.gold + (b.y.goods?.[1] ?? 0)) best.set(t.city.id, { home, y })
      }
      for (const [id, { home, y }] of best) tags.set(id, (tags.get(id) ?? '') + `<u class="trade cand"${tip(`Sem by stezka šla zavést|Ze sídla ${home.name}: ${yieldText(y)} za tah.\n${y.parts.map(([n, v]) => `${n}: +${v}`).join('\n')}${sel ? '\nKliknutím na sídlo sem krosnáře pošlete.' : '\nPostavte krosnáře a pošlete ho sem.'}`)}>${goods(y)}</u>`)
    }
    this.tradeMemo = { key, tags }
    return tags
  }

  private renderLabels(): void {
    const s = this.s
    const seen = new Set<number>()
    const trade = this.tradeTags()
    for (const c of s.cities) {
      if (!this.me.explored[idx(s, c.x, c.y)]) continue
      seen.add(c.id)
      let el = this.cityLabels.get(c.id)
      if (!el) { el = h('div', { class: 'citylabel', 'data-a': 'citylabel', 'data-v': String(c.id) }); this.labels.append(el); this.cityLabels.set(c.id, el) }
      // Podrobený kmen nese barvu svého pána.
      const n = NATIONS[stateLord(c) >= 0 ? s.players[stateLord(c)].nation : c.state || (c.throne && c.owner === barbId(s)) ? 'free' : s.players[c.owner].nation]
      el.style.setProperty('--c', n.css)
      const vis = this.me.visible[idx(s, c.x, c.y)]
      let extra = ''
      if (c.owner === this.my) {
        if (c.build?.kind === 'project') extra = `<em>${esc(itemName(c.build, this.me.nation))}</em>`
        else if (c.build) { const y = cityYields(s, c); const t = Math.max(1, Math.ceil((itemCost(c.build, this.me, c) - c.prod) / Math.max(1, y.prod))); extra = `<em>${esc(itemName(c.build, this.me.nation))} · ${t} t.${c.queue.length ? ` → ${esc(itemName(c.queue[0], this.me.nation))}${c.queue.length > 1 ? '…' : ''}` : ''}</em>`; el.dataset.tip = typo(worldText(`${c.name}|Staví: ${itemName(c.build, this.me.nation)}, hotovo za ${t} ${turnsWord(t)}.${c.queue.length ? `\nVe frontě potom: ${c.queue.map(q => itemName(q, this.me.nation)).join(', ')}.` : '\nFronta je prázdná.'}\nKliknutím otevřete město.`)) }
        else { extra = `<em style="color:var(--gold)">nečinné!</em>`; el.dataset.tip = typo(worldText(`${c.name}|Město nic nestaví, výroba se mění na žaludy.\nKliknutím otevřete město a vyberete stavbu.`)) }
      }
      if (c.fallen?.by === this.my) {
        extra = `<em style="color:var(--gold)">co s ním?</em>`
        el.dataset.tip = typo(worldText(`${c.name}|Právě dobytý svobodný kmen. Kliknutím rozhodnete: připojit, nebo podrobit.\nBez rozhodnutí se na konci tahu připojí.`))
      }
      if (isState(c)) {
        // Svobodný kmen: zaměření, body vztahu a stupeň; kliknutím se otevře jeho okno.
        const st = c.state, lv = stateLevel(s, c, this.my), foe = stateHostile(s, c, this.my)
        const lord = stateLord(c)
        extra = `<em>${ic(STATE_KINDS[st.kind].icon, 's')}${lord === this.my ? '<span style="color:var(--gold);padding:0">poddaný</span>' : lord >= 0 ? 'podrobený' : foe ? '<span style="color:var(--bad);padding:0">nepřátelský</span>' : `${st.rel[this.my] ?? 0}${lv === 2 ? ' · spojenec' : lv === 1 ? ' · přítel' : ''}`}</em>`
        el.dataset.tip = typo(worldText(`Svobodný kmen ${c.name} (${STATE_KINDS[st.kind].name})|${this.stateStanding(c)}\nKliknutím otevřete podrobnosti a úkol.`))
      }
      // Město na stropu obyvatel: výrazná značka, dokud se potřebná stavba aspoň nestaví.
      let capped = ''
      if (c.owner === this.my && !isState(c) && c.pop >= popCap(s, c)) {
        const need: BuildingId = c.buildings.includes('aqueduct') ? 'sewer' : 'aqueduct'
        const needName = buildingName(need, this.me.nation)
        const coming = [c.build, ...c.queue].some(q => q?.kind === 'building' && q.id === need)
        const can = availableBuilds(s, c).some(q => q.kind === 'building' && q.id === need)
        capped = `<u class="${coming ? 'soon' : 'stop'}">${coming ? 'poroste' : 'neroste'}</u>`
        el.dataset.tip = typo(worldText(`${c.name} dál neporoste|S ${c.pop} obyvateli narazilo na strop. Potřebuje stavbu ${needName}${coming ? ', která už je ve výrobě nebo ve frontě.' : can ? '. Kliknutím otevřete město a zařadíte ji.' : ` – nejdřív vyzkoumejte technologii ${TECHS[BUILDINGS[need].tech!].name}.`}`))
      }
      // Úbytek obyvatel: po hladu, vyplenění či zásahu zůstane u jmenovky do konce příštího tahu; hrozící hlad se hlásí předem.
      if (c.owner === this.my && !isState(c)) {
        const sh = c.shrunk && s.turn - c.shrunk.t <= 1 ? c.shrunk : null
        const y = cityYields(s, c)
        const left = y.foodNet < 0 && c.pop > 1 && !(isWinter(s) && c.buildings.includes('pantry')) ? Math.floor(c.food / -y.foodNet) + 1 : 0
        if (sh && sh.why !== 'settler') {
          const why = sh.why === 'hunger' ? 'hlad' : sh.why === 'raid' ? 'vyplenili krysáci' : 'zásah žaludem'
          capped = `<u class="stop">▼ −${sh.n} ${why}</u>` + capped
          el.dataset.tip = typo(worldText(`${c.name} přišlo o obyvatele|${sh.why === 'hunger' ? `Zásoba jídla klesla pod nulu a jeden obyvatel odešel.${left ? ` Jídla je pořád málo (${y.foodNet} za tah): za ${left} t. odejde další.` : ''}\nPomůže obsadit pole s jídlem (zaměření Jídlo), záhon nebo sýpka.` : sh.why === 'raid' ? 'Krysáci město vyplenili: odnesli žaludy, pobořili palisády a jeden obyvatel uprchl.\nPomůže posádka ve městě a palisády.' : 'Město zasáhl obří žalud.'}`))
        } else if (sh) {
          capped = `<u class="soon"${tip(`${c.name}|Jeden obyvatel odešel se stěhovavými.`)}>−1</u>` + capped
        } else if (left && left <= 3) {
          capped = `<u class="stop">hlad ${left} t.</u>` + capped
          el.dataset.tip = typo(worldText(`${c.name} hladoví|Město sní o ${-y.foodNet} jídla za tah víc, než sklidí, a zásoba je ${c.food}. Za ${left} t. přijde o obyvatele.\nKliknutím otevřete město: obsaďte pole s jídlem (zaměření Jídlo), postavte záhon nebo sýpku.`))
        }
      }
      // Nepřátelské vojsko na dohled do dvou polí od vlastního sídla.
      let foeTag = ''
      if (c.owner === this.my && !isState(c)) {
        const foes = s.units.filter(u => u.owner !== this.my && !isCivilian(u) && atWar(s, this.my, u.owner) && hexDist(u.x, u.y, c.x, c.y) <= 2 && this.me.visible[idx(s, u.x, u.y)]).length
        if (foes) {
          foeTag = `<u class="foe"${tip(`${c.name}: nepřítel u bran|Do dvou polí od sídla ${foes === 1 ? 'stojí nepřátelská jednotka' : `stojí nepřátelské jednotky (${foes})`}.${militaryAt(s, c.x, c.y) ? '' : ' Sídlo nemá posádku.'}`)}>${ic('war', 's')}${foes}</u>`
        }
      }
      const tradeTag = trade?.get(c.id) ?? ''
      el.classList.toggle('capped', capped.includes('"stop"'))
      const maxHp = cityMaxHp(c), wm = wallMax(c), wn = cityWalls(c)
      // Jeden řádek: stav (strop, hlad, nepřítel) jsou krátké štítky za výrobou, celá věta je v bublině. Druhý řádek zakrýval jednotku pod sídlem.
      const html = `<div class="r1"><b>${vis || c.owner === this.my ? c.pop : '?'}</b><span>${c.capital ? '★ ' : ''}${esc(c.name)}</span>${extra}${capped}${foeTag}${tradeTag}</div>${vis && wm && (c.hp < maxHp || wn < wm) ? `<div class="hpb wall"><i style="width:${100 * wn / wm}%"></i></div>` : ''}${vis && (c.hp < maxHp || wn < wm) ? `<div class="hpb${wm ? ' two' : ''}"><i style="width:${100 * c.hp / maxHp}%"></i></div>` : ''}`
      if (el.dataset.html !== html) { el.innerHTML = worldHtml(html); el.dataset.html = html }
    }
    for (const [id, el] of this.cityLabels) if (!seen.has(id)) { el.remove(); this.cityLabels.delete(id) }
    // Odpočet u krysích brlohů, ze kterých se stane svobodný kmen.
    const camps = new Set<number>()
    for (let i = 0; i < s.tiles.length; i++) {
      if (s.tiles[i].special !== 'camp' || !this.me.explored[i]) continue
      const left = campOutlook(s, i)
      if (left === null) continue
      camps.add(i)
      let el = this.campLabels.get(i)
      if (!el) { el = h('div', { class: 'camplabel' }); this.labels.append(el); this.campLabels.set(i, el) }
      const html = `${ic('turn', 's')}${left}`
      if (el.dataset.html !== html) { el.innerHTML = worldHtml(html); el.dataset.html = html; el.dataset.tip = typo(worldText(`Krysí brloh|Za ${left} ${turnsWord(left)} se tu krysáci usadí a vznikne svobodný kmen. Kdo brloh do té doby vypálí, získá kořist, ale kmen tu nevznikne.`)) }
    }
    for (const [i, el] of this.campLabels) if (!camps.has(i)) { el.remove(); this.campLabels.delete(i) }
    this.positionLabels()
  }

  /** `scan` = znovu zjistit, kde u sídel stojí jednotky; při posunu záběru se to nemění a stačí jen přepočítat polohu. */
  private positionLabels(scan = true): void {
    const s = this.s
    const sc = this.app.scene
    for (const [id, el] of this.cityLabels) {
      const c = s.cities.find(o => o.id === id)
      if (!c) continue
      const [wx, wy] = hexCenter(c.x, c.y)
      const near = (dy: number): boolean => s.units.some(u => u.y === c.y + dy && sc.showsUnit(u.id) && Math.abs(hexCenter(u.x, u.y)[0] - wx) < 20)
      // Jmenovka sedí nad sídlem, spodní hranou u jeho střechy: zakryje nanejvýš nohy figurek o řadu výš, nikdy tváře
      // (pod sídlem by ležela přes hlavy figurek v řadě pod ním). Nad figurkou o řadu výš zprůsvitní.
      if (scan) el.dataset.below = near(-1) ? '1' : ''
      const [x, y] = sc.worldToScreen(wx, wy, -13)
      el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(y)}px`
      el.style.transform = 'translate(-50%, -100%)'
      el.style.opacity = el.dataset.below ? '0.7' : ''
      el.style.fontSize = sc.zoom <= 1 ? '12px' : sc.zoom === 2 ? '14px' : '16px'
    }
    for (const [i, el] of this.campLabels) {
      const [wx, wy] = hexCenter(i % s.W, (i / s.W) | 0)
      const [x, y] = sc.worldToScreen(wx, wy, -15)
      el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(y)}px`
      el.style.fontSize = sc.zoom <= 1 ? '11px' : sc.zoom === 2 ? '13px' : '15px'
    }
  }

  floater(wx: number, wy: number, text: string, color: string): void {
    const [x, y] = this.app.scene.worldToScreen(wx, wy)
    const el = h('div', { class: 'floater', style: `left:${x}px;top:${y}px;color:${color}` }, text)
    this.labels.append(el)
    window.setTimeout(() => el.remove(), 950)
  }

  // ------------------------------------------------------------ informace o poli

  hover(x: number, y: number): void {
    this.hoverXY = [x, y]
    if (this.toastTimer) return
    const s = this.s
    if (x < 0 || !this.app.inGame || this.modalOpen) { this.tileInfo.classList.add('hidden'); return }
    const i = idx(s, x, y)
    if (!this.me.explored[i]) { this.tileInfo.classList.remove('hidden'); this.tileInfo.innerHTML = worldHtml('Neprozkoumané území' + (this.app.unit && this.app.hoverEta >= 0 ? '<br><span class="eta">Klikněte a jednotka tam vyrazí na průzkum</span>' : '')); return }
    const t = s.tiles[i]
    const parts: string[] = [TERRAIN[t.t].name + (t.forest ? ', les' : '')]
    if (t.special === 'ruins') parts.push('<b style="color:var(--gold)">Trosky lidské vsi</b>')
    if (t.special === 'hut') parts.push('<b style="color:var(--good)">Poustevna</b> (první, kdo vstoupí, dostane dar)')
    if (t.special === 'camp') { const left = campOutlook(s, i); parts.push(`<b style="color:var(--bad)">Krysí brloh</b>${left === null ? '' : ` (za ${left}${NB}${turnsWord(left)} svobodný kmen)`}`)
      // Co brloh vyrábí, je vidět jen na dohled.
      if (t.make && this.me.visible[i]) { const w = lairWork(s, i), n = Math.max(1, Math.ceil((UNITS[t.make].cost - (t.made ?? 0)) / w.rate)); parts.push(`vyrábí: ${UNITS[t.make].name}, ${w.room ? `hotovo za ${n}${NB}${turnsWord(n)}` : 'výroba stojí'}`) }
    }
    if (t.res && resourceVisible(this.me, t.res)) parts.push(`<b>${RESOURCES[t.res].name}</b>`)
    const strat = t.res && resourceVisible(this.me, t.res) && RESOURCES[t.res].strategic ? t.res : null
    if (t.imp) parts.push(IMPROVEMENTS[t.imp].name)
    { const o0 = oakAt(s, i), o = o0 && oakKnown(o0, this.my) ? o0 : undefined, q = slingAt(s, i), who = (pid: number) => (pid === this.my ? 'váš' : NATIONS[s.players[pid].nation].name)
      if (o) parts.push(`<b style="color:var(--gold)">Starý dub</b> (${esc(who(o.owner))}, ${esc(oakStageName(o).toLowerCase())}${oakGrown(o) ? '' : `, dospěje asi za ${oakLeft(s, o)}${NB}t.`})`)
      if (q) parts.push(`<b>Velký žaludový prak</b> (${esc(who(q.owner))}${q.owner === this.my ? (q.ready > s.turn ? `, nabíjí se ${q.ready - s.turn}${NB}t.` : ', nabitý') : ''})`)
      if (isWild(s, t)) parts.push(`<b style="color:var(--bad)">zdivočelý hvozd</b> (ještě ${t.wild! - s.turn + 1}${NB}t.: nejde obdělávat, vstup stojí celý pohyb)`) }
    if (t.road) parts.push('cesta')
    if (t.job && t.jobLeft) parts.push(`rozdělaná práce (${jobInfo(t.job).name.toLowerCase()}, ${t.jobLeft > 1 && t.jobLeft < 5 ? 'zbývají' : 'zbývá'} ${t.jobLeft}${NB}${turnsWord(t.jobLeft)})`)
    if (t.river && TERRAIN[t.t].land) parts.push('řeka')
    const yl = tileYield(s, i, this.my)
    const ys = [yl.food ? `${ic('food', 's')}${yl.food}` : '', yl.prod ? `${ic('prod', 's')}${yl.prod}` : '', yl.gold ? `${ic('gold', 's')}${yl.gold}` : ''].filter(Boolean).join(' ')
    let html = parts.join(' · ') + (ys ? ` &nbsp; ${ys}` : '')
    const mc = t.t === 'mountain' ? 'neprůchodné' : isIce(s, t) ? 'led: pochozí, plavidla v něm stojí' : isWater(t) ? (hasTech(this.me, t.t === 'coast' ? 'sailing' : 'navigation') ? 'splavné' : t.t === 'coast' ? 'voda (vyžaduje Vorařství)' : 'voda (vyžaduje Hvězdnou plavbu)') : ''
    if (mc) html += ` · ${mc}`
    if (t.owner === barbId(s)) html += ` · <span style="color:${NATIONS.free.css}">svobodný kmen</span>`
    else if (t.owner >= 0) html += ` · <span style="color:${NATIONS[s.players[t.owner].nation].css}">${NATIONS[s.players[t.owner].nation].name}</span>`
    if (this.me.visible[i]) {
      const c = cityAt(s, x, y)
      if (isState(c)) html += `<br>${ic(STATE_KINDS[c.state.kind].icon, 's')}${esc(`Svobodný kmen (${STATE_KINDS[c.state.kind].name}) – ${this.stateStanding(c)}`)}`
      if (c) html += `<br>${ic('shield', 's')}Město ${esc(c.name)} – obrana ${Math.round(cityStrength(s, c))}${garrisonNote(s, c)}, obránci ${c.hp}${NB}/${NB}${cityMaxHp(c)}${wallMax(c) ? `, palisády ${cityWalls(c)}${NB}/${NB}${wallMax(c)}` : ''}${besieged(s, c) ? ' · v obležení' : ''}`
      {
        // Div hvozdu nebo jeho staveniště: čí je a co dělá.
        const m = marvelAt(s, i), site = m ? undefined : siteAt(s, i)
        const whose = (pid: number) => pid < 0 ? 'nikomu nepatří' : pid === this.my ? 'váš' : pid === barbId(s) ? 'drží ho svobodný kmen' : `patří rodu ${NATIONS[s.players[pid].nation].name}`
        if (m) html += `<br>${ic('marvel', 's')}${esc(`Div hvozdu: ${BUILDINGS[m.id].name} (${whose(t.owner)}${m.ruin ? ', vypleněný – neplatí, dokud ho hrabáči neopraví' : ''}). ${BUILDINGS[m.id].desc.replace(/\s*Místo:.*$/, '')}`)}`
        else if (site) html += `<br>${ic('marvel', 's')}${esc(`Staveniště divu: ${BUILDINGS[site.id].name} (staví ${site.city.name}${site.current ? '' : ', čeká ve frontě'}). Nepřítel ho může rozbořit.`)}`
      }
      for (const u of unitsAt(s, x, y)) {
        // Lišku v záloze neprozradí ani popis pole.
        if (!this.app.scene.unitVisible(u)) continue
        const d = UNITS[u.type], role = d.thief ? null : roleOf(u.type)
        const own = u.owner === 0 ? '' : d.thief ? ` <span style="color:${NATIONS.free.css}">(havěť, ${u.loot ? `ukradla ${u.loot}${NB}žaludů` : 'zatím nic neukradla'})</span>` : ` <span style="color:${NATIONS[s.players[u.owner].nation].css}">(${NATIONS[s.players[u.owner].nation].name})</span>`
        html += `<br>${esc(kinUnitName(s.players[u.owner].nation, u.type))}${own} ${ic('hp', 's')}${u.hp}${d.str ? ` ${ic('str', 's')}${Math.round(unitStrength(s, u, { defending: true }) * 10) / 10}` : ''}${d.ranged ? ` ${ic('rng', 's')}${unitStats(s.players[u.owner], u.type).ranged} na${NB}${d.range}${NB}pole` : ''} ${ic('move', 's')}${mv(maxMoves(s, u))}${role ? ` · ${esc(roleName(role).toLowerCase())}` : ''}${u.fortified ? (u.fortWait ? ' · opevňuje se' : ' · opevněn') : ''}`
      }
      const sel = this.app.unit
      if (sel) {
        const pv = previewAttack(s, sel, x, y) ?? this.app.chargePreview(x, y)
        if (pv) {
          // Výpočet: síla proti síle, očekávaná škoda s rozptylem a kolik životů komu zbude.
          const n1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',')
          const span = (v: number) => `${Math.max(1, Math.round(v * (1 - DAMAGE_SPREAD)))} až ${Math.round(v * (1 + DAMAGE_SPREAD))}`
          const of = (hp: number) => `${hp === 100 ? 'ze' : 'z'}${NB}${hp}`
          const fate = (dmg: number, hp: number, sure: string, maybe: string) => dmg * (1 - DAMAGE_SPREAD) >= hp ? ` (${sure})` : dmg * (1 + DAMAGE_SPREAD) >= hp ? ` (${maybe})` : `, zbude asi${NB}${Math.max(1, hp - dmg)}`
          const foe = pv.city
            ? `${pv.dmgWall ? `palisády −${pv.dmgWall}${pv.dmgDef ? ', ' : ''}` : ''}${pv.dmgDef || !pv.dmgWall ? `obránci ${ic('hp', 's')}−${span(pv.dmgDef)} ${of(pv.defHp)}${pv.ranged ? '' : fate(pv.dmgDef, pv.defHp, 'město padne', 'město možná padne')}` : ''}`
            : `nepřítel ${ic('hp', 's')}−${span(pv.dmgDef)} ${of(pv.defHp)}${fate(pv.dmgDef, pv.defHp, 'zničen', 'možná zničen')}`
          const me = pv.ranged ? 'bez odvety' : `vy ${ic('hp', 's')}−${span(pv.dmgAtt)} ${of(pv.attHp)}${fate(pv.dmgAtt, pv.attHp, 'padnete!', 'můžete padnout!')}`
          const mods = `${pv.over ? ' · z jednotky Posed přes palisády' : pv.ram ? ' · s jednotkou Kláda' : ''}${pv.river ? ' · přes řeku −20 %' : ''}${pv.needWar >= 0 ? ' · znamená válku' : ''}${pv.flank ? ` · obklíčení +${pv.flank * 10} %` : ''}${pv.support ? ` · obránce má podporu +${pv.support * 10} %` : ''}`
          html += `<br><span class="pv">${ic('war', 's')}${pv.after ? 'Útok po přesunu' : 'Útok'}: ${ic(pv.ranged ? 'rng' : 'str', 's')}${pv.ranged ? 'vrh' : 'síla'} ${n1(pv.att)} proti ${ic('shield', 's')}obraně ${n1(pv.def)}${mods}</span><br><span class="pv">${foe} · ${me}</span>`
        }
        else { const why = attackBlock(s, sel, x, y); if (why) html += `<br><span class="nojob">${ic('war', 's')}${esc(why)}</span>` }
      }
    }
    if (strat) {
      const def = RESOURCES[strat]
      const used = t.imp === def.improvement || !!cityAt(s, x, y)
      html += `<br><span class="${used ? 'job' : 'nojob'}">${esc(`Strategická surovina pro: ${unitsNeeding(s, 0, strat).join(', ') || '–'}. ${used ? (t.owner === 0 ? 'Využíváte ji.' : 'Využívá ji jiný rod.') : `Zpřístupní ji ${def.improvement === 'mine' ? 'lom' : 'ohrada'} na území města.`}`)}</span>`
    }
    const sel = this.app.unit, eta = this.app.hoverEta
    if (sel && sel.type === 'settler' && sel.owner === this.my && TERRAIN[t.t].passable) {
      // Jak dobré je pole pro město.
      const why = foundBlock(s, this.my, x, y)
      if (why) html += `<br><span class="nojob">${ic('flag', 's')}Město zde založit nelze: ${esc(why)}</span>`
      else {
        const sc = siteScore(s, this.my, x, y)
        let food = 0, prod = 0, res = 0
        for (let k = 0; k < s.tiles.length; k++) {
          const tx = k % s.W, ty = (k / s.W) | 0
          if (Math.abs(tx - x) > 3 || Math.abs(ty - y) > 2 || !this.me.explored[k]) continue
          const dx = hexCenter(tx, ty), dc = hexCenter(x, y)
          if (Math.hypot(dx[0] - dc[0], dx[1] - dc[1]) > 70) continue
          const yl = tileYield(s, k, this.my); food += yl.food; prod += yl.prod
          if (s.tiles[k].res && resourceVisible(this.me, s.tiles[k].res!)) res++
        }
        const word = sc >= 58 ? 'výborné' : sc >= 50 ? 'dobré' : sc >= 42 ? 'průměrné' : 'slabé'
        const extras = [isCoastal(s, x, y) ? 'u moře (plavidla, přístaviště)' : '', t.river ? 'u řeky (sladká voda: strop 8 obyvatel, mlýnek, spojení po řece)' : '', t.t === 'hills' ? 'na pahorku (lepší obrana)' : ''].filter(Boolean).join(', ')
        html += `<br><span class="${sc >= 50 ? 'job' : 'nojob'}">${ic('flag', 's')}Město zde: ${word} · ${ic('food', 's')}${food} ${ic('prod', 's')}${prod} · surovin ${res}</span>${extras ? `<br><span class="job">${esc(extras[0].toUpperCase() + extras.slice(1))}</span>` : ''}`
        if (this.app.sites.has(i) && !(sel.x === x && sel.y === y)) html += '<br><span class="job">Klikněte: stěhovaví sem dojdou a založí město</span>'
      }
    }
    if (sel && sel.type === 'worker' && sel.owner === this.my) {
      // Co tu mohou hrabáči postavit.
      const jobs = tileJobs(s, i, this.my)
      const here = sel.x === x && sel.y === y
      const lines = jobs.filter(j => j.ok || j.why !== 'už stojí').map(j => `<span class="${j.ok ? 'job' : 'nojob'}">${ic(j.job === 'road' ? 'road' : 'work', 's')}${j.name}${j.ok ? `: ${j.job === 'road' ? 'rychlejší pohyb' : j.effect}, ${j.turns} ${turnsWord(j.turns)}` : ` – nelze, ${j.why}`}</span>`)
      if (lines.length) html += `<br>${lines.join(' · ')}`
      else if (TERRAIN[t.t].passable && !t.special) html += '<br><span class="nojob">Hrabáči tu nemají co stavět</span>'
      if (i === this.app.jobBest) html += `<br><span class="job">${ic('tip', 's')}Tip rádce: ${esc(this.app.jobWhy)}.</span>`
      if (this.app.jobs.has(i) && !here) html += '<br><span class="job">Klikněte: hrabáči sem dojdou a začnou stavět</span>'
    }
    if (sel && eta >= 0) {
      const ship = isWater(t) !== isWater(s.tiles[idx(s, sel.x, sel.y)]) && !isNaval(sel) ? (isWater(t) ? ' · nalodění ukončí tah' : ' · vylodění ukončí tah') : ''
      html += `<br><span class="eta">${ic('move', 's')}${eta === 0 ? 'V dosahu ještě tento tah' : `Daleko: klikněte a jednotka dojde sama za ${eta} ${turnsWord(eta)}`}${ship}</span>`
    }
    this.tileInfo.classList.remove('hidden')
    this.tileInfo.innerHTML = worldHtml(html)
  }

  // ------------------------------------------------------------ minimapa

  private static MINI: Record<string, string> = { ocean: '#1f4f9c', coast: '#3aa0c8', grass: '#5fae3e', plains: '#b9b54a', desert: '#e3c477', hills: '#8a8f4a', mountain: '#9aa0ad' }

  /** Zvířecí svět: barvy minimapy v jiném období než v létě. */
  private static MINI_SEASON: Record<string, Record<string, string>> = {
    winter: { coast: '#a9cfe6', grass: '#e6edf7', plains: '#dfe6f1', desert: '#ece4cf', hills: '#c3cddd', mountain: '#f4f7fc', forest: '#9fb4c4' },
    autumn: { grass: '#9a9a3c', plains: '#c2a04a', hills: '#8c7c44', forest: '#c46a2a' },
    spring: { grass: '#74c64e', plains: '#b4c552', forest: '#4f9a52' },
  }

  /** Velikost jednoho pole na minimapě v bodech plátna. */
  private get miniCell(): number { return this.app.inGame ? Math.max(3, Math.min(5, Math.floor(204 / this.s.W))) : 5 }

  private miniBase?: HTMLCanvasElement
  /** `fresh` = překreslit i podklad mapky; při posunu záběru se jen obtáhne nový výřez přes uložený podklad. */
  private drawMini(fresh = true): void {
    if (!this.app.inGame) return
    const g = this.mini.getContext('2d')!
    const cw = this.miniCell, ch = cw
    let base = this.miniBase
    if (fresh || !base || base.width !== this.mini.width || base.height !== this.mini.height) {
      base = this.miniBase ??= document.createElement('canvas')
      base.width = this.mini.width; base.height = this.mini.height
      const bg = base.getContext('2d')!
      bg.fillStyle = '#0b1020'; bg.fillRect(0, 0, base.width, base.height)
      this.paintMap(bg, cw)
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0)
    // záběr je v leporelu lichoběžník a otáčí se s deskou, proto čtyři rohy místo obdélníku
    g.strokeStyle = '#fff'; g.lineWidth = 1
    g.beginPath()
    for (const [x, y] of this.app.scene.viewQuad()) g.lineTo(4 + x / 32 * cw + 0.5, 3 + y / 24 * ch + 0.5)
    g.closePath(); g.stroke()
  }

  /** Podklad mapky do daného plátna: krajina, území, sídla a (když `units`) viditelné jednotky. Kreslí ho minimapa i okno Obchod. */
  paintMap(g: CanvasRenderingContext2D, cw: number, units = true): void {
    const s = this.s, ch = cw
    const sn = seasonOf(s)
    for (let i = 0; i < s.tiles.length; i++) {
      if (!this.me.explored[i]) continue
      const x = i % s.W, y = (i / s.W) | 0
      const t = s.tiles[i]
      const px = 4 + x * cw + (y & 1) * cw / 2, py = 3 + y * ch
      // Poustevna je na minimapě světlá tečka, dokud ji někdo nevybere.
      g.fillStyle = t.special === 'hut' ? '#fff3c4' : (sn && Hud.MINI_SEASON[sn]?.[t.forest ? 'forest' : t.t]) || (t.forest ? '#2f7a3a' : Hud.MINI[t.t])
      g.fillRect(px, py, cw, ch)
      if (t.owner >= 0) { g.globalAlpha = 0.55; g.fillStyle = NATIONS[t.owner === barbId(s) ? 'free' : s.players[t.owner].nation].css; g.fillRect(px, py, cw, ch); g.globalAlpha = 1 }
      if (!this.me.visible[i]) { g.fillStyle = '#0b102066'; g.fillRect(px, py, cw, ch) }
    }
    for (const c of s.cities) {
      if (!this.me.explored[idx(s, c.x, c.y)]) continue
      const px = 4 + c.x * cw + (c.y & 1) * cw / 2, py = 3 + c.y * ch
      g.fillStyle = '#fff'; g.fillRect(px - 1, py - 1, cw + 2, ch + 2)
      g.fillStyle = (c.throne ? '#f2c230' : NATIONS[c.state ? 'free' : s.players[c.owner].nation].css); g.fillRect(px, py, cw, ch)
    }
    if (units) for (const u of s.units) {
      if (!this.me.visible[idx(s, u.x, u.y)]) continue
      const px = 4 + u.x * cw + (u.y & 1) * cw / 2, py = 3 + u.y * ch
      g.fillStyle = u.owner === barbId(s) ? '#111' : NATIONS[s.players[u.owner].nation].css
      g.fillRect(px + 1, py + 1, cw - 2, cw - 2)
    }
  }

  private miniClick(e: PointerEvent): void {
    if (this.app.busy) return
    const r = this.mini.getBoundingClientRect()
    const mx = (e.clientX - r.left) * this.mini.width / r.width, my = (e.clientY - r.top) * this.mini.height / r.height
    const x = Math.max(0, Math.min(this.s.W - 1, Math.round((mx - 4) / this.miniCell - 0.5)))
    const y = Math.max(0, Math.min(this.s.H - 1, Math.round((my - 3) / this.miniCell - 0.5)))
    this.app.scene.centerOn(x, y, false)
  }

  // ------------------------------------------------------------ okna

  open(kind: string, title: string, body: string, foot = `<button class="btn" data-a="close">Zavřít</button>`, width = ''): void {
    const act = document.activeElement as HTMLElement | null
    const keep = this.modalOpen && this.modalKind === kind && act?.dataset.a && this.modal.contains(act) ? `[data-a="${act.dataset.a}"]${act.dataset.v ? `[data-v="${act.dataset.v}"]` : ''}` : ''
    const scroll = this.modal.querySelector('.body')?.scrollTop ?? 0
    this.modalKind = kind
    this.modal.classList.remove('hidden')
    // Předání počítače zakrývá celou mapu, ať další hráč nevidí cizí říši.
    this.modal.classList.toggle('curtain', kind === 'handover')
    this.modal.innerHTML = worldHtml(`<div class="modalbox panel" ${width ? `style="width:${width}"` : ''}><h2>${title}${kind === 'over' || kind === 'confirm' || kind === 'offer' || kind === 'handover' ? '' : '<button class="x" data-a="close">✕</button>'}</h2><div class="body">${body}</div><div class="foot">${foot}</div></div>`)
    this.tileInfo.classList.add('hidden')
    this.reachable(this.modal)
    this.playFilmCues()
    // Totéž okno překreslené po přepnutí volby: fokus i posun zůstávají tam, kde hráč byl.
    const same = keep && this.modal.querySelector<HTMLElement>(keep)
    if (same) { same.focus(); const body = this.modal.querySelector('.body'); if (body) body.scrollTop = scroll }
    else this.modal.querySelector<HTMLElement>('.foot .btn:last-child')?.focus()
  }

  private filmTimers: number[] = []
  private filmCues = ''
  private stopFilmCues(): void { for (const t of this.filmTimers) window.clearTimeout(t); this.filmTimers = []; this.filmCues = '' }
  /** Zvuky filmečku v právě otevřeném okně (kroky, výstřel, dopad; viz `data-cues` ve film.ts). Totéž okno překreslené znovu je nespustí podruhé. */
  private playFilmCues(): void {
    const list = this.modal.querySelector<HTMLElement>('.film[data-cues]')?.dataset.cues ?? ''
    if (list === this.filmCues) return
    this.stopFilmCues()
    this.filmCues = list
    if (!list || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    for (const c of list.split(',')) { const [name, at] = c.split('@'); this.filmTimers.push(window.setTimeout(() => { if (this.modalOpen) sfx(name) }, Number(at) * 1000)) }
  }

  /** Klikací prvky, které nejsou tlačítka (karty technologií, odkazy v encyklopedii, řádky přehledu), jdou vybrat i klávesnicí. */
  private reachable(layer: HTMLElement): void {
    for (const el of layer.querySelectorAll<HTMLElement>('[data-a]:not(button):not(input):not([tabindex])')) {
      if (el.closest('button')) continue
      el.tabIndex = 0
      el.setAttribute('role', 'button')
    }
  }
  /** Úvodní menu po překreslení: fokus dostane hlavní tlačítko, pokud už v menu není jinde. */
  private menuKey = ''
  private menuWatch = false
  private menuFocus(): void {
    // Menu se po každé volbě kreslí znovu: pamatuje se, na čem fokus stál, a tam se vrátí.
    if (!this.menuWatch) {
      this.menuWatch = true
      this.menu.addEventListener('focusin', e => { const el = e.target as HTMLElement; this.menuKey = el.id ? `#${el.id}` : el.dataset.a ? `[data-a="${el.dataset.a}"]${el.dataset.v ? `[data-v="${el.dataset.v}"]` : ''}` : '' })
    }
    this.reachable(this.menu)
    if (this.modalOpen || this.menu.contains(document.activeElement)) return
    const same = this.menuKey ? this.menu.querySelector<HTMLElement>(this.menuKey) : null
    if (same && same.offsetParent !== null) { same.focus({ preventScroll: true }); return }
    const btns = this.menu.querySelectorAll<HTMLElement>('.btn.main, .btn.big:not(:disabled)')
    btns[btns.length - 1]?.focus()
  }

  /**
   * Šipky a Tab v úvodním menu a v oknech: fokus chodí jen po viditelných prvcích horní vrstvy,
   * na koncích přeskočí na druhý konec a nikdy neuteče do rozhraní pod oknem. Vrací, zda klávesu spotřeboval.
   */
  navKey(e: KeyboardEvent): boolean {
    const layer = this.modalOpen ? this.modal : !this.app.inGame ? this.menu : null
    if (!layer) return false
    // Enter a mezerník na vybraném prvku, který není tlačítko, ho stisknou.
    const act = document.activeElement as HTMLElement | null
    if ((e.key === 'Enter' || e.key === ' ') && act && layer.contains(act) && act.getAttribute('role') === 'button') { e.preventDefault(); act.click(); return true }
    const tab = e.key === 'Tab'
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : tab ? (e.shiftKey ? -1 : 1) : 0
    // V textovém poli a na posuvníku patří šipky jim.
    if (!dir || (!tab && (e.target as HTMLElement | null)?.tagName === 'INPUT')) return false
    const items = [...layer.querySelectorAll<HTMLElement>('button:not(:disabled), input, [tabindex="0"]')].filter(el => el.offsetParent !== null)
    if (!items.length) return false
    const cur = items.indexOf(document.activeElement as HTMLElement)
    e.preventDefault()
    items[cur < 0 ? (dir > 0 ? 0 : items.length - 1) : (cur + dir + items.length) % items.length].focus()
    return true
  }

  /** Enter v okně s jedinou volbou ji potvrdí; vrací, zda se tak stalo. */
  confirmModal(): boolean {
    if (this.modalKind !== 'handover') return false
    this.seatTaken()
    return true
  }

  private seatCb: (() => void) | null = null

  /** Hráč `pid` je na tahu: zakryje mapu, dokud neusedne k počítači. */
  showHandover(pid: number, cb: () => void): void {
    const p = this.s.players[pid], n = NATIONS[p.nation]
    this.seatCb = cb
    this.open('handover', `Na tahu: ${esc(n.name)}`, `<div style="display:flex;gap:16px;align-items:center"><img src="${portraitUrl(p.nation)}" style="width:144px;height:144px;border:3px solid ${n.css};flex:none" alt="">
      <div><p style="font-size:21px">${esc(`${n.leader}, ${n.title.toLowerCase()}.`)}</p><p>${esc(`Tah ${Math.min(this.s.turn, this.s.maxTurns)} z ${this.s.maxTurns}. Předejte počítač hráči, který vede rod ${n.name}. Ostatní se teď nedívají.`)}</p></div></div>`,
    `<button class="btn big" data-a="seat">Jsem tu, hrajeme</button>`, '640px')
  }

  private seatTaken(): void {
    const f = this.seatCb
    this.seatCb = null
    this.modalKind = ''
    this.closeModal()
    if (!this.announceNotes()) sfx('turn')
    f?.()
  }

  closeModal(): void {
    if (this.modalKind === 'over' || this.modalKind === 'handover') return
    this.stopFilmCues()
    this.modal.classList.add('hidden')
    this.modalKind = ''
    this.confirmCb = null
    // Další čekající okno (druhé vyhlášení války, hlášení) přijde hned po zavření toho prvního.
    if (this.app.inGame) { this.render(); if (this.app.myTurn) this.app.showPopups(); if (!this.modalOpen) this.checkContacts() }
  }

  /** Co vyhlášení války rodu `vs` udělá se vztahy rodů, které hráč zná: věta do potvrzovacího okna. */
  warFalloutText(vs: number): string {
    const f = warFallout(this.s, this.my, vs)
    const list = f.list.filter(([q]) => q === vs || this.me.met.includes(q)).map(([q, by]) => `${NATIONS[this.s.players[q].nation].name} ${by > 0 ? '+' : '−'}${Math.abs(by)}`)
    if (!list.length) return ''
    return ` ${f.broke ? 'Porušíte tím platnou smlouvu (mír, spojenectví, otevřené hranice nebo vlastní obchodní stezku do jejich sídla) a to si zapamatují všichni. ' : ''}Vztah k vám: ${list.join(', ')}.`
  }

  private confirmCb: (() => void) | null = null
  confirm(title: string, text: string, yes: string, cb: () => void): void {
    this.open('confirm', esc(title), `<p>${esc(text)}</p>`, `<button class="btn" data-a="close">Zpět</button><button class="btn danger" id="confirm-yes">${esc(yes)}</button>`, '520px')
    this.confirmCb = cb
    const b = this.modal.querySelector<HTMLButtonElement>('#confirm-yes')!
    b.onclick = () => { const f = this.confirmCb; this.closeModal(); f?.() }
  }

  showBriefing(): void {
    const n = NATIONS[this.me.nation]
    if (this.s.scenario === 'tutorial') {
      this.open('brief', `Výuka: ${esc(SCENARIOS.tutorial.name)}`, `
        <div style="display:flex;gap:16px"><img src="${portraitUrl(this.me.nation)}" style="width:144px;height:144px;border:3px solid ${n.css};flex:none" alt="">
        <div><p>${esc(`Vedete rod zvířat, který si hledá nový domov. ${n.name} začínají s hrstkou stěhovavých a jedním strážcem; z toho postavíte města, pole a vojsko.`)}</p>
        <p>${esc(`Výuka má ${LESSONS.length} kroků. Vpravo nahoře vždy uvidíte, co udělat a proč, a šipka ukáže, kam se dívat nebo kliknout. Krok se odškrtne sám, jakmile ho splníte; výklad odkliknete tlačítkem.`)}</p>
        <p style="color:var(--muted)">${esc('Soused za horami na vás nezaútočí, čas vás nehoní a vaše města tu vyrábějí třikrát rychleji než v běžné hře.')}</p></div></div>`,
      `<button class="btn big" data-a="close">Začít</button>`, '760px')
      return
    }
    const rivals = this.rivals
    this.open('brief', `Mise: ${esc(SCENARIOS[this.s.scenario].name)}`, `
      <div style="display:flex;gap:16px"><img src="${portraitUrl(this.me.nation)}" style="width:144px;height:144px;border:3px solid ${n.css};flex:none" alt="">
      <div><p>${esc(`Lidé z kraje odešli a Starý dub osiřel. ${n.leader}, ${n.title.toLowerCase()}, ${SCENARIOS[this.s.scenario].intro}`)}</p>
      <p>${esc(`Vaši soupeři: ${rivals.map(r => `${NATIONS[r.nation].name} (${r.human ? `${NATIONS[r.nation].leader}, vede jiný hráč` : describeAI(r)})`).join(', ').replace(/, ([^,]*)$/, ' a $1')}. V divočině mezi vámi táboří krysáci.`)}</p></div></div>
      ${this.goalsHtml()}
      ${this.me.techs.length ? `<p>${esc(`Každý rod si z domoviny přináší jednu znalost. Váš rod už ovládá: ${this.me.techs.map(t => TECHS[t].name).join(', ')} – proto je ve stromu technologií od začátku hotová.`)}</p>` : ''}
      <p style="color:var(--muted)">${esc(`Na vše máte ${this.s.maxTurns} tahů. Cíle mise si kdykoli zobrazíte tlačítkem Mise (klávesa M). Rádce vás provede prvními tahy.`)}</p>`,
    `<button class="btn big" data-a="close">Rovnou hrát</button><button class="btn big" data-a="guide" data-v="0">Jak se to hraje</button>`, '860px')
  }

  /** Odpočet Velkého sněmu v horní liště; klik skočí na jeho město. */
  private templeChip(): string {
    const s = this.s, left = wonderLeft(s), c = wonderCity(s)
    if (left === null || !c) return ''
    const mine = s.mission.wonderBy === this.my
    return `<div class="stat clickable" data-a="temple" style="color:var(${mine ? '--gold' : '--bad'})"${tip(`Velký sněm|${this.templeText().trim()}\nKliknutím mapu posunete na město.`)}><img src="${UI}b_wonder.png" alt="" style="height:20px;image-rendering:pixelated;vertical-align:-4px;margin-right:4px">${left}${NB}${turnsWord(left)}</div>`
  }

  /** Kdo drží Velký sněm a kolik tahů mu zbývá (prázdné, když sněm nestojí). */
  private templeText(): string {
    const s = this.s, left = wonderLeft(s), c = wonderCity(s)
    // Dubová tvrz v rukou strážců: odpočet neběží, město čeká na dobyvatele.
    if (c && c.throne && c.owner === barbId(s)) return ` ${c.name} drží strážci starého hvozdu (obrana ${cityTotal(c)}). Odpočet začne, až ho někdo dobude.`
    if (left === null || !c) return ''
    const by = s.mission.wonderBy
    return by === this.my
      ? ` Sněm stojí ve vašem městě ${c.name}: udržte ho ještě ${left} ${turnsWord(left)}.`
      : ` Pozor: sněm drží ${this.me.met.includes(by) ? NATIONS[s.players[by].nation].name : 'neznámý rod'} (${c.name}), do jejich vítězství zbývá ${left} ${turnsWord(left)}! Dobuďte město a sněm bude váš.`
  }

  private goalsHtml(): string {
    const s = this.s, m = s.mission
    const goal = (done: boolean, text: string, icon = 'star') => `<div class="goal ${done ? 'done' : ''}">${ic(done ? 'check' : icon)}<div>${esc(text)}</div></div>`
    const sn = seatCount(s, this.my), cq = s.conquest ?? null, left = cq ? Math.max(0, CONQUEST_TURNS - (s.turn - cq.since)) : 0
    const seats = this.rivals.map(p => {
      const c = s.cities.find(ct => ct.seat === p.id)
      const held = !p.alive || (!!c && c.owner === this.my)
      const known = this.me.met.includes(p.id)
      return `${known ? NATIONS[p.nation].name : 'neznámý rod'}${c && this.me.explored[idx(s, c.x, c.y)] ? ` (${c.name})` : ''}${held ? ' ✓' : ''}`
    }).join(', ')
    return `
      <h4>Cesty k vítězství (stačí jedna)</h4>
      ${goal(false, `Dobytí: držte své sídelní město a většinu cizích${sn.total ? ` (${sn.held} z ${sn.total}, potřeba ${sn.need})` : ''} po ${CONQUEST_TURNS} tahů – ${seats}.${cq ? (cq.by === this.my ? ` Odpočet běží: ještě ${left} ${turnsWord(left)}.` : ` Pozor: ${this.me.met.includes(cq.by) ? NATIONS[s.players[cq.by].nation].name : 'neznámý rod'} většinu drží, zbývá ${left} ${turnsWord(left)}!`) : ''}`, 'war')}
      ${SCENARIOS[s.scenario].throne
        ? goal(false, `Dubová tvrz: dobuďte ji uprostřed údolí a udržte ho ${WONDER_TURNS} tahů. Stojí v něm Velký sněm starého hvozdu; vlastní tu postavit nejde.${this.templeText()}`, 'flag')
        : goal(false, `Projekt Starý dub: objevte Kalendář hvozdu, zasaďte strom a ubraňte ho, než dospěje. Praky pak dostřelí kamkoli a sídelní město zničené obřím žaludem se počítá jako dobyté.${hasTech(this.me, 'calendar') ? ' Kalendář hvozdu už znáte.' : ''}`, 'sci')}
      ${goal(false, `Sláva: mějte po ${s.maxTurns} tazích nejvyšší skóre.`, 'turn')}
      <h4>Vedlejší úkoly</h4>
      ${SCENARIOS[s.scenario].throne ? '' : goal(m.questRuins && m.ruinsBy === this.my, m.ruinsBy >= 0 && m.ruinsBy !== this.my ? `Prozkoumejte trosky lidské vsi ${SCENARIOS[s.scenario].ruinsWhere} – bohužel vás někdo předběhl.` : `Prozkoumejte trosky lidské vsi ${SCENARIOS[s.scenario].ruinsWhere} (odměna: žaludy a technologie).`, 'flag')}
      ${goal(!!this.me.questCities, `Vládněte třem městům (odměna 60 žaludů). Nyní: ${citiesOf(s, this.my).length}.`, 'pop')}
      ${goal(!!this.me.questCamps, `Vypalte dva krysí brlohy (odměna 60 žaludů). Nyní: ${this.me.camps ?? 0}.`, 'str')}
      ${this.statesHtml()}`
  }

  /** Jednou větou, jak na tom hráč u svobodného kmene je. */
  stateStanding(c: StateCity): string {
    const s = this.s, st = c.state, rel = st.rel[this.my] ?? 0, lv = stateLevel(s, c, this.my)
    const lord = stateLord(c)
    if (lord === this.my) {
      const left = REVOLT_TURNS - (st.alone ?? 0)
      return `Podrobený kmen: odvádí vám ${bonusText(st.kind, LORD_LEVEL)}.${st.alone ? ` U města nestojí vaše bojová jednotka – za ${left} ${turnsWord(left)} se vzbouří.` : ''}`
    }
    if (lord >= 0) return `Podrobený kmen: slouží jen svému pánovi (${this.me.met.includes(lord) ? NATIONS[s.players[lord].nation].name : 'neznámý rod'}). Kdo ho dobude, může ho osvobodit.`
    if (stateHostile(s, c, this.my)) return `Jste v nepřátelství; uklidní se ${Math.max(1, (st.foe[this.my] ?? 0) - s.turn)} ${turnsWord(Math.max(1, (st.foe[this.my] ?? 0) - s.turn))} po posledním útoku.`
    const ally = st.ally >= 0 && st.ally !== this.my ? ` Spojencem je ${this.me.met.includes(st.ally) ? NATIONS[s.players[st.ally].nation].name : 'neznámý rod'} (${st.rel[st.ally]} bodů).` : ''
    if (lv === 2) return `Vztah ${rel} – jste spojenec: ${bonusText(st.kind, 2)}.`
    if (lv === 1) return `Vztah ${rel} – jste přítel: ${bonusText(st.kind, 1)}. Spojenectví (${bonusText(st.kind, 2)}) chce aspoň ${ALLY} bodů a víc než kdokoli jiný.${ally}`
    return `Vztah ${rel} z ${FRIEND} potřebných k přátelství (${bonusText(st.kind, 1)}).${ally}`
  }

  /** Přehled svobodných kmenů, které hráč zná, s jejich úkoly (do okna Cíle). */
  private statesHtml(): string {
    const s = this.s
    const known = stateCities(s).filter(c => c.state.met.includes(this.my))
    if (!known.length) return s.turn < 60 ? '' : `<h4>Svobodné kmeny</h4><p class="sub">${esc('Žádný zatím neznáte. Vznikají z krysích brlohů, které přežijí dost dlouho.')}</p>`
    const b = stateBonus(s, this.my)
    const sum = (Object.keys(b) as (keyof typeof b)[]).filter(k => b[k]).map(k => `+${b[k]} ${STATE_KINDS[k].gives}`).join(', ')
    return `<h4>Svobodné kmeny</h4>${sum ? `<p class="sub">${esc(`Dohromady vám dávají: ${sum}.`)}</p>` : ''}` + known.map(c => {
      const q = c.state.quest[this.my], lv = stateLevel(s, c, this.my)
      return `<div class="goal clickable ${lv ? 'done' : ''}" data-a="state-open" data-v="${c.id}">${ic(STATE_KINDS[c.state.kind].icon)}<div><b>${esc(c.name)}</b> – ${esc(this.stateStanding(c))}${q ? `<br>${esc(`Úkol: ${questText(q)} (vztah +${QUEST_POINTS[q.k]})`)}` : ''}</div></div>`
    }).join('')
  }

  /** Obchod s kmenem jednou větou: co nosí běžící stezka, nebo co by přinesla. */
  private stateTrade(c: StateCity): string {
    const s = this.s, k = c.state.kind
    const what = k === 'gold' ? `+${TRADE.tribe} žaludy navíc` : `+${TRADE.tribe} ${STATE_KINDS[k].gives.replace(' v hlavním městě', '').replace(' za tah', '')} sídlu, ze kterého vede`
    const rel = `bod vztahu každých ${TRADE.tribeRel} tahů (do ${ALLY} bodů)`
    const mine = routesOf(s, this.my).filter(r => r.to === c.id)
    if (mine.length) return `Obchodní stezka: ${mine.map(r => { const y = routeYield(s, r); return `${s.cities.find(o => o.id === r.from)?.name ?? '?'} ${y.idle ? `(${y.idle.toLowerCase()})` : yieldText(y)}` }).join('; ')}. Dokud běží, přidává ${rel}.`
    if (!routeSlots(s, this.my)) return `Obchod: po objevu technologie ${TECHS[TRADE.tech].name} sem krosnář zavede obchodní stezku. Ta vynáší žaludy, ${what} a přidává ${rel}.`
    return `Obchodní stezku sem nemáte. Krosnář ji zavede z kteréhokoli vašeho sídla: vynáší žaludy, ${what} a přidává ${rel}.`
  }

  /** Okno svobodného kmene: vztah, výhody, úkol a pořadí rodů. */
  showState(c: StateCity): void {
    const s = this.s, st = c.state, k = STATE_KINDS[st.kind]
    const foe = stateHostile(s, c, this.my), lord = stateLord(c)
    const q = foe ? null : st.quest[this.my]
    let quest = `<p class="sub">${esc(lord >= 0 ? 'Podrobený kmen úkoly nezadává.' : foe ? 'Dokud trvá nepřátelství, kmen vám úkoly nezadává.' : 'Nový úkol přijde na začátku příštího kola.')}</p>`
    if (q) {
      const can = q.k !== 'gold' || this.me.gold >= q.n
      quest = `<div class="goal">${ic('flag')}<div>${esc(questText(q))} ${esc(`Odměna: vztah +${QUEST_POINTS[q.k]}.`)}${q.k === 'camp' ? ` <button class="btn small" data-a="state-camp" data-v="${q.tile}">Ukázat brloh</button>` : ''}${q.k === 'gold' ? ` <button class="btn small" data-a="state-gift" data-v="${c.id}" ${can ? '' : 'disabled'}${tip(can ? `Poslat ${q.n} žaludů` : `Nemáte ${q.n} žaludů`)}>${ic('gold', 's')}Poslat dar</button>` : ''}${q.k === 'unit' ? `<br><span class="sub">${esc('Vyberte bojovou jednotku, která stojí hned u města, a zvolte „Darovat kmeni“.')}</span>` : ''}</div></div>`
    }
    const rows = s.players.filter(p => p.id !== barbId(s) && p.alive && st.met.includes(p.id) && (p.id === this.my || this.me.met.includes(p.id)))
      .sort((a, b) => (st.rel[b.id] ?? 0) - (st.rel[a.id] ?? 0) || a.id - b.id)
      .map(p => { const lv = stateLevel(s, c, p.id); return `<div class="goal"><img class="ic" src="${UI}em_${p.nation}.png" alt=""><div><span style="color:${NATIONS[p.nation].css}">${esc(p.id === this.my ? 'Vy' : NATIONS[p.nation].name)}</span> – ${esc(lv === LORD_LEVEL ? 'pán' : stateHostile(s, c, p.id) ? 'v nepřátelství' : `vztah ${st.rel[p.id] ?? 0}${lv === 2 ? ', spojenec' : lv === 1 ? ', přítel' : ''}`)}</div></div>` }).join('')
    const lv = stateLevel(s, c, this.my)
    const says = tribeVoice(st.kind, foe ? 'foe' : lord === this.my ? 'lord' : lord >= 0 ? 'greet' : lv === 2 ? 'ally' : lv === 1 ? 'friend' : 'greet')
    this.open('state', `${ic(k.icon)}${esc(`${c.name} – ${k.name} svobodný kmen`)}`, `
      ${tribeFilm(this.me.nation, seasonOf(s), foe ? 'foe' : lord === this.my ? 'lord' : 'calm')}<p class="tribequote">${esc(`„${says}“`)}</p>
      <p>${esc(this.stateStanding(c))}</p>
      <p class="sub">${esc(`Přítel (${FRIEND} body): ${bonusText(st.kind, 1)}. Spojenec (aspoň ${ALLY} bodů a nejvíc ze všech, vždy jen jeden): ${bonusText(st.kind, 2)}. Body získáte plněním úkolů a obchodní stezkou. Útokem o ně přijdete a kmen se bude ${FOE_TURNS} tahů bránit. Kdo kmen dobude, vybere si: připojit ho jako obyčejné město, nebo ho podrobit – pak odvádí ${bonusText(st.kind, LORD_LEVEL)}, dokud u něj stojí pánova bojová jednotka.`)}</p>
      <div class="goal">${ic('str')}<div>${esc(`Posádka: ${guardText(st.guard) || 'žádná'}. Jsou to bývalí nájezdníci z krysího brlohu, ze kterého svobodný kmen vznikl; každý přidává městu díl své síly.`)}</div></div>
      <div class="goal"><img class="ic" src="${UI}ic_trade.png" alt=""><div>${esc(this.stateTrade(c))}</div></div>
      <h4>Úkol</h4>${quest}
      <h4>Kdo jak stojí</h4>${rows}`, undefined, '560px')
  }

  /** Tabulka „Stav sil“: rod, skóre, města, technologie; známé rody podle skóre, neznámé na konci s otazníky. */
  scoreRows(): string {
    const s = this.s
    const known = (id: number) => id === this.my || this.me.met.includes(id)
    const rows = s.players.filter(p => p.id !== barbId(s))
      .sort((a, b) => Number(known(b.id)) - Number(known(a.id)) || (known(a.id) ? score(s, b.id) - score(s, a.id) : 0))
      .map(p => {
        const k = known(p.id), n = NATIONS[p.nation]
        const name = k ? n.name : 'Neznámý rod'
        return `<tr${p.id === this.my ? ' class="me"' : ''}><td style="color:${k ? n.css : 'var(--muted)'}">${esc(name)}${p.alive ? '' : ' †'}</td><td>${k ? score(s, p.id) : '?'}</td><td>${k ? citiesOf(s, p.id).length : '?'}</td><td>${k ? p.techs.length : '?'}</td><td>${k ? marvelsOf(s, p.id).length : '?'}</td></tr>`
      }).join('')
    return `<table class="scores"><tr><th>Rod</th><th>Skóre</th><th>Města</th><th>Technologie</th><th>Divy</th></tr>${rows}</table>`
  }

  showMission(): void {
    const s = this.s
    const rows = this.scoreRows()
    this.open('mission', `Mise: ${esc(SCENARIOS[s.scenario].name)}`, `${this.goalsHtml()}
      <h4>Milníky věků</h4>
      ${ERAS.slice(1).map((e, k) => {
        const i = k + 1, first = s.eraFirst[i]
        const who = first === undefined ? '' : first === this.my ? ' První jste byli vy – zlatý věk.' : this.me.met.includes(first) ? ` První byli ${NATIONS[s.players[first].nation].name}.` : ' První byl neznámý rod.'
        return `<div class="goal ${this.me.era >= i ? 'done' : ''}">${ic(this.me.era >= i ? 'check' : 'sci')}<div>${esc(`${e.name}: objevte ${e.techs} technologií (máte ${this.me.techs.length}). Odměna ${30 * i} žaludů a ${15 * i} kultury; první rod získá zlatý věk na ${GOLDEN_TURNS} tahů.${who}`)}</div></div>`
      }).join('')}
      <h4>Stav sil</h4>${rows}
      <p style="color:var(--muted);margin-top:10px">Tah ${Math.min(s.turn, s.maxTurns)} z ${s.maxTurns}.${s.scenario === 'random' ? ` Kód mapy: ${s.seed}.` : ''} Porážka: ztráta všech měst.</p>`, undefined, '760px')
  }

  showTech(): void {
    const p = this.me
    const inc = playerIncome(this.s, this.my)
    const avail = availableTechs(p)
    const recT = this.app.hints ? techAdvice(this.s, p) : null, recTW = this.app.hints ? techAdvice(this.s, p, 'war') : null
    const recTech = recT?.[0] ?? null
    const recTechWar0 = recTW?.[0] ?? null
    const recTechWar = recTechWar0 !== recTech ? recTechWar0 : null
    // Devět sloupců, pět řádků; opakovatelná technologie stojí ve sloupci Kalendáře pod ním. Strom je širší než okno
    // a posouvá se do stran kolečkem. Mezera mezi řadami nechává místo na štítky nad horní hranou karty, mezera mezi
    // sloupci na čáry: každý předpoklad je ze sousedního sloupce, takže žádná čára nevede za kartou.
    const W = 212, H = 72, GX = 44, GY = 26, ROWS = 5
    const col = techCol
    const pos = (t: TechId) => [(col(t) - 1) * (W + GX), TECHS[t].row * (H + GY)]
    const keepScroll = document.querySelector<HTMLElement>('.treewrap')?.scrollLeft
    const share = Math.round(eurekaShare(p) * 100)
    const attr = (h: string) => h.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    // Bublina karty: ikony a čísla; tipy rádce a heuréka jako krátké řádky s ikonou.
    const techAttrs = (id: TechId, cost: number, rec: boolean, war: boolean, eu: boolean) => {
      const notes: string[] = []
      if (rec) notes.push(`<div class="tt-note">${recTipIcon()}Tip rádce: ${esc(recT![1])}.</div>`)
      if (war) notes.push(`<div class="tt-note">${recWarIcon()}Cesta k silnějšímu vojsku</div>`)
      if (EUREKA[id] && !p.techs.includes(id)) notes.push(`<span class="tip-eu${eu ? ' done' : ''}"><img src="${UI}ic_tip.png" alt=""><b>Heuréka −${share}${NB}%</b>${esc(EUREKA[id]!)}</span>`)
      return ` data-tip="${attr(TECHS[id].name)}" data-tiphtml="${attr(this.techTipHtml(id, cost, notes))}"`
    }
    let lines = ''
    let cards = ''
    for (const id of TECH_IDS) {
      const t = TECHS[id]
      const [x, y] = pos(id)
      for (const r of t.req) {
        const [rx, ry] = pos(r)
        const done = p.techs.includes(r)
        // Opakovatelná technologie visí pod Kalendářem: svislá spojka.
        if (rx === x) { lines += `<path d="M${x + W / 2} ${ry + H} L ${x + W / 2} ${y}" stroke="${done ? '#3f8f5a' : '#5a69a3'}" stroke-width="3" fill="none"/>`; continue }
        lines += `<path d="M${rx + W} ${ry + H / 2} C ${rx + W + GX / 2} ${ry + H / 2}, ${x - GX / 2} ${y + H / 2}, ${x} ${y + H / 2}" stroke="${done ? '#3f8f5a' : '#5a69a3'}" stroke-width="3" fill="none"/>`
      }
      const qi = p.techQueue.indexOf(id)
      const isRec = recTech === id && p.research !== id
      const isWarRec = recTechWar === id && p.research !== id
      const cls = p.techs.includes(id) ? 'done' : p.research === id ? `${oakWorking(this.s, this.my) ? 'queued' : 'cur'} avail` : `${avail.includes(id) ? 'avail' : 'locked far'}${qi >= 0 ? ' queued' : ''}`
      // U plánovaných technologií se tahy sčítají přes celou frontu.
      const cost = techCost(p, id, this.s)
      let pts = cost - (p.research === id ? p.progress : 0)
      if (qi >= 0) pts = (p.research ? techCost(p, p.research, this.s) - p.progress : 0) + p.techQueue.slice(0, qi + 1).reduce((a, q) => a + techCost(p, q, this.s), 0)
      const left = Math.max(1, Math.ceil(pts / Math.max(1, inc.sci)))
      const order = p.research === id ? '1' : qi >= 0 ? String(qi + (p.research ? 2 : 1)) : ''
      // Heuréka: štítek nad levým rohem karty – šedý úkol, nebo zlatá sleva, je-li splněn.
      const hasEu = !!p.eureka?.includes(id)
      const icons = techIcons(id, p.nation).map(n => ic(n, 's')).join('')
      const eu = EUREKA[id] && !p.techs.includes(id) ? `<span class="eu${hasEu ? ' on' : ''}">${hasEu ? `−${share}${NB}%` : 'heuréka'}</span>` : ''
      cards += `<div class="tech ${cls}${isRec ? ' rec' : ''}" style="left:${x}px;top:${y}px;width:${W}px"${techAttrs(id, cost, isRec, isWarRec, hasEu)} ${p.techs.includes(id) ? '' : `data-a="tech" data-v="${id}"`}>
        <img class="art" src="${techArtUrl(id, p.nation)}" alt="">${isRec ? recTipIcon() : ''}${isWarRec ? recWarIcon() : ''}${eu}<span class="cost">${p.techs.includes(id) ? '✓' : `${cost} · ${left}${NB}t.`}</span><a class="tpedia" data-a="pedia" data-v="techs:${id}"${tip(`Encyklopedie|Otevře heslo ${t.name} v${NB}encyklopedii: co odemyká, co vyžaduje a${NB}kam vede.`)}>${ic('book', 's')}</a><b>${t.name}${t.repeat && p.empire ? ` ${p.empire}×` : ''}</b><small>${iconize(esc(t.unlocks))}</small>${icons || order ? `<span class="br">${icons ? `<span class="yi">${icons}</span>` : ''}${order ? `<i class="ord">${order}</i>` : ''}</span>` : ''}</div>`
    }
    // Projekt Starý dub: karta ve sloupci Kalendáře na prvním volném řádku. Není to technologie: věda do něj jde místo výzkumu.
    const calCol = col('calendar'), usedRows = TECH_IDS.filter(x => col(x) === calCol).map(x => TECHS[x].row)
    let prow = 0
    while (usedRows.includes(prow)) prow++
    {
      const o = oakOf(this.s, this.my), cost = oakCost(this.s), has = p.techs.includes('calendar')
      const cls = oakGrown(o) ? 'done' : !has ? 'locked far' : o && p.oakWork ? 'cur avail' : 'avail'
      const left = o ? oakLeft(this.s, o) : Math.ceil(cost / Math.max(1, inc.sci))
      const text = oakGrown(o) ? 'Strom dospěl a nese obří žaludy.' : !has ? 'Odemkne Kalendář hvozdu.' : !o ? 'Klik: vybrat pole pro sazenici. Roste vědou místo výzkumu.' : p.oakWork ? 'Věda jde do stromu.' : 'Pozastaveno. Klik: věda zpět do stromu.'
      const tipText = `Vědecký projekt: sazenici zasadíte na volné pole svého území a roste vědou rodu místo výzkumu. Stojí ${cost} vědy a ${OAK.fee} žaludů za každý tah. V${NB}zimě neroste a věda se mění na žaludy. Technologie zvolená klikem projekt pozastaví; vložená věda zůstává.`
      cards += `<div class="tech oakcard ${cls}" style="left:${(calCol - 1) * (W + GX)}px;top:${prow * (H + GY)}px;width:${W}px"${tip(`Projekt Starý dub|${tipText}`)} ${has ? 'data-a="oak-card"' : ''}>
        <img class="art" src="${UI}b_oak.png" alt="" style="image-rendering:pixelated"><span class="cost">${oakGrown(o) ? '✓' : `${o ? `${o.sci}${NB}/${NB}` : ''}${cost} · ${left}${NB}t.`}</span><a class="tpedia" data-a="pedia" data-v="buildings:oak"${tip('Encyklopedie|Otevře heslo Projekt Starý dub.')}>${ic('book', 's')}</a><b>Projekt Starý dub</b><small>${esc(text)}</small></div>`
    }
    const tiers = TECH_COLS
    const w = tiers * W + (tiers - 1) * GX, hh = Math.max(ROWS, prow + 1) * (H + GY) - GY + 4
    // Lišta pod stromem: kde ve výzkumu stojíte vy a rody, které znáte. Poloha odpovídá sloupcům stromu nad ní.
    const perTier: number[] = []
    for (const id of TECH_IDS) if (!TECHS[id].repeat) perTier[col(id)] = (perTier[col(id)] ?? 0) + 1
    const barX = (n: number) => {
      let left = n, x = 0
      for (let k = 1; k <= tiers; k++) { const c = perTier[k] ?? 0; if (left >= c) { left -= c; x = k * (W + GX) - GX } else { x = (k - 1) * (W + GX) + (W * left) / Math.max(1, c); break } }
      return Math.min(w, x)
    }
    const known = this.s.players.filter(q => q.alive && q.id !== barbId(this.s) && (q.id === this.my || p.met.includes(q.id)))
    const unknown = this.s.players.filter(q => q.alive && q.id !== barbId(this.s) && q.id !== this.my && !p.met.includes(q.id)).length
    const count = (q: typeof p) => q.techs.filter(x => !TECHS[x].repeat).length
    const marks = known.slice().sort((a, b) => count(a) - count(b)).map((q, k) => {
      const n = NATIONS[q.nation], mine = q.id === this.my
      return `<i class="${mine ? 'me' : ''}" style="left:${barX(count(q))}px;--c:${n.css};top:${mine ? 0 : 4 + (k % 2) * 4}px"${tip(`${n.name}${mine ? ' (vy)' : ''}|${count(q)} technologií, ${ERAS[q.era].name.toLowerCase()}.`)}><img src="${portraitUrl(q.nation)}" alt=""></i>`
    }).join('')
    const bar = `<div class="techbar" style="width:${w}px"${tip(`Postup výzkumu|Kde ve stromu stojíte vy a rody, které znáte.${unknown ? ` Neznámých rodů: ${unknown}.` : ''}`)}>${Array.from({ length: tiers }, (_, k) => `<span style="left:${k * (W + GX)}px;width:${W}px"></span>`).join('')}${marks}</div>`
    this.open('tech', `${ic('sci')}Strom technologií`, `<div class="treewrap" onwheel="if(!event.shiftKey&&Math.abs(event.deltaY)>Math.abs(event.deltaX)){this.scrollLeft+=event.deltaY;event.preventDefault()}"><div class="tree" style="width:${w}px;height:${hh}px"><svg width="${w}" height="${hh}">${lines}</svg>${cards}</div>${bar}</div>
      <p class="tree-help">${esc(`Klik: zkoumat či naplánovat cestu · Shift + klik: zařadit za plán · kolečko: posun stromu do stran · knížka na kartě: heslo v encyklopedii · heuréka: úkol v bublině, −${share} % · věda ${inc.sci} za tah.${p.techQueue.length ? ` Ve frontě: ${p.techQueue.map(q => TECHS[q].name).join(' → ')}.` : ''}${p.progress && !p.research ? ` Nastřádáno ${p.progress} bodů.` : ''}`)}</p>`)
    // Posun do stran: po překreslení zůstane, kde byl; při otevření najede na první sloupec s neobjevenou technologií.
    const wrap = document.querySelector<HTMLElement>('.treewrap')
    const open1 = Math.min(TECH_COLS, ...TECH_IDS.filter(x => !p.techs.includes(x)).map(col))
    if (wrap) wrap.scrollLeft = keepScroll ?? Math.max(0, (open1 - 2) * (W + GX))
  }

  /** Tradice: trvalé výhody za nastřádanou kulturu. */
  showTraditions(): void {
    const p = this.me
    const ready = traditionReady(p)
    const cost = traditionCost(p.traditions.length)
    const cult = citiesOf(this.s, this.my).reduce((a, c) => a + cityYields(this.s, c).culture, 0)
    const left = Math.max(0, cost - p.culture)
    const recTrad = this.app.hints ? traditionAdvice(p, 'peace') : null
    // Důvod rady: co tradice přinese právě tomuhle rodu, spočítané z jeho sídel a vojska.
    const nC = citiesOf(this.s, p.id).length
    const perCity = (n: number, what: string) => `při ${nC}${NB}${nC === 1 ? 'sídle' : 'sídlech'} to dělá +${n * nC} ${what} za tah`
    const tradWhy = (id: TraditionId): string => ({
      militia: 'každé vaše sídlo dostane posádku zdarma',
      warrior: 'vojsko zrychlí a další jednotky budou levnější',
      raiders: 'plenění cizích polí začne živit tažení',
      campaign: 'vojsko se na cizím území vyléčí dřív',
      stores: perCity(1, 'jídla'),
      settlers: 'každé další sídlo začne o krok napřed',
      builders: 'hrabáči stihnou víc polí',
      craft: perCity(1, 'výroby'),
      scribes: perCity(1, 'vědy'),
      feasts: perCity(2, 'kultury'),
      chroniclers: 'hranice sídel porostou rychleji',
      stargazers: perCity(1, 'vědy'),
      trade: perCity(2, 'žaludů'),
      merchants: 'každá trhová ves začne vynášet víc',
      sea: 'plavidla a vory doplují dál',
      fishers: 'loviště a přístaviště vynesou víc',
    } as Record<TraditionId, string>)[id]
    const recTradWar0 = this.app.hints ? traditionAdvice(p, 'war') : null
    const recTradWar = recTradWar0 !== recTrad ? recTradWar0 : null
    // Čtyři větve vedle sebe; v každé je na řadě vždy jen nejvyšší nepřijatá tradice.
    const open = openTraditions(p)
    const cards = BRANCH_IDS.map(b => {
      const list = branchOf(b).map((id, k) => {
        const has = p.traditions.includes(id), next = open.includes(id)
        return `<div class="trad ${has ? 'done' : next && ready ? 'avail' : next ? 'next' : 'locked'}${id === recTrad ? ' rec' : ''}" ${!has && next && ready ? `data-a="trad" data-v="${id}"` : ''}${tip(has ? `${TRADITIONS[id].name}|Přijato.` : next ? `${TRADITIONS[id].name}|Na řadě ve větvi ${BRANCHES[b].name}.${id === recTrad ? `\nTip rádce: ${tradWhy(id)}.` : ''}${id === recTradWar ? `\nTip pro válku: ${tradWhy(id)}.` : ''}` : `${TRADITIONS[id].name}|Nejdřív přijměte tradice nad ní.`)}>${id === recTrad ? recTipIcon() : ''}${id === recTradWar ? recWarIcon() : ''}<b>${has ? '✓ ' : `${k + 1}. `}${TRADITIONS[id].name}</b><small>${esc(TRADITIONS[id].desc)}</small></div>`
      }).join('')
      return `<div class="branch ${branchDone(p, b) ? 'done' : ''}"><h4>${BRANCHES[b].name}</h4><p>${esc(BRANCHES[b].desc)}</p>${list}<p class="fin">${branchDone(p, b) ? '✓ větev úplná' : `Celá větev: zlatý věk na ${GOLDEN_TURNS}${NB}tahů`}</p></div>`
    }).join('')
    const all = p.traditions.length >= TRADITION_IDS.length
    this.open('trad', `${ic('culture')}Tradice`, `<p>${esc(all ? 'Váš rod přijal všechny tradice.' : ready ? `Máte ${p.culture} kultury – vyberte si novou tradici (stojí ${cost}). Platí pro celý rod a napořád. Ve větvi se postupuje odshora; všechny tradice se za hru stihnout nedají.` : `Další tradice stojí ${cost} kultury, máte ${p.culture}.${cult > 0 ? ` Při ${cult} kultury za tah to bude za ${Math.ceil(left / cult)} tahů.` : ' Vaše města zatím žádnou kulturu nedávají.'} Kulturu zvyšují totemy a svatyně.`)}</p>
      <div class="trads">${cards}</div>`, undefined, '1180px')
  }

  /** Věcné oznámení (na rozdíl od `showPopup` bez hvězdy a „Výborně“). */
  showNotice(title: string, text: string): void {
    this.open('popup', esc(title), `<p style="font-size:21px;line-height:1.3">${esc(text)}</p>`, `<button class="btn big" data-a="close">Rozumím</button>`, '620px')
  }

  showPopup(title: string, text: string): void {
    this.open('popup', `${ic('star')}${esc(title)}`, `<p style="font-size:21px;line-height:1.3">${esc(text)}</p>`, `<button class="btn big" data-a="close">Výborně</button>`, '620px')
  }

  /** Projekt Starý dub v horní liště: stav vlastního stromu, nebo výstraha před cizím; klik otevře přehled. */
  private oakChip(): string {
    const s = this.s, mine = oakOf(s, this.my), others = knownOaks(s, this.my).filter(o => o.owner !== this.my), slings = slingsOf(s, this.my)
    if (!mine && !others.length && !slings.length && !this.me.techs.includes('calendar')) return ''
    const ready = oakGrown(mine) ? slings.filter(q => q.ready <= s.turn).length : 0
    const threat = others.some(o => atWar(s, this.my, o.owner) || oakGrown(o))
    const label = mine ? (oakGrown(mine) ? `${ready}${NB}/${NB}${slings.length}` : `${oakLeft(s, mine)}${NB}t.`) : others.length ? '!' : `${slings.length}`
    const text = mine ? (oakGrown(mine) ? `Váš Starý dub nese obří žaludy. Nabitých praků: ${ready} z ${slings.length}.` : `Váš ${oakStageName(mine).toLowerCase()} dospěje asi za ${oakLeft(s, mine)} tahů${this.me.oakWork ? '' : ' (projekt je pozastaven)'}.`) : others.length ? 'Starý dub roste jinému rodu.' : 'Praky stojí, strom ještě ne.'
    return `<div class="stat clickable ${ready && this.me.gold >= OAK.shot ? 'need' : ''}" data-a="oak" style="color:var(${mine ? '--gold' : threat ? '--bad' : '--text'})"${tip(`Projekt Starý dub|${text}${others.length && mine ? ` Cizích stromů: ${others.length}.` : ''}\nKliknutím otevřete přehled.`)}><img src="${UI}b_oak.png" alt="" style="height:20px;image-rendering:pixelated;vertical-align:-4px;margin-right:4px">${label}</div>`
  }

  /** Přehled Projektu Starý dub: vlastní strom, praky s tlačítkem míření a stromy ostatních rodů. */
  showOak(): void {
    const s = this.s, mine = oakOf(s, this.my), slings = slingsOf(s, this.my)
    const xy = (i: number) => `${i % s.W},${(i / s.W) | 0}`
    const go = (i: number) => `<button class="ibtn" data-a="oak-go" data-v="${i}"${tip('Ukázat na mapě')}>${ic('flag', 's')}</button>`
    const cost = oakCost(s), sci = playerIncome(s, this.my).sci, winter = isWinter(s)
    const turn = this.app.myTurn ? '' : 'disabled'
    const state = !mine || oakGrown(mine) ? ''
      : !this.me.oakWork ? 'Projekt je pozastaven: věda jde do výzkumu. Vložená věda ve stromu zůstává.'
      : winter ? `Zima: strom neroste a věda projektu se mění na žaludy (${Math.floor(sci * OAK.winterRate)} za tah). Na jaře poroste dál.`
      : this.me.gold < OAK.fee ? `Projekt stojí: v pokladně není ${OAK.fee} žaludů na tah. Věda jde zatím do výzkumu.`
      : `Projekt běží: věda ${sci} za tah jde do stromu, poplatek ${OAK.fee} žaludů za tah.`
    const toggle = !mine || oakGrown(mine) ? ''
      : this.me.oakWork ? `<button class="btn" data-a="oak-work" data-v="0" ${turn}${tip('Pozastavit projekt|Věda půjde zpět do výzkumu a poplatek se neplatí. Co už ve stromu je, zůstane.')}>${ic('sci', 's')}Věda do výzkumu</button>`
      : `<button class="btn primary" data-a="oak-work" data-v="1" ${turn}${tip(`Pokračovat v projektu|Věda půjde do stromu. Stojí ${OAK.fee} žaludů za tah.`)}>${ic('sci', 's')}Věda do stromu</button>`
    const plantErr = oakPlantBlock(s, this.my)
    const tree = mine
      ? `<div class="goal ${oakGrown(mine) ? 'done' : ''}"><img src="${UI}b_oak.png" alt="" style="height:36px;image-rendering:pixelated"><div><b>${esc(oakStageName(mine))}</b> ${esc(`u sídla ${oakCity(s, mine)?.name ?? '?'}`)}<br>${esc(oakGrown(mine) ? 'Dospělý: nese obří žaludy a praky smějí střílet.' : `Vloženo ${mine.sci} z ${cost} vědy, do dospělosti asi ${oakLeft(s, mine)} ${turnsWord(oakLeft(s, mine))}. ${state} Nepřátelské pěší vojsko, které na stromě začne tah, ho o stupeň pokácí i s vloženou vědou.`)}${oakGrown(mine) ? '' : `<div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, 100 * mine.sci / cost)}%"></i></div>`}</div>${go(mine.tile)}${toggle}</div>`
      : `<p>${esc(plantErr ?? `Projekt Starý dub je vědecký projekt: sazenici zasadíte hned na kterékoli volné pole svého území a roste vaší vědou místo výzkumu. Stojí ${cost} vědy (při dnešní vědě asi ${Math.ceil(cost / Math.max(1, sci))} tahů) a ${OAK.fee} žaludů za každý tah. V zimě neroste a věda se mění na žaludy. Sázejte hluboko ve svém území, mimo dohled cizích čenichů.`)}</p>${plantErr ? '' : `<p><button class="btn primary" data-a="oak-plant" ${turn}${tip('Zasadit sazenici|Vyberete pole na mapě. Tím projekt začne a věda půjde do stromu.')}>${ic('flag', 's')}Vybrat pole pro sazenici</button></p>`}`
    const rows = slings.map(q => {
      const err = !this.app.myTurn ? 'Nejste na tahu.' : !mine ? 'Bez Starého dubu není čím střílet.' : !oakGrown(mine) ? 'Starý dub ještě nedospěl.' : q.ready > s.turn ? `Prak se nabíjí: ještě ${q.ready - s.turn} ${turnsWord(q.ready - s.turn)}.` : this.me.gold < OAK.shot ? `Odpal stojí ${OAK.shot} žaludů, máte ${this.me.gold}.` : ''
      return `<div class="goal"><img src="${UI}b_sling.png" alt="" style="height:36px;image-rendering:pixelated"><div><b>${esc(`Prak u sídla ${s.cities.find(c => c.id === q.city)?.name ?? '?'}`)}</b> <small>(${xy(q.tile)})</small><br>${esc(err || 'Nabitý a připravený.')}</div>${go(q.tile)}<button class="btn ${err ? '' : 'danger'}" data-a="oak-aim" data-v="${q.tile}" ${err ? 'disabled' : ''}${tip(`Zamířit|${err || `Vyberete cíl kdekoli na mapě. Odpal stojí ${OAK.shot} žaludů.`}`)}>${ic('war', 's')}Zamířit</button></div>`
    }).join('') || `<p>${esc(this.me.techs.includes('astronomy') ? 'Žádný prak nemáte. Velký žaludový prak vyrobí kterékoli sídlo, postavíte ho na kterékoli volné pole svého území a můžete jich mít víc.' : 'Velký žaludový prak odemkne Hvězdopravectví.')}</p>`
    // Rada k prakům: kdy má smysl stavět první a kolik jich pokladna uživí.
    const building = citiesOf(s, this.my).filter(c => [c.build, ...c.queue].some(it => it?.kind === 'building' && it.id === 'sling')).length
    const income = Math.max(0, playerIncome(s, this.my).gold)
    const fed = Math.max(1, Math.floor(income * OAK.reload / OAK.shot) + (this.me.gold >= OAK.shot * 3 ? 1 : 0))
    const slingAdvice = !this.me.techs.includes('astronomy') ? ''
      : !mine ? (slings.length || building ? 'Rada: praky bez stromu nestřílejí a nepřítel je vyplení jako první. Dokud strom nestojí, stavte raději něco jiného.' : 'Rada: s\u00a0prakem počkejte, až bude strom zasazený. Bez stromu nestřílí a nepřítel ho vyplení jako první.')
      : !oakGrown(mine) ? (slings.length + building ? 'Rada: jeden prak do dospělosti stromu stačí. Další stavte, až strom ponese žaludy.' : `Rada: teď je čas na první prak. Strom dospěje asi za ${oakLeft(s, mine)} tahů; zadejte prak v\u00a0sídle s\u00a0vysokou výrobou dál od hranice, ať je hotový včas.`)
      : !(slings.length + building) ? 'Rada: strom nese žaludy, ale není čím střílet. Zadejte prak hned, v\u00a0sídle s\u00a0nejvyšší výrobou dál od hranice.'
      : slings.length + building < Math.min(4, fed) ? `Rada: pokladna uživí víc praků. Každý prak spotřebuje ${OAK.shot} žaludů za ${OAK.reload} tahů; s\u00a0příjmem ${income} za tah uživíte ${Math.min(4, fed)}.`
      : slings.length + building > fed ? `Rada: další prak teď nestavte. Každý spotřebuje ${OAK.shot} žaludů za ${OAK.reload} tahů a příjem ${income} za tah tolik odpalů nezaplatí.`
      : ''
    const others = knownOaks(s, this.my).filter(o => o.owner !== this.my).map(o => {
      const n = NATIONS[s.players[o.owner].nation], war = atWar(s, this.my, o.owner)
      return `<div class="goal"><img src="${UI}b_oak.png" alt="" style="height:28px;image-rendering:pixelated"><div><b style="color:${n.css}">${esc(n.name)}</b>: ${esc(`${oakStageName(o).toLowerCase()}${oakGrown(o) ? ' – dospělý, jejich praky dostřelí kamkoli' : `, dospěje asi za ${oakLeft(s, o)} tahů`}${war ? '. Jste ve válce: pěší vojsko, které na stromě začne tah, ho pokácí.' : '.'}`)}</div>${go(o.tile)}</div>`
    }).join('')
    // Hlášení podává stařešina vlastního rodu: jedna strohá věta podle toho, jak projekt stojí.
    const nat = NATIONS[this.me.nation]
    const report = !this.me.techs.includes('calendar') ? 'Kalendář hvozdu ještě neznáme. Bez něj strom nezasadíme.'
      : !mine ? 'Půda je připravená. Čekáme na váš rozkaz.'
      : !oakGrown(mine) ? (!this.me.oakWork ? 'Strom čeká. Učenci se vrátili k výzkumu.' : winter ? 'Je zima. Strom spí a učenci počítají žaludy.' : `Strom roste. Do dospělosti zbývá asi ${oakLeft(s, mine)} ${turnsWord(oakLeft(s, mine))}.`)
      : !slings.length ? 'Strom nese. Není čím střílet.'
      : slings.some(q => q.ready <= s.turn) ? 'Strom nese. Praky čekají na cíl.' : 'Strom nese. Praky se nabíjejí.'
    const elder = `<div class="contact elder" style="--c:${nat.css}"><img class="p" src="${elderUrl(this.me.nation)}" alt=""><div><small>${esc(`stařešina rodu ${nat.name}`)}</small><p class="quote">${esc(`„${report}“`)}</p></div></div>`
    this.open('oak', `<img src="${UI}b_oak.png" alt="" style="height:22px;image-rendering:pixelated;vertical-align:-4px;margin-right:6px">Projekt Starý dub`, `
      ${elder}
      <h4>Strom</h4>${tree}
      <h4>Velké žaludové praky</h4>${rows}${slingAdvice ? `<p class="sub">${ic('tip', 's')}${esc(slingAdvice)}</p>` : ''}
      ${others ? `<h4>Stromy ostatních rodů</h4>${others}` : ''}
      <p class="sub" style="color:var(--muted);margin-top:10px">${esc(`Zásah zničí jednotky na cílovém poli a vezme ${OAK.splash} životů jednotkám kolem. Sídlo ztratí ${OAK.pop} obyvatel, palisády a ${OAK.ruin} stavby; sídlo s nejvýš ${OAK.pop} obyvateli zanikne a sídelní město se vám počítá jako dobyté. Kraj na ${OAK.wild} tahů zaroste houštím. ${BUILDINGS.shelter.name} zásah zeslabí: sídlo ztratí jen ${OAK.shelterPop} obyvatele a palisády a nezanikne.`)}</p>`, undefined, '640px')
  }

  /** Okno Projektu Starý dub: jiný rod zasadil strom, nebo padl první obří žalud. Mluví stařešina toho rodu. */
  showOakAlert(by: number, kind: 'planted' | 'first', text: string): void { diplo.showOakAlert(this, by, kind, text) }

  /** Výstraha: Velký sněm dostavěl nebo dobyl jiný rod. */
  showWarAlert(by: number): void { diplo.showWarAlert(this, by) }
  showFallAlert(by: number, city: number, name: string): void { diplo.showFallAlert(this, by, city, name) }
  showWonderAlert(by: number, taken: boolean): void { diplo.showWonderAlert(this, by, taken) }

  showDiplo(msg = ''): void { diplo.showDiplo(this, msg) }
  showTrade(): void { showTrade(this) }

  /** Svobodné kmeny jako karty do okna Diplomacie: druh, vztah v bodech, výhoda a ikona úkolu; podrobnosti v bublině. */
  stateCards(): string { return diplo.stateCards(this) }

  /** První setkání s rodem, které hráč ještě neviděl: otevře okno s vůdcem a prvními diplomatickými kroky. */
  checkContacts(): void { if (this.app.watching) return; this.checkFate(); diplo.checkContacts(this) }

  /** Města, u kterých už okno s volbou osudu jednou vyskočilo (znovu ho otevře klik na jmenovku města). */
  private fateAsked = new Set<number>()
  /** Právě dobytý svobodný kmen, o kterém hráč ještě nerozhodl: otevře okno s volbou. */
  checkFate(): void {
    if (this.modalOpen || this.s.over || !this.app.inGame || !this.app.myTurn || this.app.busy) return
    const c = this.s.cities.find(o => o.fallen?.by === this.my && !this.fateAsked.has(o.id))
    if (c) { this.fateAsked.add(c.id); this.showFate(c) }
  }

  /** Okno po dobytí svobodného kmene: připojit, podrobit, nebo (cizí poddané) osvobodit. */
  showFate(c: City): void {
    const f = c.fallen
    if (!f) return
    const s = this.s, st = f.state, k = STATE_KINDS[st.kind], lord = st.lord ?? -1
    const gain: Record<StateFate, string> = {
      annex: `Město s ${c.pop} obyvateli a palisádami`,
      vassal: `${bonusText(st.kind, LORD_LEVEL)}, bez starostí o město`,
      free: `Spojenec: ${bonusText(st.kind, 2)}`,
    }
    const cards = fateOptions(s, c).map(o => `<div class="fate">
        <h4>${esc(FATES[o].name)}</h4>
        <b>${esc(gain[o])}</b>
        <p class="sub">${esc(FATES[o].desc)}</p>
        <button class="btn" data-a="state-fate" data-v="${c.id}:${o}">${esc(FATES[o].name)}</button>
      </div>`).join('')
    this.open('fate', `${ic(k.icon)}${esc(`${c.name} padl – co s ním?`)}`, `
      ${fateFilm(this.me.nation, seasonOf(s))}<p>${esc(`Dobyli jste ${k.name} svobodný kmen.${lord >= 0 && lord !== this.my ? ` Byl podrobený (${NATIONS[s.players[lord].nation].name}).` : ''} Jeho posádka (${guardText(st.guard) || 'domobrana'}) složila zbraně; když město necháte samostatné, bude ho hájit dál.`)}</p>
      <div class="fates">${cards}</div>
      <p class="sub">${esc(`Bez rozhodnutí se město na konci tahu připojí. Okno znovu otevřete kliknutím na jmenovku města. Podrobený kmen hlídejte bojovou jednotkou do ${KEEP_RANGE} polí od města.`)}</p>`,
      `<button class="btn" data-a="close">Rozhodnu později</button>`, '720px')
  }

  /**
   * Okno prvního setkání: kdo to je, jak si stojí a co s tím. Nabízí jen kroky, které hra už umí (dar, okno
   * diplomacie), takže nemění pravidla ani rovnováhu.
   */
  showContact(pid: number, msg = ''): void { diplo.showContact(this, pid, msg) }

  /** Ukáže další nabídku (mír, spojenectví), která čeká na hráče u počítače. */
  checkOffers(): void {
    const my = this.my
    const o = this.s.offers.find(x => x.to === my)
    if (!o || this.modalOpen || this.s.over || !this.app.myTurn) return
    const p = this.s.players[o.from]
    const n = NATIONS[p.nation]
    if (o.kind === 'ally') {
      const foe = this.s.players[o.vs!]
      // Zastaralou nabídku příkaz jen odklidí.
      if (!foe.alive || !atWar(this.s, o.from, o.vs!) || atWar(this.s, my, o.from) || atWar(this.s, my, o.vs!)) { this.app.answerOffer(o.from, false); if (!this.s.offers.includes(o)) this.checkOffers(); return }
      sfx('quest')
      this.open('offer', `${n.name} žádají o pomoc`, `<div style="display:flex;gap:14px"><img src="${portraitUrl(p.nation)}" style="width:96px;height:96px;border:2px solid ${n.css}" alt=""><div><p>${esc(`„${voice(p.nation, 'help', 'Válčíme s rodem {foe}. Přidejte se k nám a budeme vám přáteli.', this.s.turn + o.from).replace('{foe}', NATIONS[foe.nation].name)}“ vzkazuje ${n.leader}.`)}</p><p style="color:var(--muted)">${esc(`Přijetí znamená válku s rodem ${NATIONS[foe.nation].name}; ${n.name} vás pak 25 tahů nenapadnou a vztah se výrazně zlepší. Odmítnutí vztah mírně zhorší.`)}</p></div></div>`,
        `<button class="btn" data-a="offer-no" data-v="${o.from}">Odmítnout</button><button class="btn" data-a="offer-yes" data-v="${o.from}">Přidat se do války</button>`, '640px')
      return
    }
    const face = `<img src="${portraitUrl(p.nation)}" style="width:96px;height:96px;border:2px solid ${n.css}" alt="">`
    const stale = () => { this.app.answerOffer(o.from, false); if (!this.s.offers.includes(o)) this.checkOffers() }
    if (o.kind === 'embassy') {
      if (atWar(this.s, my, o.from) || hasEmbassy(this.s, my, o.from)) { stale(); return }
      const w = embassyWord(), poor = this.me.gold < EMBASSY_COST
      sfx('quest')
      this.open('offer', `${n.name}: ${w.nom.toLowerCase()}`, `<div style="display:flex;gap:14px">${face}<div><p>${esc(`„${voice(p.nation, 'embassy', 'Pošleme k vám své posly a vy k nám své. Ať spolu mluvíme dřív, než bude pozdě.', this.s.turn + o.from)}“ vzkazuje ${n.leader}.`)}</p><p style="color:var(--muted)">${esc(`Každá strana zaplatí ${EMBASSY_COST} žaludů.${p.human ? '' : ` Vztah se zlepší o ${attitudeGain(p, EMBASSY_ATT)}.`} Uvidíte jejich hlavní město${p.human ? '' : ' a jejich vztahy k ostatním'} a půjde sjednat otevřené hranice a spojenectví.${poor ? ` Teď máte jen ${this.me.gold} žaludů.` : ''}`)}</p></div></div>`,
        `<button class="btn" data-a="offer-no" data-v="${o.from}">Odmítnout</button><button class="btn" data-a="offer-yes" data-v="${o.from}" ${poor ? 'disabled' : ''}>${esc(`Přijmout (−${EMBASSY_COST})`)}</button>`, '640px')
      return
    }
    if (o.kind === 'view') {
      if (atWar(this.s, my, o.from) || this.me.viewed?.[o.from]) { stale(); return }
      sfx('quest')
      this.open('offer', `${n.name} nabízejí výměnu pohledu`, `<div style="display:flex;gap:14px">${face}<div><p>${esc(`„${voice(p.nation, 'view', 'Ukážeme vám, kde stojí naše města, když nám ukážete svá.', this.s.turn + o.from)}“ vzkazuje ${n.leader}.`)}</p><p style="color:var(--muted)">${esc(`Oba rody uvidí polohu měst toho druhého a okolí do ${VIEW_RADIUS} polí.`)}</p></div></div>`,
        `<button class="btn" data-a="offer-no" data-v="${o.from}">Odmítnout</button><button class="btn" data-a="offer-yes" data-v="${o.from}">Vyměnit</button>`, '600px')
      return
    }
    if (o.kind === 'borders') {
      if (atWar(this.s, my, o.from) || openBorders(this.s, my, o.from)) { this.app.answerOffer(o.from, false); if (!this.s.offers.includes(o)) this.checkOffers(); return }
      sfx('quest')
      this.open('offer', `${n.name} žádají o otevření hranic`, `<div style="display:flex;gap:14px"><img src="${portraitUrl(p.nation)}" style="width:96px;height:96px;border:2px solid ${n.css}" alt=""><div><p>${esc(`„${voice(p.nation, 'borders', 'Naše vojska potřebují projít vaší zemí. Otevřete nám hranice a my otevřeme své vám.', this.s.turn + o.from)}“ vzkazuje ${n.leader}.`)}</p><p style="color:var(--muted)">${esc(`Na ${OPEN_TURNS} tahů smí vojsko obou rodů na území toho druhého.${p.human ? '' : ' Přijetí vztah zlepší, odmítnutí ho mírně zhorší.'}`)}</p></div></div>`,
        `<button class="btn" data-a="offer-no" data-v="${o.from}">Odmítnout</button><button class="btn" data-a="offer-yes" data-v="${o.from}">Otevřít hranice</button>`, '640px')
      return
    }
    if (!atWar(this.s, my, o.from)) { this.app.answerOffer(o.from, false); if (!this.s.offers.includes(o)) this.checkOffers(); return }
    sfx('quest')
    this.open('offer', `${n.name} nabízejí mír`, `${peaceFilm(p.nation, this.me.nation, seasonOf(this.s))}<div style="display:flex;gap:14px"><img src="${portraitUrl(p.nation)}" style="width:96px;height:96px;border:2px solid ${n.css}" alt=""><p>${esc(`„${voice(p.nation, 'peace', 'Dost krve bylo prolito. Složme zbraně a každý ať si ponechá, co drží.', this.s.turn + o.from)}“ vzkazuje ${n.leader}.`)}<br><span style="color:var(--muted)">${esc('Mír: boje skončí a každý si ponechá, co drží.')}</span></p></div>`,
      `<button class="btn" data-a="offer-no" data-v="${o.from}">Odmítnout</button><button class="btn" data-a="offer-yes" data-v="${o.from}">Přijmout mír</button>`, '600px')
  }

  /** Návod pro začátek: první záložka encyklopedie (klávesa H). */
  showHelp(): void { this.showPedia('guide') }

  /** Encyklopedie; `at` je záložka, případně „záložka:heslo“, na které se má okno otevřít. */
  showPedia(at = 'units'): void {
    const [t, id] = at.split(':')
    const tab = (PEDIA_TABS.some(([k]) => k === t) ? t : 'units') as PediaTab
    // Ve hře se encyklopedie otevírá očima vlastního rodu; přepnutí na jiný vydrží, dokud je okno otevřené.
    if (this.app.inGame && this.modalKind !== 'pedia') this.pediaKin = this.me.nation
    // Odkaz na zvláštní jednotku jiného rodu (z karty rodu) přepne encyklopedii na něj, jinak by heslo chybělo.
    if (tab === 'units' && id && UNITS[id as UnitId]?.nation) this.pediaKin = UNITS[id as UnitId].nation!
    this.pediaTab = tab
    // Jména jednotek a slovo pro sídlo patří zvolenému rodu jen po dobu kreslení okna, hra dál mluví řečí hráče.
    const before = currentViewer()
    setViewer(this.pediaKin)
    this.open('pedia', `${ic('book')}Encyklopedie`, pediaHtml(tab, this.pediaKin), undefined, '1180px')
    setViewer(before)
    const el = id ? this.modal.querySelector<HTMLElement>(`#pd-${tab}-${id}`) : null
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('hit') }
  }

  /** Úvodní návod po stránkách. */
  showGuide(_page = 0): void { this.showPedia('guide') }

  showGameOver(): void {
    const s = this.s, o = s.over!
    // Vítěz čte svůj text; lidský hráč, který nevyhrál, čte ten druhý.
    const mine = o.winner === this.my || !s.players[o.winner]?.human
    const won = o.won && mine
    const title = mine ? o.title : 'Porážka'
    const text = mine ? o.text : o.other ?? o.text
    const multi = s.players.filter(p => p.human).length > 1
    const rows = s.players.filter(p => p.id !== barbId(s)).map(p => `<tr><td style="color:${NATIONS[p.nation].css}">${NATIONS[p.nation].name}${p.alive ? '' : ' †'}</td><td>${score(s, p.id)}</td><td>${citiesOf(s, p.id).length}</td><td>${p.techs.length}</td><td>${marvelsOf(s, p.id).length}</td></tr>`).join('')
    // Poslední slovo má rod: poraženému hráči vítěz, vítězi nejsilnější soupeř, který zůstal naživu.
    const rival = s.players.filter(p => p.id !== barbId(s) && p.id !== this.my && p.alive).sort((a, b) => score(s, b.id) - score(s, a.id) || a.id - b.id)[0]
    const speaker = won ? rival : o.winner >= 0 && o.winner !== this.my && o.winner !== barbId(s) ? s.players[o.winner] : undefined
    const line = speaker ? voice(speaker.nation, won ? 'lose' : 'win') : ''
    const last = line && speaker ? `<p class="overquote" style="--c:${NATIONS[speaker.nation].css}"><img src="${portraitUrl(speaker.nation)}" alt=""><span>${esc(`„${line}“`)}<small>${esc(`${NATIONS[speaker.nation].leader}, ${NATIONS[speaker.nation].title}`)}</small></span></p>` : ''
    const victor = o.winner >= 0 && o.winner !== barbId(s) ? s.players[o.winner].nation : null
    this.open('over', esc(multi && won ? `${NATIONS[this.me.nation].name}: ${title}` : title), `${overFilm(won ? this.me.nation : victor, won ? null : this.me.nation, seasonOf(s))}<div style="display:flex;gap:16px"><img src="${won ? portraitUrl(this.me.nation) : `${UI}em_barb.png`}" style="width:144px;height:144px;flex:none;border:3px solid ${won ? 'var(--gold)' : 'var(--bad)'}" alt=""><div><p style="font-size:19px">${esc(text)}</p>
      <p style="color:var(--muted)">${esc(`Hra skončila v tahu ${Math.min(s.turn, s.maxTurns)}. Obtížnost: ${DIFFICULTY[s.difficulty].name.toLowerCase()}.`)}</p></div></div>${last}
      <table class="scores"><tr><th>Rod</th><th>Skóre</th><th>Města</th><th>Technologie</th><th>Divy</th></tr>${rows}</table>`,
    `<button class="btn big" data-a="over-menu">Hlavní menu</button>`, '760px')
  }
}

void itemName

/** Popis sestavení jako odkaz na GitHub (nová karta); bez známého repozitáře jen text. */
export function buildHtml(capital = false): string {
  const l = buildLabel(), text = esc(capital ? l[0].toUpperCase() + l.slice(1) : l), url = buildUrl()
  return url ? `<a class="buildlink" href="${esc(url)}" target="_blank" rel="noopener"${tip('Otevřít na GitHubu')}>${text}</a>` : text
}
