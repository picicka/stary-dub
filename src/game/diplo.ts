// Diplomacie hráče se soupeři: dary, obchod se surovinami a spojenectví.
import { NATIONS, RESOURCES, TECHS, type ResourceId } from './data.ts'
import { ATT, allyBar, attitudeGain, diploLock, EMBASSY_COST, EMBASSY_MIN, OPEN_AT, OPEN_TURNS, atWar, closeEmbassy, declareWar, embassyWord, exchangeView, hasEmbassy, militaryPower, note, openBorders, openEmbassy, ownsResource, playerIncome, resourceFree, shiftAttitude, signOpenBorders, UNITS_PER_SOURCE } from './rules.ts'
import type { GameState, Player } from './types.ts'
import { voice } from './voice.ts'

export const TRADABLE: ResourceId[] = ['horses', 'iron']
export const DEAL_TURNS = 20
export const GIFT = 40
/** O kolik dar zlepší vztah (výbojným povahám méně, viz `attitudeGain`). */
export const GIFT_ATT = 12

/** Slovní vyjádření vztahu soupeře `p` k hráči `to`. */
export function attitudeWord(p: Player, to = 0): string {
  const a = p.attitude[to]
  return a >= 40 ? 'přátelský' : a >= 15 ? 'vstřícný' : a > -15 ? 'neutrální' : a > -40 ? 'chladný' : 'nepřátelský'
}

const name = (p: Player) => NATIONS[p.nation].name

/** Replika, kterou rod doprovodí odmítnutí. */
const refusal = (s: GameState, p: Player) => voice(p.nation, 'refuse') ? ` „${voice(p.nation, 'refuse', '', s.turn + p.id)}“` : ''

export interface Reply { ok: boolean; text: string }

/** Dar žaludů od hráče `me`: soupeři zlepší vztah, lidskému hráči prostě přibude žaludy. */
export function giveGold(s: GameState, aiId: number, me = 0): Reply {
  const my = s.players[me], p = s.players[aiId]
  if (my.gold < GIFT) return { ok: false, text: 'Na dar nemáte dost žaludů.' }
  my.gold -= GIFT; p.gold += GIFT
  if (p.human) {
    note(s, aiId, `${name(my)} vám poslali dar: ${GIFT} žaludů.`, 'good')
    return { ok: true, text: `„${voice(p.nation, 'gift', 'Štědrost se pamatuje.', s.turn + my.gold)}“ Dar odeslán: ${GIFT} žaludů.` }
  }
  shiftAttitude(s, p.id, me, GIFT_ATT, 'dar')
  return { ok: true, text: `„${voice(p.nation, 'gift', 'Štědrost se pamatuje.', s.turn + my.gold)}“ Vztah se zlepšil o ${attitudeGain(p, GIFT_ATT)} na ${p.attitude[me] < 0 ? '−' : ''}${Math.abs(p.attitude[me])} (${attitudeWord(p, me)}).` }
}

/** Cena, za kterou soupeř surovinu koupí / prodá (žaludy za tah). */
/** `my` = hráč, který obchoduje (Zahirové mají o 1 žalud za tah výhodnější ceny). */
export function salePrice(p: Player, me = 0, my?: Player): number { return (p.attitude[me] >= 30 ? 4 : 3) + (my?.nation === 'zahi' ? 1 : 0) }
export function buyPrice(p: Player, me = 0, my?: Player): number { return (p.attitude[me] >= 30 ? 3 : p.attitude[me] <= -15 ? 6 : 4) - (my?.nation === 'zahi' ? 1 : 0) }

/** Může hráč soupeři surovinu prodat? Vrací důvod, proč ne, nebo null. */
export function saleBlock(s: GameState, aiId: number, r: ResourceId, me = 0): string | null {
  const p = s.players[aiId]
  if (atWar(s, me, aiId)) return 'Jste ve válce.'
  if (!ownsResource(s, me, r)) return `Nemáte vlastní zdroj (${RESOURCES[r].name.toLowerCase()} s vylepšením).`
  if (resourceFree(s, me, r) < UNITS_PER_SOURCE) return 'Nemáte volný zdroj – všechny živí vaše vlastní jednotky.'
  if (resourceFree(s, aiId, r) > 0) return 'Vlastní zdroje jim zatím stačí.'
  if (playerIncome(s, aiId).gold < salePrice(p, me, s.players[me]) && p.gold < 40) return 'Nemají čím platit.'
  return null
}

export function buyBlock(s: GameState, aiId: number, r: ResourceId, me = 0): string | null {
  const p = s.players[aiId]
  if (atWar(s, me, aiId)) return 'Jste ve válce.'
  if (!ownsResource(s, aiId, r)) return 'Tuto surovinu nemají.'
  if (resourceFree(s, aiId, r) < UNITS_PER_SOURCE) return 'Nemají volný zdroj – potřebují ho pro vlastní vojsko.'
  if (p.attitude[me] <= -40) return 'S vámi obchodovat nebudou.'
  return null
}

export function sellResource(s: GameState, aiId: number, r: ResourceId, me = 0): Reply {
  const why = saleBlock(s, aiId, r, me)
  if (why) return { ok: false, text: why }
  const p = s.players[aiId]
  s.deals.push({ seller: me, buyer: aiId, res: r, gpt: salePrice(p, me, s.players[me]), until: s.turn + DEAL_TURNS })
  shiftAttitude(s, p.id, me, 6, 'obchod')
  note(s, me, `Obchod uzavřen: ${name(p)} kupují ${RESOURCES[r].name.toLowerCase()} za ${salePrice(p, me, s.players[me])} žaludů za tah na ${DEAL_TURNS} tahů.`, 'good')
  return { ok: true, text: 'Obchod uzavřen.' }
}

export function buyResource(s: GameState, aiId: number, r: ResourceId, me = 0): Reply {
  const why = buyBlock(s, aiId, r, me)
  if (why) return { ok: false, text: why }
  const p = s.players[aiId]
  s.deals.push({ seller: aiId, buyer: me, res: r, gpt: buyPrice(p, me, s.players[me]), until: s.turn + DEAL_TURNS })
  shiftAttitude(s, p.id, me, 4, 'obchod')
  note(s, me, `Obchod uzavřen: kupujete ${RESOURCES[r].name.toLowerCase()} od rodu ${name(p)} za ${buyPrice(p, me, s.players[me])} žaludů za tah na ${DEAL_TURNS} tahů.`, 'good')
  return { ok: true, text: 'Obchod uzavřen.' }
}

/** Jak žádost dopadne, než ji hráč pošle: `ok` = přijmou (nebo odpoví člověk), `refuse` = poslat jde, ale odmítnou, `block` = poslat nejde. */
export interface Outlook { kind: 'ok' | 'refuse' | 'block'; text: string }
const need = (p: Player, me: number, bar: number): string => `vztah k\u00a0vám je ${p.attitude[me] ?? 0}, potřeba je ${bar} a\u00a0víc.`
/** Výhled žádosti u rodu `other`: výměna pohledu, otevřené hranice, pachová značka. */
export function outlook(s: GameState, what: 'view' | 'borders' | 'embassy', other: number, me = 0): Outlook {
  const p = s.players[other], att = p.attitude[me] ?? 0
  const wait: Outlook = { kind: 'ok', text: 'Druhý hráč odpoví, až bude na tahu.' }
  if (what === 'view') {
    const b = viewBlock(s, other, me)
    if (b) return { kind: 'block', text: b }
    if (s.offers.some(o => o.kind === 'view' && o.from === other && o.to === me)) return { kind: 'ok', text: 'Sami ji nabízejí.' }
    if (p.human) return wait
    return att < 0 ? { kind: 'refuse', text: need(p, me, 0) } : { kind: 'ok', text: '' }
  }
  if (what === 'borders') {
    const b = openBlock(s, other, me)
    if (b) return { kind: 'block', text: b }
    if (p.human) return wait
    return att < OPEN_AT ? { kind: 'refuse', text: need(p, me, OPEN_AT) } : { kind: 'ok', text: '' }
  }
  const b = embassyBlock(s, other, me)
  if (!b) return p.human ? wait : { kind: 'ok', text: '' }
  // Nízký vztah je odmítnutí druhé strany, ne překážka na straně hráče.
  return !p.human && att < EMBASSY_MIN && b.includes('jednat nechtějí') ? { kind: 'refuse', text: need(p, me, EMBASSY_MIN) } : { kind: 'block', text: b }
}
/** Výhled žádosti o spojenectví s rodem `aiId` proti rodu `vs`; drží se stejných podmínek jako `askAlliance`. */
export function allianceOutlook(s: GameState, aiId: number, vs: number, me = 0): Outlook {
  const p = s.players[aiId], foe = s.players[vs]
  if (atWar(s, me, aiId)) return { kind: 'block', text: 'Jste ve válce.' }
  const lock = diploLock(s.players[me], 'treaty')
  if (lock) return { kind: 'block', text: `Spojenectví umí sjednat jen rod, který zná ${TECHS[lock].name}.` }
  if (!hasEmbassy(s, me, aiId)) return { kind: 'block', text: `Spojenectví se sjednává přes ${embassyWord().acc}: ${currentWorldEmbassyVerb()}.` }
  if (!foe.alive || !p.met.includes(vs)) return { kind: 'block', text: 'Tento rod neznají.' }
  if (atWar(s, aiId, vs)) return { kind: 'ok', text: 'S\u00a0tímto rodem už válčí.' }
  const bar = allyBar(p, vs)
  if (p.attitude[me] < bar) return { kind: 'refuse', text: need(p, me, bar) }
  if (militaryPower(s, aiId) + militaryPower(s, me) * 0.6 < militaryPower(s, vs) * 0.9) return { kind: 'refuse', text: 'soupeř je na ně příliš silný, ani s\u00a0vaší pomocí.' }
  if (s.turn < (p.peaceUntil[vs] ?? 0)) return { kind: 'refuse', text: 's\u00a0tímto rodem právě uzavřeli mír.' }
  return { kind: 'ok', text: '' }
}

/** Žádost o spojenectví proti třetímu rodu: soupeř mu vyhlásí válku a hráče po dobu paktu nenapadne. */
export function askAlliance(s: GameState, aiId: number, vs: number, me = 0): Reply {
  const p = s.players[aiId], foe = s.players[vs]
  if (atWar(s, me, aiId)) return { ok: false, text: 'Jste ve válce.' }
  const lock = diploLock(s.players[me], 'treaty')
  if (lock) return { ok: false, text: `Spojenectví umí sjednat jen rod, který zná ${TECHS[lock].name}.` }
  if (!hasEmbassy(s, me, aiId)) return { ok: false, text: `Spojenectví se sjednává přes ${embassyWord().acc}: ${currentWorldEmbassyVerb()}.` }
  if (!foe.alive || !p.met.includes(vs)) return { ok: false, text: 'Tento rod neznají.' }
  const already = atWar(s, aiId, vs)
  const strong = militaryPower(s, aiId) + militaryPower(s, me) * 0.6 >= militaryPower(s, vs) * 0.9
  const bar = allyBar(p, vs)
  if (!already && (p.attitude[me] < bar || !strong || s.turn < (p.peaceUntil[vs] ?? 0))) {
    return { ok: false, text: p.attitude[me] < bar ? `„${voice(p.nation, 'refuse', 'Tak blízcí si nejsme.', s.turn + aiId)}“ Na spojenectví k vám musí být aspoň vstřícní (vztah 20+); zlepšete ho darem nebo obchodem.` : !strong ? '„To by byla sebevražda.“ Soupeř je na ně příliš silný.' : '„Právě jsme s nimi uzavřeli mír.“' }
  }
  if (!already) declareWar(s, aiId, vs)
  if (!atWar(s, me, vs)) declareWar(s, me, vs)
  p.pactUntil[me] = s.turn + 25; s.players[me].pactUntil[aiId] = s.turn + 25
  shiftAttitude(s, p.id, me, 10, 'spojenectví')
  note(s, me, `Spojenectví: ${name(p)} po vašem boku proti rodu ${name(foe)}. Po 25 tahů vás nenapadnou.`, 'good')
  return { ok: true, text: 'Spojenectví uzavřeno.' }
}

/** Odpověď hráče na žádost soupeře o pomoc ve válce. */
export function answerAlly(s: GameState, from: number, vs: number, accept: boolean, me = 0): void {
  const p = s.players[from]
  if (!accept) { shiftAttitude(s, p.id, me, -8, 'odmítnutá pomoc'); note(s, me, `Odmítli jste pomoci rodu ${name(p)}.`, 'info'); return }
  if (!atWar(s, me, vs)) declareWar(s, me, vs)
  p.pactUntil[me] = s.turn + 25; s.players[me].pactUntil[from] = s.turn + 25
  shiftAttitude(s, p.id, me, 25, 'spojenectví')
  note(s, me, `Spojenectví: bojujete po boku rodu ${name(p)}. Po 25 tahů vás nenapadnou.`, 'good')
}

/** Proč nejde požádat rod `aiId` o otevření hranic, nebo null. */
export function openBlock(s: GameState, aiId: number, me = 0): string | null {
  if (atWar(s, me, aiId)) return 'Jste ve válce.'
  if (openBorders(s, me, aiId)) return 'Hranice už máte otevřené.'
  const lock = diploLock(s.players[me], 'treaty')
  if (lock) return `Smlouvu o hranicích umí sjednat jen rod, který zná ${TECHS[lock].name}.`
  if (!hasEmbassy(s, me, aiId)) return `Hranice se sjednávají přes ${embassyWord().acc}: ${currentWorldEmbassyVerb()}.`
  if (s.offers.some(o => o.kind === 'borders' && ((o.from === me && o.to === aiId) || (o.from === aiId && o.to === me)))) return 'Žádost o otevření hranic už čeká na odpověď.'
  return null
}

/** Žádost o otevření hranic: počítač přijme od vstřícného vztahu, lidský hráč odpoví, až bude na tahu. */
export function askOpenBorders(s: GameState, aiId: number, me = 0): Reply {
  const why = openBlock(s, aiId, me)
  if (why) return { ok: false, text: why }
  const p = s.players[aiId]
  if (p.human) {
    s.offers.push({ from: me, to: aiId, kind: 'borders' })
    return { ok: true, text: `Žádost odeslána. ${name(p)} odpovědí, až budou na tahu.` }
  }
  if ((p.attitude[me] ?? 0) < OPEN_AT) return { ok: false, text: `„${voice(p.nation, 'refuse', 'Své hranice si hlídáme.', s.turn + aiId)}“ Otevřou je, až k vám budou aspoň vstřícní (vztah ${OPEN_AT}+, teď ${p.attitude[me] ?? 0}).` }
  signOpenBorders(s, me, aiId)
  return { ok: true, text: `Hranice otevřeny na ${OPEN_TURNS} tahů.` }
}

/** Odpověď na žádost rodu `from` o otevření hranic. */
export function answerBorders(s: GameState, from: number, accept: boolean, me = 0): void {
  const p = s.players[from], my = s.players[me]
  if (accept) {
    signOpenBorders(s, me, from)
    shiftAttitude(s, p.id, me, ATT.openAsk, 'otevřené hranice')
    return
  }
  shiftAttitude(s, p.id, me, ATT.openRefuse, 'odmítnuté hranice')
  note(s, me, `Odmítli jste otevřít hranice rodu ${name(p)}.`, 'info')
  note(s, from, `${name(my)} odmítli otevřít hranice.${refusal(s, my)}`, 'bad')
}

/** „nejdřív ho zřiďte“ / „nejdřív ji vytyčte“ podle rodu slova pro vyslanectví. */
function currentWorldEmbassyVerb(): string { return embassyWord().made.endsWith('a') ? 'nejdřív ji vytyčte' : 'nejdřív ho zřiďte' }

/** Proč nejde zřídit vyslanectví s rodem `other`, nebo null. */
export function embassyBlock(s: GameState, other: number, me = 0): string | null {
  const p = s.players[other], my = s.players[me], w = embassyWord()
  if (atWar(s, me, other)) return 'Jste ve válce.'
  if (hasEmbassy(s, me, other)) return `${w.nom} už stojí.`
  const lock = diploLock(my, 'embassy')
  if (lock) return `${w.nom}: nejdřív vyzkoumejte ${TECHS[lock].name}.`
  if (s.offers.some(o => o.kind === 'embassy' && ((o.from === me && o.to === other) || (o.from === other && o.to === me)))) return 'Žádost už čeká na odpověď.'
  if (my.gold < EMBASSY_COST) return `Stojí ${EMBASSY_COST} žaludů, máte ${my.gold}.`
  if (!p.human && (p.attitude[me] ?? 0) < EMBASSY_MIN) return `S vámi teď jednat nechtějí (vztah ${p.attitude[me] ?? 0}, potřeba aspoň ${EMBASSY_MIN}).`
  if (!p.human && p.gold < EMBASSY_COST) return `Nemají na to žaludy (každá strana platí ${EMBASSY_COST}).`
  return null
}

/** Žádost o vyslanectví: počítač přijme, když vztah neklesl pod mez a má na to žaludy; člověk odpoví na svém tahu. */
export function askEmbassy(s: GameState, other: number, me = 0): Reply {
  const why = embassyBlock(s, other, me)
  if (why) return { ok: false, text: why }
  const p = s.players[other]
  if (p.human) {
    s.offers.push({ from: me, to: other, kind: 'embassy' })
    return { ok: true, text: `Žádost odeslána. ${name(p)} odpovědí, až budou na tahu.` }
  }
  openEmbassy(s, me, other)
  return { ok: true, text: `${embassyWord().nom} ${embassyWord().made}.` }
}

/** Odpověď na žádost rodu `from` o vyslanectví. */
export function answerEmbassy(s: GameState, from: number, accept: boolean, me = 0): Reply {
  const p = s.players[from], my = s.players[me]
  if (!accept) {
    shiftAttitude(s, p.id, me, ATT.openRefuse, 'odmítnutá značka')
    note(s, from, `${name(my)} odmítli ${embassyWord().acc}.${refusal(s, my)}`, 'bad')
    return { ok: true, text: '' }
  }
  if (my.gold < EMBASSY_COST || p.gold < EMBASSY_COST) return { ok: false, text: `Na ${embassyWord().acc} musí mít obě strany ${EMBASSY_COST} žaludů.` }
  openEmbassy(s, me, from)
  return { ok: true, text: '' }
}

/** Hráč vyhostí vyslanectví rodu `other`: ruší se i otevřené hranice a vztah se zhorší. */
export function expelEmbassy(s: GameState, other: number, me = 0): Reply {
  if (!hasEmbassy(s, me, other)) return { ok: false, text: 'Žádné tu nemají.' }
  const w = embassyWord()
  closeEmbassy(s, me, other, `${name(s.players[me])} ${w.expelled} ${w.acc} rodu ${name(s.players[other])}.`)
  shiftAttitude(s, other, me, -10, 'smytá značka')
  return { ok: true, text: `${w.nom} ${w.made.endsWith('a') ? 'smyta' : 'zrušeno'}.` }
}

/** Proč nejde nabídnout výměnu pohledu na města, nebo null. */
export function viewBlock(s: GameState, other: number, me = 0): string | null {
  if (atWar(s, me, other)) return 'Jste ve válce.'
  if (s.players[me].viewed?.[other]) return 'Pohled na města jste si už vyměnili.'
  if (s.offers.some(o => o.kind === 'view' && o.from === me && o.to === other)) return 'Nabídka už čeká na odpověď.'
  return null
}

/** Nabídka výměny pohledu: počítač přijme, když k vám není nedůvěřivý (vztah 0+). Nabídku od něj rovnou přijme. */
export function askView(s: GameState, other: number, me = 0): Reply {
  const why = viewBlock(s, other, me)
  if (why) return { ok: false, text: why }
  const p = s.players[other]
  if (s.offers.some(o => o.kind === 'view' && o.from === other && o.to === me)) {
    s.offers = s.offers.filter(o => !(o.kind === 'view' && o.from === other && o.to === me))
    exchangeView(s, me, other)
    return { ok: true, text: 'Pohled na města vyměněn.' }
  }
  if (p.human) {
    s.offers.push({ from: me, to: other, kind: 'view' })
    return { ok: true, text: `Nabídka odeslána. ${name(p)} odpovědí, až budou na tahu.` }
  }
  if ((p.attitude[me] ?? 0) < 0) return { ok: false, text: `„${voice(p.nation, 'refuse', 'Kde stojí naše města, je naše věc.', s.turn + other)}“ Výměnu přijmou, až k vám nebudou nedůvěřiví (vztah 0+).` }
  exchangeView(s, me, other)
  return { ok: true, text: 'Pohled na města vyměněn.' }
}

/** Odpověď na nabídku výměny pohledu od rodu `from`. */
export function answerView(s: GameState, from: number, accept: boolean, me = 0): void {
  if (accept) { exchangeView(s, me, from); return }
  shiftAttitude(s, from, me, -2, 'odmítnutá výměna')
  note(s, from, `${name(s.players[me])} odmítli výměnu pohledu na města.${refusal(s, s.players[me])}`, 'info')
}
