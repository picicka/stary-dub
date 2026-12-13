import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { aiTurn } from '../src/game/ai.ts'
import { existsSync, readFileSync } from 'node:fs'
import { BUILDINGS, OAK, TECH_IDS } from '../src/game/data.ts'
import { acornBlock, fireAcorn, growOak, isWild, oakAt, oakBuilt, oakCityLost, oakGrown, oakLeft, oakOf, oakSites, slingAt, slingsOf } from '../src/game/oak.ts'
import {
  atWar, beginTurn, canBuildBuilding, citiesOf, cityById, cityWorkable, declareWar, drainEvents, endPlayerTurn, foundCity, idx, makeUnit, neighbors, pillage, seasonAt, seatCount,
  tileJobs, unitsAt, unitsOf,
} from '../src/game/rules.ts'
import type { City, GameState } from '../src/game/types.ts'

/** Hra čtyř rodů; každý má sídlo, hráč 0 zná Kalendář hvozdu. Tah je nastavený na jaro, aby strom rostl. */
function game(): { s: GameState; c: City; foe: City } {
  const s = createGame('aur', 'normal', 'valley', 7, 0, [], { nations: 4 })
  for (const p of s.players.slice(0, -1)) if (!citiesOf(s, p.id).length) foundCity(s, unitsOf(s, p.id).find(u => u.type === 'settler')!)
  s.players[0].techs = [...TECH_IDS]
  s.players[0].research = null
  while (seasonAt(s.turn) === 'winter' || seasonAt(s.turn + 1) === 'winter') s.turn++
  drainEvents()
  return { s, c: citiesOf(s, 0)[0], foe: citiesOf(s, 1)[0] }
}
/** Zasadí hráči 0 strom a nechá ho dospět, postaví prak a dá žaludy na odpaly. */
function armed(): { s: GameState; c: City; foe: City; sling: number } {
  const g = game()
  assert.ok(oakBuilt(g.s, g.c, 'oak'))
  oakOf(g.s, 0)!.stage = OAK.stages
  assert.ok(oakBuilt(g.s, g.c, 'sling'))
  g.s.players[0].gold = 1000
  return { ...g, sling: slingsOf(g.s, 0)[0].tile }
}

test('Projekt Starý dub: sídlo ho dostaví, strom vyroste na jeho poli a rod smí mít jen jeden; sněm se nestaví', () => {
  const { s, c } = game()
  assert.ok(!canBuildBuilding(s, c, 'wonder'), 'Velký sněm už postavit nejde')
  assert.ok(canBuildBuilding(s, c, 'oak'))
  assert.ok(canBuildBuilding(s, c, 'sling'), 'prak jde postavit předem, už od Hvězdopravectví')
  assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'oak' }, front: true }).ok)
  // Hráč si vybere pole; jiné než volné pole sídla nejde.
  const sites = oakSites(s, c)
  assert.ok(sites.length > 0)
  assert.ok(!exec(s, 0, { t: 'site', city: c.id, tile: idx(s, c.x, c.y) }).ok)
  const pick = sites[sites.length - 1]
  assert.ok(exec(s, 0, { t: 'site', city: c.id, tile: pick }).ok)
  assert.match(exec(s, 0, { t: 'buy', city: c.id }).text ?? '', /koupit nelze/)
  c.prod = 500
  endPlayerTurn(s, 0)
  const o = oakOf(s, 0)!
  assert.ok(o, 'strom je zasazen')
  assert.equal(o.tile, pick)
  assert.equal(o.stage, 0)
  assert.ok(s.tiles[pick].forest && !s.tiles[pick].imp)
  assert.ok(!c.buildings.includes('oak'), 'strom není stavba v sídle')
  assert.ok(!canBuildBuilding(s, c, 'oak'), 'druhý strom rod mít nesmí')
  assert.ok(canBuildBuilding(s, c, 'sling'))
  assert.equal(tileJobs(s, pick, 0).length, 0, 'na poli se stromem hrabáči nic nestaví')
  assert.ok(s.players.slice(1, -1).every(p => p.met.includes(0)), 'o stromu se dozví všichni')
})

test('Starý dub roste po stupních, v zimě ne, a dospělý je po devíti tazích růstu', () => {
  const { s, c } = game()
  oakBuilt(s, c, 'oak')
  const o = oakOf(s, 0)!
  assert.equal(oakLeft(o), OAK.stages * OAK.stageTurns)
  for (let k = 0; k < OAK.stageTurns; k++) growOak(s, 0)
  assert.equal(o.stage, 1)
  // Zima: strom stojí.
  const turn = s.turn
  while (seasonAt(s.turn) !== 'winter') s.turn++
  for (let k = 0; k < 5; k++) growOak(s, 0)
  assert.equal(o.stage, 1)
  assert.equal(o.grow, 0)
  s.turn = turn
  for (let k = 0; k < OAK.stageTurns * 2; k++) growOak(s, 0)
  assert.ok(oakGrown(o))
  assert.equal(oakLeft(o), 0)
  growOak(s, 0)
  assert.equal(o.stage, OAK.stages, 'dospělý už neroste')
})

test('kácení: nepřátelské vojsko, které na stromě začne tah, mu vezme stupeň; sazenici zničí', () => {
  const { s, c } = game()
  oakBuilt(s, c, 'oak')
  const o = oakOf(s, 0)!
  o.stage = 2; o.grow = 2
  const x = o.tile % s.W, y = (o.tile / s.W) | 0
  // Rod, se kterým je mír, nekácí (a jeho vojsko tu ani nesmí zůstat).
  makeUnit(s, 2, 'warrior', x, y)
  beginTurn(s, 2)
  assert.equal(o.stage, 2)
  for (const u of unitsAt(s, x, y)) s.units.splice(s.units.indexOf(u), 1)
  declareWar(s, 1, 0)
  const w = makeUnit(s, 1, 'warrior', x, y)
  beginTurn(s, 1)
  assert.equal(o.stage, 1)
  assert.equal(o.grow, 0)
  beginTurn(s, 1)
  beginTurn(s, 1)
  assert.equal(oakOf(s, 0), undefined, 'sazenice kácení nepřežije')
  assert.ok(s.units.includes(w))
  assert.ok(canBuildBuilding(s, c, 'oak'), 'projekt jde začít znovu')
})

test('žaludový prak: stojí na poli, střílí jen s dospělým stromem, za žaludy a jen na rod, se kterým se válčí', () => {
  const { s, c, foe } = game()
  oakBuilt(s, c, 'oak')
  assert.ok(oakBuilt(s, c, 'sling'))
  assert.ok(oakBuilt(s, c, 'sling'), 'praků smí být víc')
  const [a, b] = slingsOf(s, 0)
  assert.notEqual(a.tile, b.tile)
  assert.notEqual(a.tile, oakOf(s, 0)!.tile)
  s.players[0].gold = 1000
  assert.match(acornBlock(s, 0, a.tile, foe.x, foe.y) ?? '', /nedospěl/)
  oakOf(s, 0)!.stage = OAK.stages
  assert.match(acornBlock(s, 0, a.tile, foe.x, foe.y) ?? '', /neválčíte/)
  declareWar(s, 0, 1)
  s.players[0].gold = OAK.shot - 1
  assert.match(acornBlock(s, 0, a.tile, foe.x, foe.y) ?? '', /Odpal stojí/)
  s.players[0].gold = 1000
  assert.match(acornBlock(s, 0, a.tile, c.x, c.y) ?? '', /vlastní sídlo/)
  assert.equal(acornBlock(s, 0, a.tile, foe.x, foe.y), null, 'dostřel je přes celou mapu')
  assert.match(acornBlock(s, 1, a.tile, c.x, c.y) ?? '', /váš prak/)
  // Nepřítel prak vyplení a je po něm.
  const u = makeUnit(s, 1, 'warrior', b.tile % s.W, (b.tile / s.W) | 0)
  u.moves = 2
  assert.ok(pillage(s, u))
  assert.equal(slingAt(s, b.tile), undefined)
  assert.equal(slingsOf(s, 0).length, 1)
})

test('odpal: zásah zničí jednotky, sídlu vezme šest obyvatel, palisády a stavby, kraj zaroste houštím a svět zanevře', () => {
  const { s, foe, sling } = armed()
  declareWar(s, 0, 1)
  foe.pop = 9
  foe.buildings = ['walls', 'bastion', 'monument', 'granary', 'library']
  const inCity = makeUnit(s, 1, 'warrior', foe.x, foe.y)
  const [nx, ny] = neighbors(s, foe.x, foe.y).find(n => s.tiles[idx(s, n[0], n[1])].t !== 'mountain' && s.tiles[idx(s, n[0], n[1])].t !== 'coast' && s.tiles[idx(s, n[0], n[1])].t !== 'ocean')!
  const near = makeUnit(s, 1, 'warrior', nx, ny)
  const weak = makeUnit(s, 1, 'worker', nx, ny)
  weak.hp = 40
  s.tiles[idx(s, nx, ny)].imp = 'farm'
  const att = s.players[2].attitude[0] ?? 0
  assert.ok(exec(s, 0, { t: 'acorn', from: sling, x: foe.x, y: foe.y }).ok)
  assert.equal(s.players[0].gold, 1000 - OAK.shot)
  assert.equal(foe.pop, 3)
  assert.ok(!foe.buildings.includes('walls') && !foe.buildings.includes('bastion'))
  assert.equal(foe.buildings.length, 3 - OAK.ruin)
  assert.ok(!s.units.includes(inCity), 'jednotka v zasaženém sídle padla')
  assert.equal(near.hp, 100 - OAK.splash)
  assert.ok(!s.units.includes(weak), 'oslabená jednotka vedle tlakovou vlnu nepřežila')
  const t = s.tiles[idx(s, nx, ny)]
  assert.ok(isWild(s, t) && !t.imp, 'pole vedle zarostlo a vylepšení je pryč')
  assert.ok(!cityWorkable(s, foe).includes(idx(s, nx, ny)), 'houští se neobdělává')
  assert.equal(tileJobs(s, idx(s, nx, ny), 1).length, 0)
  assert.equal(s.players[2].attitude[0], att + OAK.attFirst)
  assert.ok(s.popups.some(p => p.oak?.kind === 'first'), 'první odpal dostane vlastní okno')
  // Prak se nabíjí.
  assert.match(exec(s, 0, { t: 'acorn', from: sling, x: foe.x, y: foe.y }).text ?? '', /nabíjí/)
  s.turn += OAK.reload
  assert.equal(acornBlock(s, 0, sling, foe.x, foe.y), null)
  // Houští časem zmizí.
  s.turn += OAK.wild
  assert.ok(!isWild(s, t))
})

test('rozstřílení: sídlo se šesti a méně obyvateli zásah zničí a sídelní město se střelci počítá jako dobyté', () => {
  const { s, foe, sling } = armed()
  // Soupeř má ještě druhé sídlo, aby nebyl vyhlazen.
  const st = unitsOf(s, 1).find(u => u.type === 'settler') ?? makeUnit(s, 1, 'settler', foe.x, foe.y)
  const spot = s.tiles.findIndex((t, i) => t.owner === -1 && (t.t === 'grass' || t.t === 'plains') && !unitsAt(s, i % s.W, (i / s.W) | 0).length && s.cities.every(c => Math.abs(c.x - i % s.W) + Math.abs(c.y - ((i / s.W) | 0)) > 12))
  st.x = spot % s.W; st.y = (spot / s.W) | 0
  const second = foundCity(s, st)
  assert.ok(second, 'druhé sídlo soupeře')
  declareWar(s, 0, 1)
  foe.pop = OAK.pop
  const id = foe.id, before = seatCount(s, 0)
  assert.equal(before.held, 0)
  assert.ok(fireAcorn(s, 0, sling, foe.x, foe.y))
  assert.equal(cityById(s, id), undefined, 'sídlo zmizelo z mapy')
  assert.ok(s.tiles.every(t => t.city !== id))
  assert.ok(s.players[1].alive)
  const after = seatCount(s, 0)
  assert.equal(after.total, before.total, 'zničené sídlo se dál počítá mezi sídelní města')
  assert.equal(after.held, 1)
  assert.equal(seatCount(s, 2).held, 0, 'jiným rodům se nepočítá')
  assert.equal(s.over, null)
})

test('rozstřílení všech soupeřů je vítězství dobytím', () => {
  const { s, sling } = armed()
  s.slings!.push({ ...slingsOf(s, 0)[0] })
  for (const p of s.players.slice(1, -1)) {
    declareWar(s, 0, p.id)
    for (const u of unitsOf(s, p.id)) if (u.type === 'settler') s.units.splice(s.units.indexOf(u), 1)
    const c = citiesOf(s, p.id)[0]
    c.pop = 2
    slingsOf(s, 0)[0].ready = s.turn
    assert.ok(fireAcorn(s, 0, sling, c.x, c.y), `odpal na ${c.name}`)
    assert.ok(!p.alive, 'rod bez sídla je vyhlazen')
  }
  assert.equal(s.over?.how, 'conquest')
  assert.equal(s.over?.winner, 0)
})

test('dobyté sídlo vydá strom dobyvateli a praky u něj zaniknou; přímý zásah strom zničí', () => {
  const { s, c, sling } = armed()
  const tile = oakOf(s, 0)!.tile
  oakCityLost(s, c, 1)
  assert.equal(oakOf(s, 0), undefined)
  assert.equal(oakAt(s, tile)?.owner, 1)
  assert.equal(slingAt(s, sling), undefined)
  // Rod, který už strom má, druhý nezíská.
  const mine = citiesOf(s, 2)[0]
  s.players[2].techs = [...TECH_IDS]
  assert.ok(oakBuilt(s, mine, 'oak'))
  oakOf(s, 2)!.stage = OAK.stages
  assert.ok(oakBuilt(s, mine, 'sling'))
  s.players[2].gold = 500
  declareWar(s, 2, 1)
  declareWar(s, 2, 0)
  c.owner = 1
  for (const t of s.tiles) if (t.city === c.id) t.owner = 1
  assert.ok(fireAcorn(s, 2, slingsOf(s, 2)[0].tile, tile % s.W, (tile / s.W) | 0))
  assert.equal(oakAt(s, tile), undefined, 'strom přímý zásah nepřežil')
})

test('Zkouška Starého dubu: hra začíná ve 120. tahu s dospělým stromem, dvěma praky, žaludy na odpaly a klidem zbraní', () => {
  const s = createGame('lume', 'normal', 'oak')
  assert.equal(s.turn, 120)
  assert.equal(s.over, null)
  assert.ok(oakGrown(oakOf(s, 0)))
  assert.equal(slingsOf(s, 0).length, 2)
  assert.ok(s.players[0].gold >= OAK.shot * 2)
  assert.equal(s.players[0].war.filter(w => w !== s.players.length - 1).length, 0)
  assert.ok((s.oaks ?? []).some(o => o.owner !== 0 && !oakGrown(o)), 'soupeři dorůstá vlastní strom')
  // Odpal jde hned po vyhlášení války.
  const foe = s.oaks!.find(o => o.owner !== 0)!
  s.players[0].peaceUntil[foe.owner] = 0
  declareWar(s, 0, foe.owner)
  assert.equal(acornBlock(s, 0, slingsOf(s, 0)[0].tile, foe.tile % s.W, (foe.tile / s.W) | 0), null)
})

// ---------------------------------------------------------------- celý řetěz bez zkratek

test('celý řetěz příkazy: výroba stromu, růst tah po tahu přes zimu, prak z výroby, válka, odpal a nabíjení', () => {
  const { s, c, foe } = game()
  const round = () => { endPlayerTurn(s, 0); s.turn++; beginTurn(s, 0) }
  // Strom z výroby sídla: chybí jen poslední tah výroby.
  assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'oak' }, front: true }).ok)
  c.prod = BUILDINGS.oak.cost - 1
  round()
  const o = oakOf(s, 0)!
  assert.ok(o && o.stage === 0, 'sazenice stojí')
  // Prak z výroby, ještě než strom dospěje; střílet nesmí.
  assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'sling' }, front: true }).ok)
  c.prod = BUILDINGS.sling.cost - 1
  round()
  const sl = slingsOf(s, 0)[0]
  assert.ok(sl, 'prak stojí')
  assert.ok(exec(s, 0, { t: 'war', vs: 1 }).ok)
  s.players[0].gold = OAK.shot + 5
  assert.match(exec(s, 0, { t: 'acorn', from: sl.tile, x: foe.x, y: foe.y }).text ?? '', /nedospěl/)
  // Růst po tazích: zimní tahy se nepočítají. Začínáme dva tahy před zimou, ať strom zimu zažije.
  while (seasonAt(s.turn + 2) !== 'winter' || seasonAt(s.turn) === 'winter') s.turn++
  let grew = 0, winters = 0
  for (let k = 0; k < 40 && !oakGrown(o); k++) { if (seasonAt(s.turn) === 'winter') winters++; else grew++; round() }
  assert.ok(oakGrown(o))
  assert.equal(grew, OAK.stages * OAK.stageTurns - 1, 'devět tahů růstu (první proběhl při stavbě praku)')
  assert.ok(winters > 0, 'cestou přišla zima a strom v ní stál')
  // Odpal příkazem: žaludy ubudou, sídlo je zasaženo, prak se nabíjí a po nabití střílí znovu.
  s.players[0].gold = OAK.shot * 2
  foe.pop = 14
  assert.ok(exec(s, 0, { t: 'acorn', from: sl.tile, x: foe.x, y: foe.y }).ok)
  assert.equal(s.players[0].gold, OAK.shot)
  assert.equal(foe.pop, 14 - OAK.pop)
  assert.ok(drainEvents().some(e => e.e === 'acorn'), 'odpal ohlásí událost pro animaci')
  assert.match(exec(s, 0, { t: 'acorn', from: sl.tile, x: foe.x, y: foe.y }).text ?? '', /nabíjí/)
  for (let k = 0; k < OAK.reload; k++) round()
  assert.ok(exec(s, 0, { t: 'acorn', from: sl.tile, x: foe.x, y: foe.y }).ok, 'po nabití střílí znovu')
  assert.equal(foe.pop, 14 - 2 * OAK.pop)
})

// ---------------------------------------------------------------- počítač

/** Rod 1 vede počítač; dostane všechny technologie a klid od ostatních, aby rozhodoval jen o stromu. */
function aiGame(): { s: GameState; mine: City; c: City } {
  const { s, c, foe } = game()
  s.players[1].techs = [...TECH_IDS]; s.players[1].research = null
  s.turn = 100
  while (seasonAt(s.turn) === 'winter') s.turn++
  return { s, mine: foe, c }
}
const near = (s: GameState, x: number, y: number, n: number): [number, number][] =>
  s.tiles.map((_, i) => [i % s.W, (i / s.W) | 0] as [number, number]).filter(([ax, ay]) => Math.abs(ax - x) + Math.abs(ay - y) <= 4 && (ax !== x || ay !== y) && ['grass', 'plains', 'hills'].includes(s.tiles[idx(s, ax, ay)].t) && !unitsAt(s, ax, ay).length && !s.cities.some(q => q.x === ax && q.y === ay)).slice(0, n)

test('počítač: po zasazení staví prak a na strom postaví stráž', () => {
  const { s, mine } = aiGame()
  assert.ok(oakBuilt(s, mine, 'oak'))
  const o = oakOf(s, 1)!
  for (const [x, y] of near(s, mine.x, mine.y, 4)) makeUnit(s, 1, 'spearman', x, y)
  for (let k = 0; k < 4; k++) makeUnit(s, 1, 'worker', mine.x, mine.y)
  mine.build = null; mine.queue = []; mine.pop = 8
  let guarded = false, sling = false
  // Co si sídlo zadá, hned „dostaví“, ať se dostane k dalšímu rozhodnutí.
  for (let k = 0; k < 12 && !(guarded && sling); k++) {
    beginTurn(s, 1); aiTurn(s, 1)
    const b = mine.build as City['build']
    if (b?.kind === 'building' && b.id === 'sling') sling = true
    else if (b?.kind === 'building') mine.buildings.push(b.id)
    if (unitsAt(s, o.tile % s.W, (o.tile / s.W) | 0).some(u => u.owner === 1 && u.type !== 'worker' && u.type !== 'settler')) guarded = true
    if (!sling) { mine.build = null; mine.queue = []; mine.prod = 0 }
  }
  assert.ok(guarded, 'na stromě stojí stráž')
  assert.ok(sling, 'sídlo si zadalo žaludový prak')
})

test('počítač: rodu, kterému dorůstá strom, vyhlásí válku, dojde na strom a pokácí ho', () => {
  const { s, c } = aiGame()
  assert.ok(oakBuilt(s, c, 'oak'))
  const o = oakOf(s, 0)!
  o.stage = 1
  const ox = o.tile % s.W, oy = (o.tile / s.W) | 0
  for (const u of unitsOf(s, 0)) s.units.splice(s.units.indexOf(u), 1)
  // Vojsko rodu 1 stojí poblíž; jeho sídlo přesuneme na dosah, aby na soupeře „dosáhl“.
  const spots = near(s, ox, oy, 5)
  for (const [x, y] of spots) makeUnit(s, 1, 'spearman', x, y)
  const home = citiesOf(s, 1)[0]
  for (const t of s.tiles) if (t.city === home.id) { t.city = -1; t.owner = -1 }
  home.x = spots[4][0] + 0; home.y = spots[4][1]
  s.units.splice(s.units.findIndex(u => u.x === home.x && u.y === home.y), 1)
  beginTurn(s, 1); aiTurn(s, 1)
  assert.ok(atWar(s, 1, 0), 'válka kvůli dorůstajícímu stromu')
  for (let k = 0; k < 4 && oakOf(s, 0)?.stage === 1; k++) { beginTurn(s, 1); aiTurn(s, 1) }
  assert.ok(!oakOf(s, 0) || oakOf(s, 0)!.stage < 1, 'strom ztratil stupeň')
})

test('počítač: s dospělým stromem, prakem a žaludy střílí na sídelní město nepřítele a na cizí strom', () => {
  const { s, mine, c } = aiGame()
  assert.ok(oakBuilt(s, mine, 'oak'))
  oakOf(s, 1)!.stage = OAK.stages
  assert.ok(oakBuilt(s, mine, 'sling'))
  assert.ok(oakBuilt(s, mine, 'sling'))
  s.players[1].gold = 1000
  // V míru nestřílí.
  beginTurn(s, 1); aiTurn(s, 1)
  assert.equal(s.players[1].shots ?? 0, 0)
  declareWar(s, 1, 0)
  c.pop = 12
  assert.ok(oakBuilt(s, c, 'oak'))
  const tree = oakOf(s, 0)!.tile
  beginTurn(s, 1); aiTurn(s, 1)
  assert.equal(s.players[1].shots, 2, 'oba praky vystřelily')
  assert.equal(oakAt(s, tree), undefined, 'první rána patří cizímu stromu')
  assert.equal(c.pop, 12 - OAK.pop, 'druhá sídelnímu městu')
  assert.ok(s.players[1].gold <= 1000 - 2 * OAK.shot, 'oba odpaly zaplatil')
  // Nabíjí se: další tah nestřílí.
  beginTurn(s, 1); aiTurn(s, 1)
  assert.equal(s.players[1].shots, 2)
})

// ---------------------------------------------------------------- kresby

test('kresby: strom ve čtyřech stupních, prak, houští a obří žalud jsou v atlasu i v jemné podobě; stavby mají ikony', () => {
  const root = new URL('../public/assets/', import.meta.url)
  const atlas = readFileSync(new URL('atlas.json', root), 'utf8')
  for (const f of ['f_oak_0', 'f_oak_1', 'f_oak_2', 'f_oak_3', 'f_sling', 'f_sling_0', 'f_wild_1', 'f_wild_2', 'fx_bigacorn']) {
    assert.ok(atlas.includes(`"${f}"`), `${f} chybí v atlasu`)
    assert.ok(atlas.includes(`"h2_${f}"`), `jemná podoba ${f} chybí v atlasu`)
  }
  for (const dir of ['ui', 'ui2']) for (const f of ['b_oak.png', 'b_sling.png']) assert.ok(existsSync(new URL(`${dir}/${f}`, root)), `${dir}/${f}`)
})

test('Zkouška Starého dubu nezačne porážkou: když předehraná partie skončí dřív, vezme se jiná mapa', () => {
  // Na těchto mapách hráčův rod (nebo všichni soupeři) před 120. tahem padl.
  for (const seed of [115841, 179193]) {
    const s = createGame('lume', 'normal', 'oak', seed)
    assert.equal(s.turn, 120)
    assert.ok(!s.over, 'hra běží')
    assert.ok(s.players[0].alive)
    assert.equal(oakOf(s, 0)?.stage, OAK.stages, 'hráč má dospělý strom')
    assert.equal(slingsOf(s, 0).length, 2, 'a dva praky')
  }
  // Rod, který si strom v předehrané partii zasadil sám, dostane dospělý strom a praky stejně.
  for (const slot of [1, 2]) {
    const s = createGame('lume', 'normal', 'oak', undefined, slot)
    assert.ok(!s.over && s.players[0].alive)
    assert.equal(oakOf(s, 0)?.stage, OAK.stages)
    assert.equal(slingsOf(s, 0).length, 2)
  }
})
