// Pravidla, která si počítač odnesl z ručně hraných partií (NAPADY.md, 9. 12. 2026): strom jen když stihne dorůst,
// prak až ke stromu, strouha hned na stropu obyvatel, dohánění silnějšího souseda, dar na ochranu stavby, dokupování na konci hry.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { OAK, TECH_IDS } from '../src/game/data.ts'
import type { BuildItem, City, GameState } from '../src/game/types.ts'
import { aiTurn } from '../src/game/ai.ts'
import { citiesOf, foundCity, makeUnit, unitsOf, drainEvents, militaryPower, popCap, traditionReady, cityYields, itemCost, buyCost, playerIncome } from '../src/game/rules.ts'
import { oakBuilt, oakCost, oakOf } from '../src/game/oak.ts'

/** Počítač (hráč 1) s jedním vyspělým městem, všemi technologiemi a hrabáči, ať ho nezdržují základní potřeby. */
function setup(turn = 130, maxTurns = 400): { s: GameState; c: City } {
  const s = createGame('aur', 'normal')
  const p = s.players[1]
  const c = citiesOf(s, 1)[0] ?? foundCity(s, unitsOf(s, 1).find(u => u.type === 'settler')!)!
  p.techs = [...TECH_IDS]
  p.research = null
  s.turn = turn; s.maxTurns = maxTurns
  c.pop = 6; c.build = null; c.prod = 0
  c.buildings = [...c.buildings.filter(b => b !== 'aqueduct'), 'aqueduct', 'walls', 'bastion']
  for (let i = 0; i < 4; i++) makeUnit(s, 1, 'worker', c.x, c.y)
  drainEvents()
  return { s, c }
}

/** Co si město vybere v několika rozhodnutích po sobě (každou stavbu hned dostane). */
function choices(s: GameState, c: City, n = 3): string[] {
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    aiTurn(s, 1)
    const b = c.build as BuildItem | null
    if (!b) break
    out.push(`${b.kind}:${b.id}`)
    if (b.kind === 'building') c.buildings.push(b.id)
    c.build = null; c.prod = 0
  }
  return out
}

test('počítač: Projekt Starý dub založí, jen když strom stihne dorůst a má na poplatek; sází mimo cizí dohled a vědu dává do stromu', () => {
  // Malé sídlo má vědy málo: projekt na 600 vědy potřebuje skoro celou hru.
  const a = setup(10, 200)
  a.s.players[1].gold = 2000
  aiTurn(a.s, 1)
  const o = oakOf(a.s, 1)
  assert.ok(o, 'času dost: projekt běží')
  assert.ok(a.s.players[1].oakWork, 'věda jde do stromu')
  assert.equal(a.s.tiles[o!.tile].owner, 1, 'sazenice stojí na vlastním poli')
  assert.ok(!a.s.players.some(q => q.id !== 1 && q.id !== a.s.players.length - 1 && q.visible[o!.tile]), 'kam cizí rod nevidí')
  // Projekt sám nepřerušuje, ani když ho hráč (nebo starší uložená hra) nechá vypnutý.
  delete a.s.players[1].oakWork
  aiTurn(a.s, 1)
  assert.ok(a.s.players[1].oakWork)
  const b = setup(130, 133)
  b.s.players[1].gold = 300
  assert.ok(playerIncome(b.s, 1).sci * 3 < oakCost(b.s), 'za tři tahy by strom nedorostl')
  aiTurn(b.s, 1)
  assert.equal(oakOf(b.s, 1), undefined, 'strom, který se nestihne, se nezačíná')
  // Bez žaludů na poplatek počká, dokud je čas.
  const c = setup(10, 200)
  c.s.players[1].gold = 0
  for (const u of unitsOf(c.s, 1).filter(u => u.type === 'worker')) c.s.units.splice(c.s.units.indexOf(u), 1)
  if (playerIncome(c.s, 1).gold < OAK.fee) { aiTurn(c.s, 1); assert.equal(oakOf(c.s, 1), undefined, 'bez žaludů na poplatek se nesází') }
})

test('počítač: proti sousedovi s výraznou přesilou dohání vojsko, i když je stavitel', () => {
  const { s, c } = setup()
  const me = citiesOf(s, 0)[0] ?? foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  s.players[1].met = [0]; s.players[0].met = [1]
  for (let i = 0; i < 14; i++) makeUnit(s, 0, 'swordsman', me.x, me.y)
  assert.ok(militaryPower(s, 0) > militaryPower(s, 1) * 1.4)
  s.players[1].personality = 'builder'
  // Město, které nezaostává ve stavbách (jinak má přednost dohnání staveb).
  for (const b of ['monument', 'granary', 'library', 'workshop'] as const) if (!c.buildings.includes(b)) c.buildings.push(b)
  const got = choices(s, c, 4)
  assert.ok(got.some(x => x.startsWith('unit:') && !['unit:worker', 'unit:settler', 'unit:trader'].includes(x)), `zbrojí: ${got}`)
})

test('počítač: prak staví až ke stromu, ne po pouhém objevu Kalendáře hvozdu', () => {
  const { s, c } = setup(130, 160)
  assert.ok(!choices(s, c, 5).includes('building:sling'), 'bez stromu žádný prak')
  const b = setup(130, 400)
  assert.ok(oakBuilt(b.s, b.c, 'oak'))
  assert.ok(choices(b.s, b.c, 5).includes('building:sling'), 'se stromem prak')
})

test('počítač: město na stropu obyvatel staví strouhu jako první', () => {
  const { s, c } = setup()
  c.buildings = c.buildings.filter(b => b !== 'aqueduct')
  c.pop = popCap(s, c)
  makeUnit(s, 1, 'warrior', c.x, c.y)
  assert.equal(choices(s, c, 1)[0], 'building:aqueduct')
})

test('počítač: před Projektem Starý dub si darem drží vztah souseda na hranici přátelství', () => {
  const s = createGame('aur', 'normal', 'valley', 3, 0, [], { nations: 3 })
  const [a, b] = [s.players[1], s.players[2]]
  for (const p of [a, b]) if (!citiesOf(s, p.id).length) foundCity(s, unitsOf(s, p.id).find(u => u.type === 'settler')!)
  const c = citiesOf(s, 1)[0]
  a.techs = [...TECH_IDS]; a.research = null; a.met = [0, 2]; b.met = [0, 1]
  s.turn = 100; s.maxTurns = 400
  a.gold = 200; b.attitude[1] = 10
  const before = b.gold
  aiTurn(s, 1)
  assert.equal(b.gold, before + 40, 'soused dostal dar')
  assert.ok(b.attitude[1] > 10, 'vztah se zlepšil')
  // Přítele už neuplácí.
  b.attitude[1] = 45; a.gold = 200
  const g = b.gold
  aiTurn(s, 1)
  assert.equal(b.gold, g)
})

test('počítač: v posledních tazích dokoupí rozestavěné stavby, dřív drží rezervu', () => {
  const run = (turn: number): boolean => {
    const { s, c } = setup(turn, 160)
    const p = s.players[1]
    // Nejdřív si město vybere stavbu; pak ji má skoro hotovou a v pokladně méně, než je rezerva výbojného rodu (30).
    p.gold = 0
    aiTurn(s, 1)
    assert.equal(c.build?.kind, 'building')
    c.prod = itemCost(c.build!, p, c) - 3
    p.gold = 25
    assert.ok(buyCost(s, c) > 0 && buyCost(s, c) <= 25, `dokoupení stojí ${buyCost(s, c)}`)
    const n = c.buildings.length
    aiTurn(s, 1)
    return c.buildings.length > n
  }
  assert.equal(run(158), true, 'tah 158 ze 160: utrácí i pod rezervou')
  assert.equal(run(120), false, 'tah 120: 25 žaludů je pod rezervou')
})

test('počítač hrající za člověka mu vybere i tradice', () => {
  const s = createGame('aur', 'normal')
  const p = s.players[0]
  p.culture = 10_000
  assert.ok(traditionReady(p))
  aiTurn(s, 0)
  assert.ok(p.traditions.length > 0)
})
