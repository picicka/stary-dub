import { test } from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { BUILDINGS, MARVEL, MARVEL_IDS, MARVEL_SITE, TECHS, UNITS, isMarvel, type MarvelId } from '../src/game/data.ts'
import { hasMarvel, marvelAt, marvelSiteOk, marvelSites, marvelTiles, siteAt } from '../src/game/marvel.ts'
import { score, enqueue, assignWorkers, canBuildBuilding, cityWorkable, cityYields, endPlayerTurn, foundCity, idx, itemCost, makeUnit, moveCost, neighbors, pillage, techCost, tileJobs, tileYield, tilesWithin, unitsOf, cityDefense, maxMoves } from '../src/game/rules.ts'
import { routeSlots } from '../src/game/trade.ts'
import type { City, GameState } from '../src/game/types.ts'
import { techIcons } from '../src/ui/techGain.ts'

/** Údolí: sídlo hráče 0 se všemi technologiemi a širokým územím; `c2` je sídlo soupeře. */
function game(): { s: GameState; c: City; c2: City } {
  const s = createGame('tark', 'normal', 'valley', 7, 0, [], { nations: 2, map: { barbarians: 0 } })
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  const c2 = foundCity(s, unitsOf(s, 1).find(u => u.type === 'settler')!)!
  for (const p of s.players) p.techs = Object.keys(TECHS) as typeof p.techs
  for (const [x, y] of tilesWithin(s, c.x, c.y, 2)) { const t = s.tiles[idx(s, x, y)]; if (t.owner < 0 || t.owner === 0) { t.owner = 0; t.city = c.id } }
  s.squirrelAt = 9999
  return { s, c, c2 }
}
/** Sousední pole sídla upravené tak, aby na něm div směl stát. */
function prep(s: GameState, c: City, id: MarvelId): number {
  const [x, y] = neighbors(s, c.x, c.y).find(([nx, ny]) => { const t = s.tiles[idx(s, nx, ny)]; return t.city === c.id && t.t !== 'mountain' && t.t !== 'coast' && t.t !== 'ocean' && !marvelAt(s, idx(s, nx, ny)) && !siteAt(s, idx(s, nx, ny)) })!
  const i = idx(s, x, y), t = s.tiles[i]
  t.res = null; t.special = null; t.imp = null; t.forest = false; t.t = 'grass'; t.river = 0; delete t.road
  const near = neighbors(s, x, y).map(([nx, ny]) => s.tiles[idx(s, nx, ny)]).filter(o => !(o.city === c.id && o.owner === 0 && s.cities.some(q => idx(s, q.x, q.y) === s.tiles.indexOf(o))))
  const other = near.find(o => o.owner === 0 && o.t !== 'mountain' && !s.cities.some(q => s.tiles[idx(s, q.x, q.y)] === o)) ?? near[0]
  switch (id) {
    case 'anthill': case 'mazeroot': t.forest = true; break
    case 'roots': t.forest = true; for (const o of near) o.forest = true; break
    case 'scarecrow': other.imp = 'farm'; other.owner = 0; break
    case 'machine': other.imp = 'mine'; other.owner = 0; break
    case 'beacon': near[0].t = 'coast'; break
    case 'circle': case 'burrow': case 'belfry': t.t = 'hills'; break
    case 'icecave': t.t = 'hills'; near[0].t = 'mountain'; break
    case 'owlnest': near[0].t = 'mountain'; break
    case 'dam': t.river = 1; break
    case 'mound': t.t = 'plains'; break
    case 'amber': t.road = true; break
    case 'honey': case 'vault': break
  }
  return i
}
/** Postaví div hned: zadá stavbu na pole a dodá sídlu výrobu. */
function build(s: GameState, c: City, id: MarvelId): number {
  let i = prep(s, c, id)
  if (id === 'circle') {
    // Kruh nesmí sousedit se sídlem: vezme se pole o krok dál.
    const far = tilesWithin(s, c.x, c.y, 2).map(([x, y]) => idx(s, x, y)).find(k => s.tiles[k].city === c.id && !neighbors(s, c.x, c.y).some(([nx, ny]) => idx(s, nx, ny) === k) && k !== idx(s, c.x, c.y) && s.tiles[k].t !== 'mountain' && TERRAIN_LAND(s, k) && !s.cities.some(q => Math.abs(q.x - (k % s.W)) + Math.abs(q.y - ((k / s.W) | 0)) <= 1))!
    const t = s.tiles[far]; t.t = 'hills'; t.res = null; t.special = null; t.forest = false; t.imp = null
    i = far
  }
  const r = exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id, tile: i }, front: true })
  assert.ok(r.ok, `${id}: ${r.text}`)
  c.prod = 10000
  endPlayerTurn(s, 0)
  assert.equal(marvelAt(s, i)?.id, id, `${id} stojí na svém poli`)
  c.prod = 0
  return i
}
const TERRAIN_LAND = (s: GameState, k: number): boolean => s.tiles[k].t !== 'coast' && s.tiles[k].t !== 'ocean'

test('divy: šestnáct staveb, každá má technologii, místo a popis s místem', () => {
  assert.equal(MARVEL_IDS.length, 16)
  for (const id of MARVEL_IDS) {
    assert.ok(isMarvel(id))
    assert.ok(BUILDINGS[id].tech && TECHS[BUILDINGS[id].tech!], id)
    assert.match(BUILDINGS[id].desc, / Místo: /, id)
    assert.doesNotMatch(BUILDINGS[id].desc, /jen jednou/, `${id}: popis říká, co div dělá, ne že je div`)
    assert.ok(BUILDINGS[id].desc.includes(MARVEL_SITE[id]), id)
    assert.ok(techIcons(BUILDINGS[id].tech!).includes('marvel'), `${id}: karta technologie má značku divu`)
  }
})

test('divy: každý jde postavit na vyhovujícím poli, stojí na něm a pole se neobdělává', () => {
  for (const id of MARVEL_IDS) {
    const { s, c } = game()
    const i = build(s, c, id)
    assert.ok(hasMarvel(s, 0, id), id)
    assert.ok(!c.buildings.includes(id), 'div není stavba v sídle')
    assert.ok(!cityWorkable(s, c).includes(i), `${id}: pole s divem se neobdělává`)
    assert.ok(!canBuildBuilding(s, c, id), `${id}: podruhé už nejde`)
    assert.deepEqual(tileJobs(s, i, 0), [], 'hrabáči na poli s divem nic nestaví')
  }
})

test('divy: bez technologie a bez vhodného pole stavět nejdou; pole musí patřit sídlu', () => {
  const { s, c, c2 } = game()
  s.players[0].techs = []
  assert.ok(!canBuildBuilding(s, c, 'anthill'))
  s.players[0].techs = ['forestry']
  for (const t of s.tiles) if (t.city === c.id) t.forest = false
  assert.ok(!canBuildBuilding(s, c, 'anthill'), 'bez lesa není kde')
  const i = prep(s, c, 'anthill')
  assert.ok(canBuildBuilding(s, c, 'anthill'))
  assert.ok(marvelSiteOk(s, c, 'anthill', i))
  assert.ok(!marvelSiteOk(s, c2, 'anthill', i), 'cizí pole ne')
  assert.ok(!exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'anthill', tile: idx(s, c.x, c.y) } }).ok, 'na sídle stát nesmí')
  // Bez udaného pole si sídlo vybere samo.
  assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'anthill' } }).ok)
  assert.equal(marvelSites(s)[0]?.tile, i)
  assert.ok(!cityWorkable(s, c).includes(i), 'staveniště se neobdělává')
})

test('divy: závod – kdo dostaví první, má div; soupeři se stavba zruší a výroba vrátí v žaludech', () => {
  const { s, c, c2 } = game()
  for (const [x, y] of tilesWithin(s, c2.x, c2.y, 1)) { const t = s.tiles[idx(s, x, y)]; t.owner = 1; t.city = c2.id }
  const [x2, y2] = neighbors(s, c2.x, c2.y)[0], j = idx(s, x2, y2)
  Object.assign(s.tiles[j], { t: 'grass', forest: true, res: null, special: null, imp: null })
  assert.equal(enqueue(s, c2, { kind: 'building', id: 'anthill', tile: j }), null)
  c2.prod = 77
  const gold = s.players[1].gold
  s.players[1].human = true
  build(s, c, 'anthill')
  assert.ok(s.notes.some(n => n.pid === 1 && n.img === 'b_anthill'), 'oznámení o cizím divu nese jeho ikonu')
  assert.equal(c2.build, null)
  assert.equal(c2.prod, 0)
  assert.equal(s.players[1].gold, gold + 77)
  assert.equal(siteAt(s, j), undefined)
  assert.ok(!canBuildBuilding(s, c2, 'anthill'))
})

test('divy: div patří majiteli pole, vypleněný neplatí a hrabáči ho opraví', () => {
  const { s, c } = game()
  const i = build(s, c, 'belfry')
  const base = cityDefense(s, c).total
  s.players[0].war = [1]; s.players[1].war = [0]
  const raider = makeUnit(s, 1, 'warrior', i % s.W, (i / s.W) | 0)
  raider.moves = 2
  assert.ok(pillage(s, raider))
  assert.ok(marvelAt(s, i)?.ruin)
  assert.ok(!hasMarvel(s, 0, 'belfry'))
  assert.ok(cityDefense(s, c).total < base, 'vypleněná zvonice sídla nechrání')
  assert.deepEqual(tileJobs(s, i, 0).map(j => j.job), ['repair'])
  // Pole připadne soupeři: div je jeho (pořád vypleněný).
  s.tiles[i].owner = 1
  delete marvelAt(s, i)!.ruin
  assert.ok(hasMarvel(s, 1, 'belfry'))
  assert.ok(!hasMarvel(s, 0, 'belfry'))
})

test('divy: držený div dává body do skóre a s polem přejdou k novému majiteli', () => {
  const { s, c } = game()
  const mine = score(s, 0), theirs = score(s, 1)
  const i = build(s, c, 'belfry')
  const after = score(s, 0)
  assert.ok(after >= mine + MARVEL.score - 1, `skóre ${mine} → ${after}`)
  marvelAt(s, i)!.ruin = true
  assert.equal(score(s, 0), after, 'vypleněný div body drží dál')
  s.tiles[i].owner = 1
  assert.ok(score(s, 1) >= theirs + MARVEL.score)
  assert.ok(score(s, 0) <= after - MARVEL.score)
})

test('divy: nepřítel rozboří staveniště a polovina vložené výroby propadne', () => {
  const { s, c } = game()
  const i = prep(s, c, 'honey')
  assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'building', id: 'honey', tile: i }, front: true }).ok)
  c.prod = 80
  s.players[0].war = [1]; s.players[1].war = [0]
  const raider = makeUnit(s, 1, 'warrior', i % s.W, (i / s.W) | 0)
  raider.moves = 2
  assert.ok(pillage(s, raider))
  assert.equal(c.build, null)
  assert.equal(c.prod, Math.floor(80 * (1 - MARVEL.sitePillage)))
  assert.equal(siteAt(s, i), undefined)
})

test('divy: účinky – výnosy, obrana, stezky, plavidla, kroky nepřítele, výzkum, zkušenosti', () => {
  {
    const { s, c } = game()
    const farm = cityWorkable(s, c).find(k => s.tiles[k].t === 'grass' && !s.tiles[k].forest)!
    s.tiles[farm].imp = 'farm'; s.tiles[farm].res = null
    s.turn = 20 // zima
    const cold = tileYield(s, farm, 0).food
    build(s, c, 'honey')
    s.turn = 20
    assert.equal(tileYield(s, farm, 0).food, cold + 1, 'medová klenba: záhon v zimě nemrzne')
  }
  {
    const { s, c } = game()
    const slots = routeSlots(s, 0)
    build(s, c, 'amber')
    assert.equal(routeSlots(s, 0), slots + 1)
  }
  {
    const { s, c } = game()
    const ship = makeUnit(s, 0, 'galley', c.x, c.y), mv = maxMoves(s, ship)
    build(s, c, 'beacon')
    assert.equal(maxMoves(s, ship), mv + 1)
  }
  {
    const { s, c } = game()
    const i = build(s, c, 'mazeroot')
    const foe = makeUnit(s, 1, 'warrior', c.x, c.y)
    const to = cityWorkable(s, c).find(k => k !== i && s.tiles[k].t === 'grass' && !s.tiles[k].forest && !s.tiles[k].road)!
    const peace = moveCost(s, foe, to, to)
    s.players[0].war = [1]; s.players[1].war = [0]
    assert.equal(moveCost(s, foe, to, to), peace + MARVEL.mazeStep, 'bludný kořen zdrží jen toho, kdo válčí')
  }
  {
    const { s, c } = game()
    s.players[0].techs = s.players[0].techs.filter(t => t !== 'calendar' && t !== 'empire')
    const full = techCost(s.players[0], 'calendar', s)
    build(s, c, 'roots')
    assert.equal(techCost(s.players[0], 'calendar', s), full, 'co zná jen jeden jiný rod, slevu nemá')
    for (const p of s.players) if (p.id !== 0) p.techs = [...new Set([...p.techs, 'calendar' as const])]
    const known = s.players.filter(p => p.id !== 0 && p.id !== s.players.length - 1 && p.alive).length
    if (known >= MARVEL.rootsKnown) assert.equal(techCost(s.players[0], 'calendar', s), Math.round(full * (1 - MARVEL.roots)))
  }
  {
    const { s, c } = game()
    build(s, c, 'mound')
    c.pop = 4 // bojová jednotka bere sídlu obyvatele
    assert.ok(exec(s, 0, { t: 'build', city: c.id, item: { kind: 'unit', id: 'warrior' }, front: true }).ok)
    c.prod = itemCost({ kind: 'unit', id: 'warrior' }, s.players[0], c)
    const before = new Set(s.units)
    endPlayerTurn(s, 0)
    const u = s.units.find(o => !before.has(o) && o.owner === 0 && !UNITS[o.type].civilian)!
    assert.ok(u.xp >= MARVEL.xp)
  }
  {
    const { s, c } = game()
    assignWorkers(s, c)
    const sci = cityYields(s, c).sci
    build(s, c, 'owlnest')
    assignWorkers(s, c)
    assert.ok(cityYields(s, c).sci >= sci + 4 - 2, 'soví hnízdo přidá vědu (pole pod divem mohlo ubrat nejvýš trochu)')
  }
})

test('divy: každý má kresbu na mapě (i jemnou), ikonu stavby a je tu kresba staveniště', () => {
  const frames = JSON.parse(readFileSync('public/assets/atlas.json', 'utf8')).frames
  for (const n of [...MARVEL_IDS, 'site']) { assert.ok(frames[`f_m_${n}`], `f_m_${n}`); assert.ok(frames[`h2_f_m_${n}`], `h2_f_m_${n}`) }
  for (const id of MARVEL_IDS) assert.ok(existsSync(`public/assets/ui/b_${id}.png`), `b_${id}`)
})
