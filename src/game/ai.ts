// Umělá inteligence soupeřů a krysáků.
import { TUNE, THRONE_REFILL, OAK, SQUIRREL, SWAN, BUILDINGS, DIFFICULTY, IMPROVEMENTS, NATION_BUILDING, NATIONS, PERSONAS, RESOURCES, TECHS, TERRAIN, UNITS, unitFor, type BuildingId, type PersonaDef, type PersonaId, type TechId, type UnitId } from './data.ts'
import { hexDist } from './hex.ts'
import { rand, randInt } from './rng.ts'
import { log } from './log.ts'
import {
  assignWorkers, atWar, attack, availableTechs, isEngine, slotOf, buy, buyCost, canBuildBuilding, canBuildUnit, canFoundCity, cityAt, citiesOf, cityFull, cityTotal, cityWalls, wallFactor, cityStrength, cityYields, unitStrength, SIEGE_UNITS,
  declareWar, ATT, allyBar, diploLock, isWinter, isOpenWater, seasonAt, seasonOf, foundCity, idx, headcount, mergeTargets, mergeUnits, unitSize, BORDER_MAX, CITY_GAP, popCap, pillage, pillageBlock, recommendJob, jobPending, isCivilian, isCoastal, isNaval, isWater, stopUnit, itemCost, killUnit, makePeace, makeUnit, militaryAt, militaryPower, moveUnit, neighbors,
  note, pathMap, pathTo, playerIncome, previewAttack, score, startWork, tileYield, tilesWithin, unitsAt, unitsOf, updateVisibility, emit,
  adoptTradition, traditionAdvice, traditionReady, techPath, canWork, followAll, hasRoad, hasTech, isEmbarked, maxMoves, resourceCap, resourceVisible, unitsNeeding, upgradeBlock, upgradeCost, upgradeUnit,
  type PathMap, swapBlock, swapUnits, isIce, swanCities, canRunProject, throneGuards, strangersInSight, kinSiteBlock, openBorders, signOpenBorders, OPEN_AT, allied, hasEmbassy, openEmbassy, shiftAttitude, noteAll, EMBASSY_COST, EMBASSY_MIN } from './rules.ts'
import { acornBlock, fireAcorn, oakGrown, oakOf, slingsOf } from './oak.ts'
import { giveGold } from './diplo.ts'
import { stateAttacked, stateCities, stateHostile, stateLevel } from './states.ts'
import { cityTradeTargets, establishRoute, routeFree, routesBetween, tradeBlock, tradeSpot, tradeTargets } from './trade.ts'
import { barbId, type BuildItem, type City, type GameState, type JobId, type Player, type Unit } from './types.ts'

/** Povaha, podle které se rod rozhoduje; lidskému hráči radí stavitel. */
const per = (p: Player): PersonaDef => PERSONAS[p.personality as PersonaId] ?? PERSONAS.builder

export function aiTurn(s: GameState, pid: number): void {
  const p = s.players[pid]
  if (!p.alive) return
  updateVisibility(s, pid)
  // Když počítač hraje za člověka (rychlý posun partie), vybere za něj i tradice: jinak by kultura ležela ladem.
  if (p.human) while (traditionReady(p) && traditionAdvice(p)) adoptTradition(s, p, traditionAdvice(p)!)
  aiResearch(s, p)
  aiDiplomacy(s, p)
  for (const c of citiesOf(s, pid)) aiCityBuild(s, p, c)
  const claimed = new Set<number>()
  // Koho na ledu zastihlo tání a naloďovat se nechystal, míří nejkratší cestou na břeh.
  for (const u of unitsOf(s, pid)) if (!isNaval(u) && !u.sea && u.moves > 0 && isOpenWater(s, s.tiles[idx(s, u.x, u.y)])) comeAshore(s, u)
  for (const u of unitsOf(s, pid)) {
    if (!s.units.includes(u)) continue
    if (u.type === 'settler') aiSettler(s, p, u, claimed)
    else if (u.type === 'worker') aiWorker(s, p, u, claimed)
    else if (u.type === 'trader') aiTrader(s, p, u)
  }
  aiHuts(s, p)
  aiAcorns(s, p)
  if (s.over) return
  aiMilitary(s, p)
  aiNavy(s, p)
  // Komu po tažení zbyl pohyb na cizím vylepšeném poli, ten plení.
  for (const u of unitsOf(s, pid)) if (s.units.includes(u) && !pillageBlock(s, u)) pillage(s, u)
  aiSpend(s, p)
}

/** Jednotka na vodě dopluje na nejbližší souš, kam se dostane (počítá se čas, pak utracený pohyb). */
function comeAshore(s: GameState, u: Unit): void {
  const pm = pathMap(s, u)
  let best = -1, bv = Infinity
  for (let i = 0; i < pm.dist.length; i++) {
    if (pm.dist[i] === Infinity || !pm.stop[i] || isWater(s.tiles[i])) continue
    const v = pm.turns[i] * 100 + pm.dist[i]
    if (v < bv) { bv = v; best = i }
  }
  if (best >= 0) moveUnit(s, u, best % s.W, (best / s.W) | 0)
}

/** Rod, kterému se vyplatí moře: Thalassové vždy, v souostroví všichni. */
const seafarer = (s: GameState, p: Player): boolean => p.nation === 'thal' || s.scenario === 'islands'

/** Od kolika objevených technologií má cesta ke Kalendáři hvozdu přednost před pořadím povahy. */
const OAK_FROM = 14

function aiResearch(s: GameState, p: Player): void {
  if (p.research) return
  const avail = availableTechs(p)
  if (!avail.length) return
  let order = per(p).research
  if (seafarer(s, p)) order = ['sailing', 'fishing', ...(p.techs.length >= 5 ? ['navigation' as TechId] : []), ...order]
  // Cíl hry je Starý dub: po základech jde rod ke Kalendáři hvozdu nejkratší cestou, ať strom stihne dorůst a střílet.
  const toOak = p.techs.length >= OAK_FROM && !hasTech(p, 'calendar') ? techPath(p, 'calendar').find(t => avail.includes(t)) : undefined
  p.research = toOak ?? order.find(t => avail.includes(t)) ?? avail[0]
}

// ---------------------------------------------------------------- diplomacie

function majors(s: GameState, p: Player): Player[] {
  return s.players.filter(q => q.id !== p.id && q.id !== barbId(s) && q.alive)
}

export function warDuration(s: GameState, p: Player): number { return s.turn - p.lastWarTurn }

/** Přijme AI nabídku míru od hráče `from`? */
export function aiAcceptsPeace(s: GameState, aiId: number, from = 0): boolean {
  const p = s.players[aiId]
  // Kdo drží Velký sněm nebo mu dorůstá Starý dub, s tím se mír neuzavírá.
  if (s.mission.wonderBy === from || oakRising(s, from)) return false
  if (warDuration(s, p) < 6) return false
  const mine = militaryPower(s, aiId), theirs = militaryPower(s, from)
  if (mine < theirs * 1.35) return true
  return warDuration(s, p) >= 20
}

/** Proč počítač mír odmítá a kdy by ho přijal – věta pro hráče. Prázdná, když by přijal. */
export function peaceRefusal(s: GameState, aiId: number, from = 0): string {
  if (aiAcceptsPeace(s, aiId, from)) return ''
  const p = s.players[aiId]
  if (s.mission.wonderBy === from) return 'Dokud držíte Velký sněm, mír s vámi neuzavřou.'
  if (oakRising(s, from)) return 'Dokud vám roste Starý dub, mír s vámi neuzavřou.'
  const d = warDuration(s, p)
  if (d < 1) return 'Válka právě začala. O\u00a0míru začnou jednat nejdřív po 6\u00a0tazích.'
  if (d < 6) return `Válka trvá teprve ${d}\u00a0${d === 1 ? 'tah' : d >= 2 && d <= 4 ? 'tahy' : 'tahů'}. O\u00a0míru začnou jednat nejdřív po 6\u00a0tazích.`
  return `Jejich vojsko je výrazně silnější než vaše a\u00a0válka se jim daří. Přijmou, až vaše vojsko zesílí, nebo až válka potrvá 20\u00a0tahů (ještě ${20 - d}).`
}

/** Kolik tahů má vojsko počítače na to, aby k napadenému svobodnému kmeni došlo. */
const STATE_MARCH = 30
/** Je město pro hráče válečným cílem? U svobodného kmene rozhoduje nepřátelství s ním, ne válka s rodem. */
// Dubová tvrz v rukou strážců je cílem jen pro rod, který se na ně vypravil (jeho tažení míří právě tam).
const foeCity = (s: GameState, p: Player, c: City): boolean => c.state ? stateHostile(s, c, p.id) : c.throne && c.owner === barbId(s) ? p.siege?.city === c.id : p.war.includes(c.owner)

/** Rod s nejvyšším skóre, pokud vede aspoň o desetinu; jinak −1. */
function leader(s: GameState): number {
  const all = s.players.filter(q => q.alive && q.id !== barbId(s)).map(q => ({ id: q.id, v: score(s, q.id) })).sort((a, b) => b.v - a.v || a.id - b.id)
  return all.length >= 2 && all[0].v >= all[1].v * 1.1 ? all[0].id : -1
}

/** Vztah, od kterého počítač druhý rod nenapadne. */
const FRIEND = 40

function aiDiplomacy(s: GameState, p: Player): void {
  const aggro = DIFFICULTY[s.difficulty].aiAggro
  const k = per(p)
  const mine = militaryPower(s, p.id)
  const myMil = headcount(unitsOf(s, p.id).filter(u => !isCivilian(u)))
  // Jak daleko má k nejbližšímu městu soupeře; válka přes půl světa nedává smysl.
  const myCities = citiesOf(s, p.id)
  const reach = (q: Player): number => {
    let d = Infinity
    for (const a of myCities) for (const b of s.cities) if (b.owner === q.id) d = Math.min(d, hexDist(a.x, a.y, b.x, b.y))
    return d
  }
  const far = 16 + Math.floor(s.turn / 8)
  const brain = DIFFICULTY[s.difficulty].brain
  // Chytrý počítač ví, kdo vede: proti rodu s nejvyšším skóre je ochotnější jít do války a přidat se k cizí.
  const top = brain >= 2 && s.turn >= 40 ? leader(s) : -1
  const lead = (q: Player) => q.id === top && top !== p.id
  // Nejdřív sousedé: nejbližší a nejslabší soupeř je nejlákavější cíl.
  // Zášť: koho rod nenávidí, toho bere jako bližší cíl (při ATT.hate 2 váží vztah −50 jako deset polí).
  const spite = (q: Player) => ATT.hate * Math.max(0, -(p.attitude[q.id] ?? 0)) / 10
  const order = majors(s, p).map(q => ({ q, d: reach(q) })).sort((a, b) => (a.d + militaryPower(s, a.q.id) / 4 - (lead(a.q) ? 6 : 0) - spite(a.q)) - (b.d + militaryPower(s, b.q.id) / 4 - (lead(b.q) ? 6 : 0) - spite(b.q)) || a.q.id - b.q.id)
  for (const { q, d: dist } of order) {
    if (!p.met.includes(q.id)) continue
    const theirs = militaryPower(s, q.id)
    if (atWar(s, p.id, q.id)) {
      const dur = warDuration(s, p)
      // Mír se neuzavírá s držitelem sněmu, při slibném obléhání, a mezi počítači ani tehdy, když obléhá druhá strana.
      if (s.mission.wonderBy === q.id || oakRising(s, q.id) || pressing(s, p, q) || (!q.human && pressing(s, q, p))) continue
      if (mine >= theirs * 1.2 && dur < 45) continue
      if (dur >= 10 && (mine < theirs * k.peaceRatio || dur >= k.peaceAfter)) {
        if (q.human) {
          if (!s.offers.some(o => o.from === p.id && o.to === q.id) && s.turn % 4 === p.id % 4) s.offers.push({ from: p.id, to: q.id })
        } else if (militaryPower(s, q.id) < mine * 1.6 || dur >= k.peaceAfter) {
          log(s, p.id, 'mír', () => `s rodem ${nat(s, q.id)} po ${dur} tazích války: ${mine < theirs * k.peaceRatio ? `slabší vojsko (${Math.round(mine)} proti ${Math.round(theirs)})` : 'válka trvá dlouho'}${p.siege ? `, tažení na město ${cityName(s, p.siege.city)} ${p.siege.go ? 'bylo na cestě' : 'se chystalo'}` : ''}`)
          makePeace(s, p.id, q.id)
        }
      }
      continue
    }
    // Držitel Velkého sněmu vítězí za pár tahů: proti němu se zvedne každý, kdo na něj dosáhne, bez ohledu na smlouvy.
    if (s.mission.wonderBy === q.id && myMil >= 2 && dist <= far + 12) { log(s, p.id, 'válka', `rodu ${nat(s, q.id)}: drží Velký sněm`); declareWar(s, p.id, q.id); continue }
    // Komu dorůstá Starý dub, bude brzy střílet přes celý kraj: dokud strom nedospěl, jde se ho pokácet. Dospělý dub naopak odrazuje.
    if (oakRising(s, q.id) && myMil >= 2 && dist <= far + 12) { log(s, p.id, 'válka', `rodu ${nat(s, q.id)}: dorůstá mu Starý dub`); declareWar(s, p.id, q.id); continue }
    if (oakGrown(oakOf(s, q.id)) && slingsOf(s, q.id).length && !oakGrown(oakOf(s, p.id))) continue
    if (s.turn < (p.peaceUntil[q.id] ?? 0)) continue
    // Spojence ani přítele nenapadne.
    if (s.turn < p.pactUntil[q.id] || p.attitude[q.id] >= FRIEND) continue
    if (p.war.length > 0) continue
    let want = false
    // Soupeř, který staví div, je hrozbou pro každého.
    const wCity = s.cities.find(c => c.owner === q.id && c.build?.kind === 'building' && c.build.id === 'oak')
    const qWonder = !!wCity && wCity.prod > BUILDINGS.oak.cost * 0.5
    // Na stavitele sněmu se chystá tažení hned, jak stavbu začne; válka přijde, až bude vojsko připravené nebo stavba pokročí.
    if (wCity && myMil >= 3 && dist <= far + 8 && s.turn >= (p.peaceUntil[q.id] ?? 0) && (!p.siege || (p.siege.pre && p.siege.city !== wCity.id))) {
      p.siege = { city: wCity.id, go: false, since: s.turn, pre: true }
      log(s, p.id, 'tažení', `plán na město ${wCity.name} (${nat(s, q.id)}): staví Projekt Starý dub; vlastních jednotek ${myMil}`)
      continue
    }
    if (qWonder && mine >= theirs * 0.8 && myMil >= 3 && dist <= far + 8) want = true
    if (dist <= far && s.turn >= k.warFrom / aggro && myMil >= k.warMil && mine >= theirs * ((k.warRatio + 0.3) / aggro / (lead(q) ? 1.25 : 1))) want = rand(s) < k.warChance * aggro * (lead(q) ? 1.6 : 1) * (1 + ATT.hate * Math.max(0, -(p.attitude[q.id] ?? 0)) / 50)
    // Vypočítavý rod udeří na toho, kdo už válčí s někým jiným a nemá navrch.
    if (!want && k.dogpile > 0 && dist <= far && s.turn >= 20 / aggro && myMil >= 3 && mine >= theirs * 0.85 && q.war.some(w => w !== barbId(s) && w !== p.id && s.players[w].alive)) want = rand(s) < k.dogpile * aggro
    // Na vedoucí rod, který už s někým válčí, se přidá i povaha, která by jinak sama nezačala.
    if (!want && lead(q) && dist <= far && myMil >= 4 && mine >= theirs * 0.7 && q.war.some(w => w !== barbId(s) && w !== p.id && s.players[w].alive)) want = rand(s) < 0.12
    // Neopatrný počítač si hráče všímá méně: polovinu chutí k válce s ním nechá být.
    if (want && q.human && brain === 0 && !qWonder && rand(s) < 0.5) want = false
    // Na lehké obtížnosti dostane hráč na začátku klid.
    if (q.human && s.difficulty === 'easy' && s.turn < 45 && !qWonder) want = false
    // Obchodní cesty mezi oběma rody válku oddalují: přišlo by se o ně.
    if (want && !qWonder && routesBetween(s, p.id, q.id) > 0 && rand(s) < 0.5) want = false
    // Dobré vztahy válku oddalují.
    if (want && p.attitude[q.id] >= 15 && !qWonder && rand(s) < 0.6) want = false
    // Kdo drží většinu sídel a blíží se vítězství dobytím, proti tomu se zvedne každý, kdo může.
    const urgent = (qWonder && want) || (s.conquest?.by === q.id && myMil >= 2)
    if (urgent) { log(s, p.id, 'válka', `rodu ${nat(s, q.id)}: ${qWonder ? 'dostavuje Velký sněm' : 'drží většinu sídel'}`); declareWar(s, p.id, q.id); continue }
    // Válku nevyhlašuje hned: nejdřív si u hranic nachystá vojsko a stroje (aiMilitary), vyhlásí ji až s připraveným tažením.
    if (want && !p.siege) {
      let best: City | null = null, bd = Infinity
      for (const c of s.cities) if (c.owner === q.id) for (const a of myCities) { const d = hexDist(a.x, a.y, c.x, c.y) + cityTotal(c) / 80 - (c.seat >= 0 ? TUNE.seatFocus : 0); if (d < bd) { bd = d; best = c } }
      if (best) { p.siege = { city: best.id, go: false, since: s.turn, pre: true }; log(s, p.id, 'tažení', `plán na město ${best.name} (${nat(s, q.id)}), ${Math.round(bd)} polí od vlastního města; síla ${Math.round(mine)} proti ${Math.round(theirs)}, jednotek ${myMil}`) }
      else { log(s, p.id, 'válka', `rodu ${nat(s, q.id)} bez cíle tažení`); declareWar(s, p.id, q.id) }
    }
  }
  // Výbojný rod, který zrovna s nikým neválčí, si občas vyhlédne blízký svobodný kmen.
  if (k.martial && !p.war.some(w => w !== barbId(s)) && !p.siege && myMil >= 6 && rand(s) < 0.04 * aggro) {
    const prey = stateCities(s).filter(c => c.state.met.includes(p.id) && s.turn - c.state.born >= 15 && stateLevel(s, c, p.id) === 0 && myCities.some(a => hexDist(a.x, a.y, c.x, c.y) <= 9))
      .sort((a, b) => Math.min(...myCities.map(o => hexDist(o.x, o.y, a.x, a.y))) - Math.min(...myCities.map(o => hexDist(o.x, o.y, b.x, b.y))) || a.id - b.id)[0]
    if (prey && mine >= cityStrength(s, prey) * 4) {
      log(s, p.id, 'válka', `svobodnému kmeni ${prey.name}: blízko a slabý`)
      stateAttacked(s, prey, p.id)
      // Vojsko potřebuje čas dojít; další útoky už nepřátelství prodlužují samy.
      prey.state.foe[p.id] = s.turn + STATE_MARCH
    }
  }
  aiGifts(s, p)
  aiBorders(s, p)
  // Žádost o pomoc: soupeř ve válce s jiným rodem zve hráče do spojenectví.
  for (const me of s.players) {
    if (diploLock(p, 'treaty') || !me.human || !me.alive || !p.met.includes(me.id) || !hasEmbassy(s, p.id, me.id) || atWar(s, p.id, me.id) || p.attitude[me.id] < 0 || s.turn % 9 !== p.id % 9 || s.offers.some(o => o.from === p.id && o.to === me.id)) continue
    const foe = majors(s, p).find(q => q.id !== me.id && atWar(s, p.id, q.id) && me.met.includes(q.id) && !atWar(s, me.id, q.id))
    if (foe && warDuration(s, p) >= 3) s.offers.push({ from: p.id, to: me.id, kind: 'ally', vs: foe.id })
  }
  // Spojenectví mezi počítači: kdo válčí, zve vstřícného souseda, který na společného nepřítele stačí.
  if (s.turn % 9 === p.id % 9 && warDuration(s, p) >= 3 && !diploLock(p, 'treaty')) for (const foe of majors(s, p).filter(f => atWar(s, p.id, f.id))) {
    for (const q of majors(s, p)) {
      if (q.human || q.id === foe.id || !q.alive || !p.met.includes(q.id) || !q.met.includes(foe.id) || !hasEmbassy(s, p.id, q.id) || atWar(s, p.id, q.id) || allied(s, p.id, q.id)) continue
      if (atWar(s, q.id, foe.id) || s.turn < (q.peaceUntil[foe.id] ?? 0) || s.turn < (q.pactUntil[foe.id] ?? 0) || (q.attitude[p.id] ?? 0) < allyBar(q, foe.id) || (q.attitude[foe.id] ?? 0) >= 15) continue
      if (militaryPower(s, q.id) + mine * 0.6 < militaryPower(s, foe.id) * 0.9) continue
      log(s, q.id, 'válka', `rodu ${nat(s, foe.id)}: spojenectví s rodem ${nat(s, p.id)}`)
      declareWar(s, q.id, foe.id)
      p.pactUntil[q.id] = s.turn + 25; q.pactUntil[p.id] = s.turn + 25
      shiftAttitude(s, p.id, q.id, 10, 'spojenectví'); shiftAttitude(s, q.id, p.id, 10, 'spojenectví')
      noteAll(s, `${NATIONS[p.nation].name} a ${NATIONS[q.nation].name} uzavřeli spojenectví proti rodu ${NATIONS[foe.nation].name}.`, 'war')
      return
    }
  }
}

/** Od jaké pokladny si rod klid na stavbu stromu kupuje darem. */
const GIFT_FROM = 80

/**
 * Dar na ochranu stavby: rod, který má rozestavěný Projekt Starý dub, si u sousedů na dosah drží vztah na hranici přátelství
 * (na přítele počítač kvůli rozestavěnému stromu netáhne; po zasazení už dary nepomohou). Jeden dar za tah a jen z plné
 * pokladny, nejdřív nejsilnějšímu; lidskému hráči se neposílá, ten vztah nevede.
 */
function aiGifts(s: GameState, p: Player): void {
  if (p.gold < GIFT_FROM || p.war.some(w => w !== barbId(s))) return
  const cities = citiesOf(s, p.id)
  if (!cities.some(c => c.build?.kind === 'building' && c.build.id === 'oak')) return
  const far = 16 + Math.floor(s.turn / 8)
  const near = (q: Player) => s.cities.some(b => b.owner === q.id && cities.some(a => hexDist(a.x, a.y, b.x, b.y) <= far))
  const q = majors(s, p).filter(q => !q.human && p.met.includes(q.id) && !atWar(s, p.id, q.id) && (q.attitude[p.id] ?? 0) < FRIEND && near(q))
    .sort((a, b) => militaryPower(s, b.id) - militaryPower(s, a.id) || a.id - b.id)[0]
  if (!q) return
  if (giveGold(s, q.id, p.id).ok) log(s, p.id, 'vztah', () => `dar rodu ${nat(s, q.id)}: klid na stavbu Starého dubu, vztah ${q.attitude[p.id]}`)
}

/** Leží mezi městy `a` a `b` území rodu `owner`? Hrubý odhad podél přímky (stačí na rozhodnutí, zda žádat o průchod). */
function landBetween(s: GameState, a: City, b: City, owner: number): boolean {
  const n = hexDist(a.x, a.y, b.x, b.y)
  for (let k = 1; k < n; k++) {
    const x = Math.round(a.x + (b.x - a.x) * k / n), y = Math.round(a.y + (b.y - a.y) * k / n)
    if (s.tiles[idx(s, x, y)]?.owner === owner) return true
  }
  return false
}

/**
 * Otevřené hranice: dva počítače si je otevřou, když jsou k sobě vstřícní. Lidského hráče počítač požádá,
 * když je k němu vstřícný, nebo když mu hráčovo území stojí v cestě k cíli tažení.
 */
function aiBorders(s: GameState, p: Player): void {
  if (s.turn % 5 !== p.id % 5) return
  // Vyslanectví: s počítačem, který s ním chce jednat, si ho zřídí; člověka o ně požádá (nejvýš jednou za patnáct tahů).
  for (const q of majors(s, p)) {
    if (!q.alive || !p.met.includes(q.id) || atWar(s, p.id, q.id) || hasEmbassy(s, p.id, q.id) || p.gold < EMBASSY_COST * 2 || diploLock(p, 'embassy')) continue
    if (s.offers.some(o => o.kind === 'embassy' && ((o.from === p.id && o.to === q.id) || (o.from === q.id && o.to === p.id)))) continue
    const att = p.attitude[q.id] ?? 0
    if (q.human) {
      if (s.turn % 15 === p.id % 15 && att >= 0 && !s.offers.some(o => o.from === p.id && o.to === q.id)) {
        s.offers.push({ from: p.id, to: q.id, kind: 'embassy' })
        log(s, p.id, 'vztah', () => `žádost o vyslanectví: ${nat(s, q.id)}`)
      }
      continue
    }
    if (att >= EMBASSY_MIN && (q.attitude[p.id] ?? 0) >= EMBASSY_MIN && q.gold >= EMBASSY_COST * 2) openEmbassy(s, p.id, q.id)
  }
  const target = p.siege ? s.cities.find(c => c.id === p.siege!.city) : undefined
  const from = target ? citiesOf(s, p.id).sort((a, b) => hexDist(a.x, a.y, target.x, target.y) - hexDist(b.x, b.y, target.x, target.y))[0] : undefined
  for (const q of majors(s, p)) {
    if (!q.alive || !p.met.includes(q.id) || atWar(s, p.id, q.id) || openBorders(s, p.id, q.id) || !hasEmbassy(s, p.id, q.id) || diploLock(p, 'treaty')) continue
    if (s.offers.some(o => o.kind === 'borders' && ((o.from === p.id && o.to === q.id) || (o.from === q.id && o.to === p.id)))) continue
    // Na koho se chystá, od toho průchod nechce (nebyl by poctivý) a neotevírá mu.
    if (target?.owner === q.id) continue
    const att = p.attitude[q.id] ?? 0
    const need = !!target && !!from && target.owner !== q.id && landBetween(s, from, target, q.id)
    if (q.human) {
      // Člověka neotravuje často: nejvýš jednou za patnáct tahů.
      if (s.turn % 15 === p.id % 15 && (att >= OPEN_AT || (need && att >= 0)) && !s.offers.some(o => o.from === p.id && o.to === q.id)) {
        s.offers.push({ from: p.id, to: q.id, kind: 'borders' })
        log(s, p.id, 'hranice', () => `žádost o otevření hranic: ${nat(s, q.id)}${need ? ` (cesta na ${target!.name})` : ''}`)
      }
      continue
    }
    if (q.siege && s.cities.find(c => c.id === q.siege!.city)?.owner === p.id) continue
    const theirs = q.attitude[p.id] ?? 0
    if ((att >= OPEN_AT || need) && theirs >= OPEN_AT) signOpenBorders(s, p.id, q.id)
  }
}

// ---------------------------------------------------------------- města

export function siteScore(s: GameState, pid: number, x: number, y: number): number {
  const t = s.tiles[idx(s, x, y)]
  if (!TERRAIN[t.t].passable || t.special) return -1
  if (t.owner !== -1 && t.owner !== pid) return -1
  for (const c of s.cities) if (hexDist(c.x, c.y, x, y) < CITY_GAP) return -1
  // Bobři a jezevci smějí stavět jen někde (u vody, v kopcích).
  if (kinSiteBlock(s, pid, x, y)) return -1
  const p = s.players[pid]
  let v = 0
  const own = citiesOf(s, pid)
  for (const [tx, ty] of tilesWithin(s, x, y, BORDER_MAX)) {
    const i = idx(s, tx, ty)
    const tt = s.tiles[i]
    // Třetí okruh přijde až za dlouho, proto váží méně.
    const far = hexDist(x, y, tx, ty) > 2 ? 0.35 : 1
    if (tt.owner !== -1 && tt.owner !== pid) { v -= 0.5 * far; continue }
    // Hráč nezná, co je v neprozkoumané mlze: počítá se průměrné pole, ať rada nic neprozradí.
    if (p.human && !p.explored[i]) { v += 2.5 * far; continue }
    const yl = tileYield(s, i, pid)
    let tv = yl.food * 1.4 + yl.prod + yl.gold * 0.6
    if (tt.res && resourceVisible(p, tt.res)) {
      // Kozli a křemen živí vojsko; nejcennější jsou, když rodu úplně chybějí a jeho jednotky je potřebují.
      const strat = RESOURCES[tt.res].strategic
      tv += strat ? (unitsNeeding(s, pid, tt.res).length ? (resourceCap(s, pid, tt.res) === 0 ? 7 : 4) : 2) : 1.5
    }
    // Pole, která už patří jinému vlastnímu městu nebo na která si dělá nárok (do tří polí od něj), nové město skoro nevyužije.
    const taken = (tt.owner === pid && tt.city !== -1) || own.some(c => hexDist(c.x, c.y, tx, ty) <= (hexDist(c.x, c.y, tx, ty) <= 2 ? 2 : BORDER_MAX) && hexDist(c.x, c.y, tx, ty) <= hexDist(x, y, tx, ty))
    v += (taken ? tv * 0.3 : tv) * far
  }
  if (t.t === 'hills') v += 2
  // Krysí brloh za humny znamená neustálé nájezdy.
  for (const [tx, ty] of tilesWithin(s, x, y, 3)) if (s.tiles[idx(s, tx, ty)].special === 'camp' && (!p.human || p.explored[idx(s, tx, ty)])) v -= 7
  // Přístaviště se hodí: plavidla, přístavní budova, obchod po moři.
  if (isCoastal(s, x, y)) v += seafarer(s, s.players[pid]) ? 12 : 4
  // Sídlo u řeky: sladká voda (vyšší strop obyvatel), vodní mlýnek a spojení po řece.
  if (t.river) v += 5
  return v
}

function bestSite(s: GameState, p: Player, u: Unit, pm: PathMap, claimed: Set<number>): [number, number] | null {
  let best: [number, number] | null = null
  let bv = 14
  const home = citiesOf(s, p.id)
  for (let i = 0; i < s.tiles.length; i++) {
    if (pm.dist[i] === Infinity || claimed.has(i)) continue
    const x = i % s.W, y = (i / s.W) | 0
    if (home.length && Math.min(...home.map(c => hexDist(c.x, c.y, x, y))) > (u.sea ? 14 : 8)) continue
    const sc = siteScore(s, p.id, x, y)
    if (sc < 0) continue
    const v = sc - pm.dist[i] * 0.7
    if (v > bv) { bv = v; best = [x, y] }
  }
  return best
}

function aiSettler(s: GameState, p: Player, u: Unit, claimed: Set<number>): void {
  if (citiesOf(s, p.id).length === 0) {
    // Mořeplavci si pro první město dojdou k nejbližšímu dobrému místu na pobřeží (nejvýš pár tahů).
    if (p.nation === 'thal' && s.turn <= 4 && !isCoastal(s, u.x, u.y)) {
      const pm0 = pathMap(s, u)
      let best: [number, number] | null = null, bv = -Infinity
      for (const [x, y] of tilesWithin(s, u.x, u.y, 5)) {
        const i = idx(s, x, y)
        if (!isCoastal(s, x, y) || pm0.dist[i] === Infinity || pm0.dist[i] > 6) continue
        const sc = siteScore(s, p.id, x, y)
        if (sc < 0) continue
        const v = sc - pm0.dist[i] * 1.5
        if (v > bv) { bv = v; best = [x, y] }
      }
      if (best) { moveUnit(s, u, best[0], best[1]); if (u.x === best[0] && u.y === best[1] && !canFoundCity(s, u)) foundCity(s, u); return }
    }
    if (!canFoundCity(s, u)) { foundCity(s, u); return }
  }
  let pm = pathMap(s, u)
  let site = bestSite(s, p, u, pm, claimed)
  // Na souši není kde: stěhovaví se nalodí a hledají místo za vodou.
  if (!site && !u.sea && hasTech(p, 'sailing')) {
    u.sea = true
    pm = pathMap(s, u)
    site = bestSite(s, p, u, pm, claimed)
    if (!site && !isWater(s.tiles[idx(s, u.x, u.y)])) u.sea = false
  }
  if (!site) { if (!canFoundCity(s, u)) foundCity(s, u); return }
  claimed.add(idx(s, site[0], site[1]))
  if (site[0] === u.x && site[1] === u.y) { foundCity(s, u); return }
  moveUnit(s, u, site[0], site[1])
  if (u.x === site[0] && u.y === site[1] && s.units.includes(u) && !canFoundCity(s, u)) foundCity(s, u)
}

/** Krosnář: vybere nejvýnosnější město, ke kterému dojde, a založí do něj obchodní cestu. */
function aiTrader(s: GameState, p: Player, u: Unit): void {
  const pm = pathMap(s, u)
  let best: City | null = null, spot: [number, number] | null = null, bv = -Infinity
  for (const { city, gold } of tradeTargets(s, u)) {
    const sp = tradeSpot(s, u, city, pm)
    if (!sp) continue
    // Výnos rozhoduje, dlouhá cesta ho o něco sráží.
    const v = gold * 4 - pm.turns[idx(s, sp[0], sp[1])]
    if (v > bv) { bv = v; best = city; spot = sp }
  }
  if (!best || !spot) return
  if (spot[0] !== u.x || spot[1] !== u.y) moveUnit(s, u, spot[0], spot[1])
  if (s.units.includes(u) && !tradeBlock(s, u, best)) {
    log(s, p.id, 'obchod', `krosnář zakládá stezku do města ${best.name}`)
    establishRoute(s, u, best)
  }
}

/**
 * Nepřátelské bojové jednotky, kterých se civilisté hráče `p` bojí: ve válce i krysáci, bez strojů (ty civilistu
 * nezajmou). Lidský hráč počítá jen s jednotkami, které vidí – jinak by útěk prozrazoval skryté nepřátele.
 */
function foesOf(s: GameState, p: Player): Unit[] {
  return s.units.filter(o => !isCivilian(o) && !isEngine(o) && !UNITS[o.type].thief && atWar(s, p.id, o.owner) && (!p.human || !!p.visible[idx(s, o.x, o.y)]))
}

/** Dosáhne na pole `i` příští tah některý z nepřátel? Pozemní jednotka do svého pohybu a pole navíc, loď jen na vodu. */
function endangered(s: GameState, foes: Unit[], i: number): boolean {
  if (!foes.length) return false
  const x = i % s.W, y = (i / s.W) | 0, water = isWater(s.tiles[i])
  return foes.some(o => (water || !isNaval(o)) && hexDist(o.x, o.y, x, y) <= maxMoves(s, o) + 1)
}

/** Pole, kde je civilista hráče `pid` v bezpečí i s nepřítelem poblíž: vlastní město, nebo vlastní bojová jednotka na tomtéž poli. */
function guarded(s: GameState, pid: number, i: number): boolean {
  const x = i % s.W, y = (i / s.W) | 0
  if (s.cities.some(c => c.owner === pid && c.x === x && c.y === y)) return true
  return s.units.some(o => o.owner === pid && o.x === x && o.y === y && slotOf(o) === 'mil')
}

const unsafe = (s: GameState, pid: number, foes: Unit[], i: number): boolean => endangered(s, foes, i) && !guarded(s, pid, i)

/** Kde civilista na cestě k (x, y) letos skončí (podle mapy cest `pm`), je bezpečné? */
function safeLeg(s: GameState, u: Unit, pm: PathMap, foes: Unit[], x: number, y: number): boolean {
  if (!foes.length) return true
  const path = pathTo(s, pm, x, y)
  if (!path) return true
  let end = idx(s, u.x, u.y)
  for (const [px, py] of path) { const j = idx(s, px, py); if (pm.turns[j] > 0) break; if (pm.stop[j]) end = j }
  return !unsafe(s, u.owner, foes, end)
}

/**
 * Ohrožený civilista ustoupí, kam letos dojde: nejradši na nejbližší bezpečné pole (vlastní město, pole s vlastním
 * vojskem, nebo mimo dosah nepřátel), a když takové není, aspoň co nejdál od nich, blíž k vlastnímu městu.
 * Vrací true, když se pohnul.
 */
function retreat(s: GameState, p: Player, u: Unit, foes: Unit[]): boolean {
  if (u.moves <= 0) return false
  const pm = pathMap(s, u, u.moves)
  const start = idx(s, u.x, u.y), afloat = isWater(s.tiles[start])
  const home = nearestCity(s, p.id, u.x, u.y)
  let best = -1, bv = -Infinity
  for (let i = 0; i < s.tiles.length; i++) {
    if (pm.dist[i] === Infinity || (i !== start && !pm.stop[i])) continue
    if (!afloat && isWater(s.tiles[i])) continue
    const x = i % s.W, y = (i / s.W) | 0
    const far = Math.min(6, ...foes.map(o => hexDist(o.x, o.y, x, y)))
    const v = (unsafe(s, p.id, foes, i) ? far * 10 : 1000) - pm.dist[i] * 2 + (guarded(s, p.id, i) ? 3 : 0) - (home ? hexDist(home.x, home.y, x, y) * 0.5 : 0)
    if (v > bv) { bv = v; best = i }
  }
  if (best < 0 || best === start) return false
  const working = !!u.work
  moveUnit(s, u, best % s.W, (best / s.W) | 0)
  u.goto = null
  if (working && p.human) note(s, p.id, `${UNITS[u.type].name}: nepřítel na dosah, práce přerušena, ústup do bezpečí.`, 'info', u.x, u.y)
  return true
}

/** O kolik je pro hrabáče lákavější pole s rozdělanou prací (stejná váha platí pro rádce v app.ts). */
export const PENDING_BONUS = 8

function aiWorker(s: GameState, p: Player, u: Unit, claimed: Set<number>): void {
  // Před nepřítelem, který by příští tah dosáhl na jejich pole, hrabáči ustupují do bezpečí (k městu, k vlastnímu
  // vojsku, z dosahu). Když není kam, aspoň nikam dál nechodí.
  const foes = foesOf(s, p)
  if (unsafe(s, p.id, foes, idx(s, u.x, u.y))) {
    if (!retreat(s, p, u, foes) && !u.work) stopUnit(u)
    return
  }
  if (u.work) return
  const afloat = isWater(s.tiles[idx(s, u.x, u.y)])
  // Hrabáči počítače smějí na vodu jen kvůli lovišti; na souši se zase vylodí.
  if (!p.human && u.sea && !afloat) u.sea = false
  const pm = pathMap(s, u)
  // Každý druhý dělník dává přednost cestám mezi městy.
  if (!afloat && u.id % 2 === 0 && aiRoad(s, p, u, pm, claimed)) return
  const picks: { i: number, v: number, job: JobId }[] = []
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i]
    if (t.owner !== p.id || t.special || claimed.has(i)) continue
    const x = i % s.W, y = (i / s.W) | 0
    // Na loviště se počítač nalodí z břehu hned vedle; hráčovi hrabáči tam umějí doplout sami.
    let dist = pm.dist[i]
    if (dist === Infinity && isWater(t) && !p.human && hasTech(p, 'sailing')) for (const [nx, ny] of neighbors(s, x, y)) dist = Math.min(dist, pm.dist[idx(s, nx, ny)] + 2)
    if (dist === Infinity) continue
    // Co se na poli hodí, určuje stejné pravidlo jako rada pro hráče: surovina, oprava, záhon či ves podle potřeb města.
    const job = recommendJob(s, i, p.id)
    if (!job) continue
    // Pracuje se jen tam, kam nepřítel příští tah nedosáhne (nebo kde hrabáče kryje vlastní vojsko).
    if (unsafe(s, p.id, foes, i)) continue
    const worked = s.cities.some(c => c.owner === p.id && c.worked.includes(i))
    // Rozdělaná práce má přednost před novou: zbývá jí míň tahů a pole jinak leží ladem.
    const v = (t.res ? 6 : 0) + (worked ? 4 : 0) + (job === 'repair' ? 5 : 0) + (jobPending(t) && t.job === job ? PENDING_BONUS : 0) - dist * 1.2
    picks.push({ i, v, job })
  }
  // Nejlepší pole, na jehož cestě hrabáči letos nezůstanou stát nepříteli na dosah.
  picks.sort((a, b) => b.v - a.v || a.i - b.i)
  const pick = picks.find(c => safeLeg(s, u, pm, foes, c.i % s.W, (c.i / s.W) | 0))
  const best = pick?.i ?? -1, bestJob = pick?.job ?? null
  if (best < 0 || !bestJob) {
    // Na vodě není co dělat: zpátky na nejbližší břeh.
    if (afloat) { const c = nearestCity(s, p.id, u.x, u.y); if (c && safeLeg(s, u, pm, foes, c.x, c.y)) moveUnit(s, u, c.x, c.y) } else aiRoad(s, p, u, pm, claimed)
    return
  }
  claimed.add(best)
  const x = best % s.W, y = (best / s.W) | 0
  if (!p.human && isWater(s.tiles[best])) u.sea = true
  if (u.x !== x || u.y !== y) moveUnit(s, u, x, y)
  if (u.x === x && u.y === y && u.moves > 0) startWork(s, u, bestJob)
}

/** Když není co vylepšovat, hrabáči propojují města cestou do hlavního města. */
function aiRoad(s: GameState, p: Player, u: Unit, pm: PathMap, claimed: Set<number>): boolean {
  if (!hasTech(p, 'wheel') || isEmbarked(s, u)) return false
  const cities = citiesOf(s, p.id)
  const cap = cities.find(c => c.capital) ?? cities[0]
  if (!cap || cities.length < 2) return false
  const foes = foesOf(s, p)
  // Od nejbližšího vlastního města, které ještě nemá cestu až do hlavního.
  const from = cities.filter(c => c !== cap).sort((a, b) => hexDist(a.x, a.y, u.x, u.y) - hexDist(b.x, b.y, u.x, u.y))
  for (const c of from) {
    const probe: Unit = { ...u, x: c.x, y: c.y, sea: false }
    const cm = pathMap(s, probe)
    const path = pathTo(s, cm, cap.x, cap.y)
    if (!path || path.length > 14) continue
    const gap = path.find(([x, y]) => {
      const i = idx(s, x, y), t = s.tiles[i]
      return !hasRoad(s, i) && !isWater(t) && !claimed.has(i) && (t.owner === p.id || t.owner === -1) && pm.dist[i] !== Infinity && !unsafe(s, p.id, foes, i) && safeLeg(s, u, pm, foes, x, y)
    })
    if (!gap) continue
    claimed.add(idx(s, gap[0], gap[1]))
    if (u.x !== gap[0] || u.y !== gap[1]) moveUnit(s, u, gap[0], gap[1])
    if (u.x === gap[0] && u.y === gap[1] && canWork(s, u, 'road')) startWork(s, u, 'road')
    return true
  }
  return false
}

/** Dobývací stroj, který výpravě chybí (počítá i ty, které už některé město staví), nebo null. */
function wantedEngine(s: GameState, p: Player, c: City): UnitId | null {
  if (!(p.war.some(w => w !== barbId(s)) || p.siege?.pre)) return null
  const mine = unitsOf(s, p.id).filter(u => !isCivilian(u) && !isNaval(u))
  const queued = citiesOf(s, p.id).filter(o => o.id !== c.id && o.build?.kind === 'unit').map(o => UNITS[(o.build as { id: UnitId }).id])
  const rams = mine.filter(u => UNITS[u.type].ram).length + queued.filter(d => d.ram).length
  const towers = mine.filter(u => UNITS[u.type].tower).length + queued.filter(d => d.tower).length
  const siege = mine.filter(u => UNITS[u.type].siege && !UNITS[u.type].engine).length + queued.filter(d => d.siege && !d.engine).length
  const melee = mine.filter(u => !UNITS[u.type].ranged && !UNITS[u.type].siege).length
  const can = (id: UnitId) => { const a = unitFor(p.nation, id); return canBuildUnit(s, c, a) ? a : null }
  if (melee >= 2 && siege < Math.max(4, Math.floor(melee * 0.7))) { const k = can('trebuchet') ?? can('catapult'); if (k) return k }
  // Kláda: jedno na výpravu (pomáhá všem u města), u větší armády dvě. Jezdí s pěchotou, která ho kryje.
  if (melee >= 3 && rams < (melee >= 7 ? 2 : 1)) { const k = can('ram'); if (k) return k }
  // Posed: pozdější posila, každá pomůže jedné jednotce přes palisády.
  if (melee >= 4 && towers < (melee >= 7 ? 2 : 1)) return can('tower')
  return null
}

function bestMilitary(s: GameState, p: Player, c: City, defensive: boolean): UnitId | null {
  const mine = unitsOf(s, p.id).filter(u => !isCivilian(u) && !isNaval(u))
  const ranged = mine.filter(u => UNITS[u.type].ranged && !UNITS[u.type].siege).length
  const planning = p.war.some(w => w !== barbId(s)) || !!p.siege?.pre
  const can = (id: UnitId) => { const a = unitFor(p.nation, id); return canBuildUnit(s, c, a) ? a : null }
  const archer = can('archer')
  if (defensive && archer) return archer
  const engine = wantedEngine(s, p, c)
  if (engine) return engine
  // Na tažení je potřeba hlavně pěchota: obklíčí město a obsadí ho.
  if (archer && ranged < (mine.length + 1) * (planning ? 0.2 : 0.35)) return archer
  const opts = (['manatarms', 'knight', 'swordsman', 'horseman', 'spearman', 'warrior'] as UnitId[]).map(can).filter((x): x is UnitId => !!x)
  if (!opts.length) return archer
  opts.sort((a, b) => UNITS[b].str - UNITS[a].str)
  // Občas rychlí útočníci kvůli pestrosti.
  if (opts.length > 1 && UNITS[opts[1]].mounted && rand(s) < 0.3) return opts[1]
  return opts[0]
}

function threatNear(s: GameState, pid: number, x: number, y: number, r: number): number {
  let n = 0
  for (const u of s.units) if (!isCivilian(u) && atWar(s, pid, u.owner) && hexDist(u.x, u.y, x, y) <= r) n++
  return n
}

/** O kolik smí být soused na dosah silnější, než rod začne dohánět jeho vojsko. */
const PARITY = 1.15

/** Síla nejsilnějšího rodu, který má město na dosah tažení (a není spojenec). */
function strongestNear(s: GameState, p: Player, cities: City[]): number {
  const far = 16 + Math.floor(s.turn / 8)
  let top = 0
  for (const q of majors(s, p)) {
    if (!p.met.includes(q.id) || allied(s, p.id, q.id)) continue
    if (!s.cities.some(b => b.owner === q.id && cities.some(a => hexDist(a.x, a.y, b.x, b.y) <= far))) continue
    top = Math.max(top, militaryPower(s, q.id))
  }
  return top
}

/** Sídlo nejblíž cizímu rodu. */
function frontier(s: GameState, p: Player, cities: City[]): City | null {
  let best: City | null = null, bd = Infinity
  for (const a of cities) for (const b of s.cities) if (b.owner !== p.id && b.owner !== barbId(s) && !b.state) { const d = hexDist(a.x, a.y, b.x, b.y); if (d < bd) { bd = d; best = a } }
  return best
}

/** Stihne sídlo strom dostavět a nechat dorůst (v zimě neroste), než hra skončí? */
function oakInTime(s: GameState, c: City): boolean {
  const prod = Math.max(1, cityYields(s, c).prod)
  const build = Math.ceil(Math.max(0, itemCost({ kind: 'building', id: 'oak' }, s.players[c.owner], c) - c.prod) / prod)
  const grow = Math.ceil(OAK.stages * OAK.stageTurns * 1.3)
  return s.turn + build + grow <= s.maxTurns
}

function aiCityBuild(s: GameState, p: Player, c: City): void {
  if (c.build && c.prod >= itemCost(c.build, p, c) * 0.2) return
  const cities = citiesOf(s, p.id)
  const units = unitsOf(s, p.id)
  const mil = headcount(units.filter(u => !isCivilian(u) && !isNaval(u) && u.type !== 'scout'))
  const navy = units.filter(isNaval).length + cities.filter(o => o.id !== c.id && o.build?.kind === 'unit' && !!UNITS[o.build.id].naval).length
  const settlers = units.filter(u => u.type === 'settler').length + cities.filter(o => o.id !== c.id && o.build?.kind === 'unit' && o.build.id === 'settler').length
  const workers = units.filter(u => u.type === 'worker').length + cities.filter(o => o.id !== c.id && o.build?.kind === 'unit' && o.build.id === 'worker').length
  const threat = threatNear(s, p.id, c.x, c.y, 4)
  const garrison = militaryAt(s, c.x, c.y)
  const war = p.war.length > 0 || !!p.siege?.pre
  const hard = DIFFICULTY[s.difficulty].aiExtra
  const brain = DIFFICULTY[s.difficulty].brain
  const setU = (id: UnitId | null) => { if (id) { c.build = { kind: 'unit', id }; return true } return false }
  const setB = (id: BuildingId) => { c.build = { kind: 'building', id } }
  c.build = null

  if ((threat > 0 && (!garrison || threat > 1)) || mil < cities.length) { if (setU(bestMilitary(s, p, c, !garrison))) return }
  if (cities.length === 1 && !units.some(u => u.type === 'scout') && s.turn < 12 && mil >= 1 && canBuildUnit(s, c, 'scout')) { setU('scout'); return }
  const k = per(p)
  // Počet sídel strop nemá: zakládá se, dokud je v dosahu dobré místo (do tahu, kdy povaha se zakládáním končí).
  if (settlers === 0 && c.pop >= 2 && threatNear(s, p.id, c.x, c.y, 2) === 0 && s.turn < k.settleUntil) {
    // Stojí za to jen tehdy, když je kde stavět.
    let any = false
    for (const [x, y] of tilesWithin(s, c.x, c.y, 7)) if (siteScore(s, p.id, x, y) > 16) { any = true; break }
    if (any) { setU('settler'); return }
  }
  const anyImpTech = p.techs.some(t => ['agriculture', 'mining', 'husbandry', 'forestry'].includes(t))
  if (anyImpTech && workers < Math.min(cities.length, 3) + (cities.length >= 3 ? 1 : 0)) { setU('worker'); return }
  // Krosnář: v klidu, když zbývá místo pro obchodní cestu a je kam ji po souši vést.
  if (!war && threat === 0 && mil >= cities.length && c.buildings.length >= 2 && canBuildUnit(s, c, 'trader')
    && routeFree(s, p.id, cities.filter(o => o.id !== c.id && o.build?.kind === 'unit' && o.build.id === 'trader').length) >= 1
    && (cityTradeTargets(s, p.id, c, true)[0]?.gold ?? 0) >= 3) { setU('trader'); return }
  // Další stavba podle povahy rodu, kterou město může a smí postavit.
  const nextBuilding = (): BuildingId | null => {
    // Rodová stavba je lepší než běžná obdoba za stejnou cenu: jakmile ji město umí, jde hned po základech (totem, sýpka).
    const nb = NATION_BUILDING[p.nation]
    const order = nb && c.buildings.length >= 2 && k.build.includes(nb.base) ? [nb.base, ...k.build.filter(b => b !== nb.base)] : k.build
    for (const b of order) {
      if (!canBuildBuilding(s, c, b)) continue
      if ((b === 'walls' || b === 'bastion') && !war && threat === 0 && !k.wallsAlways) continue
      // Mlýnek se vyplatí, až město obdělává aspoň dvě pole u řeky.
      if (b === 'mill' && c.worked.filter(i => s.tiles[i].river && TERRAIN[s.tiles[i].t].land).length < 2) continue
      // Sušárna a pila až se dvěma poli, která zlepšují.
      const imps = (...ids: string[]) => c.worked.filter(i => !s.tiles[i].ruin && ids.includes(s.tiles[i].imp ?? '')).length
      if (b === 'dryer' && imps('farm', 'pasture') < 2) continue
      if (b === 'sawmill' && imps('lumber', 'mine') < 2) continue
      if (BUILDINGS[b].maint > 0 && playerIncome(s, p.id).gold < 0 && p.gold < 30) continue
      return b
    }
    return null
  }
  // Město, které narazilo na strop obyvatel, staví strouhu či stoku hned: stojící město nic nepřináší.
  if (c.pop >= popCap(s, c) && threat === 0 && garrison) for (const b of ['aqueduct', 'sewer'] as BuildingId[]) if (canBuildBuilding(s, c, b)) { setB(b); return }
  // Soused na dosah s výrazně silnějším vojskem: vedle stromu se dotahuje síla, růst počká.
  const rival = strongestNear(s, p, cities)
  const power = militaryPower(s, p.id)
  const outgunned = brain >= 1 && rival > power * PARITY
  if (canBuildBuilding(s, c, 'oak')) {
    const bestProd = cities.slice().sort((a, b) => cityYields(s, b).prod - cityYields(s, a).prod)[0]
    if (bestProd.id === c.id && (k.wonderInWar || !war) && oakInTime(s, c)) {
      // Sněm přitáhne výpravy všech sousedů: nejdřív palisády, chytrý počítač i trnitý val.
      if (brain >= 1) for (const b of (brain >= 2 ? ['walls', 'bastion'] : ['walls']) as BuildingId[]) if (canBuildBuilding(s, c, b)) { setB(b); return }
      setB('oak'); return
    }
  }
  // Praky ke stromu: jeden, než strom dospěje, pak podle pokladny; staví je sídla s nejvyšší výrobou.
  const oak = oakOf(s, p.id)
  // Bez zasazeného stromu je prak k ničemu a soupeř ho rozboří jako první: staví se, až strom stojí, a ne v sídle u hranice.
  if (oak && canBuildBuilding(s, c, 'sling')) {
    const have = slingsOf(s, p.id).length + cities.filter(o => o.build?.kind === 'building' && o.build.id === 'sling').length
    const want = !oakGrown(oak) ? 1 : Math.min(4, 1 + Math.floor(Math.max(0, playerIncome(s, p.id).gold) / 12) + (war ? 1 : 0))
    const edge = cities.length >= 3 ? frontier(s, p, cities) : null
    const top = cities.filter(o => o.id !== edge?.id).sort((a, b) => cityYields(s, b).prod - cityYields(s, a).prod).slice(0, 2)
    if (have < want && top.some(o => o.id === c.id) && threat === 0) { setB('sling'); return }
  }
  // Pevné minimum i pro rod, který pořád válčí: na každé tři obyvatele jedna stavba (palisády se nepočítají).
  // Přednost má jen přímé ohrožení města a chybějící posádka; rozšiřování říše (stěhovaví, hrabáči) a Velký sněm se rozhodly výš.
  const civic = c.buildings.filter(b => b !== 'walls' && b !== 'bastion').length
  if (civic < Math.ceil(c.pop * 0.35) && threat === 0 && garrison) { const b = nextBuilding(); if (b) { setB(b); return } }
  // Loďstvo: pár plavidel na obranu pobřeží, ve válce o jednu víc.
  const sea = seafarer(s, p)
  if (sea && isCoastal(s, c.x, c.y) && c.buildings.length >= 2 && canBuildBuilding(s, c, 'harbor')) { setB('harbor'); return }
  if (isCoastal(s, c.x, c.y) && mil >= cities.length + (sea ? 0 : 1) && s.turn > (sea ? 14 : 30)) {
    const want = Math.min(3, cities.filter(o => isCoastal(s, o.x, o.y)).length) + (war ? 1 : 0) - (!k.alwaysArm && !war && !sea ? 1 : 0) + (sea ? 1 : 0)
    const ship: UnitId | null = canBuildUnit(s, c, 'trireme') ? 'trireme' : canBuildUnit(s, c, 'galley') ? 'galley' : null
    if (ship && navy < want && playerIncome(s, p.id).gold > 0) { setU(ship); return }
  }
  // Kdo drží sněm, musí ho ubránit.
  const holds = s.mission.wonderBy === p.id || !!oak
  if (holds && (c.buildings.includes('wonder') || oak?.city === c.id)) for (const b of ['walls', 'bastion'] as BuildingId[]) if (canBuildBuilding(s, c, b)) { setB(b); return }
  const armyTarget = cities.length * 1.6 + k.armyBase + s.turn / k.armyPace + (war ? 3 : 0) + (holds ? 4 : 0) + (p.siege ? 9 : 0) + (!holds && brain >= 1 && cities.some(o => isWonderSite(s, o)) ? 2 : 0)
  // Stroje na chystané tažení se staví, i když je vojska jinak dost.
  if (p.siege && setU(wantedEngine(s, p, c))) return
  // Město má držet krok s vlastním růstem: na každých pět obyvatel aspoň tři stavby (palisády se nepočítají).
  // Dokud za tím zaostává, staví – ledaže mu hrozí nepřítel, říše nemá ani základní posádky, chystá se tažení,
  // nebo ve válce chybí víc než třetina vojska. Bez toho zbrojivé povahy nestavěly celou hru skoro nic.
  const behind = civic < Math.ceil(c.pop * 0.6)
  const calm = threat === 0 && !p.siege && mil >= cities.length * 1.5 && !(war && mil < armyTarget * 0.65)
  if (behind && calm) { const b = nextBuilding(); if (b) { setB(b); return } }
  if ((war || k.alwaysArm || holds) && mil < armyTarget) { if (setU(bestMilitary(s, p, c, false))) return }
  // Dohánění silnějšího souseda: i mírumilovná povaha zbrojí, dokud jí to pokladna unese.
  if (outgunned && mil < armyTarget * 2 && playerIncome(s, p.id).gold > 0) { if (setU(bestMilitary(s, p, c, false))) return }
  // Město pod stropem obyvatel potřebuje strouhu či stoku dřív než cokoli jiného.
  if (c.pop >= popCap(s, c) - 1) for (const b of ['aqueduct', 'sewer'] as BuildingId[]) if (canBuildBuilding(s, c, b)) { setB(b); return }
  { const b = nextBuilding(); if (b) { setB(b); return } }
  if (mil < armyTarget * 1.3 && playerIncome(s, p.id).gold > 1) { if (setU(bestMilitary(s, p, c, false))) return }
  // Není co stavět: město obchoduje, pokud už rod zná Měnu (stejný výnos jako nečinné město, jen je to vidět).
  // Příští tah se rozhodne znovu.
  c.build = canRunProject(s, c, 'wealth') ? { kind: 'project', id: 'wealth' } : null
}

/** Kolik posledních tahů hry se pokladna utrácí za dostavbu budov. */
const ENDGAME = 5

function aiSpend(s: GameState, p: Player): void {
  // Válečné povahy drží menší rezervu a žaludy dávají hlavně do vojska.
  const martial = per(p).martial
  const reserve = martial ? Math.min(per(p).reserve, 30) : per(p).reserve
  // Posledních pár tahů: žaludy po konci hry nic neznamenají, kdežto každá stavba se počítá do skóre.
  if (s.turn > s.maxTurns - ENDGAME && !p.war.some(w => w !== barbId(s))) {
    const open = citiesOf(s, p.id).filter(c => c.build?.kind === 'building' && c.build.id !== 'oak' && c.build.id !== 'sling').sort((a, b) => buyCost(s, a) - buyCost(s, b) || a.id - b.id)
    for (const c of open) { const cost = buyCost(s, c); if (cost > 0 && p.gold >= cost) buy(s, c) }
    return
  }
  if (p.gold < reserve) return
  // Zastaralé jednotky přezbrojit, když je to levné.
  for (const u of unitsOf(s, p.id)) {
    if (upgradeBlock(s, u) || p.gold - upgradeCost(s, u) < 40) continue
    upgradeUnit(s, u)
    break
  }
  if (p.gold < reserve) return
  const cities = citiesOf(s, p.id).filter(c => c.build && !(c.build.kind === 'building' && c.build.id === 'oak'))
  const arms = (c: City) => Number(martial && c.build?.kind === 'unit' && !UNITS[c.build.id].civilian)
  cities.sort((a, b) => threatNear(s, p.id, b.x, b.y, 3) - threatNear(s, p.id, a.x, a.y, 3) || arms(b) - arms(a) || buyCost(s, b) - buyCost(s, a))
  for (const c of cities) {
    const cost = buyCost(s, c)
    if (cost > 0 && p.gold - cost >= 15) { buy(s, c); return }
  }
}

// ---------------------------------------------------------------- vojsko

/** Nejlepší okamžitý útok jednotky; vrací true, když zaútočila. */
function tryAttack(s: GameState, u: Unit, bold = 0): boolean {
  const d = UNITS[u.type]
  if (d.civilian || u.attacked || u.moves <= 0) return false
  const r = d.ranged ? d.range! : 1
  const brain = u.owner === barbId(s) ? 1 : DIFFICULTY[s.difficulty].brain
  // Neopatrný počítač se pouští i do nevýhodných bojů.
  if (brain === 0) bold += 10
  let best: [number, number] | null = null
  let bv = 0
  for (const [x, y] of tilesWithin(s, u.x, u.y, r)) {
    const pv = previewAttack(s, u, x, y)
    if (!pv || pv.needWar >= 0) continue
    let v = pv.dmgDef + (pv.dmgWall ?? 0) - pv.dmgAtt * 0.9 + bold
    const kills = pv.dmgDef >= pv.defHp
    if (kills) v += pv.city ? 80 : 30
    if (pv.city && !pv.ranged && !kills && pv.city.hp > 70 && u.hp < 70) v -= 30
    if (!pv.ranged && pv.dmgAtt >= pv.attHp - 5 && !kills && brain >= 1) v -= 60
    // Soustředěná palba: načatý cíl se dorazí dřív, než se začne nový.
    if (brain >= 1 && !pv.city) v += (100 - pv.defHp) * (brain >= 2 ? 0.25 : 0.12)
    // Chytrý počítač jednotky šetří: výměnu, ve které ztratí víc než soupeř, bere jen když se vyplatí.
    if (brain >= 2 && !pv.ranged && !kills && !pv.city && pv.dmgAtt > pv.dmgDef) v -= 12
    if (pv.ranged) v += 8
    if (v > bv) { bv = v; best = [x, y] }
  }
  if (!best) return false
  return attack(s, u, best[0], best[1])
}

/** Přiblíží jednotku k cíli na vzdálenost `range` (cílové pole samo bývá obsazené). */
/** Přiblíží jednotku k cíli na dostřel `range`; vrací true, když se pohnula. (Vyvezeno kvůli testům.) */
export function approach(s: GameState, u: Unit, tx: number, ty: number, range: number): boolean {
  if (u.moves <= 0) return false
  const cur = hexDist(u.x, u.y, tx, ty)
  if (cur <= range && cur >= Math.min(range, 1)) return false
  const pm = pathMap(s, u)
  let best = -1, bd = Infinity
  for (const [x, y] of tilesWithin(s, tx, ty, range)) {
    const i = idx(s, x, y)
    if (pm.dist[i] === Infinity || (!pm.stop[i] && pm.dist[i] > 0)) continue
    if (!isNaval(u) && isWater(s.tiles[i])) continue
    const hd = hexDist(x, y, tx, ty)
    // Střelci si drží odstup.
    const v = pm.dist[i] + (range > 1 ? (range - hd) * 1.5 : 0)
    if (v < bd) { bd = v; best = i }
  }
  if (best < 0) {
    // Cesta neexistuje nebo je vše obsazeno – aspoň se přiblížit vzdušnou čarou.
    let bi = -1, bh = cur
    for (let i = 0; i < pm.dist.length; i++) {
      if (pm.dist[i] === Infinity || !pm.stop[i] || pm.dist[i] > u.moves + 2) continue
      const h = hexDist(i % s.W, (i / s.W) | 0, tx, ty)
      if (h < bh) { bh = h; bi = i }
    }
    if (bi < 0) return false
    best = bi
  }
  if (best === idx(s, u.x, u.y)) return false
  const bx = best % s.W, by = (best / s.W) | 0
  if (moveUnit(s, u, bx, by)) return true
  if (u.moves <= 0 || !s.units.includes(u)) return false
  // První krok cesty blokuje vlastní jednotka, která tam stojí opevněná: prohodit si s ní místo je rychlejší než
  // ji obcházet (a v soutěsce jediná cesta). Posádky měst se neprohazují – město by zůstalo bez obrany – a jednotka
  // se nikdy neprohodí dál od cíle.
  const step = pathTo(s, pm, bx, by)?.[0]
  if (step) {
    const mate = unitsAt(s, step[0], step[1]).find(o => o.owner === u.owner && o.fortified && !swapBlock(s, u, o))
    if (mate && !s.cities.some(c => c.x === mate.x && c.y === mate.y) && hexDist(step[0], step[1], tx, ty) < cur && swapUnits(s, u, mate)) {
      if (u.moves > 0 && s.units.includes(u)) moveUnit(s, u, bx, by)
      return true
    }
  }
  // Cestu ucpaly vlastní jednotky (kolona na úzké stezce): obejít je po nejbližším volném poli směrem k cíli.
  let side = -1, sh = hexDist(u.x, u.y, bx, by), sd = Infinity
  for (const [x, y] of tilesWithin(s, u.x, u.y, 2)) {
    const i = idx(s, x, y)
    if (!pm.stop[i] || pm.dist[i] > Math.max(u.moves, 2) || (!isNaval(u) && !u.sea && isWater(s.tiles[i]))) continue
    const h = hexDist(x, y, bx, by)
    if (h < sh || (h === sh && h < hexDist(u.x, u.y, bx, by) && pm.dist[i] < sd)) { sh = h; sd = pm.dist[i]; side = i }
  }
  return side >= 0 && moveUnit(s, u, side % s.W, (side / s.W) | 0)
}

/**
 * Kolik životů města dokáže skupina ubrat: stroje a střelci za `rounds` kol palby, pěchota za dvě kola zteče
 * (druhé už oslabená). Podle toho se rozhoduje, zda má smysl vyrazit a kdy jít na palisády.
 */
/** Cíl bližší než tolik polí od vlastního města: válka se vyhlásí už při odchodu. */
const MARCH_WAR = 7
/** Do kterého tahu vyráží výprava už v menší síle. */
const EARLY_WAR = 80
/** Jak daleko od cílového města se výprava seřadí, než udeří. */
const RALLY = 5

const nat = (s: GameState, pid: number): string => (pid === barbId(s) ? 'Krysáci' : `${NATIONS[s.players[pid].nation].name}#${pid}`)
const cityName = (s: GameState, id: number): string => s.cities.find(c => c.id === id)?.name ?? '?'

function punch(s: GameState, units: Unit[], c: City, rounds: number): number {
  const cs = cityStrength(s, c)
  const ram = units.some(u => UNITS[u.type].ram)
  // Kolik pěšáků může útočit z věže (přes palisády, proti obraně bez palisád).
  let towers = units.filter(u => UNITS[u.type].tower).length
  const csOver = cityStrength(s, c, true)
  // Vrací body, které vojsko městu ubere z palisád i obránců dohromady; palisády berou od pěchoty a střelců jen díl rány.
  let v = 0, melee = 0, wall = cityWalls(c)
  const blow = (raw: number, f: number, over = false) => {
    if (wall <= 0 || over) { v += raw; return }
    const wd = raw * f
    if (wd <= wall) { wall -= wd; v += wd } else { v += wall + raw * (wd - wall) / wd; wall = 0 }
  }
  // Stroje pálí napřed: palisády boří nejlíp.
  for (const u of units.slice().sort((a, b) => Number(!!UNITS[b.type].siege) - Number(!!UNITS[a.type].siege))) {
    if (UNITS[u.type].engine) continue
    const ranged = !!UNITS[u.type].ranged
    const over = !ranged && towers > 0 && wall > 0
    if (over) towers--
    const hit = Math.max(4, Math.min(100, 28 * Math.pow(unitStrength(s, u, { ranged, vsCity: true, ram }) / (over ? csOver : cs), 1.15)))
    blow(ranged ? hit * rounds : hit * 1.6, wallFactor(ranged, !!UNITS[u.type].siege, ram), over)
    if (!ranged) melee++
  }
  // Město se mezitím opravuje – dokud ho pěchota neobklíčí.
  return v - (melee >= SIEGE_UNITS ? 10 * Math.max(0, rounds - 2) : 10 * rounds)
}

/** Staví se ve městě Velký sněm, nebo už v něm stojí? */
function isWonderSite(s: GameState, c: City): boolean {
  return c.buildings.includes('wonder') || (c.build?.kind === 'building' && c.build.id === 'oak') || !!s.oaks?.some(o => o.city === c.id)
}

/** Dorůstá rodu Starý dub (zasazený, ale ještě nedospělý)? Tehdy ho jde pokácet a soupeři na něj táhnou. */
function oakRising(s: GameState, pid: number): boolean { const o = oakOf(s, pid); return !!o && !oakGrown(o) }

/**
 * Odpaly obřích žaludů: každý nabitý prak střílí, dokud jsou žaludy. Cíle ve válce podle ceny: cizí Starý dub (přímý zásah ho zničí),
 * sídelní město, které zásah srovná se zemí, pak ostatní sídla podle obyvatel. Na pole vedle vlastních jednotek se nestřílí.
 */
function aiAcorns(s: GameState, p: Player): void {
  if (!oakGrown(oakOf(s, p.id))) return
  for (const sl of slingsOf(s, p.id)) {
    if (sl.ready > s.turn || p.gold < OAK.shot) continue
    let best: [number, number] | null = null, bv = 0
    const tryAt = (x: number, y: number, v: number) => {
      if (v <= bv || acornBlock(s, p.id, sl.tile, x, y)) return
      if ([[x, y] as [number, number], ...neighbors(s, x, y)].some(n => unitsAt(s, n[0], n[1]).some(u => u.owner === p.id))) return
      bv = v; best = [x, y]
    }
    for (const o of s.oaks ?? []) if (o.owner !== p.id && atWar(s, p.id, o.owner)) tryAt(o.tile % s.W, (o.tile / s.W) | 0, 200 + o.stage * 20)
    for (const c of s.cities) {
      if (c.owner === p.id || c.owner === barbId(s) || c.state || !atWar(s, p.id, c.owner)) continue
      const raze = c.pop <= OAK.pop
      tryAt(c.x, c.y, (raze ? 60 : 20) + (c.seat >= 0 ? 80 : 0) + c.pop * 3 + (c.capital ? 10 : 0))
    }
    if (!best) continue
    const [x, y] = best as [number, number]
    log(s, p.id, 'dub', `odpal na ${x},${y} (hodnota ${Math.round(bv)})`)
    fireAcorn(s, p.id, sl.tile, x, y)
    if (s.over) return
  }
}

/** Umí rod postavit dobývací stroj? */
function canSiege(s: GameState, p: Player, cities: City[]): boolean {
  return cities.length > 0 && (['trebuchet', 'catapult', 'ram', 'tower'] as UnitId[]).some(id => canBuildUnit(s, cities[0], unitFor(p.nation, id)))
}

/** Vede rod právě slibné obléhání města rodu `q`? Pak se mír neuzavírá. */
function pressing(s: GameState, p: Player, q: Player): boolean {
  const plan = p.siege
  if (!plan?.go) return false
  const c = s.cities.find(o => o.id === plan.city)
  if (!c || c.owner !== q.id) return false
  const near = unitsOf(s, p.id).filter(u => !isCivilian(u) && u.hp >= 50 && hexDist(u.x, u.y, c.x, c.y) <= 4).length
  return near >= 3 || (near >= 2 && cityTotal(c) < cityFull(c) * 0.6) || s.turn - plan.since < 12
}

/** Před tažením a během něj se zdravé stejné jednotky spojují: kolem města je jen šest polí a víc síly se tam jinak nedostane. */
function aiMerge(s: GameState, p: Player): void {
  if (!p.siege || !hasTech(p, 'tactics')) return
  const pool = unitsOf(s, p.id).filter(u => !isCivilian(u) && !isNaval(u) && u.hp >= 70)
  let n = pool.length
  for (const u of pool) {
    if (n <= 6) return
    // Posádka města zůstává na místě, připojit se k ní může soused.
    if (!s.units.includes(u) || cityAt(s, u.x, u.y)) continue
    const to = mergeTargets(s, u).filter(o => o.hp >= 70).sort((a, b) => unitSize(b) - unitSize(a))[0]
    if (to && mergeUnits(s, u, to)) n--
  }
}

function nearestCity(s: GameState, pid: number, x: number, y: number): City | null {
  let best: City | null = null, bd = Infinity
  for (const c of s.cities) if (c.owner === pid) { const d = hexDist(c.x, c.y, x, y); if (d < bd) { bd = d; best = c } }
  return best
}

function aiMilitary(s: GameState, p: Player): void {
  const pid = p.id
  const cities = citiesOf(s, pid)
  aiMerge(s, p)
  const army = unitsOf(s, pid).filter(u => !isCivilian(u) && !isNaval(u))
  if (!army.length) return
  const assigned = new Set<number>()

  // Průzkumníci.
  for (const u of army) {
    if (u.type !== 'scout') continue
    assigned.add(u.id)
    explore(s, p, u)
  }

  // Posádky: každé město chce jednu jednotku, ohrožená města nejdřív.
  const byThreat = cities.slice().sort((a, b) => threatNear(s, pid, b.x, b.y, 4) - threatNear(s, pid, a.x, a.y, 4))
  for (const c of byThreat) {
    let best: Unit | null = null, bd = Infinity
    for (const u of army) {
      if (assigned.has(u.id)) continue
      const ud = UNITS[u.type]
      const d = hexDist(u.x, u.y, c.x, c.y) + (ud.mounted ? 3 : 0) + (ud.siege ? 5 : 0) - (ud.ranged ? 1 : 0)
      if (d < bd) { bd = d; best = u }
    }
    if (!best || bd > 9) continue
    assigned.add(best.id)
    if (best.x !== c.x || best.y !== c.y) moveUnit(s, best, c.x, c.y)
    if (best.x === c.x && best.y === c.y) {
      // Posádka střílí vždy, zblízka útočí jen výhodně a vrací se zpět do města díky opevnění.
      if (UNITS[best.type].ranged) tryAttack(s, best)
      if (best.moves > 0 && !best.attacked) best.fortified = true
    } else tryAttack(s, best)
  }

  // Stráž sněmu: město, které sněm staví nebo drží, má kromě posádky ještě jednotky hned za palisádami.
  const brain = DIFFICULTY[s.difficulty].brain
  const shrine = brain >= 1 ? cities.find(o => isWonderSite(s, o)) : undefined
  if (shrine) {
    const tree = s.oaks?.find(o => o.city === shrine.id && o.owner === pid)
    const want = (shrine.buildings.includes('wonder') || tree ? 2 : 1) + (brain >= 2 ? 1 : 0)
    const pool = army.filter(u => !assigned.has(u.id) && s.units.includes(u) && !UNITS[u.type].siege && hexDist(u.x, u.y, shrine.x, shrine.y) <= 10)
      .sort((a, b) => hexDist(a.x, a.y, shrine.x, shrine.y) - hexDist(b.x, b.y, shrine.x, shrine.y) || a.id - b.id).slice(0, want)
    // První ze stráže stojí přímo na stromě: kdo by ho chtěl kácet, musí ji napřed porazit.
    const tx = tree ? tree.tile % s.W : -1, ty = tree ? (tree.tile / s.W) | 0 : -1
    let onTree = !!tree && unitsAt(s, tx, ty).some(u => u.owner === pid && !isCivilian(u) && !pool.includes(u))
    for (const u of pool) {
      assigned.add(u.id)
      if (tree && !onTree) {
        onTree = true
        if (u.x !== tx || u.y !== ty) moveUnit(s, u, tx, ty)
        if (s.units.includes(u) && u.x === tx && u.y === ty) { if (UNITS[u.type].ranged) tryAttack(s, u); if (u.moves > 0 && !u.attacked) u.fortified = true; continue }
        if (s.units.includes(u)) tryAttack(s, u)
        continue
      }
      if (tryAttack(s, u) && (u.moves <= 0 || !s.units.includes(u))) continue
      if (hexDist(u.x, u.y, shrine.x, shrine.y) > 1) approach(s, u, shrine.x, shrine.y, 1)
      else if (u.moves >= UNITS[u.type].move && !u.attacked) u.fortified = true
      if (s.units.includes(u)) tryAttack(s, u)
    }
  }

  // Kácení: na cizí Starý dub, se kterým rod válčí, se postaví nejbližší jednotka a zůstane tam, dokud strom nepadne.
  for (const o of s.oaks ?? []) {
    if (o.owner === pid || !atWar(s, pid, o.owner)) continue
    const ox = o.tile % s.W, oy = (o.tile / s.W) | 0
    const on = unitsAt(s, ox, oy).find(u => !isCivilian(u))
    if (on?.owner === pid) { assigned.add(on.id); if (UNITS[on.type].ranged) tryAttack(s, on); continue }
    if (on) continue
    const u = army.filter(v => !assigned.has(v.id) && s.units.includes(v) && !UNITS[v.type].siege && v.hp >= 50 && hexDist(v.x, v.y, ox, oy) <= 6)
      .sort((a, b) => hexDist(a.x, a.y, ox, oy) - hexDist(b.x, b.y, ox, oy) || a.id - b.id)[0]
    if (!u) continue
    assigned.add(u.id)
    moveUnit(s, u, ox, oy)
    if (s.units.includes(u) && (u.x !== ox || u.y !== oy)) tryAttack(s, u)
  }

  const field = army.filter(u => !assigned.has(u.id) && s.units.includes(u))
  if (!field.length) return

  // Válečný cíl: nejbližší nepřátelské město. Jednou zvoleného cíle se vojsko drží, dokud město nepadne nebo nenastane mír.
  // Dubová tvrz: rod, který zrovna neválčí a má pohromadě slušné vojsko, se čas od času vypraví na strážce.
  // Když se výprava dlouho nerozběhne, vzdá to a zkusí to později.
  const throne = s.cities.find(c => c.throne && c.owner === barbId(s)) ?? null
  if (throne) {
    const others = p.war.some(w => w !== barbId(s))
    if (p.siege?.city === throne.id && (others || (!p.siege.go && s.turn - p.siege.since > 30))) {
      log(s, pid, 'tažení', `výprava na ${throne.name} odložena: ${others ? 'válka s jiným rodem' : 'vojsko se nesešlo'}`)
      p.siege = null; p.peaceUntil[barbId(s)] = s.turn + 20
    } else if (!p.siege && !others && s.turn >= 45 && s.turn >= (p.peaceUntil[barbId(s)] ?? 0) && field.length >= per(p).marchAt + 3 && rand(s) < (per(p).martial ? 0.2 : 0.08)) {
      p.siege = { city: throne.id, go: false, since: s.turn }
      log(s, pid, 'tažení', `plán na ${throne.name}: strážci starého hvozdu, obrana ${cityTotal(throne)}; vlastních jednotek ${field.length}`)
    }
  }
  const prize = (c: City) => c.buildings.includes('wonder') || !!s.oaks?.some(o => o.city === c.id && o.owner === c.owner)
  const temple = s.cities.find(c => prize(c) && foeCity(s, p, c)) ?? null
  const kept = p.siege ? s.cities.find(c => c.id === p.siege!.city && foeCity(s, p, c)) ?? null : null
  const busy = !!kept && !!p.siege?.go && (cityTotal(kept) < cityFull(kept) * 0.6 || army.filter(u => hexDist(u.x, u.y, kept.x, kept.y) <= 4).length >= 3)
  let target: City | null = busy ? kept : temple ?? kept
  // Chystané tažení před vyhlášením války; skutečná válka s někým jiným má přednost.
  let pre = false
  if (!target && p.siege?.pre) {
    const c = s.cities.find(o => o.id === p.siege!.city)
    const o = c ? s.players[c.owner] : null
    const ok = !!c && !!o && o.id !== pid && o.id !== barbId(s) && o.alive && !p.war.some(w => w !== barbId(s))
      && s.turn >= (p.peaceUntil[o.id] ?? 0) && !(o.human && s.turn < (p.pactUntil[o.id] ?? 0)) && (s.turn - p.siege.since <= (p.siege.go ? 45 : 36) || isWonderSite(s, c!))
    if (ok) { target = c!; pre = true } else {
      log(s, pid, 'tažení', `plán na město ${c?.name ?? '?'} zrušen před válkou: ${!c || !o || !o.alive ? 'cíl zanikl' : p.war.some(w => w !== barbId(s)) ? 'mezitím jiná válka' : s.turn - p.siege.since > (p.siege.go ? 45 : 24) ? `nestihlo se to za ${s.turn - p.siege.since} tahů (${p.siege.go ? 'na pochodu' : 'při shromažďování'})` : 'mír nebo smlouva s majitelem'}`)
      p.siege = null
    }
  }
  const home = cities.find(c => c.capital) ?? cities[0]
  if (!target && (p.war.length || stateCities(s).some(c => stateHostile(s, c, pid))) && home) {
    let bd = Infinity
    for (const c of s.cities) {
      // Kde leží města rodu, se kterým se zná, ví každý (poslové, kupci) – bez toho by vojsko nemělo kam táhnout.
      if (!foeCity(s, p, c) || c.owner === barbId(s) && !p.explored[idx(s, c.x, c.y)]) continue
      // Město se Velkým sněmem má přednost před vším ostatním.
      const d = hexDist(home.x, home.y, c.x, c.y) + cityTotal(c) / 80 - (prize(c) ? 100 : 0) - (c.seat >= 0 ? TUNE.seatFocus : 0)
      if (d < bd) { bd = d; target = c }
    }
  }
  // Tažení: vojsko se nejdřív shromáždí u vlastního města nejblíž cíli, počká na dobývací stroje a teprve pak vyrazí pohromadě.
  const fit = field.filter(u => u.hp >= 60)
  let march = false
  let stage: City | null = null
  let storm = false, engines = false, rally = false
  const dT = (u: Unit) => hexDist(u.x, u.y, target!.x, target!.y)
  if (!target) { if (p.siege) log(s, pid, 'tažení', `konec: ${cityName(s, p.siege.city)} už není cílem (${p.siege.go ? 'výprava byla na cestě' : 'chystalo se'})`); p.siege = null }
  else {
    if (p.siege?.city !== target.id) { p.siege = { city: target.id, go: false, since: s.turn }; log(s, pid, 'tažení', `cíl ve válce: ${target.name} (${nat(s, target.owner)}), obrana ${cityTotal(target)} / ${cityFull(target)}`) }
    if (!pre) p.siege.pre = false
    const plan = p.siege
    stage = cities.slice().sort((a, b) => hexDist(a.x, a.y, target!.x, target!.y) - hexDist(b.x, b.y, target!.x, target!.y) || a.id - b.id)[0] ?? null
    const k = per(p)
    // Na sněm v rukou jiného rodu se spěchá (běží odpočet); na strážce Dubové tvrze ne, tam se čeká na plnou sílu.
    const rush = target.owner !== barbId(s) && (target.buildings.includes('wonder') || oakRising(s, target.owner) && prize(target) || (isWonderSite(s, target) && target.prod > BUILDINGS.oak.cost * 0.5))
    const need = rush ? 2 : k.marchAt
    const full = cityFull(target)
    if (!plan.go) {
      // Vyráží se, až má shromážděné vojsko na město sílu: stroje mu dají čtyři kola palby, pěchota pak zteč.
      const ready = fit.filter(u => !stage || hexDist(u.x, u.y, stage.x, stage.y) <= 3 || dT(u) <= 6)
      const melee = headcount(ready.filter(u => !UNITS[u.type].ranged && !UNITS[u.type].engine))
      const power = punch(s, ready, target, 4)
      const waited = s.turn - plan.since
      // Kdo umí stavět stroje, nevyráží bez jednotky Kláda (pěchotě přidá sílu) nebo tří střílejících strojů, leda by se čekání protáhlo.
      const eng = ready.filter(u => UNITS[u.type].siege && !UNITS[u.type].engine).length
      // Před válkou se čeká v klidu na plnou sílu; už ve válce se po čase vyráží i s menší.
      const late = !pre && waited > 10
      const engOk = !canSiege(s, p, cities) || ready.some(u => UNITS[u.type].engine) || eng >= (late ? 1 : 3)
      // Rané výpravy jsou menší: mladé město má slabou obranu a čekat na velké vojsko by trvalo do půlky hry.
      const early = s.turn < EARLY_WAR
      const enough = melee >= (late ? 2 : early ? 4 : 6) && engOk && power >= full * (late ? 0.8 : early ? 1.3 : 1.7)
      if (headcount(ready) >= need && (enough || rush)) {
        // Na vzdálený cíl se vyráží ještě v míru; válka se vyhlásí, až bude výprava na dosah (viz níže).
        log(s, pid, 'tažení', `výprava vyráží na ${target.name}: jednotek ${headcount(ready)} (pěchota ${melee}, strojů ${eng}), odhad škody ${Math.round(power)} proti obraně ${full}, čekalo se ${waited} tahů${pre ? ', zatím v míru' : ''}${rush ? ', spěch kvůli sněmu' : ''}`)
        if (pre && (rush || !stage || hexDist(stage.x, stage.y, target.x, target.y) <= MARCH_WAR)) { log(s, pid, 'válka', `rodu ${nat(s, target.owner)}: cíl ${target.name} je blízko, vyhlašuje se při odchodu`); declareWar(s, pid, target.owner); plan.pre = false }
        plan.go = true; plan.since = s.turn
      }
    } else if (fit.length < 2 || (!rush && s.turn - plan.since > 6 && punch(s, fit, target, 4) < cityTotal(target) * 0.6)) {
      log(s, pid, 'tažení', `ústup od ${target.name}: ${fit.length < 2 ? `zbývá jen ${fit.length} zdravých jednotek` : `odhad škody ${Math.round(punch(s, fit, target, 4))} nestačí na obranu ${cityTotal(target)}`}; výprava trvala ${s.turn - plan.since} tahů, nejbližší jednotka ${Math.min(99, ...fit.map(dT))} polí od města`)
      plan.go = false; plan.since = s.turn
    }
    march = plan.go
    // Zteč: jakmile vojsko u města dokáže palisády srazit do dvou kol, jde pěchota na věc.
    const at = fit.filter(u => dT(u) <= 4)
    storm = at.some(u => !UNITS[u.type].ranged && !UNITS[u.type].engine) && punch(s, at, target, 2) >= cityTotal(target)
    engines = at.some(u => UNITS[u.type].siege)
    // Výprava = kdo už od shromaždiště vyrazil; posily a uzdravení, kteří teprve vycházejí z domova, ji nezdržují.
    const out = stage ? hexDist(stage.x, stage.y, target.x, target.y) : Infinity
    const gone = fit.filter(u => dT(u) < out - 1)
    const exp = gone.length >= 4 ? gone : fit.filter(u => dT(u) <= out + 3)
    // Seřadiště před městem: výprava se nejdřív srazí pár polí od cíle a udeří až pohromadě. Do té doby trvá mír, pokud v něm vyrazila.
    if (plan.go && !plan.hit) {
      // Přes zavřené hranice v míru neprojde: seřadiště je pak u hranice a válka se vyhlásí tam.
      const shut = plan.pre && target.owner !== barbId(s) && !openBorders(s, pid, target.owner)
      const atBorder = (u: Unit) => shut && neighbors(s, u.x, u.y).some(([x, y]) => s.tiles[idx(s, x, y)].owner === target!.owner)
      const here = headcount(exp.filter(u => dT(u) <= RALLY + 2 || atBorder(u)))
      if (here >= 3) plan.at ??= s.turn
      if (rush || here >= Math.max(4, Math.ceil(headcount(exp) * 0.6)) || (plan.at !== undefined && s.turn - plan.at >= 6 && here >= 3)) {
        log(s, pid, 'tažení', `úder na ${target.name}: na seřadišti ${here} z ${headcount(exp)} jednotek výpravy, pochod trval ${s.turn - plan.since} tahů, obrana města ${cityTotal(target)} / ${cityFull(target)}`)
        plan.hit = true; plan.at = s.turn; plan.since = s.turn
        if (plan.pre) { log(s, pid, 'válka', `rodu ${nat(s, target.owner)}: výprava stojí před městem ${target.name}`); declareWar(s, pid, target.owner); plan.pre = false }
      }
    }
    if (!plan.go) { delete plan.hit; delete plan.at }
    rally = plan.go && !plan.hit
    // Pěchota nečeká u palisád donekonečna: když stroje nejsou na cestě, nebo se čeká už čtvrtý tah, jde na zteč i bez nich.
    const foot = headcount(at.filter(u => !UNITS[u.type].ranged && !UNITS[u.type].engine))
    const coming = fit.some(u => UNITS[u.type].siege && !UNITS[u.type].engine && dT(u) > UNITS[u.type].range! && dT(u) <= 8)
    if (!storm && plan.hit && foot >= 3 && (!coming || s.turn - (plan.at ?? s.turn) >= 3)) storm = true
  }

  // Na pochodu táhne napřed čelo, ať zadní řady nenarážejí do stojících.
  if (target && march) field.sort((a, b) => dT(a) - dT(b) || a.id - b.id)
  // Střelci pálí první, aby pěchota dorážela už načaté cíle.
  if (brain >= 1) for (const u of field) if (UNITS[u.type].ranged && s.units.includes(u) && u.hp >= 40) tryAttack(s, u)
  // Kdy se raněná jednotka stahuje: neopatrný počítač skoro nikdy, chytrý dřív.
  const flee = brain === 0 ? 20 : brain === 1 ? 40 : 50
  const frost = brain >= 1 && !!seasonOf(s) && (isWinter(s) || seasonAt(s.turn + 1) === 'winter')
  // Beranidla a věže na pochodu jedou s pěchotou: tahnou se až po ní, aby věděly, kde stojí.
  const carts: Unit[] = []
  for (const u of field) {
    if (!s.units.includes(u)) continue
    const ud = UNITS[u.type]
    if (ud.engine && march && target && u.hp >= flee) { carts.push(u); continue }
    const near = nearestCity(s, pid, u.x, u.y)
    // Zraněné jednotky se stahují a léčí. V zimě (a tah před ní) se mimo vlastní území nikdo nevyléčí,
    // takže se odtud raněná jednotka stahuje dřív.
    if (u.hp < flee + (frost && s.tiles[idx(s, u.x, u.y)].owner !== pid ? 20 : 0) && near) {
      if (tryAttack(s, u, brain >= 2 ? -25 : -15)) continue
      const t = s.tiles[idx(s, u.x, u.y)]
      if (t.owner !== pid || threatNear(s, pid, u.x, u.y, 1) > 0) approach(s, u, near.x, near.y, 1)
      continue
    }
    if (tryAttack(s, u)) { if (u.moves <= 0 || !s.units.includes(u)) continue }
    // Nepřítel poblíž vlastního území má přednost.
    let foe: Unit | null = null, fd = Infinity
    for (const o of s.units) {
      if (isCivilian(o) && o.owner === barbId(s)) continue
      if (!atWar(s, pid, o.owner) || !p.visible[idx(s, o.x, o.y)]) continue
      const d = hexDist(u.x, u.y, o.x, o.y)
      const own = near ? hexDist(near.x, near.y, o.x, o.y) : 99
      // Pěchota na loď nedosáhne.
      if (!ud.ranged && isOpenWater(s, s.tiles[idx(s, o.x, o.y)])) continue
      if (d <= 5 && own <= 6 && d < fd) { fd = d; foe = o }
    }
    // Výprava se nenechá odlákat: domov brání posádky a jednotky, které ještě nevyrazily.
    const away = march && !!target && !!stage && dT(u) < hexDist(stage.x, stage.y, target.x, target.y) - 1
    if (foe && u.hp >= 50 && !(away && fd > 2)) {
      approach(s, u, foe.x, foe.y, ud.ranged ? ud.range! : 1)
      if (s.units.includes(u)) tryAttack(s, u)
      continue
    }
    const onWater = isWater(s.tiles[idx(s, u.x, u.y)])
    if (u.sea && !march && !onWater) u.sea = false
    if (march && target) {
      // Výsadek: když je cesta po moři výrazně kratší (nebo jediná), jednotka se nalodí.
      if (!u.sea && hasTech(p, 'sailing') && isCoastal(s, target.x, target.y)) {
        const goal = (m: PathMap) => Math.min(...tilesWithin(s, target!.x, target!.y, 1).map(([x, y]) => (isWater(s.tiles[idx(s, x, y)]) ? Infinity : m.dist[idx(s, x, y)])))
        const land = goal(pathMap(s, u))
        u.sea = true
        const sea = goal(pathMap(s, u))
        if (!(sea < Infinity && (land === Infinity || sea < land * 0.7))) u.sea = false
      }
      const d = dT(u)
      // Na seřadiště: dojít pár polí před město a počkat na ostatní.
      if (rally) {
        if (d > RALLY) approach(s, u, target.x, target.y, RALLY)
        else if (u.moves >= ud.move) u.fortified = true
        if (s.units.includes(u)) tryAttack(s, u, 6)
        continue
      }
      // Stroje a střelci pálí hned. Pěchota čeká mimo dostřel palisád, dokud není město zralé na zteč.
      if (ud.ranged) {
        // Stroje nejdou napřed bez krytí: drží se za pěchotou.
        const covered = !ud.siege || d <= ud.range! || fit.some(o => !UNITS[o.type].ranged && dT(o) <= d + 1)
        if (covered) approach(s, u, target.x, target.y, ud.range!)
        else if (u.moves >= ud.move) u.fortified = true
        if (s.units.includes(u)) tryAttack(s, u, 6)
        continue
      }
      if (storm) { approach(s, u, target.x, target.y, 1); if (s.units.includes(u)) tryAttack(s, u, 55); continue }
      approach(s, u, target.x, target.y, 3)
      if (s.units.includes(u)) tryAttack(s, u, engines ? 0 : 6)
      continue
    }
    // Shromaždiště před tažením.
    if (target && stage && !march && u.hp >= 60) {
      if (hexDist(u.x, u.y, stage.x, stage.y) > 2) approach(s, u, stage.x, stage.y, 2)
      else if (u.moves >= ud.move) u.fortified = true
      continue
    }
    // Barbarské brlohy v dosahu.
    if (u.hp >= 70 && near && !ud.siege) {
      let camp: [number, number] | null = null, cd = Infinity
      for (let i = 0; i < s.tiles.length; i++) {
        if (s.tiles[i].special !== 'camp' || !p.explored[i]) continue
        const x = i % s.W, y = (i / s.W) | 0
        const d = hexDist(near.x, near.y, x, y)
        if (d <= 6 && d < cd) { cd = d; camp = [x, y] }
      }
      if (camp && field.length >= 2) {
        const guard = militaryAt(s, camp[0], camp[1])
        if (guard) { approach(s, u, camp[0], camp[1], ud.ranged ? ud.range! : 1); if (s.units.includes(u)) tryAttack(s, u, 4) }
        else moveUnit(s, u, camp[0], camp[1])
        continue
      }
    }
    // Jinak hlídka poblíž domova.
    if (near) {
      const d = hexDist(u.x, u.y, near.x, near.y)
      if (d > 2) approach(s, u, near.x, near.y, 2)
      else if (u.moves >= ud.move) u.fortified = true
    }
  }
  if (target) for (const u of carts) cartMove(s, u, target, fit, brain)
}

/**
 * Kláda či věž na pochodu: najede na pole k vlastní pěchotě, která ho kryje (přednost má ta nejblíž cíli),
 * a s ní pak dojede k hradbám. Bez krytí čeká o kus dál, kam palisády nedostřelí.
 */
function cartMove(s: GameState, u: Unit, target: City, fit: Unit[], brain: number): void {
  const dT = (o: Unit) => hexDist(o.x, o.y, target.x, target.y)
  const free = (o: Unit) => !s.units.some(e => e !== u && e.owner === u.owner && e.x === o.x && e.y === o.y && isEngine(e))
  const hosts = fit.filter(o => s.units.includes(o) && slotOf(o) === 'mil' && !UNITS[o.type].ranged && !isNaval(o) && !isEmbarked(s, o) && free(o))
  // Věž má smysl jen u pěšáka hned u palisád (nebo na cestě k nim); jednotce Kláda stačí být u města.
  hosts.sort((a, b) => (dT(a) + hexDist(u.x, u.y, a.x, a.y) * 0.5) - (dT(b) + hexDist(u.x, u.y, b.x, b.y) * 0.5) || a.id - b.id)
  const host = hosts[0]
  if (host && !(host.x === u.x && host.y === u.y)) moveUnit(s, u, host.x, host.y)
  if (host && host.x === u.x && host.y === u.y) return
  // Na krytí nedosáhne: drží se mimo dostřel palisád.
  if (s.units.includes(u) && u.moves > 0 && dT(u) > 3) approach(s, u, target.x, target.y, brain >= 1 ? 4 : 3)
}

/** Plavidla: střílejí a útočí na vše v dosahu, stíhají nepřítele u pobřeží, ve válce ostřelují přímořská města, jinak hlídkují doma. */
function aiNavy(s: GameState, p: Player): void {
  const pid = p.id
  // Ve válce s jiným rodem se zdravé stejné plavidla spojují ve flotilu či loďstvo: na moři rozhoduje síla jedné
  // lodi, ne jejich počet. Aspoň dvě samostatná plavidla si rod nechává, ať má čím hlídat pobřeží.
  if (p.war.some(w => w !== barbId(s))) {
    let afloat = unitsOf(s, pid).filter(isNaval).length
    for (const u of unitsOf(s, pid).filter(isNaval)) {
      if (afloat <= 2) break
      if (!s.units.includes(u) || u.hp < 70 || u.moves <= 0) continue
      const to = mergeTargets(s, u).filter(o => o.hp >= 70).sort((a, b) => unitSize(b) - unitSize(a))[0]
      if (to && mergeUnits(s, u, to)) afloat--
    }
  }
  for (const u of unitsOf(s, pid).filter(isNaval)) {
    if (!s.units.includes(u)) continue
    const ud = UNITS[u.type]
    const range = ud.ranged ? ud.range! : 1
    const near = nearestCity(s, pid, u.x, u.y)
    if (u.hp < 40 && near) { if (!tryAttack(s, u, -15)) approach(s, u, near.x, near.y, 1); continue }
    if (tryAttack(s, u)) { if (u.moves <= 0 || !s.units.includes(u)) continue }
    let foe: Unit | null = null, fd = Infinity
    for (const o of s.units) {
      if (!atWar(s, pid, o.owner) || !p.visible[idx(s, o.x, o.y)]) continue
      // Vor dosáhne jen na cíle na vodě.
      if (!ud.ranged && !isOpenWater(s, s.tiles[idx(s, o.x, o.y)])) continue
      const d = hexDist(u.x, u.y, o.x, o.y)
      if (d <= 8 && d < fd) { fd = d; foe = o }
    }
    if (foe) { approach(s, u, foe.x, foe.y, range); if (s.units.includes(u)) tryAttack(s, u); continue }
    if (ud.ranged && p.war.length) {
      let target: City | null = null, bd = Infinity
      for (const c of s.cities) {
        if (!p.war.includes(c.owner) || !p.explored[idx(s, c.x, c.y)] || !isCoastal(s, c.x, c.y)) continue
        const d = hexDist(u.x, u.y, c.x, c.y)
        if (d < bd) { bd = d; target = c }
      }
      if (target && bd <= 24) { approach(s, u, target.x, target.y, range); if (s.units.includes(u)) tryAttack(s, u, 6); continue }
    }
    if (near && hexDist(u.x, u.y, near.x, near.y) > 3) approach(s, u, near.x, near.y, 2)
    else if (u.moves >= ud.move) u.fortified = true
  }
}

/** Automatika hráčových jednotek: hrabáči vylepšují pole, ostatní zkoumají mapu. */
export function autoUnits(s: GameState, pid = 0): void {
  const p = s.players[pid]
  const claimed = new Set<number>()
  for (const u of unitsOf(s, pid)) {
    if (!u.auto || !s.units.includes(u)) continue
    if (u.type === 'worker') {
      // Rozdělaná práce jiných hrabáčů se nedubluje.
      for (const o of unitsOf(s, pid)) if (o !== u && o.type === 'worker' && o.work) claimed.add(idx(s, o.x, o.y))
      aiWorker(s, p, u, claimed)
      // Automatika plánuje každý tah znovu: cesta k práci se na začátku příštího tahu nedojde naslepo
      // (mezitím se mohl přiblížit nepřítel), hrabáče vede zase až automatika.
      if (s.units.includes(u) && u.auto) { u.goto = null; delete u.stuck }
    } else {
      // Nová cizí jednotka na dohled průzkum zastaví: ať už se objevila během cizích tahů, nebo na ni průzkumník právě narazil.
      const met = (): Unit | undefined => { const known = u.seen ?? []; return strangersInSight(s, u).find(o => !known.includes(o.id)) }
      const halt = (o: Unit) => {
        u.auto = false; delete u.seen; stopUnit(u)
        const who = o.owner === barbId(s) ? (UNITS[o.type].thief ? 'havěť' : 'Krysáci') : NATIONS[s.players[o.owner].nation].name
        note(s, pid, `${UNITS[u.type].name}: na dohled je cizí jednotka (${UNITS[o.type].name}, ${who}), automatický průzkum končí.`, 'info', o.x, o.y)
      }
      const before = met()
      if (before) { halt(before); continue }
      if (!explore(s, p, u)) {
        u.auto = false; u.fortified = false; delete u.seen
        note(s, pid, `${UNITS[u.type].name}: není už co zkoumat, automatický průzkum končí.`, 'info', u.x, u.y)
        continue
      }
      if (!s.units.includes(u)) continue
      const after = met()
      if (after) halt(after)
      else u.seen = strangersInSight(s, u).map(o => o.id)
    }
  }
  followAll(s, pid)
}

/**
 * O kmenové vesnice se soutěží: ke každé známé vesnici vyrazí nejbližší volná bojová jednotka, která tam dojde
 * do tří tahů. Posádky měst a jednotky na tažení zůstávají, kde jsou, a kde hrozí nepřítel, tam se nechodí.
 */
function aiHuts(s: GameState, p: Player): void {
  if (p.siege?.go) return
  const huts: number[] = []
  for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i].special === 'hut' && p.explored[i]) huts.push(i)
  if (!huts.length) return
  const free = unitsOf(s, p.id).filter(u => !isCivilian(u) && !isNaval(u) && u.moves > 0 && u.hp >= 50 && !cityAt(s, u.x, u.y) && !isEmbarked(s, u))
  const sent = new Set<number>()
  for (const h of huts) {
    const hx = h % s.W, hy = (h / s.W) | 0
    if (threatNear(s, p.id, hx, hy, 2) > 0) continue
    let best: Unit | null = null, bt = 3, bd = Infinity
    for (const u of free) {
      if (sent.has(u.id) || hexDist(u.x, u.y, hx, hy) > 8) continue
      const pm = pathMap(s, u)
      if (pm.dist[h] === Infinity || !pm.stop[h]) continue
      if (pm.turns[h] < bt || (pm.turns[h] === bt && pm.dist[h] < bd)) { bt = pm.turns[h]; bd = pm.dist[h]; best = u }
    }
    if (best && bt < 3) { sent.add(best.id); moveUnit(s, best, hx, hy); best.goto = null }
  }
}

/**
 * Pošle jednotku k nejbližší hranici poznaného světa; false = není kam.
 * Pěší průzkumník zkoumá nejdřív pevninu, na kterou dojde (i přes vodu, zná-li cestu). Když na souši nic nezbývá
 * a rod umí plout, nalodí se a zkoumá po moři, dokud nenarazí na další břeh.
 */
function explore(s: GameState, p: Player, u: Unit): boolean {
  if (u.hp < 50) return true
  stopUnit(u)
  const naval = isNaval(u)
  const pick = (water: boolean): number => {
    const pm = pathMap(s, u)
    let best = -1, bv = Infinity
    for (let i = 0; i < s.tiles.length; i++) {
      if (pm.dist[i] === Infinity || !pm.stop[i] || p.explored[i] === 0) continue
      const x = i % s.W, y = (i / s.W) | 0
      // Hranice poznaného světa: sousedí s neprozkoumaným polem.
      if (!neighbors(s, x, y).some(n => !p.explored[idx(s, n[0], n[1])])) continue
      if (threatNear(s, p.id, x, y, 2) > 0) continue
      if (!naval && !water && isWater(s.tiles[i])) continue
      const v = pm.dist[i] + ((i * 7 + u.id) % 5) * 0.3
      if (v < bv) { bv = v; best = i }
    }
    return best
  }
  // Známá poustevna na dosah pár tahů má přednost před hranicí poznaného světa: kdo přijde první, bere dar.
  {
    const pm = pathMap(s, u)
    let hut = -1, hd = 10
    for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i].special === 'hut' && p.explored[i] && pm.dist[i] < hd && pm.stop[i] && threatNear(s, p.id, i % s.W, (i / s.W) | 0, 2) === 0) { hd = pm.dist[i]; hut = i }
    if (hut >= 0) { moveUnit(s, u, hut % s.W, (hut / s.W) | 0); u.goto = null; return true }
  }
  let best = pick(naval)
  if (best < 0 && !naval && hasTech(p, 'sailing')) {
    // Na souši není co zkoumat: po moři dál. Jednotky počítače se jinak samy nenaloďují.
    if (!p.human) u.sea = true
    best = pick(true)
    if (best < 0 && !p.human && !isWater(s.tiles[idx(s, u.x, u.y)])) u.sea = false
  }
  if (best >= 0) { moveUnit(s, u, best % s.W, (best / s.W) | 0); u.goto = null; return true }
  u.fortified = true
  return false
}

// ---------------------------------------------------------------- krysáci

/** Je `o` pro barbara `u` příliš tvrdý oříšek? Zdravá bojová jednotka o tolik silnější, kolik obtížnost dovolí (`tough`), na kterou nemůže střílet. */
function tough(s: GameState, u: Unit, o: Unit): boolean {
  const a = UNITS[u.type], d = UNITS[o.type]
  return !d.civilian && !a.ranged && o.hp > 50 && d.str >= a.str * DIFFICULTY[s.difficulty].barb.tough
}

export function barbTurn(s: GameState): void {
  const diff = DIFFICULTY[s.difficulty].barb
  updateVisibility(s, barbId(s))
  // Posily z táborů.
  for (let i = 0; i < s.tiles.length; i++) {
    if (s.tiles[i].special !== 'camp') continue
    const x = i % s.W, y = (i / s.W) | 0
    const mine = s.units.filter(u => u.owner === barbId(s) && u.home === i)
    const guard = militaryAt(s, x, y)
    const cap = 2 + (s.turn > 50 ? 1 : 0)
    const due = (s.turn + i) % diff.every === 0
    // Poplach: cizí jednotka u brlohu. Tábor, který nemá koho poslat, svolá posily dřív než v běžném rytmu.
    // Počítají se jen ti, kdo mohou zasáhnout: zdraví a poblíž. Zraněný nebo zatoulaný štvanec místo neblokuje,
    // brloh ale ani při poplachu nepřeroste o víc než jednu jednotku nad běžný strop.
    const ready = mine.filter(u => u.hp >= 50 && hexDist(u.x, u.y, x, y) <= diff.alarm + 2).length
    const alarm = diff.alarm > 0 && ready < diff.pack && (s.turn + i) % diff.rally === 0
      && s.units.some(o => o.owner !== barbId(s) && hexDist(o.x, o.y, x, y) <= diff.alarm)
    if ((!guard && mine.length === 0 && s.turn % 3 === 0) || (s.turn > 6 && ((due && mine.length < cap) || (alarm && mine.length <= cap)))) {
      let spot: [number, number] | null = guard ? null : [x, y]
      if (!spot) for (const n of neighbors(s, x, y)) { if (TERRAIN[s.tiles[idx(s, n[0], n[1])].t].passable && !unitsAt(s, n[0], n[1]).length && !cityAt(s, n[0], n[1])) { spot = n; break } }
      if (spot) {
        const pool: UnitId[] = s.turn < 28 ? ['warrior', 'warrior', 'archer'] : s.turn < 65 ? ['warrior', 'spearman', 'archer', 'spearman'] : ['spearman', 'swordsman', 'archer', 'horseman']
        const u = makeUnit(s, barbId(s), pool[randInt(s, pool.length)], spot[0], spot[1])
        u.home = i
        emit({ e: 'spawn', unit: u.id, x: u.x, y: u.y })
      }
    }
  }
  const raidEvery = s.difficulty === 'easy' ? 22 : s.difficulty === 'normal' ? 15 : 11
  if (s.turn >= 30 && s.turn % raidEvery === 0) seaRaid(s)
  // Dubová tvrz: posádka se pravidelně doplňuje a přezbrojuje.
  if (s.turn % THRONE_REFILL === 0) throneGuards(s)
  spawnSquirrel(s)
  const reach = diff.reach
  for (const u of unitsOf(s, barbId(s))) {
    if (!s.units.includes(u)) continue
    if (UNITS[u.type].thief) { squirrelTurn(s, u); continue }
    const water = isWater(s.tiles[idx(s, u.x, u.y)])
    if (u.sea && !water) u.sea = false
    if (water) {
      // Krysí piráti: loď napadá plavidla a blokuje přístaviště, nájezdníci plují k nejbližšímu městu.
      const naval = isNaval(u)
      if (UNITS[u.type].swan) { swanTurn(s, u); continue }
      if (tryAttack(s, u, 3)) { u.idle = 0; continue }
      if (naval && pirateShip(s, u)) continue
      let prey: Unit | null = null, pd = Infinity
      if (naval) for (const o of s.units) {
        if (o.owner === barbId(s) || !isWater(s.tiles[idx(s, o.x, o.y)])) continue
        const d = hexDist(u.x, u.y, o.x, o.y)
        if (d <= 6 && d < pd) { pd = d; prey = o }
      }
      if (prey) { approach(s, u, prey.x, prey.y, 1); if (s.units.includes(u)) tryAttack(s, u, 3); continue }
      let c: City | null = null, cd = Infinity
      for (const o of s.cities) { if (o.state) continue; const d = hexDist(u.x, u.y, o.x, o.y); if (d < cd) { cd = d; c = o } }
      if (c && cd <= 14) { if (naval) { if (cd > 2) approach(s, u, c.x, c.y, 2) } else approach(s, u, c.x, c.y, 1) }
      continue
    }
    const hx = u.home >= 0 ? u.home % s.W : u.x, hy = u.home >= 0 ? (u.home / s.W) | 0 : u.y
    const isGuard = u.home >= 0 && u.x === hx && u.y === hy
    // Krysáci jsou draví: napadnou i vyrovnaného soupeře, stráž brlohu je jen o málo opatrnější.
    // Štvanec jde i do nevýhodné výměny, pokud v ní nepadne; jen do beznadějné ne (pak hledá jinou kořist, viz níže).
    // Čím těžší hra, tím ochotněji (`bold`).
    if (tryAttack(s, u, (isGuard ? 14 : 28) + diff.bold)) continue
    if (isGuard) { u.fortified = true; continue }
    // Nájezdníci plení pole, na která vkročí – kořist na dosah poplachu má ale přednost před pleněním.
    const preyNear = diff.alarm > 0 && s.units.some(o => o.owner !== barbId(s) && hexDist(u.x, u.y, o.x, o.y) <= diff.alarm && !tough(s, u, o))
    if (!preyNear && !pillageBlock(s, u) && rand(s) < 0.6) { pillage(s, u); continue }
    // Tábor bez stráže: nejbližší se vrátí hlídat.
    if (u.home >= 0 && !militaryAt(s, hx, hy)) { moveUnit(s, u, hx, hy); continue }
    if (u.hp < 35) { if (u.home >= 0) approach(s, u, hx, hy, 1); continue }
    // Cíl: nejbližší cizí jednotka nebo město v dosahu.
    let tx = -1, ty = -1, td = Infinity
    if (s.turn > 6) {
      for (const o of s.units) {
        if (o.owner === barbId(s)) continue
        // Na jednotku, se kterou si neporadí, se nelepí: zdravý a o hodně silnější soupeř není cíl.
        if (tough(s, u, o)) continue
        // Vetřelec u vlastního brlohu má přednost před vzdálenější kořistí.
        const d = hexDist(u.x, u.y, o.x, o.y) - (isCivilian(o) ? 1 : 0) - (u.home >= 0 && diff.alarm > 0 && hexDist(o.x, o.y, hx, hy) <= diff.alarm ? 2 : 0)
        if (d <= reach && d < td) { td = d; tx = o.x; ty = o.y }
      }
      if (s.turn > 22) for (const c of s.cities) {
        if (c.state) continue
        const d = hexDist(u.x, u.y, c.x, c.y) + 1
        if (d <= reach && d < td) { td = d; tx = c.x; ty = c.y }
      }
    }
    if (tx >= 0) {
      const ud = UNITS[u.type]
      const civOnly = !militaryAt(s, tx, ty) && !cityAt(s, tx, ty)
      if (civOnly) moveUnit(s, u, tx, ty)
      else approach(s, u, tx, ty, ud.ranged ? ud.range! : 1)
      // Kdo ke kořisti doběhl, udeří hned (`charge`); na lehké si útok do nevýhody rozmyslí do příštího tahu.
      if (s.units.includes(u)) tryAttack(s, u, diff.charge ? 28 + diff.bold : 3)
      continue
    }
    // Vedle silnějšího nepřítele nezůstane stát jako terč: ustoupí z jeho dosahu směrem k táboru.
    const foeNear = (x: number, y: number) => neighbors(s, x, y).some(n => { const m = militaryAt(s, n[0], n[1]); return !!m && m.owner !== barbId(s) })
    if (foeNear(u.x, u.y)) {
      const away = neighbors(s, u.x, u.y).filter(n => TERRAIN[s.tiles[idx(s, n[0], n[1])].t].passable && !unitsAt(s, n[0], n[1]).length && !cityAt(s, n[0], n[1]) && !foeNear(n[0], n[1]))
        .sort((p, q) => hexDist(p[0], p[1], hx, hy) - hexDist(q[0], q[1], hx, hy))[0]
      if (away) { moveUnit(s, u, away[0], away[1]); continue }
    }
    // Bezcílné potulování kolem brlohu.
    const opts = neighbors(s, u.x, u.y).filter(n => TERRAIN[s.tiles[idx(s, n[0], n[1])].t].passable && !unitsAt(s, n[0], n[1]).length && !cityAt(s, n[0], n[1]) && hexDist(n[0], n[1], hx, hy) <= 3)
    if (opts.length && rand(s) < 0.6) { const n = opts[randInt(s, opts.length)]; moveUnit(s, u, n[0], n[1]) }
  }
}

/** Po kolika tazích bez kořisti pirátské plavidlo odpluje a jak daleko od sídel zmizí z mapy. */
export const PIRATE_IDLE = 4, PIRATE_GONE = 7

/**
 * Pirátské plavidlo, které nemá na koho zaútočit. Dokud veze nájezdníky, doprovází je k sídlu (vrací false, zbytek tahu
 * řeší barbTurn). Po výsadku plení loviště a přepadá obchodní stezky na dosah; když nic takového není, pár tahů číhá
 * u sídla a pak odpluje na moře, kde zmizí – uvolní tím místo dalšímu nájezdu.
 */
function pirateShip(s: GameState, u: Unit): boolean {
  const barb = barbId(s)
  if (s.units.some(o => o.owner === barb && !isNaval(o) && o.sea && hexDist(o.x, o.y, u.x, u.y) <= 3)) { u.idle = 0; return false }
  if (s.units.some(o => o.owner !== barb && isWater(s.tiles[idx(s, o.x, o.y)]) && hexDist(o.x, o.y, u.x, u.y) <= 6)) { u.idle = 0; return false }
  if (!pillageBlock(s, u)) { pillage(s, u); u.idle = 0; return true }
  // Nejbližší fungující loviště cizího rodu.
  let fx = -1, fy = -1, fd = Infinity
  for (const [x, y] of tilesWithin(s, u.x, u.y, 6)) {
    const t = s.tiles[idx(s, x, y)]
    if (t.imp !== 'fishery' || t.ruin || t.owner < 0 || t.owner === barb || s.players[t.owner].nation === 'zahi' || unitsAt(s, x, y).length) continue
    const d = hexDist(u.x, u.y, x, y)
    if (d < fd) { fd = d; fx = x; fy = y }
  }
  if (fx >= 0) {
    moveUnit(s, u, fx, fy)
    if (s.units.includes(u) && !pillageBlock(s, u)) pillage(s, u)
    u.idle = 0
    return true
  }
  u.idle = (u.idle ?? 0) + 1
  if (u.idle <= PIRATE_IDLE) return false
  // Odplouvá: co nejdál od sídel; dost daleko (nebo po dlouhém bloudění) zmizí.
  const far = (x: number, y: number) => { let d = 99; for (const c of s.cities) if (c.owner !== barb || c.state) d = Math.min(d, hexDist(x, y, c.x, c.y)); return d }
  if (far(u.x, u.y) >= PIRATE_GONE || u.idle > PIRATE_IDLE + 8) { killUnit(s, u, true); return true }
  const pm = pathMap(s, u)
  let best = -1, bv = far(u.x, u.y)
  for (let i = 0; i < pm.dist.length; i++) {
    if (!pm.stop[i] || pm.dist[i] > u.moves || !isWater(s.tiles[i])) continue
    const x = i % s.W, y = (i / s.W) | 0
    if (unitsAt(s, x, y).length) continue
    const v = far(x, y)
    if (v > bv) { bv = v; best = i }
  }
  if (best >= 0) moveUnit(s, u, best % s.W, (best / s.W) | 0)
  if (s.units.includes(u) && far(u.x, u.y) >= PIRATE_GONE) killUnit(s, u, true)
  return true
}

// ---------------------------------------------------------------- veverky

/** Na podzim si veverky dělají zásoby (chodí dvakrát častěji), v zimě nevylézají. */
function spawnSquirrel(s: GameState): void {
  if (s.noSquirrels || isWinter(s) || s.turn < (s.squirrelAt ?? SQUIRREL.from)) return
  const every = Math.round(SQUIRREL.every[s.difficulty] * (s.vermin === 1 ? 1.5 : s.vermin === 3 ? 0.67 : 1))
  const live = s.players.filter(p => p.id !== barbId(s) && p.alive).length
  if (s.units.filter(u => UNITS[u.type].thief).length >= 1 + (live >> 1)) return
  const marks = s.cities.filter(c => !c.state && c.owner !== barbId(s) && s.players[c.owner].gold >= SQUIRREL.rich)
  if (!marks.length) return
  const c = marks[randInt(s, marks.length)]
  // Vylézá z lesa pár polí od sídla, nejraději z lesa, který nikomu nepatří.
  const spots = tilesWithin(s, c.x, c.y, 5).filter(([x, y]) => {
    const t = s.tiles[idx(s, x, y)]
    return t.forest && TERRAIN[t.t].passable && hexDist(x, y, c.x, c.y) >= 3 && !unitsAt(s, x, y).length && !cityAt(s, x, y) && !t.special
  })
  const wild = spots.filter(([x, y]) => s.tiles[idx(s, x, y)].owner < 0)
  const pool = wild.length ? wild : spots
  if (!pool.length) return
  const [x, y] = pool[randInt(s, pool.length)]
  const u = makeUnit(s, barbId(s), 'squirrel', x, y)
  // Ten tah, kdy vyleze, se jen rozhlíží: rod má jeden tah na to, aby ji zahnal dřív, než doběhne k sídlu.
  u.moves = 0
  emit({ e: 'spawn', unit: u.id, x, y })
  note(s, c.owner, `Z\u00a0lesa u\u00a0města ${c.name} vylezla veverka. Když ji nechytíte, začne krást žaludy.`, 'bad', x, y)
  s.squirrelAt = s.turn + (seasonOf(s) === 'autumn' ? Math.ceil(every / 2) : every)
}

/** Kolik žaludů veverka při jedné krádeži odnese z pokladnice `gold`. */
export function squirrelTake(gold: number): number {
  return Math.max(0, Math.min(gold, SQUIRREL.max, Math.max(SQUIRREL.min, Math.round(gold * SQUIRREL.share))))
}

/**
 * Tah veverky. Doběhne k nejbližšímu sídlu rodu, který má co ukrást, a hned u něj ukradne díl pokladnice; totéž každý další
 * tah, který u sídla začne. Po `bag` krádežích utíká do lesa mimo cizí území a tam zmizí.
 */
function squirrelTurn(s: GameState, u: Unit): void {
  const near = (o: City) => hexDist(u.x, u.y, o.x, o.y)
  const fleeing = (u.thefts ?? 0) >= SQUIRREL.bag || u.hp < 60
  if (!fleeing) {
    let c: City | null = null, cd = Infinity
    for (const o of s.cities) {
      if (o.state || o.owner === barbId(s) || s.players[o.owner].gold < SQUIRREL.min) continue
      const d = near(o)
      if (d < cd) { cd = d; c = o }
    }
    if (c && cd <= SQUIRREL.reach) {
      if (cd > 1) {
        approach(s, u, c.x, c.y, 1)
        if (!s.units.includes(u) || near(c) > 1) return
      }
      const p = s.players[c.owner], n = squirrelTake(p.gold)
      p.gold -= n
      u.loot = (u.loot ?? 0) + n; u.thefts = (u.thefts ?? 0) + 1; u.robbed = c.owner
      note(s, c.owner, `Veverka ukradla u\u00a0města ${c.name} ${n}\u00a0žaludů. Kdo ji chytí, dostane všechno, co nese (${u.loot}).`, 'bad', u.x, u.y)
      emit({ e: 'thief', kind: 'steal', pid: c.owner, n })
      if (p.human) emit({ e: 'sound', id: 'steal' })
      log(s, c.owner, 'havěť', () => `veverka ukradla ${n} žaludů u města ${c!.name}`)
      if ((u.thefts ?? 0) < SQUIRREL.bag) return
    }
  }
  // Útěk: pole, které nikomu nepatří a kde nikdo cizí není na dohled, je její les. Jinak co nejdál od sídel a jednotek.
  u.thefts = Math.max(SQUIRREL.bag, u.thefts ?? 0) + 1
  const chased = (x: number, y: number) => s.units.some(o => o.owner !== barbId(s) && !isCivilian(o) && hexDist(o.x, o.y, x, y) <= 2)
  const gone = () => {
    if (u.robbed !== undefined && (u.loot ?? 0) > 0 && s.players[u.robbed]?.alive) note(s, u.robbed, `Veverka utekla do lesa i\u00a0s\u00a0${u.loot}\u00a0žaludy.`, 'info', u.x, u.y)
    emit({ e: 'thief', kind: 'flee', pid: u.robbed ?? -1, n: u.loot ?? 0 })
    killUnit(s, u, true)
  }
  if ((s.tiles[idx(s, u.x, u.y)].owner < 0 && !chased(u.x, u.y)) || u.thefts > SQUIRREL.bag + SQUIRREL.lost) { gone(); return }
  const pm = pathMap(s, u)
  let best = -1, bv = -Infinity
  for (let i = 0; i < pm.dist.length; i++) {
    if (!pm.stop[i] || pm.dist[i] > u.moves || isWater(s.tiles[i])) continue
    const x = i % s.W, y = (i / s.W) | 0
    if (unitsAt(s, x, y).length || cityAt(s, x, y)) continue
    let v = (s.tiles[i].owner < 0 ? 6 : 0) + (s.tiles[i].forest ? 1 : 0) - (chased(x, y) ? 4 : 0)
    let cd = 9
    for (const o of s.cities) if (o.owner !== barbId(s) || o.state) cd = Math.min(cd, hexDist(x, y, o.x, o.y))
    v += cd
    if (v > bv) { bv = v; best = i }
  }
  if (best >= 0 && best !== idx(s, u.x, u.y)) moveUnit(s, u, best % s.W, (best / s.W) | 0)
}

/**
 * Tah labutě. Dokud veze havěť, doprovází ji k sídlu. Pak si najde místo u břehu cizího území (ne hned vedle sídla) a zůstane:
 * sídlu žere jídlo (`swanBite` v rules.ts) a obyvatelé ze sousedních polí břehu utečou jinam. Sama neútočí, ale brání se;
 * zbavit se jí jde jen zabitím. V zimě, když pobřeží zamrzne, odpluje sama.
 */
function swanTurn(s: GameState, u: Unit): void {
  const barb = barbId(s)
  if (isIce(s, s.tiles[idx(s, u.x, u.y)])) { killUnit(s, u, true); return }
  const cityNear = (x: number, y: number) => s.cities.some(o => o.owner !== barb && hexDist(o.x, o.y, x, y) < SWAN.away)
  const shore = (x: number, y: number) => cityNear(x, y) ? 0 : neighbors(s, x, y).filter(n => { const t = s.tiles[idx(s, n[0], n[1])]; return !isWater(t) && t.owner >= 0 && t.owner !== barb }).length
  // Havěť doprovází jen tam, kde sama nemá co žrát: jakmile je u cizího břehu, zůstane a žere.
  if (!shore(u.x, u.y) && s.units.some(o => o.owner === barb && !isNaval(o) && o.sea && hexDist(o.x, o.y, u.x, u.y) <= 3)) {
    let c: City | null = null, cd = Infinity
    for (const o of s.cities) { if (o.state || o.owner === barb) continue; const d = hexDist(u.x, u.y, o.x, o.y); if (d < cd) { cd = d; c = o } }
    if (c && cd > SWAN.away) approach(s, u, c.x, c.y, SWAN.away)
    u.idle = 0
    return
  }
  if (!shore(u.x, u.y)) {
    // Nejlepší místo na dosah: co nejvíc sousedních polí cizího břehu, při shodě blíž.
    const pm = pathMap(s, u)
    let best = -1, bv = 0
    for (let i = 0; i < pm.dist.length; i++) {
      if (!pm.stop[i] || pm.dist[i] > u.moves || !isWater(s.tiles[i])) continue
      const x = i % s.W, y = (i / s.W) | 0
      if (unitsAt(s, x, y).length) continue
      const v = shore(x, y) * 100 - pm.dist[i]
      if (shore(x, y) && v > bv) { bv = v; best = i }
    }
    if (best >= 0) moveUnit(s, u, best % s.W, (best / s.W) | 0)
    else {
      // Na dosah nic: popluje k nejbližšímu sídlu; když se nemá kde usadit, časem odpluje.
      let c: City | null = null, cd = Infinity
      for (const o of s.cities) { if (o.state || o.owner === barb) continue; const d = hexDist(u.x, u.y, o.x, o.y); if (d < cd) { cd = d; c = o } }
      u.idle = (u.idle ?? 0) + 1
      if (!c || u.idle > PIRATE_IDLE + 8) { killUnit(s, u, true); return }
      approach(s, u, c.x, c.y, SWAN.away)
    }
    if (!s.units.includes(u) || !shore(u.x, u.y)) return
  }
  u.idle = 0
  // Obyvatelé ze sousedních polí břehu utečou hned, jak se usadí.
  for (const c of swanCities(s, u)) assignWorkers(s, c)
}

/** Nájezd z moře: u pobřežního města se objeví labuť a na ní havěť – krysí nájezdníci, nebo veverka zlodějka. */
function seaRaid(s: GameState): void {
  if (unitsOf(s, barbId(s)).filter(isNaval).length >= 3) return
  // Cílem jsou města u moře i kousek ve vnitrozemí – nájezdníci k nim dojdou pěšky.
  const targets = s.cities.filter(c => !c.state && tilesWithin(s, c.x, c.y, 4).some(([x, y]) => s.tiles[idx(s, x, y)].t === 'coast'))
  if (!targets.length) return
  const c = targets[randInt(s, targets.length)]
  const spots = tilesWithin(s, c.x, c.y, 7).filter(([x, y]) => {
    const t = s.tiles[idx(s, x, y)]
    return t.t === 'coast' && hexDist(x, y, c.x, c.y) >= 3 && !unitsAt(s, x, y).length
  })
  if (!spots.length) return
  const first = spots[randInt(s, spots.length)]
  const near = spots.filter(p => hexDist(p[0], p[1], first[0], first[1]) === 1)
  const ship = makeUnit(s, barbId(s), 'swan', first[0], first[1])
  emit({ e: 'spawn', unit: ship.id, x: ship.x, y: ship.y })
  // Veverku přiveze jen k rodu, který má co ukrást, a jen když se ve hře veverky objevují.
  const thief = !s.noSquirrels && s.players[c.owner].gold >= SQUIRREL.rich && rand(s) < SWAN.squirrel
  const crew: UnitId[] = thief ? ['squirrel'] : s.turn < 55 ? ['warrior'] : s.turn < 85 ? ['spearman', 'warrior'] : ['swordsman', 'spearman']
  crew.slice(0, near.length).forEach((type, k) => {
    const u = makeUnit(s, barbId(s), type, near[k][0], near[k][1])
    u.sea = true
    emit({ e: 'spawn', unit: u.id, x: u.x, y: u.y })
  })
  note(s, c.owner, thief ? `Labuť u\u00a0města ${c.name}! Veze veverku zlodějku a\u00a0sama bude žrát jídlo ze břehu, dokud ji nezabijete.` : `Krysí piráti! K\u00a0městu ${c.name} připlula labuť s\u00a0nájezdníky; sama bude žrát jídlo ze břehu, dokud ji nezabijete.`, 'bad', first[0], first[1])
}

/** Stavby, kterým dává přednost město se zvoleným zaměřením (v tomto pořadí). */
const FOCUS_BUILD: Record<string, BuildingId[]> = {
  food: ['granary', 'harbor', 'aqueduct', 'dryer', 'pantry', 'sewer'],
  prod: ['workshop', 'mill', 'sawmill', 'guildhall'],
  gold: ['market', 'harbor', 'court', 'caravanserai', 'bank'],
}

/**
 * Tip pro hráče: co ve městě stavět. Stav hry nemění.
 * `peace` = co by postavil rozvážný stavitel, s ohledem na zaměření, které městu hráč zvolil;
 * `war` = co by postavil rod, který se chystá válčit (vojsko, stroje, kasárna, palisády).
 */
export function recommendBuild(s: GameState, c: City, mode: 'peace' | 'war' = 'peace'): BuildItem | null {
  const p = s.players[c.owner]
  const keep = { build: c.build, prod: c.prod, queue: c.queue, rng: s.rng, pers: p.personality, siege: p.siege }
  // Plán tažení, který si mohl nechat počítač hrající za hráče, do rady nepatří.
  p.personality = mode === 'war' ? 'aggressive' : 'builder'; c.prod = 0; c.build = null; p.siege = null
  aiCityBuild(s, p, c)
  let out = c.build as BuildItem | null
  c.build = keep.build; c.prod = keep.prod; c.queue = keep.queue; s.rng = keep.rng; p.personality = keep.pers; p.siege = keep.siege
  if (out?.kind === 'project') out = null
  if (mode === 'war') {
    // Válečná rada nemá radit stěhovavé ani hrabáče: když na ně počítač zrovna myslí, nabídne se nejlepší jednotka do boje.
    if (!out || (out.kind === 'unit' && UNITS[out.id].civilian)) { const m = bestMilitary(s, p, c, false); out = m ? { kind: 'unit', id: m } : out }
    return out
  }
  // Počítač rozhoduje město po městě a hned staví; hráč vidí rady ve všech městech naráz. Proto se rada na jednotku
  // neopakuje tam, kde ji už jiné město staví, a stěhovavé neradí městu, které by po nich zůstalo skoro prázdné.
  if (out?.kind === 'unit') {
    const d = UNITS[out.id]
    const same = (it: BuildItem | null | undefined) => it?.kind === 'unit' && (d.civilian ? it.id === out!.id : !UNITS[it.id].civilian)
    const elsewhere = citiesOf(s, p.id).some(o => o.id !== c.id && (same(o.build) || o.queue.some(same)))
    const threat = threatNear(s, p.id, c.x, c.y, 3) > 0
    if ((elsewhere && !threat) || (out.id === 'settler' && c.pop < 3)) out = calmBuilding(s, p, c) ?? out
    if (out.kind === 'unit' && out.id === 'settler' && c.pop < 3) out = null
  }
  // Zaměření města: je-li rada obyčejná stavba (ne div, palisády ani strouhu u stropu obyvatel), dostane přednost stavba, která zaměření slouží.
  if (out?.kind === 'building' && c.focus && !['oak', 'sling', 'walls', 'bastion'].includes(out.id) && !(c.pop >= popCap(s, c) - 1 && (out.id === 'aqueduct' || out.id === 'sewer'))) {
    const f = FOCUS_BUILD[c.focus]?.find(b => canBuildBuilding(s, c, b))
    if (f) out = { kind: 'building', id: f }
  }
  return out
}

/** Stavba, kterou by klidný stavitel zařadil jako další: nejdřív strouhu či stoky u stropu obyvatel, pak podle jeho pořadí. */
function calmBuilding(s: GameState, p: Player, c: City): BuildItem | null {
  if (c.pop >= popCap(s, c) - 1) for (const b of ['aqueduct', 'sewer'] as BuildingId[]) if (canBuildBuilding(s, c, b)) return { kind: 'building', id: b }
  const war = p.war.some(w => w !== barbId(s))
  for (const b of PERSONAS.builder.build) {
    if (!canBuildBuilding(s, c, b)) continue
    if ((b === 'walls' || b === 'bastion') && !war) continue
    return { kind: 'building', id: b }
  }
  return null
}

/** Tip pro hráče: kterou dostupnou technologii zkoumat. `peace`: nejdřív to, co potřebuje jeho země (suroviny bez vylepšení, město u stropu obyvatel), pak podle stavitele. `war`: podle válečníka. */
export function adviseTech(s: GameState, p: Player, mode: 'peace' | 'war' = 'peace'): TechId | null {
  const avail = availableTechs(p)
  if (!avail.length) return null
  // Rada pro válku: pořadí válečníka (zbraně, stroje, zbroj) bez ohledu na to, co potřebují města.
  if (mode === 'war') return PERSONAS.aggressive.research.find(t => avail.includes(t)) ?? null
  // Suroviny na vlastním území, které ještě neumí zpracovat: technologie, která jich odemkne nejvíc.
  const want = new Map<TechId, number>()
  for (const t of s.tiles) {
    if (t.owner !== p.id || !t.res || t.imp) continue
    const r = RESOURCES[t.res], imp = r.improvement
    for (const tech of [r.tech, imp ? IMPROVEMENTS[imp].tech : undefined, t.res === 'fish' ? 'fishing' as TechId : undefined]) if (tech && !p.techs.includes(tech) && avail.includes(tech)) want.set(tech, (want.get(tech) ?? 0) + 1)
  }
  const top = [...want].sort((a, b) => b[1] - a[1] || TECHS[a[0]].cost - TECHS[b[0]].cost)[0]
  if (top) return top[0]
  // Město na stropu obyvatel potřebuje strouhu (Tesařství), později stoku (Inženýrství).
  const cities = citiesOf(s, p.id)
  for (const [b, tech] of [['aqueduct', 'construction'], ['sewer', 'engineering']] as [BuildingId, TechId][]) {
    if (p.techs.includes(tech) || !cities.some(c => c.pop >= popCap(s, c) && !c.buildings.includes(b) && (b === 'aqueduct' || c.buildings.includes('aqueduct')))) continue
    const path = (x: TechId): TechId | null => avail.includes(x) ? x : TECHS[x].req.map(path).find(Boolean) ?? null
    const step = path(tech)
    if (step) return step
  }
  let order = PERSONAS.builder.research
  if (seafarer(s, p)) order = ['sailing', 'fishing', ...(p.techs.length >= 5 ? ['navigation' as TechId] : []), ...order]
  return order.find(t => avail.includes(t)) ?? avail[0]
}

/** Doporučení výroby pro hráče (tlačítko „Poradit“) – stejná logika jako AI stavitel. */
export function adviseBuild(s: GameState, c: City): void {
  const p = s.players[c.owner]
  const saved = p.personality
  p.personality = 'builder'
  const prod = c.prod
  c.prod = 0
  aiCityBuild(s, p, c)
  c.prod = prod
  p.personality = saved
  assignWorkers(s, c)
}

export function describeAI(p: Player): string {
  const n = NATIONS[p.nation]
  return `${n.leader}, ${n.title.toLowerCase()} – ${per(p).label}`
}

void TECHS; void note
