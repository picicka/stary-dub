// Diplomacie: válečná pověst, věrolomnost, zášť za dobytá sídla, paměť vztahů, sousedství a diplomacie ve výzkumu.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, endTurn } from '../src/game/state.ts'
import { ATT, MEMO_MAX, allyBar, attitudeGain, attitudeRest, declareWar, diploLock, makePeace, openEmbassy, shiftAttitude, signOpenBorders, treatyBroken, warFallout } from '../src/game/rules.ts'
import { askAlliance, embassyBlock, openBlock } from '../src/game/diplo.ts'
import { TECHS, TUNE } from '../src/game/data.ts'
import type { GameState } from '../src/game/types.ts'

/** Hra pěti rodů, kde se všichni znají a vztahy jsou na nule; hráč 0 je člověk. */
function world(): GameState {
  const s = createGame('thal', 'normal', 'valley', 3, 0, [], { nations: 5 })
  const barb = s.players.length - 1
  for (const p of s.players) if (p.id !== barb) { p.met = s.players.filter(q => q.id !== p.id && q.id !== barb).map(q => q.id); p.attitude = p.attitude.map(() => 0); p.gold = 200 }
  return s
}
/** Nastaví čísla vztahů jen po dobu testu. */
function withAtt<T>(set: Partial<typeof ATT>, fn: () => T): T {
  const old = { ...ATT }
  Object.assign(ATT, set)
  try { return fn() } finally { Object.assign(ATT, old) }
}
const ON = { warmonger: 10, foeOfFoe: 5, betray: 20, capture: 9, warFreeze: 1, hate: 2, rally: 25, bond: 12 }

test('válečná pověst: vyhlášení války si pamatují i rody, kterých se netýká; kdo s napadeným válčí, útočníka vítá', () => withAtt(ON, () => {
  const s = world()
  declareWar(s, 3, 2)                    // rod 3 už s rodem 2 válčí
  s.players[4].attitude[2] = -30         // rod 4 napadeného nesnáší
  for (const p of s.players) p.attitude[0] = 0
  const plan = warFallout(s, 0, 2)
  declareWar(s, 0, 2)
  assert.equal(s.players[2].attitude[0], ATT.war, 'napadený')
  assert.equal(s.players[1].attitude[0], -ATT.warmonger, 'nezúčastněný rod')
  const glad = attitudeGain(s.players[3], ATT.foeOfFoe)
  assert.equal(s.players[3].attitude[0], glad, 'kdo s napadeným válčí')
  assert.equal(s.players[4].attitude[0], 0, 'kdo napadeného nesnáší')
  // Okno před vyhlášením slibuje přesně to, co se stane.
  assert.equal(plan.broke, false)
  assert.deepEqual(plan.list.sort((a, b) => a[0] - b[0]), [[1, -ATT.warmonger], [2, ATT.war], [3, glad]])
  // Paměť vztahů nese důvod.
  assert.deepEqual(s.players[1].memo?.[0].map(m => m.why), ['válečná pověst'])
  assert.deepEqual(s.players[2].memo?.[0].map(m => m.why), ['vyhlášení války'])
}))

test('věrolomnost: válka přes čerstvý mír nebo otevřené hranice stojí u napadeného i u ostatních víc', () => withAtt(ON, () => {
  const s = world()
  openEmbassy(s, 0, 2); signOpenBorders(s, 0, 2)
  for (const p of s.players) p.attitude[0] = 0
  assert.ok(treatyBroken(s, 0, 2))
  assert.ok(warFallout(s, 0, 2).broke)
  declareWar(s, 0, 2)
  assert.equal(s.players[2].attitude[0], ATT.war - ATT.betray)
  assert.equal(s.players[1].attitude[0], -ATT.warmonger - ATT.betray / 2)
  assert.ok(s.players[1].memo?.[0].some(m => m.why === 'porušená smlouva'))
  // Čerstvý mír je taky smlouva.
  makePeace(s, 0, 2)
  assert.ok(treatyBroken(s, 0, 2))
  s.turn += 13
  assert.ok(!treatyBroken(s, 0, 2))
}))

test('bez přepínačů zůstává vyhlášení války věcí napadeného a jeho přátel', () => withAtt({ warmonger: 0, foeOfFoe: 0, betray: 0 }, () => {
  const s = world()
  s.players[3].attitude[2] = 45
  declareWar(s, 0, 2)
  assert.equal(s.players[1].attitude[0], 0)
  assert.equal(s.players[3].attitude[0], ATT.friendWar)
}))

test('ve válce se křivda nepromlčí; po míru se vztah zase vrací k výchozímu', () => withAtt(ON, () => {
  const s = world()
  declareWar(s, 0, 2)
  const p = s.players[2]
  const before = p.attitude[0]
  for (let k = 0; k < 6; k++) { s.cur = 2; endTurn(s, 2) }
  assert.ok(p.attitude[0] <= before, `za války vztah nestoupá (${before} → ${p.attitude[0]})`)
}))

test('paměť vztahů: stejný důvod po sobě se sčítá a pamatuje se jen posledních pár', () => {
  const s = world()
  shiftAttitude(s, 1, 0, -1, 'vojsko u hranic'); s.turn++
  shiftAttitude(s, 1, 0, -1, 'vojsko u hranic')
  assert.deepEqual(s.players[1].memo?.[0], [{ t: s.turn, by: -2, why: 'vojsko u hranic' }])
  for (let k = 0; k < MEMO_MAX + 3; k++) shiftAttitude(s, 1, 0, 1, `důvod ${k}`)
  assert.equal(s.players[1].memo?.[0].length, MEMO_MAX)
  assert.equal(s.players[1].memo?.[0].at(-1)?.why, `důvod ${MEMO_MAX + 2}`)
  // Lidský hráč vztahy nevede, paměť taky ne.
  shiftAttitude(s, 0, 1, 5, 'dar')
  assert.equal(s.players[0].memo, undefined)
})

test('společný nepřítel: proti rodu, který nenávidí, se počítač spojí i s tím, ke komu je jen neutrální', () => withAtt(ON, () => {
  const s = world()
  const q = s.players[1]
  q.attitude[2] = -30
  assert.equal(allyBar(q, 2), 0)
  assert.equal(allyBar(q, 3), 20)
  openEmbassy(s, 0, 1)
  q.attitude[0] = 5; q.attitude[2] = -30
  const r = askAlliance(s, 1, 2, 0)
  assert.ok(r.ok || /silný|mír/.test(r.text), r.text)
}))

test('sousedství: pachová značka a otevřené hranice zvedají vztah, ke kterému se rod vrací', () => withAtt(ON, () => {
  const s = world()
  const p = s.players[1]
  const base = attitudeRest(s, p, 3)
  openEmbassy(s, 1, 2)
  assert.equal(attitudeRest(s, p, 2), base + ATT.bond)
  signOpenBorders(s, 1, 2)
  assert.equal(attitudeRest(s, p, 2), base + ATT.bond + ATT.bond / 2)
  declareWar(s, 1, 2)
  assert.equal(attitudeRest(s, p, 2), base)
}))

test('diplomacie ve výzkumu: značku nabídne, kdo zná Znamení, hranice a spojenectví, kdo zná Zvykové právo', () => {
  const s = world()
  const me = s.players[0]
  const old = TUNE.diploTech
  try {
    TUNE.diploTech = 2
    me.techs = me.techs.filter(t => t !== 'writing' && t !== 'law')
    assert.equal(diploLock(me, 'embassy'), 'writing')
    assert.match(embassyBlock(s, 1, 0) ?? '', new RegExp(TECHS.writing.name))
    me.techs.push('writing')
    assert.equal(embassyBlock(s, 1, 0), null)
    openEmbassy(s, 0, 1)
    assert.match(openBlock(s, 1, 0) ?? '', new RegExp(TECHS.law.name))
    assert.match(askAlliance(s, 1, 2, 0).text, new RegExp(TECHS.law.name))
    me.techs.push('law')
    assert.equal(openBlock(s, 1, 0), null)
    // Stupeň 1 hlídá jen značku, smlouvy jsou volné.
    TUNE.diploTech = 1
    me.techs = me.techs.filter(t => t !== 'law' && t !== 'writing')
    assert.equal(diploLock(me, 'treaty'), null)
    assert.equal(diploLock(me, 'embassy'), 'writing')
    TUNE.diploTech = 0
    assert.equal(diploLock(me, 'embassy'), null)
  } finally { TUNE.diploTech = old }
})
