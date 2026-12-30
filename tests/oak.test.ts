import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { AI_OPT, aiTurn } from '../src/game/ai.ts'
import { existsSync, readFileSync } from 'node:fs'
import { BUILDINGS, OAK, TECH_IDS, TUNE } from '../src/game/data.ts'
import { acornBlock, canFell, fireAcorn, isWild, knownOaks, oakKnown, oakAt, oakBuilt, oakCityLost, oakCost, oakFeed, oakGrown, oakLeft, oakOf, oakPlantBlock, oakStageCost, oakSync, oakTick, oakTiles, slingAt, slingSites, slingsOf } from '../src/game/oak.ts'
import {
  atWar, beginTurn, canBuildBuilding, score, citiesOf, cityById, cityWorkable, declareWar, drainEvents, endPlayerTurn, foundCity, idx, makeUnit, neighbors, pillage, seasonAt, seatCount,
  playerIncome, tileJobs, unitsAt, unitsOf, updateVisibility,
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

test('Projekt Starý dub je vědecký projekt: v sídle se nestaví, sazenice se sází příkazem na vlastní pole a rod smí mít jen jednu', () => {
  const { s, c, foe } = game()
  assert.ok(!canBuildBuilding(s, c, 'wonder'), 'Velký sněm už postavit nejde')
  assert.ok(!canBuildBuilding(s, c, 'oak'), 'strom se v sídle nestaví')
  assert.ok(canBuildBuilding(s, c, 'sling'), 'prak jde postavit předem, už od Hvězdopravectví')
  const sites = oakTiles(s, 0)
  assert.ok(sites.length > 0)
  assert.ok(!exec(s, 0, { t: 'oakPlant', x: c.x, y: c.y }).ok, 'na pole sídla ne')
  assert.ok(!exec(s, 0, { t: 'oakPlant', x: foe.x + 1, y: foe.y }).ok, 'na cizí území ne')
  assert.match(oakPlantBlock(s, 1) ?? '', /Kalendář/, 'bez Kalendáře hvozdu projekt nejde')
  const pick = sites[sites.length - 1]
  assert.ok(exec(s, 0, { t: 'oakPlant', x: pick % s.W, y: (pick / s.W) | 0 }).ok)
  const o = oakOf(s, 0)!
  assert.ok(o, 'sazenice stojí hned')
  assert.equal(o.tile, pick)
  assert.equal(o.stage, 0)
  assert.equal(o.sci, 0)
  assert.ok(s.players[0].oakWork, 'věda jde do stromu')
  assert.ok(s.tiles[pick].forest && !s.tiles[pick].imp)
  assert.match(exec(s, 0, { t: 'oakPlant', x: sites[0] % s.W, y: (sites[0] / s.W) | 0 }).text ?? '', /už svůj Starý dub má/)
  assert.equal(tileJobs(s, pick, 0).length, 0, 'na poli se stromem hrabáči nic nestaví')
  assert.deepEqual(o.known, [0], 'o sazenici ví zatím jen majitel')
})

test('sazenice je tajemství: pachová značka ji neprozradí, dozví se o ní, kdo na ni dohlédne; dospělý dub vidí všichni', () => {
  const { s, c } = game()
  s.players[2].embassy[0] = 1; s.players[0].embassy[2] = 1
  assert.ok(oakBuilt(s, c, 'oak'))
  const o = oakOf(s, 0)!
  assert.ok(oakKnown(o, 0), 'majitel ví')
  assert.ok(!oakKnown(o, 1) && !oakKnown(o, 2) && !oakKnown(o, 3), 'ostatní ne, ani rod se značkou')
  assert.ok(!knownOaks(s, 1).length)
  // Čenich rodu 1 dojde na dohled: po přepočtu výhledu o stromu ví.
  makeUnit(s, 1, 'scout', o.tile % s.W, ((o.tile / s.W) | 0))
  updateVisibility(s, 1)
  assert.ok(oakKnown(o, 1), 'kdo na sazenici vidí, ví o ní')
  assert.ok(!oakKnown(o, 3))
  // Dospělý dub: vědí všichni a každý majitele zná.
  oakFeed(s, o, oakCost(s))
  assert.ok(oakGrown(o) && oakKnown(o, 3))
  assert.ok(s.players.slice(1, -1).every(p => p.met.includes(0)), 'o dospělém dubu se dozví všichni')
})

test('Starý dub roste vědou rodu po třetinách ceny a za poplatek; v zimě stojí a věda se mění na žaludy; bez žaludů projekt stojí', () => {
  const { s, c } = game()
  oakBuilt(s, c, 'oak')
  const o = oakOf(s, 0)!, p = s.players[0]
  const cost = oakCost(s), third = oakStageCost(s, 1)
  assert.equal(cost, OAK.cost, 'v běžné hře stojí projekt základní cenu')
  assert.ok(oakLeft(s, o) >= 1)
  p.gold = 100
  assert.equal(oakTick(s, 0, third), 0, 'věda tahu jde celá do stromu')
  assert.equal(o.stage, 1)
  assert.equal(o.sci, third)
  assert.equal(p.gold, 100 - OAK.fee, 'poplatek za tah')
  // Zima: strom stojí, věda se mění na žaludy a poplatek se platí dál.
  const turn = s.turn
  while (seasonAt(s.turn) !== 'winter') s.turn++
  p.gold = 100
  assert.equal(oakTick(s, 0, 40), 0)
  assert.equal(o.sci, third)
  assert.equal(p.gold, 100 + Math.floor(40 * OAK.winterRate) - OAK.fee)
  s.turn = turn
  // Bez žaludů projekt stojí, ale nehroutí se: věda jde do výzkumu a strom čeká.
  p.gold = OAK.fee - 1
  assert.equal(oakTick(s, 0, 50), 50)
  assert.equal(o.sci, third)
  assert.ok(o.stalled && p.oakWork)
  assert.equal(p.gold, OAK.fee - 1)
  // Pozastavení příkazem: věda jde do výzkumu, poplatek se neplatí, vložená věda zůstává.
  p.gold = 100
  assert.ok(exec(s, 0, { t: 'oakWork', on: false }).ok)
  assert.equal(oakTick(s, 0, 50), 50)
  assert.equal(p.gold, 100)
  assert.equal(o.sci, third)
  assert.ok(exec(s, 0, { t: 'oakWork', on: true }).ok)
  oakTick(s, 0, cost)
  assert.ok(oakGrown(o))
  assert.equal(o.sci, cost)
  assert.equal(oakLeft(s, o), 0)
  assert.ok(!p.oakWork, 'po dospění se věda vrací k výzkumu')
  assert.equal(oakTick(s, 0, 10), 10)
  assert.match(exec(s, 0, { t: 'oakWork', on: true }).text ?? '', /dospěl/)
})

test('kácení: nepřátelské vojsko, které na stromě začne tah, mu vezme stupeň; sazenici zničí', () => {
  const { s, c } = game()
  oakBuilt(s, c, 'oak')
  const o = oakOf(s, 0)!
  o.stage = 2; o.sci = oakStageCost(s, 2) + 50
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
  assert.equal(o.sci, oakStageCost(s, 1), 'pokácený stupeň bere i vloženou vědu')
  beginTurn(s, 1)
  beginTurn(s, 1)
  assert.equal(oakOf(s, 0), undefined, 'sazenice kácení nepřežije')
  assert.ok(s.units.includes(w))
  assert.equal(oakPlantBlock(s, 0), null, 'projekt jde začít znovu')
  assert.ok(!s.players[0].oakWork || !oakOf(s, 0))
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

test('dobyté sídlo vydá strom dobyvateli i s vloženou vědou a praky u něj zaniknou; přímý zásah strom zničí', () => {
  const { s, c, sling } = armed()
  const tile = oakOf(s, 0)!.tile
  oakOf(s, 0)!.sci = oakCost(s)
  oakCityLost(s, c, 1)
  assert.equal(oakOf(s, 0), undefined)
  assert.equal(oakAt(s, tile)?.owner, 1)
  assert.equal(oakAt(s, tile)?.sci, oakCost(s))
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

test('strom patří tomu, komu patří pole pod ním; s vypnutým přebíráním zaniká a rod se stromem cizí nezíská', () => {
  const { s, c } = game()
  oakBuilt(s, c, 'oak')
  const o = oakOf(s, 0)!, tile = o.tile
  oakFeed(s, o, 100)
  s.tiles[tile].owner = 1
  oakSync(s)
  assert.equal(oakAt(s, tile)?.owner, 1, 'pole získal jiný rod: strom je jeho')
  assert.equal(oakAt(s, tile)?.sci, 100, 'vložená věda zůstává')
  assert.ok(!s.players[0].oakWork, 'bývalý majitel v projektu nepokračuje')
  assert.ok(oakKnown(oakAt(s, tile)!, 1))
  // Rod 2 má vlastní strom: cizí mu nepřipadne, padne.
  s.players[2].techs = [...TECH_IDS]
  assert.ok(oakBuilt(s, citiesOf(s, 2)[0], 'oak'))
  s.tiles[tile].owner = 2
  oakSync(s)
  assert.equal(oakAt(s, tile), undefined)
  // Přebírání vypnuté (měření): strom se ztrátou pole zaniká.
  s.tiles[tile].owner = 0
  s.oaks = []
  oakBuilt(s, c, 'oak')
  const t2 = oakOf(s, 0)!.tile
  TUNE.oakCapture = false
  try { s.tiles[t2].owner = 1; oakSync(s) } finally { TUNE.oakCapture = true }
  assert.equal(oakAt(s, t2), undefined)
  assert.equal(oakOf(s, 1), undefined)
})

test('prak vyrobí sídlo, ale stát smí na kterémkoli volném poli rodu', () => {
  const { s, c } = game()
  const far = s.tiles.findIndex((q, i) => q.owner === 0 && slingSites(s, c).includes(i) && i !== idx(s, c.x, c.y))
  assert.ok(far >= 0)
  assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'sling' }, front: true }).ok)
  assert.ok(exec(s, 0, { t: 'site', city: c.id, tile: far }).ok)
  assert.ok(!exec(s, 0, { t: 'site', city: c.id, tile: idx(s, c.x, c.y) }).ok, 'na pole sídla ne')
  c.prod = BUILDINGS.sling.cost
  endPlayerTurn(s, 0)
  assert.equal(slingAt(s, far)?.owner, 0)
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

test('celý řetěz příkazy: sazenice z výzkumu, růst vědou tah po tahu přes zimu, prak z výroby, válka, odpal a nabíjení', () => {
  const { s, c, foe } = game()
  const round = () => { endPlayerTurn(s, 0); s.turn++; beginTurn(s, 0) }
  const p = s.players[0]
  // Projekt je nastavený na devět tahů dnešní vědy sídla, ať test nehraje stovky tahů.
  const base = OAK.cost
  OAK.cost = playerIncome(s, 0).sci * 9
  try {
    p.gold = 2000
    const site = oakTiles(s, 0)[0]
    assert.ok(exec(s, 0, { t: 'oakPlant', x: site % s.W, y: (site / s.W) | 0 }).ok)
    const o = oakOf(s, 0)!
    assert.ok(o && o.stage === 0, 'sazenice stojí')
    // Prak z výroby, ještě než strom dospěje; střílet nesmí.
    assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'sling' }, front: true }).ok)
    c.prod = BUILDINGS.sling.cost - 1
    // Růst po tazích: v zimě strom stojí. Začínáme dva tahy před zimou, ať strom zimu zažije.
    while (seasonAt(s.turn + 2) !== 'winter' || seasonAt(s.turn) === 'winter') s.turn++
    round()
    const sl = slingsOf(s, 0)[0]
    assert.ok(sl, 'prak stojí')
    assert.ok(exec(s, 0, { t: 'war', vs: 1 }).ok)
    assert.match(exec(s, 0, { t: 'acorn', from: sl.tile, x: foe.x, y: foe.y }).text ?? '', /nedospěl/)
    let grew = 1, winters = 0
    for (let k = 0; k < 40 && !oakGrown(o); k++) {
      const before = o.sci, winter = seasonAt(s.turn) === 'winter'
      round()
      if (winter) { winters++; assert.equal(o.sci, before, 'v zimě strom neroste') } else { grew++; assert.ok(o.sci > before, 'mimo zimu roste vědou') }
    }
    assert.ok(oakGrown(o))
    assert.ok(grew >= 4 && grew <= 9, `růst trval ${grew} tahů`)
    assert.ok(winters > 0, 'cestou přišla zima a strom v ní stál')
    assert.ok(!p.oakWork)
  } finally { OAK.cost = base }
  const sl = slingsOf(s, 0)[0]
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

test('počítač: lovec stromů vyhlásí válku rodu, o jehož sazenici se dozví, a strom buď pokácí, nebo ho šetří, aby ho získal i se sídlem', () => {
  const start = (): { s: GameState; ox: number; oy: number } => {
    const { s, c } = aiGame()
    assert.ok(oakBuilt(s, c, 'oak'))
    const o = oakOf(s, 0)!
    oakFeed(s, o, oakStageCost(s, 1))
    const ox = o.tile % s.W, oy = (o.tile / s.W) | 0
    for (const u of unitsOf(s, 0)) s.units.splice(s.units.indexOf(u), 1)
    // Vojsko rodu 1 stojí poblíž; jeho sídlo přesuneme na dosah, aby na soupeře „dosáhl“.
    const spots = near(s, ox, oy, 5)
    for (const [x, y] of spots) makeUnit(s, 1, 'spearman', x, y)
    const home = citiesOf(s, 1)[0]
    for (const t of s.tiles) if (t.city === home.id) { t.city = -1; t.owner = -1 }
    home.x = spots[4][0] + 0; home.y = spots[4][1]
    s.units.splice(s.units.findIndex(u => u.x === home.x && u.y === home.y), 1)
    s.players[1].personality = 'aggressive'
    return { s, ox, oy }
  }
  // Kácení: lovec, který strom brát nechce.
  AI_OPT.oakTake = false
  try {
    const { s } = start()
    assert.ok(!oakKnown(oakOf(s, 0)!, 1), 'o sazenici zatím neví')
    beginTurn(s, 1); aiTurn(s, 1)
    assert.ok(oakKnown(oakOf(s, 0)!, 1), 'vojsko na dohled sazenici prozradí')
    assert.ok(atWar(s, 1, 0), 'válka kvůli dorůstajícímu stromu')
    for (let k = 0; k < 4 && oakOf(s, 0)?.stage === 1; k++) { beginTurn(s, 1); aiTurn(s, 1) }
    assert.ok(!oakOf(s, 0) || oakOf(s, 0)!.stage < 1, 'strom ztratil stupeň')
  } finally { AI_OPT.oakTake = true }
  // Braní: rod bez vlastního stromu sazenici u sídla nekácí, ani když na ní jeho vojsko stojí.
  const { s, ox, oy } = start()
  s.players[1].techs = s.players[1].techs.filter(t => t !== 'calendar')
  beginTurn(s, 1); aiTurn(s, 1)
  assert.ok(atWar(s, 1, 0))
  assert.deepEqual(s.players[1].oakSpare, [0], 'strom rodu 0 se šetří')
  if (!unitsAt(s, ox, oy).length) makeUnit(s, 1, 'spearman', ox, oy)
  beginTurn(s, 1)
  assert.equal(oakOf(s, 0)?.stage, 1, 'vojsko na stromě ho nekácí')
})

test('počítač: spojenec na cizí sazenici netáhne, příteli jen ochladne vztah a rod s vlastním stromem bez lovecké povahy také ne', () => {
  const { s, c } = aiGame()
  assert.ok(oakBuilt(s, c, 'oak'))
  const o = oakOf(s, 0)!
  o.known = [0, 1]
  s.players[1].met = [0]; s.players[0].met = [1]
  s.players[1].personality = 'aggressive'
  for (const [x, y] of near(s, citiesOf(s, 1)[0].x, citiesOf(s, 1)[0].y, 4)) makeUnit(s, 1, 'spearman', x, y)
  s.players[1].attitude[0] = 60
  beginTurn(s, 1); aiTurn(s, 1)
  assert.ok(!atWar(s, 1, 0), 'na přítele se netáhne')
  assert.ok(s.players[1].attitude[0] < 60, 'vztah ochladl')
  s.players[1].attitude[0] = 0
  s.players[1].pactUntil[0] = s.players[0].pactUntil[1] = s.turn + 30
  beginTurn(s, 1); aiTurn(s, 1)
  assert.ok(!atWar(s, 1, 0), 'spojenec nikdy')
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
    // Zkouška zaručuje dva; třetí si počítač mohl v předehrané partii postavit sám.
    assert.ok(slingsOf(s, 0).length >= 2, 'a aspoň dva praky')
  }
  // Rod, který si strom v předehrané partii zasadil sám, dostane dospělý strom a praky stejně.
  for (const slot of [1, 2]) {
    const s = createGame('lume', 'normal', 'oak', undefined, slot)
    assert.ok(!s.over && s.players[0].alive)
    assert.equal(oakOf(s, 0)?.stage, OAK.stages)
    assert.ok(slingsOf(s, 0).length >= 2)
  }
})

test('kácení: strom porazí jen pěší vojsko, čenich, rychlý útočník ani stroj ne', () => {
  const { s, c } = game()
  oakBuilt(s, c, 'oak')
  const o = oakOf(s, 0)!
  o.stage = 2
  const x = o.tile % s.W, y = (o.tile / s.W) | 0
  declareWar(s, 1, 0)
  for (const type of ['scout', 'horseman', 'catapult'] as const) {
    const u = makeUnit(s, 1, type, x, y)
    assert.equal(canFell(u), false, type)
    beginTurn(s, 1)
    assert.equal(o.stage, 2, `${type} strom nekácí`)
    s.units.splice(s.units.indexOf(u), 1)
  }
  const w = makeUnit(s, 1, 'spearman', x, y)
  assert.ok(canFell(w))
  beginTurn(s, 1)
  assert.equal(o.stage, 1)
})

test('Kryt pod kořeny: zásah vezme jen tři obyvatele a palisády, stavby zůstanou a malé sídlo nezanikne', () => {
  const { s, foe, sling } = armed()
  declareWar(s, 0, 1)
  foe.pop = 9
  foe.buildings = ['walls', 'monument', 'granary', 'library', 'shelter']
  assert.ok(exec(s, 0, { t: 'acorn', from: sling, x: foe.x, y: foe.y }).ok)
  assert.equal(foe.pop, 9 - OAK.shelterPop)
  assert.deepEqual(foe.buildings, ['monument', 'granary', 'library', 'shelter'])
  // Malé sídlo s krytem přežije s posledním obyvatelem.
  foe.pop = 2
  slingsOf(s, 0)[0].ready = s.turn
  assert.ok(exec(s, 0, { t: 'acorn', from: sling, x: foe.x, y: foe.y }).ok)
  assert.ok(s.cities.includes(foe), 'sídlo stojí')
  assert.equal(foe.pop, 1)
  assert.equal(s.players[0].razedCities ?? 0, 0)
})

test('skóre: každý stupeň vlastního stromu a každé sídlo srovnané se zemí se počítá', () => {
  const { s, c, foe } = game()
  const before = score(s, 0)
  oakBuilt(s, c, 'oak')
  const o = oakOf(s, 0)!
  const planted = score(s, 0)
  o.stage = OAK.stages
  assert.equal(score(s, 0) - planted, OAK.stages * OAK.scoreStage)
  assert.ok(planted <= before + 1, 'sazenice sama body nedává')
  assert.ok(oakBuilt(s, c, 'sling'))
  s.players[0].gold = 1000
  declareWar(s, 0, 1)
  foe.pop = 3
  const mid = score(s, 0)
  assert.ok(exec(s, 0, { t: 'acorn', from: slingsOf(s, 0)[0].tile, x: foe.x, y: foe.y }).ok)
  assert.equal(s.players[0].razedCities, 1)
  assert.ok(score(s, 0) >= mid + OAK.scoreRaze - 2, 'za srovnané sídlo přibudou body')
})
