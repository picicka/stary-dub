// Náhled: postava z listu ChatGPT dostane kosti a z jednoho obrázku vzniknou snímky hry
// (stoj, _w1, _w2, _a1, _a2) v rámu 42×42. Zatím jen do shots/kosti, do atlasu nic nezapisuje.
// node scripts/kosti.cjs
const fs = require("fs")
const P = require(process.env.HOME + "/.claude/skills/codixel/core/pixel.js")

const sheet = P.load("shots/chatgpt/rody.png")
const INK = P.rgb(0x1a, 0x14, 0x26)
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

function cut(cell) {
  const b = P.trim(P.removeBg(P.crop(sheet, cell * 384, 0, 384, 512), { tol: 90, erode: 2, flood: false }), 2)
  // zbytky purpurového pozadí uvnitř kresby (mezi nohama) splynou s obrysem
  for (let i = 0; i < b.px.length; i++) {
    const c = b.px[i], r = c & 255, g = (c >> 8) & 255, bl = (c >> 16) & 255
    if (c >>> 24 && r > 110 && bl > g + 50 && g < r - 50) b.px[i] = INK
  }
  return b
}

const ANIMALS = {
  liska: {
    cell: 3, pad: [20, 12],
    bones: (r) => r
      .bone("body", null, 110, 195, 245, 175).bone("tail", "body", 125, 185, 70, 110)
      .bone("head", "body", 250, 160, 330, 115)
      .bone("hindA", "body", 105, 235, 102, 268).bone("hindA2", "hindA", 102, 268, 100, 318)
      .bone("hindB", "body", 190, 240, 192, 268).bone("hindB2", "hindB", 192, 268, 192, 318)
      .bone("frontA", "body", 252, 232, 250, 268).bone("frontA2", "frontA", 250, 268, 250, 318)
      .bone("frontB", "body", 288, 232, 290, 268).bone("frontB2", "frontB", 290, 268, 292, 318),
    paint: {
      body: box(222, 150, 316, 244),
      hindA: box(70, 245, 140, 268), hindA2: box(70, 268, 140, 325),
      hindB: box(160, 250, 222, 268), hindB2: box(160, 268, 222, 325),
      frontA: box(232, 245, 270, 268), frontA2: box(232, 268, 270, 325),
      frontB: box(272, 245, 312, 268), frontB2: box(272, 268, 312, 325),
      head: [[236, 0], [379, 0], [379, 150], [300, 160], [262, 132], [236, 100]],
      tail: [[0, 60], [110, 60], [112, 150], [100, 200], [60, 240], [0, 230]],
    },
    // kladný úhel = tlapa dozadu; vykročená noha se v koleni pokrčí
    poses: {
      stoj: {},
      w1: { body: { a: 0, dy: -4 }, hindA: 0.3, hindA2: -0.1, hindB: -0.34, hindB2: 0.4, frontA: -0.34, frontA2: 0.4, frontB: 0.28, frontB2: -0.1, tail: 0.06, head: 0.03 },
      w2: { hindA: -0.34, hindA2: 0.4, hindB: 0.3, hindB2: -0.1, frontA: 0.28, frontA2: -0.1, frontB: -0.34, frontB2: 0.4, tail: -0.06, head: -0.02 },
      a1: { body: { a: -0.06, dx: -8, dy: 2 }, head: -0.22, tail: 0.15, hindA: 0.12, hindB: 0.1, frontA: 0.2, frontB: 0.22 },
      a2: { body: { a: 0.07, dx: 12, dy: 2 }, head: 0.25, tail: -0.2, hindA: 0.35, hindB: 0.3, frontA: -0.4, frontA2: 0.25, frontB: -0.3 },
    },
  },
  bobr: {
    cell: 0, pad: [30, 24],
    bones: (r) => r
      .bone("body", null, 195, 335, 195, 150).bone("head", "body", 200, 140, 230, 40)
      .bone("tail", "body", 120, 290, 30, 290).bone("club", "body", 272, 205, 340, 80)
      .bone("legA", "body", 150, 305, 150, 355).bone("legB", "body", 250, 305, 250, 355),
    paint: {
      body: [[130, 100], [275, 100], [290, 150], [278, 190], [264, 228], [130, 228]],
      head: [[130, 0], [300, 0], [300, 128], [250, 132], [200, 112], [140, 98]],
      club: [[266, 228], [280, 190], [292, 150], [318, 70], [368, 70], [368, 232]],
      tail: [[0, 215], [112, 215], [112, 364], [0, 364]],
      legA: box(118, 326, 190, 364), legB: box(205, 326, 310, 364),
    },
    poses: {
      stoj: {},
      w1: { body: { a: -0.05, dy: -3 }, legA: { a: 0.05, dy: -8 }, legB: 0.05, tail: 0.08, head: 0.04, club: 0.06 },
      w2: { body: { a: 0.05, dy: -3 }, legA: -0.05, legB: { a: -0.05, dy: -8 }, tail: -0.08, head: -0.04, club: -0.06 },
      a1: { body: { a: -0.1, dx: -6 }, club: -0.2, head: -0.06, tail: 0.12 },
      a2: { body: { a: 0.13, dx: 10 }, club: 0.38, head: 0.1, tail: -0.12, legB: { a: -0.09, dx: 4 } },
    },
  },
}

fs.mkdirSync("shots/kosti", { recursive: true })
for (const [name, A] of Object.entries(ANIMALS)) {
  const src = cut(A.cell)
  const rig = A.bones(new P.Rig(src)).bind({ joint: 8, paint: A.paint })
  const own = P.ruler(rig.ownerMap(), 2, { step: 20 })
  rig.drawBones(own, 0, 0, {}, { scale: 2 })
  P.save(P.sheet([own, rig.legend()]), `shots/kosti/${name}-kosti.png`)

  const [px, py] = A.pad, W = src.w + px * 2, H = src.h + py
  const k = 40 / Math.max(W, H)
  const full = {}, small = {}
  let pal = null
  for (const [pose, def] of Object.entries(A.poses)) {
    const b = new P.Buf(W, H)
    rig.draw(b, px, py, def)
    full[pose] = b
    const q = P.quantize(b, 20, pal ? { palette: pal } : {})
    pal ??= q.palette
    const s = P.outline(P.cleanup(P.resize(q.buf, Math.round(W * k), Math.round(H * k), { mode: true }), { tol: 20 }), INK)
    // rám hry 42×42, postava stojí na spodním okraji uprostřed
    const f = new P.Buf(42, 42)
    f.sprite(s, (42 - s.w) >> 1, 42 - s.h)
    small[pose] = f
  }
  const names = Object.keys(A.poses)
  P.save(P.sheet([
    ...names.map((n) => ({ buf: full[n], label: n, scale: 1 })),
    ...names.map((n) => ({ buf: small[n], label: n + " 42", scale: 8 })),
    ...names.map((n) => ({ buf: small[n], label: "1:1", scale: 1 })),
  ], { cols: names.length }), `shots/kosti/${name}-animace.png`)
  const big = (n) => small[n].scaled(8)
  fs.writeFileSync(`shots/kosti/${name}-chuze.gif`, P.gif(["stoj", "w1", "stoj", "w2"].map(big), { delay: 160 }))
  fs.writeFileSync(`shots/kosti/${name}-utok.gif`, P.gif(["stoj", "a1", "a2", "a2", "stoj"].map(big), { delay: [300, 220, 90, 200, 300] }))
  console.log(name, src.w, src.h, "→", Math.round(W * k), Math.round(H * k))
}
