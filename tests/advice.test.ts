import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { adviseTech, buildWhy, recommendBuild, techAdvice } from '../src/game/ai.ts'
import { assignWorkers, cityYields, drainEvents, foundCity, idx, makeUnit, popCap, recommendJob, tilesWithin, unitsOf } from '../src/game/rules.ts'

function start(nation: 'aur' | 'tark' = 'tark') {
  const s = createGame(nation, 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  drainEvents()
  return { s, c, p: s.players[0] }
}

test('rádce: rada na výzkum má důvod a shoduje se s radou bez důvodu', () => {
  const { s, p } = start()
  const a = techAdvice(s, p)!
  assert.equal(a[0], adviseTech(s, p))
  assert.ok(a[1].length > 0)
  // Surovina bez vylepšení na vlastním území: důvod ji jmenuje.
  const { c } = { c: s.cities.find(o => o.owner === 0)! }
  const t = s.tiles.find((o, i) => o.owner === 0 && i !== idx(s, c.x, c.y) && !o.special && !o.res && !o.imp && o.t !== 'ocean' && o.t !== 'coast')
  assert.ok(t, 'volné vlastní pole')
  { t!.res = 'stone'; t!.forest = false; const b = techAdvice(s, p)!; assert.equal(b[0], 'mining'); assert.match(b[1], /leží bez užitku/) }
  assert.equal(techAdvice(s, p, 'war')![1], '')
})

test('rádce: strouha u stropu obyvatel a posádka mají důvod, který jde ověřit', () => {
  const { s, c } = start()
  c.pop = popCap(s, c)
  assert.match(buildWhy(s, c, { kind: 'building', id: 'aqueduct' }), /stojí na stropu obyvatel/)
  c.pop = popCap(s, c) - 1
  assert.match(buildWhy(s, c, { kind: 'building', id: 'aqueduct' }), /brzy přestane růst/)
  for (const u of [...s.units]) if (u.owner === 0 && u.x === c.x && u.y === c.y) s.units.splice(s.units.indexOf(u), 1)
  assert.equal(buildWhy(s, c, { kind: 'unit', id: 'warrior' }), 'sídlo nemá posádku')
})

test('rádce: jednotku radí jen sídlu s nejvyšší výrobou, ostatní s posádkou dostanou stavbu', () => {
  const { s, c } = start()
  const spot = tilesWithin(s, c.x, c.y, 6).find(([x, y]) => { const t = s.tiles[idx(s, x, y)]; return Math.abs(x - c.x) + Math.abs(y - c.y) >= 5 && (t.t === 'grass' || t.t === 'plains') && !t.special && t.owner < 0 })
  assert.ok(spot, 'na mapě je místo pro druhé sídlo')
  const c2 = foundCity(s, makeUnit(s, 0, 'settler', spot![0], spot![1]))!
  assert.ok(c2, 'druhé sídlo vzniklo')
  makeUnit(s, 0, 'warrior', c.x, c.y); makeUnit(s, 0, 'warrior', c2.x, c2.y)
  drainEvents()
  const recs = [c, c2].map(o => recommendBuild(s, o))
  assert.ok(recs.filter(r => r?.kind === 'unit').length <= 1, JSON.stringify(recs))
})

test('bobři: hrabáčům se na holém poli u řeky radí záhon (hráz) i bez Zavlažování', () => {
  const { s, c } = start('aur')
  s.players[0].techs.push('agriculture', 'currency')
  const [x, y] = tilesWithin(s, c.x, c.y, 1).find(([tx, ty]) => tx !== c.x || ty !== c.y)!
  const t = s.tiles[idx(s, x, y)]
  Object.assign(t, { t: 'grass', forest: false, res: null, special: null, imp: null, river: t.river || 1, owner: 0, city: c.id })
  delete c.focus
  assert.equal(recommendJob(s, idx(s, x, y), 0), 'farm')
})

test('vyvážené sídlo na stropu obyvatel dává přednost výrobě a nehladoví', () => {
  const { s, c } = start()
  for (const [x, y] of tilesWithin(s, c.x, c.y, 2)) { const t = s.tiles[idx(s, x, y)]; if (t.owner < 0) { t.owner = 0; t.city = c.id } }
  c.pop = popCap(s, c)
  assignWorkers(s, c)
  const capped = cityYields(s, c)
  c.buildings.push('aqueduct')
  assignWorkers(s, c)
  const free = cityYields(s, c)
  assert.ok(capped.prod >= free.prod, `výroba ${capped.prod} proti ${free.prod}`)
  assert.ok(capped.foodNet >= 0 || capped.foodNet >= free.foodNet)
})
