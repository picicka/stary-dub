import '@fontsource/vt323/latin.css'
import '@fontsource/vt323/latin-ext.css'
import './style.css'
import Phaser from 'phaser'
import { MapScene } from './view/MapScene.ts'
import { App } from './app.ts'
import { setUiFine } from './ui/hud.ts'
import { loadNationArt } from './view/nationArt.ts'

// Ikony jednotek v barvách rodů potřebuje už úvodní menu i mapa, proto se čeká před jejich vznikem.
await loadNationArt().catch(e => console.error('Nepodařilo se připravit barvy rodů', e))

const scene = new MapScene()
const holder = document.getElementById('game')!
/**
 * Velikost plochy pro mapu v bodech okna. Bere se z obalu plátna (leží přes celé okno stejně jako rozhraní),
 * ne z `window.innerWidth`: to se v některých prohlížečích (Chrome na Linuxu) při otevření nebo zvětšení okna
 * rozchází se skutečným rozložením stránky a plátno pak zabíralo jen část okna.
 */
const area = (): [number, number] => [holder.clientWidth || window.innerWidth, holder.clientHeight || window.innerHeight]
// Plátno má vlastní rozlišení (v jemné grafice plné rozlišení displeje, jinak bod na bod) a do okna se
// vejde zmenšením; proto se velikost nenechává na Phaseru a přepočítává se tady.
const [w0, h0] = area()
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b1020',
  pixelArt: true,
  scale: { mode: Phaser.Scale.NONE, width: w0 * scene.dpr, height: h0 * scene.dpr, zoom: 1 / scene.dpr },
  scene: [scene],
})
const fit = (): void => {
  if (!game.canvas) return
  const [w, h] = area()
  const style = game.canvas.style
  // Phaser při měřítku 1 velikost ve stylu nepřepisuje, takže by po přepnutí z jemné grafiky zůstala stará.
  // Styl se nastavuje dřív než `resize`: Phaser si při něm plátno změří a podle toho přepočítává polohu myši;
  // se starým stylem by ukazatel mířil vedle pole až do další změny okna.
  const styled = style.width !== w + 'px' || style.height !== h + 'px'
  if (styled) { style.width = w + 'px'; style.height = h + 'px' }
  if (game.scale.zoom !== 1 / scene.dpr || game.scale.width !== w * scene.dpr || game.scale.height !== h * scene.dpr) {
    game.scale.setZoom(1 / scene.dpr)
    game.scale.resize(w * scene.dpr, h * scene.dpr)
  } else if (styled) game.scale.refresh()
}
window.addEventListener('resize', fit)
window.visualViewport?.addEventListener('resize', fit)
// Hlídá přímo rozměr obalu: zachytí i změnu, ke které žádná událost okna nepřišla nebo přišla dřív než nové rozměry.
new ResizeObserver(fit).observe(holder)
// Okno se mohlo změnit dřív, než hra naběhla (plátno do té doby neexistuje).
game.events.once(Phaser.Core.Events.READY, fit)
scene.onResolution = fit
setUiFine(scene.fine)
const app = new App(scene)
// Upozornění na malou obrazovku jde odkliknout; platí do zavření panelu.
try { if (sessionStorage.getItem('stary-dub-small') === '1') document.body.classList.add('small-ok') } catch { /* bez úložiště */ }
document.getElementById('small-go')?.addEventListener('click', () => { document.body.classList.add('small-ok'); try { sessionStorage.setItem('stary-dub-small', '1') } catch { /* bez úložiště */ } })
Object.assign(window, { game, app })
