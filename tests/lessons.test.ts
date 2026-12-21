import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aiRound, createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { LESSONS, lessonNow, lessonsDone } from '../src/game/lessons.ts'
import { cityYields, drainEvents, foundCity, makeUnit, unitsOf } from '../src/game/rules.ts'
import { barbId } from '../src/game/types.ts'

test('výuka: lekce jdou popořadě, splněná se zapíše a mimo výuku žádné nejsou', () => {
  const s = createGame('aur', 'easy', 'tutorial')
  assert.equal(s.players.length - 1, 2, 'hráč a jeden soused')
  assert.equal(lessonNow(s, 0)!.lesson.id, 'found')
  assert.deepEqual(lessonsDone(s, 0), [])
  foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
  assert.deepEqual(lessonsDone(s, 0).map(l => l.id), ['found'])
  assert.ok(exec(s, 0, { t: 'tip', id: 'lesson:found' }).ok)
  // Výuka zrychluje výrobu hráče; průzkum se splní jen průzkumníkem, ne strážcem na automatice.
  assert.ok(cityYields(s, s.cities[0]).prod >= 12)
  const scoutDone = () => LESSONS.find(l => l.id === 'scout')!.done(s, 0)
  unitsOf(s, 0)[0].auto = true
  assert.equal(scoutDone(), false)
  makeUnit(s, 0, 'scout', s.cities[0].x, s.cities[0].y).auto = true
  assert.equal(scoutDone(), true)
  assert.equal(lessonNow(s, 0)!.lesson.id, 'build')
  // Přeskočením všech kroků výuka skončí.
  for (const l of LESSONS) exec(s, 0, { t: 'tip', id: `lesson:${l.id}` })
  assert.equal(lessonNow(s, 0), null)
  assert.equal(lessonNow(createGame('aur', 'easy', 'pass'), 0), null)
  assert.equal(new Set(LESSONS.map(l => l.id)).size, LESSONS.length)
})

test('výuka: soused hráči válku nevyhlásí, ani když hráč 150 tahů jen stojí', () => {
  const s = createGame('aur', 'easy', 'tutorial')
  foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
  while (!s.over && s.turn <= 150) { aiRound(s); drainEvents() }
  assert.deepEqual(s.players[0].war.filter(w => w !== barbId(s)), [])
  assert.ok(s.players[0].alive)
})
