import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hexDist } from '../src/game/hex.ts'
import { createGame, endTurn } from '../src/game/state.ts'
import { autoUnits } from '../src/game/ai.ts'
import { drainEvents, foundCity, idx, recommendJob, isWater, makeUnit, maxMoves, neighbors, tilesWithin, unitsOf, updateVisibility } from '../src/game/rules.ts'
import { TERRAIN } from '../src/game/data.ts'
import { barbId, type GameState } from '../src/game/types.ts'

const land = (s: GameState, x: number, y: number) => { const t = s.tiles[idx(s, x, y)]; return TERRAIN[t.t].passable && !isWater(t) && !t.special }

/** Hra s městem hráče a barbarským válečníkem; vrací i dvojici polí: dělník ve vzdálenosti 2 od města a nepřítel za ním. */
function setup() {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  // Rody začínají bez znalostí; hrabáč potřebuje aspoň záhony.
  s.players[0].techs.push('agriculture')
  // Ostatní jednotky hráče pryč, ať nic nekryje a nepřekáží.
  s.units = s.units.filter(u => u.owner !== 0)
  let spot: [number, number, number, number] | null = null
  for (const [x, y] of tilesWithin(s, c.x, c.y, 2)) {
    if (spot || hexDist(x, y, c.x, c.y) !== 2 || !land(s, x, y)) continue
    const back = neighbors(s, x, y).find(([a, b]) => hexDist(a, b, c.x, c.y) === 3 && land(s, a, b))
    if (back) spot = [x, y, back[0], back[1]]
  }
  assert.ok(spot, 'najde se pole pro dělníka i nepřítele')
  return { s, c, spot }
}

test('automatický dělník ustoupí od sousedního nepřítele a nezůstane mu na dosah', () => {
  const { s, spot } = setup()
  const [wx, wy, ex, ey] = spot
  const w = makeUnit(s, 0, 'worker', wx, wy)
  w.auto = true
  const foe = makeUnit(s, barbId(s), 'warrior', ex, ey)
  updateVisibility(s, 0)
  autoUnits(s, 0); drainEvents()
  assert.ok(hexDist(w.x, w.y, foe.x, foe.y) > 1, 'dělník od nepřítele odešel')
  assert.equal(w.work, null, 'vedle nepřítele nezačal pracovat')
  assert.equal(w.goto, null)
})

test('automatický dělník z města nevyrazí pracovat na pole, kam nepřítel příští tah dosáhne', () => {
  const { s, c, spot } = setup()
  const [, , ex, ey] = spot
  const w = makeUnit(s, 0, 'worker', c.x, c.y)
  w.auto = true
  const foe = makeUnit(s, barbId(s), 'warrior', ex, ey)
  updateVisibility(s, 0)
  // Hráč nepřítele vidí (automatika počítá jen s nepřáteli na dohled).
  s.players[0].visible[idx(s, ex, ey)] = 1
  for (let k = 0; k < 3; k++) {
    w.moves = maxMoves(s, w)
    autoUnits(s, 0); drainEvents()
    const inCity = w.x === c.x && w.y === c.y
    assert.ok(inCity || hexDist(w.x, w.y, foe.x, foe.y) > maxMoves(s, foe) + 1, `tah ${k}: dělník stojí mimo dosah nepřítele`)
  }
})

test('dělník kryty vlastním vojskem na tomtéž poli dál pracuje', () => {
  const { s, spot } = setup()
  const [wx, wy, ex, ey] = spot
  const w = makeUnit(s, 0, 'worker', wx, wy)
  makeUnit(s, 0, 'spearman', wx, wy)
  w.auto = true
  makeUnit(s, barbId(s), 'warrior', ex, ey)
  updateVisibility(s, 0)
  autoUnits(s, 0); drainEvents()
  assert.deepEqual([w.x, w.y], [wx, wy], 'dělník neutekl')
})

test('bez nepřítele automatický dělník normálně pracuje', () => {
  const { s, c } = setup()
  const w = makeUnit(s, 0, 'worker', c.x, c.y)
  w.auto = true
  updateVisibility(s, 0)
  let worked = false
  for (let k = 0; k < 4 && !worked; k++) { w.moves = maxMoves(s, w); autoUnits(s, 0); drainEvents(); worked = !!w.work }
  assert.ok(worked, 'dělník začal pracovat')
})

test('automatický dělník nejdřív dodělá rozdělanou práci, než začne jinde novou', () => {
  const pick = (s: GameState, c: { x: number, y: number }) => tilesWithin(s, c.x, c.y, 2).map(([x, y]) => idx(s, x, y)).filter(i => !s.tiles[i].res && recommendJob(s, i, 0) && recommendJob(s, i, 0) !== 'repair')
  // Kam by šel bez rozdělané práce.
  const a = setup()
  const wa = makeUnit(a.s, 0, 'worker', a.c.x, a.c.y)
  wa.auto = true
  for (let k = 0; k < 4 && !wa.work; k++) endTurn(a.s)
  assert.ok(wa.work, 'bez rozdělané práce si najde pole sám')
  const first = idx(a.s, wa.x, wa.y)
  // Stejná hra, ale na jiném poli zbývá z dřívějška poslední tah práce.
  const { s, c } = setup()
  const i = pick(s, c).find(j => j !== first)!
  assert.ok(i >= 0, 'najde se jiné pole k vylepšení')
  const t = s.tiles[i], job = recommendJob(s, i, 0)!
  t.job = job; t.jobLeft = 1
  const w = makeUnit(s, 0, 'worker', c.x, c.y)
  w.auto = true
  for (let k = 0; k < 4 && !t.imp && t.forest === a.s.tiles[i].forest; k++) endTurn(s)
  assert.ok(t.imp === job || (job === 'clear' && !t.forest), 'rozdělaná práce je do čtyř tahů hotová')
  assert.equal(t.jobLeft, undefined)
})

test('rozdělaná stezka na poli s hotovým vylepšením: automatika ji dodělá', () => {
  const { s, c, spot } = setup()
  s.players[0].techs.push('wheel')
  const i = idx(s, spot[0], spot[1]), t = s.tiles[i]
  t.forest = false; t.t = 'hills'; t.res = null; t.imp = 'mine'; t.owner = 0; t.city = c.id
  assert.equal(recommendJob(s, i, 0), null, 'hotové pole bez rozdělané práce automatiku nezajímá')
  t.job = 'road'; t.jobLeft = 3
  assert.equal(recommendJob(s, i, 0), 'road')
  const w = makeUnit(s, 0, 'worker', c.x, c.y)
  w.auto = true
  for (let k = 0; k < 8 && !t.road; k++) endTurn(s)
  assert.ok(t.road, 'stezka je hotová')
  assert.equal(t.job, undefined)
  assert.equal(t.imp, 'mine', 'lom zůstal stát')
})
