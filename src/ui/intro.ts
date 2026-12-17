// Spouštěcí animace při načtení stránky: žalud dopadne do tmy, vyroste z něj Starý dub, scéna se rozplyne do úvodní
// obrazovky a na ni se snesou písmena loga. Časování je ve style.css (`#intro`, `#menu.intro`).
import { UI } from './hud.ts'

/** Logo z osmi písmen přes sebe (art/logo.px.js); každé je samostatný obrázek, aby se mohlo snést zvlášť. */
export const logoHtml = (): string =>
  `<h1 class="logo" aria-label="Starý dub">${Array.from({ length: 8 }, (_, i) => `<img src="${UI}logo_${i}.png" alt="" style="--i:${i}">`).join('')}</h1>`

/** Přehraje úvod přes hotovou úvodní obrazovku. Klik nebo klávesa ho přeskočí. */
export function playIntro(menu: HTMLElement): void {
  // Kdo si pohyb nepřeje, a skripty s automatickým prohlížečem jdou rovnou do nabídky.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.webdriver) return
  const el = document.createElement('div')
  el.id = 'intro'
  el.setAttribute('aria-hidden', 'true')
  const leaves = Array.from({ length: 9 }, (_, i) => `<i class="leaf" style="--x:calc(var(--u) * ${(i * 11) % 41 - 20});--dx:calc(var(--u) * ${(i * 7) % 17 - 8});--t:${(4 + (i * 5) % 9 * 0.25).toFixed(2)}s;--c:${['#7cb84a', '#b8dc62', '#f0a83c'][i % 3]}"></i>`).join('')
  el.innerHTML = `<div class="scene"><i class="glow"></i><i class="ground"></i><img class="oak young" src="${UI}f_oak_2.png" alt=""><img class="oak old" src="${UI}f_oak_3.png" alt=""><img class="acorn" src="${UI}fx_bigacorn.png" alt="">${leaves}</div><small>Klik nebo klávesa přeskočí</small>`
  document.body.append(el)
  const end = (): void => { el.remove(); window.removeEventListener('keydown', key, true) }
  const skip = (): void => { end(); menu.classList.remove('intro') }
  const key = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^F\d/.test(e.key)) return
    // Enter by jinak rovnou stiskl tlačítko nabídky, které má pod úvodem fokus.
    e.preventDefault(); e.stopImmediatePropagation(); skip()
  }
  window.addEventListener('keydown', key, true)
  el.addEventListener('click', skip)
  // Obal má jedinou vlastní animaci, závěrečné zmizení; animace potomků sem probublají taky.
  el.addEventListener('animationend', e => { if (e.target === el) end() })
  const imgs = [...el.querySelectorAll('img'), ...menu.querySelectorAll<HTMLImageElement>('.logo img')]
  const ready = Promise.allSettled(imgs.map(i => i.decode()))
  void Promise.race([ready, new Promise(r => setTimeout(r, 2000))]).then(() => {
    if (!el.isConnected) return
    el.classList.add('run'); menu.classList.add('intro')
  })
}
