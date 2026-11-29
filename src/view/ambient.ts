// Drobný život na mapě mezi tahy: vítr v trávě, motýli a odlesky na řekách.
import Phaser from 'phaser'
import type { MapScene } from './MapScene.ts'
import { ROW_H, TILE_W } from '../game/hex.ts'
import { idx } from '../game/rules.ts'

/** Drobný život ve výřezu: poryvy větru v trávě, odlesky na řekách a motýli nad loukami. */
export function breeze(sc: MapScene, view: Phaser.Geom.Rectangle, tick: number): void {
  const s = sc.host.state
  const me = s.players[sc.host.me]
  const y0 = Math.max(0, Math.floor(view.y / ROW_H) - 1), y1 = Math.min(s.H - 1, Math.ceil(view.bottom / ROW_H))
  const x0 = Math.max(0, Math.floor(view.x / TILE_W) - 1), x1 = Math.min(s.W - 1, Math.ceil(view.right / TILE_W))
  // Čím větší výřez, tím menší šance na pole, ať se obraz nezahltí.
  const rate = Math.min(1, 220 / Math.max(1, (y1 - y0 + 1) * (x1 - x0 + 1)))
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = idx(s, x, y), t = s.tiles[i]
    if (!me.explored[i] || (t.t !== 'grass' && t.t !== 'plains') || t.forest || t.imp || t.city >= 0) continue
    const px = x * TILE_W + (y & 1) * 16, py = y * ROW_H
    // Poryv větru (stejný jako u lesů a obilí) žene po trávě světlé proužky.
    const gust = Math.sin(x * 0.5 + y * 0.28 - tick * 0.22) + Math.sin(x * 1.7 - y * 1.3 + tick * 0.6) * 0.35
    if (gust > 0.6 && Math.random() < 0.1 * rate) {
      const r = sc.add.rectangle(Math.round(px + 6 + Math.random() * 16), Math.round(py + 8 + Math.random() * 16), 3, 1, t.t === 'grass' ? 0x8ed65a : 0xe6dc78, 0).setDepth(y * 10 + 0.9)
      sc.tweens.add({ targets: r, x: r.x + 7, duration: 620, ease: 'Linear', onComplete: () => r.destroy() })
      sc.tweens.add({ targets: r, alpha: 0.85, duration: 200, yoyo: true, hold: 180 })
    }
    // Motýl: barevná tečka, která se třepotavě přenese o kus dál.
    if (t.t === 'grass' && me.visible[i] && Math.random() < 0.0035 * rate) {
      const bx = px + 8 + Math.random() * 16, by = py + 10 + Math.random() * 12, dir = Math.random() < 0.5 ? -1 : 1
      const b = sc.add.rectangle(bx, by, 1, 1, [0xffffff, 0xfff0a0, 0xf08a2c, 0xf7b7d2][Math.floor(Math.random() * 4)]).setDepth(y * 10 + 8)
      sc.tweens.addCounter({
        from: 0, to: 1, duration: 3600 + Math.random() * 1600,
        onUpdate: tw => {
          const p = tw.getValue() ?? 0
          b.setPosition(Math.round(bx + dir * p * 22 + Math.sin(p * 19) * 2), Math.round(by - Math.sin(p * Math.PI) * 6 + Math.cos(p * 31) * 1.5))
          b.setVisible(Math.sin(p * 140) > -0.5)
        },
        onComplete: () => b.destroy(),
      })
    }
  }
  // Odlesky plují po řekách.
  const edges = sc.riverEdges
  for (let k = Math.min(4, edges.length); k > 0; k--) {
    const e = edges[Math.floor(Math.random() * edges.length)]
    if (!view.contains(e[0], e[1])) continue
    const g = sc.add.rectangle(e[0], e[1], 2, 1, 0xdff6ff, 0).setDepth(e[4])
    sc.tweens.add({ targets: g, x: e[2], y: e[3], duration: 900, ease: 'Linear', onComplete: () => g.destroy() })
    sc.tweens.add({ targets: g, alpha: 0.9, duration: 300, yoyo: true, hold: 200 })
  }
}
