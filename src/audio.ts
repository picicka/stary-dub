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
  if (musicTimer === null && !held) startMusic()
}

/** Úvodní filmeček drží hudbu zpátky, dokud nevyraší klíček (jinak by ji spustil první klik). */
let held = false
let wind: { g: GainNode; stop: () => void } | null = null
/**
 * Zvuk úvodního filmečku. `wait`: hudba čeká. `wind`: začne foukat (šum přes pásmovou propust, poryvy dělají dva pomalé
 * oscilátory). `music`: vítr utichne a zazní úvodní skladba. `off`: všechno z filmečku skončí a hudba jde podle hry.
 */
export function introSound(step: 'wait' | 'wind' | 'music' | 'off'): void {
  if (step === 'wait') { held = true; return }
  const c = ensure()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  if (step === 'wind') {
    if (wind || !sfxGain) return
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.7
    const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.2, c.currentTime, 0.8)
    const lfos = ([[0.13, 260, f.frequency], [0.31, 0.09, g.gain]] as const).map(([hz, depth, to]) => {
      const o = c.createOscillator(), og = c.createGain()
      o.frequency.value = hz; og.gain.value = depth; o.connect(og); og.connect(to); o.start()
      return o
    })
    src.connect(f); f.connect(g); g.connect(sfxGain); src.start()
    wind = { g, stop: () => { for (const n of [src, ...lfos]) n.stop(c.currentTime + 4) } }
    return
  }
  if (wind) { wind.g.gain.cancelScheduledValues(c.currentTime); wind.g.gain.setTargetAtTime(0, c.currentTime, 0.7); wind.stop(); wind = null }
  if (!held) return
  held = false
  if (musicTimer === null) startMusic()
  if (step === 'music') startScore(OPENING_NAME, 0.2)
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
  // Žalud zapadne do praskliny: duté ťuknutí a drobné dokutálení.
  drop: (t, d) => { tone(d, t, { f: 520, d: 0.07, slide: 0.5, type: 'triangle', v: 0.3 }); noise(d, t, 0.05, 0.3, 1800); tone(d, t, { f: 300, t: 0.12, d: 0.05, slide: 0.6, type: 'triangle', v: 0.14 }) },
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
const pieceSeconds = (p: Piece) => (p.prog.length * p.rounds + 0.55) * p.beat * 8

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
  // Psaná skladba ze střídání (bez vlastní chvíle) patří k náladě, takže končí s ní.
  if (m === 'menu' || (playing && !playing.score.when)) stopScore(0.5)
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
      // Mezi skládané skladby se občas zařadí psaná skladba téže nálady, která nemá vlastní chvíli (ne dvakrát po sobě).
      const extra = wished ? [] : allScores().filter(q => !q.when && q.group === MOOD_NAMES[mood] && q.name !== lastPiece)
      const pickScore = extra[Math.floor(Math.random() * extra.length)]
      if (pickScore && Math.random() < 0.12 * extra.length && startScore(pickScore.name, 0.5)) { lastPiece = pickScore.name; return }
      piece = wished ?? pickPiece(); wished = null; lastPiece = piece.name; melody = compose(piece); bar = 0
      pieceBus = ctx.createGain(); pieceBus.gain.value = 1; pieceBus.connect(bus)
    }
    const p = piece, out = pieceBus!
    const total = p.prog.length * p.rounds
    const deg = (d: number, oct = 0) => p.base * Math.pow(2, (p.scale[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct)) / 12)
    const root = p.prog[bar % p.prog.length]
    const t = Math.max(nextBar, ctx.currentTime + 0.05)
    if (bar === 0) pieceStart = t
    const round = Math.floor(bar / p.prog.length)
    const last = bar === total - 1
    // Závěr: předposlední takt zpomalí, poslední se rozšíří a akord v něm doznívá déle.
    const beat = p.beat * (last ? 1.4 : bar === total - 2 ? 1.15 : 1), len = beat * 8, hold = last ? 1.5 : 0.96
    // Podklad: bordun a kvinta, v dalších kolech i tercie.
    pad(out, t, deg(root, 0), len * hold, 0.26)
    pad(out, t, deg(root + 4, 0), len * hold, 0.12)
    if (round >= 1) pad(out, t, deg(root + 2, 1), len * hold, 0.07)
    if (last) pad(out, t, deg(root, -1), len * hold, 0.16)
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
      let run = 1
      while (i + run < 8 && m[i + run] === null && (last || run < 3)) run++
      const f = deg(n, p.lead === 'horn' ? 1 : 2), tt = t + i * beat, d = beat * run * 0.92
      if (p.lead === 'flute') flute(out, tt, f, d, 0.11)
      else if (p.lead === 'horn') horn(out, tt, f, d, 0.1)
      else { pluck(out, tt, f, 0.15); if (round >= 1) pluck(out, tt, f * 2, 0.04) }
    }
    // Bubny ve válce.
    if (p.drums === 'march') for (const i of last ? [0, 4] : [0, 3, 4, 6]) drum(out, t + i * beat, i === 0 ? 0.5 : 0.3)
    if (p.drums === 'siege') { drum(out, t, 0.6, 40); drum(out, t + beat * 4, 0.4, 40); if (bar % 2) drum(out, t + beat * 7, 0.28, 55) }
    bar++
    nextBar = t + len
    if (bar >= total) {
      // Skladba dohrála: chvíle ticha a pak další.
      piece = null; pieceBus = null
      nextBar += 7 + Math.random() * 5
    }
  }
}

// ---------------------------------------------------------------- psané skladby
// Čtyři roční období a žalozpěv. Na rozdíl od skládané hudby jsou zapsané notu po notě a plánují se po kouscích.
// Všechny drží náladu žalozpěvu: pomalé tempo, dlouhé plochy smyčců, pod nimi hluboká kytara, elektrické piano
// nebo kráčející bas, melodie o pár tónech. Skladby bez vlastní chvíle (Stopy v jehličí, Noční lov, Světlušky,
// Tanec kolem ohně) smějí být rychlejší a mají víc nástrojů; střídají se se skládanou hudbou podle nálady hry.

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
/** Piano: tvrdší úder kladívka, tón rychle zeslábne a dlouho doznívá. */
const piano = (dest: AudioNode, t: number, f: number, d: number, v: number) => {
  voice(dest, t, f, 0.03, { type: 'triangle', v, attack: 0.004, release: Math.min(2.2, d + 1.1) })
  voice(dest, t, f, 0.02, { type: 'sawtooth', v: v * 0.35, attack: 0.003, release: 0.45, cutoff: Math.min(2400, f * 6), detune: 4 })
  voice(dest, t, f * 2, 0.02, { type: 'sine', v: v * 0.2, attack: 0.003, release: 0.6 })
}
/** Klarinet: dutý tón z obdélníkové vlny přes dolní propust. */
const clar = (dest: AudioNode, t: number, f: number, d: number, v: number) => voice(dest, t, f, d, { type: 'square', v, attack: 0.06, release: 0.25, cutoff: 1100, vibrato: f * 0.003 })
type Inst = 'strings' | 'twang' | 'epiano' | 'vibes' | 'glass' | 'upright' | 'hum' | 'piano' | 'clar' | 'flute' | 'horn'
const INST: Record<Inst, { play: (dest: AudioNode, t: number, f: number, d: number, v: number) => void; v: number }> = {
  strings: { play: strings, v: 0.06 }, twang: { play: twang, v: 0.12 }, epiano: { play: epiano, v: 0.1 },
  vibes: { play: vibes, v: 0.1 }, glass: { play: glass, v: 0.04 }, upright: { play: upright, v: 0.085 }, hum: { play: hum, v: 0.11 }, piano: { play: piano, v: 0.1 },
  clar: { play: clar, v: 0.045 }, flute: { play: flute, v: 0.09 }, horn: { play: horn, v: 0.07 },
}

interface Ev { t: number; play: (dest: AudioNode, at: number) => void }
/** Psaná skladba; gain vyrovnává její hlasitost se skládanou hudbou (měří scripts/music-check.mjs). */
interface Score { name: string; group: string; when: string; dur: number; gain: number; events: Ev[] }

/**
 * Úsek skladby: délka šestnáctiny ve vteřinách, nástroj každého hlasu, síla smyčcové plochy pod akordy (0 = žádná),
 * bicí (snap = lusknutí na druhou a čtvrtou dobu, heart = tlukot, drive = buben v kroku 3 + 3 + 2 s virblem a činelkou) a vzdálené hřmění na začátku taktu.
 */
interface Part { u: number; inst: Inst[]; pad?: number; perc?: 'snap' | 'heart' | 'drive'; rumble?: boolean; dyn?: number }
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
      if (part.perc === 'drive') {
        for (const [k, v] of [[0, 0.3], [6, 0.18], [8, 0.26]]) add(start + k * u, (d, w) => drum(d, w, v * dyn, 44))
        for (const k of [4, 12]) add(start + k * u, (d, w) => noise(d, w, 0.09, 0.16 * dyn, 1700))
        for (const k of [2, 6, 10, 14]) add(start + k * u, (d, w) => noise(d, w, 0.03, 0.06 * dyn, 6000))
      }
      if (part.rumble) add(start, (d, w) => { noise(d, w, 2.6, 0.2 * dyn, 150); noise(d, w + 0.5, 2.2, 0.12 * dyn, 90) })
      t0 += BAR * u
    })
  }
  events.sort((a, b) => a.t - b.t)
  return { name: def.name, group: def.group ?? 'Roční období', when: def.when, dur: t0 + 3.5, gain: 1, events }
}

export type SeasonName = 'spring' | 'summer' | 'autumn' | 'winter'

/** Doprovodný vzorec taktu: tóny a délky se opakují dokola, dokud takt není plný (r je pomlka). */
const pat = (notes: string, rhythm: string): string => {
  const n = notes.split(' '), r = rhythm.split(' ').map(Number), out: string[] = []
  for (let i = 0, at = 0; at < BAR; at += r[i % r.length], i++) out.push(`${n[i % n.length]}:${r[i % r.length]}`)
  return out.join(' ')
}
const REST = 'r:16'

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
    [{ u: 0.22, inst: ['epiano', 'strings', 'clar'] }, [
      ['C:16', 'c3:4 g3:4 e3:4 g3:4', 'g4:10 c5:6', 'e4:16'],
      ['G/b:16', 'b2:4 g3:4 d3:4 g3:4', 'b4:10 d5:6', 'd4:16'],
      ['Am:16', 'a2:4 e3:4 c3:4 e3:4', 'c5:10 e5:6', 'e4:16'],
      ['F:16', 'f2:4 f3:4 c3:4 f3:4', 'f5:8 e5:4 c5:4', 'c4:16'],
      ['Dm:16', 'd3:4 a3:4 f3:4 a3:4', 'd5:10 f5:6', 'f4:16'],
      ['Esus:8 E:8', 'e2:4 e3:4 b2:4 e3:4', 'e5:8 g#5:8', 'a3:8 g#3:8'],
      ['A:16', 'a2:4 e3:4 c#3:4 e3:4', 'a5:16', 'c#4:16'],
      ['F:16', 'f2:4 f3:4 c3:4 f3:4', 'a5:8 g5:4 f5:4', 'c4:16'],
    ]],
    // Voda se rozběhne: piano teče v osminách, nápěv zpívá flétna, klarinet drží spodek a nahoře kape sklo.
    [{ u: 0.22, inst: ['epiano', 'flute', 'clar', 'glass'], pad: 0.7 }, [
      ['Am:16', pat('a2 e3 a3 c4 e4 c4 a3 e3', '2'), 'e5:8 a5:8', 'c4:16', REST],
      ['Em/g:16', pat('g2 e3 g3 b3 e4 b3 g3 e3', '2'), 'g5:12 e5:4', 'b3:16', 'r:8 b5:4 e6:4'],
      ['F:16', pat('f2 c3 f3 a3 c4 a3 f3 c3', '2'), 'f5:8 a5:4 c6:4', 'a3:16', REST],
      ['C/e:16', pat('e2 c3 e3 g3 c4 g3 e3 c3', '2'), 'g5:16', 'c4:16', 'r:8 g5:4 c6:4'],
      ['Dm:16', pat('d3 a3 d4 f4 a4 f4 d4 a3', '2'), 'f5:8 a5:8', 'd4:16', REST],
      ['Am/c:16', pat('c3 a3 c4 e4 a4 e4 c4 a3', '2'), 'e5:12 c5:4', 'c4:16', 'r:8 e6:8'],
      ['F:16', pat('f2 c3 f3 a3 c4 a3 f3 c3', '2'), 'd5:8 c5:4 a4:4', 'a3:16', REST],
      ['Esus:8 E:8', pat('e2 b2 e3 a3 b3 g#3 e3 b2', '2'), 'b4:16', 'a3:8 g#3:8', REST],
    ]],
    // Led povolil podruhé, teď i s flétnou; pak se zatáhne a skladba ve zpomalení dozní.
    [{ u: 0.22, inst: ['epiano', 'strings', 'flute'] }, [
      ['A:16', 'a2:4 e3:4 c#3:4 e3:4', 'a5:16', 'c#6:8 e6:8'],
      ['F:16', 'f2:4 f3:4 c3:4 f3:4', 'a5:8 g5:4 f5:4', 'c6:16'],
    ]],
    [{ u: 0.26, inst: ['epiano', 'strings', 'flute'], pad: 0.7 }, [['Am:16', 'a2:4 e3:4 c3:4 e3:4', 'e5:16', 'e5:8 c5:8']]],
    [{ u: 0.3, inst: ['epiano', 'strings', 'flute'], pad: 0.7 }, [
      ['Am:16', 'a2:16', 'a4:16', 'a4:16'],
      ['Am:16', 'r:8 a2:8', 'r:16', 'r:16'],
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
    // Bouřka se blíží: nový díl od subdominanty, nápěv hraje klarinet, piano přisekává septakordy před dobou.
    [{ u: 0.17, inst: ['upright', 'clar', 'piano', 'piano', 'vibes'], pad: 0.6, perc: 'snap' }, [
      ['Gm:16', 'g2:4 bb2:4 d3:4 e3:4', 'r:4 d5:4 bb4:8', pat('r f4', '6 2'), pat('r bb3', '6 2'), REST],
      ['Gm:16', 'f3:4 d3:4 bb2:4 g2:4', 'g4:12 bb4:4', pat('r f4', '6 2'), pat('r bb3', '6 2'), REST],
      ['Dm:16', 'd2:4 f2:4 a2:4 b2:4', 'a4:8 f4:4 d4:4', pat('r f4', '6 2'), pat('r c4', '6 2'), REST],
      ['Dm:16', 'c3:4 a2:4 f2:4 d2:4', 'r:8 a4:4 d5:4', pat('r f4', '6 2'), pat('r c4', '6 2'), 'r:8 f5:2 d5:2 a4:4'],
      ['Bb7:16', 'bb2:4 d3:4 f3:4 ab3:4', 'f5:6 d5:2 bb4:8', pat('r ab4', '6 2'), pat('r d4', '6 2'), REST],
      ['A7:16', 'a2:4 c#3:4 e3:4 g3:4', 'e5:6 c#5:2 a4:8', pat('r g4', '6 2'), pat('r c#4', '6 2'), REST],
      ['Dm:16', 'd3:4 c3:4 a2:4 f2:4', 'd5:8 a4:8', pat('r f4', '6 2'), pat('r c4', '6 2'), REST],
      ['A7:16', 'a2:4 g2:4 e2:4 c#2:4', 'g4:8 e4:8', pat('r g4', '6 2'), pat('r c#4', '6 2'), 'r:8 c#5:2 e5:2 g5:4'],
    ]],
    [{ u: 0.17, inst: ['upright', 'vibes', 'strings'], pad: 0.7, perc: 'snap' }, su(
      ['r:10 d5:2 f5:4', 'r:16', 'r:8 bb4:2 d5:2 g5:4', 'r:16', 'r:8 f5:4 d5:4'],
      ['a4:16', 'a4:8 c5:8', 'd5:16', 'd5:8 a4:8', 'ab4:16']).slice(0, 5)],
    [{ u: 0.17, inst: ['upright', 'vibes', 'strings'], pad: 0.7, perc: 'snap', rumble: true }, [[SU_CH[5], SU_BASS[5], 'c#5:4 e5:4 g5:4 bb5:4', 'g4:16']]],
    [{ u: 0.17, inst: ['upright', 'vibes', 'strings'], pad: 0.7, perc: 'snap' }, [[SU_CH[6], SU_BASS[6], 'a5:8 r:8', 'f4:16'], [SU_CH[7], SU_BASS[7], 'r:16', 'd4:16']]],
    // Závěr: ještě jednou dominanta ve zpomalení, pak bouřka dorazí – poslední akord pod hřměním.
    [{ u: 0.2, inst: ['upright', 'vibes'], pad: 0.7, perc: 'snap' }, [['A7:16', 'a2:4 g2:4 e2:4 c#2:4', 'r:8 e5:4 c#5:4']]],
    [{ u: 0.24, inst: ['upright', 'vibes'], pad: 0.8, rumble: true }, [
      ['Dm:16', 'd2:16', 'r:4 a4:4 d5:8'],
      ['Dm:16', 'r:8 d2:8', 'r:8 a5:8'],
    ]],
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
    ]],
    // Druhý díl od a moll: nápěv převezme klarinet, smyčce drží klesající linku a vibrafon padá jako listí.
    [{ u: 0.22, inst: ['twang', 'strings', 'clar', 'vibes'] }, [
      ['Am:16', 'a2:8 e2:4 g2:4', 'c5:16', 'e4:8 a4:8', 'r:8 e5:2 c5:2 a4:4'],
      ['Em:16', 'e2:8 b2:4 g2:4', 'b4:16', 'g4:12 e4:4', REST],
      ['F:16', 'f2:8 c3:4 a2:4', 'a4:16', 'f4:8 a4:4 c5:4', 'r:8 c6:2 a5:2 f5:4'],
      ['C:16', 'c2:8 g2:4 a2:4', 'g4:16', 'e4:16', REST],
      ['Dm:16', 'd2:8 a2:4 f2:4', 'a4:16', 'f4:8 a4:8', 'r:8 a5:2 f5:2 d5:4'],
      ['Am:16', 'a2:8 e2:4 g2:4', 'a4:16', 'e4:8 c4:8', REST],
      ['Fm:16', 'f2:8 c3:4 ab2:4', 'ab4:16', 'ab4:12 f4:4', 'r:8 c6:2 ab5:2 f5:4'],
      ['Gsus:8 G:8', 'g2:8 d3:4 b2:4', 'g4:16', 'c5:8 b4:8', REST],
    ]],
    [{ u: 0.22, inst: ['twang', 'strings', 'glass'] }, [['Fm:16', 'f2:8 c3:4 ab2:4', 'ab4:12 f4:4', 'r:8 c6:4 ab5:4']]],
    // Závěr ve zpomalení: tercie zůstane viset a kytara se ozve ještě jednou.
    [{ u: 0.27, inst: ['twang', 'strings', 'glass', 'clar'] }, [
      ['C:16', 'c2:8 g2:8', 'e4:16', 'r:8 e6:8', 'g4:16'],
      ['C:16', 'r:8 c2:8', 'e4:16', 'r:16', 'r:16'],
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
    // Nejhlubší mráz: tlukot ustane, piano odbíjí osamělé tóny mimo dobu a hluboko pod smyčci jde klarinet.
    [{ u: 0.25, inst: ['strings', 'glass', 'piano', 'clar'] }, [
      ['Bbm:16', 'db5:16', 'r:16', 'r:4 f4:6 db5:6', 'f3:16'],
      ['Fm:16', 'c5:16', 'r:8 ab5:8', 'r:4 c4:6 ab4:6', 'ab3:16'],
      ['Gb:16', 'bb4:8 db5:8', 'r:16', 'r:4 db4:6 bb4:6', 'gb3:16'],
      ['Db:16', 'ab4:16', 'r:8 f5:4 ab5:4', 'r:4 ab3:6 f4:6', 'f3:16'],
      ['Bbm:16', 'f4:8 bb4:8', 'r:16', 'r:4 f4:6 db5:6', 'db4:16'],
      ['Csus:8 C:8', 'f4:8 e4:8', 'r:16', 'r:4 g4:6 e4:6', 'c4:16'],
    ]],
    // Závěr ve zpomalení: sklo sestoupí, piano uhodí hluboké f a ještě jednou do ticha.
    [{ u: 0.29, inst: ['strings', 'glass', 'piano'] }, [['Fm:16', 'f4:16', 'r:4 c6:4 ab5:4 f5:4', 'f2:16']]],
    [{ u: 0.32, inst: ['strings', 'glass', 'piano'] }, [['Fm:16', 'f3:16', 'r:8 c6:8', 'r:8 f2:8']]],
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
    // Sen: kolébání vystoupá do As dur, pod ním zpívá klarinet a vibrafon občas cinkne.
    [{ u: 0.27, inst: ['hum', 'epiano', 'clar', 'vibes'], pad: 0.6, perc: 'heart' }, [
      ['Ab:16', 'ab2:8 eb2:8', 'eb5:6 c5:2 ab4:8', 'c4:16', REST],
      ['Fm:16', 'f2:8 c3:8', 'c5:6 ab4:2 f4:8', 'ab3:8 c4:8', 'r:12 c6:4'],
      ['Cm:16', 'c2:8 g2:8', 'g4:6 eb4:2 c4:8', 'eb4:16', REST],
      ['Ab:16', 'ab2:8 eb2:8', 'ab4:6 c5:2 eb5:8', 'c4:8 eb4:8', 'r:12 ab5:4'],
      ['Db:16', 'db2:8 ab2:8', 'f5:6 db5:2 ab4:8', 'f4:16', REST],
      ['Gsus:8 G:8', 'g2:8 d3:8', 'g4:6 f4:2 d4:8', 'c4:8 b3:8', 'r:12 g5:4'],
    ]],
    [{ u: 0.31, inst: ['hum', 'epiano', 'glass'], pad: 0.7 }, [
      ['Gsus:8 G:8', 'g2:16', 'c4:8 b3:8', 'r:16'],
      ['Cm:16', 'c2:16', 'c4:6 eb4:2 g4:8', 'r:16'],
      ['Cm:16', 'c2:16', 'c4:16', 'r:4 g5:4 eb5:4 c5:4'],
    ]],
    [{ u: 0.35, inst: ['hum', 'epiano', 'glass'], pad: 0.7 }, [['Cm:16', 'r:8 c2:8', 'r:16', 'r:16']]],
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
    // Mlha se na chvíli zvedne: nápěv zpívá klarinet, vibrafon a piano se ozývají jen na koncích taktů.
    [{ u: 0.28, inst: ['upright', 'vibes', 'strings', 'clar', 'piano'], pad: 0.6, dyn: 0.85 }, [
      ['C:16', 'r:2 c2:6 r:2 g2:6', 'r:16', 'g4:16', 'e5:6 g5:2 c5:8', 'r:12 g5:4'],
      ['Am:16', 'r:2 a2:6 r:2 e2:6', 'r:10 e5:6', 'e4:16', 'c5:6 e5:2 a4:8', 'r:16'],
      ['Em:16', 'r:2 e2:6 r:2 b2:6', 'r:16', 'g4:8 b4:8', 'b4:12 g4:4', 'r:12 e5:4'],
      ['C:16', 'r:2 c2:6 r:2 g2:6', 'r:10 b5:6', 'e4:16', 'g4:6 c5:2 e5:8', 'r:16'],
      ['Am6:16', 'r:2 a2:6 r:2 e2:6', 'r:16', 'f#4:16', 'f#5:6 e5:2 c5:8', 'r:12 f#5:4'],
      ['Bsus:8 B7:8', 'r:2 b2:6 r:2 b2:6', 'r:10 a5:6', 'e4:8 d#4:8', 'b4:16', 'r:8 b5:8'],
    ]],
    [{ u: 0.32, inst: ['hum', 'vibes', 'strings'], pad: 0.8, dyn: 0.85 }, [
      ['Em:16', 'e2:16', 'r:4 b4:4 e5:8', 'g4:16'],
      ['Em:16', 'e2:16', 'r:8 b5:8', 'e4:16'],
    ]],
    [{ u: 0.36, inst: ['hum', 'vibes', 'strings'], pad: 0.8, dyn: 0.85 }, [['Em:16', 'r:8 e2:8', 'r:16', 'e4:16']]],
  ],
}
export const OPENING_NAME = OPENING.name

// Stopy v jehličí, g moll: střídání rukou na pianu. Levá ruka bije hluboký tón na dobu, pravá odpovídá dvojzvukem
// mimo dobu, takže se ruce pravidelně střídají po osminách. Nejdřív piano samo, pak nad ním dlouhá melodie smyčců,
// ve třetím dílu pravá ruka vystoupá o oktávu a rozloží dvojzvuk. Pak se vše zopakuje rychleji a s tlukotem: skladba
// díl od dílu zrychluje (šestnáctina 0,21 → 0,145 s), vystoupá k vrcholu a závěr se rozšíří do dlouhého akordu.
const TR_PIANO: Inst[] = ['piano', 'piano', 'piano', 'strings']
/** Takt střídání: bas levé ruky (čtyři doby) a dva hlasy pravé ruky (čtyři údery o osminu později). */
const hands = (ch: string, left: string, top: string, low: string, tune = 'r:16'): BarDef => {
  const off = (v: string) => { const n = v.split(' '), at = (i: number) => n[i % n.length]; return `r:2 ${at(0)}:4 ${at(1)}:4 ${at(2)}:4 ${at(3)}:2` }
  return [ch, left.split(' ').map(n => `${n}:4`).join(' '), off(top), off(low), tune]
}
/** Díl, ve kterém pravá ruka vystoupá o oktávu a rozloží dvojzvuk. */
const TR_HIGH: BarDef[] = [
  hands('Eb:16', 'eb2 eb2 bb2 eb2', 'g4 bb4', 'eb4', 'g5:16'),
  hands('F:16', 'f2 f2 c3 f2', 'a4 c5', 'f4', 'a5:12 f5:4'),
  hands('D7/f#:16', 'f#2 f#2 d2 f#2', 'a4 c5 a4 d5', 'd4', 'f#5:8 a5:8'),
  hands('Gm:16', 'g2 g2 d2 g2', 'bb4 d5', 'g4', 'g5:16'),
]
const TRACKS: ScoreDef = {
  name: 'Stopy v jehličí', when: '', group: 'Mír', parts: [
    [{ u: 0.21, inst: TR_PIANO, pad: 0, dyn: 0.9 }, [
      ['Gm:16', 'g2:4 g2:4 g2:4 g2:4', 'r:16', 'r:16', 'r:16'],
      hands('Gm:16', 'g2 g2 g2 g2', 'd4', 'bb3'),
      hands('Eb/g:16', 'g2 g2 g2 g2', 'eb4', 'bb3'),
      hands('D/f#:16', 'f#2 f#2 f#2 d2', 'd4', 'a3'),
    ]],
    [{ u: 0.19, inst: TR_PIANO, pad: 0.5 }, [
      hands('Gm:16', 'g2 g2 g2 d2', 'd4', 'bb3', 'd5:12 bb4:4'),
      hands('Gm:16', 'g2 g2 g2 d2', 'd4', 'bb3', 'g4:16'),
      hands('Cm:16', 'c3 c3 c3 g2', 'eb4', 'c4', 'eb5:12 c5:4'),
      hands('Gm:16', 'g2 g2 g2 d2', 'd4', 'bb3', 'd5:16'),
      hands('Eb:16', 'eb2 eb2 eb2 bb2', 'eb4', 'bb3', 'g5:8 f5:4 eb5:4'),
      hands('Cm:16', 'c3 c3 c3 g2', 'eb4', 'c4', 'eb5:8 d5:4 c5:4'),
      hands('Dsus:8 D:8', 'd2 d2 d2 d2', 'd4', 'g3 g3 f#3 f#3', 'd5:8 c5:4 a4:4'),
      hands('Gm:16', 'g2 g2 g2 d2', 'd4', 'bb3', 'bb4:16'),
    ]],
    [{ u: 0.175, inst: TR_PIANO, pad: 0.7 }, TR_HIGH],
    // Druhé kolo: rychleji, s tlukotem, bas kývá mezi základem a kvintou a melodie jde o oktávu výš.
    [{ u: 0.16, inst: TR_PIANO, pad: 0.6, perc: 'heart' }, [
      hands('Gm:16', 'g2 d2 g2 d2', 'd4 g4', 'bb3', 'd5:12 bb4:4'),
      hands('Gm:16', 'g2 d2 g2 d2', 'd4 g4', 'bb3', 'g5:16'),
      hands('Cm:16', 'c3 g2 c3 g2', 'eb4 g4', 'c4', 'eb5:12 g5:4'),
      hands('Gm:16', 'g2 d2 g2 d2', 'd4 g4', 'bb3', 'd5:8 g5:8'),
      hands('Eb:16', 'eb2 bb2 eb2 bb2', 'eb4 g4', 'bb3', 'bb5:8 g5:4 eb5:4'),
      hands('Cm:16', 'c3 g2 c3 g2', 'eb4 g4', 'c4', 'c6:8 bb5:4 g5:4'),
      hands('Dsus:8 D:8', 'd2 a2 d2 a2', 'd4 a4', 'g3 g3 f#3 f#3', 'a5:8 f#5:8'),
      hands('Gm:16', 'g2 d2 g2 d2', 'd4 g4', 'bb3', 'g5:16'),
    ]],
    // Vrchol místo opakování: nové čtyři takty, pravá ruka rozkládá akord přes oktávu a melodie vystoupá nejvýš.
    [{ u: 0.145, inst: TR_PIANO, pad: 0.8, perc: 'heart' }, [
      hands('Cm:16', 'c3 g2 c3 g2', 'eb4 g4 c5 g4', 'c4', 'eb5:8 g5:8'),
      hands('D7/f#:16', 'f#2 d2 f#2 d2', 'a4 c5 d5 c5', 'd4', 'a5:12 f#5:4'),
      hands('Eb:16', 'eb2 bb2 eb2 bb2', 'g4 bb4 eb5 bb4', 'eb4', 'bb5:8 g5:8'),
      hands('Dsus:8 D:8', 'd2 a2 d2 a2', 'd5 a4', 'g4 g4 f#4 f#4', 'a5:8 d6:8'),
    ]],
    // Závěr graduje: po vrcholu ještě dva takty naplno, dominanta se rozšíří (zpomalení) a poslední akord
    // zahrají obě ruce najednou; pod doznívajícími smyčci se levá ruka ozve ještě jednou v hloubce.
    [{ u: 0.155, inst: TR_PIANO, pad: 0.9, perc: 'heart' }, [
      hands('Gm:16', 'g2 d2 g2 d2', 'bb4 d5 g5 d5', 'g4', 'g5:16'),
      hands('Eb:16', 'eb2 bb2 eb2 bb2', 'g4 bb4 eb5 bb4', 'eb4', 'bb5:16'),
    ]],
    [{ u: 0.185, inst: TR_PIANO, pad: 1, perc: 'heart' }, [hands('Dsus:8 D:8', 'd2 d2 d2 d2', 'd5 a4', 'g4 g4 f#4 f#4', 'a5:8 d6:8')]],
    [{ u: 0.24, inst: TR_PIANO, pad: 1 }, [
      ['Gm:16', 'g2:16', 'd5:16', 'bb4:16', 'g5:16'],
      ['Gm:16', 'r:4 d3:4 g2:8', 'r:16', 'r:16', 'g4:16'],
    ]],
  ],
}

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
    const last = i === chords.length - 1, d = LEN * (last ? 2.2 : 1.02)
    events.push({ t: i * LEN, play: (dest, w) => {
      strings(dest, w, D(ch[0] - 12), d, 0.05)
      // Od vzpomínky dál odbíjí pod smyčci hluboké piano jako zvon.
      if (i >= 8) piano(dest, w, D(ch[0] - 12), LEN, 0.09)
      // U zadržené kvarty drží střední hlas jen půl taktu; rozvod do tercie zazní v melodii.
      for (const n of ch) strings(dest, w, D(n), ch === A && n === 12 ? d / 2 : d, 0.034)
    } })
  })
  for (const [b, at, len, n] of tune) events.push({ t: (b + at) * LEN, play: (dest, w) => strings(dest, w, D(n), len * LEN * 0.96, 0.06) })
  second.forEach((n, i) => events.push({ t: (8 + i) * LEN, play: (dest, w) => strings(dest, w, D(n), LEN * (i === second.length - 1 ? 1.5 : 0.98), 0.036) }))
  events.sort((a, b) => a.t - b.t)
  return { name: ELEGY_NAME, group: 'Starý dub', when: 'Dopad obřího žaludu', dur: chords.length * LEN + 4, gain: 1, events }
}

const symOf = (ch: string) => ch.split(' ')[0].split(':')[0]

// Noční lov, h moll (válka): stojí na rytmu, ne na zpěvné melodii. Kontrabas a buben běží v kroku 3 + 3 + 2, piano
// seká dvojzvuky mimo dobu a místo táhlého nápěvu do toho buší krátké úderné motivy kláves s odpovědí v hloubce;
// vibrafon odpovídá v mezerách. Druhý díl se rozsvítí do D dur, třetí se ztiší, pak se první vrátí hustší.
const HUNT_ACC: Record<string, [string, string, string]> = {
  Bm: ['b1 f#2 b2', 'f#4', 'd4'], G: ['g2 d2 g2', 'g4', 'b3'], A: ['a2 e2 a2', 'e4', 'c#4'], Em: ['e2 b2 e2', 'g4', 'e4'],
  'F#7': ['f#2 c#2 f#2', 'e4', 'a#3'], D: ['d2 a2 d3', 'f#4', 'd4'], 'F#sus': ['f#2 c#2 f#2', 'f#4', 'b3 r b3 r a#3 r a#3'],
}
const hunt = (ch: string, tune = REST, under = REST, echo = REST, stabs = true): BarDef => {
  const [bass, top, low] = HUNT_ACC[symOf(ch)]
  return [ch, pat(bass, '3 3 2'), stabs ? pat(`r ${top}`, '2') : REST, stabs ? pat(`r ${low}`, '2') : REST, tune, under, echo]
}
// Sloupce: akord, úderný motiv piana (krátké tóny v kroku 3 + 3 + 2 a pomlky), odpověď v hloubce, ozvěna vibrafonu.
const HUNT_A: [string, string, string, string][] = [
  ['Bm:16', 'b4:3 d5:3 f#5:2 r:2 f#5:2 d5:2 r:2', REST, REST],
  ['Bm:16', 'e5:3 d5:3 b4:2 r:8', 'r:8 b3:2 r:1 b3:2 r:1 d4:2', 'r:8 f#5:2 d5:2 b4:4'],
  ['G:16', 'b4:3 d5:3 g5:2 r:2 g5:2 d5:2 r:2', REST, REST],
  ['A:16', 'e5:3 c#5:3 a4:2 r:8', 'r:8 a3:2 r:1 a3:2 r:1 c#4:2', 'r:8 a5:2 e5:2 c#5:4'],
  ['Bm:16', 'f#5:3 b5:3 f#5:2 r:2 a5:2 f#5:2 r:2', REST, REST],
  ['Em:16', 'g5:3 e5:3 b4:2 r:8', 'r:8 e3:2 r:1 e3:2 r:1 g3:2', 'r:8 b5:2 g5:2 e5:4'],
  ['G:16', 'd5:2 r:1 d5:2 r:1 g5:2 b4:2 r:1 b4:2 r:1 d5:2', REST, REST],
  ['F#7:16', 'c#5:3 e5:3 a#4:2 r:2 f#4:2 a#4:2 c#5:2', REST, 'r:8 c#5:2 e5:2 f#5:4'],
]
const HUNT_B: [string, string, string, string][] = [
  ['D:16', 'a5:3 f#5:3 d5:2 r:2 d5:2 f#5:2 a5:2', REST, 'r:12 d6:4'],
  ['A:16', 'e5:3 c#5:3 a4:2 r:8', 'r:8 a3:2 r:1 a3:2 r:1 e4:2', REST],
  ['Em:16', 'g5:3 e5:3 b4:2 r:2 b4:2 e5:2 g5:2', REST, 'r:12 b5:4'],
  ['Bm:16', 'd5:3 c#5:3 b4:2 r:8', 'r:8 b3:2 r:1 b3:2 r:1 f#4:2', REST],
  ['G:16', 'b4:3 d5:3 g5:2 r:2 g5:2 b5:2 d6:2', REST, 'r:12 d6:4'],
  ['D:16', 'a5:3 f#5:3 d5:2 r:8', 'r:8 d4:2 r:1 d4:2 r:1 a4:2', REST],
  ['Em:16', 'e5:3 g5:3 b5:2 r:2 b5:2 g5:2 e5:2', REST, 'r:12 e6:4'],
  ['F#sus:8 F#:8', 'b5:3 b5:3 b5:2 a#5:3 a#5:3 a#5:2', REST, REST],
]
/** Obměna prvního dílu: motiv zhoustne do osmin a běhá přes oktávu. */
const HUNT_A2 = ['b4:2 d5:2 f#5:2 b5:2 r:2 b5:2 f#5:2 d5:2', 'e5:2 r:1 e5:2 r:1 d5:2 b4:2 r:6', 'g4:2 b4:2 d5:2 g5:2 r:2 g5:2 d5:2 b4:2', 'e5:2 r:1 e5:2 r:1 c#5:2 a4:2 r:6',
  'b5:3 f#5:3 d5:2 b5:3 f#5:3 d5:2', 'g5:3 e5:3 b4:2 g5:3 e5:3 b4:2', 'b5:2 a5:2 g5:2 d5:2 b5:2 a5:2 g5:2 d5:2', 'e5:3 c#5:3 a#4:2 f#5:8']
/** Ztišení uprostřed: buben ustoupí tlukotu, bas jen brnkne, piano rozkládá akord a nad ním padá pár jednotlivých úderů. */
const calm = (ch: string, root: string, arp: string, hits: string, echo = REST, low = REST): BarDef => [ch, `${root}:16`, pat(arp, '2'), REST, hits, low, echo]
const HUNT_C: BarDef[] = [
  calm('Em:16', 'e2', 'e3 b3 g4 b3', 'r:4 g4:2 a4:2 b4:2 r:6'),
  calm('Bm:16', 'b1', 'b2 f#3 d4 f#3', 'r:4 d5:2 b4:2 r:8', 'r:8 f#5:4 b5:4'),
  calm('C:16', 'c2', 'c3 g3 e4 g3', 'r:4 e5:2 d5:2 c5:2 r:6'),
  calm('F#7:16', 'f#2', 'f#3 a#3 e4 a#3', 'r:4 c#5:2 a#4:2 r:8', 'r:8 e5:4 c#5:4'),
  calm('Em:16', 'e2', 'e3 b3 g4 b3', 'r:4 b4:2 a4:2 g4:2 r:6'),
  calm('G:16', 'g2', 'g2 d3 b3 d3', 'r:4 b4:2 d5:2 r:8', 'r:8 g5:4 d5:4'),
  calm('A:16', 'a2', 'a2 e3 c#4 e3', 'r:4 c#5:2 d5:2 e5:2 r:6'),
  // Poslední takt ztišení se rozbuší zpátky do tempa.
  calm('F#sus:8 F#:8', 'f#2', 'f#3 b3 c#4 b3 f#3 a#3 c#4 a#3', 'f#5:3 f#5:3 f#5:2 f#5:2 f#5:2 f#5:2 f#5:2', REST, 'r:8 f#3:2 f#3:2 f#3:2 f#3:2'),
]
const HUNT_INST: Inst[] = ['upright', 'piano', 'piano', 'piano', 'piano', 'vibes']
const HUNT: ScoreDef = {
  name: 'Noční lov', when: '', group: 'Válka', parts: [
    [{ u: 0.13, inst: HUNT_INST, pad: 0, perc: 'drive', dyn: 0.9 }, [hunt('Bm:16', REST, REST, REST, false), hunt('Bm:16')]],
    [{ u: 0.13, inst: HUNT_INST, pad: 0, perc: 'drive' }, HUNT_A.map(([ch, hits]) => hunt(ch, hits))],
    [{ u: 0.13, inst: HUNT_INST, pad: 0.25, perc: 'drive' }, HUNT_B.map(b => hunt(...b))],
    [{ u: 0.13, inst: HUNT_INST, pad: 0.3, perc: 'heart', dyn: 0.9 }, HUNT_C],
    [{ u: 0.13, inst: HUNT_INST, pad: 0.2, perc: 'drive' }, HUNT_A.map(([ch, , low, echo], i) => hunt(ch, HUNT_A2[i], low, echo))],
    [{ u: 0.13, inst: HUNT_INST, pad: 0.3, perc: 'drive' }, HUNT_B.map(b => hunt(...b))],
    // Závěr: klamný krok do G dur, dominanta ve zpomalení a poslední úder obou rukou s dozvukem.
    [{ u: 0.15, inst: HUNT_INST, pad: 0.4, perc: 'drive' }, [hunt('G:16', 'b5:3 g5:3 d5:2 b5:3 g5:3 d5:2')]],
    [{ u: 0.185, inst: HUNT_INST, pad: 0.5, perc: 'heart' }, [hunt('F#7:16', 'f#5:3 a#5:3 c#6:2 e5:8')]],
    [{ u: 0.24, inst: HUNT_INST, pad: 0.6 }, [
      ['Bm:16', 'b1:16', 'f#4:16', 'd4:16', 'b5:16', 'b3:16', 'r:4 f#5:4 b5:8'],
      ['Bm:16', 'r:8 b1:8', REST, REST, 'r:8 b4:8', 'r:8 b2:8', REST],
    ]],
  ],
}

// Světlušky, B dur (mír): elektrické piano rozkládá akordy v osminách, kontrabas se pohupuje, flétna zpívá
// melodii, klarinet ji podpírá dlouhým tónem a nahoře občas blikne sklo. Druhý díl sejde do g moll, ve třetím
// převezme nápěv klarinet nad pianem v kroku 3 + 3 + 2 a první díl se vrátí v obměně.
const GLOW_ACC: Record<string, [string, string]> = {
  Bb: ['bb2 f2 bb2', 'bb3 d4 f4 d4'], Gm: ['g2 d2 g2', 'g3 bb3 d4 bb3'], Eb: ['eb2 bb2 eb2', 'g3 bb3 eb4 bb3'], F: ['f2 c3 f2', 'a3 c4 f4 c4'],
  Dm: ['d2 a2 d2', 'f3 a3 d4 a3'], Cm: ['c3 g2 c3', 'g3 c4 eb4 c4'], Fsus: ['f2 c3 f2', 'bb3 c4 f4 c4 a3 c4 f4 c4'],
}
const glow = (ch: string, tune = REST, under = REST, spark = REST, bassR = '6 2 8', arpR = '2'): BarDef => {
  const [bass, arp] = GLOW_ACC[symOf(ch)]
  return [ch, pat(bass, bassR), pat(arp, arpR), tune, under, spark]
}
const GLOW_A: [string, string, string, string][] = [
  ['Bb:16', 'd5:6 f5:2 bb5:8', 'f4:16', REST],
  ['Gm:16', 'a5:3 g5:3 d5:10', 'd4:16', 'r:10 d6:6'],
  ['Eb:16', 'eb5:6 g5:2 bb5:8', 'g4:16', REST],
  ['F:16', 'a5:3 g5:3 f5:2 c5:8', 'f4:16', 'r:10 c6:6'],
  ['Bb:16', 'd5:6 f5:2 d6:8', 'f4:16', REST],
  ['Dm:16', 'c6:3 a5:3 f5:10', 'f4:16', 'r:10 a5:6'],
  ['Eb:16', 'g5:4 bb5:4 g5:4 eb5:4', 'g4:16', REST],
  ['Fsus:8 F:8', 'f5:8 a5:8', 'bb4:8 a4:8', 'r:12 f6:4'],
]
const GLOW_B: [string, string, string, string][] = [
  ['Gm:16', 'bb5:8 a5:4 g5:4', 'd4:16', REST],
  ['Dm:16', 'f5:8 d5:4 a4:4', 'd4:16', 'r:8 a5:4 d6:4'],
  ['Eb:16', 'g5:6 bb5:2 eb6:8', 'eb4:16', REST],
  ['Bb:16', 'd6:8 bb5:8', 'f4:16', 'r:8 f6:8'],
  ['Cm:16', 'c6:6 bb5:2 g5:8', 'eb4:16', REST],
  ['Gm:16', 'bb5:6 a5:2 g5:8', 'd4:16', 'r:8 d6:4 bb5:4'],
  ['Eb:16', 'g5:4 f5:4 eb5:8', 'eb4:16', REST],
  ['F:16', 'f5:8 c5:4 a5:4', 'c4:16', 'r:12 c6:4'],
]
/** Třetí díl: piano přejde z osmin do kroku 3 + 3 + 2, bas kráčí po dobách, nápěv má klarinet a flétna mu odpovídá. */
const GLOW_C: [string, string, string, string][] = [
  ['Eb:16', 'r:8 eb6:4 bb5:4', 'bb4:8 g4:8', REST],
  ['Bb:16', REST, 'f4:6 g4:2 bb4:8', REST],
  ['Cm:16', 'r:8 g5:4 c6:4', 'c5:8 eb5:8', REST],
  ['Gm:16', REST, 'd5:6 c5:2 bb4:8', 'r:12 d6:4'],
  ['Eb:16', 'r:8 g5:4 bb5:4', 'bb4:4 c5:4 eb5:8', REST],
  ['Bb:16', 'r:8 bb5:4 d6:4', 'd5:8 f5:8', REST],
  ['Cm:16', REST, 'eb5:6 d5:2 c5:8', REST],
  ['Fsus:8 F:8', 'r:8 f5:4 c6:4', 'c5:8 a4:8', 'r:12 f6:4'],
]
/** Obměna prvního dílu pro návrat. */
const GLOW_A2 = ['f5:3 d5:3 f5:2 bb5:4 d6:4', 'bb5:3 a5:3 g5:2 d5:8', 'g5:3 eb5:3 g5:2 bb5:4 eb6:4', 'c6:3 a5:3 f5:2 c5:8',
  'd5:3 f5:3 bb5:2 d6:8', 'c6:3 a5:3 f5:2 a5:4 d5:4', 'g5:4 bb5:4 eb6:4 bb5:4', 'c6:8 a5:8']
const GLOW_INST: Inst[] = ['upright', 'epiano', 'flute', 'clar', 'glass']
const GLOW: ScoreDef = {
  name: 'Světlušky', when: '', group: 'Mír', parts: [
    [{ u: 0.165, inst: GLOW_INST, pad: 0, dyn: 0.9 }, [glow('Bb:16'), glow('Gm:16', REST, REST, 'r:8 d6:8')]],
    [{ u: 0.165, inst: GLOW_INST, pad: 0.4 }, GLOW_A.map(([ch, tune]) => glow(ch, tune))],
    [{ u: 0.165, inst: GLOW_INST, pad: 0.6, perc: 'snap' }, GLOW_B.map(b => glow(...b))],
    [{ u: 0.165, inst: GLOW_INST, pad: 0.7 }, GLOW_C.map(b => glow(...b, '4', '3 3 2'))],
    [{ u: 0.165, inst: GLOW_INST, pad: 0.6, perc: 'snap' }, GLOW_A.map(([ch, , under, spark], i) => glow(ch, GLOW_A2[i], under, spark))],
    // Závěr: ještě jednou subdominanta a zadržená dominanta ve zpomalení, pak dlouhý akord a poslední bliknutí.
    [{ u: 0.18, inst: GLOW_INST, pad: 0.8 }, [glow('Eb:16', 'g5:8 bb5:8', 'g4:16')]],
    [{ u: 0.21, inst: GLOW_INST, pad: 0.9 }, [glow('Fsus:8 F:8', 'c6:8 a5:8', 'bb4:8 a4:8', 'r:12 f6:4')]],
    [{ u: 0.25, inst: GLOW_INST, pad: 1 }, [
      ['Bb:16', 'bb2:16', 'bb3:2 d4:2 f4:2 bb4:10', 'bb5:16', 'f4:16', 'r:4 f6:4 d6:4 bb5:4'],
      ['Bb:16', 'r:8 bb2:8', REST, 'd5:16', 'f4:16', 'r:4 f6:12'],
    ]],
  ],
}

// Tanec kolem ohně, d dórská (mír): kolo, které díl od dílu zrychluje (šestnáctina 0,18 → 0,13 s). Kontrabas
// a buben drží krok 3 + 3 + 2, piano přisekává mimo dobu, flétna hraje nápěv, od druhého dílu ji podpírá klarinet
// a od čtvrtého se nad vším roztočí vibrafon. Tři nápěvy: první s dovětkem, třetí s odpovědí klarinetu a stoupání k závěru.
const FIRE_ACC: Record<string, [string, string, string, string]> = {
  Dm: ['d2 a2', 'a4', 'f4', 'd5 a4 f5 a4'], C: ['c3 g2', 'g4', 'e4', 'c5 g4 e5 g4'], G: ['g2 d3', 'b4', 'g4', 'b4 g4 d5 g4'],
  F: ['f2 c3', 'a4', 'f4', 'c5 a4 f5 a4'], A: ['a2 e2', 'c#5', 'a4', 'c#5 a4 e5 a4'], Am: ['a2 e3', 'c5', 'a4', 'c5 a4 e5 a4'],
}
const fire = (ch: string, tune = REST, under = REST, spin = false, stabs = true): BarDef => {
  const [bass, top, low, arp] = FIRE_ACC[symOf(ch)]
  return [ch, pat(bass, '3 3 2'), stabs ? pat(`r ${top}`, '2') : REST, stabs ? pat(`r ${low}`, '2') : REST, tune, under, spin ? pat(arp, '2') : REST]
}
const FIRE_T: [string, string, string][] = [
  ['Dm:16', 'd5:3 f5:3 a5:2 g5:3 f5:3 e5:2', 'a4:16'],
  ['C:16', 'e5:3 g5:3 c6:2 b5:3 g5:3 e5:2', 'g4:16'],
  ['G:16', 'd5:3 g5:3 b5:2 a5:3 g5:3 d5:2', 'b4:16'],
  ['Dm:16', 'f5:3 e5:3 d5:10', 'a4:16'],
]
const FIRE_U: [string, string, string][] = [
  ['F:16', 'a5:3 c6:3 a5:2 f5:8', 'c5:16'],
  ['C:16', 'g5:3 c6:3 g5:2 e5:8', 'c5:16'],
  ['G:16', 'b5:3 a5:3 g5:2 d5:8', 'b4:8 d5:8'],
  ['A:16', 'e5:6 c#5:2 e5:8', 'c#5:16'],
]
/** Třetí nápěv (flétna), jeho odpověď (vede klarinet, flétna dopovídá) a stoupání k závěru. */
const FIRE_V: [string, string, string][] = [
  ['Dm:16', 'a5:6 f5:2 d5:3 f5:3 a5:2', 'f4:16'],
  ['Am:16', 'g5:6 e5:2 c5:3 e5:3 g5:2', 'e4:16'],
  ['C:16', 'e5:3 g5:3 e5:2 c5:3 e5:3 g5:2', 'g4:16'],
  ['Dm:16', 'f5:3 e5:3 d5:2 a4:8', 'f4:16'],
]
const FIRE_V2: [string, string, string][] = [
  ['Dm:16', 'r:8 a5:4 d6:4', 'd5:6 f5:2 a4:8'],
  ['Am:16', 'r:8 e5:4 a5:4', 'c5:6 e5:2 a4:8'],
  ['C:16', 'r:8 g5:4 c6:4', 'e5:6 g5:2 c5:8'],
  ['Dm:16', 'r:8 d6:8', 'd5:3 e5:3 f5:2 d5:8'],
]
const FIRE_W: [string, string, string][] = [
  ['F:16', 'c6:3 a5:3 f5:2 a5:3 c6:3 a5:2', 'a4:16'],
  ['G:16', 'd6:3 b5:3 g5:2 b5:3 d6:3 b5:2', 'b4:16'],
  ['A:16', 'e6:6 c#6:2 a5:8', 'c#5:16'],
  ['A:16', 'e5:3 a5:3 c#6:2 e6:8', 'e5:16'],
]
/** První nápěv naposled, o patro výš. */
const FIRE_T2 = ['d5:3 a5:3 d6:2 c6:3 a5:3 f5:2', 'e5:3 c6:3 e6:2 d6:3 c6:3 g5:2', 'd5:3 b5:3 d6:2 b5:3 g5:3 d5:2', 'f5:3 a5:3 d6:10']
const FIRE_INST: Inst[] = ['upright', 'piano', 'piano', 'flute', 'clar', 'vibes']
const FIRE: ScoreDef = {
  name: 'Tanec kolem ohně', when: '', group: 'Mír', parts: [
    [{ u: 0.18, inst: FIRE_INST, pad: 0, perc: 'drive', dyn: 0.9 }, [fire('Dm:16', REST, REST, false, false), fire('Dm:16'), ...FIRE_T.map(([ch, tune]) => fire(ch, tune))]],
    [{ u: 0.17, inst: FIRE_INST, pad: 0.4, perc: 'drive' }, [...FIRE_T, ...FIRE_U].map(([ch, tune, under]) => fire(ch, tune, under))],
    [{ u: 0.16, inst: FIRE_INST, pad: 0.5, perc: 'drive' }, [...FIRE_V, ...FIRE_V2].map(([ch, tune, under]) => fire(ch, tune, under))],
    [{ u: 0.15, inst: FIRE_INST, pad: 0.6, perc: 'drive' }, [...FIRE_T, ...FIRE_U].map(([ch, tune, under]) => fire(ch, tune, under, true))],
    [{ u: 0.14, inst: FIRE_INST, pad: 0.7, perc: 'drive' }, [...FIRE_V, ...FIRE_W].map(([ch, tune, under]) => fire(ch, tune, under, true))],
    [{ u: 0.13, inst: FIRE_INST, pad: 0.7, perc: 'drive' }, FIRE_T.map(([ch, , under], i) => fire(ch, FIRE_T2[i], under, true))],
    // Závěr: kolo se na dominantě zadrhne a zpomalí, poslední akord dlouho doznívá.
    [{ u: 0.15, inst: FIRE_INST, pad: 0.9, perc: 'drive' }, [fire('A:16', 'e5:3 a5:3 c#6:2 e6:8', 'c#5:16', true)]],
    [{ u: 0.19, inst: FIRE_INST, pad: 1, perc: 'heart' }, [fire('A:16', 'e6:8 c#6:8', 'e5:16')]],
    [{ u: 0.24, inst: FIRE_INST, pad: 1 }, [
      ['Dm:16', 'd2:16', 'a4:16', 'f4:16', 'd6:16', 'a4:16', 'd5:2 a4:2 f5:2 a5:10'],
      ['Dm:16', 'r:8 d2:8', REST, REST, 'd5:16', 'f4:16', REST],
    ]],
  ],
}

const SEASON_DEFS: Record<SeasonName, ScoreDef> = { spring: SPRING, summer: SUMMER, autumn: AUTUMN, winter: WINTER }
let scores: Score[] | null = null
function allScores(): Score[] { return (scores ??= [...Object.values(SEASON_DEFS).map(buildScore), buildScore(BEAR_SLEEP), buildScore(OPENING), elegyScore(), { ...buildScore(TRACKS), gain: 1.5 }, { ...buildScore(HUNT), gain: 1.15 }, { ...buildScore(GLOW), gain: 1.5 }, { ...buildScore(FIRE), gain: 1.1 }]) }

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
