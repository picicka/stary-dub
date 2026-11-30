import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { TRADE } from '../src/game/data.ts'
import { hexDist, neighborXY } from '../src/game/hex.ts'
import { atWar, canBuildUnit, declareWar, drainEvents, foundCity, idx, killUnit, makeUnit, pillage, pillageBlock, playerIncome, unitsOf } from '../src/game/rules.ts'
import { establishRoute, routeFree, routePath, routeSlots, routeYield, routesBetween, routesOf, tradeBlock, tradeTargets } from '../src/game/trade.ts'
import { applyWorld } from '../src/game/world.ts'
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

/** Kupec hráče 0 z města `from`, postavený hned vedle města `to`. */
function traderAt(s: GameState, from: { id: number }, to: { x: number; y: number }): Unit {
  const [x, y] = neighborXY(to.x, to.y, 0)
  const u = makeUnit(s, 0, 'trader', x, y)
  u.origin = from.id
  return u
}

test('obchodní cesta: kupec ji u cizího města založí, zanikne a oběma stranám přibude zlato', () => {
  const { s, a, b } = field()
  const before = [playerIncome(s, 0).gold, playerIncome(s, 1).gold]
  const u = traderAt(s, a, b)
  assert.equal(tradeBlock(s, u, b), null)
  assert.ok(tradeTargets(s, u).some(t => t.city.id === b.id))
  const r = establishRoute(s, u, b)!
  assert.ok(r && !s.units.includes(u), 'kupec zanikl')
  assert.equal(r.path[0], idx(s, a.x, a.y)); assert.equal(r.path[r.path.length - 1], idx(s, b.x, b.y))
  const y = routeYield(s, r)
  assert.ok(y.gold >= TRADE.base + TRADE.foreign, `výnos ${y.gold}`)
  assert.equal(playerIncome(s, 0).gold, before[0] + y.gold)
  assert.equal(playerIncome(s, 0).routes, y.gold)
  assert.equal(playerIncome(s, 1).gold, before[1] + TRADE.partner)
  assert.equal(routesBetween(s, 0, 1), 1)
})

test('obchodní cesta: suroviny, které výchozí město nemá, výnos zvyšují', () => {
  const { s, a, b } = field()
  const base = routeYield(s, establishRoute(s, traderAt(s, a, b), b)!).gold
  const t = s.tiles.find(x => x.city === b.id && idx(s, b.x, b.y) !== s.tiles.indexOf(x))!
  t.res = 'wheat'
  assert.equal(routeYield(s, s.routes[0]).gold, base + 1)
  // Stejná surovina doma rozdíl smaže.
  s.tiles.find(x => x.city === a.id && idx(s, a.x, a.y) !== s.tiles.indexOf(x))!.res = 'wheat'
  assert.equal(routeYield(s, s.routes[0]).gold, base)
})

test('obchodní cesta: počet cest omezuje karavanseraj a kupec na cestě si místo drží', () => {
  const { s, a, b } = field()
  assert.equal(routeSlots(s, 0), TRADE.slots)
  assert.ok(canBuildUnit(s, a, 'trader'))
  const u = traderAt(s, a, b)
  assert.equal(routeFree(s, 0), 0)
  assert.ok(!canBuildUnit(s, a, 'trader'), 'druhého kupce bez volné cesty stavět nejde')
  establishRoute(s, u, b)
  assert.ok(!canBuildUnit(s, a, 'trader'))
  a.buildings.push('caravanserai')
  assert.equal(routeSlots(s, 0), TRADE.slots + 1)
  assert.ok(canBuildUnit(s, a, 'trader'))
  // Druhá cesta mezi stejnými městy nejde.
  assert.match(tradeBlock(s, traderAt(s, a, b), b) ?? '', /už vaše obchodní cesta vede/)
  // Bez Měny žádné cesty.
  s.players[0].techs = s.players[0].techs.filter(t => t !== 'currency')
  assert.equal(routeSlots(s, 0), 0)
})

test('obchodní cesta: do vlastního výchozího města a k nepříteli vést nejde', () => {
  const { s, a, b } = field()
  const home = makeUnit(s, 0, 'trader', a.x, a.y); home.origin = a.id
  assert.match(tradeBlock(s, home, a) ?? '', /musí vést do jiného/)
  const u = traderAt(s, a, b)
  declareWar(s, 0, 1)
  assert.match(tradeBlock(s, u, b) ?? '', /válčíte/)
})

test('obchodní cesta: válka ji zruší', () => {
  const { s, a, b } = field()
  establishRoute(s, traderAt(s, a, b), b)
  const inc = playerIncome(s, 0).gold
  declareWar(s, 1, 0)
  assert.ok(atWar(s, 0, 1))
  assert.equal(s.routes.length, 0)
  assert.ok(playerIncome(s, 0).gold < inc)
  assert.ok(s.notes.some(n => n.pid === 0 && /Obchodní cesta .* zanikla/.test(n.text)))
})

test('obchodní cesta: nepřítel ji na trase přepadne, odnese kořist a cesta na čas nevynáší', () => {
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

test('obchodní cesta: příkazem kupec k městu dojde a cestu založí sám', () => {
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
  assert.equal(routesOf(s, 0).length, 1, `kupec došel (vzdálenost ${hexDist(a.x, a.y, b.x, b.y)})`)
  assert.equal(routesOf(s, 0)[0].to, b.id)
  // A hráč ji smí zase zrušit.
  assert.ok(exec(s, 0, { t: 'unroute', from: a.id, to: b.id }).ok)
  assert.equal(s.routes.length, 0)
})

test('obchodní cesta: ve zvířecím světě vodní trasa v zimě stojí', () => {
  const { s, a, b } = field()
  const r = establishRoute(s, traderAt(s, a, b), b)!
  applyWorld('beasts')
  try {
    s.turn = 21
    const land = routeYield(s, r).gold
    assert.ok(land > 0, 'suchá trasa vynáší i v zimě')
    s.tiles[r.path[1]].t = 'coast'
    assert.equal(routeYield(s, r).gold, 0)
    assert.match(routeYield(s, r).idle ?? '', /zamrzla/)
    s.turn = 30
    assert.equal(routeYield(s, r).gold, land)
  } finally { applyWorld('folk') }
})
