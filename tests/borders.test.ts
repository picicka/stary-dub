import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deserialize, serialize } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { allianceOutlook, answerBorders, askAlliance, askEmbassy, askOpenBorders, askView, embassyBlock, outlook } from '../src/game/diplo.ts'
import {
  ATT, OPEN_AT, OPEN_TURNS, attitudeBase, beginTurn, endPlayerTurn, foundBlock, closedBorder, declareWar, drainEvents, evictUnits, foundCity, idx, killUnit, makePeace, makeUnit,
  openBorders, reachable, shiftAttitude, signOpenBorders, unitsOf, EMBASSY_ATT, EMBASSY_COST, EMBASSY_EXPEL, EMBASSY_MIN, VIEW_RADIUS, allied, embassyWord, hasEmbassy, updateVisibility,
} from '../src/game/rules.ts'
import { hexDist } from '../src/game/hex.ts'
import type { GameState } from '../src/game/types.ts'
import { plain } from './plain.ts'

/** Louka: hráč 0 a soupeř 1 mají po městě, znají se a mají mír. Ostatní jednotky jsou pryč. */
function field(seed = 7) {
  const s = createGame('aur', 'normal', 'valley', seed)
  for (const t of s.tiles) { t.t = 'grass'; t.forest = false; t.res = null; t.river = 0; t.special = null; t.imp = null }
  const a = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  const b = foundCity(s, unitsOf(s, 1).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) killUnit(s, u)
  for (const p of s.players) p.war = []
  s.players[0].met.push(1); s.players[1].met.push(0)
  for (const p of s.players) p.explored.fill(1)
  drainEvents()
  return { s, a, b }
}

/** Pole soupeřova území, které nesousedí s jeho městem, a pole vedle něj mimo území. */
function edge(s: GameState, owner: number) {
  for (let i = 0; i < s.tiles.length; i++) {
    if (s.tiles[i].owner !== owner || s.tiles[i].city < 0) continue
    const x = i % s.W, y = (i / s.W) | 0
    for (const [dx, dy] of [[1, 0], [-1, 0]]) {
      const o = idx(s, x + dx, y + dy)
      if (s.tiles[o] && s.tiles[o].owner === -1 && !s.cities.some(c => c.x === x && c.y === y)) return { inside: i, outside: o }
    }
  }
  throw new Error('nenalezeno')
}

test('hranice: vojsko na cizí území v míru nesmí, civilisté a čenich ano, ve válce a po smlouvě ano', () => {
  const { s } = field()
  const { inside, outside } = edge(s, 1)
  const ox = outside % s.W, oy = (outside / s.W) | 0
  const w = makeUnit(s, 0, 'warrior', ox, oy)
  assert.equal(closedBorder(s, w, inside), 1)
  assert.ok(!reachable(s, w).includes(inside), 'rváč na cizí pole nedojde')
  const r = exec(s, 0, { t: 'move', unit: w.id, x: inside % s.W, y: (inside / s.W) | 0 })
  assert.ok(!r.ok && /zavřené/.test(r.text ?? ''), r.text ?? '')
  const wk = makeUnit(s, 0, 'worker', ox, oy)
  assert.equal(closedBorder(s, wk, inside), -1)
  killUnit(s, wk)
  const sc = makeUnit(s, 0, 'scout', ox, oy)
  assert.equal(closedBorder(s, sc, inside), -1)
  killUnit(s, sc)
  signOpenBorders(s, 0, 1)
  assert.ok(openBorders(s, 0, 1) && openBorders(s, 1, 0))
  assert.ok(reachable(s, w).includes(inside), 'po smlouvě projde')
  s.turn += OPEN_TURNS
  assert.ok(!openBorders(s, 0, 1), 'smlouva vypršela')
  declareWar(s, 0, 1)
  assert.equal(closedBorder(s, w, inside), -1, 've válce se smí')
  assert.equal(s.players[0].openUntil[1], 0)
})

test('hranice: po míru nebo konci smlouvy vojsko území opustí na začátku svého tahu', () => {
  const { s } = field()
  const { inside } = edge(s, 1)
  declareWar(s, 0, 1)
  const w = makeUnit(s, 0, 'warrior', inside % s.W, (inside / s.W) | 0)
  makePeace(s, 0, 1)
  beginTurn(s, 0)
  assert.notEqual(s.tiles[idx(s, w.x, w.y)].owner, 1, 'jednotka stojí mimo jejich území')
  assert.ok(s.notes.some(n => n.pid === 0 && /opustilo území/.test(n.text)))
  // Na volném území se nic neděje.
  const at = [w.x, w.y]
  evictUnits(s, 0)
  assert.deepEqual([w.x, w.y], at)
})

test('vztahy: výchozí vztah podle povahy, výbojným se dobré skutky krátí, vrací se k výchozímu', () => {
  assert.equal(attitudeBase('aggressive'), -10)
  assert.equal(attitudeBase('opportunist'), -10)
  assert.equal(attitudeBase('builder'), 5)
  assert.equal(attitudeBase('expansionist'), 0)
  const s = createGame('aur', 'normal', 'valley', 3)
  const ai = s.players.find(p => !p.human && p.personality === 'aggressive') ?? s.players[1]
  ai.personality = 'aggressive'; ai.attitude[0] = 0
  shiftAttitude(s, ai.id, 0, 12)
  assert.equal(ai.attitude[0], 9, 'dar 12 se výbojnému započte jako 9')
  shiftAttitude(s, ai.id, 0, -8)
  assert.equal(ai.attitude[0], 1)
  // Lidský hráč vztahy v bodech nemá.
  shiftAttitude(s, 0, ai.id, 30)
  assert.equal(s.players[0].attitude[ai.id], 0)
})

test('vztahy: válka kazí vztah i mezi počítači a přítel napadeného se zlobí taky', () => {
  const s = createGame('aur', 'normal', 'valley', 5, 0, [], { nations: 4 })
  const [a, b, c] = [1, 2, 3]
  for (const p of s.players) { p.war = []; p.attitude.fill(0) }
  s.players[c].attitude[b] = 50
  declareWar(s, a, b)
  assert.equal(s.players[b].attitude[a], ATT.war)
  assert.equal(s.players[c].attitude[a], ATT.friendWar)
})

test('vztahy: vojsko u hranic a město těsně u souseda vztah zhoršují', () => plain(() => {
  const { s, b } = field()
  const ai = s.players[1]
  ai.attitude[0] = 0
  const { outside } = edge(s, 1)
  // Dvě jednotky mimo vlastní území hned u jejich hranic.
  makeUnit(s, 0, 'warrior', outside % s.W, (outside / s.W) | 0)
  makeUnit(s, 0, 'spearman', outside % s.W, (outside / s.W) | 0)
  endPlayerTurn(s, 1)
  assert.ok(ai.attitude[0] <= -1, `vztah ${ai.attitude[0]}`)
  // Město do šesti polí od jejich města.
  ai.attitude[0] = 0
  let spot: [number, number] | null = null
  for (let y = 0; y < s.H && !spot; y++) for (let x = 0; x < s.W && !spot; x++) {
    const d = hexDist(x, y, b.x, b.y)
    if (d >= 5 && d <= ATT.settleDist && !foundBlock(s, 0, x, y)) spot = [x, y]
  }
  assert.ok(spot, 'místo pro město')
  const st = makeUnit(s, 0, 'settler', spot![0], spot![1])
  assert.ok(foundCity(s, st))
  assert.equal(ai.attitude[0], ATT.settle)
}))

test('smlouva o otevřených hranicích: počítač přijme od vstřícného vztahu, žádost člověku se odpovídá', () => {
  const { s } = field()
  const ai = s.players[1]
  ai.attitude[0] = OPEN_AT
  assert.match(askOpenBorders(s, 1, 0).text, /pachovou značku/, 'bez pachové značky ne')
  s.players[0].embassy[1] = 1; ai.embassy[0] = 1
  ai.attitude[0] = OPEN_AT - 1
  assert.ok(!askOpenBorders(s, 1, 0).ok)
  ai.attitude[0] = OPEN_AT
  assert.ok(askOpenBorders(s, 1, 0).ok)
  assert.ok(openBorders(s, 0, 1))
  assert.ok(!exec(s, 0, { t: 'diplo', kind: 'borders', vs: 1 }).ok, 'podruhé ne')
  // Žádost počítače o otevření: přijetí vztah zlepší, odmítnutí zhorší.
  s.players[0].openUntil[1] = 0; ai.openUntil[0] = 0
  ai.attitude[0] = 0
  s.offers.push({ from: 1, to: 0, kind: 'borders' })
  assert.ok(exec(s, 0, { t: 'answer', from: 1, accept: false }).ok)
  assert.equal(ai.attitude[0], ATT.openRefuse)
  assert.ok(!openBorders(s, 0, 1))
  answerBorders(s, 1, true, 0)
  assert.ok(openBorders(s, 0, 1))
})

test('smlouva o otevřených hranicích se ukládá a starší uložené hry ji dostanou prázdnou', () => {
  const { s } = field()
  signOpenBorders(s, 0, 1)
  const t = deserialize(serialize(s))!
  assert.ok(openBorders(t, 0, 1))
  const old = JSON.parse(serialize(s))
  for (const p of old.players) delete p.openUntil
  const u = deserialize(JSON.stringify(old))!
  assert.ok(u.players.every(p => p.openUntil.length === u.players.length && !openBorders(u, 0, 1)))
})

test('vyslanectví: obě strany platí, vztah se zlepší, je vidět jejich hlavní město; pod mezí nejde zřídit', () => {
  const { s, b } = field()
  const me = s.players[0], ai = s.players[1]
  me.gold = 100; ai.gold = 100; ai.attitude[0] = EMBASSY_MIN - 1
  // Značku umí nabídnout jen rod, který zná Znamení.
  assert.match(embassyBlock(s, 1, 0) ?? '', /Znamení/)
  me.techs.push('writing')
  assert.ok(embassyBlock(s, 1, 0))
  ai.attitude[0] = 0
  updateVisibility(s, 0)
  assert.ok(!me.visible[idx(s, b.x, b.y)], 'jejich město zatím nevidíme')
  assert.ok(askEmbassy(s, 1, 0).ok)
  assert.ok(hasEmbassy(s, 0, 1) && hasEmbassy(s, 1, 0))
  assert.equal(me.gold, 100 - EMBASSY_COST); assert.equal(ai.gold, 100 - EMBASSY_COST)
  assert.ok(ai.attitude[0] > 0 && ai.attitude[0] <= EMBASSY_ATT)
  b.capital = true
  updateVisibility(s, 0)
  assert.ok(me.visible[idx(s, b.x, b.y)], 'vyslanectví ukazuje hlavní město')
  assert.ok(!askEmbassy(s, 1, 0).ok, 'podruhé ne')
})

test('vyslanectví: počítač ho při nízkém vztahu vyhostí, válka ho zavře, hráč může vyhostit sám', () => {
  const { s } = field()
  const ai = s.players[1]
  s.players[0].gold = 100; ai.gold = 100
  s.players[0].techs.push('writing')
  askEmbassy(s, 1, 0)
  ai.attitude[0] = EMBASSY_EXPEL
  endPlayerTurn(s, 1)
  assert.ok(!hasEmbassy(s, 0, 1), 'vyhoštěno')
  ai.attitude[0] = 0; s.players[0].gold = 100; ai.gold = 100
  askEmbassy(s, 1, 0)
  assert.ok(exec(s, 0, { t: 'diplo', kind: 'expel', vs: 1 }).ok)
  assert.ok(!hasEmbassy(s, 0, 1))
  s.players[0].gold = 100; ai.gold = 100; ai.attitude[0] = 0
  askEmbassy(s, 1, 0)
  declareWar(s, 0, 1)
  assert.ok(!hasEmbassy(s, 0, 1), 'válka zavírá')
})

test('vyslanectví je pachová značka', () => {
  assert.equal(embassyWord().nom, 'Pachová značka')
})

test('výměna pohledu: počítač přijme od vztahu 0, odkryje jejich města s okolím; při setkání ji nabídne sám', () => {
  const { s, b } = field()
  const me = s.players[0], ai = s.players[1]
  me.explored.fill(0)
  ai.attitude[0] = -1
  assert.ok(!askView(s, 1, 0).ok)
  ai.attitude[0] = 0
  assert.ok(askView(s, 1, 0).ok)
  assert.ok(me.explored[idx(s, b.x, b.y)], 'jejich město je odkryté')
  const far = s.tiles.findIndex((_, i) => hexDist(i % s.W, (i / s.W) | 0, b.x, b.y) === VIEW_RADIUS)
  assert.ok(me.explored[far], `okolí do ${VIEW_RADIUS} polí`)
  assert.ok(me.viewed[1] && ai.viewed[0])
  assert.ok(!askView(s, 1, 0).ok, 'podruhé ne')
  // Nové setkání: počítač nabídne výměnu sám.
  const t = createGame('aur', 'normal', 'valley', 9)
  for (const p of t.players) { p.met = []; p.attitude.fill(0) }
  t.offers = []
  const u = t.units.find(x => x.owner === 1)!
  const v = t.units.find(x => x.owner === 0)!
  u.x = v.x + 1; u.y = v.y
  updateVisibility(t, 0)
  assert.ok(t.offers.some(o => o.kind === 'view' && o.from === 1 && o.to === 0))
})

test('spojenectví: potřebuje vyslanectví, platí pro obě strany a spojenci vidí, co ten druhý', () => {
  const s = createGame('aur', 'normal', 'valley', 5, 0, [], { nations: 3 })
  for (const p of s.players) { p.war = []; p.met = [0, 1, 2].filter(i => i !== p.id) }
  const ai = s.players[1]
  ai.attitude[0] = 30
  assert.ok(!askAlliance(s, 1, 2, 0).ok, 'bez vyslanectví ne')
  s.players[0].embassy[1] = 1; ai.embassy[0] = 1
  // Ať je spojenec dost silný.
  for (const u of s.units.filter(x => x.owner === 2)) u.hp = 1
  const r = askAlliance(s, 1, 2, 0)
  assert.ok(r.ok, r.text)
  assert.ok(allied(s, 0, 1) && allied(s, 1, 0) && openBorders(s, 0, 1))
  const u = s.units.find(x => x.owner === 1)!
  updateVisibility(s, 0)
  assert.ok(s.players[0].visible[idx(s, u.x, u.y)], 'jednotka spojence je vidět')
})

test('výhled žádosti: předem říká totéž, co rod pak odpoví (pohled, značka, hranice, spojenectví)', () => {
  for (const att of [-45, -25, -5, 0, 8, 15, 25, 45]) {
    const fresh = () => { const f = field(); const me = f.s.players[0]; me.gold = 500; f.s.players[1].gold = 500; me.techs.push('mysticism', 'law', 'writing'); f.s.players[1].attitude[0] = att; me.met.push(2); f.s.players[1].met.push(2); f.s.players[2].met.push(0, 1); return f.s }
    // Pohled a značka: bez dalších podmínek.
    let s = fresh()
    assert.equal(outlook(s, 'view', 1, 0).kind === 'ok', askView(s, 1, 0).ok, `pohled při vztahu ${att}`)
    s = fresh()
    const eo = outlook(s, 'embassy', 1, 0)
    assert.equal(eo.kind === 'ok', askEmbassy(s, 1, 0).ok, `značka při vztahu ${att}`)
    if (att < EMBASSY_MIN) assert.equal(eo.kind, 'refuse', 'nízký vztah je odmítnutí, ne překážka')
    // Hranice a spojenectví: se značkou i bez ní.
    for (const emb of [false, true]) {
      s = fresh()
      if (emb) { s.players[0].embassy = { ...(s.players[0].embassy ?? {}), 1: s.turn }; s.players[1].embassy = { ...(s.players[1].embassy ?? {}), 0: s.turn } }
      s.players[1].attitude[0] = att
      const bo = outlook(s, 'borders', 1, 0)
      if (!emb) assert.equal(bo.kind, 'block')
      assert.equal(bo.kind === 'ok', askOpenBorders(s, 1, 0).ok, `hranice při vztahu ${att}, značka ${emb}`)
      s = fresh()
      if (emb) { s.players[0].embassy = { ...(s.players[0].embassy ?? {}), 1: s.turn }; s.players[1].embassy = { ...(s.players[1].embassy ?? {}), 0: s.turn } }
      s.players[1].attitude[0] = att
      const ao = allianceOutlook(s, 1, 2, 0)
      assert.equal(ao.kind === 'ok', askAlliance(s, 1, 2, 0).ok, `spojenectví při vztahu ${att}, značka ${emb}: ${ao.text}`)
    }
  }
})
