// Příkazy hráče: jediná cesta, kterou rozhraní mění stav hry.
// Příkaz jsou čistá data (jdou poslat po síti i zapsat do záznamu) a provádí se vždy stejně:
// stejný stav + stejné příkazy ve stejném pořadí = stejný výsledek.
import { NATIONS, UNITS, TRADITION_IDS, traditionCost, type PromoId, type ResourceId, type TechId, type TraditionId } from './data.ts'
import { adviseBuild, aiAcceptsPeace, peaceRefusal } from './ai.ts'
import { answerAlly, answerBorders, answerEmbassy, answerView, askAlliance, askEmbassy, askOpenBorders, askView, buyResource, expelEmbassy, giveGold, sellResource } from './diplo.ts'
import {
  iceBound,
  strangersInSight,
  adoptTradition, atWar, attack, buy, captureNeedsWar, isCivilian, PROMO_COST, PROMO_NO_MOVES, canFoundCity, canWork, cityAt, cityById, declareWar, dequeue, enqueue, foundCity, killUnit, disbandUnit, makePeace, moveUnit, note, pathMap, pathTo,
  borderOptions, buyItem, growBorders, mergeBlock, mergeUnits, splitBlock, splitUnit, pillage, pillageBlock, planResearch, previewAttack, promote, promoteUnit, roadStep, startWork, stopUnit, unitById, unitsOf, updateVisibility, upgradeBlock, upgradeUnit,
  assignWorkers, cityShoot, cityTargets, escortBlock, follow, followAll,
  unitAsleep, SLEEP_MOVE, swapBlock, swapUnits, retryStuck, buyCost, buyItemBlock, openTraditions, pendingPromos, promoChoices, traditionReady, closedBorder, openBorders, hasEmbassy, inMap, idx,
} from './rules.ts'
import { acornBlock, fireAcorn, oakPlantBlock, plantOak, setOakWork, slingSites } from './oak.ts'
import { giftGold, giftUnit, resolveFate, stateAttacked, type StateFate } from './states.ts'
import { cancelRoute, establishRoute, routeBlock, tradeBlock, tradeSpot, traderHome } from './trade.ts'
import { canAct, comeBack, endTurn, resumeTurn, settle, seatOut } from './state.ts'
import { barbId, type BuildItem, type CityFocus, type GameState, type JobId } from './types.ts'

export type Command =
  /** Pohyb na pole (i na více tahů). `todo` = co udělat po příchodu: práce hrabáčů, nebo založení města. */
  | { t: 'move'; unit: number; x: number; y: number; todo?: JobId | 'found'; war?: boolean }
  /** Prohodit místo se sousední vlastní jednotkou `with`. */
  | { t: 'swap'; unit: number; with: number }
  /** Další průjezdní bod do fronty rozkazů. */
  | { t: 'waypoint'; unit: number; x: number; y: number }
  /** Útok; `war` = útočník tím vědomě vyhlašuje válku. */
  | { t: 'attack'; unit: number; x: number; y: number; war?: boolean }
  | { t: 'found'; unit: number }
  /** Krosnář založí obchodní cestu do města `city`; stojí-li dál, nejdřív k němu dojde. */
  | { t: 'trade'; unit: number; city: number }
  | { t: 'work'; unit: number; job: JobId }
  /** Spojení se sousední stejnou jednotkou v šik či voj a jejich rozdělení. */
  | { t: 'merge'; unit: number; into: number }
  | { t: 'split'; unit: number }
  /** Vyplenění cizího vylepšení či cesty na poli, kde bojová jednotka stojí. */
  | { t: 'pillage'; unit: number }
  | { t: 'roadTo'; unit: number; x: number; y: number }
  | { t: 'promo'; unit: number; id: PromoId }
  /** Přezbrojení; `all` = všechny jednotky téhož druhu, u kterých to jde. */
  | { t: 'upgrade'; unit: number; all?: boolean }
  | { t: 'order'; unit: number; o: 'auto' | 'fortify' | 'heal' | 'sleep' | 'skip' | 'wake' }
  | { t: 'disband'; unit: number }
  /** Doprovod: vojenská jednotka bude následovat a chránit vlastní civilní jednotku `ward`. */
  | { t: 'escort'; unit: number; ward: number }
  | { t: 'build'; city: number; item: BuildItem; front?: boolean }
  | { t: 'unqueue'; city: number; i: number }
  | { t: 'promote'; city: number; i: number }
  | { t: 'advise'; city: number }
  /** Střelba z palisád na jednotku na daném poli; město střílí jednou za tah. */
  | { t: 'cityShoot'; city: number; x: number; y: number }
  /** Pole pro Starý dub nebo prak, až je sídlo dostaví. */
  | { t: 'site'; city: number; tile: number }
  /** Odpal obřího žaludu z praku na poli `from` na pole x, y. */
  | { t: 'acorn'; from: number; x: number; y: number }
  /** Projekt Starý dub: zasadit sazenici na vlastní pole (tím projekt začne) a přepnout vědu mezi stromem a výzkumem. */
  | { t: 'oakPlant'; x: number; y: number }
  | { t: 'oakWork'; on: boolean }
  /** Zaměření města na jídlo, výrobu, nebo žaludy; null = vyváženě (automatika). */
  | { t: 'focus'; city: number; focus: CityFocus | null }
  /** Růst hranic města: přepnutí režimu (sám / vybírá hráč) a volba dalšího pole. */
  | { t: 'border'; city: number; mode?: 'auto' | 'manual'; tile?: number }
  /** Koupě za žaludy: bez položky to, co město právě staví, s položkou kteroukoli z nabídky. */
  | { t: 'buy'; city: number; item?: BuildItem }
  /** Zrušení vlastní obchodní cesty mezi městy `from` a `to`. */
  | { t: 'unroute'; from: number; to: number }
  | { t: 'tradition'; id: TraditionId }
  | { t: 'research'; tech: TechId; append?: boolean }
  | { t: 'war'; vs: number }
  | { t: 'peace'; vs: number }
  | { t: 'diplo'; kind: 'gift' | 'sell' | 'buy' | 'ally' | 'borders' | 'embassy' | 'expel' | 'view'; vs: number; arg?: string }
  /** Odpověď na nabídku (mír, spojenectví) od hráče `from`. */
  | { t: 'answer'; from: number; accept: boolean }
  /** Rada rádce přečtena. */
  | { t: 'tip'; id: string }
  /** Svobodný kmen (`state` = id jeho města): dar v žaludech podle úkolu a předání bojové jednotky, která stojí u města. */
  | { t: 'stateGift'; state: number }
  /** Rozhodnutí o právě dobytém městském státu: připojit, podrobit, osvobodit. */
  | { t: 'stateFate'; city: number; fate: StateFate }
  | { t: 'stateUnit'; unit: number; state: number }
  | { t: 'endTurn' }
  /** Návrat k ukončenému tahu (souběžné tahy, dokud ostatní táhnou). */
  | { t: 'resume' }
  /** Síťová hra: za odešlého hráče dohraje tah počítač a hraje za něj dál; `back` = hráč se vrátil. */
  | { t: 'away' }
  | { t: 'back' }

export interface Result {
  ok: boolean
  /** Hláška pro hráče: důvod odmítnutí, nebo odpověď soupeře. */
  text?: string
  /** Id nově založeného města. */
  city?: number
}

const OK: Result = { ok: true }
const no = (text?: string): Result => ({ ok: false, text })

/** Klíč přečtené rady: hráč 0 má holé id (kvůli starším uloženým hrám), ostatní s předponou. */
export const tipKey = (pid: number, id: string): string => (pid ? `${pid}:${id}` : id)

/** Provede příkaz hráče `pid`. Příkaz mimo pořadí, s cizí jednotkou či městem nebo proti pravidlům odmítne a stav nezmění. */
export function exec(s: GameState, pid: number, c: Command): Result {
  const r = run(s, pid, c)
  // Souběžné tahy: po příkazu mohl někdo přijít na řadu (nebo vypadnout ze hry).
  if (s.simul && r.ok) settle(s)
  return r
}

function run(s: GameState, pid: number, c: Command): Result {
  // Příkaz chodí i ze sítě: pole mimo mapu by hledání cesty zacyklilo.
  if ('x' in c && !(Number.isInteger(c.x) && Number.isInteger(c.y) && inMap(s, c.x, c.y))) return no()
  if (s.over) return no('Hra skončila.')
  const me = s.players[pid]
  if (c.t === 'back') return me && comeBack(s, pid) ? OK : no()
  if (!me || !me.human || !me.alive) return no('Tento hráč nehraje.')
  // Na tahu dohraje počítač tah hned; mimo tah rod jen převezme a hraje od příštího.
  if (c.t === 'away') { seatOut(s, pid); return OK }
  if (c.t === 'resume') return resumeTurn(s, pid) ? OK : no('K tahu se už vrátit nejde.')
  if (!canAct(s, pid)) return no('Nejste na tahu.')

  if ('unit' in c) {
    const u = unitById(s, c.unit)
    if (!u || u.owner !== pid) return no('Tato jednotka vám nepatří.')
    // Vlastní rozkaz doprovod ruší; povýšení a přezbrojení ne.
    // Medvědi v zimním spánku se nehnou: pohyb, práce, zakládání ani plenění nejde.
    if (unitAsleep(s, u) && ['move', 'waypoint', 'swap', 'found', 'trade', 'work', 'pillage', 'roadTo', 'merge', 'split', 'escort', 'stateUnit'].includes(c.t)) return no(SLEEP_MOVE)
    if (c.t !== 'promo' && c.t !== 'upgrade') delete u.escort
    switch (c.t) {
      case 'escort': {
        const ward = unitById(s, c.ward)
        const err = escortBlock(s, u, ward)
        if (err || !ward) return no(err ?? undefined)
        for (const o of unitsOf(s, pid)) if (o.escort === ward.id) delete o.escort
        stopUnit(u); u.auto = false; u.sleep = false; u.fortified = false
        u.escort = ward.id
        follow(s, u)
        return OK
      }
      case 'swap': {
        const o = unitById(s, c.with)
        const err = swapBlock(s, u, o)
        if (err || !o) return no(err ?? undefined)
        delete o.escort
        return swapUnits(s, u, o) ? OK : no()
      }
      case 'move': {
        if (c.war) {
          // Zajetí civilistů rodu, se kterým je mír: hráč tím vědomě vyhlašuje válku.
          const foe = captureNeedsWar(s, u, c.x, c.y)
          if (foe < 0) return no()
          declareWar(s, pid, foe)
        }
        stopUnit(u); u.auto = false
        if (!pathTo(s, pathMap(s, u, undefined, me), c.x, c.y)) {
          const shut = inMap(s, c.x, c.y) ? closedBorder(s, u, idx(s, c.x, c.y)) : -1
          if (shut >= 0) return no(`Hranice rodu ${NATIONS[s.players[shut].nation].name} jsou zavřené. Vojsko tam smí po smlouvě o otevřených hranicích (Diplomacie) nebo ve válce.`)
          return no(c.todo ? 'Tam hrabáči stezku nedovedou.' : 'Tam se jednotka nedostane.')
        }
        if (c.todo) u.todo = c.todo
        moveUnit(s, u, c.x, c.y)
        // Přesun mohl uvolnit cestu jednotkám, které na ni čekaly.
        retryStuck(s, pid)
        followAll(s, pid)
        const city = cityAt(s, c.x, c.y)
        return { ok: true, city: c.todo === 'found' && city?.owner === pid && !s.units.includes(u) ? city.id : undefined }
      }
      case 'waypoint':
        if (!u.goto) return no()
        if (u.way.length >= 6) return no('Fronta rozkazů je plná (nejvýš 6 bodů).')
        u.way.push([c.x, c.y]); u.auto = false
        return OK
      case 'attack': {
        const pv = previewAttack(s, u, c.x, c.y)
        if (!pv) return no()
        // Útok na svobodný kmen válku s nikým nevyhlašuje; nepřátelství si stát vyřídí sám (viz stateAttacked).
        if (pv.needWar >= 0) { if (!c.war) return no(pv.city?.state ? 'Útok by si svobodný kmen znepřátelil.' : 'Útok by znamenal válku.'); if (!pv.city?.state) declareWar(s, pid, pv.needWar); else stateAttacked(s, pv.city, pid) }
        return { ok: attack(s, u, c.x, c.y) }
      }
      case 'stateUnit': { const err = giftUnit(s, u, cityById(s, c.state)); return err ? no(err) : OK }
      case 'found': {
        const err = canFoundCity(s, u)
        if (err) return no(err)
        const city = foundCity(s, u)
        return city ? { ok: true, city: city.id } : no()
      }
      case 'trade': {
        const to = cityById(s, c.city)
        if (u.type !== 'trader') return no()
        // Co jde zjistit hned (válka, obsazené cesty, stejné město), řekne se hned; jinak krosnář k městu dojde.
        const err = routeBlock(s, pid, traderHome(s, u), to)
        if (err || !to) return no(err ?? undefined)
        stopUnit(u); u.auto = false
        if (!tradeBlock(s, u, to)) return establishRoute(s, u, to) ? OK : no()
        const spot = tradeSpot(s, u, to)
        if (!spot) return no('K tomuto městu se krosnář nedostane.')
        u.tradeTo = to.id
        moveUnit(s, u, spot[0], spot[1])
        retryStuck(s, pid)
        followAll(s, pid)
        return OK
      }
      case 'work':
        return canWork(s, u, c.job) && startWork(s, u, c.job) ? OK : no()
      case 'merge': {
        const to = unitById(s, c.into)
        if (!to) return no()
        const err = mergeBlock(s, u, to)
        if (err) return no(err)
        mergeUnits(s, u, to); updateVisibility(s, pid)
        return OK
      }
      case 'split': {
        const err = splitBlock(s, u)
        return err ? no(err) : splitUnit(s, u) ? OK : no()
      }
      case 'pillage': {
        const err = pillageBlock(s, u)
        return err ? no(err) : pillage(s, u) ? OK : no()
      }
      case 'roadTo':
        if (u.type !== 'worker') return no()
        if (!pathTo(s, pathMap(s, u, undefined, me), c.x, c.y)) return no('Tam hrabáči stezku nedovedou.')
        stopUnit(u); u.auto = false; u.roadTo = [c.x, c.y]
        roadStep(s, u)
        followAll(s, pid)
        return OK
      case 'promo': {
        // Povýšení stojí bod pohybu: jednotka, která už v tahu vyčerpala pohyb, počká na další.
        if (u.moves <= 0) return no(PROMO_NO_MOVES)
        if (pendingPromos(u) <= 0) return no('Jednotka nemá dost zkušeností na další povýšení.')
        if (!promoChoices(u).includes(c.id)) return no('Toto povýšení už jednotka má dvakrát.')
        if (!promoteUnit(s, u, c.id)) return no()
        u.moves = Math.max(0, u.moves - PROMO_COST)
        return OK
      }
      case 'upgrade': {
        if (c.all) {
          let n = 0
          for (const o of unitsOf(s, pid)) if (o.type === u.type && o !== u && !upgradeBlock(s, o) && upgradeUnit(s, o)) n++
          if (!upgradeBlock(s, u) && upgradeUnit(s, u)) n++
          note(s, pid, `Přezbrojeno jednotek: ${n}.`, 'good')
          return OK
        }
        const err = upgradeBlock(s, u)
        if (err) return no(err)
        return upgradeUnit(s, u) ? OK : no()
      }
      case 'order':
        if (c.o === 'auto') {
          if (UNITS[u.type].siege) return no('Stroje samy zkoumat neumějí.')
          stopUnit(u); u.auto = true; u.sleep = false; u.fortified = false; delete u.heal
          if (u.type !== 'worker') u.seen = strangersInSight(s, u).map(o => o.id)
        }
        else if (c.o === 'fortify' || c.o === 'heal') {
          if (isCivilian(u)) return no()
          if (c.o === 'heal' && u.hp >= 100) return no('Jednotka je zdravá.')
          // Kdo v tahu útočil nebo už nemá pohyb, zakope se až do příštího tahu.
          if (!u.fortified) { u.fortified = true; if (u.attacked || u.moves <= 0) u.fortWait = true; else delete u.fortWait }
          if (c.o === 'heal') u.heal = true; else delete u.heal
          stopUnit(u); u.sleep = false; u.auto = false
        }
        else if (c.o === 'sleep') { u.sleep = true; stopUnit(u); if (iceBound(s, u)) u.thaw = true; else delete u.thaw }
        else if (c.o === 'skip') u.skip = true
        else if (c.o === 'wake') { u.sleep = false; delete u.thaw; u.fortified = false; delete u.heal; u.work = null; stopUnit(u); u.auto = false; u.skip = false }
        else return no()
        return OK
      case 'disband':
        disbandUnit(s, u); updateVisibility(s, pid)
        return OK
    }
  }

  if ('city' in c) {
    const city = cityById(s, c.city)
    if (!city || city.owner !== pid) return no('Toto město vám nepatří.')
    switch (c.t) {
      case 'build': { const err = enqueue(s, city, c.item, !!c.front); return err ? no(err) : OK }
      case 'unqueue': if (c.i >= city.queue.length) return no(); dequeue(s, city, c.i); return OK
      case 'promote': if (c.i < 0 || c.i >= city.queue.length) return no(); promote(s, city, c.i); return OK
      case 'advise': adviseBuild(s, city); return OK
      case 'border':
        if (c.mode === 'manual') city.border = 'manual'
        else if (c.mode === 'auto') { delete city.border; delete city.nextTile }
        if (c.tile !== undefined) {
          if (!borderOptions(s, city).includes(c.tile)) return no('Toto pole město zabrat nemůže.')
          city.nextTile = c.tile
        }
        // Je-li kultury dost, pole připadne městu hned.
        growBorders(s, city); assignWorkers(s, city)
        return OK
      case 'site': {
        const it = [city.build, ...city.queue].find(b => b?.kind === 'building' && b.id === 'sling')
        if (!it) return no('Sídlo nestaví prak.')
        if (!slingSites(s, city).includes(c.tile)) return no('Sem prak postavit nejde: musí to být volné pole na vašem území.')
        city.site = c.tile
        return OK
      }
      case 'cityShoot': {
        if (city.fired) return no('Město už v tomto tahu střílelo.')
        const target = cityTargets(s, city).find(u => u.x === c.x && u.y === c.y && me.visible[c.y * s.W + c.x])
        if (!target) return no('Na tento cíl palisády nedostřelí.')
        cityShoot(s, city, target)
        city.fired = true
        updateVisibility(s, pid)
        return OK
      }
      case 'focus':
        if (c.focus) city.focus = c.focus; else delete city.focus
        assignWorkers(s, city)
        return OK
      case 'buy': {
        const err = c.item ? buyItemBlock(s, city, c.item)
          : !city.build ? 'Město nic nestaví.' : city.build.kind === 'project' ? 'Projekt se nekupuje, běží průběžně.'
          : city.build.kind === 'building' && city.build.id === 'oak' ? 'Projekt Starý dub koupit nelze.'
          : me.gold < buyCost(s, city) ? `Chybí žaludy: stojí ${buyCost(s, city)}, máte ${me.gold}.` : null
        if (err) return no(err)
        return (c.item ? buyItem(s, city, c.item) : buy(s, city)) ? OK : no()
      }
    }
  }

  switch (c.t) {
    case 'acorn': {
      const err = acornBlock(s, pid, c.from, c.x, c.y)
      return err ? no(err) : fireAcorn(s, pid, c.from, c.x, c.y) ? OK : no()
    }
    case 'stateGift': { const err = giftGold(s, pid, cityById(s, c.state)); return err ? no(err) : OK }
    case 'stateFate': { const city = cityById(s, c.city); if (city?.fallen?.by !== pid) return no('O tomhle městě nerozhodujete.'); const err = resolveFate(s, city, c.fate); return err ? no(err) : OK }
    case 'unroute': return cancelRoute(s, pid, c.from, c.to) ? OK : no()
    case 'tradition': {
      if (!traditionReady(me)) return no(me.traditions.length >= TRADITION_IDS.length ? 'Všechny tradice už máte.' : `Na další tradici chybí kultura: stojí ${traditionCost(me.traditions.length)}, máte ${me.culture}.`)
      if (!openTraditions(me).includes(c.id)) return no(me.traditions.includes(c.id) ? 'Tuto tradici už máte.' : 'Tato tradice ještě není na řadě: větev se přijímá popořadě.')
      return adoptTradition(s, me, c.id) ? OK : no()
    }
    case 'research': {
      if (!planResearch(me, c.tech, !!c.append)) return no()
      // Technologie zvolená hned (ne do fronty) vrací vědu od stromu k výzkumu.
      if (!c.append) delete me.oakWork
      return OK
    }
    case 'oakPlant': {
      if (c.x < 0 || c.y < 0 || c.x >= s.W || c.y >= s.H) return no('Pole leží mimo mapu.')
      const err = oakPlantBlock(s, pid, c.y * s.W + c.x)
      return err ? no(err) : plantOak(s, pid, c.y * s.W + c.x) ? OK : no()
    }
    case 'oakWork': { const err = setOakWork(s, pid, c.on); return err ? no(err) : OK }
    case 'tip': { const k = tipKey(pid, c.id); if (!s.tutorial.includes(k)) s.tutorial.push(k); return OK }
    case 'endTurn': endTurn(s, pid); return OK
    case 'war': case 'peace': case 'diplo': {
      const they = s.players[c.vs]
      if (!they || c.vs === pid || c.vs === barbId(s) || !they.alive) return no()
      if (c.t === 'war') { if (atWar(s, pid, c.vs)) return no(); declareWar(s, pid, c.vs); return OK }
      if (c.t === 'peace') {
        if (!atWar(s, pid, c.vs)) return no()
        if (they.human) {
          // Lidský soupeř odpoví, až bude na tahu.
          if (s.offers.some(o => o.from === pid && o.to === c.vs && o.kind !== 'ally')) return no('Nabídka míru už čeká na odpověď.')
          s.offers.push({ from: pid, to: c.vs })
          return { ok: true, text: `Nabídka míru odeslána. ${NATIONS[they.nation].name} odpovědí, až budou na tahu.` }
        }
        if (!aiAcceptsPeace(s, c.vs, pid)) return no(peaceRefusal(s, c.vs, pid))
        makePeace(s, pid, c.vs)
        return { ok: true, text: 'Mír uzavřen.' }
      }
      if (c.kind === 'gift') return giveGold(s, c.vs, pid)
      if (c.kind === 'borders') return askOpenBorders(s, c.vs, pid)
      if (c.kind === 'embassy') return askEmbassy(s, c.vs, pid)
      if (c.kind === 'expel') return expelEmbassy(s, c.vs, pid)
      if (c.kind === 'view') return askView(s, c.vs, pid)
      // Obchod a spojenectví se zatím sjednávají jen se soupeři řízenými počítačem.
      if (they.human) return no('S lidským hráčem se domluvte osobně.')
      if (c.kind === 'sell') return sellResource(s, c.vs, c.arg as ResourceId, pid)
      if (c.kind === 'buy') return buyResource(s, c.vs, c.arg as ResourceId, pid)
      const foe = Number(c.arg)
      if (!s.players[foe] || foe === pid || foe === c.vs || foe === barbId(s)) return no()
      return askAlliance(s, c.vs, foe, pid)
    }
    case 'answer': {
      const o = s.offers.find(x => x.from === c.from && x.to === pid)
      if (!o) return no()
      s.offers = s.offers.filter(x => x !== o)
      const from = s.players[c.from]
      if (o.kind === 'embassy') {
        if (atWar(s, pid, c.from) || hasEmbassy(s, pid, c.from)) return no()
        const r = answerEmbassy(s, c.from, c.accept, pid)
        return r.ok ? OK : no(r.text)
      }
      if (o.kind === 'view') {
        if (atWar(s, pid, c.from) || me.viewed[c.from]) return no()
        answerView(s, c.from, c.accept, pid)
        return OK
      }
      if (o.kind === 'borders') {
        if (atWar(s, pid, c.from) || openBorders(s, pid, c.from)) return no()
        answerBorders(s, c.from, c.accept, pid)
        return OK
      }
      if (o.kind === 'ally') {
        // Nabídka mohla mezitím zastarat.
        if (!s.players[o.vs!].alive || !atWar(s, c.from, o.vs!) || atWar(s, pid, c.from) || atWar(s, pid, o.vs!)) return no()
        answerAlly(s, c.from, o.vs!, c.accept, pid)
        return OK
      }
      if (!atWar(s, pid, c.from)) return no()
      if (c.accept) makePeace(s, pid, c.from)
      else {
        note(s, pid, `Odmítli jste mír s rodem ${NATIONS[from.nation].name}.`, 'info')
        note(s, c.from, `${NATIONS[me.nation].name} odmítli váš mír.`, 'bad')
      }
      return OK
    }
  }
  return no()
}
