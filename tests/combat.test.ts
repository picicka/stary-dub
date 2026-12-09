import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { hexDist } from '../src/game/hex.ts'
import type { GameState, Unit } from '../src/game/types.ts'
import { UNITS } from '../src/game/data.ts'
import {
  attack, attackBlock, beginTurn, cityHit, cityMaxHp, cityStrength, cityWalls, declareWar, drainEvents, endPlayerTurn, foundCity, idx, killUnit,
  lineOfSight, makeUnit, maxMoves, moveCost, neighbors, pendingPromos, previewAttack, promoChoices, promoteUnit, tilesWithin, unitStrength, unitsOf, wallMax, FLANK, FORTIFY, HEAL_ENEMY, HURT_MIN, WALL_MELEE, WALL_RANGED,
} from '../src/game/rules.ts'

/** Hra s městem hráče 0 a rovnou loukou kolem něj; `foe` je první soupeř, se kterým je válka. */
function field() {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) if (u.x !== c.x || u.y !== c.y) killUnit(s, u)
  for (const [x, y] of tilesWithin(s, c.x, c.y, 4)) { const t = s.tiles[idx(s, x, y)]; t.t = 'grass'; t.forest = false; t.res = null; t.river = 0; t.special = null }
  const foe = 1
  declareWar(s, 0, foe)
  s.players[0].techs.push('tactics'); s.players[foe].techs.push('tactics')
  drainEvents()
  const ring = (r: number) => tilesWithin(s, c.x, c.y, r).filter(([x, y]) => hexDist(x, y, c.x, c.y) === r)
  return { s, c, foe, ring }
}
const put = (s: GameState, owner: number, type: Parameters<typeof makeUnit>[2], [x, y]: number[]): Unit => makeUnit(s, owner, type, x, y)

test('palisády berou rány místo obránců: pěchota pětinu, střelci polovinu, stroje vše', () => {
  const { c } = field()
  assert.equal(cityMaxHp(c), 200)
  assert.deepEqual(cityHit(c, 40, WALL_MELEE), { wall: 0, hp: 40 }, 'bez palisád jde vše na obránce')
  c.buildings.push('walls')
  assert.equal(wallMax(c), 100)
  assert.deepEqual(cityHit(c, 40, WALL_MELEE), { wall: 8, hp: 0 })
  assert.deepEqual(cityHit(c, 40, WALL_RANGED), { wall: 20, hp: 0 })
  assert.deepEqual(cityHit(c, 40, 1), { wall: 40, hp: 0 })
  c.wallDmg = 90
  assert.deepEqual(cityHit(c, 40, 1), { wall: 10, hp: 30 }, 'co palisády nepoberou, projde na obránce')
  const strong = cityStrength(field().s, c)
  c.wallDmg = 100
  assert.equal(cityWalls(c), 0)
  assert.ok(cityStrength(field().s, c) < strong, 'zbořené palisády obranu nenásobí')
})

test('dobyté město si nechá stavbu palisád a obráncům zbude čtvrtina', () => {
  const { s, c, foe, ring } = field()
  c.buildings.push('walls')
  c.wallDmg = 100; c.hp = 1
  const u = put(s, foe, 'swordsman', ring(1)[0])
  beginTurn(s, foe)
  assert.ok(attack(s, u, c.x, c.y))
  assert.equal(c.owner, foe)
  assert.equal(c.hp, 50)
  assert.ok(c.buildings.includes('walls'))
  assert.equal(cityWalls(c), 0, 'palisády zůstanou pobořené')
})

test('zpráva o ztrátách města na začátku tahu', () => {
  const { s, c, foe, ring } = field()
  endPlayerTurn(s, 0)
  const u = put(s, foe, 'swordsman', ring(1)[0])
  beginTurn(s, foe)
  attack(s, u, c.x, c.y)
  s.notes = []
  beginTurn(s, 0)
  assert.ok(s.notes.some(n => n.pid === 0 && n.text.includes(c.name) && n.text.includes('ztratilo')))
})

test('opevnění: hned jen bez útoku a se zbylým pohybem, jinak od příštího tahu', () => {
  const { s, foe, ring } = field()
  const a = put(s, 0, 'warrior', ring(2)[0]), b = put(s, 0, 'warrior', ring(2)[3])
  const e = put(s, foe, 'warrior', ring(3)[0])
  beginTurn(s, 0)
  const base = unitStrength(s, a, { defending: true })
  assert.ok(exec(s, 0, { t: 'order', unit: a.id, o: 'fortify' }).ok)
  assert.ok(Math.abs(unitStrength(s, a, { defending: true }) - base * (1 + FORTIFY)) < 1e-9, 'čerstvá jednotka je opevněná hned')
  b.moves = 0
  const bb = unitStrength(s, b, { defending: true })
  assert.ok(exec(s, 0, { t: 'order', unit: b.id, o: 'fortify' }).ok)
  assert.equal(b.fortWait, true)
  assert.equal(unitStrength(s, b, { defending: true }), bb, 'bez pohybu se bonus v tomto tahu nepočítá')
  beginTurn(s, 0)
  assert.ok(unitStrength(s, b, { defending: true }) > bb, 'od příštího tahu platí')
  void e
})

test('dobývací stroj nestřílí v tahu, kdy se přesunul', () => {
  const { s, foe, ring } = field()
  const [x, y] = ring(3)[0]
  const cat = put(s, 0, 'catapult', [x, y])
  const far = tilesWithin(s, x, y, 2).filter(([a, b]) => hexDist(a, b, x, y) === 2 && !s.units.some(u => u.x === a && u.y === b))
  const e = put(s, foe, 'warrior', far[0])
  beginTurn(s, 0)
  assert.ok(previewAttack(s, cat, e.x, e.y), 'stojící stroj střílí')
  cat.moved = true
  assert.equal(previewAttack(s, cat, e.x, e.y), null)
  assert.match(attackBlock(s, cat, e.x, e.y) ?? '', /přesouval/)
  beginTurn(s, 0)
  assert.ok(previewAttack(s, cat, e.x, e.y), 'další tah už ano')
})

test('výhled střelců: les a pahorkatina mezi střelcem a cílem brání, z pahorkatiny se střílí přes les', () => {
  const { s, foe, ring } = field()
  const [ax, ay] = ring(3)[0]
  // Cíl v přímce o dvě pole dál: mezi nimi leží jediné pole.
  const targets = tilesWithin(s, ax, ay, 2).filter(([x, y]) => hexDist(x, y, ax, ay) === 2 && neighbors(s, ax, ay).filter(([nx, ny]) => hexDist(nx, ny, x, y) === 1).length === 1)
  const [tx, ty] = targets[0]
  const [mx, my] = neighbors(s, ax, ay).find(([nx, ny]) => hexDist(nx, ny, tx, ty) === 1)!
  for (const [x, y] of [[ax, ay], [tx, ty], [mx, my]]) { const t = s.tiles[idx(s, x, y)]; t.t = 'grass'; t.forest = false }
  const archer = put(s, 0, 'archer', [ax, ay]), e = put(s, foe, 'warrior', [tx, ty])
  beginTurn(s, 0)
  assert.ok(lineOfSight(s, ax, ay, tx, ty))
  assert.ok(previewAttack(s, archer, e.x, e.y))
  s.tiles[idx(s, mx, my)].forest = true
  assert.equal(lineOfSight(s, ax, ay, tx, ty), false)
  assert.equal(previewAttack(s, archer, e.x, e.y), null)
  assert.match(attackBlock(s, archer, e.x, e.y) ?? '', /výhledu/)
  s.tiles[idx(s, ax, ay)].t = 'hills'
  assert.ok(lineOfSight(s, ax, ay, tx, ty), 'z pahorkatiny přes les')
  s.tiles[idx(s, mx, my)].t = 'hills'
  assert.equal(lineOfSight(s, ax, ay, tx, ty), false, 'přes zalesněnou pahorkatinu ne')
})

test('obklíčení a podpora po Válečnictví', () => {
  const { s, foe, ring } = field()
  const [tx, ty] = ring(3)[0]
  const e = put(s, foe, 'warrior', [tx, ty])
  const free = neighbors(s, tx, ty).filter(([x, y]) => hexDist(x, y, ring(0)[0][0], ring(0)[0][1]) > 0)
  const a = put(s, 0, 'warrior', free[0])
  beginTurn(s, 0)
  const alone = previewAttack(s, a, tx, ty)!
  assert.equal(alone.flank, 0)
  put(s, 0, 'warrior', free[1]); put(s, 0, 'archer', free[2])
  const two = previewAttack(s, a, tx, ty)!
  assert.equal(two.flank, 1, 'počítá se jen jednotka pro boj zblízka')
  assert.ok(two.dmgDef > alone.dmgDef)
  put(s, foe, 'warrior', free[3])
  const sup = previewAttack(s, a, tx, ty)!
  assert.equal(sup.support, 1)
  assert.ok(sup.dmgDef < two.dmgDef)
  s.players[0].techs = s.players[0].techs.filter(t => t !== 'tactics')
  assert.equal(previewAttack(s, a, tx, ty)!.flank, 0, 'bez Válečnictví ne')
  void FLANK
})

test('protiváhy: drápník proti kopiníkovi, rychlí útočníci proti střelcům', () => {
  const { s, foe, ring } = field()
  const sw = put(s, 0, 'swordsman', ring(2)[0]), hm = put(s, 0, 'horseman', ring(2)[2])
  const sp = put(s, foe, 'spearman', ring(3)[5]), ar = put(s, foe, 'archer', ring(3)[8]), wa = put(s, foe, 'warrior', ring(3)[11])
  assert.equal(unitStrength(s, sw, { vs: sp }), unitStrength(s, sw, { vs: wa }) * 1.25)
  assert.equal(unitStrength(s, hm, { vs: ar }), unitStrength(s, hm, { vs: wa }) * 1.25)
})

test('útok zblízka stojí pohyb jako vstup na pole; s plným pohybem jde vždy', () => {
  const { s, foe, ring } = field()
  const [tx, ty] = ring(3)[0]
  s.tiles[idx(s, tx, ty)].t = 'hills'
  const e = put(s, foe, 'warrior', [tx, ty])
  const [ax, ay] = neighbors(s, tx, ty)[0]
  const a = put(s, 0, 'warrior', [ax, ay])
  beginTurn(s, 0)
  assert.ok(previewAttack(s, a, e.x, e.y), 'plný pohyb stačí')
  a.moves = 1
  assert.equal(previewAttack(s, a, e.x, e.y), null)
  assert.match(attackBlock(s, a, e.x, e.y) ?? '', /nemá dost pohybu/)
  s.tiles[idx(s, tx, ty)].t = 'grass'
  assert.ok(previewAttack(s, a, e.x, e.y), 'na rovinu stačí jeden bod')
})

test('zraněná jednotka ztrácí nejvýš 35 % síly; na nepřátelském území se léčí o 5', () => {
  const { s, foe, ring } = field()
  const a = put(s, 0, 'warrior', ring(3)[0])
  const full = unitStrength(s, a)
  a.hp = 0.0001
  assert.ok(Math.abs(unitStrength(s, a) / full - HURT_MIN) < 0.001)
  a.hp = 50
  const t = s.tiles[idx(s, a.x, a.y)]
  t.owner = foe
  beginTurn(s, 0); endPlayerTurn(s, 0)
  assert.equal(a.hp, 50 + HEAL_ENEMY)
  t.owner = -1
  beginTurn(s, 0); endPlayerTurn(s, 0)
  assert.equal(a.hp, 50 + HEAL_ENEMY + 10)
})

test('spící jednotku probudí jen nepřítel, kterého hráč vidí', () => {
  const { s, foe, ring } = field()
  const a = put(s, 0, 'warrior', ring(3)[0])
  a.sleep = true
  beginTurn(s, 0)
  assert.equal(a.sleep, true, 'bez nepřítele spí dál')
  const [ex, ey] = neighbors(s, a.x, a.y).find(([x, y]) => !s.units.some(u => u.x === x && u.y === y))!
  put(s, foe, 'warrior', [ex, ey])
  beginTurn(s, 0)
  assert.equal(a.sleep, false)
  assert.ok(s.notes.some(n => n.pid === 0 && n.text.includes('probudil')))
})

test('povýšení stojí bod pohybu: s pohybem 2 jdou dvě za tah, bez pohybu žádné', () => {
  const { s, ring } = field()
  const a = put(s, 0, 'warrior', ring(3)[0])
  a.xp = 30; a.hp = 40
  beginTurn(s, 0)
  assert.equal(a.moves, 2)
  assert.ok(exec(s, 0, { t: 'promo', unit: a.id, id: 'drill' }).ok)
  assert.equal(a.moves, 1)
  assert.equal(a.hp, 65)
  assert.ok(exec(s, 0, { t: 'promo', unit: a.id, id: 'guard' }).ok)
  assert.equal(a.moves, 0)
  a.xp = 60
  const r = exec(s, 0, { t: 'promo', unit: a.id, id: 'medic' })
  assert.equal(r.ok, false)
  assert.match(r.text ?? '', /bod pohybu/)
  beginTurn(s, 0)
  assert.ok(exec(s, 0, { t: 'promo', unit: a.id, id: 'medic' }).ok, 'další tah už ano')
})

test('při dobytí se část staveb poškodí a jde levně opravit', async () => {
  const R = await import('../src/game/rules.ts')
  const { s, c, foe, ring } = field()
  c.buildings = ['monument', 'granary', 'library', 'workshop', 'market', 'temple', 'walls']
  c.wallDmg = 100; c.hp = 1
  const u = put(s, foe, 'swordsman', ring(1)[0])
  beginTurn(s, foe)
  assert.ok(attack(s, u, c.x, c.y))
  assert.equal(c.owner, foe)
  const ruined = c.ruined ?? []
  assert.ok(ruined.length >= 1 && ruined.length <= 5, `poškozeno ${ruined.length} ze 6`)
  assert.ok(c.buildings.includes('walls') && !ruined.includes('walls'), 'palisády se neruší')
  assert.equal(c.buildings.length + ruined.length, 7, 'žádná stavba nezmizela')
  const b = ruined[0], it = { kind: 'building' as const, id: b }
  const p = s.players[foe]
  assert.equal(R.itemCost(it, p, c), Math.ceil(R.itemCost(it, p) * R.REPAIR_COST))
  p.techs = []
  assert.ok(R.canBuildBuilding(s, c, b), 'opravit jde i bez technologie')
  assert.equal(R.enqueue(s, c, it), null)
  c.prod = R.itemCost(it, p, c)
  R.endPlayerTurn(s, foe)
  assert.ok(c.buildings.includes(b))
  assert.ok(!(c.ruined ?? []).includes(b))
})

test('povýšení: totéž povýšení jde vzít dvakrát a účinek se sečte, potřetí už ne', () => {
  const s = createGame('khar', 'normal')
  const u = unitsOf(s, 0).find(v => v.type === 'warrior')!
  u.xp = 100
  const base = unitStrength(s, u, {})
  assert.ok(promoteUnit(s, u, 'drill'))
  const once = unitStrength(s, u, {})
  assert.ok(promoteUnit(s, u, 'drill'), 'podruhé jde')
  assert.ok(Math.abs((unitStrength(s, u, {}) - base) - 2 * (once - base)) < 0.01, 'druhý Výcvik přidá stejně jako první')
  assert.ok(once > base)
  assert.ok(!promoChoices(u).includes('drill'))
  assert.ok(!promoteUnit(s, u, 'drill'), 'potřetí ne')
  assert.ok(promoteUnit(s, u, 'march'))
  assert.equal(maxMoves(s, u), UNITS.warrior.move + 1)
  assert.equal(pendingPromos(u), 0, 'víc povýšení než úrovní zkušeností nedostane')
})

test('opevnění do uzdravení: jednotka se léčí opevněná a po doléčení se sama ozve', () => {
  const s = createGame('khar', 'normal')
  const u = unitsOf(s, 0).find(v => v.type === 'warrior')!
  assert.ok(!exec(s, 0, { t: 'order', unit: u.id, o: 'heal' }).ok, 'zdravá jednotka se do uzdravení neopevňuje')
  u.hp = 60
  assert.ok(exec(s, 0, { t: 'order', unit: u.id, o: 'heal' }).ok)
  assert.ok(u.fortified && u.heal)
  for (let k = 0; k < 10 && u.heal; k++) exec(s, 0, { t: 'endTurn' })
  assert.equal(u.hp, 100)
  assert.ok(!u.fortified && !u.heal, 'po uzdravení opevnění skončí a jednotka čeká na rozkaz')
  // Obyčejné opevnění trvá i u zdravé jednotky.
  assert.ok(exec(s, 0, { t: 'order', unit: u.id, o: 'fortify' }).ok)
  exec(s, 0, { t: 'endTurn' })
  assert.ok(u.fortified && !u.heal)
})

test('průzkum: automatiku Zkoumat má i bojová jednotka', () => {
  const s = createGame('khar', 'normal')
  const u = unitsOf(s, 0).find(v => v.type === 'warrior')!
  const seen = s.players[0].explored.filter(Boolean).length
  assert.ok(exec(s, 0, { t: 'order', unit: u.id, o: 'auto' }).ok)
  for (let k = 0; k < 4; k++) exec(s, 0, { t: 'endTurn' })
  assert.ok(u.auto || !s.units.includes(u))
  assert.ok(s.players[0].explored.filter(Boolean).length > seen, 'jednotka sama odkryla nová pole')
})

test('průzkum: napadená jednotka a jednotka, která narazí na novou cizí jednotku, přestane sama zkoumat; stroje zkoumat neumějí', async () => {
  const { autoUnits } = await import('../src/game/ai.ts')
  const { s, c } = field()
  const spot = (d: number, k = 0) => tilesWithin(s, c.x, c.y, d).filter(([x, y]) => hexDist(x, y, c.x, c.y) === d)[k]
  // Napadení.
  const a = makeUnit(s, 0, 'warrior', ...spot(2))
  assert.ok(exec(s, 0, { t: 'order', unit: a.id, o: 'auto' }).ok)
  const nb = neighbors(s, a.x, a.y).find(([x, y]) => hexDist(x, y, c.x, c.y) === 3)!
  const foe = makeUnit(s, 1, 'scout', nb[0], nb[1])
  foe.moves = 2
  assert.ok(attack(s, foe, a.x, a.y))
  if (s.units.includes(a)) {
    assert.ok(!a.auto, 'po napadení automatika končí')
    assert.ok(s.notes.some(n => n.pid === 0 && n.text.includes('byla napadena')))
  }
  for (const u of [...s.units]) if (u.owner !== 0 || u === a) killUnit(s, u)
  // Nová cizí jednotka na dohled.
  const b = makeUnit(s, 0, 'warrior', ...spot(2, 3))
  assert.ok(exec(s, 0, { t: 'order', unit: b.id, o: 'auto' }).ok)
  assert.deepEqual(b.seen, [])
  b.moves = 2
  autoUnits(s, 0)
  assert.ok(b.auto, 'bez cizích jednotek zkoumá dál')
  const near = neighbors(s, b.x, b.y).find(([x, y]) => !s.units.some(o => o.x === x && o.y === y) && s.tiles[idx(s, x, y)].t !== 'ocean' && s.tiles[idx(s, x, y)].t !== 'coast' && s.tiles[idx(s, x, y)].t !== 'mountain')!
  const stranger = makeUnit(s, 2 < s.players.length - 1 ? 2 : 1, 'worker', near[0], near[1])
  s.players[0].visible[idx(s, stranger.x, stranger.y)] = 1
  b.moves = 2
  const at = [b.x, b.y]
  autoUnits(s, 0)
  assert.ok(!b.auto, 'nová cizí jednotka průzkum zastaví')
  assert.deepEqual([b.x, b.y], at, 'jednotka zůstane stát')
  assert.ok(s.notes.some(n => n.pid === 0 && n.text.includes('na dohled je cizí jednotka')))
  // Znovu zapnutý průzkum už známá jednotka nezastaví.
  assert.ok(exec(s, 0, { t: 'order', unit: b.id, o: 'auto' }).ok)
  assert.deepEqual(b.seen, [stranger.id])
  // Stroje.
  const cat = makeUnit(s, 0, 'catapult', ...spot(1))
  const r = exec(s, 0, { t: 'order', unit: cat.id, o: 'auto' })
  assert.ok(!r.ok && !cat.auto, 'vrhač šišek sám zkoumat nesmí')
})

test('povýšení: Výcvik platí při útoku i při napadení, Zocelení jen při napadení a sčítají se', () => {
  const { s, ring } = field()
  const u = put(s, 0, 'warrior', ring(2)[0])
  const att = unitStrength(s, u, {}), def = unitStrength(s, u, { defending: true })
  u.promos = ['drill', 'drill', 'guard']
  assert.ok(Math.abs(unitStrength(s, u, {}) / att - 1.3) < 1e-6, 'při útoku jen dva Výcviky: +30 %')
  const m = def / att // obranné bonusy pole (terén), ke kterým se povýšení přičítá
  assert.ok(Math.abs(unitStrength(s, u, { defending: true }) / att - (m + 0.3 + 0.2)) < 1e-6, 'při napadení +30 % za Výcviky a +20 % za Zocelení')
})

test('povýšení: Ranhojič léčí i jednotku, která bojovala; Pochodníka nezdrží les ani brod', () => {
  const { s, ring } = field()
  const [a, b] = [put(s, 0, 'warrior', ring(2)[0]), put(s, 0, 'warrior', ring(2)[3])]
  a.promos = ['medic']
  for (const u of [a, b]) { u.hp = 50; u.attacked = true; u.moves = 0 }
  endPlayerTurn(s, 0)
  assert.equal(a.hp, 60, 'Ranhojič se léčí i bez odpočinku')
  assert.equal(b.hp, 50, 'bez Ranhojiče se po boji neléčí')
  const from = idx(s, a.x, a.y), [nx, ny] = neighbors(s, a.x, a.y)[0], to = idx(s, nx, ny)
  s.tiles[to].forest = true
  assert.equal(moveCost(s, b, from, to), 2)
  b.promos = ['march']
  assert.equal(moveCost(s, b, from, to), 1)
})
