import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { barbId, type GameState, type City } from '../src/game/types.ts'
import { UNITS } from '../src/game/data.ts'
import {
  attack, cityDefense, cityShoot, cityStrength, cityTargets, cityWalls, citiesOf, foundCity, grantTech, idx, makeUnit, militaryAt, moveUnit, previewAttack,
  swapBlock, towerAt, neighbors, unitsOf, upgradeTarget, wallMax, escortBlock, GARRISON_SHARE,
} from '../src/game/rules.ts'

/** Dva národy ve válce, město národa 1 bez jednotek a seznam suchých polí hned kolem něj. */
function siege(): { s: GameState; c: City; ring: [number, number][] } {
  const s = createGame('aur', 'normal', 'valley', 7, 0, [], { nations: 2 })
  for (const pid of [0, 1]) foundCity(s, unitsOf(s, pid).find(u => u.type === 'settler')!)
  const c = citiesOf(s, 1)[0]
  s.players[0].war.push(1); s.players[1].war.push(0)
  for (const u of s.units.slice()) if (u.owner === 1 || u.owner === 0) s.units.splice(s.units.indexOf(u), 1)
  s.players[0].visible[idx(s, c.x, c.y)] = 1
  const ring: [number, number][] = []
  for (let y = c.y - 1; y <= c.y + 1; y++) for (let x = c.x - 1; x <= c.x + 1; x++) {
    if (x === c.x && y === c.y) continue
    const probe = makeUnit(s, 0, 'warrior', x, y)
    if (previewAttack(s, probe, c.x, c.y)) ring.push([x, y])
    s.units.splice(s.units.indexOf(probe), 1)
  }
  assert.ok(ring.length >= 3, 'kolem města je dost polí')
  return { s, c, ring }
}

test('beranidlo a věž stojí na jednom poli s bojovou jednotkou, dva stroje ani dvě bojové ne', () => {
  const { s, ring } = siege()
  const [a, b] = ring
  const w = makeUnit(s, 0, 'warrior', a[0], a[1])
  const ram = makeUnit(s, 0, 'ram', b[0], b[1])
  ram.moves = 2
  assert.ok(moveUnit(s, ram, a[0], a[1]), 'beranidlo vjede k válečníkovi')
  assert.equal(ram.x, a[0]); assert.equal(ram.y, a[1])
  assert.equal(militaryAt(s, a[0], a[1]), w, 'na poli se počítá bojová jednotka, ne stroj')
  // Druhý stroj ani druhá bojová jednotka se na pole nevejdou.
  const tower = makeUnit(s, 0, 'tower', b[0], b[1]); tower.moves = 2
  moveUnit(s, tower, a[0], a[1])
  assert.notDeepEqual([tower.x, tower.y], a, 'dva stroje na jednom poli ne')
  const w2 = makeUnit(s, 0, 'warrior', ring[2][0], ring[2][1]); w2.moves = 2
  moveUnit(s, w2, a[0], a[1])
  assert.notDeepEqual([w2.x, w2.y], a, 'dvě bojové jednotky na jednom poli ne')
  // Válečník a beranidlo na jednom poli si nemají co prohazovat, se strojem vedle ano.
  assert.ok(swapBlock(s, w, ram))
  // Bojová jednotka smí stroj doprovázet.
  const t2 = makeUnit(s, 0, 'tower', w2.x, w2.y)
  assert.equal(escortBlock(s, w2, t2), null)
  assert.ok(escortBlock(s, w2, w), 'bojovou jednotku doprovázet nejde')
})

test('hradby nemíří na stroj krytý pěchotou; osamělý stroj je terčem', () => {
  const { s, c, ring } = siege()
  const [a, b] = ring
  makeUnit(s, 0, 'warrior', a[0], a[1])
  const covered = makeUnit(s, 0, 'ram', a[0], a[1])
  assert.ok(!cityTargets(s, c).includes(covered), 'krytý stroj není v dostřelu')
  const lone = makeUnit(s, 0, 'ram', b[0], b[1])
  assert.ok(cityTargets(s, c).includes(lone), 'osamělý stroj ano')
  for (let i = 0; i < 4; i++) { c.fired = false; cityShoot(s, c, covered) }
  assert.ok(s.units.includes(covered), 'krytý stroj přežije palbu z hradeb')
})

test('obléhací věž: jednotka na jejím poli přeleze hradby a bije rovnou do obránců', () => {
  const { s, c, ring } = siege()
  c.buildings.push('walls', 'bastion')
  c.pop = 6
  const [a] = ring
  const w = makeUnit(s, 0, 'manatarms', a[0], a[1])
  const plain = previewAttack(s, w, c.x, c.y)!
  assert.ok((plain.dmgWall ?? 0) > 0 && plain.dmgDef === 0, `bez věže bere ránu hradba (${plain.dmgWall} / ${plain.dmgDef})`)
  makeUnit(s, 0, 'tower', a[0], a[1])
  assert.ok(towerAt(s, w, c))
  const over = previewAttack(s, w, c.x, c.y)!
  assert.ok(over.over)
  assert.equal(over.dmgWall, 0, 'hradby zůstanou stát')
  assert.ok(over.dmgDef > (plain.dmgWall ?? 0), `rána z věže jde do obránců a je silnější (${over.dmgDef})`)
  assert.ok(over.dmgAtt < plain.dmgAtt, 'věž kryje proti odvetě')
  assert.ok(cityStrength(s, c, true) < cityStrength(s, c), 'hradby a bašty obranu nezvýší')
  // Město padne, i když hradby ještě stojí.
  c.hp = 1
  const walls = cityWalls(c)
  w.moves = 2; w.attacked = false
  assert.ok(attack(s, w, c.x, c.y))
  assert.equal(c.owner, 0, 'město dobyto přes hradby')
  assert.equal(walls, wallMax(c))
  // Střelec na poli s věží hradby nepřelézá.
  const { s: s2, c: c2, ring: r2 } = siege()
  c2.buildings.push('walls')
  const bow = makeUnit(s2, 0, 'archer', r2[0][0], r2[0][1])
  makeUnit(s2, 0, 'tower', r2[0][0], r2[0][1])
  assert.equal(towerAt(s2, bow, c2), false)
})

test('padne-li jednotka, která stroj kryla, vítěz zblízka stroj ukořistí; barbaři ho rozbijí', () => {
  for (const barb of [false, true]) {
    const { s, ring } = siege()
    const [a] = ring
    // Obránce s beranidlem stojí na poli a, útočník vedle něj.
    const { c } = { c: citiesOf(s, 1)[0] }
    const free = neighbors(s, a[0], a[1]).find(([x, y]) => !(x === c.x && y === c.y) && !s.cities.some(o => o.x === x && o.y === y))!
    const def = makeUnit(s, 0, 'warrior', a[0], a[1])
    const ram = makeUnit(s, 0, 'ram', a[0], a[1])
    def.hp = 1
    const who = barb ? barbId(s) : 1
    const t = s.tiles[idx(s, free[0], free[1])]
    t.t = 'grass'; t.forest = false
    const foe = makeUnit(s, who, 'manatarms', free[0], free[1])
    assert.ok(previewAttack(s, foe, a[0], a[1]), 'útok na obránce jde')
    assert.equal(previewAttack(s, foe, a[0], a[1])!.target, def, 'cílem je obránce, ne stroj')
    assert.ok(attack(s, foe, a[0], a[1]))
    assert.ok(!s.units.includes(def))
    if (barb) assert.ok(!s.units.includes(ram), 'barbaři stroj rozbijí')
    else { assert.ok(s.units.includes(ram)); assert.equal(ram.owner, 1, 'stroj ukořistěn'); assert.equal(foe.x, a[0]) }
  }
})

test('beranidlo se přezbrojí na věž; rozpis obrany města odpovídá síle a ukazuje posádku', () => {
  const { s, c, ring } = siege()
  const ram = makeUnit(s, 0, 'ram', ring[0][0], ring[0][1])
  assert.equal(upgradeTarget(s, ram), null)
  grantTech(s, s.players[0], 'engineering')
  assert.equal(upgradeTarget(s, ram), 'tower')
  assert.equal(UNITS.tower.tech, 'engineering')
  c.buildings.push('walls')
  const g = makeUnit(s, 1, 'spearman', c.x, c.y)
  const d = cityDefense(s, c)
  assert.ok(Math.abs(d.total - cityStrength(s, c)) < 1e-9)
  assert.equal(d.garrison, g)
  assert.ok(d.parts.some(p => p.add === UNITS.spearman.str * GARRISON_SHARE && p.label.includes(UNITS.spearman.name)))
  assert.ok(d.parts.some(p => p.mul === 1.4))
  // Stroj ve městě posádkou není.
  s.units.splice(s.units.indexOf(g), 1)
  makeUnit(s, 1, 'ram', c.x, c.y)
  assert.equal(cityDefense(s, c).garrison, null)
})
