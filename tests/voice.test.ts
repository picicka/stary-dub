// Hlasy rodů, svobodných kmenů a krysáků: každá příležitost má repliku a hlášení třetím stranám ji nesou.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { attack, declareWar, drainEvents, foundCity, idx, isWater, makePeace, makeUnit, neighbors, openEmbassy, unitsAt, unitsOf, updateVisibility } from '../src/game/rules.ts'
import { NATIONS, PLAYABLE, UNITS } from '../src/game/data.ts'
import { STATE_KINDS } from '../src/game/states.ts'
import { JOKES, RATS, TRIBES, VERMIN, VOICE, ratVoice, tribeVoice, verminVoice, voice, voiceNews, type Voice } from '../src/game/voice.ts'

const KEYS: (keyof Voice)[] = ['greet', 'war', 'warOn', 'peace', 'gift', 'help', 'refuse', 'epitaph', 'embassy', 'view', 'borders', 'warNews', 'peaceNews', 'markNews', 'vassalNews', 'freeNews', 'take', 'win', 'lose']
const WITH_FOE: (keyof Voice)[] = ['help', 'warNews', 'peaceNews', 'markNews', 'vassalNews', 'freeNews']

test('každý hratelný rod má repliku pro každou příležitost a vtipnou obměnu všude kromě epitafu a konce hry', () => {
  for (const n of PLAYABLE) {
    for (const k of KEYS) {
      const line = VOICE[n]?.[k] ?? ''
      assert.ok(line.length > 8, `${n}.${k} chybí`)
      assert.equal(line.includes('{foe}'), WITH_FOE.includes(k), `${n}.${k}: jméno soupeře`)
      const joke = JOKES[n]?.[k]
      if (k === 'epitaph' || k === 'win' || k === 'lose') { assert.equal(joke, undefined, `${n}.${k} má zůstat vážné`); continue }
      assert.ok(joke && joke !== line, `${n}.${k} nemá obměnu`)
      assert.equal(joke.includes('{foe}'), WITH_FOE.includes(k), `${n}.${k}: jméno soupeře v obměně`)
    }
  }
  // Nabídky znějí u každého rodu jinak.
  for (const k of ['embassy', 'view', 'borders'] as const) assert.equal(new Set(PLAYABLE.map(n => voice(n, k))).size, PLAYABLE.length)
  // Každý třetí seed dá obměnu, stejný seed stejnou repliku.
  assert.equal(voice('morv', 'borders', '', 3), JOKES.morv!.borders)
  assert.equal(voice('morv', 'borders', '', 4), VOICE.morv!.borders)
})

test('svobodné kmeny mluví podle zaměření a krysáci mají ke každé příležitosti víc replik', () => {
  const lines = new Set<string>()
  for (const kind of Object.keys(STATE_KINDS) as (keyof typeof TRIBES)[]) {
    for (const k of ['greet', 'friend', 'ally', 'foe', 'lord', 'thanks', 'revolt'] as const) {
      const line = tribeVoice(kind, k)
      assert.ok(line.length > 8, `${kind}.${k} chybí`)
      lines.add(line)
    }
  }
  assert.equal(lines.size, 35, 'žádná replika kmenů se neopakuje')
  for (const k of Object.keys(RATS) as (keyof typeof RATS)[]) {
    assert.ok(RATS[k].length >= 3)
    assert.equal(new Set([0, 1, 2, 3, 4, 5].map(i => ratVoice(k, i))).size, RATS[k].length, `${k}: zazní všechny`)
    assert.equal(ratVoice(k, 7), ratVoice(k, 7))
  }
})

test('válku a mír mezi cizími rody doprovodí třetím stranám slova toho, kdo je vyhlásil', () => {
  const s = createGame('thal', 'normal', 'valley', 3, 0, [], { nations: 4 })
  const a = s.players[1], b = s.players[2]
  s.notes = []
  declareWar(s, 1, 2)
  const war = s.notes.find(n => n.pid === 0 && n.kind === 'war')!.text
  assert.ok(war.startsWith(`${NATIONS[a.nation].name} vyhlásili válku rodu ${NATIONS[b.nation].name}. ${NATIONS[a.nation].leader}: „`), war)
  assert.ok(war.includes(voice(a.nation, 'warNews', '', s.turn + 1).replace('{foe}', NATIONS[b.nation].name)), war)
  assert.ok(!war.includes('{foe}'))
  s.notes = []
  makePeace(s, 1, 2)
  const peace = s.notes.find(n => n.pid === 0)!.text
  assert.ok(peace.includes(voice(a.nation, 'peaceNews', '', s.turn + 1).replace('{foe}', NATIONS[b.nation].name)), peace)
  // Napadený hráč dál slyší repliku určenou jemu, ne tu pro ostatní.
  s.notes = []
  declareWar(s, 1, 0)
  const mine = s.notes.find(n => n.pid === 0 && n.kind === 'war')!.text
  assert.ok(mine.includes(voice(a.nation, 'war', '', s.turn + 1)), mine)
})

test('značku mezi cizími rody a podrobení či osvobození kmene doprovodí slova rodu se jménem druhé strany', () => {
  const s = createGame('thal', 'normal', 'valley', 3, 0, [], { nations: 4 })
  const a = s.players[1], b = s.players[2]
  a.gold = b.gold = 500
  s.notes = []
  openEmbassy(s, 1, 2)
  const mark = s.notes.find(n => n.pid === 0)!.text
  assert.ok(mark.includes(`${NATIONS[a.nation].leader}: „${voice(a.nation, 'markNews', '', s.turn + 1).replace('{foe}', NATIONS[b.nation].name)}“`), mark)
  // Hráč, který je sám stranou, slyší jen věcné hlášení o své značce.
  s.players[0].gold = 500; s.notes = []
  openEmbassy(s, 0, 2)
  assert.ok(!s.notes.find(n => n.pid === 0)!.text.includes('„'))
  for (const n of PLAYABLE) for (const k of ['vassalNews', 'freeNews'] as const) {
    const line = voiceNews(n, NATIONS[n].leader, k, 'Hryzov', 4)
    assert.ok(line.startsWith(` ${NATIONS[n].leader}: „`) && line.includes('Hryzov') && !line.includes('{foe}'), line)
  }
  assert.equal(voiceNews('barb', 'Krysák', 'freeNews', 'Hryzov', 4), '', 'krysáci tu hlas nemají')
})

test('havěť mluví: veverka, labuť i morské prasátko z labutě mají ke každé příležitosti aspoň tři různé repliky', () => {
  const all = new Set<string>()
  for (const k of Object.keys(VERMIN) as (keyof typeof VERMIN)[]) {
    assert.ok(VERMIN[k].length >= 3, k)
    assert.equal(new Set([0, 1, 2].map(i => verminVoice(k, i))).size, 3, `${k}: zazní všechny`)
    assert.equal(verminVoice(k, 8), verminVoice(k, 8))
    for (const l of VERMIN[k]) all.add(l)
  }
  assert.equal(all.size, Object.values(VERMIN).flat().length, 'žádná replika havěti se neopakuje')
})

test('hráč, kterému rod dobyl sídlo, dostane okno s dobyvatelem; rod má pro to repliku', () => {
  const s = createGame('thal', 'normal', 'valley', 3, 0, [], { nations: 3 })
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) if (u.owner === 0) s.units.splice(s.units.indexOf(u), 1)
  makeUnit(s, 0, 'settler', c.x, c.y) // ať hráč pádem sídla nekončí
  declareWar(s, 1, 0)
  s.popups = []
  const [x, y] = neighbors(s, c.x, c.y).find(n => !isWater(s.tiles[idx(s, n[0], n[1])]) && s.tiles[idx(s, n[0], n[1])].t !== 'mountain' && !unitsAt(s, n[0], n[1]).length)!
  const a = makeUnit(s, 1, 'warrior', x, y)
  updateVisibility(s, 1)
  for (let k = 0; k < 80 && c.owner === 0; k++) { a.moves = UNITS.warrior.move; a.attacked = false; a.hp = 100; attack(s, a, c.x, c.y) }
  drainEvents()
  assert.equal(c.owner, 1, 'sídlo padlo')
  assert.deepEqual(s.popups.filter(p => p.fall).map(p => [p.pid, p.fall!.by, p.fall!.city, p.text]), [[0, 1, c.id, c.name]])
  assert.ok(voice(s.players[1].nation, 'take').length > 8)
})
