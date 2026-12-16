// Zvuky a hudba syntetizované přes Web Audio – žádné zvukové soubory.

let ctx: AudioContext | null = null
let master: GainNode | null = null
let musicGain: GainNode | null = null
let sfxGain: GainNode | null = null
let musicTimer: number | null = null
let muted = false
let musicOn = true
/** Hlasitost hudby a zvuků, 0 až 1. */
let musicVol = 0.6
let sfxVol = 0.6
/** Kolik odpovídá plné hlasitosti na sběrnici. */
const MUSIC_FULL = 0.5, SFX_FULL = 0.85

try {
  muted = localStorage.getItem('stary-dub-muted') === '1'
  musicOn = localStorage.getItem('stary-dub-music') !== '0'
  const mv = Number(localStorage.getItem('stary-dub-music-vol') ?? NaN), sv = Number(localStorage.getItem('stary-dub-sfx-vol') ?? NaN)
  if (mv >= 0 && mv <= 1) musicVol = mv
  if (sv >= 0 && sv <= 1) sfxVol = sv
} catch { /* bez úložiště */ }

function ensure(): AudioContext | null {
  if (ctx) return ctx
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination)
  sfxGain = ctx.createGain(); sfxGain.gain.value = sfxVol * SFX_FULL; sfxGain.connect(master)
  musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? musicVol * MUSIC_FULL : 0; musicGain.connect(master)
  return ctx
}

/** Volat při prvním gestu uživatele (prohlížeče jinak zvuk nepustí). */
export function unlockAudio(): void {
  const c = ensure()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  if (musicTimer === null) startMusic()
}

export function isMuted(): boolean { return muted }
export function setMuted(m: boolean): void {
  muted = m
  try { localStorage.setItem('stary-dub-muted', m ? '1' : '0') } catch { /* nic */ }
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.03)
}
export function isMusicOn(): boolean { return musicOn }
export function setMusic(on: boolean): void {
  musicOn = on
  try { localStorage.setItem('stary-dub-music', on ? '1' : '0') } catch { /* nic */ }
  if (musicGain && ctx) musicGain.gain.setTargetAtTime(on ? musicVol * MUSIC_FULL : 0, ctx.currentTime, 0.2)
}
export function musicVolume(): number { return musicVol }
export function sfxVolume(): number { return sfxVol }
export function setMusicVolume(v: number): void {
  musicVol = Math.max(0, Math.min(1, v))
  try { localStorage.setItem('stary-dub-music-vol', String(musicVol)) } catch { /* nic */ }
  if (musicGain && ctx && musicOn) musicGain.gain.setTargetAtTime(musicVol * MUSIC_FULL, ctx.currentTime, 0.05)
}
export function setSfxVolume(v: number): void {
  sfxVol = Math.max(0, Math.min(1, v))
  try { localStorage.setItem('stary-dub-sfx-vol', String(sfxVol)) } catch { /* nic */ }
  if (sfxGain && ctx) sfxGain.gain.setTargetAtTime(sfxVol * SFX_FULL, ctx.currentTime, 0.05)
}

interface Tone { f: number; t?: number; d: number; type?: OscillatorType; v?: number; slide?: number }

function tone(dest: AudioNode, when: number, n: Tone): void {
  if (!ctx) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = n.type ?? 'square'
  const t0 = when + (n.t ?? 0)
  o.frequency.setValueAtTime(n.f, t0)
  if (n.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, n.f * n.slide), t0 + n.d)
  const v = n.v ?? 0.3
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.d)
  o.connect(g); g.connect(dest)
  o.start(t0); o.stop(t0 + n.d + 0.02)
}

function noise(dest: AudioNode, when: number, d: number, v: number, freq: number): void {
  if (!ctx) return
  const len = Math.floor(ctx.sampleRate * d)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = ctx.createBufferSource(); src.buffer = buf
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq
  const g = ctx.createGain(); g.gain.value = v
  src.connect(f); f.connect(g); g.connect(dest)
  src.start(when)
}

const N = (semi: number) => 220 * Math.pow(2, semi / 12)

const SFX: Record<string, (t: number, d: AudioNode) => void> = {
  click: (t, d) => tone(d, t, { f: 880, d: 0.04, v: 0.12 }),
  select: (t, d) => { tone(d, t, { f: 660, d: 0.05, v: 0.14 }); tone(d, t, { f: 990, t: 0.05, d: 0.06, v: 0.12 }) },
  move: (t, d) => { noise(d, t, 0.06, 0.18, 900); noise(d, t + 0.09, 0.06, 0.14, 700) },
  shoot: (t, d) => { noise(d, t, 0.12, 0.18, 3200); tone(d, t, { f: 900, d: 0.12, slide: 0.4, type: 'triangle', v: 0.12 }) },
  hit: (t, d) => { noise(d, t, 0.14, 0.4, 1400); tone(d, t, { f: 160, d: 0.14, slide: 0.5, type: 'sawtooth', v: 0.22 }) },
  die: (t, d) => { tone(d, t, { f: 300, d: 0.3, slide: 0.3, type: 'sawtooth', v: 0.2 }); noise(d, t, 0.25, 0.2, 800) },
  found: (t, d) => { [0, 4, 7, 12].forEach((s, i) => tone(d, t, { f: N(s + 3), t: i * 0.09, d: 0.18, v: 0.2 })) },
  build: (t, d) => { tone(d, t, { f: N(7), d: 0.08, v: 0.16 }); tone(d, t, { f: N(12), t: 0.08, d: 0.14, v: 0.16 }) },
  tech: (t, d) => { [0, 7, 12, 16, 19].forEach((s, i) => tone(d, t, { f: N(s + 5), t: i * 0.07, d: 0.2, type: 'triangle', v: 0.26 })) },
  bell: (t, d) => { [0, 1, 2].forEach(i => { tone(d, t, { f: N(19), t: i * 0.22, d: 0.2, type: 'triangle', v: 0.3 }); tone(d, t, { f: N(26), t: i * 0.22, d: 0.16, v: 0.14 }) }) },
  chat: (t, d) => { tone(d, t, { f: N(12), d: 0.07, type: 'triangle', v: 0.16 }); tone(d, t, { f: N(17), t: 0.07, d: 0.1, type: 'triangle', v: 0.16 }) },
  turn: (t, d) => { tone(d, t, { f: N(0), d: 0.12, type: 'triangle', v: 0.22 }); tone(d, t, { f: N(7), t: 0.1, d: 0.2, type: 'triangle', v: 0.22 }) },
  quest: (t, d) => { [0, 4, 7, 12, 16].forEach((s, i) => tone(d, t, { f: N(s + 7), t: i * 0.08, d: 0.22, v: 0.18 })) },
  war: (t, d) => { [0, 0, -2, -5].forEach((s, i) => tone(d, t, { f: N(s - 5), t: i * 0.16, d: 0.22, type: 'sawtooth', v: 0.22 })); noise(d, t, 0.5, 0.2, 500) },
  camp: (t, d) => { noise(d, t, 0.4, 0.3, 1200); tone(d, t, { f: N(5), t: 0.1, d: 0.2, v: 0.18 }); tone(d, t, { f: N(12), t: 0.22, d: 0.25, v: 0.18 }) },
  fanfare: (t, d) => { [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tone(d, t, { f: N(s + 3), t: i * 0.12, d: 0.26, v: 0.22 })) },
  wonder: (t, d) => { [0, 7, 12, 16, 19, 24].forEach((s, i) => tone(d, t, { f: N(s + 3), t: i * 0.14, d: 0.5, type: 'triangle', v: 0.28 })) },
  // Veverka krade: rychlé švitoření dolů a dvě ťuknutí žaludů.
  steal: (t, d) => { [24, 19, 22, 16].forEach((s, i) => tone(d, t, { f: N(s), t: i * 0.05, d: 0.06, type: 'triangle', v: 0.2 })); [0.26, 0.34].forEach(o => noise(d, t + o, 0.04, 0.18, 2400)) },
  // Odpal obřího žaludu: zaskřípění ramene, švih a svist stoupající do výšky.
  launch: (t, d) => {
    tone(d, t, { f: 90, d: 0.22, slide: 1.6, type: 'sawtooth', v: 0.16 }); noise(d, t, 0.2, 0.22, 500)
    noise(d, t + 0.2, 0.1, 0.5, 1800); tone(d, t, { f: 70, t: 0.2, d: 0.16, slide: 0.5, type: 'square', v: 0.24 })
    tone(d, t, { f: 320, t: 0.28, d: 0.75, slide: 4.5, type: 'triangle', v: 0.2 }); noise(d, t + 0.3, 0.7, 0.14, 5200)
  },
  // Pád žaludu: klesající svist těsně před dopadem.
  whistle: (t, d) => { tone(d, t, { f: 2200, d: 0.5, slide: 0.18, type: 'triangle', v: 0.2 }); noise(d, t, 0.5, 0.12, 4200) },
  // Dopad: hluboká rána, dunění a dlouhé doznívání.
  blast: (t, d) => {
    noise(d, t, 0.12, 0.9, 2600); tone(d, t, { f: 120, d: 0.5, slide: 0.25, type: 'sawtooth', v: 0.42 }); tone(d, t, { f: 60, d: 1.1, slide: 0.45, type: 'sine', v: 0.5 })
    noise(d, t + 0.08, 1.3, 0.45, 320); noise(d, t + 0.3, 1.6, 0.2, 160)
    tone(d, t, { f: 46, t: 0.45, d: 1.2, slide: 0.7, type: 'triangle', v: 0.3 })
  },
  // Důležité hlášení na začátku tahu: dva hluboké, pomalé tóny dolů, ať je slyšet i přes hudbu a neleká.
  alert: (t, d) => { tone(d, t, { f: N(-5), d: 0.5, type: 'triangle', v: 0.3 }); tone(d, t, { f: N(-9), t: 0.32, d: 0.8, type: 'triangle', v: 0.3 }); tone(d, t, { f: N(-21), t: 0.32, d: 0.9, type: 'sine', v: 0.22 }) },
  error: (t, d) => { tone(d, t, { f: 180, d: 0.12, type: 'sawtooth', v: 0.16 }); tone(d, t, { f: 140, t: 0.1, d: 0.14, type: 'sawtooth', v: 0.16 }) },
  defeat: (t, d) => { [12, 8, 5, 0].forEach((s, i) => tone(d, t, { f: N(s - 5), t: i * 0.25, d: 0.45, type: 'triangle', v: 0.26 })) },
}

/** Zná hra zvuk s tímto jménem? (Pro testy: neznámé jméno by jinak mlčky nic nezahrálo.) */
export function hasSfx(id: string): boolean { return id in SFX }

export function sfx(id: string): void {
  const c = ensure()
  if (!c || !sfxGain || c.state !== 'running') return
  SFX[id]?.(c.currentTime, sfxGain)
}

// ---------------------------------------------------------------- hudba
// Hudba se skládá za běhu: každá skladba má stupnici, tempo, sled akordů a obsazení; melodii jí vymyslí generátor
// z jejího semínka, takže zní pokaždé stejně, ale skladby se od sebe liší. Mezi skladbami je chvíle ticha.
// Co hraje, určuje nálada hry: menu, mír (podle věku) nebo válka.

export type Mood = 'menu' | 'peace' | 'war'

interface Piece {
  name: string
  mood: Mood
  /** Pro mír: od kterého a do kterého věku se skladba hraje. */
  era?: [number, number]
  scale: number[]
  /** Kmitočet prvního stupně v základní oktávě. */
  base: number
  /** Délka osminy ve vteřinách. */
  beat: number
  prog: number[]
  /** Kolikrát se sled akordů přehraje. */
  rounds: number
  seed: number
  lead: 'flute' | 'horn' | 'pluck'
  drums?: 'march' | 'siege'
  arp?: boolean
}

const DORIAN = [0, 2, 3, 5, 7, 9, 10], AEOLIAN = [0, 2, 3, 5, 7, 8, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10]
const MIXO = [0, 2, 4, 5, 7, 9, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11], LYDIAN = [0, 2, 4, 6, 7, 9, 11]

const PIECES: Piece[] = [
  { name: 'Úsvit nad údolím', mood: 'menu', scale: DORIAN, base: 110, beat: 0.5, prog: [0, 0, 3, 4, 0, 5, 3, 0], rounds: 2, seed: 11, lead: 'flute', arp: true },
  { name: 'Staré příběhy', mood: 'menu', scale: AEOLIAN, base: 98, beat: 0.56, prog: [0, 5, 3, 4, 0, 2, 3, 0], rounds: 2, seed: 12, lead: 'pluck' },
  { name: 'První ohně', mood: 'peace', era: [0, 1], scale: DORIAN, base: 98, beat: 0.48, prog: [0, 0, 3, 0, 4, 3, 0, 0], rounds: 2, seed: 21, lead: 'flute' },
  { name: 'Pastviny', mood: 'peace', era: [0, 2], scale: MIXO, base: 110, beat: 0.44, prog: [0, 3, 0, 4, 0, 3, 6, 0], rounds: 2, seed: 22, lead: 'pluck', arp: true },
  { name: 'Řeka', mood: 'peace', era: [0, 3], scale: MAJOR, base: 123.47, beat: 0.46, prog: [0, 4, 5, 3, 0, 4, 3, 0], rounds: 2, seed: 23, lead: 'flute', arp: true },
  { name: 'Trhy a stezky', mood: 'peace', era: [2, 9], scale: MAJOR, base: 110, beat: 0.38, prog: [0, 3, 4, 0, 5, 3, 4, 0], rounds: 3, seed: 31, lead: 'pluck', arp: true },
  { name: 'Kamenná města', mood: 'peace', era: [2, 9], scale: MIXO, base: 98, beat: 0.42, prog: [0, 6, 3, 0, 4, 3, 6, 0], rounds: 2, seed: 32, lead: 'horn', arp: true },
  { name: 'Velký sněm', mood: 'peace', era: [3, 9], scale: LYDIAN, base: 87.31, beat: 0.54, prog: [0, 1, 0, 4, 5, 1, 4, 0], rounds: 2, seed: 33, lead: 'horn' },
  { name: 'Hvězdy nad věžemi', mood: 'peace', era: [1, 9], scale: DORIAN, base: 82.41, beat: 0.52, prog: [0, 3, 6, 3, 0, 4, 3, 0], rounds: 2, seed: 34, lead: 'flute' },
  { name: 'Pochod', mood: 'war', scale: AEOLIAN, base: 98, beat: 0.33, prog: [0, 0, 5, 6, 0, 3, 4, 0], rounds: 3, seed: 41, lead: 'horn', drums: 'march' },
  { name: 'Obléhání', mood: 'war', scale: PHRYGIAN, base: 82.41, beat: 0.4, prog: [0, 1, 0, 3, 0, 1, 6, 0], rounds: 3, seed: 42, lead: 'horn', drums: 'siege' },
  { name: 'Křemen a oheň', mood: 'war', scale: AEOLIAN, base: 110, beat: 0.3, prog: [0, 5, 3, 4, 0, 5, 6, 0], rounds: 3, seed: 43, lead: 'pluck', drums: 'march', arp: true },
]

let mood: Mood = 'menu'
let era = 0
let piece: Piece | null = null
let lastPiece = ''
let melody: (number | null)[][] = []
let bar = 0
let nextBar = 0
/** Kdy začala rozehraná skládaná skladba (čas zvukového kontextu). */
let pieceStart = 0
/** Sběrnice právě hrané skladby – při změně nálady se ztiší jen ona. */
let pieceBus: GainNode | null = null

/** Název právě hrané skladby (prázdný v pauze mezi skladbami). */
export function nowPlaying(): string { return ctx && playing && ctx.currentTime < playing.end ? playing.score.name : piece?.name ?? '' }

/** Skladba, kterou si hráč vybral v seznamu: zahraje se jako příští, pak se hudba vrátí k náladě hry. */
let wished: Piece | null = null
export const ELEGY_NAME = 'Žalozpěv hvozdu'
const MOOD_NAMES: Record<Mood, string> = { menu: 'Úvod', peace: 'Mír', war: 'Válka' }

export interface Track { name: string; group: string; when: string; seconds: number }
const pieceSeconds = (p: Piece) => p.prog.length * p.rounds * p.beat * 8

/** Všechny skladby hry pro přehrávač v menu: skupina, kdy běžně hrají a délka. Nejdřív skládané za běhu, pak psané (roční období, úvod partie, žalozpěv). */
export function trackList(): Track[] {
  return [...PIECES.map(p => ({ name: p.name, group: MOOD_NAMES[p.mood], when: p.mood === 'peace' && p.era ? (p.era[1] >= 9 ? `od ${p.era[0] + 1}. věku` : `do ${p.era[1] + 1}. věku`) : '', seconds: pieceSeconds(p) })),
    ...allScores().map(q => ({ name: q.name, group: q.group, when: q.when, seconds: q.dur }))]
}

/** Co právě hraje a jak daleko: název, uplynulé a celkové vteřiny. Vybraná skladba se hlásí už před prvním tónem; v pauze mezi skladbami nic. */
export function playback(): { name: string; elapsed: number; total: number } | null {
  if (!ctx) return null
  const now = ctx.currentTime
  if (playing && now < playing.end) return { name: playing.score.name, elapsed: Math.max(0, Math.min(playing.score.dur, now - playing.t0)), total: playing.score.dur }
  const p = wished ?? piece
  if (!p) return null
  const total = pieceSeconds(p)
  return { name: p.name, elapsed: p === piece ? Math.max(0, Math.min(total, now - pieceStart)) : 0, total }
}

/** Zastaví rozehranou skladbu; po chvíli ticha hudba pokračuje podle hry. */
export function stopTrack(): void {
  if (!ctx) return
  if (pieceBus) { pieceBus.gain.setTargetAtTime(0, ctx.currentTime, 0.2); pieceBus = null }
  stopScore(0.2)
  piece = null; wished = null
  nextBar = ctx.currentTime + 8
}

/** Přehraje vybranou skladbu hned (zapne hudbu, je-li vypnutá). Po dohrání pokračuje hudba podle hry. */
export function playTrack(name: string): void {
  const c = ensure()
  if (!c) return
  // Zvuk ještě spí (prohlížeč ho pustí až po prvním gestu): probudit a zkusit znovu.
  if (c.state !== 'running') { void c.resume().then(() => { if (c.state === 'running') playTrack(name) }); return }
  if (!musicOn) setMusic(true)
  if (musicTimer === null) startMusic()
  if (allScores().some(q => q.name === name)) { startScore(name, 0.3); return }
  const p = PIECES.find(q => q.name === name)
  if (!p) return
  if (pieceBus) { pieceBus.gain.setTargetAtTime(0, c.currentTime, 0.25); pieceBus = null }
  stopScore(0.25)
  piece = null; wished = p
  nextBar = c.currentTime + 0.7
}

/** Hra hlásí náladu: menu, mír (s věkem hráče) nebo válka. Změna nálady přejde do nové skladby během pár vteřin. */
export function setMusicMood(m: Mood, e = 0): void {
  era = e
  if (m === mood) return
  mood = m
  if (!ctx) return
  // Do menu se psaná skladba (roční období, žalozpěv) nenese; válka i mír ji nechají dohrát.
  if (m === 'menu') stopScore(0.5)
  // Rozehraná skladba doznívá, nová začne po krátké odmlce.
  if (pieceBus) { pieceBus.gain.setTargetAtTime(0, ctx.currentTime, 0.5); pieceBus = null }
  piece = null
  nextBar = ctx.currentTime + 2.2
}

function rng(seed: number): () => number {
  let x = seed >>> 0
  return () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), x | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Melodie na osm taktů ve tvaru A A' B A: na těžkých dobách tóny akordu, mezi nimi kroky po stupnici, dost pomlk. */
function compose(p: Piece): (number | null)[][] {
  const r = rng(p.seed)
  const dense = p.mood === 'war' ? 0.7 : 0.55
  const motif = (root: number, from: number): (number | null)[] => {
    const out: (number | null)[] = []
    let cur = from
    for (let i = 0; i < 8; i++) {
      const strong = i % 4 === 0
      if (!strong && r() > dense) { out.push(null); continue }
      if (strong) {
        // Nejbližší tón akordu k dosavadní výšce.
        const tones = [root, root + 2, root + 4, root + 7, root + 9]
        cur = tones.reduce((a, b) => (Math.abs(b - cur) < Math.abs(a - cur) ? b : a))
      } else cur += [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)]
      cur = Math.max(root - 1, Math.min(root + 9, cur))
      out.push(cur)
    }
    // Konec fráze nechá doznít.
    out[7] = null
    return out
  }
  const bars: (number | null)[][] = []
  let from = 4
  const shapes: (number | null)[][] = []
  for (let b = 0; b < 8; b++) {
    const root = p.prog[b % p.prog.length]
    // Takty 0, 1, 4, 5 jsou téma (A), 2 a 3 jeho obměna, 6 a 7 závěr.
    const m = b === 4 || b === 5 ? shapes[b - 4].map(n => (n === null ? null : n - p.prog[b - 4] + root)) : motif(root, from)
    shapes.push(m)
    bars.push(m)
    const last = [...m].reverse().find(n => n !== null)
    if (last !== undefined && last !== null) from = last
  }
  // Poslední takt končí na základním tónu.
  bars[7] = bars[7].map((n, i) => (i === 4 ? p.prog[7] + 7 : i > 4 ? null : n))
  return bars
}

/** Sběrnice hudby: mírný dolní propust a jednoduchý dozvuk ze dvou zpožďovacích smyček. */
let musicIn: GainNode | null = null
function musicBus(): GainNode | null {
  if (!ctx || !musicGain) return null
  if (musicIn) return musicIn
  musicIn = ctx.createGain()
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.3
  musicIn.connect(lp); lp.connect(musicGain)
  for (const [time, fb] of [[0.23, 0.38], [0.37, 0.3]] as const) {
    const d = ctx.createDelay(1); d.delayTime.value = time
    const g = ctx.createGain(); g.gain.value = fb
    const wet = ctx.createGain(); wet.gain.value = 0.22
    const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 1500
    lp.connect(d); d.connect(damp); damp.connect(g); g.connect(d); damp.connect(wet); wet.connect(musicGain)
  }
  return musicIn
}

/** Tón s měkkým nástupem a dozníváním. */
function voice(dest: AudioNode, t0: number, f: number, d: number, o: { type: OscillatorType; v: number; attack: number; release: number; detune?: number; vibrato?: number; cutoff?: number }): void {
  if (!ctx) return
  const osc = ctx.createOscillator()
  osc.type = o.type
  osc.frequency.setValueAtTime(f, t0)
  if (o.detune) osc.detune.value = o.detune
  if (o.vibrato) {
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2
    const depth = ctx.createGain(); depth.gain.setValueAtTime(0, t0); depth.gain.linearRampToValueAtTime(o.vibrato, t0 + Math.min(d, 0.5))
    lfo.connect(depth); depth.connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + d + o.release + 0.05)
  }
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.linearRampToValueAtTime(o.v, t0 + o.attack)
  g.gain.setValueAtTime(o.v, t0 + Math.max(o.attack, d))
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(o.attack, d) + o.release)
  if (o.cutoff) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.cutoff; osc.connect(f2); f2.connect(g) } else osc.connect(g)
  g.connect(dest)
  osc.start(t0); osc.stop(t0 + Math.max(o.attack, d) + o.release + 0.05)
}

const pad = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, d, { type: 'sine', v, attack: 0.5, release: 0.9 })
  voice(dest, t, f, d, { type: 'triangle', v: v * 0.45, attack: 0.6, release: 0.9, detune: 7 })
}
const pluck = (dest: AudioNode, t: number, f: number, v: number) => voice(dest, t, f, 0.02, { type: 'triangle', v, attack: 0.006, release: 0.75 })
const flute = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, d, { type: 'sine', v, attack: 0.07, release: 0.22, vibrato: f * 0.006 })
  voice(dest, t, f * 2, d, { type: 'sine', v: v * 0.16, attack: 0.09, release: 0.18 })
}
const horn = (dest: AudioNode, t: number, f: number, d: number, v: number) => voice(dest, t, f, d, { type: 'sawtooth', v, attack: 0.09, release: 0.3, cutoff: 900 })
function drum(dest: AudioNode, t: number, v: number, low = 48): void {
  if (!ctx) return
  const o = ctx.createOscillator(); o.type = 'sine'
  o.frequency.setValueAtTime(low * 2.4, t); o.frequency.exponentialRampToValueAtTime(low, t + 0.16)
  const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.35)
  noise(dest, t, 0.07, v * 0.35, 500)
}

function pickPiece(): Piece {
  let pool = PIECES.filter(p => p.mood === mood && (mood !== 'peace' || !p.era || (era >= p.era[0] && era <= p.era[1])))
  if (!pool.length) pool = PIECES.filter(p => p.mood === mood)
  const fresh = pool.filter(p => p.name !== lastPiece)
  const from = fresh.length ? fresh : pool
  return from[Math.floor(Math.random() * from.length)]
}

function scheduleBar(): void {
  if (!ctx) return
  const bus = musicBus()
  if (!bus) return
  // Psaná skladba má přednost: dokud zní, skládaná hudba mlčí.
  if (pumpScore()) return
  while (nextBar < ctx.currentTime + 1.2) {
    if (!piece) {
      piece = wished ?? pickPiece(); wished = null; lastPiece = piece.name; melody = compose(piece); bar = 0
      pieceBus = ctx.createGain(); pieceBus.gain.value = 1; pieceBus.connect(bus)
    }
    const p = piece, out = pieceBus!
    const total = p.prog.length * p.rounds
    const deg = (d: number, oct = 0) => p.base * Math.pow(2, (p.scale[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct)) / 12)
    const root = p.prog[bar % p.prog.length]
    const t = Math.max(nextBar, ctx.currentTime + 0.05)
    if (bar === 0) pieceStart = t
    const beat = p.beat, len = beat * 8
    const round = Math.floor(bar / p.prog.length)
    const last = bar === total - 1
    // Podklad: bordun a kvinta, v dalších kolech i tercie.
    pad(out, t, deg(root, 0), len * 0.96, 0.26)
    pad(out, t, deg(root + 4, 0), len * 0.96, 0.12)
    if (round >= 1) pad(out, t, deg(root + 2, 1), len * 0.96, 0.07)
    // Rozklad akordu.
    if (p.arp && !last) for (let i = 0; i < 8; i++) {
      if (round === 0 && bar < 2 && i % 2) continue
      pluck(out, t + i * beat, deg(root + [0, 4, 2, 4, 7, 4, 2, 4][i], 1), 0.085)
    }
    // Melodie nastoupí po dvou taktech; poslední takt jen doznívá.
    const m = melody[bar % melody.length]
    if (bar >= 2 || p.mood === 'war') for (let i = 0; i < 8; i++) {
      const n = m[i]
      if (n === null) continue
      let hold = 1
      while (i + hold < 8 && m[i + hold] === null && hold < 3) hold++
      const f = deg(n, p.lead === 'horn' ? 1 : 2), tt = t + i * beat, d = beat * hold * 0.92
      if (p.lead === 'flute') flute(out, tt, f, d, 0.11)
      else if (p.lead === 'horn') horn(out, tt, f, d, 0.1)
      else { pluck(out, tt, f, 0.15); if (round >= 1) pluck(out, tt, f * 2, 0.04) }
    }
    // Bubny ve válce.
    if (p.drums === 'march') for (const i of [0, 3, 4, 6]) drum(out, t + i * beat, i === 0 ? 0.5 : 0.3)
    if (p.drums === 'siege') { drum(out, t, 0.6, 40); drum(out, t + beat * 4, 0.4, 40); if (bar % 2) drum(out, t + beat * 7, 0.28, 55) }
    bar++
    nextBar = t + len
    if (bar >= total) {
      // Skladba dohrála: chvíle ticha a pak další.
      piece = null; pieceBus = null
      nextBar += 5 + Math.random() * 5
    }
  }
}

// ---------------------------------------------------------------- psané skladby
// Čtyři roční období a žalozpěv. Na rozdíl od skládané hudby jsou zapsané notu po notě a plánují se po kouscích.
// Všechny drží náladu žalozpěvu: pomalé tempo, dlouhé plochy smyčců, pod nimi hluboká kytara, elektrické piano
// nebo kráčející bas, melodie o pár tónech. Nic rychlého ani veselého.

/** Smyčce: dvě rozladěné pily přes dolní propust, pomalý nástup, vibrato až po chvíli. */
const strings = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, d, { type: 'sawtooth', v, attack: 0.9, release: 1.6, cutoff: 1500, detune: -6, vibrato: f * 0.004 })
  voice(dest, t, f, d, { type: 'sawtooth', v: v * 0.8, attack: 1.1, release: 1.6, cutoff: 1200, detune: 7 })
}
/** Hluboká kytara s dlouhým dozvukem a chvějícím se tónem. */
const twang = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, 0.05, { type: 'sawtooth', v, attack: 0.006, release: Math.min(3.2, d + 1), cutoff: 950, vibrato: f * 0.007 })
  voice(dest, t, f * 2, 0.02, { type: 'triangle', v: v * 0.22, attack: 0.004, release: 0.5 })
}
/** Elektrické piano: měkký zvonivý úder. */
const epiano = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, 0.05, { type: 'sine', v, attack: 0.008, release: Math.min(2.4, d + 0.7) })
  voice(dest, t, f, 0.05, { type: 'triangle', v: v * 0.3, attack: 0.008, release: Math.min(1.4, d + 0.3), detune: 5 })
  voice(dest, t, f * 2, 0.02, { type: 'sine', v: v * 0.18, attack: 0.005, release: 0.5 })
}
/** Vibrafon: čistý tón, který dlouho doznívá. */
const vibes = (dest: AudioNode, t: number, f: number, _d: number, v: number) => {
  voice(dest, t, f, 0.02, { type: 'sine', v, attack: 0.004, release: 2.4, vibrato: f * 0.002 })
  voice(dest, t, f * 4, 0.01, { type: 'sine', v: v * 0.1, attack: 0.003, release: 0.3 })
}
/** Sklo: vysoký tón, který se pomalu rozsvítí a chvěje se. */
const glass = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, d * 0.6, { type: 'sine', v, attack: 0.35, release: 2.2 })
  voice(dest, t, f, d * 0.6, { type: 'sine', v: v * 0.6, attack: 0.5, release: 2.2, detune: 9 })
}
/** Kontrabas drnkaný prstem. */
const upright = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, d * 0.55, { type: 'triangle', v, attack: 0.012, release: 0.35, cutoff: 520 })
  voice(dest, t, f, d * 0.55, { type: 'sine', v: v * 0.8, attack: 0.012, release: 0.3 })
}
/** Broukání: hluboký měkký tón, který se pomalu nadechne a zase vydechne. */
const hum = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, d * 0.8, { type: 'sine', v, attack: 0.6, release: 1.3, vibrato: f * 0.003 })
  voice(dest, t, f * 2, d * 0.7, { type: 'triangle', v: v * 0.3, attack: 0.8, release: 1.1, cutoff: 420 })
}
type Inst = 'strings' | 'twang' | 'epiano' | 'vibes' | 'glass' | 'upright' | 'hum'
const INST: Record<Inst, { play: (dest: AudioNode, t: number, f: number, d: number, v: number) => void; v: number }> = {
  strings: { play: strings, v: 0.06 }, twang: { play: twang, v: 0.12 }, epiano: { play: epiano, v: 0.1 },
  vibes: { play: vibes, v: 0.1 }, glass: { play: glass, v: 0.04 }, upright: { play: upright, v: 0.085 }, hum: { play: hum, v: 0.11 },
}

interface Ev { t: number; play: (dest: AudioNode, at: number) => void }
/** Psaná skladba; gain vyrovnává její hlasitost se skládanou hudbou (měří scripts/music-check.mjs). */
interface Score { name: string; group: string; when: string; dur: number; gain: number; events: Ev[] }

/**
 * Úsek skladby: délka šestnáctiny ve vteřinách, nástroj každého hlasu, síla smyčcové plochy pod akordy (0 = žádná),
 * bicí (snap = lusknutí na druhou a čtvrtou dobu, heart = tlukot) a vzdálené hřmění na začátku taktu.
 */
interface Part { u: number; inst: Inst[]; pad?: number; perc?: 'snap' | 'heart'; rumble?: boolean; dyn?: number }
/** Takt: akordy a pod nimi hlasy. Délky jsou v šestnáctinách, takt jich má 16. */
type BarDef = [string, ...string[]]
interface ScoreDef { name: string; when: string; group?: string; parts: [Part, BarDef[]][] }

const BAR = 16
const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const acc = (a: string) => (a === '#' ? 1 : a === 'b' ? -1 : 0)
/** Číslo tónu (MIDI) ze zápisu jako e5, f#4, bb3. */
function midi(p: string): number {
  const m = /^([a-g])([#b]?)(\d)$/.exec(p)
  if (!m) throw new Error(`Neznámý tón ${p}`)
  return 12 * (Number(m[3]) + 1) + PC[m[1]] + acc(m[2])
}
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

interface Note { at: number; len: number; m: number }
/** Hlas: tóny oddělené mezerou, délka za dvojtečkou (bez ní 1), r je pomlka. */
function parseVoice(src: string): Note[] {
  const out: Note[] = []
  let at = 0
  for (const tok of src.trim().split(/\s+/)) {
    const [head, l] = tok.split(':'), len = l ? Number(l) : 1
    if (head !== 'r') out.push({ at, len, m: midi(head) })
    at += len
  }
  if (at !== BAR) throw new Error(`Takt „${src}“ má ${at} šestnáctin místo ${BAR}`)
  return out
}

/** Třetí hlas plochy (půltóny nad základním tónem) a případná septima nebo sexta mezi kvintou a ním. */
const QUAL: Record<string, [number, number?]> = { '': [4], m: [3], 7: [4, 10], m7: [3, 10], M7: [4, 11], m6: [3, 9], sus: [5], 5: [0] }
interface Chord { at: number; len: number; bass: number; tones: number[] }
/** Akordy taktu: značka a délka (Gm:8 D7:8), za lomítkem basový tón. Plocha je rozložená doširoka: základ, kvinta, decima. */
function parseChords(src: string): Chord[] {
  const out: Chord[] = []
  let at = 0
  const fit = (pc: number, lo: number) => lo + (((pc - lo) % 12) + 12) % 12
  for (const tok of src.trim().split(/\s+/)) {
    const [sym, l] = tok.split(':'), len = Number(l)
    const m = /^([A-G])([#b]?)(m7|m6|M7|m|7|sus|5)?(?:\/([a-g])([#b]?))?$/.exec(sym)
    if (!m || !len) throw new Error(`Neznámý akord ${tok}`)
    const pc = PC[m[1].toLowerCase()] + acc(m[2]), root = fit(pc, 43), [third, extra] = QUAL[m[3] ?? '']
    out.push({ at, len, bass: fit(m[4] ? PC[m[4]] + acc(m[5]) : pc, 31), tones: [root, root + 7, ...(extra ? [root + extra] : []), root + 12 + third] })
    at += len
  }
  if (at !== BAR) throw new Error(`Akordy „${src}“ mají ${at} šestnáctin místo ${BAR}`)
  return out
}

function buildScore(def: ScoreDef): Score {
  const events: Ev[] = []
  const add = (t: number, play: Ev['play']) => events.push({ t, play })
  let t0 = 0
  for (const [part, bars] of def.parts) {
    const u = part.u, dyn = part.dyn ?? 1, padV = part.pad ?? 1
    bars.forEach(([chords, ...voices], bi) => {
      const start = t0, final = part === def.parts[def.parts.length - 1][0] && bi === bars.length - 1
      voices.forEach((src, k) => {
        const inst = INST[part.inst[k] ?? 'strings']
        for (const n of parseVoice(src)) add(start + n.at * u, (d, w) => inst.play(d, w, hz(n.m), n.len * u * 0.96, inst.v * dyn))
      })
      if (padV > 0) for (const c of parseChords(chords)) {
        // Poslední akord skladby doznívá déle.
        const d = c.len * u * (final && c.at + c.len === BAR ? 1.5 : 1.02)
        add(start + c.at * u, (dest, w) => {
          strings(dest, w, hz(c.bass), d, 0.05 * padV * dyn)
          for (const m of c.tones) strings(dest, w, hz(m), d, 0.03 * padV * dyn)
        })
      } else parseChords(chords)
      if (part.perc === 'snap') for (const k of [4, 12]) add(start + k * u, (d, w) => { noise(d, w, 0.035, 0.2 * dyn, 3200); noise(d, w + 0.012, 0.03, 0.12 * dyn, 1800) })
      if (part.perc === 'heart') for (const [k, v] of [[0, 0.3], [3, 0.2]]) add(start + k * u, (d, w) => drum(d, w, v * dyn, 36))
      if (part.rumble) add(start, (d, w) => { noise(d, w, 2.6, 0.2 * dyn, 150); noise(d, w + 0.5, 2.2, 0.12 * dyn, 90) })
      t0 += BAR * u
    })
  }
  events.sort((a, b) => a.t - b.t)
  return { name: def.name, group: def.group ?? 'Roční období', when: def.when, dur: t0 + 2.5, gain: 1, events }
}

export type SeasonName = 'spring' | 'summer' | 'autumn' | 'winter'

// Jaro, a moll: pod ledem – elektrické piano obchází v hloubce dva akordy; pak smyčce po krocích stoupají přes C dur
// až k jedinému taktu A dur (led povolil) a hned se zase zatáhne do moll.
const SPRING: ScoreDef = {
  name: 'Jarní tání', when: 'Začátek jara', parts: [
    [{ u: 0.22, inst: ['epiano', 'strings'], pad: 0.6 }, [
      ['Am:16', 'a2:4 e3:4 c3:4 e3:4', 'r:16'],
      ['F/a:16', 'a2:4 f3:4 c3:4 f3:4', 'r:16'],
      ['Am:16', 'a2:4 e3:4 c3:4 e3:4', 'r:8 e4:8'],
      ['F/a:16', 'a2:4 f3:4 c3:4 f3:4', 'f4:12 e4:4'],
    ]],
    [{ u: 0.22, inst: ['epiano', 'strings'] }, [
      ['C:16', 'c3:4 g3:4 e3:4 g3:4', 'g4:10 c5:6'],
      ['G/b:16', 'b2:4 g3:4 d3:4 g3:4', 'b4:10 d5:6'],
      ['Am:16', 'a2:4 e3:4 c3:4 e3:4', 'c5:10 e5:6'],
      ['F:16', 'f2:4 f3:4 c3:4 f3:4', 'f5:8 e5:4 c5:4'],
      ['Dm:16', 'd3:4 a3:4 f3:4 a3:4', 'd5:10 f5:6'],
      ['Esus:8 E:8', 'e2:4 e3:4 b2:4 e3:4', 'e5:8 g#5:8'],
      ['A:16', 'a2:4 e3:4 c#3:4 e3:4', 'a5:16'],
      ['F:16', 'f2:4 f3:4 c3:4 f3:4', 'a5:8 g5:4 f5:4'],
    ]],
    [{ u: 0.22, inst: ['epiano', 'strings'], pad: 0.7 }, [
      ['Am:16', 'a2:4 e3:4 c3:4 e3:4', 'e5:16'],
      ['Am:16', 'a2:16', 'a4:16'],
    ]],
  ],
}

// Léto, d moll: dusno před bouřkou – kráčející kontrabas, lusknutí prstů, vibrafon s modrými tóny; ve druhém kole
// nad tím visí jeden dlouhý tón smyčců a v dálce dvakrát zahřmí.
const SU_BASS = ['d2:4 f2:4 a2:4 c3:4', 'd3:4 c3:4 a2:4 ab2:4', 'g2:4 bb2:4 d3:4 c#3:4', 'd3:4 c3:4 a2:4 b2:4', 'bb2:4 d3:4 f3:4 d3:4', 'a2:4 c#3:4 e3:4 g3:4', 'd3:4 a2:4 f2:4 e2:4', 'd2:4 a2:4 d3:4 a2:4']
const SU_CH = ['Dm:16', 'Dm:16', 'Gm:16', 'Dm:16', 'Bb7:16', 'A7:16', 'Dm:16', 'Dm:16']
const su = (vibesLine: string[], stringsLine?: string[]): BarDef[] => SU_CH.map((ch, i): BarDef => [ch, SU_BASS[i], vibesLine[i], ...(stringsLine ? [stringsLine[i]] : [])])
const SUMMER: ScoreDef = {
  name: 'Letní dusno', when: 'Začátek léta', parts: [
    [{ u: 0.17, inst: ['upright', 'vibes'], pad: 0.5, perc: 'snap' }, su(['r:8 a4:4 c5:4', 'd5:6 c5:2 a4:8', 'r:4 bb4:4 d5:4 f5:4', 'f5:2 d5:6 r:8', 'r:8 ab4:4 bb4:4']).slice(0, 5)],
    [{ u: 0.17, inst: ['upright', 'vibes'], pad: 0.5, perc: 'snap', rumble: true }, [[SU_CH[5], SU_BASS[5], 'c#5:6 e5:2 g5:8']]],
    [{ u: 0.17, inst: ['upright', 'vibes'], pad: 0.5, perc: 'snap' }, [[SU_CH[6], SU_BASS[6], 'f5:4 d5:4 a4:8'], [SU_CH[7], SU_BASS[7], 'r:16']]],
    [{ u: 0.17, inst: ['upright', 'vibes', 'strings'], pad: 0.7, perc: 'snap' }, su(
      ['r:10 d5:2 f5:4', 'r:16', 'r:8 bb4:2 d5:2 g5:4', 'r:16', 'r:8 f5:4 d5:4'],
      ['a4:16', 'a4:8 c5:8', 'd5:16', 'd5:8 a4:8', 'ab4:16']).slice(0, 5)],
    [{ u: 0.17, inst: ['upright', 'vibes', 'strings'], pad: 0.7, perc: 'snap', rumble: true }, [[SU_CH[5], SU_BASS[5], 'c#5:4 e5:4 g5:4 bb5:4', 'g4:16']]],
    [{ u: 0.17, inst: ['upright', 'vibes', 'strings'], pad: 0.7, perc: 'snap' }, [[SU_CH[6], SU_BASS[6], 'a5:8 r:8', 'f4:16'], [SU_CH[7], SU_BASS[7], 'r:16', 'd4:16']]],
    [{ u: 0.17, inst: ['upright', 'vibes'], pad: 0.7 }, [['Dm:16', 'd2:16', 'r:4 a4:4 d5:8']]],
  ],
}

// Podzim, C dur s mollovou subdominantou: hluboká kytara drží pomalý krok, smyčce klesají jako listí a nahoře
// občas spadne pár skleněných tónů. Končí na tercii – ani smutně, ani vesele.
const AUTUMN: ScoreDef = {
  name: 'Podzimní listí', when: 'Začátek podzimu', parts: [
    [{ u: 0.22, inst: ['twang', 'glass'], pad: 0.6 }, [
      ['C:16', 'c2:8 g2:4 a2:4', 'r:16'],
      ['Am:16', 'a2:8 e2:4 g2:4', 'r:8 e6:4 c6:4'],
      ['F:16', 'f2:8 c3:4 a2:4', 'r:16'],
      ['Fm:16', 'f2:8 c3:4 ab2:4', 'r:8 c6:4 ab5:4'],
    ]],
    [{ u: 0.22, inst: ['twang', 'strings', 'glass'] }, [
      ['C:16', 'c2:8 g2:4 a2:4', 'g5:12 e5:4', 'r:16'],
      ['Am:16', 'a2:8 e2:4 g2:4', 'e5:12 c5:4', 'r:16'],
      ['F:16', 'f2:8 c3:4 a2:4', 'c5:8 a4:8', 'r:16'],
      ['Fm:16', 'f2:8 c3:4 ab2:4', 'ab4:16', 'r:8 f6:4 c6:4'],
      ['Em:16', 'e2:8 b2:4 g2:4', 'g4:8 b4:8', 'r:16'],
      ['Am:16', 'a2:8 e2:4 g2:4', 'c5:12 e5:4', 'r:16'],
      ['Dm:16', 'd2:8 a2:4 f2:4', 'f5:8 d5:8', 'r:16'],
      ['Gsus:8 G:8', 'g2:8 d3:4 b2:4', 'c5:8 b4:8', 'r:16'],
      ['Fm:16', 'f2:8 c3:4 ab2:4', 'ab4:12 f4:4', 'r:8 c6:4 ab5:4'],
      ['C:16', 'c2:16', 'e4:16', 'r:16'],
    ]],
  ],
}

// Zima, f moll: nejtemnější – tlukot, držený bas, akordy o půltón nad tónikou (Ges dur) a chladná durová dominanta.
// Melodie smyčců začíná hluboko, ve druhé půli vystoupá o oktávu; nahoře jen pár skleněných tónů.
const WINTER: ScoreDef = {
  name: 'Zimní mráz', when: 'Začátek zimy', parts: [
    [{ u: 0.25, inst: ['strings', 'glass'], perc: 'heart', dyn: 0.9 }, [
      ['Fm:16', 'r:16', 'r:8 c6:8'],
      ['Fm:16', 'r:16', 'ab5:8 r:8'],
      ['Db:16', 'ab3:12 f3:4', 'r:16'],
      ['Bbm:16', 'f3:8 db4:8', 'r:16'],
      ['Fm:16', 'c4:16', 'r:8 g5:4 ab5:4'],
      ['Gb:16', 'db4:8 bb3:8', 'r:16'],
      ['Fm:16', 'ab3:16', 'c6:8 r:8'],
      ['Csus:8 C:8', 'f3:8 e3:8', 'r:16'],
    ]],
    [{ u: 0.25, inst: ['strings', 'glass'], perc: 'heart' }, [
      ['Fm:16', 'c5:16', 'r:16'],
      ['Db:16', 'f4:8 ab4:8', 'r:16'],
      ['Gb:16', 'bb4:12 gb4:4', 'r:8 db6:8'],
      ['Csus:8 C:8', 'f4:8 e4:8', 'r:16'],
    ]],
    [{ u: 0.25, inst: ['strings', 'glass'] }, [['Fm:16', 'f4:16', 'r:4 c6:4 ab5:4 f5:4']]],
  ],
}

// Zimní spánek medvědů, c moll: ukolébavka, která usíná s nimi. Hluboké broukání dýchá mezi dvěma tóny (nádech,
// výdech), elektrické piano kolébá klesající tercií a tlukot se díl od dílu zpomaluje, až ustane. Před koncem
// akord o půltón nad tónikou (Des dur) jako v Zimním mrazu; poslední nádech vystoupá a zůstane ležet.
const BEAR_SLEEP: ScoreDef = {
  name: 'Medvědí spánek', when: 'Začátek zimy u medvědů', parts: [
    [{ u: 0.24, inst: ['hum', 'epiano'], pad: 0.5, perc: 'heart', dyn: 0.9 }, [
      ['Cm:16', 'c2:8 g2:8', 'r:16'],
      ['Ab/c:16', 'c2:8 ab2:8', 'r:16'],
      ['Cm:16', 'c2:8 g2:8', 'g4:6 eb4:2 g4:8'],
      ['Fm6/c:16', 'c2:8 ab2:8', 'ab4:6 f4:2 d4:8'],
    ]],
    [{ u: 0.27, inst: ['hum', 'epiano', 'glass'], pad: 0.6, perc: 'heart' }, [
      ['Cm:16', 'c2:8 g2:8', 'g4:6 eb4:2 c5:8', 'r:16'],
      ['Ab:16', 'ab2:8 eb2:8', 'c5:6 ab4:2 eb5:8', 'r:16'],
      ['Fm:16', 'f2:8 c3:8', 'eb5:6 c5:2 ab4:8', 'r:8 c6:4 ab5:4'],
      ['Gsus:8 G:8', 'g2:8 d3:8', 'g4:6 f4:2 d4:8', 'r:16'],
      ['Cm:16', 'c2:8 g2:8', 'eb4:6 c4:2 eb4:8', 'r:16'],
      ['Db:16', 'db2:8 ab2:8', 'f4:6 db4:2 f4:8', 'r:8 ab5:8'],
    ]],
    [{ u: 0.31, inst: ['hum', 'epiano', 'glass'], pad: 0.7 }, [
      ['Gsus:8 G:8', 'g2:16', 'c4:8 b3:8', 'r:16'],
      ['Cm:16', 'c2:16', 'c4:6 eb4:2 g4:8', 'r:16'],
      ['Cm:16', 'c2:16', 'c4:16', 'r:4 g5:4 eb5:4 c5:4'],
    ]],
  ],
}

// Začátek nové hry, e moll: mlha nad hvozdem, než rod vyjde z nory. Žádný krok kytary jako na podzim: nejdřív jen
// vzdálené hřmění, hluboké broukání a pár tónů vibrafonu do ticha. Pak bas po půltónech klesá pod stojícím akordem
// (e, dis, d, cis), kontrabas se ozývá mimo dobu a vibrafon hraje krátký motiv ve dvou tříosminových krocích.
// Na konci se broukání vrátí a motiv zůstane viset na kvintě.
const OPENING: ScoreDef = {
  name: 'Mlha nad hvozdem', when: 'Začátek nové hry', group: 'Úvod', parts: [
    [{ u: 0.28, inst: ['hum', 'vibes'], pad: 0.8, rumble: true, dyn: 0.85 }, [
      ['Em:16', 'e2:16', 'r:16'],
      ['Em:16', 'e2:16', 'r:10 b5:6'],
    ]],
    [{ u: 0.28, inst: ['hum', 'vibes'], pad: 0.8, dyn: 0.85 }, [
      ['Em/d#:16', 'd#2:16', 'r:4 g5:6 f#5:6'],
      ['Em/d:16', 'd2:16', 'r:10 e5:6'],
    ]],
    [{ u: 0.28, inst: ['upright', 'vibes', 'strings'], pad: 0.6, dyn: 0.85 }, [
      ['Em:16', 'r:2 e2:6 r:2 b2:6', 'b4:3 e5:3 g5:6 f#5:4', 'r:16'],
      ['Em/d#:16', 'r:2 d#2:6 r:2 b2:6', 'g5:3 f#5:3 e5:6 b4:4', 'r:16'],
      ['Em/d:16', 'r:2 d2:6 r:2 b2:6', 'b4:3 e5:3 a5:6 g5:4', 'b3:16'],
      ['Em6/c#:16', 'r:2 c#2:6 r:2 a2:6', 'g5:3 f#5:3 e5:10', 'c#4:16'],
      ['C:16', 'r:2 c2:6 r:2 g2:6', 'e5:3 g5:3 c6:6 b5:4', 'e4:16'],
      ['Am6:16', 'r:2 a2:6 r:2 e2:6', 'a5:3 g5:3 f#5:6 e5:4', 'c4:8 e4:8'],
      ['Bsus:8 B7:8', 'r:2 b2:6 r:2 b2:6', 'e5:8 d#5:8', 'f#4:16'],
    ]],
    [{ u: 0.32, inst: ['hum', 'vibes', 'strings'], pad: 0.8, dyn: 0.85 }, [
      ['Em:16', 'e2:16', 'r:4 b4:4 e5:8', 'g4:16'],
      ['Em:16', 'e2:16', 'r:8 b5:8', 'e4:16'],
    ]],
  ],
}
export const OPENING_NAME = OPENING.name

/**
 * Žalozpěv po dopadu obřího žaludu: pomalá skladba pro syntetické smyčce v d moll (asi minuta).
 * Tři díly: nářek, který po krocích stoupá a v půli se zlomí; vzpomínka v F dur, kde se přidá druhý hlas a melodie
 * vystoupá nejvýš; a návrat, ve kterém z té výšky po kvintách klesá zpátky. Běžná hudba na tu dobu utichne.
 */
function elegyScore(): Score {
  const LEN = 3.2
  const D = (semi: number) => 146.83 * Math.pow(2, semi / 12)
  // Akordy (půltóny od malého d). Tři takty s A mají zadrženou kvartu, kterou rozvede melodie.
  const Dm = [0, 7, 15], Bb = [-4, 3, 12], Gm = [-7, 0, 8], A = [-5, 2, 12], F = [-9, -2, 7], C = [-2, 5, 14]
  const chords = [Dm, Bb, Gm, A, Dm, Bb, C, Dm, F, C, Dm, Bb, Gm, A, Dm, Bb, Gm, A, Dm, [0, 7, 12]]
  // Melodie: [takt, doba 0–1, délka v taktech, půltón].
  const tune: [number, number, number, number][] = [
    [0, 0, 0.66, 19], [0, 0.66, 0.34, 20], [1, 0, 0.66, 22], [1, 0.66, 0.34, 24], [2, 0, 0.66, 24], [2, 0.66, 0.34, 20],
    [3, 0, 0.5, 24], [3, 0.5, 0.5, 23], [4, 0, 0.66, 24], [4, 0.66, 0.34, 27], [5, 0, 0.5, 29], [5, 0.5, 0.5, 27],
    [6, 0, 0.66, 26], [6, 0.66, 0.34, 22], [7, 0, 1, 24],
    [8, 0, 0.66, 19], [8, 0.66, 0.34, 22], [9, 0, 0.66, 26], [9, 0.66, 0.34, 24], [10, 0, 0.66, 27], [10, 0.66, 0.34, 29],
    [11, 0, 0.5, 32], [11, 0.5, 0.5, 31], [12, 0, 0.66, 29], [12, 0.66, 0.34, 32], [13, 0, 0.5, 36], [13, 0.5, 0.5, 35],
    [14, 0, 0.66, 36], [14, 0.66, 0.34, 31], [15, 0, 0.5, 32], [15, 0.5, 0.5, 27], [16, 0, 0.66, 29], [16, 0.66, 0.34, 24],
    [17, 0, 0.5, 26], [17, 0.5, 0.5, 23], [18, 0, 0.66, 27], [18, 0.66, 0.34, 26], [19, 0, 1.4, 24],
  ]
  // Druhý hlas od vzpomínky dál: jeden dlouhý tón na takt.
  const second = [15, 17, 19, 24, 20, 19, 27, 24, 20, 19, 19, 19]
  const events: Ev[] = []
  chords.forEach((ch, i) => {
    const last = i === chords.length - 1, d = LEN * (last ? 1.6 : 1.02)
    events.push({ t: i * LEN, play: (dest, w) => {
      strings(dest, w, D(ch[0] - 12), d, 0.05)
      // U zadržené kvarty drží střední hlas jen půl taktu; rozvod do tercie zazní v melodii.
      for (const n of ch) strings(dest, w, D(n), ch === A && n === 12 ? d / 2 : d, 0.034)
    } })
  })
  for (const [b, at, len, n] of tune) events.push({ t: (b + at) * LEN, play: (dest, w) => strings(dest, w, D(n), len * LEN * 0.96, 0.06) })
  second.forEach((n, i) => events.push({ t: (8 + i) * LEN, play: (dest, w) => strings(dest, w, D(n), LEN * (i === second.length - 1 ? 1.5 : 0.98), 0.036) }))
  events.sort((a, b) => a.t - b.t)
  return { name: ELEGY_NAME, group: 'Starý dub', when: 'Dopad obřího žaludu', dur: chords.length * LEN + 2, gain: 1, events }
}

const SEASON_DEFS: Record<SeasonName, ScoreDef> = { spring: SPRING, summer: SUMMER, autumn: AUTUMN, winter: WINTER }
let scores: Score[] | null = null
function allScores(): Score[] { return (scores ??= [...Object.values(SEASON_DEFS).map(buildScore), buildScore(BEAR_SLEEP), buildScore(OPENING), elegyScore()]) }

/** Psané skladby s délkou ve vteřinách (pro testy a ladění). */
export function scoreList(): { name: string; seconds: number; notes: number }[] {
  return allScores().map(q => ({ name: q.name, seconds: q.dur, notes: q.events.length }))
}

/** Právě hraná psaná skladba: odkdy, kam až je naplánovaná a do kdy zní. */
let playing: { score: Score; t0: number; i: number; end: number; bus: GainNode } | null = null
/** Skladba, která čeká, až dozní žalozpěv. */
let queued = ''

function stopScore(fade: number): void {
  queued = ''
  if (!playing || !ctx) return
  playing.bus.gain.setTargetAtTime(0, ctx.currentTime, fade)
  playing = null
}

/** Spustí psanou skladbu místo všeho, co hraje; skládaná hudba naváže po odmlce. */
function startScore(name: string, lead: number): boolean {
  const c = ensure(), bus = musicBus()
  const score = allScores().find(q => q.name === name)
  if (!c || !bus || !score || c.state !== 'running') return false
  stopScore(0.3)
  if (pieceBus) { pieceBus.gain.setTargetAtTime(0, c.currentTime, 0.6); pieceBus = null }
  piece = null; wished = null
  const out = c.createGain(); out.gain.value = score.gain; out.connect(bus)
  const t0 = c.currentTime + lead
  playing = { score, t0, i: 0, end: t0 + score.dur, bus: out }
  nextBar = playing.end + 4
  pumpScore()
  return true
}

/** Naplánuje další kousek psané skladby. Vrací, jestli nějaká zní. */
function pumpScore(): boolean {
  if (!ctx || !playing) return false
  const p = playing, now = ctx.currentTime
  while (p.i < p.score.events.length && p.t0 + p.score.events[p.i].t < now + 1.5) {
    const ev = p.score.events[p.i++], at = p.t0 + ev.t
    // Co se nestihlo (uspaná záložka), se přeskočí, ať se tóny nenahrnou na sebe.
    if (at > now - 0.2) ev.play(p.bus, Math.max(at, now + 0.01))
  }
  if (now < p.end) return true
  playing = null
  if (nextBar < now + 3) nextBar = now + 3
  if (queued) { const q = queued; queued = ''; startScore(q, 1.5); return true }
  return false
}

/** Žalozpěv po dopadu obřího žaludu. Rozehraný se nevrství: nový ho vystřídá. */
export function elegy(lead = 1.4): void { startScore(ELEGY_NAME, lead) }

let cueSeason: SeasonName | null = null, cueTurn = -1
/** Úvodní skladba už v této partii zazněla (nebo čeká ve frontě). */
let opened = false
/**
 * Hra hlásí roční období a tah. Když se období během hry přehoupne, zazní jeho skladba (jednou, pak hudba pokračuje
 * podle nálady). Načtení jiné hry nebo skok v tazích nic nespustí; žalozpěv se nepřeruší, skladba počká, až dozní.
 * Hráči, jehož rod zimu prospí (`asleep`, medvědi), zazní na začátku zimy místo Zimního mrazu jeho ukolébavka.
 * V prvním tahu partie zazní jednou úvodní skladba; když zvuk ještě spí, zkusí se to při dalším hlášení znovu.
 */
export function setMusicSeason(season: SeasonName | null, turn: number, asleep = false): void {
  const turned = !!season && !!cueSeason && season !== cueSeason && turn > cueTurn && turn <= cueTurn + 2
  cueSeason = season; cueTurn = turn
  if (turn !== 1) opened = false
  else if (!opened && mood !== 'menu') {
    if (playing?.score.name === ELEGY_NAME) { queued = OPENING.name; opened = true } else opened = startScore(OPENING.name, 1.6)
  }
  if (!turned || !season || mood === 'menu') return
  const name = season === 'winter' && asleep ? BEAR_SLEEP.name : SEASON_DEFS[season].name
  if (playing?.score.name === ELEGY_NAME) queued = name
  else startScore(name, 1.2)
}

function startMusic(): void {
  if (!ctx) return
  nextBar = ctx.currentTime + 0.4
  scheduleBar()
  musicTimer = window.setInterval(scheduleBar, 300)
}
