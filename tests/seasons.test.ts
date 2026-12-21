import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TUNE } from '../src/game/data.ts'
import { hexDist, neighborXY } from '../src/game/hex.ts'
import { aiRound, createGame } from '../src/game/state.ts'
import {
  SEASON, bearsAsleep, drainEvents, endPlayerTurn, foundCity, unitsOf, idx, inMap, isWater, isIce, iceBound, beginTurn, isEmbarked, canEnterTile, maxMoves, makeUnit, moveCost, moveUnit, neighbors, pathMap, previewAttack,
  seasonAt, seasonLeft, seasonOf, tileYield, unitStrength, yearOf, kinSeasons, seasonKinText,
} from '../src/game/rules.ts'
import { PLAYABLE, type NationId } from '../src/game/data.ts'
import { exec } from '../src/game/commands.ts'
import type { GameState } from '../src/game/types.ts'

const beasts = (nation: NationId) => {
  const s = createGame(nation, 'normal', 'valley', 7, 0, [], { nations: 3 })
  return { s, p: s.players[0] }
}
const TURN = { spring: 5, summer: 10, autumn: 16, winter: 21 }
/** Dvojice sousedních volných polí souše, mezi kterými teče (nebo neteče) řeka, daleko od všeho. */
const pair = (s: GameState, river: boolean): [number, number] => {
  for (let i = 0; i < s.tiles.length; i++) {
    const x = i % s.W, y = (i / s.W) | 0, t = s.tiles[i]
    if (!['grass', 'plains'].includes(t.t) || t.forest || t.road || s.units.some(u => hexDist(u.x, u.y, x, y) <= 2) || s.cities.some(c => hexDist(c.x, c.y, x, y) <= 3)) continue
    for (let d = 0; d < 6; d++) {
      const [nx, ny] = neighborXY(x, y, d)
      if (!inMap(s, nx, ny)) continue
      const o = s.tiles[idx(s, nx, ny)]
      if (!['grass', 'plains'].includes(o.t) || o.forest || o.road || s.units.some(u => u.x === nx && u.y === ny)) continue
      if (!!((t.river ?? 0) & (1 << d)) === river) return [i, idx(s, nx, ny)]
    }
  }
  throw new Error('žádná vhodná dvojice polí')
}

test('roční období: rok má dvacet tahů, hra začíná na jaře a první zima přijde ve 20. tahu', () => {
  const L = { spring: 'j', summer: 'l', autumn: 'p', winter: 'z' }
  const seq = Array.from({ length: 40 }, (_, k) => L[seasonAt(k + 1)]).join('')
  assert.equal(seq, 'jjjjjjjjj' + 'lllll' + 'ppppp' + 'zzzzz' + 'jjjjj' + 'lllll' + 'ppppp' + 'z')
  const { s } = beasts('tark')
  s.turn = 18
  assert.deepEqual(seasonLeft(s), { left: 2, next: 'winter' })
  s.turn = 20
  assert.deepEqual(seasonLeft(s), { left: 5, next: 'spring' })
  assert.equal(yearOf(s), 2)
})

test('roční období platí vždy a dají se vypnout', () => {
  const { s } = beasts('tark')
  s.turn = TURN.winter
  assert.equal(seasonOf(s), 'winter')
  TUNE.seasons = false
  try { assert.equal(seasonOf(s), null); assert.ok(bearsAsleep(s), 'medvědi spí i bez období') } finally { TUNE.seasons = true }
})

test('pole: na podzim sklizeň, v zimě méně jídla; křečci a bobří hráze o jídlo nepřijdou', () => {
  const field = (nation: NationId, river: boolean) => {
    const { s } = beasts(nation)
    const [i] = pair(s, river)
    s.tiles[i].imp = 'farm'; s.tiles[i].owner = 0
    if (!river) s.tiles[i].river = 0
    const at = (turn: number) => { s.turn = turn; return tileYield(s, i, 0).food }
    return { summer: at(TURN.summer), autumn: at(TURN.autumn), winter: at(TURN.winter), spring: at(TURN.spring) }
  }
  const wolf = field('tark', false)
  assert.equal(wolf.autumn, wolf.summer + SEASON.harvest)
  assert.equal(wolf.winter, wolf.summer - SEASON.winterFarm)
  assert.equal(wolf.spring, wolf.summer)
  const hamster = field('zahi', false)
  assert.equal(hamster.winter, hamster.summer, 'křečci mají zásoby')
  assert.equal(hamster.autumn, hamster.summer + SEASON.harvest)
  const dam = field('aur', true)
  assert.equal(dam.winter, dam.summer, 'hráz drží vodu')
  const dry = field('aur', false)
  assert.equal(dry.winter, dry.summer - SEASON.winterFarm, 'bobří pole bez řeky mrzne jako každé jiné')
})

test('sníh: v zimě dá úrodná země mimo les a záhony o jídlo méně, i křečkům; les ne', () => {
  const { s } = beasts('zahi')
  const [i] = pair(s, false)
  const t = s.tiles[i]
  t.t = 'grass'; t.owner = 0; t.river = 0; t.imp = null; t.res = null
  const at = (turn: number) => { s.turn = turn; return tileYield(s, i, 0).food }
  t.forest = false
  assert.equal(at(TURN.winter), at(TURN.summer) - SEASON.winterSnow)
  t.forest = true
  assert.equal(at(TURN.winter), at(TURN.summer))
})

test('řeky: na jaře rozvodněné, v zimě zamrzlé – přejdou se bez zdržení a útok přes ně není těžší', () => {
  const { s } = beasts('tark')
  const [a, b] = pair(s, true)
  const u = makeUnit(s, 0, 'warrior', a % s.W, (a / s.W) | 0)
  const plain = (() => { const [c, d] = pair(s, false); return moveCost(s, u, c, d) })()
  s.turn = TURN.summer
  assert.equal(moveCost(s, u, a, b), plain + 1)
  s.turn = TURN.spring
  assert.equal(moveCost(s, u, a, b), plain + 1 + SEASON.flood)
  s.turn = TURN.winter
  assert.equal(moveCost(s, u, a, b), plain)
  // Útok přes řeku.
  const foe = makeUnit(s, 1, 'warrior', b % s.W, (b / s.W) | 0)
  s.players[0].war.push(1); s.players[1].war.push(0)
  s.turn = TURN.summer
  assert.equal(previewAttack(s, u, foe.x, foe.y)!.river, true)
  s.turn = TURN.winter
  assert.equal(previewAttack(s, u, foe.x, foe.y)!.river, false)
})

test('led: zamrzlé pobřeží unese pozemní jednotky bez Vorařství, jdou po něm plnou rychlostí a bojují jako na souši', () => {
  for (const nation of ['thal', 'lume', 'tark'] as NationId[]) {
    const { s, p } = beasts(nation)
    p.techs = p.techs.filter(t => t !== 'sailing')
    let shore = -1, sea = -1
    for (let i = 0; i < s.tiles.length && shore < 0; i++) {
      const x = i % s.W, y = (i / s.W) | 0
      if (isWater(s.tiles[i]) || !['grass', 'plains', 'desert'].includes(s.tiles[i].t) || s.tiles[i].forest || s.units.some(o => hexDist(o.x, o.y, x, y) <= 1) || s.cities.some(c => c.x === x && c.y === y)) continue
      const w = neighbors(s, x, y).find(n => s.tiles[idx(s, n[0], n[1])].t === 'coast' && !s.units.some(o => o.x === n[0] && o.y === n[1]))
      if (w) { shore = i; sea = idx(s, w[0], w[1]) }
    }
    const u = makeUnit(s, 0, 'warrior', shore % s.W, (shore / s.W) | 0)
    s.turn = TURN.summer
    if (nation === 'tark') assert.equal(pathMap(s, u, 99).dist[sea], Infinity, 'vlci bez Vorařství se v létě nenalodí')
    s.turn = TURN.winter
    assert.equal(isIce(s, s.tiles[sea]), true)
    u.moves = 2
    assert.equal(moveUnit(s, u, sea % s.W, (sea / s.W) | 0), true, `${nation}: na led se smí`)
    assert.equal(u.moves, 1, `${nation}: krok na led stojí bod pohybu a tah nekončí`)
    assert.equal(isEmbarked(s, u), false, `${nation}: na ledu není na voru`)
    assert.equal(maxMoves(s, u), 2, 'na ledu se jde rychlostí jednotky')
    // Bojuje jako na souši: plná síla, smí útočit na souseda na břehu i na ledu.
    assert.ok(unitStrength(s, u) > 5, 'na ledu má plnou sílu, ne sílu voru')
    const foe = makeUnit(s, 1, 'warrior', shore % s.W, (shore / s.W) | 0)
    s.players[0].war = [1]; s.players[1].war = [0]
    u.moves = 2
    assert.ok(previewAttack(s, u, foe.x, foe.y), `${nation}: z ledu jde útočit`)
    foe.moves = 2
    assert.ok(previewAttack(s, foe, u.x, u.y), `${nation}: na jednotku na ledu jde útočit ze břehu`)
    // Jaro: led roztaje, jednotka je na voru a smí po pobřežní vodě dál i bez Vorařství.
    s.turn = 28
    assert.equal(seasonOf(s), 'spring')
    assert.equal(isEmbarked(s, u), true)
    s.units = s.units.filter(o => o !== foe)
    assert.notEqual(pathMap(s, u, 99).dist[shore], Infinity, `${nation}: po tání se dostane na břeh`)
    drainEvents()
  }
})

test('led: dobývací stroje na něj nesmějí, oceán nezamrzá a z ledu se na něj nenalodí, plavidla v ledu stojí', () => {
  const { s, p } = beasts('thal')
  for (const t of ['sailing', 'navigation'] as const) if (!p.techs.includes(t)) p.techs.push(t)
  // Uměle: břeh – pobřeží – oceán v řadě vedle sebe.
  let a = -1, b = -1, c = -1
  for (let i = 0; i < s.tiles.length && a < 0; i++) {
    const x = i % s.W, y = (i / s.W) | 0
    if (x + 2 >= s.W || s.units.some(o => hexDist(o.x, o.y, x, y) <= 3) || s.cities.some(o => hexDist(o.x, o.y, x, y) <= 3)) continue
    a = i; b = i + 1; c = i + 2
  }
  Object.assign(s.tiles[a], { t: 'grass', forest: false, river: 0, city: -1 }); Object.assign(s.tiles[b], { t: 'coast', forest: false, river: 0 }); Object.assign(s.tiles[c], { t: 'ocean', forest: false, river: 0 })
  const xy = (i: number): [number, number] => [i % s.W, (i / s.W) | 0]
  s.turn = TURN.winter
  assert.equal(isIce(s, s.tiles[c]), false, 'oceán nezamrzá')
  const ram = makeUnit(s, 0, 'catapult', ...xy(a))
  assert.equal(canEnterTile(s, ram, s.tiles[b]), false, 'stroj by se probořil')
  const w = makeUnit(s, 0, 'warrior', ...xy(b))
  w.moves = 2
  assert.equal(moveUnit(s, w, ...xy(c)), false, 'z ledu se na oceán nenalodí')
  // Kdo pluje po oceánu, smí vystoupit na led.
  const sailor = makeUnit(s, 0, 'scout', ...xy(c))
  s.units = s.units.filter(o => o !== w)
  sailor.moves = 3
  assert.equal(moveUnit(s, sailor, ...xy(b)), true)
  s.units = s.units.filter(o => o !== sailor)
  // Plavidlo v ledu se nehne, plavidlo z oceánu do ledu nevpluje.
  const ship = makeUnit(s, 0, 'trireme', ...xy(b))
  ship.moves = 5
  assert.equal(moveUnit(s, ship, ...xy(c)), false, 'plavidlo v ledu stojí')
  assert.equal(iceBound(s, ship), true, 'plavidlo v ledu je zamrzlé')
  assert.equal(iceBound(s, ram), false, 'jednotka na břehu zamrzlá není')
  // Spánek do jara: v ledu rozkaz Spát platí jen do tání.
  assert.equal(exec(s, 0, { t: 'order', unit: ship.id, o: 'sleep' }).ok, true)
  assert.equal(ship.thaw, true)
  ship.x = xy(c)[0]; ship.y = xy(c)[1]
  assert.equal(moveUnit(s, ship, ...xy(b)), false, 'do ledu nevpluje')
  s.turn = TURN.summer
  assert.equal(moveUnit(s, ship, ...xy(b)), true, 'v létě pluje')
  assert.equal(iceBound(s, ship), false, 'na jaře led povolí')
  ship.sleep = true; ship.thaw = true
  beginTurn(s, 0)
  assert.equal(ship.sleep, false, 'po tání se plavidlo samo probudí')
  assert.equal(ship.thaw, undefined)
  drainEvents()
})

test('zima: mimo vlastní území se jednotky neléčí, doma ano', () => {
  const { s } = beasts('tark')
  const [a, b] = pair(s, false)
  const out = makeUnit(s, 0, 'warrior', a % s.W, (a / s.W) | 0)
  const home = makeUnit(s, 0, 'warrior', b % s.W, (b / s.W) | 0)
  s.tiles[a].owner = -1; s.tiles[b].owner = 0
  out.hp = 50; home.hp = 50
  s.turn = TURN.winter
  endPlayerTurn(s, 0)
  assert.equal(out.hp, 50)
  assert.ok(home.hp > 50)
  s.turn = TURN.summer
  endPlayerTurn(s, 0)
  assert.ok(out.hp > 50, 'v létě se léčí i venku')
})

test('vlci: zimní smečka je silnější', () => {
  const { s } = beasts('tark')
  const [a] = pair(s, false)
  const w = makeUnit(s, 0, 'warrior', a % s.W, (a / s.W) | 0)
  s.turn = TURN.summer
  const summer = unitStrength(s, w)
  s.turn = TURN.winter
  assert.ok(Math.abs(unitStrength(s, w) / summer - (1 + SEASON.wolfWinter)) < 0.01)
})

test('roční období: hráč se o změně dozví a počítač odehraje dva roky bez chyby', () => {
  const s = createGame('morv', 'normal', 'valley', 11, 0, [], { nations: 4 })
  const seen: string[] = []
  foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
  while (!s.over && s.turn <= 45) {
    endPlayerTurn(s, 0)
    aiRound(s)
    for (const ev of drainEvents()) if (ev.e === 'season') seen.push(`${s.turn}:${ev.season}`)
  }
  assert.deepEqual(seen, ['10:summer', '15:autumn', '20:winter', '25:spring', '30:summer', '35:autumn', '40:winter', '45:spring'])
  const notes = s.notes.filter(n => n.pid === 0).map(n => n.text)
  assert.ok(notes.some(t => /^Blíží se zima/.test(t) && /Medvědi/.test(t)))
  assert.ok(notes.some(t => /^Přišla zima/.test(t)))
  assert.ok(notes.some(t => /^Přišel podzim/.test(t)))
})

test('každý rod má popsané všechna čtyři období a zimní text na liště', () => {
  for (const n of PLAYABLE) {
    const year = kinSeasons(n)
    assert.ok(year, n)
    for (const sn of ['spring', 'summer', 'autumn', 'winter'] as const) assert.ok(year[sn].length > 10, `${n}: ${sn}`)
    const { p } = beasts(n)
    assert.ok(seasonKinText(p, 'winter'), `${n}: zima na liště`)
  }
  assert.equal(kinSeasons('barb'), null)
})
