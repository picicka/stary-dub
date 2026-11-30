// Okna diplomacie: přehled národů a městských států v kartách a okno prvního setkání s národem.
// Funkce dostávají rozhraní (`Hud`) jako první parametr; samotná třída je jen volá.
import type { Hud } from './hud.ts'
import { sfx } from '../audio.ts'
import { NATIONS, PERSONAS, type PersonaId, RESOURCES } from '../game/data.ts'
import { DEAL_TURNS, GIFT, TRADABLE, attitudeWord, buyBlock, buyPrice, saleBlock, salePrice } from '../game/diplo.ts'
import { UNITS_PER_SOURCE, WONDER_TURNS, atWar, citiesOf, cityTotal, militaryPower, score, wonderCity, wonderLeft } from '../game/rules.ts'
import { ALLY, FRIEND, LORD_LEVEL, QUEST_POINTS, STATE_KINDS, questText, stateCities, stateHostile, stateLevel, stateLord } from '../game/states.ts'
import { barbId } from '../game/types.ts'
import { NB, UI, esc, ic, signed, tip, turnsWord, portraitUrl } from './hud.ts'

export function showDiplo(h: Hud, msg = ''): void {
  const s = h.s
  const mine = militaryPower(s, h.my)
  const my = h.my
  const em = (pid: number) => `<img class="em" src="${UI}em_${s.players[pid].nation}.png" alt="">`
  const resIc = (r: string) => `<i class="resic" style="background-image:url(${UI}r_${r}.png)"></i>`
  const cards = h.rivals.map(p => {
    const n = NATIONS[p.nation]
    if (!h.me.met.includes(p.id)) return `<div class="rival unknown" style="--c:#667"${tip('Neznámý národ|Tento národ jste zatím nepotkali. Pošlete zvědy za hory.')}><div class="top"><div class="p q">?</div><div class="who"><h3>Neznámý národ</h3><small>zatím jste se nepotkali</small></div></div></div>`
    if (!p.alive) return `<div class="rival unknown" style="--c:${n.css}"><div class="top"><img class="p" src="${portraitUrl(p.nation)}" alt="" style="filter:grayscale(1)"><div class="who"><h3>${n.name} †</h3><small>národ byl vyhlazen</small></div></div></div>`
    const war = atWar(s, my, p.id)
    const theirs = militaryPower(s, p.id)
    // Síla vojska proti vašemu: šipky místo věty.
    const [arrow, cmp, col] = theirs > mine * 1.4 ? ['▲▲', 'výrazně silnější než vy', 'var(--bad)'] : theirs > mine * 1.1 ? ['▲', 'o něco silnější než vy', 'var(--war)'] : theirs > mine * 0.75 ? ['＝', 'vyrovnané s vaším', 'var(--text)'] : ['▼', 'slabší než vaše', 'var(--good)']
    const others = p.war.filter(w => w !== my && w !== barbId(s))
    const asked = s.offers.some(o => o.from === my && o.to === p.id && o.kind !== 'ally')
    const att = p.attitude[my], pact = s.turn < p.pactUntil[my] ? p.pactUntil[my] - s.turn : 0
    const who = p.human ? `Národ vede ${h.app.seatName(p.id) || 'jiný hráč'}.` : PERSONAS[p.personality as PersonaId]?.desc ?? ''
    const stats = `
      <span class="chip"${tip(`Vojsko|Jejich vojsko je ${cmp}.`)}>${ic('str', 's')}<b style="color:${col}">${arrow}</b></span>
      <span class="chip"${tip('Skóre')}>${ic('star', 's')}${score(s, p.id)}</span>
      <span class="chip"${tip('Počet měst')}>${ic('pop', 's')}${citiesOf(s, p.id).length}</span>
      ${p.human ? '' : `<span class="chip"${tip(`Vztah k vám: ${attitudeWord(p, my)} (${signed(att)})|Zlepšují ho dary, obchod a společný boj; kazí ho vyhlášení války a odmítnutí pomoci. Přátelský národ vás nenapadne a spíš přijme spojenectví.`)}><b class="heart" style="color:${att >= 15 ? 'var(--good)' : att <= -15 ? 'var(--bad)' : 'var(--muted)'}">♥</b>${signed(att)}</span>`}
      ${pact ? `<span class="chip"${tip(`Spojenec|Ještě ${pact} ${turnsWord(pact)} vás nenapadne.`)}>${ic('shield', 's')}${pact}</span>` : ''}
      ${others.length ? `<span class="chip"${tip(`Válčí s: ${others.map(w => NATIONS[s.players[w].nation].name).join(', ')}`)}>${ic('war', 's')}${others.map(em).join('')}</span>` : ''}`
    const deals = s.deals.filter(d => (d.seller === p.id && d.buyer === my) || (d.buyer === p.id && d.seller === my)).map(d => {
      const sell = d.seller === my, left = d.until - s.turn
      return `<span class="chip deal"${tip(`${sell ? 'Prodáváte' : 'Kupujete'}: ${RESOURCES[d.res].name.toLowerCase()}|${sell ? '+' : '−'}${d.gpt} zlata za tah, ještě ${left} ${turnsWord(left)}.`)}>${resIc(d.res)}${sell ? '+' : '−'}${d.gpt}${ic('gold', 's')}<small>${left}${NB}t.</small></span>`
    }).join('')
    const gift = `<button class="ibtn" data-a="dip" data-v="gift:${p.id}" ${h.me.gold < GIFT ? 'disabled' : ''}${tip(p.human ? `Dar ${GIFT} zlata|Zlato dostane druhý hráč hned.` : `Dar ${GIFT} zlata|Zlepší vztah o 12 bodů.`)}>${ic('gold', 's')}${GIFT}</button>`
    // Lidský soupeř: jen válka, mír a dar; ostatní si hráči domluví sami.
    const trade = p.human ? '' : TRADABLE.map(r => {
      const sb = saleBlock(s, p.id, r, my), bb = buyBlock(s, p.id, r, my)
      const nm = RESOURCES[r].name.toLowerCase()
      return `<button class="ibtn" data-a="dip" data-v="sell:${p.id}:${r}" ${sb ? 'disabled' : ''}${tip(`Prodat: ${nm}|Dostanete ${salePrice(p, my, h.me)} zlata za tah po ${DEAL_TURNS} tahů. Jeden váš zdroj tím přenecháte soupeři: vy uživíte o ${UNITS_PER_SOURCE} jednotky méně, on o ${UNITS_PER_SOURCE} více.${sb ? `\nNelze: ${sb}` : ''}`)}>${resIc(r)}<b class="up">+${salePrice(p, my, h.me)}</b></button><button class="ibtn" data-a="dip" data-v="buy:${p.id}:${r}" ${bb ? 'disabled' : ''}${tip(`Koupit: ${nm}|Zaplatíte ${buyPrice(p, my, h.me)} zlata za tah po ${DEAL_TURNS} tahů a uživíte o ${UNITS_PER_SOURCE} jednotky se surovinou víc.${bb ? `\nNelze: ${bb}` : ''}`)}>${resIc(r)}<b class="down">−${buyPrice(p, my, h.me)}</b></button>`
    }).join('')
    const targets = p.human ? [] : h.rivals.filter(q => q.id !== p.id && q.alive && h.me.met.includes(q.id))
    const ally = targets.length ? `<span class="allyrow"${tip('Spojenectví proti…|Vyberte národ, proti kterému se spojíte.')}>${ic('shield', 's')}${targets.map(q => `<button class="ibtn em" data-a="dip" data-v="ally:${p.id}:${q.id}"${tip(`Spojenectví proti: ${NATIONS[q.nation].name}|Oba vyhlásíte tomuto národu válku a spojenec vás 25 tahů nenapadne. Přijme, když je k vám aspoň vstřícný (vztah 20+) a soupeř pro něj není příliš silný, nebo když s ním už válčí.`)}>${em(q.id)}</button>`).join('')}</span>` : ''
    const main = war
      ? `<button class="ibtn" data-a="peace" data-v="${p.id}" ${asked ? 'disabled' : ''}${tip(asked ? 'Nabídka míru čeká na odpověď' : 'Nabídnout mír')}>${ic('peace', 's')}${asked ? 'Čeká…' : 'Mír'}</button>`
      : `<button class="ibtn danger" data-a="war" data-v="${p.id}"${tip('Vyhlásit válku')}>${ic('war', 's')}Válka</button>`
    return `<div class="rival ${war ? 'atwar' : ''}" style="--c:${n.css}">
      <div class="top"><img class="p" src="${portraitUrl(p.nation)}" alt=""${tip(`${n.name} – ${n.leader}|${who}`)}><div class="who"><h3>${n.name}</h3><small>${esc(n.leader)}</small></div>
        <div class="st ${war ? 'war' : 'peace'}"${tip(war ? 'Jste ve válce' : 'Máte mír')}>${ic(war ? 'war' : 'peace')}</div></div>
      <div class="chips">${stats}${deals}</div>
      ${war ? '' : `<div class="acts">${trade}${gift}</div>`}
      <div class="acts last">${war ? '' : ally}<span class="grow"></span>${main}</div></div>`
  }).join('')
  h.open('diplo', 'Diplomacie', `${msg ? `<p style="color:var(--gold)">${esc(msg)}</p>` : ''}<div class="rivals">${cards}</div>${h.stateCards()}`)
}

/** Městské státy jako karty do okna Diplomacie: druh, vztah v bodech, výhoda a ikona úkolu; podrobnosti v bublině. */
export function stateCards(h: Hud): string {
  const s = h.s
  const known = stateCities(s).filter(c => c.state.met.includes(h.my))
  if (!known.length) return ''
  const QUEST_ICON: Record<string, string> = { camp: 'war', gold: 'gold', unit: 'str', tech: 'sci', building: 'prod' }
  return `<h4>Městské státy</h4><div class="states">${known.map(c => {
    const st = c.state, q = st.quest[h.my], lv = stateLevel(s, c, h.my), rel = st.rel[h.my] ?? 0, foe = stateHostile(s, c, h.my)
    // Body vztahu: tři do přátelství, šest do spojenectví.
    const pips = Array.from({ length: ALLY }, (_, k) => `<i class="${k < rel ? 'on' : ''}${k === FRIEND - 1 ? ' mark' : ''}"></i>`).join('')
    const lord = stateLord(c)
    return `<div class="statecard ${lv === LORD_LEVEL ? 'lord' : lord >= 0 ? 'vassal' : foe ? 'foe' : lv === 2 ? 'ally' : lv === 1 ? 'friend' : ''}" data-a="state-open" data-v="${c.id}"${tip(`${c.name} – ${STATE_KINDS[st.kind].name} městský stát|${h.stateStanding(c)}${q ? `\nÚkol: ${questText(q)} Odměna: vztah +${QUEST_POINTS[q.k]}.` : ''}\nKliknutím otevřete podrobnosti.`)}>
      <div class="top">${ic(STATE_KINDS[st.kind].icon)}<b>${esc(c.name)}</b><span class="lv">${lv === LORD_LEVEL ? '♛' : lord >= 0 ? '⛓' : foe ? ic('war', 's') : lv === 2 ? '★' : lv === 1 ? '♥' : ''}</span><span class="pips">${pips}</span></div>
      ${q ? `<div class="quest">${ic(QUEST_ICON[q.k] ?? 'flag', 's')}<span>${esc(questText(q))}</span><b>+${QUEST_POINTS[q.k]}</b></div>` : `<div class="quest none">${esc(lv === LORD_LEVEL ? 'odvádí vám dávky' : lord >= 0 ? 'podrobený' : foe ? 'bez úkolů' : 'úkol příští kolo')}</div>`}
    </div>`
  }).join('')}</div>`
}

/** První setkání s národem, které hráč ještě neviděl: otevře okno s vůdcem a prvními diplomatickými kroky. */
export function checkContacts(h: Hud): void {
  // Čeká, až doběhne animace a až si hráč přečte okna, která mají přednost (události, předání tahu).
  if (h.modalOpen || h.s.over || !h.app.inGame || !h.app.myTurn || h.app.busy || h.s.popups.some(o => o.pid === h.my)) return
  const pid = h.app.nextContact()
  if (pid >= 0) h.showContact(pid)
}

/**
 * Okno prvního setkání: kdo to je, jak si stojí a co s tím. Nabízí jen kroky, které hra už umí (dar, okno
 * diplomacie), takže nemění pravidla ani rovnováhu.
 */
export function showContact(h: Hud, pid: number): void {
  const s = h.s, p = s.players[pid], n = NATIONS[p.nation], my = h.my
  const GREET: Record<string, string> = {
    aggressive: 'Tak vy jste ti noví sousedé. Držte se svých hranic a nebude zle.',
    builder: 'Vítejte. Stavíme, co přetrvá věky – snad i vy máte lepší plány než válku.',
    expansionist: 'Země je dost pro všechny. Zatím. Uvidíme, kdo ji osídlí dřív.',
    scholar: 'Nové tváře, nové vědění. Rádi se od vás něčemu přiučíme.',
    opportunist: 'Těší nás. Kdo ví, třeba spolu ještě uděláme dobrý obchod.',
    defender: 'Naše hradby jsou pevné a naše slovo také. Přicházíte-li v míru, buďte vítáni.',
  }
  const quote = p.human ? `Národ vede ${h.app.seatName(p.id) || 'jiný hráč'}.` : `„${GREET[p.personality as string] ?? 'Buďte pozdraveni.'}“`
  const mine = militaryPower(s, my), theirs = militaryPower(s, pid)
  const [arrow, cmp, col] = theirs > mine * 1.4 ? ['▲▲', 'výrazně silnější než vy', 'var(--bad)'] : theirs > mine * 1.1 ? ['▲', 'o něco silnější než vy', 'var(--war)'] : theirs > mine * 0.75 ? ['＝', 'vyrovnané s vaším', 'var(--text)'] : ['▼', 'slabší než vaše', 'var(--good)']
  const att = p.attitude[my] ?? 0
  sfx('quest')
  h.open('contact', `První setkání: ${n.name}`, `
    <div class="contact" style="--c:${n.css}">
      <img class="p" src="${portraitUrl(p.nation)}" alt="">
      <div>
        <h3>${esc(n.leader)}</h3><small>${esc(n.title)}</small>
        <p class="quote">${esc(quote)}</p>
        <div class="chips">
          <span class="chip"${tip(`Vojsko|Jejich vojsko je ${cmp}.`)}>${ic('str', 's')}<b style="color:${col}">${arrow}</b></span>
          <span class="chip"${tip('Skóre')}>${ic('star', 's')}${score(s, pid)}</span>
          <span class="chip"${tip('Počet měst')}>${ic('pop', 's')}${citiesOf(s, pid).length}</span>
          ${p.human ? '' : `<span class="chip"${tip(`Vztah k vám: ${attitudeWord(p, my)} (${signed(att)})`)}><b class="heart" style="color:${att >= 15 ? 'var(--good)' : att <= -15 ? 'var(--bad)' : 'var(--muted)'}">♥</b>${signed(att)}</span>`}
          <span class="chip"${tip(`${n.trait}|${n.traitDesc}`)}>${ic('tip', 's')}${esc(n.trait)}</span>
        </div>
        ${p.human ? '' : `<p class="sub">${esc(PERSONAS[p.personality as PersonaId]?.desc ?? '')}</p>`}
      </div>
    </div>`,
    `<button class="btn" data-a="contact-gift" data-v="${pid}" ${h.me.gold < GIFT ? 'disabled' : ''}${tip(p.human ? `Dar ${GIFT} zlata|Zlato dostane druhý hráč hned.` : `Dar ${GIFT} zlata|Zlepší vztah o 12 bodů – dobrý začátek sousedství.`)}>${ic('gold', 's')}Poslat dar ${GIFT}</button>
     <button class="btn" data-a="diplo"${tip('Diplomacie|Obchod, spojenectví, válka a mír se všemi národy, které znáte.')}>${ic('peace', 's')}Diplomacie</button>
     <button class="btn" data-a="close">Pozdravit</button>`, '680px')
}

/** Sluneční chrám získal jiný národ: okno, které se nedá přehlédnout – kdo, kde, kolik tahů zbývá a co s tím. */
export function showWonderAlert(h: Hud, by: number, taken: boolean): void {
  const s = h.s, p = s.players[by], n = NATIONS[p.nation], my = h.my
  const c = wonderCity(s), left = wonderLeft(s) ?? WONDER_TURNS
  // Mezitím mohl chrám zase změnit pána nebo padnout; pak už výstraha neplatí.
  if (!c || c.owner !== by) return
  const war = atWar(s, my, by)
  const mine = militaryPower(s, my), theirs = militaryPower(s, by)
  const [arrow, cmp, col] = theirs > mine * 1.4 ? ['▲▲', 'výrazně silnější než vy', 'var(--bad)'] : theirs > mine * 1.1 ? ['▲', 'o něco silnější než vy', 'var(--war)'] : theirs > mine * 0.75 ? ['＝', 'vyrovnané s vaším', 'var(--text)'] : ['▼', 'slabší než vaše', 'var(--good)']
  const seen = h.me.explored?.[c.y * s.W + c.x]
  sfx('war')
  h.open('wonderalert', `${ic('warn')}${taken ? 'Sluneční chrám změnil pána' : 'Sluneční chrám stojí'}`, `
    <div class="contact wonderalert" style="--c:${n.css}">
      <img class="p" src="${portraitUrl(p.nation)}" alt="">
      <div>
        <h3>${esc(`${n.name} ${taken ? 'dobyli' : 'dostavěli'} Sluneční chrám`)}</h3><small>${esc(`${n.leader}, ${n.title}`)}</small>
        <p class="quote">${esc(taken ? `Město ${c.name} padlo a\u00a0chrám s\u00a0ním. Odpočet běží znovu od začátku.` : `Předběhli vás. Chrám stojí ve městě ${c.name}${seen ? '' : ', které jste ještě neviděli'}.`)}</p>
        <div class="countdown"><b>${left}</b><span>${esc(`${left === 1 ? 'tah zbývá' : left < 5 ? 'tahy zbývají' : 'tahů zbývá'} do jejich vítězství`)}</span></div>
        <div class="chips">
          <span class="chip"${tip(`Vojsko|Jejich vojsko je ${cmp}.`)}>${ic('str', 's')}<b style="color:${col}">${arrow}</b></span>
          <span class="chip"${tip('Obrana města s chrámem: obránci + hradby')}>${ic('shield', 's')}${cityTotal(c)}</span>
          <span class="chip"${tip('Obyvatel města')}>${ic('pop', 's')}${c.pop}</span>
          <span class="chip"${tip(war ? 'Jste ve válce.' : 'Zatím s nimi máte mír.')}>${ic(war ? 'war' : 'peace', 's')}${war ? 'válka' : 'mír'}</span>
        </div>
        <p class="sub">${esc(`Zastaví je jen dobytí města ${c.name}: kdo ho dobude, získá chrám pro sebe a\u00a0odpočet začne jemu. Vlastní chrám už postavit nejde.`)}</p>
      </div>
    </div>`,
    `<button class="btn" data-a="temple-go">${ic('flag', 's')}Ukázat město</button>
     <button class="btn" data-a="diplo"${tip('Diplomacie|Válka, mír a spojenectví proti staviteli chrámu.')}>${ic('peace', 's')}Diplomacie</button>
     <button class="btn" data-a="close">Rozumím</button>`, '700px')
}
