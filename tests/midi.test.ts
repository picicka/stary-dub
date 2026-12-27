// Vývoz a dovoz MIDI v notovém editoru: skladba se po cestě tam a zpět nezmění a mapy nástrojů pokrývají knihovnu zvuků.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drumKit, instruments } from '../src/audio.ts'
import { fromMidi, GM, GM_DRUM, toMidi, type Song } from '../src/midi.ts'

test('MIDI: každý nástroj a zvuk bicích z knihovny má svůj program nebo klávesu', () => {
  assert.deepEqual(Object.keys(GM_DRUM).sort(), drumKit().sort())
  assert.deepEqual([...Object.keys(GM), ...Object.keys(GM_DRUM)].sort(), Object.keys(instruments()).sort())
  assert.equal(new Set(Object.values(GM)).size, Object.keys(GM).length)
})

test('MIDI: vývoz a dovoz vrátí stejné takty, kanály a tóny včetně triol, jiného taktu a bicích', () => {
  const song: Song = {
    bars: [{ u: 0.2, num: 4, den: 4 }, { u: 0.2, num: 5, den: 4 }, { u: 0.125, num: 7, den: 8 }],
    tracks: [
      { name: 'piano 2', inst: 'piano', notes: [{ a: 0, l: 4, m: 60, v: 0.5 }, { a: 16, l: 1.333, m: 67, v: 0.8 }, { a: 36, l: 14, m: 48, v: 0.3 }] },
      { name: 'pad 4', inst: 'pad', notes: [{ a: 0, l: 16, m: 52, v: 0.5 }] },
      { name: 'kick', inst: 'kick', notes: [{ a: 0, l: 1, m: 0, v: 0.5 }, { a: 8, l: 1, m: 0, v: 0.7 }] },
      { name: 'hat 2', inst: 'hat', notes: [{ a: 2.667, l: 1, m: 0, v: 0.5 }] },
    ],
  }
  const back = fromMidi(toMidi(song))
  assert.equal(back.bars.length, 3)
  for (const [i, b] of back.bars.entries()) { assert.ok(Math.abs(b.u - song.bars[i].u) < 1e-4, `tempo taktu ${i + 1}`); assert.deepEqual([b.num, b.den], [song.bars[i].num, song.bars[i].den]) }
  assert.deepEqual(back.tracks.map(t => [t.name, t.inst]), song.tracks.map(t => [t.name, t.inst]))
  for (const [i, t] of back.tracks.entries()) {
    assert.deepEqual(t.notes.map(n => [n.a, n.l, n.m]), song.tracks[i].notes.map(n => [n.a, n.l, n.m]))
    for (const [k, n] of t.notes.entries()) assert.ok(Math.abs(n.v - song.tracks[i].notes[k].v) < 0.01)
  }
})

test('MIDI: cizí soubor dostane nejbližší nástroje a bicí se rozdělí po zvucích', async () => {
  const { default: pkg } = await import('@tonejs/midi')
  const midi = new pkg.Midi()
  const a = midi.addTrack(); a.name = 'Lead'; a.instrument.number = 74; a.addNote({ midi: 72, ticks: 0, durationTicks: 480 })
  const d = midi.addTrack(); d.name = 'Drums'; d.channel = 9
  for (const [k, key] of [36, 38, 36, 51].entries()) d.addNote({ midi: key, ticks: k * 480, durationTicks: 60 })
  const song = fromMidi(midi.toArray())
  assert.deepEqual(song.tracks.map(t => [t.name, t.inst, t.notes.length]), [['Lead', 'flute', 1], ['kick', 'kick', 2], ['snare', 'snare', 1], ['ohat', 'ohat', 1]])
  assert.deepEqual(song.bars, [{ u: 0.125, num: 4, den: 4 }])
})
