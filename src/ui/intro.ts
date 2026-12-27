// Úvodní filmeček při prvním otevření hry: video public/assets/intro/intro.mp4, nahrané z pixelcore projektu
// art/intro-film (art/intro-film/film.sh). Podzimní soumrak v kraji po lidech, vítr kutálí žalud opuštěnou vsí, kolem
// strašáka a po popraskané silnici, až zapadne do praskliny; za jarního rána z něj vyrazí klíček a obraz se prolne do
// úvodní obrazovky se Starým dubem. Titulky a zvuk jsou tady a řídí se časem videa. Před filmečkem je karta se žaludem,
// na který se kliká, protože prohlížeč zvuk před prvním gestem nepustí. Při dalších otevřeních se jen snese logo.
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
/** Okamžiky videa (s): žalud zapadne do praskliny, klíček začne růst, prolnutí do úvodní obrazovky, konec. */
const T_DROP = 17.4, T_GROW = 22.4, T_OUT = 29, T_END = 32.7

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
  // Video se načítá už pod kartou, aby po kliknutí hned běželo.
  const video = Object.assign(document.createElement('video'), { src: `${import.meta.env.BASE_URL}assets/intro/intro.mp4`, muted: true, playsInline: true, preload: 'auto' })
  const end = (): void => {
    cancelAnimationFrame(raf); el.remove(); introSound('off')
    window.removeEventListener('keydown', key, true)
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

  function start(): void {
    started = true
    unlockAudio(); introSound('wind')
    el.innerHTML = `<p class="cap"></p><small>Klik nebo klávesa přeskočí</small>`
    el.prepend(video)
    el.addEventListener('click', skip)
    // Video, které nejde přehrát (chybí soubor, prohlížeč ho neumí), nesmí nechat hráče před černou obrazovkou.
    video.addEventListener('error', skip)
    video.play().catch(skip)
    const cap = el.querySelector<HTMLElement>('.cap')!
    // Jednorázové okamžiky filmečku, seřazené podle času videa.
    const cues: [number, () => void][] = [
      [0, () => video.classList.add('on')],
      ...CAPTIONS.map(([t, text], i): [number, () => void] => [t, () => {
        cap.textContent = text; cap.className = 'cap'; void cap.offsetWidth; cap.className = i === CAPTIONS.length - 1 ? 'cap stay' : 'cap show'
      }]),
      [T_DROP, () => sfx('drop')],
      [T_GROW - 0.4, () => introSound('music')],
      [T_OUT, () => { el.classList.add('out'); menu.classList.add('intro', 'postfilm') }],
      [T_END, end],
    ]
    cues.sort((a, b) => a[0] - b[0])
    let next = 0
    const tick = (): void => {
      while (next < cues.length && cues[next][0] <= video.currentTime) cues[next++][1]()
      if (el.isConnected) raf = requestAnimationFrame(tick)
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
