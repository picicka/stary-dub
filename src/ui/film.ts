// Filmečky v ohlašovacích oknech: krátká scéna z kreseb hry (jednotky a sídla v barvách rodů, strom, střely),
// rozpohybovaná jen přes CSS (viz „Filmečky“ ve style.css). Scéna se jednou odehraje a pak v ní zůstane drobný pohyb.
// Všechny míry jsou v obrazových bodech kresby (1 bod = 2 px na obrazovce), polohy v procentech šířky pásu.
import type { NationId, UnitId } from '../game/data.ts'
import { cityIconUrl, unitIconUrl, unitStepUrls } from '../view/nationArt.ts'
import { shotFor } from '../view/shots.ts'
import { UI } from './hud.ts'

export type FilmSeason = 'spring' | 'summer' | 'autumn' | 'winter' | null

/** Věc na scéně: obrázek, velikost v bodech kresby, poloha vlevo v procentech a styl navíc. */
function prop(url: string, w: number, h: number, x: number, cls = '', style = ''): string {
  return `<i class="fp ${cls}" style="left:${x}%;width:${w * 2}px;height:${h * 2}px;background-image:url(${url});${style}"></i>`
}
const pic = (name: string) => `${UI}${name}.png`

/**
 * Zvuky k právě skládanému filmečku: `jméno@čas` (s). Sbírají je `unit` a `shot`, `stage` je zapíše do `data-cues`
 * a okno je po otevření přehraje (Hud.open). Kroků jsou nejvýš tři a střela zazní jen v prvních dvou obězích, ať okno neruší.
 */
let cues: string[] = []
const cue = (name: string, at: number) => { if (cues.filter(c => c.startsWith(`${name}@`)).length < (name === 'move' ? 3 : 2)) cues.push(`${name}@${at.toFixed(2)}`) }

interface Walk { from: number; to: number; at?: number; dur?: number; idle?: 'hop' | 'sway' | 'none'; /** Stojící jednotka hledí doleva. */ flip?: boolean }
/**
 * Jednotka: přijde z `from` do `to` (procenta šířky), cestou poskakuje, pak stojí a pohupuje se. Kresby hledí doprava;
 * kdo jde doleva, je zrcadlově otočený. `at` = kdy vyrazí (s), `dur` = jak dlouho jde.
 */
function unit(type: UnitId, nation: NationId, w: Walk): string {
  const at = w.at ?? 0, dur = w.dur ?? 2.6, left = w.to < w.from || !!w.flip
  const steps = Math.max(1, Math.round(dur / 0.32))
  const idle = w.idle ?? 'sway'
  const inner = `animation:fbob .32s steps(2) ${at}s ${steps}${idle === 'none' ? '' : `, ${idle === 'hop' ? 'fhop .9s' : 'fsway 1.8s'} ease-in-out ${(at + dur + (type.length % 3) * 0.17).toFixed(2)}s infinite`}`
  // Cestou se střídají kreslené snímky kroku (krok, stoj, druhý krok, stoj); kdo je nemá, jen poskakuje.
  const step = dur > 0.3 ? unitStepUrls(type, nation) : null
  const walk = (kf: string) => `animation:${kf} .64s step-end ${at}s ${Math.max(1, Math.round(dur / 0.64))}`
  const layers = step ? `<i class="fw" style="background-image:url(${unitIconUrl(type, nation)});${walk('fstep0')}"></i><i class="fw" style="opacity:0;background-image:url(${step[0]});${walk('fstep1')}"></i><i class="fw" style="opacity:0;background-image:url(${step[1]});${walk('fstep2')}"></i>` : ''
  if (dur > 0.3) cue('move', at + 0.1)
  return `<i class="fu" style="--x0:${w.from}%;--x1:${w.to}%;left:${w.from}%;animation:fwalk ${dur}s linear ${at}s both"><i style="${step ? '' : `background-image:url(${unitIconUrl(type, nation)});`}${left ? '--f:-1;' : ''}${inner}">${layers}</i></i>`
}

/** Střela, která létá obloukem z `from` do `to` pořád dokola; `at` = kdy poprvé vyletí, `every` = perioda. */
function shot(url: string, from: number, to: number, at: number, every: number, height = 46, size = 9): string {
  // Výstřel a dopad (střela doletí v 55 % periody) v prvních dvou obězích.
  for (const k of [0, 1]) { cue('shoot', at + k * every); cue('hit', at + k * every + every * 0.55) }
  return `<i class="fs" style="--x0:${from}%;--x1:${to}%;animation:ffly ${every}s linear ${at}s infinite both"><i style="width:${size * 2}px;height:${size * 2}px;background-image:url(${url});--h:${-height}px;animation:farc ${every}s linear ${at}s infinite both"></i></i>`
}
/** Obláček prachu při dopadu střely (stejná perioda a začátek jako střela). */
const puff = (x: number, at: number, every: number, big = false) => `<i class="fpuff${big ? ' big' : ''}" style="left:${x}%;animation:fpuff ${every}s linear ${at}s infinite both"></i>`

/** Pozadí: obloha podle období a nálady, vzdálený les a pruh země. */
function stage(mood: string, season: FilmSeason, body: string): string {
  const w = season === 'winter' ? '_w' : ''
  // Dvě řady lesa: vzdálená (menší, bledší, hustá) zaplní obzor, bližší stojí před ní. Pás je nízký, ať v něm není prázdná obloha;
  // vysoký zůstává jen tam, kde roste Starý dub nebo letí obří žalud.
  const far = Array.from({ length: 17 }, (_, i) => prop(pic(`f_forest_${1 + ((i + 1) % 2)}${w}`), 24, 36, -2 + i * 6.3 + (i % 3), 'ftree far', `bottom:${26 + (i % 2) * 3}px`)).join('')
  const trees = [3, 11, 17, 26, 38, 45, 57, 63, 74, 86, 93].map((x, i) => prop(pic(`f_forest_${1 + (i % 2)}${w}`), 32, 48, x, 'ftree', `bottom:${14 + (i % 3) * 2}px`)).join('')
  const tall = /foak|fx_bigacorn/.test(body)
  const sounds = cues.join(','); cues = []
  return `<div class="film ${mood} ${season ?? 'summer'}${tall ? ' tall' : ''}" aria-hidden="true"${sounds ? ` data-cues="${sounds}"` : ''}><div class="fsky"></div>${far}${trees}<div class="fground" style="background-image:url(${pic('t_grass_1')})"></div>${body}</div>`
}

/** Vyhlášení války: útočníkovo vojsko přitáhne k hráčovu sídlu a stroj ho začne ostřelovat. */
export function warFilm(by: NationId, me: NationId, season: FilmSeason): string {
  const s = shotFor(by, 'catapult', true)
  return stage('war', season, [
    prop(cityIconUrl(2, me), 32, 48, 80, 'fcity fshake', 'animation:fshake 2.4s linear 4.1s infinite both'),
    unit('spearman', me, { from: 72, to: 72, dur: 0.1, idle: 'hop' }),
    unit('catapult', by, { from: -12, to: 6, at: 0.9, dur: 3, idle: 'none' }),
    unit('archer', by, { from: -12, to: 20, at: 0.6, dur: 2.9 }),
    unit('spearman', by, { from: -12, to: 32, at: 0.3, dur: 2.8 }),
    unit('warrior', by, { from: -12, to: 43, at: 0, dur: 2.8, idle: 'hop' }),
    shot(pic(s.frame), 10, 84, 4.1, 2.4, 62, 5),
    puff(84, 4.1, 2.4),
  ].join(''))
}

/** První setkání: zvědové obou rodů si vyjdou naproti a zůstanou stát proti sobě. */
export function contactFilm(they: NationId, me: NationId, season: FilmSeason): string {
  return stage('meet', season, [
    unit('scout', me, { from: -10, to: 38, dur: 3, idle: 'hop' }),
    unit('scout', they, { from: 110, to: 54, dur: 3, at: 0.2, idle: 'hop' }),
    unit('warrior', they, { from: 110, to: 68, dur: 2.9, at: 0.9 }),
    unit('warrior', me, { from: -10, to: 24, dur: 2.9, at: 0.7 }),
  ].join(''))
}

/** Projekt Starý dub: u sídla rodu roste strom po stupních, hrabáči kolem něj pracují. */
export function oakFilm(by: NationId, season: FilmSeason): string {
  return stage('oak', season, [
    prop(cityIconUrl(2, by), 32, 48, 8, 'fcity'),
    ...[0, 1, 2, 3].map(k => prop(pic(`f_oak_${k}`), 48, 64, 52, `foak g${k}`)),
    unit('worker', by, { from: 20, to: 44, dur: 2.2, idle: 'hop' }),
    unit('worker', by, { from: 20, to: 72, dur: 3.4, at: 0.4, idle: 'hop' }),
    unit('spearman', by, { from: 20, to: 86, dur: 4, at: 0.8 }),
  ].join(''))
}

/** První obří žalud: z dospělého stromu letí přes celý kraj žalud a dopadá na vzdálené sídlo. */
export function acornFilm(by: NationId, season: FilmSeason): string {
  return stage('war acorn', season, [
    prop(pic('f_oak_3'), 48, 64, 2, 'foak'),
    prop(pic('f_sling'), 32, 48, 20, 'fsling'),
    unit('worker', by, { from: 30, to: 30, dur: 0.1, idle: 'hop' }),
    prop(cityIconUrl(2, 'free'), 32, 48, 80, 'fcity', 'animation:fshake 4s linear 1.2s infinite both;filter:grayscale(.5)'),
    shot(pic('fx_bigacorn'), 24, 84, 1.2, 4, 96, 12),
    puff(84, 1.2, 4, true),
  ].join(''))
}

/** Velký sněm: rod kolem dostavěného (nebo dobytého) sněmu slaví. */
export function wonderFilm(by: NationId, season: FilmSeason, taken: boolean): string {
  return stage(taken ? 'war' : 'oak', season, [
    prop(pic('f_wonder'), 32, 48, 44, 'fwonder'),
    unit(taken ? 'spearman' : 'worker', by, { from: -10, to: 28, dur: 2.6, idle: 'hop' }),
    unit('warrior', by, { from: -10, to: 16, dur: 2.6, at: 0.5, idle: 'hop' }),
    unit(taken ? 'archer' : 'settler', by, { from: 110, to: 64, dur: 2.6, at: 0.2, idle: 'hop' }),
    unit('scout', by, { from: 110, to: 78, dur: 2.6, at: 0.7, idle: 'hop' }),
  ].join(''))
}

/**
 * Konec hry: pod Starým dubem slaví vítěz (`winner`); prohrál-li hráč (`loser`), jeho stěhovaví odcházejí.
 * Bez vítěze z řad rodů (padlo poslední sídlo) tančí na troskách krysáci.
 */
export function overFilm(winner: NationId | null, loser: NationId | null, season: FilmSeason): string {
  const w = winner ?? 'barb'
  return stage(loser ? 'dusk' : 'oak win', season, [
    prop(pic(winner ? 'f_oak_3' : 'f_ruins'), winner ? 48 : 32, winner ? 64 : 48, winner ? 40 : 46, winner ? 'foak' : 'fwonder'),
    ...(winner && !loser ? [12, 31, 58, 77, 90].map((x, i) => `<i class="fdrop" style="left:${x}%;background-image:url(${pic('fx_acorn')});animation-delay:${(i * 0.7).toFixed(1)}s"></i>`) : []),
    unit('warrior', w, { from: -10, to: 26, dur: 2.4, idle: 'hop' }),
    unit('spearman', w, { from: -10, to: 14, dur: 2.4, at: 0.5, idle: 'hop' }),
    unit('archer', w, { from: 110, to: 66, dur: 2.4, at: 0.3, idle: 'hop' }),
    ...(loser ? [unit('settler', loser, { from: 76, to: 112, dur: 7, at: 1.5, idle: 'none' }), unit('worker', loser, { from: 82, to: 112, dur: 6, at: 2.6, idle: 'none' })] : [unit('scout', w, { from: 110, to: 80, dur: 2.4, at: 0.8, idle: 'hop' })]),
  ].join(''))
}

/** Nabídka míru: vojska obou rodů se od sebe rozejdou domů a uprostřed se sejdou čenichové. */
export function peaceFilm(they: NationId, me: NationId, season: FilmSeason): string {
  return stage('meet', season, [
    prop(cityIconUrl(2, me), 32, 48, 1, 'fcity'),
    prop(cityIconUrl(2, they), 32, 48, 87, 'fcity'),
    unit('spearman', me, { from: 34, to: 14, at: 1, dur: 2.4 }),
    unit('warrior', me, { from: 44, to: 22, at: 0.5, dur: 2.6 }),
    unit('archer', they, { from: 66, to: 84, at: 1, dur: 2.4 }),
    unit('warrior', they, { from: 56, to: 76, at: 0.5, dur: 2.6 }),
    unit('scout', me, { from: 12, to: 44, at: 3.2, dur: 2.4, idle: 'hop' }),
    unit('scout', they, { from: 86, to: 56, at: 3.4, dur: 2.4, idle: 'hop' }),
  ].join(''))
}

/** Odmítnutý mír: hráčův čenich dojde před jejich šik, šik se nepohne a jeho rváč vykročí proti němu. */
export function refusedFilm(they: NationId, me: NationId, season: FilmSeason): string {
  return stage('war', season, [
    unit('catapult', they, { from: 90, to: 90, dur: 0.1, idle: 'none', flip: true }),
    unit('archer', they, { from: 80, to: 80, dur: 0.1, flip: true }),
    unit('spearman', they, { from: 70, to: 70, dur: 0.1, flip: true }),
    unit('scout', me, { from: -10, to: 36, dur: 3, idle: 'sway' }),
    unit('warrior', they, { from: 60, to: 47, at: 3.4, dur: 1.4, idle: 'hop' }),
  ].join(''))
}

/**
 * Svobodný kmen: palisáda kmene s krysí stráží. `mood` = jak s hráčem vychází: `calm` přichází krosnář a čenich,
 * `lord` u kmene stojí hráčova hlídka a kmen odvádí, `foe` hráčovo vojsko stojí před palisádou a ta se brání.
 */
export function tribeFilm(me: NationId, season: FilmSeason, mood: 'calm' | 'lord' | 'foe'): string {
  const town = prop(cityIconUrl(2, 'free'), 32, 48, 70, 'fcity', mood === 'foe' ? 'animation:fshake 2.6s linear 3.4s infinite both' : '')
  if (mood === 'foe') {
    const s = shotFor('barb', 'archer', false)
    return stage('war', season, [
      town,
      unit('spearman', 'barb', { from: 62, to: 62, dur: 0.1, idle: 'hop', flip: true }),
      unit('archer', 'barb', { from: 88, to: 88, dur: 0.1, flip: true }),
      unit('archer', me, { from: -12, to: 16, at: 0.5, dur: 2.8 }),
      unit('spearman', me, { from: -12, to: 30, at: 0.2, dur: 2.8 }),
      unit('warrior', me, { from: -12, to: 42, dur: 2.8, idle: 'hop' }),
      shot(pic(s.frame), 86, 34, 3.4, 2.6, 40, 5),
      puff(34, 3.4, 2.6),
    ].join(''))
  }
  return stage(mood === 'lord' ? 'dusk' : 'meet', season, [
    town,
    unit('warrior', 'barb', { from: 88, to: 88, dur: 0.1 }),
    ...(mood === 'lord'
      ? [unit('spearman', me, { from: 56, to: 56, dur: 0.1, idle: 'sway' }), unit('worker', 'barb', { from: 66, to: 18, at: 0.6, dur: 5, idle: 'none' }), unit('trader', me, { from: -10, to: 10, at: 2.4, dur: 2.4, idle: 'hop' })]
      : [unit('spearman', 'barb', { from: 60, to: 60, dur: 0.1, idle: 'hop', flip: true }), unit('trader', me, { from: -10, to: 44, at: 0.2, dur: 3.2, idle: 'hop' }), unit('scout', me, { from: -10, to: 28, at: 0.9, dur: 3 })]),
  ].join(''))
}

/** Dobytý svobodný kmen čeká na rozhodnutí: hráčovo vojsko stojí kolem palisády, krysí stráž skládá zbraně a odchází stranou. */
export function fateFilm(me: NationId, season: FilmSeason): string {
  return stage('war', season, [
    prop(cityIconUrl(2, 'free'), 32, 48, 44, 'fcity'),
    unit('warrior', me, { from: -12, to: 30, dur: 2.6, idle: 'hop' }),
    unit('spearman', me, { from: -12, to: 16, at: 0.4, dur: 2.6 }),
    unit('archer', me, { from: -12, to: 4, at: 0.8, dur: 2.4 }),
    unit('warrior', 'barb', { from: 60, to: 80, at: 1.6, dur: 3, idle: 'sway' }),
    unit('spearman', 'barb', { from: 56, to: 92, at: 2.2, dur: 3.6, idle: 'sway' }),
  ].join(''))
}

/** Pád hráčova sídla: dobyvatelovo vojsko vchází do sídla a slaví, hráčovi stěhovaví a hrabáči odcházejí. */
export function fallFilm(by: NationId, me: NationId, season: FilmSeason): string {
  return stage('dusk', season, [
    prop(cityIconUrl(2, me), 32, 48, 52, 'fcity fshake', 'animation:fshake 3s linear 0s 1 both;filter:brightness(.8)'),
    unit('settler', me, { from: 48, to: -14, at: 0.8, dur: 7, idle: 'none' }),
    unit('worker', me, { from: 54, to: -14, at: 2, dur: 7, idle: 'none' }),
    unit('archer', by, { from: 112, to: 88, at: 0.9, dur: 2.4 }),
    unit('spearman', by, { from: 112, to: 76, at: 0.5, dur: 2.6, idle: 'hop' }),
    unit('warrior', by, { from: 112, to: 66, dur: 2.6, idle: 'hop' }),
  ].join(''))
}
