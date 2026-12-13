import { test } from 'node:test'
import assert from 'node:assert/strict'
import { UNITS } from '../src/game/data.ts'
import { hexDist } from '../src/game/hex.ts'
import { aiRound, createGame, deserialize, serialize } from '../src/game/state.ts'
import {
  KIN_RULES, bearsAsleep, buyCost, citiesOf, cityStrength, drainEvents, foundBlock, foundCity, growthNeed, idx, itemCost, kin, makeUnit, neighbors,
  pathMap, pillageBlock, endPlayerTurn, reachable, tileYield, unitStrength, unitsOf, previewAttack, attackBlock, SLEEP_ATTACK, SLEEP_MOVE, beginTurn, maxMoves, cityYields,
} from '../src/game/rules.ts'
import { exec } from '../src/game/commands.ts'
import type { NationId } from '../src/game/data.ts'
import { setViewer, worldText } from '../src/game/world.ts'
import { plain } from './plain.ts'
import { barbId, type GameState } from '../src/game/types.ts'

const beasts = (nation: NationId) => {
  const s = createGame(nation, 'normal', 'valley', 7, 0, [], { nations: 3 })
  return { s, p: s.players[0] }
}
/** Volné pole daného druhu daleko od všeho. */
const spot = (s: GameState, ok: (x: number, y: number) => boolean): [number, number] => {
  for (let y = 3; y < s.H - 3; y++) for (let x = 3; x < s.W - 3; x++) if (ok(x, y) && !s.units.some(u => hexDist(u.x, u.y, x, y) <= 2) && !s.cities.some(c => hexDist(c.x, c.y, x, y) <= 4)) return [x, y]
  throw new Error('žádné vhodné pole')
}
const land = (s: GameState, x: number, y: number) => ['grass', 'plains'].includes(s.tiles[idx(s, x, y)].t) && !s.tiles[idx(s, x, y)].forest && !s.tiles[idx(s, x, y)].special

test('pravidla druhů platí vždy; vypínač pro srovnání je opravdu vypne', () => {
  const b = beasts('tark')
  assert.ok(kin(b.p, 'tark'))
  assert.ok(itemCost({ kind: 'unit', id: 'settler' }, b.p) < UNITS.settler.cost)
  plain(() => {
    assert.ok(!kin(b.p, 'tark'))
    assert.equal(itemCost({ kind: 'unit', id: 'settler' }, b.p), UNITS.settler.cost)
  })
})

test('bobři: sídlo jen u řeky či vody a záhon u řeky je hráz', () => {
  const { s, p } = beasts('aur')
  foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
  const dry = spot(s, (x, y) => land(s, x, y) && !s.tiles[idx(s, x, y)].river && neighbors(s, x, y).every(n => !['coast', 'ocean'].includes(s.tiles[idx(s, n[0], n[1])].t)))
  assert.match(foundBlock(s, 0, dry[0], dry[1]) ?? '', /Bobři/)
  const wet = spot(s, (x, y) => land(s, x, y) && !!s.tiles[idx(s, x, y)].river)
  assert.equal(foundBlock(s, 0, wet[0], wet[1]), null)
  const i = idx(s, wet[0], wet[1])
  p.techs.push('agriculture')
  const plain = tileYield(s, i, 0).food
  s.tiles[i].imp = 'farm'
  // Záhon +1, vlastnost Aurů +1, hráz +2.
  assert.equal(tileYield(s, i, 0).food, plain + 1 + 1 + KIN_RULES.damFood)
})

test('jezevci: sídlo jen v kopcích a chodba mezi blízkými sídly', () => {
  const { s } = beasts('khar')
  // První sídlo smí stát kdekoli, další už jen v kopcích.
  const a = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  assert.ok(a)
  const flat = spot(s, (x, y) => land(s, x, y) && neighbors(s, x, y).every(n => !['hills', 'mountain'].includes(s.tiles[idx(s, n[0], n[1])].t)))
  assert.match(foundBlock(s, 0, flat[0], flat[1]) ?? '', /Jezevci/)
  // Dvě vlastní sídla do šesti polí od sebe: jednotka z jednoho dojde do druhého ještě tento tah.
  let b: ReturnType<typeof foundCity> = null
  for (let y = 2; y < s.H - 2 && !b; y++) for (let x = 2; x < s.W - 2 && !b; x++) {
    const d = hexDist(a.x, a.y, x, y)
    if (d < 4 || d > KIN_RULES.tunnel || foundBlock(s, 0, x, y)) continue
    b = foundCity(s, makeUnit(s, 0, 'settler', x, y))
  }
  assert.ok(b, 'druhé sídlo v dosahu chodby')
  const w = unitsOf(s, 0).find(u => u.type === 'warrior')!
  w.x = a.x; w.y = a.y; w.moves = 2
  assert.ok(reachable(s, w).includes(idx(s, b!.x, b!.y)), 'chodbou dojde letos')
  assert.equal(pathMap(s, w).turns[idx(s, b!.x, b!.y)], 0)
})

test('vydry plavou bez nalodění a na vodě se brání normálně', () => {
  const { s } = beasts('thal')
  const [x, y] = spot(s, (x, y) => land(s, x, y) && neighbors(s, x, y).some(n => s.tiles[idx(s, n[0], n[1])].t === 'coast'))
  const u = makeUnit(s, 0, 'warrior', x, y)
  u.moves = 2
  const water = neighbors(s, x, y).find(n => s.tiles[idx(s, n[0], n[1])].t === 'coast')!
  // Vstup do vody stojí jeden bod, takže ještě zbude na další pole.
  assert.equal(pathMap(s, u, 2).dist[idx(s, water[0], water[1])], 1)
  u.x = water[0]; u.y = water[1]
  assert.ok(unitStrength(s, u, { defending: true }) >= UNITS.warrior.str * 0.99)
})

test('lišky útočí z lesa silněji, vlci ve smečce, křečci a sovy jsou zblízka slabší, medvědi silnější', () => {
  const fox = beasts('sylv')
  const [fx, fy] = spot(fox.s, (x, y) => land(fox.s, x, y))
  const f = makeUnit(fox.s, 0, 'warrior', fx, fy)
  const open = unitStrength(fox.s, f)
  fox.s.tiles[idx(fox.s, fx, fy)].forest = true
  assert.ok(Math.abs(unitStrength(fox.s, f) / open - (1 + KIN_RULES.ambush)) < 0.01)

  const wolf = beasts('tark')
  const [wx, wy] = spot(wolf.s, (x, y) => land(wolf.s, x, y) && neighbors(wolf.s, x, y).filter(n => land(wolf.s, n[0], n[1])).length >= 4)
  const w = makeUnit(wolf.s, 0, 'warrior', wx, wy)
  const alone = unitStrength(wolf.s, w)
  const near = neighbors(wolf.s, wx, wy).filter(n => land(wolf.s, n[0], n[1]))
  makeUnit(wolf.s, 0, 'warrior', near[0][0], near[0][1])
  assert.ok(Math.abs(unitStrength(wolf.s, w) / alone - (1 + KIN_RULES.pack)) < 0.01)
  for (const n of near.slice(1, 4)) makeUnit(wolf.s, 0, 'warrior', n[0], n[1])
  assert.ok(Math.abs(unitStrength(wolf.s, w) / alone - (1 + KIN_RULES.packMax)) < 0.01, 'bonus má strop')
  assert.equal(itemCost({ kind: 'unit', id: 'settler' }, wolf.p), Math.round(UNITS.settler.cost * KIN_RULES.wolfSettler))

  for (const [nation, k] of [['zahi', KIN_RULES.hoardWeak], ['lume', KIN_RULES.owlMelee], ['morv', KIN_RULES.bearStr]] as [NationId, number][]) {
    const g = beasts(nation)
    const [x, y] = spot(g.s, (x, y) => land(g.s, x, y))
    const u = makeUnit(g.s, 0, 'spearman', x, y)
    assert.ok(Math.abs(unitStrength(g.s, u) / UNITS.spearman.str - k) < 0.01, nation)
  }
})

test('vlčí sídla rostou pomaleji; křečci mají úrok, levnější nákup a pole, která nejdou vyplenit', () => {
  const wolf = beasts('tark')
  const wc = foundCity(wolf.s, unitsOf(wolf.s, 0).find(u => u.type === 'settler')!)!
  const need = plain(() => growthNeed(wolf.s, wc))
  assert.equal(growthNeed(wolf.s, wc), Math.round(need * KIN_RULES.wolfGrowth))

  const { s, p } = beasts('zahi')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  c.build = { kind: 'building', id: 'monument' }
  const full = plain(() => buyCost(s, c))
  assert.equal(buyCost(s, c), Math.ceil(full * KIN_RULES.hoardBuy))
  // Úrok: po odehraném kole má víc, než kolik dává samotný příjem.
  // Úrok: 3 % z pokladny, nejvýš 15 za tah – proti stejnému tahu bez zvířecích pravidel.
  c.build = null
  for (const gold of [200, 5000]) {
    p.gold = gold
    const twin = deserialize(serialize(s))!
    plain(() => endPlayerTurn(twin, 0))
    const base = twin.players[0].gold
    const live = deserialize(serialize(s))!
    endPlayerTurn(live, 0)
    assert.equal(live.players[0].gold, base + Math.min(KIN_RULES.interestMax, Math.floor(base * KIN_RULES.interest)), `pokladna ${gold}`)
  }
  // Plenění: nepřátelská jednotka na křeččím poli s vylepšením neplení.
  const ti = s.tiles.findIndex(t => t.owner === 0 && t.city !== undefined && !s.cities.some(o => idx(s, o.x, o.y) === s.tiles.indexOf(t)))
  s.tiles[ti].imp = 'farm'
  const foe = makeUnit(s, barbId(s), 'warrior', ti % s.W, (ti / s.W) | 0)
  assert.match(pillageBlock(s, foe) ?? '', /Křeččí/)
})

test('medvědi: dražší jednotky a zimní spánek', () => {
  const { s, p } = beasts('morv')
  assert.equal(itemCost({ kind: 'unit', id: 'warrior' }, p), Math.round(UNITS.warrior.cost * KIN_RULES.bearCost))
  assert.equal(itemCost({ kind: 'unit', id: 'settler' }, p), UNITS.settler.cost, 'civilní jednotky stojí stejně')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  s.turn = 15
  assert.ok(!bearsAsleep(s))
  const awake = cityStrength(s, c)
  s.turn = 21
  assert.ok(bearsAsleep(s))
  assert.ok(cityStrength(s, c) > awake * 1.3)
  s.turn = 24
  assert.ok(bearsAsleep(s), 'spí celou zimu')
  s.turn = 25
  assert.ok(!bearsAsleep(s))
})

test('medvědí vojsko se ve spánku nehne a neútočí, jen se brání; civilní jednotky pracují; sídla vyrábějí méně; každý tah se doléčí naplno', () => {
  const { s, p } = beasts('morv')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  const foeId = s.players.findIndex((o, i) => i > 0 && o.alive && i !== barbId(s))
  p.war.push(foeId); s.players[foeId].war.push(0)
  const [ax, ay] = neighbors(s, c.x, c.y).find(([x, y]) => !s.tiles[idx(s, x, y)].t.includes('water') && s.tiles[idx(s, x, y)].t !== 'ocean' && s.tiles[idx(s, x, y)].t !== 'coast' && s.tiles[idx(s, x, y)].t !== 'mountain')!
  for (const u of s.units.slice()) if (u.x === ax && u.y === ay) s.units.splice(s.units.indexOf(u), 1)
  const bear = makeUnit(s, 0, 'warrior', c.x, c.y)
  const foe = makeUnit(s, foeId, 'warrior', ax, ay)
  s.turn = 15
  assert.ok(previewAttack(s, bear, ax, ay), 'na podzim útočí')
  s.turn = 21
  assert.equal(previewAttack(s, bear, ax, ay), null, 've spánku ne')
  assert.equal(attackBlock(s, bear, ax, ay), SLEEP_ATTACK)
  assert.ok(previewAttack(s, foe, c.x, c.y), 'na spící medvědy se útočit dá')
  // Spící vojsko se nehne; hrabáči a stěhovaví nespí.
  const digger = makeUnit(s, 0, 'worker', c.x, c.y)
  beginTurn(s, 0)
  assert.equal(bear.moves, 0)
  assert.equal(maxMoves(s, bear), 0)
  assert.ok(maxMoves(s, digger) > 0, 'hrabáč nespí')
  assert.ok(digger.moves > 0)
  KIN_RULES.sleepCivil = 0
  assert.equal(maxMoves(s, digger), 0, 'při vypnutém přepínači spí i hrabáč')
  KIN_RULES.sleepCivil = 1
  assert.equal(exec(s, 0, { t: 'move', unit: bear.id, x: ax, y: ay }).text, SLEEP_MOVE)
  // Výroba běží na tři čtvrtiny, stejně jako převod výroby na žaludy.
  s.turn = 15
  const full = cityYields(s, c).prod
  s.turn = 21
  assert.equal(cityYields(s, c).prod, Math.ceil(full * KIN_RULES.sleepProd))
  c.build = { kind: 'unit', id: 'warrior' }; c.prod = 0
  endPlayerTurn(s, 0)
  assert.equal(c.prod, Math.ceil(full * KIN_RULES.sleepProd))
  // Každý tah se doléčí naplno, doma i mimo vlastní území.
  const far = s.tiles.findIndex((t, i) => t.owner !== 0 && t.t === 'grass' && !s.units.some(u => idx(s, u.x, u.y) === i))
  const out = makeUnit(s, 0, 'warrior', far % s.W, Math.floor(far / s.W))
  out.hp = 40; out.moves = 0
  const home = makeUnit(s, 0, 'spearman', c.x, c.y); home.hp = 40; home.moves = 0
  endPlayerTurn(s, 0)
  assert.equal(out.hp, 100, 'mimo území také')
  assert.equal(home.hp, 100, 'doma ano')
})

test('slovo pro sídlo: každý druh má své a skloňuje se', () => {
  setViewer('lume')
  assert.equal(worldText('Založit město. Ve městě není posádka. Vládněte třem městům.'), 'Založit hnízdo. Ve hnízdě není posádka. Vládněte třem hnízdům.')
  setViewer('aur')
  assert.equal(worldText('Vaše města rostou; bez měst nejde hrát.'), 'Vaše hradiště rostou; bez hradišť nejde hrát.')
  setViewer(null)
  assert.equal(worldText('Založit město.'), 'Založit město.')
})

test('počítač odehraje šedesát tahů bez chyby a každý druh má sídlo', () => {
  const s = createGame('aur', 'normal', 'valley', undefined, 0, [], { nations: 8 })
  for (const p of s.players) p.human = false
  while (!s.over && s.turn <= 60) { aiRound(s); drainEvents() }
  for (let pid = 0; pid < barbId(s); pid++) assert.ok(!s.players[pid].alive || citiesOf(s, pid).length >= 1, `druh ${s.players[pid].nation} má sídlo`)
})
