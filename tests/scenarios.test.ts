import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SCENARIOS, SCENARIO_IDS, TERRAIN, THRONE_NAME, THRONE_REFILL } from '../src/game/data.ts'
import { neighborXY, hexDist } from '../src/game/hex.ts'
import { generateScenario, handSeed, mapSize, tierOf, type Scenario } from '../src/game/mapgen.ts'
import { aiRound, createGame } from '../src/game/state.ts'
import { WONDER_TURNS, canBuildBuilding, checkVictory, citiesOf, cityStrength, cityTotal, drainEvents, foundCity, throneGuards, unitsAt, unitsOf, wonderLeft } from '../src/game/rules.ts'
import { barbId } from '../src/game/types.ts'

/** Pole dosažitelná po souši (bez hor a vody) z daného místa. */
function reach(sc: Scenario, from: [number, number]): Set<number> {
  const seen = new Set<number>([from[1] * sc.W + from[0]])
  const stack = [from[1] * sc.W + from[0]]
  while (stack.length) {
    const i = stack.pop()!
    for (let d = 0; d < 6; d++) {
      const [x, y] = neighborXY(i % sc.W, (i / sc.W) | 0, d)
      if (x < 0 || y < 0 || x >= sc.W || y >= sc.H) continue
      const n = y * sc.W + x
      if (!seen.has(n) && TERRAIN[sc.tiles[n].t].passable) { seen.add(n); stack.push(n) }
    }
  }
  return seen
}

test('scénáře: každý má popis a ruční scénáře se staví pro každou svou velikost', () => {
  assert.deepEqual([...SCENARIO_IDS].sort(), ['islands', 'oak', 'pass', 'random', 'river', 'throne', 'tutorial', 'valley'])
  for (const id of SCENARIO_IDS) {
    assert.ok(SCENARIOS[id].name && SCENARIOS[id].desc && SCENARIOS[id].intro, id)
    if (id === 'random') continue
    for (const players of SCENARIOS[id].nations ? [SCENARIOS[id].nations!] : [3, 5, 8]) {
      const sc = generateScenario(handSeed(id, tierOf(players)), id, { players })
      assert.deepEqual(mapSize(id, { players }), { W: sc.W, H: sc.H }, `${id} ${players}: rozměry`)
      assert.ok(sc.starts.length >= players, `${id} ${players}: dost startů`)
      // Stejný kód dá stejnou mapu.
      assert.deepEqual(generateScenario(handSeed(id, tierOf(players)), id, { players }).tiles, sc.tiles)
    }
  }
})

test('Souboj v průsmyku: dva starty, hřeben mezi nimi a průchod po souši', () => {
  const sc = generateScenario(handSeed('pass', 0), 'pass', { players: 2 })
  assert.equal(sc.starts.length, 2)
  const [a, b] = sc.starts
  assert.ok(reach(sc, a).has(b[1] * sc.W + b[0]), 'starty jsou spojené po souši')
  // Mezi údolími stojí hory: ve středním pruhu mapy jich je aspoň osm a přímá čára mezi starty nevede jen rovinou.
  let mountains = 0
  for (let y = 0; y < sc.H; y++) for (let x = 13; x <= 18; x++) if (sc.tiles[y * sc.W + x].t === 'mountain') mountains++
  assert.ok(mountains >= 8, `hřeben má ${mountains} horských polí`)
  // Trosky leží uprostřed, stejně daleko od obou.
  assert.ok(Math.abs(hexDist(a[0], a[1], sc.ruins[0], sc.ruins[1]) - hexDist(b[0], b[1], sc.ruins[0], sc.ruins[1])) <= 1)
  assert.equal(sc.tiles[sc.ruins[1] * sc.W + sc.ruins[0]].special, 'ruins')
  // Obě údolí jsou zhruba stejně velká: úrodných polí do čtyř polí od startu se neliší o víc než čtvrtinu.
  const good = (s: [number, number]) => sc.tiles.filter((t, i) => (t.t === 'grass' || t.t === 'plains') && hexDist(s[0], s[1], i % sc.W, (i / sc.W) | 0) <= 4).length
  assert.ok(Math.min(good(a), good(b)) / Math.max(good(a), good(b)) >= 0.75, `úrodná pole ${good(a)} a ${good(b)}`)
})

test('Souboj v průsmyku: hra je vždy pro dva rody a trvá sto tahů', () => {
  const s = createGame('khar', 'normal', 'pass')
  assert.equal(s.players.length - 1, 2)
  assert.equal(s.maxTurns, 100)
  assert.equal(createGame('khar', 'normal', 'pass', undefined, 0, [], { nations: 6 }).players.length - 1, 2, 'nastavení počtu rodů scénář přebije')
  assert.equal(createGame('khar', 'normal', 'pass', undefined, 0, [], { maxTurns: 160 }).maxTurns, 160, 'délku si hráč změnit může')
  assert.throws(() => createGame('khar', 'normal', 'pass', undefined, 0, ['aur', 'thal']))
})

test('Velká řeka: řeka protéká celou mapou, úrodná je jen niva a všechny starty leží u ní', () => {
  for (const players of [3, 5, 8]) {
    const sc = generateScenario(handSeed('river', tierOf(players)), 'river', { players })
    const land = sc.tiles.filter(t => TERRAIN[t.t].land)
    const desert = land.filter(t => t.t === 'desert').length
    assert.ok(desert / land.length > 0.4, `${players}: pouště je ${Math.round(100 * desert / land.length)} %`)
    // Řeka: pole s říčním břehem pokrývají skoro celou šířku mapy.
    const xs = sc.tiles.map((t, i) => (t.river ? i % sc.W : -1)).filter(x => x >= 0)
    assert.ok(Math.max(...xs) - Math.min(...xs) > sc.W * 0.7, `${players}: řeka sahá od ${Math.min(...xs)} do ${Math.max(...xs)} z ${sc.W}`)
    // Tráva a pláně jsou jen blízko řeky: skoro žádné zelené pole není dál než čtyři pole od říčního břehu.
    const riverAt = sc.tiles.map((t, i) => (t.river ? [i % sc.W, (i / sc.W) | 0] : null)).filter((p): p is number[] => !!p)
    const far = sc.tiles.filter((t, i) => t.t === 'grass' && !riverAt.some(r => hexDist(r[0], r[1], i % sc.W, (i / sc.W) | 0) <= 4)).length
    assert.ok(far <= 6, `${players}: ${far} travnatých polí daleko od řeky`)
    for (const [x, y] of sc.starts) {
      assert.ok(riverAt.some(r => hexDist(r[0], r[1], x, y) <= 4), `${players}: start ${x},${y} je u řeky`)
      assert.ok(reach(sc, sc.starts[0]).has(y * sc.W + x), `${players}: start ${x},${y} je spojený s ostatními`)
    }
    // Starty nejsou natěsnané.
    for (let i = 0; i < sc.starts.length; i++) for (let j = i + 1; j < sc.starts.length; j++) assert.ok(hexDist(sc.starts[i][0], sc.starts[i][1], sc.starts[j][0], sc.starts[j][1]) >= 8, `${players}: starty ${i} a ${j}`)
  }
})

test('Dubová tvrz: uprostřed stojí opevněné město strážců se Velkým sněmem a posádkou', () => {
  const s = createGame('aur', 'normal', 'throne')
  const barb = barbId(s)
  const c = s.cities.find(o => o.throne)!
  assert.ok(c, 'trůnní město existuje')
  assert.equal(c.owner, barb)
  assert.equal(c.name, THRONE_NAME)
  assert.ok(c.buildings.includes('wonder') && c.buildings.includes('walls') && c.buildings.includes('bastion'))
  assert.equal(c.seat, -1, 'není sídelním městem žádného rodu')
  assert.equal(s.mission.wonderBy, barb)
  assert.equal(cityTotal(c), 400, '200 životů a 200 bodů palisád s baštami')
  assert.ok(unitsAt(s, c.x, c.y).some(u => u.owner === barb), 've městě je posádka')
  assert.ok(unitsOf(s, barb).filter(u => hexDist(u.x, u.y, c.x, c.y) <= 1).length >= 3, 'kolem města stojí stráže')
  assert.ok(!s.tiles.some(t => t.special === 'ruins'), 'trosky tu nejsou')
  // Raný útok nemá šanci: město je mnohem silnější než rváč.
  assert.ok(cityStrength(s, c) > 20)
})

test('Dubová tvrz: strážci nevítězí, vlastní sněm postavit nejde a posádka se doplňuje', () => {
  const s = createGame('aur', 'normal', 'throne')
  const barb = barbId(s)
  const c = s.cities.find(o => o.throne)!
  assert.equal(wonderLeft(s), null, 'dokud město drží strážci, odpočet neběží')
  s.turn = 60
  checkVictory(s)
  assert.equal(s.over, null)
  const mine = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  s.players[0].techs.push('calendar')
  assert.ok(!canBuildBuilding(s, mine, 'wonder'), 'Velký sněm tu už stojí')
  // Pobitá stráž se při doplnění vrátí.
  s.units = s.units.filter(u => u.owner !== barb || hexDist(u.x, u.y, c.x, c.y) > 1)
  throneGuards(s)
  assert.ok(unitsOf(s, barb).filter(u => hexDist(u.x, u.y, c.x, c.y) <= 1).length >= 3)
  assert.ok(THRONE_REFILL > 0)
})

test('Dubová tvrz: kdo město dobude a udrží, vyhrává; ztratí-li ho, odpočet začne novému pánu', () => {
  const s = createGame('aur', 'normal', 'throne')
  const c = s.cities.find(o => o.throne)!
  s.turn = 80
  c.owner = 1
  checkVictory(s)
  assert.equal(s.mission.wonderBy, 1)
  assert.equal(wonderLeft(s), WONDER_TURNS)
  assert.ok(s.popups.some(p => p.pid === 0 && p.wonder?.by === 1), 'hráč dostane okno, že město padlo')
  s.turn += 5
  c.owner = 0
  checkVictory(s)
  assert.equal(s.mission.wonderBy, 0)
  assert.equal(wonderLeft(s), WONDER_TURNS, 'odpočet běží od začátku')
  s.turn += WONDER_TURNS
  checkVictory(s)
  assert.ok(s.over && s.over.winner === 0 && s.over.how === 'wonder')
})

test('nové scénáře: počítač odehraje čtyřicet tahů bez chyby a každý rod založí město', () => {
  for (const [scen, nations] of [['pass', 2], ['river', 5], ['throne', 3]] as const) {
    const s = createGame('lume', 'normal', scen, undefined, 0, [], { nations })
    for (const p of s.players) p.human = false
    while (!s.over && s.turn <= 40) { aiRound(s); drainEvents() }
    for (let pid = 0; pid < barbId(s); pid++) assert.ok(citiesOf(s, pid).length >= 1, `${scen}: rod ${pid} má město`)
    if (scen === 'throne') assert.equal(s.cities.find(o => o.throne)!.owner, barbId(s), 'trůnní město za čtyřicet tahů nepadne')
  }
})
