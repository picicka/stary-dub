// Notový editor psaných skladeb (vývojová stránka /noty.html, do hry se nesestavuje). Každý hlas skladby je kanál
// s vlastním pruhem not, nástrojem, hlasitostí, vypnutím a sólem. Čas běží vodorovně po taktech a dobách, výška
// svisle po půltónech. Tóny jsou uložené hudebně (takt, poloha a délka v šestnáctinách), takže tempo a takt jdou
// měnit, aniž se noty rozsypou. Hraje se odkudkoli a jen to, co je na stránce (plánovač hry se nespouští). Úpravy
// zůstávají v úložišti prohlížeče a stránka z nich píše pokyny, podle kterých se přepíše zápis v audio.ts.
import { audition, drumKit, instruments, musicFx, renderNotes, scoreList, scoreRoll, sends, type Mix } from './audio.ts'
import { fromMidi, toMidi } from './midi.ts'

const NAME: Record<string, string> = {
  piano: 'piano', epiano: 'elektrické piano', organ: 'varhany', celesta: 'celesta', vibes: 'vibrafon', marimba: 'marimba', glass: 'sklo', bell: 'zvon', harp: 'harfa',
  flute: 'flétna', clar: 'klarinet', oboe: 'hoboj', horn: 'lesní roh', trumpet: 'trubka', strings: 'smyčce', cello: 'violoncello', choir: 'sbor', hum: 'broukání',
  twang: 'hluboká kytara', upright: 'kontrabas', bass: 'basová kytara', pad: 'plocha smyčců',
  kick: 'velký buben', tom: 'kotel', heart: 'tlukot', snare: 'virbl', clap: 'tlesknutí', snap: 'lusknutí', hat: 'zavřená činelka', ohat: 'otevřená činelka',
  shaker: 'chřestidlo', sticks: 'dřívka', rumble: 'hřmění',
}
/** Zvuky bicích: kanál s nimi nemá výšky, jen údery v jedné řadě. */
const KIT = drumKit(), isPerc = (inst: string) => KIT.includes(inst)
const TONAL = Object.keys(NAME).filter(i => i !== 'pad' && !isPerc(i))
const COLORS = ['#f2c14e', '#62c7d9', '#d97fa8', '#8fd16a', '#c98be0', '#e58f4a', '#7f9cf0', '#e06c6c', '#b7e3f5', '#c9a37a', '#a6e3a1', '#9aa3b5']
/** Ikony nástrojů (16 × 16, kreslené čarou v barvě kanálu). */
const ICON: Record<string, string> = {
  piano: '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><path d="M5 8.5v4M8 8.5v4M11 8.5v4"/><path d="M4 3.5h2v5H4zM7 3.5h2v5H7zM10 3.5h2v5h-2z" fill="currentColor"/>',
  epiano: '<rect x="1.5" y="7.5" width="13" height="6" rx="1"/><path d="M5 10.5v3M8 10.5v3M11 10.5v3M9.5 1 7 4h2.5L7.5 6.5"/>',
  vibes: '<path d="M2.5 3v10M5.5 4v8M8.5 5v6M11.5 6v4M14 7v2" stroke-width="2"/>',
  glass: '<path d="M4.5 2h7c0 4-1.5 6-3.5 6S4.5 6 4.5 2zM8 8v5.5M5.5 13.5h5"/>',
  flute: '<path d="M1.5 12 14.5 4" stroke-width="2.8" stroke-linecap="round"/><path d="M5 9.85h.01M8 8h.01M11 6.15h.01" stroke="#181c28" stroke-width="1.4" stroke-linecap="round"/>',
  clar: '<path d="M8 1.5v9" stroke-width="2.8" stroke-linecap="round"/><path d="M5 14.5 6.5 10.5h3l1.5 4z" fill="currentColor"/><path d="M8 3.5h.01M8 6h.01M8 8.5h.01" stroke="#181c28" stroke-width="1.4" stroke-linecap="round"/>',
  horn: '<circle cx="6.5" cy="9" r="4"/><circle cx="6.5" cy="9" r="1.5"/><path d="M10 7 14.5 3v7z" fill="currentColor"/>',
  strings: '<path d="M8 1v6M6.5 1.5h3"/><ellipse cx="8" cy="8" rx="2.3" ry="1.9"/><ellipse cx="8" cy="12" rx="3.2" ry="2.5"/>',
  twang: '<path d="M9.5 6.5 14.5 1.5M13 1l2 2"/><circle cx="6" cy="10" r="4.2"/><circle cx="6" cy="10" r="1.2" fill="currentColor"/>',
  upright: '<path d="M8 .5v4.5M6.5 1h3M8 14v1.5"/><path d="M8 5c-2.5 0-3.5 1.8-2.5 3.3-1.8 1.5-1.5 5.7 2.5 5.7s4.3-4.2 2.5-5.7C11.5 6.8 10.5 5 8 5z"/>',
  hum: '<path d="M1.5 6c2-2.5 3.5 2.5 6.5 0s4-2.5 6.5 0M1.5 10.5c2-2.5 3.5 2.5 6.5 0s4-2.5 6.5 0"/>',
  pad: '<path d="M2 4h12M2 8h12M2 12h12" stroke-width="2" stroke-linecap="round"/>',
  bell: '<path d="M8 2C5.5 2 4 4 4 7v3l-1.5 2h11L12 10V7c0-3-1.5-5-4-5zM6.5 13.5a1.5 1.5 0 0 0 3 0"/>',
  harp: '<path d="M3 14V2c5 0 9 3 10 8L3 14zM5.5 4v8.5M8 5v6.5M10.5 7.5v3"/>',
  organ: '<path d="M3 13V5M6 13V2.5M9 13V4M12 13V6.5M2 13.5h12" stroke-width="1.8"/>',
  cymbal: '<path d="M2 6.5c0-1 2.7-2 6-2s6 1 6 2-2.7 1.5-6 1.5-6-.5-6-1.5zM8 8v6M5.5 14.5h5"/>',
  hand: '<path d="M5 14V7.5M5 9 3.5 7.5M7 14V3M9 14V2.5M11 14V4M5 14h6M11 9l2-2"/>',
  shaker: '<ellipse cx="6" cy="6" rx="3.5" ry="4" transform="rotate(-35 6 6)"/><path d="M8.5 9 13.5 14.5"/><path d="M5 5h.01M7 6.5h.01M5.5 7.5h.01" stroke-width="1.4" stroke-linecap="round"/>',
  sticks: '<path d="M2 13.5 12.5 3M5 14 14.5 7" stroke-width="1.8" stroke-linecap="round"/>',
  rumble: '<path d="M4.5 10a3 3 0 0 1 .5-6 3.5 3.5 0 0 1 6.5 1 2.5 2.5 0 0 1 0 5zM8.5 10 7 12.5h2L7.5 15"/>',
  perc: '<ellipse cx="8" cy="6.5" rx="5.5" ry="2.2"/><path d="M2.5 6.5v5c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2v-5M11.5 1.5 8.5 6M4.5 1.5l3 4.5"/>',
}
/** Nástroje, které si půjčují ikonu příbuzného. */
const SAME: Record<string, string> = { marimba: 'vibes', celesta: 'bell', cello: 'strings', oboe: 'clar', trumpet: 'horn', bass: 'twang', choir: 'hum', kick: 'perc', tom: 'perc', heart: 'perc', snare: 'perc', hat: 'cymbal', ohat: 'cymbal', clap: 'hand', snap: 'hand' }
const icon = (inst: string, color: string) => `<svg class="ic" viewBox="0 0 16 16" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.300" style="color:${color}" aria-hidden="true">${ICON[SAME[inst] ?? inst]}</svg>`
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'h']
const PAD = ['bas', 'základ', 'kvinta', 'tercie', 'septima nebo sexta']
/** VEL = pruh linky hlasitosti dole v pruhu kanálu (plná výška = 150 %). */
/** RULER = horní lišta: nahoře řada taktů k označování (BARS_H), pod ní pruh pozice; STRIP = lišta bloku nahoře v pruhu kanálu. */
const ROW = 7, PROW = 14, RULER = 46, BARS_H = 22, STRIP = 11, HEAD = 210, GAP = 0, EDGE = 5, MIN_H = 84, VEL = 46
const VOL = instruments()
/** Výchozí efekty hudby ve hře (pokyny hlásí jen odchylku od nich). */
const FX0 = musicFx()
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const track = $<HTMLSelectElement>('track'), zoom = $<HTMLInputElement>('zoom'), roll = $<HTMLCanvasElement>('roll'), grid = $<HTMLSelectElement>('grid')
const scroll = $('scroll'), space = $('space'), heads = $('heads'), diff = $<HTMLTextAreaElement>('diff')
const bpmIn = $<HTMLInputElement>('bpm'), numIn = $<HTMLInputElement>('num'), denIn = $<HTMLSelectElement>('den')

/** o = číslo taktu v zápisu ve hře (null = nově vložený), dup = kopie taktu o i s tóny. */
/** Takt: délka šestnáctiny ve vteřinách, čitatel a jmenovatel; t (začátek ve vteřinách) a a (začátek v šestnáctinách od začátku skladby) se dopočítávají. */
interface Bar { u: number; num: number; den: number; t: number; a: number; o: number | null; dup?: boolean }
/** Tón: takt, poloha a délka v šestnáctinách (i zlomkem), výška, síla, nástroj podle zápisu a kanál; blk = blok, rep = kolikáté opakování bloku (jen dopočítané kopie), cp = tón ze zápisu, jehož je kopií (zdvojené takty). */
interface Note { id: number; b: number; p: number; l: number; m: number; v: number; inst: string; ch: string; blk?: number; rep?: number; cp?: number }
/** Blok: tóny, které se opakují. Začíná `pre` šestnáctin před svým prvním tónem, L je délka jednoho kola a E celková délka i s opakováními. */
interface Block { id: number; pre: number; L: number; E: number }
/** Bod linky hlasitosti kanálu: takt, poloha v šestnáctinách a hlasitost (1 = 100 %). Mezi body vede rovná čára, bez bodů platí 100 %. */
interface Pt { b: number; p: number; v: number }
/** Kanál: `from` je nástroj podle zápisu ve hře, `inst` ten právě zvolený; rev a cho jsou příspěvek do dozvuku a chorusu (bez hodnoty = běžný pro nástroj); lo–hi rozsah výšek pruhu, y a h jeho poloha. */
interface Chan { id: string; inst: string; from: string; vol: number; rev?: number; cho?: number; pan?: number; env: Pt[]; mute: boolean; solo: boolean; isNew: boolean; color: string; lo: number; hi: number; y: number; h: number }
/** Linky hlasitosti kanálů podle zápisu ve hře. */
let origEnv: Record<string, Pt[]> = {}
let orig: Note[] = [], origBars: Bar[] = [], notes: Note[] = [], chans: Chan[] = [], bars: Bar[] = [], dur = 0, gain = 1
/** Označené takty (cíl pro tempo a takt; smyčka hraje od prvního do posledního z nich) a takt, od kterého se táhne rozsah se Shiftem. */
let selBars = new Set<number>(), anchor = 0, looping = false
let blocks: Block[] = []
/** Obyčejné tóny, které překrývá opakování bloku ve stejném kanálu: nehrají a nekreslí se (blok je nahrazuje), po stažení bloku se vrátí. */
let covered = new Set<Note>()
let sel = new Set<Note>(), cursor = 0, band: [number, number, number, number] | null = null
let player: ReturnType<typeof audition> = null
/** Smazané kanály ze zápisu ve hře (do pokynů jdou jedním řádkem, ne tón po tónu). */
let gone = new Set<string>()
const undo: string[] = []
const key = () => `stary-dub-noty4:${track.value}`
const pps = () => Number(zoom.value)
/** Krok mřížky v šestnáctinách (2 osmina, 1 šestnáctina, 0,5 dvaatřicetina, 4/3 a 2/3 trioly). */
const step = () => { const [a, b] = grid.value.split('/'); return Number(a) / Number(b ?? 1) }
const chanOf = (n: Note) => chans.find(c => c.id === n.ch)!
const labelOf = (id: string) => (id.startsWith('pad ') ? `plocha smyčců – ${PAD[Number(id.slice(4)) - 1] ?? id.slice(4)}` : id.replace(/^\S+/, x => NAME[x] ?? x))
const label = (c: Chan) => labelOf(c.id)
const rowH = (c: Chan) => (isPerc(c.from) ? PROW : ROW)
const barN = (b: Bar) => b.num * 16 / b.den
const bpm = (b: Bar) => 15 / b.u
const tOf = (n: Note) => bars[n.b].t + n.p * bars[n.b].u
const dOf = (n: Note) => n.l * bars[n.b].u
/** Svislá poloha tónu v obsahu (od horního okraje prvního pruhu). */
const yOf = (n: Note, c = chanOf(n)) => c.y + (isPerc(c.from) ? (c.h - VEL - PROW) / 2 : (c.hi - 1 - n.m) * ROW)
const barIdx = (t: number, bs = bars) => bs.reduce((a, b, i) => (b.t <= t + 1e-6 ? i : a), 0)
const barEnd = (i: number) => bars[i].t + barN(bars[i]) * bars[i].u
const r3 = (x: number) => Math.round(x * 1000) / 1000
/** Místo ve skladbě pro daný čas, přichycené na mřížku taktu, ve kterém leží. */
function place(t: number): { b: number; p: number } {
  let b = barIdx(Math.max(0, t)), p = Math.max(0, r3(Math.round((t - bars[b].t) / bars[b].u / step()) * step()))
  if (p >= barN(bars[b]) - 1e-6) { if (b < bars.length - 1) { b++; p = 0 } else p = r3(barN(bars[b]) - step()) }
  return { b, p }
}
const timeAt = (q: { b: number; p: number }) => bars[q.b].t + q.p * bars[q.b].u
const fmt = (x: number) => (Number.isInteger(r3(x)) ? String(r3(x)) : x.toFixed(2).replace('.', ','))
const tone = (n: Note) => (isPerc(n.inst) ? 'úder' : NAMES[n.m % 12] + (Math.floor(n.m / 12) - 1))
const where = (n: Note) => `takt ${n.b + 1}, šestnáctina ${fmt(n.p + 1)}`
const level = (c: Chan) => (c.mute || (chans.some(x => x.solo) && !c.solo) ? 0 : c.vol)
/** Čtyři nastavení kanálu pod ikonkami: hlasitost, dozvuk, chorus a poloha zleva doprava. Běžná hodnota je 100 % hlasitosti, u ostatních ta, kterou má nástroj ve hře. */
const KNOBS = {
  vol: ['Hlasitost', 'hlasitost', 0, 200, '<path d="M2 6h2.5L8 3v10L4.500 10H2z"/><path d="M10.500 5.500a3.500 3.500 0 0 1 0 5M12.500 3.500a6 6 0 0 1 0 9"/>'],
  rev: ['Dozvuk', 'dozvuk', 0, 100, '<path d="M2 13.500V6l6-4 6 4v7.500"/><path d="M5 10.500c1-1.500 2 1.500 3 0s2-1.500 3 0"/>'],
  cho: ['Chorus', 'chorus', 0, 100, '<circle cx="6" cy="8" r="4"/><circle cx="10" cy="8" r="4"/>'],
  pan: ['Poloha zleva doprava', 'poloha', -100, 100, '<path d="M8 2.500v11M5.500 5.500 2.500 8l3 2.500M10.500 5.500l3 2.500-3 2.500"/>'],
} as const
type Knob = keyof typeof KNOBS
const SENDS = sends()
const std = (c: Chan, k: Knob) => (k === 'vol' ? 1 : SENDS[c.inst]?.[k === 'rev' ? 0 : k === 'cho' ? 1 : 2] ?? 0)
const val = (c: Chan, k: Knob) => (k === 'vol' ? c.vol : c[k] ?? std(c, k))
const pct = (x: number) => Math.round(x * 100)
const off = (c: Chan, k: Knob) => pct(val(c, k)) !== pct(std(c, k))
/** Hodnota slovy („60 %“, u polohy „30 % vlevo“) a zkráceně do ikonky („60“, „L30“). */
const knobText = (k: Knob, x: number) => (k !== 'pan' ? `${pct(x)} %` : pct(x) ? `${Math.abs(pct(x))} % ${x < 0 ? 'vlevo' : 'vpravo'}` : 'střed')
const knobNum = (k: Knob, x: number) => (k !== 'pan' || !pct(x) ? String(pct(x)) : `${x < 0 ? 'L' : 'P'}${Math.abs(pct(x))}`)
const knobTitle = (c: Chan, k: Knob) => `${KNOBS[k][0]}: ${knobText(k, val(c, k))} (běžně ${knobText(k, std(c, k))})`
const mixOf = (c: Chan): Mix => ({ vol: level(c), rev: val(c, 'rev'), cho: val(c, 'cho'), pan: val(c, 'pan'), env: c.env.map(q => [timeAt(q), q.v]) })
const sortEnv = (c: Chan) => c.env.sort((x, y) => absOf(x) - absOf(y))
const envText = (e: Pt[]) => e.map(q => `takt ${q.b + 1}${q.p > 1e-3 ? `, šestnáctina ${fmt(q.p + 1)}` : ''}: ${pct(q.v)} %`).join(' → ')
/** Síla tónu jako násobek základní síly jeho nástroje (1 = běžný tón). */
const force = (n: Note) => n.v / VOL[n.inst]
/** Přepočítá začátky taktů a délku skladby podle temp a taktů. */
function retime(): void { let t = 0, a = 0; for (const b of bars) { b.t = t; b.a = a; t += barN(b) * b.u; a += barN(b) } dur = t + 3.5 }
/** Poloha v šestnáctinách od začátku skladby a zpět (takty mohou být různě dlouhé). */
const absOf = (n: { b: number; p: number }) => bars[n.b].a + n.p
const fromAbs = (x: number) => { const b = bars.reduce((k, q, i) => (q.a <= x + 1e-6 ? i : k), 0); return { b, p: r3(x - bars[b].a) } }
const timeAbs = (x: number) => timeAt(fromAbs(x))
const range = (): [number, number] | null => (selBars.size ? [Math.min(...selBars), Math.max(...selBars)] : null)
const srcOf = (k: Block) => notes.filter(n => n.blk === k.id && !n.rep)
const startOf = (k: Block, src = srcOf(k)) => Math.min(...src.map(absOf)) - k.pre
/** Dopočítá opakování bloků: kopie tónů posunuté o celá kola, dokud se vejdou do délky bloku a skladby. */
function regen(): void {
  notes = notes.filter(n => !n.rep)
  blocks = blocks.filter(k => notes.some(n => n.blk === k.id))
  covered = new Set()
  const last = bars[bars.length - 1], total = last.a + barN(last)
  for (const k of blocks) {
    const src = srcOf(k), a = startOf(k, src), chs = new Set(src.map(n => n.ch))
    for (const n of notes) if (n.blk === undefined && chs.has(n.ch) && absOf(n) >= a + k.L - 1e-6 && absOf(n) < a + k.E - 1e-6) covered.add(n)
    for (let i = 1; i * k.L < k.E - 1e-6; i++) for (const n of src) {
      const off = absOf(n) - a + i * k.L
      if (off < k.E - 1e-6 && a + off < total - 1e-6) notes.push({ ...n, id: fresh(), rep: i, ...fromAbs(a + off), l: Math.min(n.l, r3(k.E - off)) })
    }
  }
  sel = new Set([...sel].filter(n => notes.includes(n)))
}

function newChan(id: string, inst: string, i: number, isNew = false): Chan {
  return { id, inst, from: inst, vol: 1, env: [], mute: false, solo: false, isNew, color: COLORS[i % COLORS.length], lo: 55, hi: 72, y: 0, h: 0 }
}

type Saved = { notes: Note[]; chans: (Pick<Chan, 'id' | 'inst' | 'from' | 'vol' | 'rev' | 'cho' | 'pan' | 'isNew'> & { env?: Pt[] })[]; gone: string[]; bars: (Pick<Bar, 'u' | 'num' | 'den' | 'dup'> & { o?: number | null })[]; blocks?: Block[] }
const state = (): Saved => ({ notes, chans: chans.map(({ id, inst, from, vol, rev, cho, pan, env, isNew }) => ({ id, inst, from, vol, rev, cho, pan, env, isNew })), gone: [...gone], bars: bars.map(({ u, num, den, o, dup }) => ({ u, num, den, o, dup })), blocks })
/** Postaví noty, takty a kanály z uloženého stavu (nebo ze zápisu ve hře); vypnutí a sólo přežijí krok zpět. */
function restore(saved: Saved | null): void {
  const was = new Map(chans.map(c => [c.id, c]))
  // Kanály v pořadí, jak ve skladbě nastupují; plocha smyčců a bicí dole.
  const low = (id: string) => Number(id.startsWith('pad')) + 2 * Number(isPerc(id.split(' ')[0]))
  chans = [...new Set(orig.map(n => n.ch))].map((id, i) => ({ ...newChan(id, id.split(' ')[0], i), env: (origEnv[id] ?? []).map(q => ({ ...q })) }))
  notes = saved ? saved.notes : orig.map(n => ({ ...n }))
  // Starší uložené úpravy čísla taktů neznají: takty tehdy nešly přidávat, takže platí pořadí ze zápisu.
  bars = (saved?.bars.length ? saved.bars : origBars).map((b, i) => ({ ...b, t: 0, a: 0, o: b.o !== undefined ? b.o : i < origBars.length ? i : null })); retime()
  blocks = saved?.blocks ?? []
  gone = new Set(saved?.gone ?? [])
  for (const s of saved?.chans ?? []) {
    let c = chans.find(x => x.id === s.id)
    if (!c && s.isNew) { c = newChan(s.id, s.from, chans.length, true); chans.push(c) }
    if (c) { c.inst = s.inst; c.vol = s.vol; c.rev = s.rev; c.cho = s.cho; c.pan = s.pan; c.env = s.env ?? c.env }
  }
  // Pořadí kanálů si uživatel přetahuje sám; bez uloženého pořadí jdou plocha smyčců a bicí dolů.
  const order = new Map((saved?.chans ?? []).map((c, i) => [c.id, i]))
  chans = chans.filter(c => !gone.has(c.id)).sort((a, b) => (saved ? (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99) : low(a.id) - low(b.id)))
  for (const c of chans) { const w = was.get(c.id); if (w) { c.mute = w.mute; c.solo = w.solo } }
  sel = new Set(); lanes(); headsHtml()
}

function load(): void {
  const r = scoreRoll(track.value)!
  gain = r.gain; origBars = r.bars.map((b, i) => ({ ...b, a: 0, o: i }))
  // Časy ze hry se převedou na takt a polohu v šestnáctinách; plocha smyčců má délku zaokrouhlenou (ve hře lehce přesahuje).
  orig = r.notes.map((n, id) => {
    const b = barIdx(n.t, origBars), u = origBars[b].u
    return { id, b, p: r3((n.t - origBars[b].t) / u), l: n.inst === 'pad' ? Math.round(n.d / u) : r3(n.d / u), m: n.m, v: n.v, inst: n.inst, ch: n.ch }
  })
  origEnv = Object.fromEntries(Object.entries(r.env).map(([ch, line]) => [ch, line.map(([t, v]) => { const b = barIdx(t, origBars); return { b, p: r3((t - origBars[b].t) / origBars[b].u), v } })]))
  let saved: Saved | null = null
  try { saved = JSON.parse(localStorage.getItem(key()) ?? 'null') } catch { /* poškozené úpravy se zahodí */ }
  chans = []; cursor = 0; selBars = new Set(); looping = false; undo.length = 0; stop()
  restore(saved); changed(false)
}

/** Rozsah a poloha pruhů: každý kanál jen kolem svých tónů (s rezervou tří půltónů na tahání). */
function lanes(): void {
  let y = 0
  for (const c of chans) {
    if (isPerc(c.from)) { c.lo = 0; c.hi = 1 }
    else {
      const ms = notes.filter(n => n.ch === c.id).map(n => n.m)
      let lo = ms.length ? Math.min(...ms) - 3 : 57, hi = ms.length ? Math.max(...ms) + 4 : 70
      const need = Math.ceil(MIN_H / ROW) - (hi - lo)
      if (need > 0) { lo -= Math.floor(need / 2); hi += Math.ceil(need / 2) }
      c.lo = Math.max(12, lo); c.hi = Math.min(120, hi)
    }
    c.y = y; c.h = Math.max(MIN_H, (c.hi - c.lo) * rowH(c)) + VEL; y += c.h + GAP
  }
  space.style.height = `${RULER + y + 60}px`
  heads.querySelectorAll<HTMLElement>('.head').forEach((el, i) => { if (chans[i]) el.style.height = `${chans[i].h}px` })
}

function headsHtml(): void {
  const opts = (list: string[], cur: string) => list.map(i => `<option value="${i}"${i === cur ? ' selected' : ''}>${NAME[i]}</option>`).join('')
  // Kanál s výškami jde přepnout na kterýkoli nástroj s výškami, bicí kanál na kterýkoli zvuk bicích.
  const choice = (c: Chan) => (isPerc(c.from) ? opts(KIT, c.inst) : opts(c.from === 'pad' ? ['pad', ...TONAL] : TONAL, c.inst))
  heads.innerHTML = chans.map((c, i) => `<div class="head" data-c="${i}" style="height:${c.h}px">
    <div class="row">${icon(c.inst, c.color)}<b title="${label(c)}">${label(c)}</b>
      <button data-a="mute" class="${c.mute ? 'on' : ''}" title="Vypnout nebo zapnout kanál (jen pro poslech)" aria-label="Vypnout kanál ${label(c)}" aria-pressed="${c.mute}">${c.mute ? 'vyp.' : 'zap.'}</button><button data-a="solo" class="${c.solo ? 'on' : ''}" title="Sólo: hrají jen kanály se sólem" aria-pressed="${c.solo}">S</button><button data-a="del" title="Smazat kanál i s jeho tóny (jde vrátit krokem zpět)" aria-label="Smazat kanál ${label(c)}">✕</button></div>
    <select data-a="inst" aria-label="Nástroj kanálu ${label(c)}">${choice(c)}</select>
    <div class="row knobs">${(Object.keys(KNOBS) as Knob[]).map(k => `<span class="knob${off(c, k) ? ' off' : ''}"><button type="button" title="${knobTitle(c, k)}" aria-label="${KNOBS[k][0]} kanálu ${label(c)}"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.300" aria-hidden="true">${KNOBS[k][4]}</svg><span class="num">${knobNum(k, val(c, k))}</span></button><span class="pop"><input type="range" data-a="${k}" min="${KNOBS[k][2]}" max="${KNOBS[k][3]}" step="5" value="${pct(val(c, k))}" aria-label="${KNOBS[k][0]} kanálu ${label(c)} v procentech"><button type="button" data-a="std" data-k="${k}" title="Vrátit běžnou hodnotu (${knobText(k, std(c, k))})" aria-label="Vrátit běžnou hodnotu">↺</button></span></span>`).join('')}</div>
  </div>`).join('') + `<div class="add"><select id="addinst" aria-label="Nástroj nového kanálu"><optgroup label="Nástroje">${opts(TONAL, 'piano')}</optgroup><optgroup label="Bicí">${opts(KIT, '')}</optgroup></select><button id="add">+ Kanál</button></div>`
}

/** Souvislé úseky taktů se stejnou změnou proti jejich předloze v zápisu: „takty 40–46: …“ (nové takty předlohu nemají). */
function barRuns(what: (b: Bar, o: Bar) => string | null): string[] {
  const out: string[] = [], w = (i: number) => (bars[i]?.o == null ? null : what(bars[i], origBars[bars[i].o!]))
  for (let i = 0; i < bars.length; i++) {
    const x = w(i)
    if (!x) continue
    let j = i
    while (w(j + 1) === x) j++
    out.push(`${i === j ? `takt ${i + 1}` : `takty ${i + 1}–${j + 1}`}: ${x}`)
    i = j
  }
  return out
}
/** Pořadí taktů proti zápisu ve hře: „1–8, kopie 5–8, 2 nové takty 4/4 tempo 90, 9–46“; prázdné, když se nezměnilo. */
function barOrder(): string {
  if (bars.length === origBars.length && bars.every((b, i) => b.o === i && !b.dup)) return ''
  const out: string[] = []
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i]
    let j = i
    if (b.o === null) {
      while (bars[j + 1]?.o === null && bars[j + 1].num === b.num && bars[j + 1].den === b.den && Math.abs(bars[j + 1].u - b.u) < 1e-6) j++
      out.push(`${j > i ? `nové takty (${j - i + 1}×)` : 'nový takt'} ${b.num}/${b.den} tempo ${Math.round(bpm(b))}`)
    } else {
      while (bars[j + 1] && bars[j + 1].o === bars[j].o! + 1 && !bars[j + 1].dup === !b.dup) j++
      out.push(`${b.dup ? 'kopie ' : ''}${b.o + 1}${j > i ? `–${bars[j].o! + 1}` : ''}`)
    }
    i = j
  }
  return out.join(', ')
}

/** Po každé úpravě: uložit do prohlížeče, přepsat pokyny, navázat přehrávání a překreslit. */
function changed(save = true): void {
  regen()
  if (save) localStorage.setItem(key(), JSON.stringify(state()))
  // U bicích délka ani výška nic neznamenají, úder má jen místo.
  const spot = (n: Note) => (isPerc(n.inst) ? where(n) : `${where(n)}, délka ${fmt(n.l)}`)
  const desc = (n: Note) => `${labelOf(n.ch)} ${tone(n)} (${spot(n)})`
  // Tón sedí na předloze, když je ve stejném kanálu, v taktu, který je jejím taktem (takty se mohly posunout), a má stejné místo, délku a výšku (až na posun celého kanálu).
  const sits = (o: Note, e: Note, dm = 0) => e.ch === o.ch && bars[e.b].o === o.b && Math.abs(e.p - o.p) < 1e-3 && (isPerc(o.inst) || (Math.abs(e.l - o.l) < 1e-3 && e.m === o.m + dm))
  const loud = (o: Note, e: Note) => (pct(force(o)) === pct(force(e)) ? [] : [`síla: ${desc(e)} → ${pct(force(e))} % (bylo ${pct(force(o))} %)`])
  const now = new Map(notes.map(n => [n.id, n])), byId = new Map(orig.map(n => [n.id, n])), lines: string[] = []
  // Takty ze zápisu, které ve skladbě zůstaly (kopie se nepočítají); tóny smazaných taktů se nehlásí po jednom.
  const kept = new Set(bars.filter(b => !b.dup && b.o !== null).map(b => b.o))
  const order = barOrder()
  if (order) lines.push(`pořadí taktů (čísla podle zápisu ve hře): ${order}; další pokyny číslují takty po této změně`)
  lines.push(...barRuns((b, o) => (b.num !== o.num || b.den !== o.den ? `takt ${b.num}/${b.den} (byl ${o.num}/${o.den})` : null)))
  lines.push(...barRuns((b, o) => (Math.abs(b.u - o.u) > 1e-6 ? `tempo ${Math.round(bpm(b))} (šestnáctina ${b.u.toFixed(3).replace('.', ',')} s; bylo ${Math.round(bpm(o))})` : null)))
  const f = musicFx()
  if (f.reverb !== FX0.reverb || f.chorus !== FX0.chorus || f.comp !== FX0.comp) lines.push(`efekty hudby (pro všechny skladby): dozvuk ${Math.round(f.reverb * 100)} %, chorus ${Math.round(f.chorus * 100)} %, kompresor ${f.comp ? 'zapnutý' : 'vypnutý'}`)
  // Celý kanál posunutý o stejný interval (typicky o oktávu) je jeden pokyn, ne řádek na tón.
  const lift = new Map<string, number>()
  for (const c of chans) {
    if (c.isNew) lines.push(`nový kanál: ${label(c)} (nástroj ${NAME[c.inst]})`)
    else if (c.inst !== c.from) lines.push(`kanál ${label(c)}: nástroj změnit na ${NAME[c.inst]}`)
    for (const k of Object.keys(KNOBS) as Knob[]) if (off(c, k)) lines.push(`kanál ${label(c)}: ${KNOBS[k][1]} ${knobText(k, val(c, k))}${k === 'vol' ? '' : ` (běžně ${knobText(k, std(c, k))})`}`)
    if (envText(c.env) !== envText(origEnv[c.id] ?? [])) lines.push(`kanál ${label(c)}: linka hlasitosti ${c.env.length ? envText(c.env) : 'zrušit (všude 100 %)'}`)
    const own = orig.filter(o => o.ch === c.id && kept.has(o.b)), dm = own.length > 1 && now.has(own[0].id) ? now.get(own[0].id)!.m - own[0].m : 0
    if (dm && !isPerc(c.from) && own.every(o => { const e = now.get(o.id); return e && !bars[e.b].dup && sits(o, e, dm) })) {
      lift.set(c.id, dm)
      lines.push(`kanál ${label(c)}: všechny tóny o ${Math.abs(dm)} půltónů ${dm > 0 ? 'výš' : 'níž'}${dm % 12 ? '' : ` (${Math.abs(dm) === 12 ? 'oktáva' : `${Math.abs(dm) / 12} oktávy`})`}`)
    }
  }
  for (const id of gone) lines.push(`smazat kanál: ${labelOf(id)}`)
  for (const o of orig) {
    if (gone.has(o.ch) || !kept.has(o.b)) continue
    const e = now.get(o.id)
    if (!e) lines.push(`smazat: ${desc(o)}`)
    else {
      if (bars[e.b].dup || !sits(o, e, lift.get(o.ch) ?? 0)) lines.push(`změnit: ${desc(o)} → ${e.ch === o.ch ? '' : `kanál ${labelOf(e.ch)}, `}${tone(e)} (${spot(e)})`)
      lines.push(...loud(o, e))
    }
  }
  // Tón ve zdvojeném taktu, který sedí na své předloze, se nehlásí (říká to už pořadí taktů); hlásí se jen odchylky kopie.
  const twin = (n: Note) => { const o = n.cp === undefined ? undefined : byId.get(n.cp); return o && bars[n.b].dup && bars[n.b].o === o.b ? o : null }
  for (const n of notes) {
    if (n.id >= 0 || n.rep) continue
    const o = twin(n)
    if (!o) lines.push(`přidat: ${desc(n)}${pct(force(n)) === 100 ? '' : `, síla ${pct(force(n))} %`}`)
    else { if (!sits(o, n)) lines.push(`změnit v kopii (takt ${n.b + 1}): ${desc(o)} → ${n.ch === o.ch ? '' : `kanál ${labelOf(n.ch)}, `}${tone(n)} (${spot(n)})`); lines.push(...loud(o, n)) }
  }
  bars.forEach((b, i) => {
    if (!b.dup) return
    const have = new Set(notes.filter(n => n.b === i && twin(n)).map(n => n.cp))
    for (const o of orig) if (o.b === b.o && !gone.has(o.ch) && !have.has(o.id)) lines.push(`smazat v kopii (takt ${i + 1}): ${desc(o)}`)
  })
  const whereAbs = (x: number) => where({ ...fromAbs(x) } as Note)
  for (const k of blocks) {
    const src = srcOf(k), a = startOf(k, src)
    if (k.E > k.L + 1e-6) lines.push(`blok: ${[...new Set(src.map(n => labelOf(n.ch)))].join(' + ')} – tónů: ${src.length}, začátek: ${whereAbs(a)}, jedno kolo: ${fmt(k.L)} šestnáctin, opakovat ${fmt(k.E / k.L)}× až po: ${whereAbs(a + k.E)}; původní tóny těchto kanálů v opakovaném úseku nahradit`)
  }
  diff.value = lines.length ? `${track.value} – počet pokynů: ${lines.length}\n${lines.join('\n')}` : 'Žádné změny proti zápisu ve hře.'
  replay(); draw()
}

/** Takty, kterých se týká tempo a takt v liště: označené, jinak ten pod ukazatelem. */
const target = (): number[] => (selBars.size ? [...selBars].sort((a, b) => a - b) : [barIdx(cursor)])
/** Výčet taktů po souvislých úsecích: „2–3, 7“. */
const runs = (list: number[]) => list.reduce<number[][]>((r, i) => { const l = r[r.length - 1]; if (l && l[1] === i - 1) l[1] = i; else r.push([i, i]); return r }, []).map(([a, z]) => (a === z ? `${a + 1}` : `${a + 1}–${z + 1}`)).join(', ')

function draw(): void {
  const p = pps(), w = Math.max(200, scroll.clientWidth - HEAD), h = scroll.clientHeight
  // Ostré čáry a písmo i na jemném displeji.
  const dpr = devicePixelRatio || 1
  if (roll.width !== w * dpr || roll.height !== h * dpr) { roll.width = w * dpr; roll.height = h * dpr; roll.style.width = `${w}px`; roll.style.height = `${h}px` }
  space.style.width = `${HEAD + Math.ceil(dur * p)}px`
  const sx = scroll.scrollLeft, sy = scroll.scrollTop, g = roll.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  const X = (t: number) => t * p - sx
  g.fillStyle = '#10131c'; g.fillRect(0, 0, w, h)
  const first = Math.max(0, barIdx(sx / p)), lastT = (sx + w) / p, st = step()
  // Svislé čáry: takt, doby (podle jmenovatele taktu) a mřížka, je-li dost místa.
  const lines: [number, string][] = []
  for (let i = first; i < bars.length && bars[i].t <= lastT; i++) {
    const b = bars[i], n = barN(b), beat = 16 / b.den
    if (st * b.u * p >= 7) for (let k = st; k < n - 1e-6; k += st) lines.push([b.t + k * b.u, '#191e2c'])
    for (let k = 1; k < b.num; k++) lines.push([b.t + k * beat * b.u, '#262d42'])
    lines.push([b.t, '#4a5470'])
  }
  for (const c of chans) {
    const top = RULER + c.y - sy, rh = rowH(c), on = level(c) > 0
    if (top > h || top + c.h < RULER) continue
    g.save(); g.beginPath(); g.rect(0, Math.max(RULER, top), w, c.h); g.clip()
    g.fillStyle = '#141826'; g.fillRect(0, top, w, c.h)
    if (isPerc(c.from)) { g.fillStyle = '#10131c'; g.fillRect(0, top + (c.h - VEL - PROW) / 2, w, PROW) }
    else for (let m = c.lo; m < c.hi; m++) {
      const y = top + (c.hi - 1 - m) * rh
      if ([1, 3, 6, 8, 10].includes(m % 12)) { g.fillStyle = '#0e111a'; g.fillRect(0, y, w, rh) }
      if (m % 12 === 0) { g.fillStyle = '#3a4258'; g.fillRect(0, y + rh - 1, w, 1); g.fillStyle = '#8891a8'; g.font = '10px system-ui'; g.fillText(`c${m / 12 - 1}`, 3, y + rh - 2) }
    }
    for (const [t, color] of lines) { g.fillStyle = color; g.fillRect(Math.round(X(t)), top, 1, c.h) }
    for (const i of selBars) { g.fillStyle = 'rgba(242,193,78,0.11)'; g.fillRect(X(bars[i].t), top, barN(bars[i]) * bars[i].u * p, c.h) }
    // Bloky: podbarvený úsek a nahoře lišta – první kolo sytě, opakování světleji, dílky po kolech a úchyt vpravo.
    for (const k of blocks) {
      const src = srcOf(k)
      if (!src.some(n => n.ch === c.id)) continue
      const a = startOf(k, src), x0 = X(timeAbs(a)), x1 = X(timeAbs(a + k.E)), picked = src.some(n => sel.has(n))
      g.fillStyle = 'rgba(255,255,255,0.045)'; g.fillRect(x0, top, x1 - x0, c.h)
      g.globalAlpha = 0.4; g.fillStyle = c.color; g.fillRect(x0, top, x1 - x0, STRIP)
      g.globalAlpha = 1; g.fillRect(x0, top, X(timeAbs(a + k.L)) - x0, STRIP)
      g.fillStyle = '#10131c'; for (let q = k.L; q < k.E - 1e-6; q += k.L) g.fillRect(X(timeAbs(a + q)) - 1, top, 2, STRIP)
      g.font = 'bold 9px system-ui'; g.fillText(k.E > k.L + 1e-6 ? `blok ×${fmt(k.E / k.L)}` : 'blok', x0 + 4, top + 9)
      g.fillStyle = '#fff'; g.fillRect(x1 - 3, top, 3, STRIP)
      g.strokeStyle = picked ? '#fff' : c.color; g.lineWidth = picked ? 2 : 1; g.strokeRect(x0 + 0.5, top + 0.5, x1 - x0 - 1, c.h - 1)
    }
    g.globalAlpha = on ? 1 : 0.3
    for (const n of notes) {
      if (n.ch !== c.id || covered.has(n)) continue
      const t = tOf(n), d = dOf(n)
      if (t > lastT || t + d < sx / p) continue
      const x = X(t), y = RULER + yOf(n, c) - sy + 1, nw = Math.max(3, (isPerc(c.from) ? 0 : d) * p - 1)
      g.globalAlpha = (on ? 1 : 0.3) * (n.rep ? 0.55 : 1)
      g.fillStyle = c.color; g.fillRect(x, y, nw, rh - 2)
      if (sel.has(n)) { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - 1, y - 1, nw + 2, rh); g.globalAlpha = on ? 1 : 0.3 }
    }
    // Linka hlasitosti: tenká čára je 100 %, body jdou tahat; před prvním a za posledním bodem platí jeho hodnota.
    const vy = top + c.h - VEL, ey = (v: number) => top + c.h - 3 - Math.min(1.5, v) / 1.5 * (VEL - 6)
    g.globalAlpha = 1; g.fillStyle = '#262d42'; g.fillRect(0, vy, w, 1)
    g.setLineDash([2, 4]); g.strokeStyle = '#3a4258'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, ey(1) + 0.5); g.lineTo(w, ey(1) + 0.5); g.stroke(); g.setLineDash([])
    g.globalAlpha = on ? 1 : 0.3; g.strokeStyle = c.color; g.fillStyle = c.color; g.lineWidth = 1.5
    g.beginPath(); g.moveTo(0, ey(c.env[0]?.v ?? 1))
    for (const q of c.env) g.lineTo(X(timeAt(q)), ey(q.v))
    g.lineTo(w, ey(c.env[c.env.length - 1]?.v ?? 1)); g.stroke()
    for (const q of c.env) { g.beginPath(); g.arc(X(timeAt(q)), ey(q.v), 3.5, 0, 7); g.fill() }
    g.globalAlpha = 1
    // Mezi kanály jen tenká čára jako mezi jejich hlavičkami.
    g.fillStyle = '#3a4258'; g.fillRect(0, top, w, 1)
    g.restore()
  }
  if (band) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.setLineDash([4, 3]); g.strokeRect(band[0] - sx, RULER + band[1] - sy, band[2] - band[0], band[3] - band[1]); g.setLineDash([]) }
  // Horní lišta. Nahoře řada taktů (klik označí, Shift rozsah, Cmd/Ctrl přidá nebo ubere), pod ní pruh pozice
  // se značkami tempa a taktu tam, kde se mění; smyčka je žlutá čára pod označenými takty.
  g.fillStyle = '#2b3349'; g.fillRect(0, 0, w, BARS_H)
  g.fillStyle = '#1b2030'; g.fillRect(0, BARS_H, w, RULER - BARS_H)
  const rg = range()
  for (let i = first; i < bars.length && bars[i].t <= lastT; i++) {
    const b = bars[i], prev = bars[i - 1], x = X(b.t), bw = barN(b) * b.u * p
    if (selBars.has(i)) { g.fillStyle = '#f2c14e'; g.fillRect(x + 1, 1, bw - 1, BARS_H - 2) }
    g.fillStyle = '#5b6480'; g.fillRect(Math.round(x), 0, 1, RULER)
    if (bw > 22 || i % 4 === 0) { g.fillStyle = selBars.has(i) ? '#10131c' : '#d8dce8'; g.font = `${selBars.has(i) ? 'bold ' : ''}12px system-ui`; g.fillText(String(i + 1), x + 4, 15) }
    const marks = [(!prev || prev.num !== b.num || prev.den !== b.den) && `${b.num}/${b.den}`, (!prev || Math.round(bpm(prev)) !== Math.round(bpm(b))) && `♩ ${Math.round(bpm(b))}`].filter(Boolean)
    if (marks.length) { g.fillStyle = '#f2c14e'; g.font = '10px system-ui'; g.fillText(marks.join(' · '), x + 4, BARS_H + 15) }
  }
  if (looping && rg) { g.fillStyle = '#f2c14e'; g.fillRect(X(bars[rg[0]].t), RULER - 4, (barEnd(rg[1]) - bars[rg[0]].t) * p, 4) }
  g.fillStyle = '#3a4258'; g.fillRect(0, RULER - 1, w, 1)
  const cx = X(cursor)
  g.fillStyle = '#ff5a5a'; g.fillRect(cx - 1, 0, 2, h)
  g.beginPath(); g.moveTo(cx - 7, 0); g.lineTo(cx + 7, 0); g.lineTo(cx, 11); g.fill()
  $('pos').textContent = `takt ${barIdx(cursor) + 1}/${bars.length} · ${cursor.toFixed(1).replace('.', ',')} s`
  $('loop').classList.toggle('on', looping)
  const picked = [...sel]
  $<HTMLButtonElement>('block').disabled = !picked.some(n => n.blk === undefined)
  $<HTMLButtonElement>('unblock').disabled = !picked.some(n => n.blk !== undefined)
  // Tempo a takt v liště ukazují první z cílových taktů (kromě pole, do kterého se právě píše).
  const tg = target(), tb = bars[tg[0]]
  if (document.activeElement !== bpmIn) bpmIn.value = String(Math.round(bpm(tb)))
  if (document.activeElement !== numIn) numIn.value = String(tb.num)
  denIn.value = String(tb.den)
  $('scope').textContent = `${selBars.size ? 'označené: ' : 'pod ukazatelem: '}${tg.length > 1 ? 'takty' : 'takt'} ${runs(tg)}`
}

/** Posune noty tak, aby byl ukazatel vidět. */
function follow(): void {
  const x = cursor * pps(), w = scroll.clientWidth - HEAD
  if (x < scroll.scrollLeft || x > scroll.scrollLeft + w - 80) scroll.scrollLeft = Math.max(0, x - 80)
}
function stop(): void { player?.stop(); player = null; $('play').textContent = '▶ Přehrát' }
/** Tón pro přehrání: čas a délka ve vteřinách, nástroj kanálu a síla přepočtená podle jeho základní síly. */
const sound = (n: Note) => { const c = chanOf(n); return { t: tOf(n), d: isPerc(n.inst) ? 0.1 : dOf(n), m: n.m, ch: n.ch, inst: c.inst, v: n.v * VOL[c.inst] / VOL[c.from] } }
function play(): void {
  if (player) { stop(); return }
  const rg = looping ? range() : null
  if (rg && (cursor < bars[rg[0]].t || cursor >= barEnd(rg[1]) - 0.05)) cursor = bars[rg[0]].t
  if (cursor >= dur - 0.5) cursor = 0
  follow()
  player = audition(notes.filter(n => !covered.has(n)).map(sound), cursor, gain, ch => mixOf(chans.find(c => c.id === ch)!))
  if (player) $('play').textContent = '■ Zastavit'
}
/** Rozehraná skladba naváže od stejného místa s novými notami, ať je změna hned slyšet. */
function replay(): void { if (player) { stop(); play() } }
function seek(t: number): void { const on = !!player; stop(); cursor = Math.max(0, Math.min(dur - 0.1, t)); if (on) play(); follow(); draw() }
/** Hlasitost, dozvuk a chorus kanálů se mění za běhu, bez nového spuštění. */
function levels(): void { for (const c of chans) player?.set(c.id, mixOf(c)) }
/** Mimo přehrávání se tón při chycení a změně výšky krátce ozve. */
const ping = (n: Note) => { if (!player) { const s = sound(n); audition([{ ...s, t: 0, d: Math.min(s.d, 0.6) }], 0, gain, () => ({ ...mixOf(chanOf(n)), vol: chanOf(n).vol, env: [] })) } }

/** Poloha myši v obsahu: x v bodech od začátku skladby, y od horního okraje prvního pruhu; ruler = horní lišta. */
const at = (e: MouseEvent) => { const r = roll.getBoundingClientRect(), ry = e.clientY - r.top; return { x: e.clientX - r.left + scroll.scrollLeft, y: ry - RULER + scroll.scrollTop, ruler: ry < RULER, top: ry < BARS_H } }
const chanAt = (y: number) => chans.find(c => y >= c.y && y < c.y + c.h) ?? null
const widthOf = (n: Note) => Math.max(3, (isPerc(n.inst) ? 0 : dOf(n)) * pps())
function hitNote(x: number, y: number): Note | null {
  const c = chanAt(y)
  if (!c) return null
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i]
    if (n.ch !== c.id || covered.has(n)) continue
    const nx = tOf(n) * pps(), ny = yOf(n, c)
    if (x >= nx - 1 && x <= nx + widthOf(n) && y >= ny && y < ny + rowH(c)) return n
  }
  return null
}
const onEdge = (n: Note, x: number) => !isPerc(n.inst) && x > (tOf(n) + dOf(n)) * pps() - EDGE && dOf(n) * pps() > EDGE * 2
const mark = () => { undo.push(JSON.stringify(state())); if (undo.length > 200) undo.shift() }
let nextId = -1
const fresh = () => { nextId = Math.min(nextId, ...notes.map(n => n.id - 1)); return nextId-- }
const drag = (move: (e: MouseEvent) => void, done: () => void) => {
  const up = () => { removeEventListener('mousemove', move); removeEventListener('mouseup', up); done() }
  addEventListener('mousemove', move); addEventListener('mouseup', up)
}
const seekDrag = (e: MouseEvent) => {
  const on = !!player; stop()
  const to = (ev: MouseEvent) => { cursor = Math.min(dur - 0.1, timeAt(place(at(ev).x / pps()))); draw() }
  to(e); drag(to, () => { if (on) play() })
}

/** Blok, jehož lišta je pod myší, a co z ní: pravý úchyt (end), nebo tělo. */
function hitBlock(x: number, y: number): { k: Block; a: number; end: boolean } | null {
  const c = chanAt(y)
  if (!c || y - c.y >= STRIP) return null
  for (const k of blocks) {
    const src = srcOf(k)
    if (!src.some(n => n.ch === c.id)) continue
    const a = startOf(k, src), x0 = timeAbs(a) * pps(), x1 = timeAbs(a + k.E) * pps()
    if (x >= x0 - 2 && x <= x1 + 5) return { k, a, end: x >= x1 - 7 }
  }
  return null
}
/** Poloha myši v šestnáctinách od začátku skladby, přichycená na mřížku. */
const absAt = (x: number) => absOf(place(x / pps()))

roll.onmousedown = e => {
  const { x, y, ruler, top } = at(e)
  if (ruler) {
    if (!top) { seekDrag(e); return }
    // Řada taktů: klik označí takt (podruhé odznačí), tah nebo Shift rozsah, Cmd/Ctrl přidá nebo ubere jednotlivý takt.
    const i = barIdx(x / pps()), add = e.metaKey || e.ctrlKey, before = new Set(selBars)
    if (add) { if (selBars.has(i)) selBars.delete(i); else selBars.add(i); anchor = i; draw(); return }
    const from = e.shiftKey ? anchor : i, only = !e.shiftKey && before.size === 1 && before.has(i)
    if (!e.shiftKey) anchor = i
    let dragged = false
    const to = (ev: MouseEvent) => {
      const j = barIdx(Math.max(0, at(ev).x / pps()))
      if (j !== i) dragged = true
      selBars = new Set(Array.from({ length: Math.abs(j - from) + 1 }, (_, q) => Math.min(from, j) + q)); draw()
    }
    to(e); drag(to, () => { if (only && !dragged) { selBars = new Set(); draw() } })
    return
  }
  const vc = chanAt(y)
  if (vc && y >= vc.y + vc.h - VEL) {
    // Linka hlasitosti: tah za bod ho posouvá, klik jinde přidá nový bod a rovnou ho drží (hlasitost po 5 %, místo na mřížce).
    const vAt = (qy: number) => Math.round(Math.max(0, Math.min(1, (vc.y + vc.h - 3 - qy) / (VEL - 6))) * 30) / 20
    const ey = (v: number) => vc.y + vc.h - 3 - Math.min(1.5, v) / 1.5 * (VEL - 6)
    mark()
    let pt = vc.env.find(q => Math.abs(timeAt(q) * pps() - x) < 7 && Math.abs(ey(q.v) - y) < 7), moved = !pt
    if (!pt) { pt = { ...place(x / pps()), v: vAt(y) }; vc.env.push(pt); sortEnv(vc) }
    const grab = pt
    drag(ev => { const q = at(ev), to = place(q.x / pps()), v = vAt(q.y); if (to.b !== grab.b || to.p !== grab.p || v !== grab.v) moved = true; Object.assign(grab, to, { v }); draw() },
      () => { if (moved) { sortEnv(vc); changed() } else undo.pop() })
    draw(); return
  }
  const hb = hitBlock(x, y)
  if (hb) {
    const { k, a } = hb
    sel = new Set(srcOf(k))
    // Tah za pravý úchyt roztahuje blok (opakování přibývají); s Alt mění délku jednoho kola.
    if (!hb.end && !e.altKey) { draw(); return }
    mark()
    const L0 = k.L, E0 = k.E
    drag(ev => {
      const q = Math.max(step(), r3(absAt(at(ev).x) - a))
      if (e.altKey) { k.L = q; k.E = Math.max(E0, q) } else k.E = Math.max(k.L, q)
      regen(); draw()
    }, () => { if (k.L === L0 && k.E === E0) undo.pop(); else changed() })
    draw(); return
  }
  const n = hitNote(x, y)
  if (!n) {
    if (Math.abs(x - cursor * pps()) < 5) { seekDrag(e); return }
    // Tah v prázdnu: výběr tónů obdélníkem.
    const to = (ev: MouseEvent) => { const q = at(ev); band = [Math.min(x, q.x), Math.min(y, q.y), Math.max(x, q.x), Math.max(y, q.y)]; draw() }
    drag(to, () => {
      const b = band; band = null
      sel = new Set(b ? notes.filter(k => { if (k.rep || covered.has(k)) return false; const c = chanOf(k), kx = tOf(k) * pps(), ky = yOf(k, c); return kx < b[2] && kx + widthOf(k) > b[0] && ky < b[3] && ky + rowH(c) > b[1] }) : [])
      draw()
    })
    return
  }
  // Dopočítaná kopie bloku se neupravuje: klik označí předlohu.
  if (n.rep) { const k = blocks.find(q => q.id === n.blk); sel = new Set(k ? srcOf(k) : []); draw(); return }
  if (e.shiftKey) { if (sel.has(n)) sel.delete(n); else sel.add(n); draw(); return }
  if (!sel.has(n)) sel = new Set([n])
  mark()
  let grab = n
  if (e.altKey) {
    const copies = [...sel].map(k => { const c: Note = { ...k, id: fresh(), blk: undefined }; if (k === n) grab = c; return c })
    notes.push(...copies); sel = new Set(copies)
  }
  ping(grab)
  const resize = !e.altKey && sel.size === 1 && onEdge(n, x), group = [...sel].map(k => ({ k, t: tOf(k), m: k.m })), t0 = tOf(grab), l0 = grab.l
  let moved = e.altKey
  drag(ev => {
    const q = at(ev), dt = (q.x - x) / pps()
    if (resize) { const l = Math.max(step(), r3(Math.round((l0 + dt / bars[grab.b].u) / step()) * step())); if (l !== grab.l) { grab.l = l; moved = true } }
    else {
      const shift = timeAt(place(t0 + dt)) - t0, dm = Math.round((y - q.y) / rowH(chanOf(grab))), before = grab.m
      for (const { k, t, m } of group) {
        const c = chanOf(k), to = place(t + shift), nm = isPerc(c.from) ? m : Math.max(c.lo, Math.min(c.hi - 1, m + dm))
        if (to.b !== k.b || to.p !== k.p || nm !== k.m) moved = true
        k.b = to.b; k.p = to.p; k.m = nm
      }
      if (grab.m !== before) ping(grab)
    }
    regen(); draw()
  }, () => { if (moved) { lanes(); changed() } else undo.pop() })
}
// Dvojklik do prázdna v pruhu: nový tón toho kanálu (dvě šestnáctiny, u jiné mřížky jeden její krok).
roll.ondblclick = e => {
  const { x, y, ruler } = at(e), c = chanAt(y)
  if (ruler || !c || hitNote(x, y)) return
  if (y >= c.y + c.h - VEL) {
    // Dvojklik na bod linky hlasitosti ho smaže.
    const i = c.env.findIndex(q => Math.abs(timeAt(q) * pps() - x) < 7)
    if (i >= 0) { mark(); c.env.splice(i, 1); changed() }
    return
  }
  const t = x / pps(), u = bars[barIdx(t)].u, perc = isPerc(c.from), row = Math.floor((y - c.y) / ROW)
  mark()
  const n: Note = { id: fresh(), ...place(t - step() * u / 2), l: perc ? 0.5 : step() === 1 ? 2 : step(), m: perc ? 0 : c.hi - 1 - row, inst: c.from, ch: c.id, v: notes.find(k => k.ch === c.id)?.v ?? VOL[c.from] }
  notes.push(n); sel = new Set([n]); ping(n); lanes(); changed()
}
// Pod myší: tón, kanál, takt a doba – ať se dá říct „takt 12, třetí doba“.
roll.onmousemove = e => {
  if (e.buttons) return
  const { x, y, ruler } = at(e), t = Math.max(0, x / pps()), bi = barIdx(t), b = bars[bi], n = ruler ? null : hitNote(x, y), hb = ruler ? null : hitBlock(x, y)
  const vel = !ruler && chans.some(c => y >= c.y + c.h - VEL && y < c.y + c.h)
  roll.style.cursor = ruler ? 'pointer' : vel ? 'ns-resize' : hb ? (hb.end ? 'ew-resize' : 'pointer') : n ? (onEdge(n, x) && sel.size <= 1 ? 'ew-resize' : 'move') : Math.abs(x - cursor * pps()) < 5 ? 'col-resize' : 'crosshair'
  $('info').textContent = `${n ? (isPerc(n.inst) ? `${labelOf(n.ch)} · ` : `${tone(n)} · ${labelOf(n.ch)} · délka ${fmt(n.l)} · `) : vel ? 'linka hlasitosti · ' : ''}takt ${bi + 1}, doba ${Math.min(b.num, Math.floor((t - b.t) / (b.u * 16 / b.den)) + 1)}`
}
addEventListener('keydown', e => {
  if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type === 'number')) return
  const k = e.key, bi = barIdx(cursor)
  const edit = (f: (n: Note) => void) => { if (!sel.size) return; mark(); sel.forEach(f); lanes(); changed(); if (sel.size === 1) ping([...sel][0]) }
  if (e.code === 'Space') play()
  else if ((k === 'Delete' || k === 'Backspace') && sel.size) { mark(); notes = notes.filter(n => !sel.has(n)); sel = new Set(); changed() }
  else if (k === 'z' && (e.metaKey || e.ctrlKey)) $('undo').click()
  else if (k === 'Escape') { sel = new Set(); selBars = new Set(); draw() }
  else if (k === 'b' || k === 'B') $('block').click()
  else if (k === 'l' || k === 'L') $('loop').click()
  else if ((k === 'ArrowUp' || k === 'ArrowDown') && e.altKey) {
    // Do nejbližšího kanálu stejného druhu (s výškami, nebo bicí) v daném směru; síla se přepočte na základ nového nástroje.
    const s = k === 'ArrowUp' ? -1 : 1
    edit(n => {
      const c = chanOf(n)
      for (let i = chans.indexOf(c) + s; chans[i]; i += s) if (isPerc(chans[i].from) === isPerc(c.from)) { n.v = force(n) * VOL[chans[i].from]; n.ch = chans[i].id; n.inst = chans[i].from; delete n.blk; break }
    })
  }
  else if (k === 'ArrowUp' || k === 'ArrowDown') { const s = (k === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 12 : 1); edit(n => { if (!isPerc(n.inst)) n.m = Math.max(12, Math.min(119, n.m + s)) }) }
  else if ((k === 'ArrowLeft' || k === 'ArrowRight') && e.altKey) { const s = k === 'ArrowRight' ? 1 : -1; edit(n => { Object.assign(n, place(tOf(n) + s * step() * bars[s < 0 && n.p < 1e-6 ? Math.max(0, n.b - 1) : n.b].u)) }) }
  else if (k === 'ArrowLeft') seek(bars[cursor > bars[bi].t + 0.01 ? bi : Math.max(0, bi - 1)].t)
  else if (k === 'ArrowRight') seek(bars[Math.min(bars.length - 1, bi + 1)].t)
  else if (k === 'Home') seek(0)
  else if (k === 'End') seek(bars[Math.max(0, bars.length - 4)].t)
  else return
  e.preventDefault()
})
/** Tempo nebo takt cílových taktů. Noty drží svou polohu v taktu; co se do kratšího taktu nevejde, zmizí (krok zpět to vrátí). */
function retune(f: (b: Bar) => void): void {
  const cb = barIdx(cursor), frac = (cursor - bars[cb].t) / bars[cb].u
  mark()
  for (const i of target()) f(bars[i])
  notes = notes.filter(n => n.p < barN(bars[n.b]) - 1e-6)
  retime(); cursor = Math.min(dur - 0.1, bars[cb].t + Math.min(frac, barN(bars[cb])) * bars[cb].u)
  changed()
}
bpmIn.onchange = () => { const v = Math.max(20, Math.min(300, Number(bpmIn.value) || 0)); bpmIn.blur(); retune(b => { b.u = 15 / v }) }
numIn.onchange = () => { const v = Math.max(1, Math.min(16, Math.round(Number(numIn.value)) || 4)); numIn.blur(); retune(b => { b.num = v }) }
denIn.onchange = () => retune(b => { b.den = Number(denIn.value) })
grid.onchange = draw
// Hlavička kanálu: tah nahoru a dolů mění pořadí pruhů (sousedi se prohodí, když myš přejde jejich střed);
// klik bez tahu označí všechny tóny kanálu (pak třeba Shift + ↓ o oktávu níž).
heads.onmousedown = e => {
  const el = e.target as HTMLElement, head = el.closest<HTMLElement>('.head')
  if (!head || el.closest('button, select, input')) return
  const c = chans[Number(head.dataset.c)]
  let moved = false
  e.preventDefault()
  drag(ev => {
    const hs = [...heads.querySelectorAll<HTMLElement>('.head')].map(h => h.getBoundingClientRect()), i = chans.indexOf(c)
    const j = i + 1 < hs.length && ev.clientY > hs[i + 1].top + hs[i + 1].height / 2 ? i + 1 : i > 0 && ev.clientY < hs[i - 1].top + hs[i - 1].height / 2 ? i - 1 : i
    if (j === i) return
    chans.splice(i, 1); chans.splice(j, 0, c); moved = true
    lanes(); headsHtml(); draw()
  }, () => { if (moved) changed(); else { sel = new Set(notes.filter(n => n.ch === c.id && !n.rep && !covered.has(n))); draw() } })
}
heads.oninput = e => {
  const el = e.target as HTMLInputElement, c = chans[Number(el.closest<HTMLElement>('.head')?.dataset.c)]
  const k = el.dataset.a as Knob
  if (!c || !(k in KNOBS)) return
  // Dozvuk a chorus na běžné hodnotě se neukládají, ať po změně nástroje platí běžná hodnota toho nového.
  const v = Number(el.value) / 100
  if (k === 'vol') c.vol = v; else c[k] = pct(v) === pct(std(c, k)) ? undefined : v
  const knob = el.closest<HTMLElement>('.knob')!, btn = knob.querySelector('button')!
  knob.classList.toggle('off', off(c, k)); btn.title = knobTitle(c, k); btn.querySelector('.num')!.textContent = knobNum(k, v)
  levels()
}
heads.onchange = e => {
  const el = e.target as HTMLInputElement, c = chans[Number(el.closest<HTMLElement>('.head')?.dataset.c)]
  if (!c) return
  if (el.dataset.a === 'inst') { c.inst = el.value; headsHtml() }
  changed()
}
heads.onclick = e => {
  const el = e.target as HTMLElement
  if (el.id === 'add') {
    const inst = $<HTMLSelectElement>('addinst').value, taken = new Set([...chans.map(c => c.id), ...gone, ...orig.map(n => n.ch)])
    // Jméno kanálu jako ve hře: „piano 3“, u bicích první kanál zvuku bez čísla („kick“, další „kick 2“).
    const name = (k: number) => (isPerc(inst) && k === 1 ? inst : `${inst} ${k}`)
    let ord = 1
    while (taken.has(name(ord))) ord++
    // Nový kanál nad plochu smyčců a bicí.
    mark()
    const i = isPerc(inst) ? -1 : chans.findIndex(c => c.from === 'pad' || isPerc(c.from))
    chans.splice(i < 0 ? chans.length : i, 0, newChan(name(ord), inst, chans.length, true))
    lanes(); headsHtml(); changed(); return
  }
  const c = chans[Number(el.closest<HTMLElement>('.head')?.dataset.c)], a = el.dataset.a
  if (!c) return
  if (a === 'del') {
    mark()
    if (!c.isNew) gone.add(c.id)
    notes = notes.filter(n => n.ch !== c.id); chans = chans.filter(x => x !== c); sel = new Set()
    lanes(); headsHtml(); changed(); return
  }
  if (a === 'std') { const k = el.dataset.k as Knob; mark(); if (k === 'vol') c.vol = 1; else c[k] = undefined; headsHtml(); changed(); return }
  if (a !== 'mute' && a !== 'solo') return
  c[a] = !c[a]; headsHtml(); levels(); draw()
}
$('undo').onclick = () => { const last = undo.pop(); if (last) { restore(JSON.parse(last)); cursor = Math.min(cursor, dur - 0.1); changed() } }
$('reset').onclick = () => { if (!confirm(`Zahodit všechny úpravy skladby ${track.value}?`)) return; localStorage.removeItem(key()); load() }
$('loop').onclick = () => { looping = !looping; draw() }
// Do bloku: označené tóny se stanou předlohou. Blok začíná na začátku taktu prvního tónu a jedno kolo končí s taktem posledního.
$('block').onclick = () => {
  const src = [...sel].filter(n => !n.rep && n.blk === undefined)
  if (!src.length) return
  mark()
  const first = Math.min(...src.map(absOf)), end = Math.max(...src.map(n => absOf(n) + (isPerc(n.inst) ? 0.5 : n.l)))
  const b0 = bars[fromAbs(first).b], b1 = bars[fromAbs(end - 1e-3).b], L = b1.a + barN(b1) - b0.a
  const id = Math.max(0, ...blocks.map(k => k.id)) + 1
  for (const n of src) n.blk = id
  blocks.push({ id, pre: r3(first - b0.a), L, E: L }); changed()
}
// Rozpustit: blok zmizí, předloha i opakování zůstanou jako obyčejné tóny.
$('unblock').onclick = () => {
  const ids = new Set([...sel].flatMap(n => (n.blk === undefined ? [] : [n.blk])))
  if (!ids.size) return
  mark()
  for (const n of notes) if (n.blk !== undefined && ids.has(n.blk)) { delete n.blk; delete n.rep }
  blocks = blocks.filter(k => !ids.has(k.id)); changed()
}
// Efekty hudby: platí pro všechny skladby, drží se v prohlížeči zvlášť a jsou slyšet hned.
const revIn = $<HTMLInputElement>('rev'), choIn = $<HTMLInputElement>('cho'), compIn = $<HTMLInputElement>('comp')
try { musicFx(JSON.parse(localStorage.getItem('stary-dub-noty-fx') ?? '{}')) } catch { /* poškozené nastavení se zahodí */ }
{ const f = musicFx(); revIn.value = String(f.reverb * 100); choIn.value = String(f.chorus * 100); compIn.checked = f.comp }
revIn.oninput = choIn.oninput = compIn.oninput = () => {
  localStorage.setItem('stary-dub-noty-fx', JSON.stringify(musicFx({ reverb: Number(revIn.value) / 100, chorus: Number(choIn.value) / 100, comp: compIn.checked })))
  changed(false)
}

// Vývoz MIDI: stopa na kanál, jméno stopy = kanál; síla tónu jde do souboru jako poměr k základní síle nástroje (půlka = běžný tón).
$('mout').onclick = () => {
  const bytes = toMidi({
    bars: bars.map(({ u, num, den }) => ({ u, num, den })),
    tracks: chans.map(c => ({ name: c.id, inst: c.inst, notes: notes.filter(n => n.ch === c.id && !covered.has(n)).map(n => ({ a: absOf(n), l: n.l, m: n.m, v: n.v / VOL[c.from] / 2 })) })),
  })
  download(new Blob([bytes as BlobPart], { type: 'audio/midi' }), 'mid')
}
function download(blob: Blob, ext: string): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = `${track.value}.${ext}`; a.click()
  URL.revokeObjectURL(a.href)
}
// Vývoz WAV: skladba se všemi úpravami, hlasitostmi a efekty se vykreslí mimo reálný čas (stereo, 16 bitů) a zesílí tak, aby špička byla těsně pod plnou hlasitostí.
$('wav').onclick = async () => {
  const btn = $<HTMLButtonElement>('wav'), text = btn.textContent
  btn.disabled = true; btn.textContent = 'Vykresluji…'
  try {
    const buf = await renderNotes(notes.filter(n => !covered.has(n)).map(sound), dur, gain, ch => mixOf(chans.find(c => c.id === ch)!))
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, out = new DataView(new ArrayBuffer(44 + n * 4))
    let peak = 1e-6
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
    const k = 0.9 * 32767 / peak, str = (at: number, x: string) => [...x].forEach((ch, i) => out.setUint8(at + i, ch.charCodeAt(0)))
    str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true)
    out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true)
    for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, Math.round(L[i] * k), true); out.setInt16(46 + i * 4, Math.round(R[i] * k), true) }
    download(new Blob([out], { type: 'audio/wav' }), 'wav')
  } finally { btn.disabled = false; btn.textContent = text }
}

/** Vymění úsek taktů (smaže `del` taktů od `at` a vloží nové) a posune tóny za ním; tóny smazaných taktů zmizí. */
function spliceBars(at: number, del: number, add: Bar[], extra: Note[] = []): void {
  const cb = barIdx(cursor)
  notes = notes.filter(n => !n.rep && (n.b < at || n.b >= at + del))
  for (const n of notes) if (n.b >= at + del) n.b += add.length - del
  for (const c of chans) { c.env = c.env.filter(q => q.b < at || q.b >= at + del); for (const q of c.env) if (q.b >= at + del) q.b += add.length - del }
  bars.splice(at, del, ...add); notes.push(...extra); retime()
  selBars = new Set(add.map((_, i) => at + i)); cursor = bars[Math.min(cb, bars.length - 1)].t
  lanes(); changed()
}
/** Úsek taktů, se kterým pracují tlačítka: od prvního do posledního označeného, jinak takt pod ukazatelem. */
const span = (): [number, number] => range() ?? [barIdx(cursor), barIdx(cursor)]
// Nový prázdný takt za úsekem, s tempem a taktem toho před ním.
$('baradd').onclick = () => { const [, z] = span(); mark(); spliceBars(z + 1, 0, [{ ...bars[z], o: null, dup: false }]) }
// Zdvojit: kopie úseku i s tóny hned za ním (opakování bloků se nekopírují, jen jejich předlohy).
$('bardup').onclick = () => {
  const [a, z] = span(), k = z - a + 1
  mark()
  const copies = notes.filter(n => !n.rep && n.b >= a && n.b <= z).map(n => ({ ...n, id: fresh(), b: n.b + k, blk: undefined, cp: n.id >= 0 ? n.id : n.cp }))
  const lines = chans.map(c => c.env.filter(q => q.b >= a && q.b <= z).map(q => ({ ...q, b: q.b + k })))
  spliceBars(z + 1, 0, bars.slice(a, z + 1).map(b => ({ ...b, dup: b.o !== null })), copies)
  chans.forEach((c, i) => { c.env.push(...lines[i]); sortEnv(c) }); changed()
}
$('bardel').onclick = () => { const [a, z] = span(); if (z - a + 1 >= bars.length) return; mark(); spliceBars(a, z - a + 1, []) }
/**
 * Dovoz MIDI nahradí noty, takty a kanály skladby. Stopa se jménem kanálu jde do svého kanálu a tón na stejném místě
 * se stejnou výškou si nechá původní číslo, takže pokyny ukážou jen to, co se v souboru opravdu změnilo.
 */
function importMidi(buf: ArrayBuffer): void {
  let song: ReturnType<typeof fromMidi>
  try { song = fromMidi(buf) } catch { alert('Soubor se nepodařilo přečíst jako MIDI.'); return }
  if (!song.tracks.length) { alert('V souboru nejsou žádné tóny.'); return }
  mark()
  const got = song.bars.map((b, i) => ({ ...b, o: i < origBars.length ? i : null }))
  bars = got.map(b => ({ ...b, t: 0, a: 0 })); retime()
  const origIds = new Set(orig.map(n => n.ch)), used = new Set<string>(), spot = (ch: string, n: { b: number; m: number }, perc: boolean) => `${ch}|${n.b}|${perc ? '' : n.m}`
  const free = new Map<string, Note[]>()
  for (const o of orig) { const k = spot(o.ch, o, isPerc(o.inst)); free.set(k, [...(free.get(k) ?? []), o]) }
  const out: Note[] = [], saved: Saved['chans'] = []
  let id = -1
  for (const t of song.tracks) {
    // Jméno stopy je kanál, pokud má tvar „nástroj pořadí“ a nástroj je stejného druhu (bicí nebo s výškami); jinak se kanál pojmenuje podle nástroje.
    const w = t.name.match(/^(\w+)( \d+)?$/)?.[1] ?? '', fits = w in VOL && isPerc(w) === isPerc(t.inst) && (w !== 'pad' || origIds.has(t.name))
    let ch = fits && !used.has(t.name) ? t.name : ''
    for (let k = 1; !ch; k++) { const c = isPerc(t.inst) && k === 1 ? t.inst : `${t.inst} ${k}`; if (!used.has(c) && !origIds.has(c)) ch = c }
    used.add(ch)
    const from = origIds.has(ch) ? ch.split(' ')[0] : t.inst
    const was = chans.find(c => c.id === ch)
    saved.push({ id: ch, inst: t.inst, from, vol: was?.vol ?? 1, rev: was?.rev, cho: was?.cho, pan: was?.pan, env: was?.env, isNew: !origIds.has(ch) })
    for (const n of t.notes) {
      // MIDI drží polohy po tikách (1/120 šestnáctiny): tón, který sedí na původním do dvou setin šestnáctiny, se vrátí přesně na jeho místo a délku.
      const q = fromAbs(n.a), list = free.get(spot(ch, { ...q, m: n.m }, isPerc(from))) ?? [], k = list.findIndex(o => Math.abs(o.p - q.p) < 0.02)
      const old = k < 0 ? null : list.splice(k, 1)[0], l = old && (isPerc(from) || Math.abs(old.l - n.l) < 0.02) ? old.l : n.l
      // Síla jde do MIDI po 127 stupních: co se liší o méně než dvě setiny, je původní síla.
      const v = n.v * 2 * VOL[from]
      out.push({ id: old?.id ?? id--, b: q.b, p: old?.p ?? q.p, l, m: isPerc(from) ? 0 : n.m, v: old && Math.abs(old.v - v) < 0.02 * VOL[from] ? old.v : v, inst: from, ch })
    }
  }
  restore({ notes: out, chans: saved, gone: [...origIds].filter(c => !used.has(c)), bars: got, blocks: [] })
  cursor = Math.min(cursor, dur - 0.1); selBars = new Set(); changed()
}
$('min').onclick = () => $('mfile').click()
$<HTMLInputElement>('mfile').onchange = async e => { const el = e.target as HTMLInputElement, f = el.files?.[0]; el.value = ''; if (f) importMidi(await f.arrayBuffer()) }
$('copy').onclick = () => { diff.select(); void navigator.clipboard?.writeText(diff.value) }
$('play').onclick = play
track.onchange = load
zoom.oninput = () => { draw(); follow(); draw() }
scroll.onscroll = draw
addEventListener('resize', draw)
setInterval(() => {
  if (!player) return
  cursor = player.pos()
  const rg = looping ? range() : null
  if (rg && cursor >= barEnd(rg[1])) { seek(bars[rg[0]].t); return }
  if (cursor >= dur) { stop(); cursor = 0 }
  follow(); draw()
}, 50)

for (const q of scoreList()) track.add(new Option(`${q.name} (${Math.round(q.seconds)} s)`, q.name))
track.value = new URLSearchParams(location.search).get('s') ?? track.value
load()
