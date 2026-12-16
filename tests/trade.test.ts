import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { TRADE } from '../src/game/data.ts'
import { hexDist, neighborXY } from '../src/game/hex.ts'
import { atWar, canBuildUnit, cityYields, declareWar, resourceCap, treatyBroken, UNITS_PER_SOURCE, drainEvents, foundCity, idx, killUnit, makeUnit, pillage, pillageBlock, playerIncome, unitsOf } from '../src/game/rules.ts'
import { establishRoute, routeGoods, routeFree, routePath, routeSlots, routeYield, routesBetween, routesOf, tradeBlock, tradeTargets } from '../src/game/trade.ts'
import { ALLY, tickStates } from '../src/game/states.ts'
import type { GameState, Unit } from '../src/game/types.ts'

/** Hra na samé louce: hráč 0 a soupeř 1 mají po jednom městě, hráč umí Měnu. Ostatní jednotky jsou pryč. */
function field(seed = 7) {
  const s = createGame('aur', 'normal', 'valley', seed)
  for (const t of s.tiles) { t.t = 'grass'; t.forest = false; t.res = null; t.river = 0; t.special = null; t.imp = null }
  const a = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  const b = foundCity(s, unitsOf(s, 1).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) killUnit(s, u)
  for (const p of s.players) { p.war = []; if (!p.techs.includes('currency')) p.techs.push('currency') }
  s.players[0].met.push(1); s.players[1].met.push(0)
  for (const p of s.players) p.explored.fill(1)
  drainEvents()
  return { s, a, b }
}

/** Krosnář hráče 0 z města `from`, postavený hned vedle města `to`. */
function traderAt(s: GameState, from: { id: number }, to: { x: number; y: number }): Unit {
  const [x, y] = neighborXY(to.x, to.y, 0)
  const u = makeUnit(s, 0, 'trader', x, y)
  u.origin = from.id
  return u
}

test('obchodní stezka: krosnář ji u cizího města založí, zanikne a oběma stranám přibude žaludy', () => {
  const { s, a, b } = field()
  const before = [playerIncome(s, 0).gold, playerIncome(s, 1).gold]
  const u = traderAt(s, a, b)
  assert.equal(tradeBlock(s, u, b), null)
  assert.ok(tradeTargets(s, u).some(t => t.city.id === b.id))
  const r = establishRoute(s, u, b)!
  assert.ok(r && !s.units.includes(u), 'krosnář zanikl')
  assert.equal(r.path[0], idx(s, a.x, a.y)); assert.equal(r.path[r.path.length - 1], idx(s, b.x, b.y))
  const y = routeYield(s, r)
  assert.ok(y.gold >= TRADE.base + TRADE.foreign, `výnos ${y.gold}`)
  assert.equal(playerIncome(s, 0).gold, before[0] + y.gold)
  assert.equal(playerIncome(s, 0).routes, y.gold)
  assert.equal(playerIncome(s, 1).gold, before[1] + TRADE.partner)
  assert.equal(routesBetween(s, 0, 1), 1)
})

test('obchodní stezka: suroviny, které výchozí město nemá, výnos zvyšují', () => {
  const { s, a, b } = field()
  const base = routeYield(s, establishRoute(s, traderAt(s, a, b), b)!).gold
  const t = s.tiles.find(x => x.city === b.id && idx(s, b.x, b.y) !== s.tiles.indexOf(x))!
  t.res = 'wheat'
  assert.equal(routeYield(s, s.routes[0]).gold, base + 1)
  // Stejná surovina doma rozdíl smaže.
  s.tiles.find(x => x.city === a.id && idx(s, a.x, a.y) !== s.tiles.indexOf(x))!.res = 'wheat'
  assert.equal(routeYield(s, s.routes[0]).gold, base)
})

test('obchodní stezka: počet stezek omezuje karavanseraj a krosnář na stezce si místo drží', () => {
  const { s, a, b } = field()
  assert.equal(routeSlots(s, 0), TRADE.slots)
  // Až na jedno jsou místa obsazená.
  for (let k = 1; k < TRADE.slots; k++) s.routes.push({ owner: 0, from: a.id, to: a.id, path: [], since: 0 })
  assert.ok(canBuildUnit(s, a, 'trader'))
  const u = traderAt(s, a, b)
  assert.equal(routeFree(s, 0), 0)
  assert.ok(!canBuildUnit(s, a, 'trader'), 'druhého kupce bez volné stezky stavět nejde')
  establishRoute(s, u, b)
  assert.ok(!canBuildUnit(s, a, 'trader'))
  a.buildings.push('caravanserai')
  assert.equal(routeSlots(s, 0), TRADE.slots + 1)
  assert.ok(canBuildUnit(s, a, 'trader'))
  // Druhá cesta mezi stejnými městy nejde.
  assert.match(tradeBlock(s, traderAt(s, a, b), b) ?? '', /už vaše obchodní stezka vede/)
  // Bez Měny žádné cesty.
  s.players[0].techs = s.players[0].techs.filter(t => t !== 'currency')
  assert.equal(routeSlots(s, 0), 0)
})

test('obchodní stezka: do vlastního výchozího města a k nepříteli vést nejde', () => {
  const { s, a, b } = field()
  const home = makeUnit(s, 0, 'trader', a.x, a.y); home.origin = a.id
  assert.match(tradeBlock(s, home, a) ?? '', /musí vést do jiného/)
  const u = traderAt(s, a, b)
  declareWar(s, 0, 1)
  assert.match(tradeBlock(s, u, b) ?? '', /válčíte/)
})

test('obchodní stezka: válka ji zruší', () => {
  const { s, a, b } = field()
  establishRoute(s, traderAt(s, a, b), b)
  const inc = playerIncome(s, 0).gold
  declareWar(s, 1, 0)
  assert.ok(atWar(s, 0, 1))
  assert.equal(s.routes.length, 0)
  assert.ok(playerIncome(s, 0).gold < inc)
  assert.ok(s.notes.some(n => n.pid === 0 && /Obchodní stezka .* zanikla/.test(n.text)))
})

test('obchodní stezka: nepřítel ji na trase přepadne, odnese kořist a stezka na čas nevynáší', () => {
  const { s, a, b } = field()
  const r = establishRoute(s, traderAt(s, a, b), b)!
  const full = routeYield(s, r).gold
  const mid = r.path[Math.floor(r.path.length / 2)]
  // Soupeř 2 válčí jen s hráčem 0; pole uprostřed trasy mu nepatří a nic na něm nestojí.
  s.players[0].war.push(2); s.players[2].war.push(0)
  const raider = makeUnit(s, 2, 'warrior', mid % s.W, (mid / s.W) | 0)
  const gold = s.players[2].gold
  assert.equal(pillageBlock(s, raider), null)
  assert.ok(pillage(s, raider))
  assert.equal(s.players[2].gold, gold + TRADE.loot)
  assert.equal(raider.moves, 0)
  assert.equal(routeYield(s, r).gold, 0)
  assert.ok(routeYield(s, r).idle)
  assert.equal(playerIncome(s, 1).routes, 0, 'ani partner nedostává nic')
  // Podruhé už není co brát.
  raider.moves = 2
  assert.ok(pillageBlock(s, raider))
  s.turn += TRADE.downTurns
  assert.equal(routeYield(s, r).gold, full)
})

test('obchodní stezka: příkazem krosnář k městu dojde a stezku založí sám', () => {
  const { s, a, b } = field()
  const u = makeUnit(s, 0, 'trader', a.x, a.y); u.origin = a.id
  assert.ok(routePath(s, 0, a, b), 'trasa existuje')
  const res = exec(s, 0, { t: 'trade', unit: u.id, city: b.id })
  assert.ok(res.ok, res.text ?? '')
  for (let i = 0; i < 40 && !routesOf(s, 0).length && !s.over; i++) {
    // Soupeři po cestě nepřekážejí: válka by cestu zmařila.
    for (const p of s.players) { p.war = []; p.peaceUntil = p.peaceUntil.map(() => s.turn + 99) }
    for (const o of [...s.units]) if (o.owner !== 0) killUnit(s, o)
    exec(s, 0, { t: 'endTurn' })
  }
  assert.equal(routesOf(s, 0).length, 1, `krosnář došel (vzdálenost ${hexDist(a.x, a.y, b.x, b.y)})`)
  assert.equal(routesOf(s, 0)[0].to, b.id)
  // A hráč ji smí zase zrušit.
  assert.ok(exec(s, 0, { t: 'unroute', from: a.id, to: b.id }).ok)
  assert.equal(s.routes.length, 0)
})

test('obchodní stezka: vodní trasa v zimě stojí', () => {
  const { s, a, b } = field()
  const r = establishRoute(s, traderAt(s, a, b), b)!
  {
    s.turn = 21
    const land = routeYield(s, r).gold
    assert.ok(land > 0, 'suchá trasa vynáší i v zimě')
    s.tiles[r.path[1]].t = 'coast'
    assert.equal(routeYield(s, r).gold, 0)
    assert.match(routeYield(s, r).idle ?? '', /zamrzla/)
    s.turn = 30
    assert.equal(routeYield(s, r).gold, land)
  }
})

test('obchodní stezka do cizího rodu: značka a hranice přidají po žaludu, veze surovinu a válka s ní je porušená smlouva', () => {
  const { s, a, b } = field()
  const r = establishRoute(s, traderAt(s, a, b), b)!
  const base = routeYield(s, r).gold
  s.players[0].embassy[1] = 1
  assert.equal(routeYield(s, r).gold, base + TRADE.embassy)
  s.players[0].openUntil[1] = s.turn + 5
  assert.equal(routeYield(s, r).gold, base + TRADE.embassy + TRADE.open)
  s.players[0].openUntil[1] = 0
  // Kozli na území cílového sídla: stezka je přiveze jako jeden zdroj.
  assert.equal(resourceCap(s, 0, 'horses'), 0)
  s.tiles.find(x => x.city === b.id && idx(s, b.x, b.y) !== s.tiles.indexOf(x))!.res = 'horses'
  assert.equal(resourceCap(s, 0, 'horses'), UNITS_PER_SOURCE)
  r.down = s.turn + 3
  assert.equal(resourceCap(s, 0, 'horses'), 0, 'přepadená stezka nic neveze')
  r.down = undefined
  // Válku rodu, do jehož sídla vede moje stezka, vyhlašuji přes smlouvu; druhá strana ne.
  assert.ok(treatyBroken(s, 0, 1))
  assert.ok(!treatyBroken(s, 1, 0))
  const att = s.players[1].attitude[0] ?? 0
  declareWar(s, 0, 1)
  assert.ok((s.players[1].attitude[0] ?? 0) < att - 50, 'napadený si porušenou smlouvu připočte')
})

test('obchodní stezka do svobodného kmene: nosí výchozímu sídlu, čím kmen je, a přidává body vztahu jen do spojenectví', () => {
  const { s, a, b } = field()
  const n = s.players.length
  b.owner = s.players.length - 1
  b.state = { kind: 'prod', born: s.turn, rel: new Array<number>(n).fill(0), quest: new Array(n).fill(null), last: new Array<string>(n).fill(''), foe: new Array<number>(n).fill(0), met: [0], ally: -1, guard: ['warrior'] }
  const before = cityYields(s, a).prod
  const r = establishRoute(s, traderAt(s, a, b), b)!
  assert.deepEqual(routeYield(s, r).goods, ['prod', TRADE.tribe])
  assert.equal(cityYields(s, a).prod, before + TRADE.tribe)
  r.down = s.turn + 2
  assert.equal(routeGoods(s, a), null, 'přepadená stezka nic nenosí')
  r.down = undefined
  // Kupecký kmen dává žaludy rovnou ve výnosu.
  const gold = routeYield(s, r).gold
  b.state.kind = 'gold'
  assert.equal(routeYield(s, r).gold, gold + TRADE.tribe)
  assert.equal(routeYield(s, r).goods, undefined)
  // Bod vztahu každých tribeRel tahů, nejvýš do hranice spojenectví.
  for (let k = 0; k < TRADE.tribeRel * (ALLY + 3); k++) { s.turn++; tickStates(s) }
  assert.equal(b.state.rel[0], ALLY)
  assert.equal(b.state.ally, 0)
})
