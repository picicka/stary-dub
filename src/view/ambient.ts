// Drobný život na mapě mezi tahy: vítr v trávě, motýli a odlesky na řekách.
import Phaser from 'phaser'
import type { MapScene } from './MapScene.ts'
import { ROW_H, TILE_W } from '../game/hex.ts'
import { idx } from '../game/rules.ts'
import { D_FOG } from './mapData.ts'

/** Drobný život ve výřezu: poryvy větru v trávě, odlesky na řekách a motýli nad loukami. */
export function breeze(sc: MapScene, view: Phaser.Geom.Rectangle, tick: number): void {
  const s = sc.host.state
  const me = s.players[sc.host.me]
  const y0 = Math.max(0, Math.floor(view.y / ROW_H) - 1), y1 = Math.min(s.H - 1, Math.ceil(view.bottom / ROW_H))
  const x0 = Math.max(0, Math.floor(view.x / TILE_W) - 1), x1 = Math.min(s.W - 1, Math.ceil(view.right / TILE_W))
  // Čím větší výřez, tím menší šance na pole, ať se obraz nezahltí.
  const rate = Math.min(1, 220 / Math.max(1, (y1 - y0 + 1) * (x1 - x0 + 1)))
  // Zima: tráva je pod sněhem a řeky pod ledem; místo větru a motýlů se přes celý výřez sype sníh.
  if (sc.season === 'winter') {
    const n = Math.max(5, Math.min(34, Math.round(view.width * view.height / 2600)))
    for (let k = 0; k < n; k++) {
      const big = Math.random() < 0.18
      const f = sc.add.rectangle(Math.round(view.x - 12 + Math.random() * (view.width + 12)), Math.round(view.y - 10 + Math.random() * view.height), big ? 2 : 1, 1, 0xffffff, big ? 0.95 : 0.8).setDepth(D_FOG - 1)
      const dur = 1500 + Math.random() * 900
      sc.tweens.add({ targets: f, x: f.x + 5 + Math.random() * 7, y: f.y + 16 + Math.random() * 12, duration: dur, ease: 'Linear', onComplete: () => f.destroy() })
      sc.tweens.add({ targets: f, alpha: 0, duration: dur, ease: 'Cubic.easeIn' })
    }
    // Z větví se čas od času sesune sníh: hrst vloček spadne rovnou dolů a dole se rozpráší.
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = idx(s, x, y)
      if (!s.tiles[i].forest || !me.explored[i] || Math.random() > 0.012 * rate) continue
      const bx = x * TILE_W + (y & 1) * 16 + 6 + Math.random() * 20, by = y * ROW_H + 6 + Math.random() * 8, fall = 7 + Math.random() * 5
      for (let k = 0; k < 6; k++) {
        const p = sc.add.rectangle(Math.round(bx + (Math.random() - 0.5) * 4), Math.round(by + Math.random() * 2), 1, 1, k % 3 ? 0xffffff : 0xcdd6e6).setDepth(y * 10 + 8)
        sc.tweens.add({ targets: p, y: p.y + fall, duration: 420 + k * 35, ease: 'Quad.easeIn', onComplete: () => {
          // dopad: obláček se rozletí do stran a zmizí
          sc.tweens.add({ targets: p, x: p.x + (Math.random() - 0.5) * 9, y: p.y - 1 - Math.random() * 2, alpha: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => p.destroy() })
        } })
      }
    }
    // Led na řekách se zatřpytí.
    const ice = sc.riverEdges
    for (let k = Math.min(3, ice.length); k > 0; k--) {
      const e = ice[Math.floor(Math.random() * ice.length)], q = Math.random()
      const gx = Math.round(e[0] + (e[2] - e[0]) * q), gy = Math.round(e[1] + (e[3] - e[1]) * q)
      if (!view.contains(gx, gy)) continue
      const g = [sc.add.rectangle(gx, gy, 3, 1, 0xffffff, 0), sc.add.rectangle(gx, gy, 1, 3, 0xffffff, 0)]
      for (const o of g) { o.setDepth(e[4]); sc.tweens.add({ targets: o, alpha: 0.95, duration: 160, yoyo: true, hold: 90, onComplete: () => o.destroy() }) }
    }
    return
  }
  const autumn = sc.season === 'autumn', spring = sc.season === 'spring'
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = idx(s, x, y), t = s.tiles[i]
    // Podzim: z lesů se snáší listí – houpe se ze strany na stranu, otáčí se, dopadne a chvíli zůstane ležet.
    // Když lesem projde poryv větru, strhne jich hrst najednou a odnese je o kus dál.
    if (autumn && t.forest && me.explored[i]) {
      const gust = Math.sin(x * 0.5 + y * 0.28 - tick * 0.22) + Math.sin(x * 1.7 - y * 1.3 + tick * 0.6) * 0.35 > 0.72
      const n = gust && Math.random() < 0.22 * rate ? 3 + Math.floor(Math.random() * 3) : Math.random() < 0.1 * rate ? 1 : 0
      for (let k = 0; k < n; k++) {
        const lx = x * TILE_W + (y & 1) * 16 + 3 + Math.random() * 26, ly = y * ROW_H + 1 + Math.random() * 13
        const drift = gust ? 14 + Math.random() * 16 : (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5), fall = 15 + Math.random() * 7, turn = Math.random() * 6
        const leaf = sc.add.rectangle(lx, ly, 2, 1, [0xf08a2c, 0xd6453d, 0xf2c230, 0xb8791e, 0xf2c230][Math.floor(Math.random() * 5)]).setDepth(y * 10 + 8)
        sc.tweens.addCounter({
          from: 0, to: 1, duration: gust ? 1500 + Math.random() * 700 : 2600 + Math.random() * 1400, delay: k * 90,
          onUpdate: tw => {
            const p = tw.getValue() ?? 0, flip = Math.sin(p * 17 + turn) > 0
            leaf.setPosition(Math.round(lx + drift * p + Math.sin(p * 9 + turn) * 3), Math.round(ly + fall * p - Math.abs(Math.sin(p * 9 + turn)) * 1.5))
            leaf.setSize(flip ? 2 : 1, flip ? 1 : 2)
          },
          onComplete: () => { leaf.setSize(2, 1).setDepth(y * 10 + 1.3); sc.tweens.add({ targets: leaf, alpha: 0, delay: 1800 + Math.random() * 1500, duration: 900, onComplete: () => leaf.destroy() }) },
        })
      }
    }
    // Jaro: z kvetoucích korun se sypou okvětní plátky.
    if (spring && t.forest && me.explored[i] && Math.random() < 0.06 * rate) {
      const lx = x * TILE_W + (y & 1) * 16 + 4 + Math.random() * 24, ly = y * ROW_H + 2 + Math.random() * 10, turn = Math.random() * 6
      const petal = sc.add.rectangle(lx, ly, 1, 1, Math.random() < 0.6 ? 0xf7b7d2 : 0xffffff).setDepth(y * 10 + 8)
      sc.tweens.addCounter({
        from: 0, to: 1, duration: 3200 + Math.random() * 1500,
        onUpdate: tw => { const p = tw.getValue() ?? 0; petal.setPosition(Math.round(lx + p * 12 + Math.sin(p * 8 + turn) * 3), Math.round(ly + p * 15)); petal.setAlpha(p > 0.8 ? (1 - p) * 5 : 1) },
        onComplete: () => petal.destroy(),
      })
    }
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
    if (t.t === 'grass' && me.visible[i] && !autumn && Math.random() < (spring ? 0.009 : 0.0035) * rate) {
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
