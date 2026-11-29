import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/600.css'
import '@fontsource/pixelify-sans/700.css'
import '@fontsource/vt323/latin.css'
import '@fontsource/vt323/latin-ext.css'
import './style.css'
import Phaser from 'phaser'
import { MapScene } from './view/MapScene.ts'
import { App } from './app.ts'
import { setUiFine } from './ui/hud.ts'
import { loadNationArt } from './view/nationArt.ts'

// Ikony jednotek v barvách národů potřebuje už úvodní menu i mapa, proto se čeká před jejich vznikem.
await loadNationArt().catch(e => console.error('Nepodařilo se připravit barvy národů', e))

const scene = new MapScene()
// Plátno má vlastní rozlišení (v jemné grafice plné rozlišení displeje, jinak bod na bod) a do okna se
// vejde zmenšením; proto se velikost nenechává na Phaseru a přepočítává se tady.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b1020',
  pixelArt: true,
  scale: { mode: Phaser.Scale.NONE, width: window.innerWidth * scene.dpr, height: window.innerHeight * scene.dpr, zoom: 1 / scene.dpr },
  scene: [scene],
})
const fit = (): void => {
  game.scale.setZoom(1 / scene.dpr)
  game.scale.resize(window.innerWidth * scene.dpr, window.innerHeight * scene.dpr)
}
window.addEventListener('resize', fit)
scene.onResolution = fit
setUiFine(scene.fine)
const app = new App(scene)
Object.assign(window, { game, app })
