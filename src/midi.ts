// Převod skladby notového editoru do souboru MIDI a zpět (vývojová stránka /noty.html, do hry se nesestavuje).
// Polohy a délky jsou v šestnáctinách od začátku skladby, takže tempo a takt jdou do souboru po taktech.
import midiPkg from '@tonejs/midi'

// Balíček je CommonJS: v Node je třída pod výchozím exportem, Vite ji podává stejně.
const { Midi } = midiPkg

/** Skladba pro převod: takty (délka šestnáctiny ve vteřinách a takt) a stopy s tóny (a = poloha, l = délka v šestnáctinách, v = síla 0–1). */
export interface Song { bars: { u: number; num: number; den: number }[]; tracks: SongTrack[] }
export interface SongTrack { name: string; inst: string; notes: { a: number; l: number; m: number; v: number }[] }

/** Nástroje hry jako programy General MIDI (číslováno od nuly). */
export const GM: Record<string, number> = {
  piano: 0, epiano: 4, celesta: 8, vibes: 11, marimba: 12, bell: 14, organ: 19, twang: 25, upright: 32, bass: 33, cello: 42, harp: 46, strings: 48, pad: 49,
  choir: 52, hum: 53, trumpet: 56, horn: 60, oboe: 68, clar: 71, flute: 73, glass: 92,
}
/** Zvuky bicích jako klávesy bicí sady General MIDI (kanál 10). */
export const GM_DRUM: Record<string, number> = { heart: 35, kick: 36, snap: 37, snare: 38, clap: 39, rumble: 41, hat: 42, tom: 45, ohat: 46, shaker: 70, sticks: 75 }
/** Nástroj pro cizí program: napřed přesná shoda, jinak podle rodiny (osm programů na rodinu). */
const FAMILY = ['piano', 'vibes', 'organ', 'twang', 'bass', 'strings', 'strings', 'trumpet', 'clar', 'flute', 'epiano', 'strings', 'glass', 'harp', 'marimba', 'glass']
const instOf = (program: number) => Object.keys(GM).find(i => i !== 'pad' && GM[i] === program) ?? FAMILY[program >> 3] ?? 'piano'
const drumOf = (key: number) => Object.keys(GM_DRUM).find(i => GM_DRUM[i] === key)
  ?? (key < 37 ? 'kick' : key === 40 ? 'snare' : key === 44 ? 'hat' : key < 51 && [43, 47, 48, 50].includes(key) ? 'tom' : [69, 82].includes(key) ? 'shaker' : key >= 49 && key < 60 ? 'ohat' : 'sticks')

const PPQ = 480, TICK = PPQ / 4
const r3 = (x: number) => Math.round(x * 1000) / 1000

/** Soubor MIDI: stopa na každý kanál editoru (jméno stopy = kanál, takže dovoz pozná, kam tóny patří), bicí na kanálu 10. */
export function toMidi(song: Song): Uint8Array {
  const midi = new Midi()
  let a = 0
  for (const [i, b] of song.bars.entries()) {
    const o = song.bars[i - 1], ticks = Math.round(a * TICK), bpm = 15 / b.u
    if (!o || Math.abs(o.u - b.u) > 1e-9) midi.header.tempos.push({ ticks, bpm })
    if (!o || o.num !== b.num || o.den !== b.den) midi.header.timeSignatures.push({ ticks, timeSignature: [b.num, b.den] })
    a += b.num * 16 / b.den
  }
  midi.header.update()
  // Kanál MIDI podle nástroje (je jich jen 16 a desátý patří bicím); stopy se stejným nástrojem ho sdílejí.
  const tonal = [...new Set(song.tracks.map(t => t.inst).filter(i => !(i in GM_DRUM)))]
  for (const t of song.tracks) {
    const track = midi.addTrack(), drum = GM_DRUM[t.inst]
    track.name = t.name
    if (drum === undefined) { const k = tonal.indexOf(t.inst) % 15; track.channel = k < 9 ? k : k + 1; track.instrument.number = GM[t.inst] ?? 0 } else track.channel = 9
    for (const n of t.notes) track.addNote({ midi: drum ?? n.m, ticks: Math.round(n.a * TICK), durationTicks: Math.max(1, Math.round(n.l * TICK)), velocity: Math.max(1 / 127, Math.min(1, n.v)) })
  }
  return midi.toArray()
}

/**
 * Skladba ze souboru MIDI. Stopa, jejíž jméno začíná nástrojem hry se stejným programem, si jméno i nástroj nechá
 * (soubor vyvezený odsud se vrátí do svých kanálů); cizí stopa dostane nejbližší nástroj a bicí se rozdělí po zvucích.
 */
export function fromMidi(bytes: ArrayLike<number> | ArrayBuffer): Song {
  const midi = new Midi(bytes), q = midi.header.ppq / 4, tracks: SongTrack[] = []
  for (const t of midi.tracks) {
    if (!t.notes.length) continue
    const own = t.name.split(' ')[0]
    const note = (n: (typeof t.notes)[number]) => ({ a: r3(n.ticks / q), l: r3(n.durationTicks / q), m: n.midi, v: n.velocity })
    if (t.instrument.percussion || t.channel === 9) {
      for (const d of new Set(t.notes.map(n => drumOf(n.midi)))) {
        const notes = t.notes.filter(n => drumOf(n.midi) === d).map(n => ({ ...note(n), m: 0, l: 1 }))
        tracks.push({ name: own === d ? t.name : d, inst: d, notes })
      }
    } else tracks.push({ name: t.name, inst: GM[own] === t.instrument.number ? own : instOf(t.instrument.number), notes: t.notes.map(note) })
  }
  // shortcut: tempo a takt se berou na začátku taktu; změna uprostřed taktu (plynulé zrychlování) se zarovná na takty.
  // Až bude potřeba přesně, dělit takt podle změn tempa.
  const at = <T extends { ticks: number }>(list: T[], tick: number) => list.filter(e => e.ticks <= tick + 1e-6).pop()
  // Takty končí tím, ve kterém začíná poslední tón (závěrečný akord smí přeznívat za konec).
  const end = Math.max(0, ...midi.tracks.flatMap(t => t.notes.map(n => n.ticks))) + 1
  const bars: Song['bars'] = []
  for (let tick = 0; tick < end;) {
    const [num, den] = at(midi.header.timeSignatures, tick)?.timeSignature ?? [4, 4]
    bars.push({ u: 15 / (at(midi.header.tempos, tick)?.bpm ?? 120), num, den })
    tick += num * 16 / den * q
  }
  return { bars, tracks }
}
