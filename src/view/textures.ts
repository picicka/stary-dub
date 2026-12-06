// Textury, které si mapa vyrábí sama při startu: ptáci, stíny mraků, měkké skvrny, vlny a šedé „duchy“ návrhů.
import Phaser from 'phaser'
import type { MapScene } from './MapScene.ts'
import { A } from './mapData.ts'
import { PLAYABLE } from '../game/data.ts'

/** Drobné textury pro oživení mapy: pták ve dvou snímcích a stín mraku. */
export function makeAmbientTextures(sc: MapScene): void {
  if (sc.textures.exists('bird')) return
  const bird = sc.textures.createCanvas('bird', 10, 3)!
  const b = bird.getContext()
  b.fillStyle = '#1a1426'
  // křídla nahoře, křídla dole
  for (const [x, y] of [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0], [5, 1], [6, 1], [7, 0], [8, 1], [9, 1]]) b.fillRect(x, y, 1, 1)
  bird.add('up', 0, 0, 0, 5, 3); bird.add('down', 0, 5, 0, 5, 3)
  bird.refresh()
  const cloud = sc.textures.createCanvas('cloud', 40, 18)!
  const c = cloud.getContext()
  c.fillStyle = '#0a1024'
  for (const [cx, cy, rx, ry] of [[14, 10, 12, 6], [25, 8, 11, 6], [22, 12, 14, 5], [8, 12, 7, 4]]) {
    for (let y = 0; y < 18; y++) for (let x = 0; x < 40; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) c.fillRect(x, y, 1, 1)
  }
  cloud.refresh()
  // Měkký stín mraku pro jemnou grafiku: prolnuté kruhové přechody, roztahuje se s vyhlazením.
  const soft = sc.textures.createCanvas('cloudSoft', 96, 48)!
  const g = soft.getContext()
  for (const [cx, cy, r] of [[34, 26, 22], [56, 22, 20], [50, 30, 24], [22, 30, 14], [72, 28, 16]]) {
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r)
    grad.addColorStop(0, 'rgba(10,16,36,0.55)'); grad.addColorStop(1, 'rgba(10,16,36,0)')
    g.fillStyle = grad; g.fillRect(0, 0, 96, 48)
  }
  soft.refresh()
  soft.setFilter(Phaser.Textures.FilterMode.LINEAR)
  // Měkká skvrna (bílá, hra ji barví): stín pod stavbami, lesní půda, hlína kolem měst.
  const blob = sc.textures.createCanvas('blob', 64, 64)!
  const bg = blob.getContext()
  const rg = bg.createRadialGradient(32, 32, 0, 32, 32, 32)
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.55, 'rgba(255,255,255,0.72)'); rg.addColorStop(1, 'rgba(255,255,255,0)')
  bg.fillStyle = rg; bg.fillRect(0, 0, 64, 64)
  blob.refresh(); blob.setFilter(Phaser.Textures.FilterMode.LINEAR)
  // Vlny: světlé protáhlé hřebeny, které na sebe navazují přes okraje textury.
  const waves = sc.textures.createCanvas('waves', 128, 128)!
  const wg = waves.getContext(), wi = wg.createImageData(128, 128)
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const u = x / 128 * Math.PI * 2, v = y / 128 * Math.PI * 2
    const a = Math.sin(u * 2 + Math.sin(v * 2) * 1.2) * Math.sin(v * 5 + Math.sin(u * 3) * 0.9)
    const i = (y * 128 + x) * 4
    wi.data[i] = 200; wi.data[i + 1] = 240; wi.data[i + 2] = 255; wi.data[i + 3] = Math.round(Math.max(0, a) ** 2.2 * 255)
  }
  wg.putImageData(wi, 0, 0)
  waves.refresh(); waves.setFilter(Phaser.Textures.FilterMode.LINEAR)
  if (!sc.anims.exists('bird')) sc.anims.create({ key: 'bird', frames: [{ key: 'bird', frame: 'up' }, { key: 'bird', frame: 'down' }], frameRate: 5, repeat: -1 })
}

/** Šedobílé obrázky vylepšení a sídel rodů pro návrhy na mapě (textura „ghost“). */
export function makeGhosts(sc: MapScene): void {
  if (sc.textures.exists('ghost')) return
  const names = ['i_farm', 'i_mine', 'i_pasture', 'i_lumber', ...PLAYABLE.map(n => `kcity_${n}_1`)].filter(n => sc.textures.get(A).has(n))
  const frames = names.map(n => sc.textures.getFrame(A, n))
  const tex = sc.textures.createCanvas('ghost', frames.reduce((a, f) => a + f.cutWidth + 2, 0), Math.max(...frames.map(f => f.cutHeight)))!
  const ctx = tex.getContext()
  let x = 0
  frames.forEach((f, k) => {
    ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, x, 0, f.cutWidth, f.cutHeight)
    const img = ctx.getImageData(x, 0, f.cutWidth, f.cutHeight)
    const d = img.data
    for (let q = 0; q < d.length; q += 4) {
      // stín pod obrázkem (poloprůhledný) pryč, zbytek do světlé šedi
      if (d[q + 3] < 255) { d[q + 3] = 0; continue }
      const l = Math.round(105 + (0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]) * 0.59)
      d[q] = l; d[q + 1] = l; d[q + 2] = Math.min(255, l + 8)
    }
    ctx.putImageData(img, x, 0)
    tex.add(names[k], 0, x, 0, f.cutWidth, f.cutHeight)
    x += f.cutWidth + 2
  })
  tex.refresh()
}
