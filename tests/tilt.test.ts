import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pad, standScale, toScreen, toSource } from '../src/view/tiltMath.ts'

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`)

test('leporelo: bez náklonu se obraz nemění a kamera nepřesahuje', () => {
  const [u, v] = toSource(0.3, 0.7, 0)
  near(u, 0.3); near(v, 0.7)
  near(standScale(0.4, 0), 1)
  assert.deepEqual(pad(0), [0, 0])
})

test('leporelo: náklon nikdy nesahá mimo přesah kamery a obraz jen zmenšuje', () => {
  for (const t of [0.3, 1]) {
    const [px, py] = pad(t)
    for (const x of [0, 0.5, 1]) for (const y of [0, 0.25, 1]) {
      const [u, v] = toSource(x, y, t)
      assert.ok(u >= -px - 1e-9 && u <= 1 + px + 1e-9 && v >= -py - 1e-9 && v <= 1 + py + 1e-9, `${u}, ${v}`)
    }
    // vodorovně: bod obrazovky ukazuje aspoň na jeden bod kamery (zvětšení ≤ 1), dole přesně 1 : 1
    assert.ok(toSource(1, 0, t)[0] - toSource(0, 0, t)[0] >= 1)
    near(toSource(1, 1, t)[0] - toSource(0, 1, t)[0], 1)
  }
})

test('leporelo: převod na obrazovku je opakem převodu z obrazovky', () => {
  for (const [x, y] of [[0.1, 0.2], [0.5, 0.5], [0.9, 0.97]]) {
    const [bx, by] = toScreen(...toSource(x, y, 1), 1)
    near(bx, x); near(by, y)
  }
})

test('leporelo: natažení figurky přesně ruší zploštění desky v její řadě', () => {
  for (const y of [0.1, 0.5, 0.9]) {
    const e = 1e-6, [u0, v0] = toSource(0.5, y, 1), v1 = toSource(0.5, y + e, 1)[1], u1 = toSource(0.5 + e, y, 1)[0]
    const squash = (e / (v1 - v0)) / (e / (u1 - u0)) // svislé měřítko vůči vodorovnému
    near(standScale(v0, 1) * squash, 1, 1e-4)
  }
})
