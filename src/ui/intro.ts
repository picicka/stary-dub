// Úvodní filmeček při prvním otevření hry (kresby art/intro.px.js, styly „Úvodní filmeček“ ve style.css): podzimní
// soumrak v kraji po lidech, vítr kutálí žalud opuštěnou vsí, kolem strašáka a po popraskané silnici, až zapadne do
// praskliny; za jarního rána z něj vyrazí klíček a obraz se prolne do úvodní obrazovky se Starým dubem. Před filmečkem
// je karta se žaludem, na který se kliká, protože prohlížeč zvuk před prvním gestem nepustí. Při dalších otevřeních se jen snese logo.
import { introSound, sfx, unlockAudio } from '../audio.ts'
import { UI } from './hud.ts'

/** Logo z osmi písmen přes sebe (art/logo.px.js); každé je samostatný obrázek, aby se mohlo snést zvlášť. */
export const logoHtml = (): string =>
  `<h1 class="logo" aria-label="Starý dub">${Array.from({ length: 8 }, (_, i) => `<img src="${UI}logo_${i}.png" alt="" style="--i:${i}">`).join('')}</h1>`

const SEEN_KEY = 'stary-dub-intro'
const NB = ' '
/** Titulky: kdy (s) a co. Poslední zůstane stát přes prolnutí do úvodní obrazovky. */
const CAPTIONS: [number, string][] = [
  [1.2, 'Svět se změnil.'], [7.6, 'Lidé odešli.'], [13, `Jejich pole zarostla a${NB}stroje zrezly.`],
  [20.8, 'Jeden žalud ale zůstal.'], [26.4, `A${NB}hvozd si vzal kraj zpátky.`],
]
/** Kde je žalud a kamera v pásu (čas v s, bod kresby); mezi body rovnoměrně. Žalud končí nad prasklinou na 684. */
const ACORN: [number, number][] = [[1.5, -14], [5, 120], [6.2, 130], [10, 400], [11.2, 416], [17.4, 684]]
const CAM: [number, number][] = [[3, 0], [6, 40], [10, 268], [11.5, 300], [17, 480]]
/** Poryvy, které žalud nadhodí: čas a výška v bodech. */
const HOPS: [number, number][] = [[3.2, 5], [8.4, 7], [13.6, 4], [15.4, 6]]
const T_DROP = 17.4, T_CUT = 19, T_CLOSE = 19.9, T_GROW = 22.4, T_OUT = 29, T_END = 32.7

const at = (keys: [number, number][], t: number): number => {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return a + (b - a) * (t - t0) / (t1 - t0) }
  return keys[keys.length - 1][1]
}

/**
 * Úvod přes hotovou úvodní obrazovku. Poprvé (nebo s `?uvod` v adrese) karta a celý filmeček, jinak jen snesení loga.
 * `replay`: spuštěno tlačítkem v nabídce, tedy po gestu – bez karty. Klik nebo klávesa filmeček přeskočí.
 */
export function playIntro(menu: HTMLElement, replay = false): void {
  const forced = replay || new URLSearchParams(location.search).has('uvod')
  // Kdo si pohyb nepřeje, a skripty s automatickým prohlížečem jdou rovnou do nabídky.
  if (!forced && (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.webdriver)) return
  let seen = false
  try { seen = localStorage.getItem(SEEN_KEY) === '1' } catch { /* bez úložiště */ }
  if (seen && !forced) { menu.classList.add('intro'); return }

  const el = document.createElement('div')
  el.id = 'intro'
  document.body.append(el)
  let raf = 0
  const fit = (): void => el.style.setProperty('--k', String(Math.max(innerWidth / 320, innerHeight / 180)))
  const end = (): void => {
    cancelAnimationFrame(raf); el.remove(); introSound('off')
    window.removeEventListener('keydown', key, true); window.removeEventListener('resize', fit)
    try { localStorage.setItem(SEEN_KEY, '1') } catch { /* bez úložiště */ }
  }
  const skip = (): void => { end(); menu.classList.remove('intro', 'postfilm') }
  let started = false
  const key = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^F\d/.test(e.key)) return
    // Klávesa nesmí propadnout do nabídky pod filmečkem (Enter by stiskl její tlačítko).
    e.preventDefault(); e.stopImmediatePropagation()
    if (!started && e.key !== 'Escape') start(); else skip()
  }
  window.addEventListener('keydown', key, true)
  window.addEventListener('resize', fit)
  fit()

  function start(): void {
    started = true
    unlockAudio(); introSound('wind')
    const leaves = Array.from({ length: 12 }, (_, i) => `<i class="lf" style="--y:${20 + (i * 53) % 130}px;--w:${(i * 7) % 23 - 11}px;--d:${(2.6 + (i * 5) % 7 * 0.35).toFixed(2)}s;--t:${(i * 0.83 % 5).toFixed(2)}s"></i>`).join('')
    el.innerHTML = `<div class="stage"><i class="sky"></i><i class="far"></i><div class="world"><i class="near"></i><i class="crow"></i><i class="acorn"></i><i class="fore"></i></div>${leaves}`
      + `<div class="close"><i class="bg"></i><i class="sprout"></i><i class="dawn"></i></div></div><p class="cap"></p><small>Klik nebo klávesa přeskočí</small>`
    el.addEventListener('click', skip)
    const q = <T extends HTMLElement = HTMLElement>(s: string): T => el.querySelector<T>(s)!
    const stage = q('.stage'), far = q('.far'), world = q('.world'), acorn = q('.acorn'), sprout = q('.sprout'), cap = q('.cap')
    // Jednorázové okamžiky filmečku, seřazené podle času.
    const cues: [number, () => void][] = [
      [0, () => stage.classList.add('on')],
      ...CAPTIONS.map(([t, text], i): [number, () => void] => [t, () => {
        cap.textContent = text; cap.className = 'cap'; void cap.offsetWidth; cap.className = i === CAPTIONS.length - 1 ? 'cap stay' : 'cap show'
      }]),
      [T_DROP, () => sfx('drop')],
      [T_CUT, () => stage.classList.add('cut')],
      [T_CLOSE, () => { stage.classList.add('sprout'); stage.classList.remove('cut'); void stage.offsetWidth; stage.classList.add('day') }],
      [T_GROW - 0.4, () => introSound('music')],
      [T_OUT, () => { el.classList.add('out'); menu.classList.add('intro', 'postfilm') }],
      [T_END, end],
    ]
    cues.sort((a, b) => a[0] - b[0])
    let next = 0, cam = 0
    const t0 = performance.now()
    const tick = (now: number): void => {
      const t = (now - t0) / 1000
      while (next < cues.length && cues[next][0] <= t) cues[next++][1]()
      if (!el.isConnected) return
      raf = requestAnimationFrame(tick)
      if (t < T_CLOSE) {
        // Kamera dojíždí za svým cílem plynule; žalud se otáčí podle ujeté dráhy (osm snímků na otočku) a v poryvu nadskočí.
        cam += (at(CAM, t) - cam) * 0.08
        const x = at(ACORN, t), hop = HOPS.reduce((h, [g, up]) => t > g && t < g + 0.5 ? Math.sin((t - g) * 2 * Math.PI) * up : h, 0)
        const fall = Math.min(5, Math.max(0, (t - T_DROP) * 30))
        world.style.transform = `translateX(${-Math.round(cam)}px)`
        far.style.transform = `translateX(${-Math.round(cam / 3)}px)`
        acorn.style.transform = `translate(${Math.round(x)}px,${Math.round(142 - hop + fall)}px)`
        acorn.style.backgroundPositionX = `${-(Math.floor((x + 14) / 3.6) % 8) * 13}px`
      } else {
        // Klíček: deset snímků růstu, pak se lístky kývají.
        const g = (t - T_GROW) / 0.36, f = g < 0 ? 0 : g < 10 ? Math.floor(g) : [9, 10, 9, 11][Math.floor((g - 10) / 1.6) % 4]
        sprout.style.backgroundPositionX = `${-f * 120}px`
      }
    }
    raf = requestAnimationFrame(tick)
  }

  if (replay) { start(); return }
  // Hudba počká na klíček; jinak by ji spustil už klik na kartu.
  introSound('wait')
  // Karta je jen žalud; kdo chvíli nic neudělá, tomu začne pulsovat (style.css). Spustí ho klik kamkoli nebo klávesa, Esc přeskočí.
  el.innerHTML = `<div class="icard"><button aria-label="Spustit úvod"></button></div>`
  el.querySelector('button')!.focus()
  el.addEventListener('click', start, { once: true })
}
