// Hlasy rodů, svobodných kmenů a krysáků: každá příležitost má repliku a hlášení třetím stranám ji nesou.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { declareWar, makePeace } from '../src/game/rules.ts'
import { NATIONS, PLAYABLE } from '../src/game/data.ts'
import { STATE_KINDS } from '../src/game/states.ts'
import { JOKES, RATS, TRIBES, VOICE, ratVoice, tribeVoice, voice, type Voice } from '../src/game/voice.ts'

const KEYS: (keyof Voice)[] = ['greet', 'war', 'warOn', 'peace', 'gift', 'help', 'refuse', 'epitaph', 'embassy', 'view', 'borders', 'warNews', 'peaceNews', 'win', 'lose']
const WITH_FOE: (keyof Voice)[] = ['help', 'warNews', 'peaceNews']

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
