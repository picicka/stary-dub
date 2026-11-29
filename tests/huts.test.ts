import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { hexDist, neighborXY } from '../src/game/hex.ts'
import { generateScenario, placeHuts } from '../src/game/mapgen.ts'
import { HUT, drainEvents, foundCity, idx, killUnit, makeUnit, tilesWithin, unitsOf } from '../src/game/rules.ts'

test('kmenové vesnice: mapa jich má zhruba jednu na 170 polí, dál od startů a od sebe', () => {
  for (const kind of ['valley', 'islands', 'random'] as const) {
    const m = generateScenario(4242, kind, { players: 4 })
    placeHuts(m, 4242)
    const huts: [number, number][] = []
    m.tiles.forEach((t, i) => { if (t.special === 'hut') huts.push([i % m.W, (i / m.W) | 0]) })
    assert.ok(huts.length >= 3 && huts.length <= Math.round(m.W * m.H / 170), `${kind}: ${huts.length} vesnic`)
    for (const [x, y] of huts) {
      assert.ok(m.starts.every(s => hexDist(s[0], s[1], x, y) >= 4), 'ne hned u startu')
      assert.ok(huts.every(h => (h[0] === x && h[1] === y) || hexDist(h[0], h[1], x, y) >= 5), 'ne vedle jiné vesnice')
    }
    const again = generateScenario(4242, kind, { players: 4 })
    placeHuts(again, 4242)
    assert.deepEqual(again.tiles.map(t => t.special), m.tiles.map(t => t.special), 'stejný seed dá stejné vesnice')
  }
})

/** Hra s městem hráče 0, loukou kolem a vesnicí o dvě pole vedle. */
function field(seed: number) {
  const s = createGame('aur', 'normal', 'valley', seed)
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) killUnit(s, u)
  for (const t of s.tiles) if (t.special === 'hut') t.special = null
  for (const [x, y] of tilesWithin(s, c.x, c.y, 4)) { const t = s.tiles[idx(s, x, y)]; t.t = 'grass'; t.forest = false; t.res = null; t.river = 0; t.special = null }
  const [hx, hy] = neighborXY(...neighborXY(c.x, c.y, 0), 0)
  s.tiles[idx(s, hx, hy)].special = 'hut'
  s.players[0].research = 'pottery'
  drainEvents()
  return { s, c, hx, hy }
}

test('kmenové vesnice: první příchozí dostane právě jeden dar a vesnice zmizí', () => {
  const seen = new Set<string>()
  for (let seed = 1; seed <= 40; seed++) {
    const { s, c, hx, hy } = field(seed)
    const [ux, uy] = neighborXY(c.x, c.y, 0)
    const u = makeUnit(s, 0, 'warrior', ux, uy)
    u.hp = 60
    const p = s.players[0]
    const before = { gold: p.gold, culture: p.culture, progress: p.progress, food: c.food, xp: u.xp, hp: u.hp, known: p.explored.reduce((a, v) => a + (v ? 1 : 0), 0) }
    assert.equal(exec(s, 0, { t: 'move', unit: u.id, x: hx, y: hy }).ok, true)
    assert.equal(s.tiles[idx(s, hx, hy)].special, null, 'vesnice po vstupu zmizí')
    const got = [
      p.gold - before.gold === HUT.gold && 'zlato', p.culture - before.culture === HUT.culture && 'kultura', p.progress > before.progress && 'věda',
      c.food - before.food === HUT.food && 'jídlo', u.xp > before.xp && u.hp === 100 && 'výcvik',
      p.explored.reduce((a, v) => a + (v ? 1 : 0), 0) - before.known > 30 && 'mapa',
    ].filter(Boolean) as string[]
    assert.equal(got.length, 1, `seed ${seed}: právě jeden dar, vyšlo ${JSON.stringify(got)}`)
    assert.ok(s.notes.some(n => n.pid === 0 && n.text.startsWith('Kmenová vesnice')), 'hráč dostane zprávu')
    seen.add(got[0])
  }
  assert.equal(seen.size, 6, `za 40 pokusů padnou všechny druhy darů, padlo ${[...seen].join(', ')}`)
})

test('kmenové vesnice: barbary neobdaruje a civilní jednotka nedostane výcvik', () => {
  const { s, c, hx, hy } = field(7)
  const barb = s.players.length - 1
  makeUnit(s, barb, 'warrior', hx, hy)
  assert.equal(s.tiles[idx(s, hx, hy)].special, 'hut', 'barbar na poli vesnici nevybere')
  for (const u of [...s.units]) killUnit(s, u)
  for (let seed = 1; seed <= 25; seed++) {
    const f = field(seed)
    const [ux, uy] = neighborXY(f.c.x, f.c.y, 0)
    const w = makeUnit(f.s, 0, 'worker', ux, uy)
    exec(f.s, 0, { t: 'move', unit: w.id, x: f.hx, y: f.hy })
    assert.ok(!f.s.notes.some(n => n.text.includes('vycvičili')), 'dělníci se necvičí')
  }
  void c
})
