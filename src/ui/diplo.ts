// Okna diplomacie: přehled rodů a svobodných kmenů v kartách a okno prvního setkání s rodem.
// Funkce dostávají rozhraní (`Hud`) jako první parametr; samotná třída je jen volá.
import type { Hud } from './hud.ts'
import { sfx } from '../audio.ts'
import { NATIONS, PERSONAS, type PersonaId, RESOURCES, TRADE } from '../game/data.ts'
import { routesBetween } from '../game/trade.ts'
import { DEAL_TURNS, GIFT, GIFT_ATT, TRADABLE, type Outlook, allianceOutlook, attitudeWord, buyBlock, buyPrice, outlook, saleBlock, salePrice } from '../game/diplo.ts'
import { peaceRefusal } from '../game/ai.ts'
import { attitudeGain, seasonOf, EMBASSY_ATT, EMBASSY_COST, EMBASSY_EXPEL, EMBASSY_MIN, OPEN_AT, OPEN_TURNS, VIEW_RADIUS, embassyWord, hasEmbassy, UNITS_PER_SOURCE, WONDER_TURNS, atWar, citiesOf, cityTotal, militaryPower, score, wonderCity, wonderLeft } from '../game/rules.ts'
import { ALLY, FRIEND, LORD_LEVEL, QUEST_POINTS, STATE_KINDS, questText, stateCities, stateHostile, stateLevel, stateLord } from '../game/states.ts'
import { barbId } from '../game/types.ts'
import { voice } from '../game/voice.ts'
import { acornFilm, contactFilm, fallFilm, oakFilm, refusedFilm, warFilm, wonderFilm } from './film.ts'
import { oakCity, oakLeft, oakOf } from '../game/oak.ts'
import { NB, UI, esc, ic, signed, tip, turnsWord, portraitUrl, elderUrl } from './hud.ts'

/** Obrázek diplomatického úkonu, stejný jako u hesla v encyklopedii (art/diplo.px.js). */
export const dp = (n: string, cls = '') => `<img class="ic dp ${cls}" src="${UI}dp_${n}.png" alt="">`

export function showDiplo(h: Hud, msg = ''): void {
  const s = h.s
  const mine = militaryPower(s, h.my)
  const my = h.my
  const em = (pid: number) => `<img class="em" src="${UI}em_${s.players[pid].nation}.png" alt="">`
  // Ve zvířecím světě má žaludy vlastní kresbu (Doubrava).
  const resIc = (r: string) => `<i class="resic" style="background-image:url(${UI}r_${r}${r === 'gold' ? '_b' : ''}.png)"></i>`
  // Výhled žádosti: třída tlačítka a první řádek bubliny. Co druhý rod odmítne, nejde poslat a je to vidět hned.
  const cls = (o: Outlook) => (o.kind === 'refuse' ? ' no' : '')
  const verdict = (o: Outlook) => (o.kind === 'refuse' ? `Odmítnou: ${o.text}\n` : o.kind === 'block' ? `Nelze: ${o.text}\n` : o.text ? `Přijmou: ${o.text}\n` : '')
  const cards = h.rivals.map(p => {
    const n = NATIONS[p.nation]
    if (!h.me.met.includes(p.id)) return `<div class="rival unknown" style="--c:#667"${tip('Neznámý rod|Tento rod jste zatím nepotkali. Pošlete průzkumníky za hory.')}><div class="top"><div class="p q">?</div><div class="who"><h3>Neznámý rod</h3><small>zatím jste se nepotkali</small></div></div></div>`
    if (!p.alive) return `<div class="rival unknown" style="--c:${n.css}"${tip('Rod byl vyhlazen')}><div class="top"><img class="p" src="${portraitUrl(p.nation)}" alt="" style="filter:grayscale(1)"><div class="who"><h3>${n.name} †</h3><small>${esc(voice(p.nation, 'epitaph', 'rod byl vyhlazen'))}</small></div></div></div>`
    const war = atWar(s, my, p.id)
    const theirs = militaryPower(s, p.id)
    // Síla vojska proti vašemu: šipky místo věty.
    const [arrow, cmp, col] = theirs > mine * 1.4 ? ['▲▲', 'výrazně silnější než vy', 'var(--bad)'] : theirs > mine * 1.1 ? ['▲', 'o něco silnější než vy', 'var(--war)'] : theirs > mine * 0.75 ? ['＝', 'vyrovnané s vaším', 'var(--text)'] : ['▼', 'slabší než vaše', 'var(--good)']
    const others = p.war.filter(w => w !== my && w !== barbId(s))
    const asked = s.offers.some(o => o.from === my && o.to === p.id && o.kind !== 'ally')
    const att = p.attitude[my], pact = s.turn < p.pactUntil[my] ? p.pactUntil[my] - s.turn : 0
    const open = s.turn < (h.me.openUntil?.[p.id] ?? 0) ? h.me.openUntil[p.id] - s.turn : 0
    const emb = hasEmbassy(s, my, p.id), w = embassyWord()
    // Vyslanectví ukáže, jak se rod staví k ostatním, které znáte.
    const rel = emb && !p.human ? h.rivals.filter(q => q.id !== p.id && q.alive && h.me.met.includes(q.id) && p.met.includes(q.id)).map(q => `${NATIONS[q.nation].name}: ${attitudeWord(p, q.id)} (${signed(p.attitude[q.id] ?? 0)})${atWar(s, p.id, q.id) ? ', válka' : s.turn < (p.pactUntil[q.id] ?? 0) ? ', spojenci' : ''}`).join('\n') : ''
    // Paměť vztahů: co naposled vztah změnilo.
    const memo = (p.memo?.[my] ?? []).slice().reverse().map(m => `${signed(m.by)} ${m.why} (tah ${m.t})`).join('\n')
    const who = p.human ? `Rod vede ${h.app.seatName(p.id) || 'jiný hráč'}.` : PERSONAS[p.personality as PersonaId]?.desc ?? ''
    // Vztah jako pruh s prahy: co už jde sjednat a kolik chybí k dalšímu kroku, je vidět bez čtení bublin.
    const pos = (v: number) => (Math.max(-REL_SPAN, Math.min(REL_SPAN, v)) + REL_SPAN) / (2 * REL_SPAN) * 100
    const marks: [number, string, string][] = [[EMBASSY_EXPEL, 'war', `Pod ${EMBASSY_EXPEL}: ${w.acc} smyjí`], [EMBASSY_MIN, 'mark', `${w.nom}: od vztahu ${EMBASSY_MIN}`], [0, 'view', 'Výměna pohledu: od vztahu 0'], [OPEN_AT, 'borders', `Otevřené hranice: od vztahu ${OPEN_AT}`], [20, 'ally', 'Spojenectví: od vztahu 20'], [40, 'peace', 'Přátelský rod: od vztahu 40 vás nenapadne']]
    const relbar = p.human ? '' : `<div class="relbar"${tip(`Vztah k vám: ${attitudeWord(p, my)} (${signed(att)})|Zlepšují ho dary, obchod, obchodní stezky, pachová značka, otevřené hranice a společný nepřítel; kazí ho vyhlášení války (i cizímu rodu), porušená smlouva, dobyté sídlo, vaše vojsko u jeho hranic, město založené těsně u něj a odmítnutí pomoci. Časem se vrací k výchozímu vztahu podle povahy, ve válce ne. Od ${OPEN_AT} vám otevře hranice, přátelský rod (40+) vás nenapadne.${memo ? `\nCo si pamatují:\n${memo}` : ''}`)}>
        <b class="heart" style="color:${att >= 15 ? 'var(--good)' : att <= -15 ? 'var(--bad)' : 'var(--muted)'}">♥</b><b class="num">${signed(att)}</b>
        <div class="track"><i class="fill ${att < 0 ? 'neg' : 'pos'}" style="left:${Math.min(pos(att), 50)}%;width:${Math.abs(pos(att) - 50)}%"></i>${marks.map(([v, icon, text]) => { const on = v === EMBASSY_EXPEL ? att <= v : att >= v; return `<i class="tk ${v === 20 ? 'up ' : ''}${v === EMBASSY_EXPEL ? (on ? 'bad' : 'off') : on ? 'on' : 'off'}" style="left:${pos(v)}%"${tip(`${text}|${v === EMBASSY_EXPEL ? (on ? 'Nelze: vztah je pod touto mezí.' : `Teď ${signed(att)}, do meze zbývá ${att - v}.`) : on ? 'Přijmou: vztah stačí.' : `Odmítnou: vztah k vám je ${signed(att)}, chybí ${v - att}.`}`)}>${dp(icon, 's')}</i>` }).join('')}<i class="cur" style="left:${pos(att)}%"></i></div>
        <small>${esc(attitudeWord(p, my))}</small></div>`
    const stats = `
      <span class="chip"${tip(`Vojsko|Jejich vojsko je ${cmp}.`)}>${ic('str', 's')}<b style="color:${col}">${arrow}</b></span>
      <span class="chip"${tip('Skóre')}>${ic('star', 's')}${score(s, p.id)}</span>
      <span class="chip"${tip('Počet měst')}>${ic('pop', 's')}${citiesOf(s, p.id).length}</span>
      ${pact ? `<span class="chip"${tip(`Spojenec|Ještě ${pact} ${turnsWord(pact)} vás nenapadne. Spojenci mají otevřené hranice.`)}>${dp('ally', 's')}${pact}</span>` : ''}
      ${emb ? `<span class="chip"${tip(`${w.nom}|Vidíte jejich hlavní město${p.human ? '' : ' a jejich vztahy k ostatním'}; lze sjednat otevřené hranice a spojenectví.${rel ? `\n${rel}` : ''}${p.human ? '' : `\nPři vztahu ${EMBASSY_EXPEL} a nižším ${w.acc} zruší.`}`)}>${dp('mark', 's')}</span>` : ''}
      ${open ? `<span class="chip"${tip(`Otevřené hranice|Ještě ${open} ${turnsWord(open)} smí vaše vojsko na jejich území a jejich na vaše.`)}>${dp('borders', 's')}${open}</span>` : ''}
      ${routesBetween(s, my, p.id) ? `<span class="chip"${tip(`Obchodní stezky mezi vámi: ${routesBetween(s, my, p.id)}|Každá vaše stezka do jejich sídla vynáší o ${TRADE.embassy} žalud víc s pachovou značkou a o ${TRADE.open} s otevřenými hranicemi; jim dává ${TRADE.partner} žaludy za tah.${p.human ? '' : ' Vztah díky stezce pomalu roste.'} Kdo má do jejich sídla vlastní stezku a vyhlásí jim válku, porušuje smlouvu. Stezky najdete v Přehledu.`)}><img class="ic s" src="${UI}ic_trade.png" alt="">${routesBetween(s, my, p.id)}</span>` : ''}
      ${others.length ? `<span class="chip"${tip(`Válčí s: ${others.map(w => NATIONS[s.players[w].nation].name).join(', ')}`)}>${dp('war', 's')}${others.map(em).join('')}</span>` : ''}`
    const deals = s.deals.filter(d => (d.seller === p.id && d.buyer === my) || (d.buyer === p.id && d.seller === my)).map(d => {
      const sell = d.seller === my, left = d.until - s.turn
      return `<span class="chip deal"${tip(`${sell ? 'Prodáváte' : 'Kupujete'}: ${RESOURCES[d.res].name.toLowerCase()}|${sell ? '+' : '−'}${d.gpt} žaludů za tah, ještě ${left} ${turnsWord(left)}.`)}>${resIc(d.res)}${sell ? '+' : '−'}${d.gpt}${ic('gold', 's')}<small>${left}${NB}t.</small></span>`
    }).join('')
    const gift = `<button class="ibtn" data-a="dip" data-v="gift:${p.id}" ${h.me.gold < GIFT ? 'disabled' : ''}${tip(`Dar ${GIFT} žaludů|${h.me.gold < GIFT ? `Nelze: dar stojí ${GIFT} žaludů, máte ${h.me.gold}.\n` : ''}${p.human ? 'Žaludy dostane druhý hráč hned.' : `Zlepší vztah o ${attitudeGain(p, GIFT_ATT)} bodů${attitudeGain(p, GIFT_ATT) < GIFT_ATT ? ' (výbojný rod si dobré skutky pamatuje méně)' : ''}.`}`)}>${dp('gift', 's')}Dar ${GIFT}</button>`
    // Lidský soupeř: jen válka, mír a dar; ostatní si hráči domluví sami.
    const trade = p.human ? '' : TRADABLE.map(r => {
      const sb = saleBlock(s, p.id, r, my), bb = buyBlock(s, p.id, r, my)
      const nm = RESOURCES[r].name.toLowerCase()
      return `<button class="ibtn" data-a="dip" data-v="sell:${p.id}:${r}" ${sb ? 'disabled' : ''}${tip(`Prodat: ${nm}|${sb ? `Nelze: ${sb}\n` : ''}Dostanete ${salePrice(p, my, h.me)} žaludů za tah po ${DEAL_TURNS} tahů. Jeden váš zdroj tím přenecháte soupeři: vy uživíte o ${UNITS_PER_SOURCE} jednotky méně, on o ${UNITS_PER_SOURCE} více.`)}>${resIc(r)}<b class="up">+${salePrice(p, my, h.me)}</b></button><button class="ibtn" data-a="dip" data-v="buy:${p.id}:${r}" ${bb ? 'disabled' : ''}${tip(`Koupit: ${nm}|${bb ? `Nelze: ${bb}\n` : ''}Zaplatíte ${buyPrice(p, my, h.me)} žaludů za tah po ${DEAL_TURNS} tahů a uživíte o ${UNITS_PER_SOURCE} jednotky se surovinou víc.`)}>${resIc(r)}<b class="down">−${buyPrice(p, my, h.me)}</b></button>`
    }).join('')
    const eo = outlook(s, 'embassy', p.id, my), vo = outlook(s, 'view', p.id, my), bo = outlook(s, 'borders', p.id, my)
    const embassy = emb
      ? `<button class="ibtn" data-a="dip" data-v="expel:${p.id}"${tip(`${w.expel}|Zruší ${w.acc} a s ním otevřené hranice${p.human ? '' : '; vztah se zhorší o 10'}.`)}>${dp('mark', 's')}${w.expel}</button>`
      : `<button class="ibtn${cls(eo)}" data-a="dip" data-v="embassy:${p.id}" ${eo.kind === 'ok' ? '' : 'disabled'}${tip(`${w.nom}|${verdict(eo)}Každá strana zaplatí ${EMBASSY_COST} žaludů${p.human ? '' : `, vztah se zlepší o ${attitudeGain(p, EMBASSY_ATT)}`}. Uvidíte jejich hlavní město${p.human ? '' : ' a jejich vztahy k ostatním'}; bez ní nejde sjednat otevřené hranice ani spojenectví. Vaše obchodní stezky do jejich sídel vynášejí o ${TRADE.embassy} žalud víc.${p.human ? '' : ` Přijmou od vztahu ${EMBASSY_MIN}.`}`)}>${dp('mark', 's')}Značka ${EMBASSY_COST}</button>`
    const view = h.me.viewed?.[p.id] ? '' : `<button class="ibtn${cls(vo)}" data-a="dip" data-v="view:${p.id}" ${vo.kind === 'ok' ? '' : 'disabled'}${tip(`Výměna pohledu na města|${verdict(vo)}Oba rody uvidí polohu měst toho druhého a okolí do ${VIEW_RADIUS} polí.${p.human ? '' : ' Přijmou od vztahu 0.'}`)}>${dp('view', 's')}Pohled</button>`
    const borders = pact ? '' : `<button class="ibtn${cls(bo)}" data-a="dip" data-v="borders:${p.id}" ${bo.kind === 'ok' ? '' : 'disabled'}${tip(`Otevřít hranice|${verdict(bo)}Na ${OPEN_TURNS} tahů smí vojsko obou rodů na území toho druhého. Bez smlouvy se na cizí území v míru vstupuje jen s civilními jednotkami a průzkumníky. Vaše obchodní stezky do jejich sídel vynášejí o ${TRADE.open} žalud víc.${p.human ? '' : ` Přijmou od vztahu ${OPEN_AT}.`}`)}>${dp('borders', 's')}Hranice</button>`
    const targets = p.human ? [] : h.rivals.filter(q => q.id !== p.id && q.alive && h.me.met.includes(q.id))
    const ally = targets.length ? `<span class="allyrow"${tip('Spojenectví proti…|Vyberte rod, proti kterému se spojíte.')}>${dp('ally', 's')}${targets.map(q => { const ao = allianceOutlook(s, p.id, q.id, my); return `<button class="ibtn em${cls(ao)}" data-a="dip" data-v="ally:${p.id}:${q.id}" ${ao.kind === 'ok' ? '' : 'disabled'}${tip(`Spojenectví proti: ${NATIONS[q.nation].name}|${verdict(ao)}Oba vyhlásíte tomuto rodu válku; spojenec vás 25 tahů nenapadne, hranice jsou otevřené a vidíte, co vidí on. Potřebujete ${w.acc}. Přijmou od vztahu 20, když soupeř pro ně není příliš silný, nebo když s ním už válčí.`)}>${em(q.id)}</button>` }).join('')}</span>` : ''
    const pr = war && !p.human ? peaceRefusal(s, p.id, my) : ''
    const main = war
      ? `<button class="ibtn${!asked && pr ? ' no' : ''}" data-a="peace" data-v="${p.id}" ${asked ? 'disabled' : ''}${tip(asked ? 'Nabídka míru čeká na odpověď' : `Nabídnout mír|${pr ? `Odmítnou: ${pr}` : p.human ? 'Druhý hráč odpoví, až bude na tahu.' : 'Přijmou: mír uzavřete hned.'}`)}>${dp('peace', 's')}${asked ? 'Čeká…' : 'Mír'}</button>`
      : `<button class="ibtn danger" data-a="war" data-v="${p.id}"${tip('Vyhlásit válku')}>${dp('war', 's')}Válka</button>`
    return `<div class="rival ${war ? 'atwar' : ''}" style="--c:${n.css}">
      <div class="top"><img class="p" src="${portraitUrl(p.nation)}" alt=""${tip(`${n.name} – ${n.leader}|${who}`)}><div class="who"><h3>${n.name}</h3><small>${esc(n.leader)}</small></div>
        <div class="st ${war ? 'war' : 'peace'}"${tip(war ? 'Jste ve válce' : 'Máte mír')}>${dp(war ? 'war' : 'peace')}</div></div>
      <div class="chips">${stats}${deals}</div>
      ${relbar}
      ${war ? '' : `<div class="acts">${trade}${gift}${embassy}${view}${borders}</div>`}
      <div class="acts last">${war ? '' : ally}<span class="grow"></span>${main}</div></div>`
  }).join('')
  h.open('diplo', 'Diplomacie', `${msg ? `<p style="color:var(--gold)">${esc(msg)}</p>` : ''}<div class="rivals">${cards}</div>${h.stateCards()}`)
}

/** Svobodné kmeny jako karty do okna Diplomacie: druh, vztah v bodech, výhoda a ikona úkolu; podrobnosti v bublině. */
export function stateCards(h: Hud): string {
  const s = h.s
  const known = stateCities(s).filter(c => c.state.met.includes(h.my))
  if (!known.length) return ''
  const QUEST_ICON: Record<string, string> = { camp: 'war', gold: 'gold', unit: 'str', tech: 'sci', building: 'prod' }
  return `<h4>Svobodné kmeny</h4><div class="states">${known.map(c => {
    const st = c.state, q = st.quest[h.my], lv = stateLevel(s, c, h.my), rel = st.rel[h.my] ?? 0, foe = stateHostile(s, c, h.my)
    // Body vztahu: tři do přátelství, šest do spojenectví.
    const pips = Array.from({ length: ALLY }, (_, k) => `<i class="${k < rel ? 'on' : ''}${k === FRIEND - 1 ? ' mark' : ''}"></i>`).join('')
    const lord = stateLord(c)
    return `<div class="statecard ${lv === LORD_LEVEL ? 'lord' : lord >= 0 ? 'vassal' : foe ? 'foe' : lv === 2 ? 'ally' : lv === 1 ? 'friend' : ''}" data-a="state-open" data-v="${c.id}"${tip(`${c.name} – ${STATE_KINDS[st.kind].name} svobodný kmen|${h.stateStanding(c)}${q ? `\nÚkol: ${questText(q)} Odměna: vztah +${QUEST_POINTS[q.k]}.` : ''}\nKliknutím otevřete podrobnosti.`)}>
      <div class="top">${ic(STATE_KINDS[st.kind].icon)}<b>${esc(c.name)}</b><span class="lv">${lv === LORD_LEVEL ? '♛' : lord >= 0 ? '⛓' : foe ? dp('war', 's') : lv === 2 ? '★' : lv === 1 ? '♥' : ''}</span><span class="pips">${pips}</span></div>
      ${q ? `<div class="quest">${ic(QUEST_ICON[q.k] ?? 'flag', 's')}<span>${esc(questText(q))}</span><b>+${QUEST_POINTS[q.k]}</b></div>` : `<div class="quest none">${esc(lv === LORD_LEVEL ? 'odvádí vám dávky' : lord >= 0 ? 'podrobený' : foe ? 'bez úkolů' : 'úkol příští kolo')}</div>`}
    </div>`
  }).join('')}</div>`
}

/** První setkání s rodem, které hráč ještě neviděl: otevře okno s vůdcem a prvními diplomatickými kroky. */
export function checkContacts(h: Hud): void {
  // Čeká, až doběhne animace a až si hráč přečte okna, která mají přednost (události, předání tahu).
  if (h.modalOpen || h.s.over || !h.app.inGame || !h.app.myTurn || h.app.busy || h.s.popups.some(o => o.pid === h.my)) return
  const pid = h.app.nextContact()
  if (pid >= 0) h.showContact(pid)
}

/**
 * Okno prvního setkání: kdo to je, jak si stojí a co s tím. Nabízí jen kroky, které hra už umí (dar, okno
 * diplomacie), takže nemění pravidla ani rovnováhu. `msg` je odpověď na krok, který hráč v okně právě udělal
 * (výměna pohledu, dar); okno po něm zůstane otevřené, aby se odpověď nedala přehlédnout.
 */
export function showContact(h: Hud, pid: number, msg = ''): void {
  const s = h.s, p = s.players[pid], n = NATIONS[p.nation], my = h.my
  const quote = `„${voice(p.nation, 'greet', 'Buďte pozdraveni.', s.turn + pid)}“`
  const mine = militaryPower(s, my), theirs = militaryPower(s, pid)
  const [arrow, cmp, col] = theirs > mine * 1.4 ? ['▲▲', 'výrazně silnější než vy', 'var(--bad)'] : theirs > mine * 1.1 ? ['▲', 'o něco silnější než vy', 'var(--war)'] : theirs > mine * 0.75 ? ['＝', 'vyrovnané s vaším', 'var(--text)'] : ['▼', 'slabší než vaše', 'var(--good)']
  const att = p.attitude[my] ?? 0
  const vo = outlook(s, 'view', pid, my)
  if (!msg) sfx('quest')
  h.open('contact', `První setkání: ${n.name}`, `${msg ? `<p style="color:var(--gold);margin-top:0">${esc(msg)}</p>` : contactFilm(p.nation, h.me.nation, seasonOf(s))}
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
        <p class="sub">${esc(p.human ? `Rod vede ${h.app.seatName(p.id) || 'jiný hráč'}.` : PERSONAS[p.personality as PersonaId]?.desc ?? '')}</p>
      </div>
    </div>`,
    `${s.players[my].viewed?.[pid] || atWar(s, my, pid) ? '' : `<button class="btn${vo.kind === 'refuse' ? ' no' : ''}" data-a="contact-view" data-v="${pid}" ${vo.kind === 'ok' ? '' : 'disabled'}${tip(`Výměna pohledu na města|${vo.kind === 'refuse' ? `Odmítnou: ${vo.text}\n` : vo.kind === 'block' ? `Nelze: ${vo.text}\n` : vo.text ? `Přijmou: ${vo.text}\n` : ''}Oba rody uvidí polohu měst toho druhého a okolí do ${VIEW_RADIUS} polí.${p.human ? '' : ' Přijmou od vztahu 0.'}`)}>${dp('view', 's')}${s.offers.some(o => o.kind === 'view' && o.from === pid && o.to === my) ? 'Přijmout výměnu' : 'Výměna pohledu'}</button>`}
     <button class="btn" data-a="contact-gift" data-v="${pid}" ${h.me.gold < GIFT ? 'disabled' : ''}${tip(p.human ? `Dar ${GIFT} žaludů|Žaludy dostane druhý hráč hned.` : `Dar ${GIFT} žaludů|Zlepší vztah o ${attitudeGain(p, GIFT_ATT)} bodů – dobrý začátek sousedství.`)}>${ic('gold', 's')}Poslat dar ${GIFT}</button>
     <button class="btn" data-a="diplo"${tip('Diplomacie|Obchod, spojenectví, válka a mír se všemi rody, které znáte.')}>${dp('peace', 's')}Diplomacie</button>
     <button class="btn" data-a="close">Pozdravit</button>`, '820px')
}

/** Rozsah pruhu vztahu v okně Diplomacie: vztah mimo −50 až +50 se kreslí na kraji. */
const REL_SPAN = 50

/** Slova stařešiny rodu k Projektu Starý dub: každý druh mluví po svém. */
const ELDER: Record<string, [string, string]> = {
  aur: ['Stavěli jsme hráze, aby voda sloužila. Teď jsme zasadili strom, který nebude sloužit nikomu.', 'Hráz jde protrhnout a zase postavit. Tohle postavit zpátky nejde.'],
  khar: ['Kopali jsme hluboko a našli semeno, které mělo zůstat pod zemí.', 'Celý život jsem hloubil nory. Dnes jsem viděl, jak jedna rána zasype všechny.'],
  thal: ['Řeka všechno odnese. Tenhle strom ne, ten tu zůstane po nás všech.', 'Hladina se zavřela a je klid. Takový klid jsem ještě neslyšel.'],
  sylv: ['Byli jsme chytřejší než ostatní. Uvidíme, jestli i moudřejší.', 'Přelstili jsme les. Les si toho všiml.'],
  tark: ['Smečka loví, co uloví. Tenhle strom uloví všechno.', 'Vyli jsme na měsíc. Dnes poprvé nebylo proč.'],
  zahi: ['Střádali jsme žaludy na zimu. Tenhle jeden vystačí na všechny zimy.', 'Spočítal jsem, co ten odpal stál. Účet ale přijde až potom.'],
  morv: ['Spali jsme celé zimy. Po tomhle už nikdo spát nebude.', 'Probudil jsem se a les byl jiný. Už se nezmění zpátky.'],
  lume: ['Viděla jsem ve tmě víc než ostatní. Tohle jsem vidět nechtěla.', 'Stala jsem se pádem, bořitelkou hnízd.'],
}

/** Projekt Starý dub: jiný rod zasadil strom (`planted`), nebo padl první obří žalud ve hře (`first`). V okně mluví stařešina rodu. */
export function showOakAlert(h: Hud, by: number, kind: 'planted' | 'first', text: string): void {
  const s = h.s, p = s.players[by], n = NATIONS[p.nation]
  const o = oakOf(s, by), c = o ? oakCity(s, o) : undefined
  const quote = (ELDER[p.nation] ?? ELDER.lume)[kind === 'first' ? 1 : 0]
  const mine = by === h.my, war = atWar(s, h.my, by)
  sfx('war')
  h.open('wonderalert', `${ic('warn')}${kind === 'first' ? 'První obří žalud' : 'Projekt Starý dub'}`, `${kind === 'first' ? acornFilm(p.nation, seasonOf(s)) : oakFilm(p.nation, seasonOf(s))}
    <div class="contact wonderalert" style="--c:${n.css}">
      <img class="p" src="${elderUrl(p.nation)}" alt="">
      <div>
        <h3>${esc(kind === 'first' ? `${n.name} odpálili první obří žalud` : `${n.name} zasadili Starý dub`)}</h3><small>${esc(`stařešina rodu ${n.name}`)}</small>
        <p class="quote">${esc(`„${quote}“`)}</p>
        ${kind === 'planted' && o ? `<div class="countdown"><b>${oakLeft(s, o)}</b><span>${esc('tahů do dospělosti při dnešní vědě rodu (v zimě strom stojí)')}</span></div>` : ''}
        <div class="chips">
          ${c ? `<span class="chip"${tip('Sídlo, u kterého strom roste')}>${ic('flag', 's')}${esc(c.name)}</span><span class="chip"${tip('Obrana sídla: obránci + palisády')}>${ic('shield', 's')}${cityTotal(c)}</span>` : ''}
          ${mine ? '' : `<span class="chip"${tip(war ? 'Jste ve válce.' : 'Zatím s nimi máte mír.')}>${dp(war ? 'war' : 'peace', 's')}${war ? 'válka' : 'mír'}</span>`}
        </div>
        <p class="sub">${esc(text)}</p>
      </div>
    </div>`,
    `${o ? `<button class="btn" data-a="oak-go" data-v="${o.tile}">${ic('flag', 's')}Ukázat strom</button>` : ''}
     ${mine ? '' : `<button class="btn" data-a="diplo"${tip('Diplomacie|Válka, mír a spojenectví.')}>${dp('peace', 's')}Diplomacie</button>`}
     <button class="btn" data-a="close">Rozumím</button>`, '700px')
}

/** Rod vyhlásil hráči válku: okno s vůdcem, jeho slovy, srovnáním vojsk a tím, kdo další s hráčem válčí. */
export function showWarAlert(h: Hud, by: number): void {
  const s = h.s, p = s.players[by], n = NATIONS[p.nation], my = h.my
  // Mezitím mohl být uzavřen mír nebo rod padnout.
  if (!p.alive || !atWar(s, my, by)) return
  const mine = militaryPower(s, my), theirs = militaryPower(s, by)
  const [arrow, cmp, col] = theirs > mine * 1.4 ? ['▲▲', 'výrazně silnější než vaše', 'var(--bad)'] : theirs > mine * 1.1 ? ['▲', 'o něco silnější než vaše', 'var(--war)'] : theirs > mine * 0.75 ? ['＝', 'vyrovnané s vaším', 'var(--text)'] : ['▼', 'slabší než vaše', 'var(--good)']
  const others = s.players.filter(q => q.id !== by && q.id !== my && q.id !== barbId(s) && q.alive && atWar(s, my, q.id)).map(q => NATIONS[q.nation].name)
  // Nejbližší jejich bojová jednotka, kterou hráč vidí: kam se podívat.
  const myCities = citiesOf(s, my)
  let near: { x: number; y: number; d: number } | null = null
  for (const u of s.units) {
    if (u.owner !== by || !h.me.visible[u.y * s.W + u.x]) continue
    for (const c of myCities) { const d = Math.abs(u.x - c.x) + Math.abs(u.y - c.y); if (!near || d < near.d) near = { x: u.x, y: u.y, d } }
  }
  const line = voice(p.nation, 'war', '', s.turn + p.id)
  sfx('war')
  h.open('wonderalert', `${dp('war')}Válka`, `${warFilm(p.nation, h.me.nation, seasonOf(s))}
    <div class="contact wonderalert" style="--c:${n.css}">
      <img class="p" src="${portraitUrl(p.nation)}" alt="">
      <div>
        <h3>${esc(`${n.name} vám vyhlásili válku`)}</h3><small>${esc(`${n.leader}, ${n.title}`)}</small>
        ${line ? `<p class="quote">${esc(`„${line}“`)}</p>` : ''}
        <div class="chips">
          <span class="chip"${tip(`Vojsko|Jejich vojsko je ${cmp}.`)}>${ic('str', 's')}<b style="color:${col}">${arrow}</b> ${esc(`vojsko ${cmp}`)}</span>
          <span class="chip"${tip('Počet jejich sídel')}>${ic('flag', 's')}${citiesOf(s, by).length}</span>
        </div>
        <p class="sub">${esc(`${others.length ? `Válčíte už také s: ${others.join(', ')}. ` : ''}Jejich jednotky teď smějí na vaše území a útočit na vaše sídla i jednotky. Mír lze nabídnout v Diplomacii.`)}</p>
      </div>
    </div>`,
    `${near ? `<button class="btn" data-a="oak-go" data-v="${near.y * s.W + near.x}"${tip('Ukáže nejbližší jejich jednotku, kterou vidíte.')}>${ic('flag', 's')}Ukázat jejich vojsko</button>` : ''}
     <button class="btn" data-a="diplo"${tip('Diplomacie|Válka, mír a spojenectví.')}>${dp('peace', 's')}Diplomacie</button>
     <button class="btn" data-a="close">Rozumím</button>`, '700px')
}

/** Počítač odmítl nabídku míru: okno s vůdcem, jeho slovy a důvodem, kdy by mír přijal. */
export function showPeaceRefused(h: Hud, pid: number, why: string): void {
  const p = h.s.players[pid], n = NATIONS[p.nation]
  const line = voice(p.nation, 'refuse', 'Ještě jsme neskončili.', h.s.turn + p.id)
  h.open('wonderalert', `${dp('war')}Mír odmítnut`, `${refusedFilm(p.nation, h.me.nation, seasonOf(h.s))}
    <div class="contact wonderalert" style="--c:${n.css}">
      <img class="p" src="${portraitUrl(p.nation)}" alt="">
      <div>
        <h3>${esc(`${n.name} mír odmítají`)}</h3><small>${esc(`${n.leader}, ${n.title}`)}</small>
        <p class="quote">${esc(`„${line}“`)}</p>
        <p class="sub">${esc(why)}</p>
      </div>
    </div>`,
    `<button class="btn" data-a="diplo"${tip('Diplomacie|Válka, mír a spojenectví.')}>${dp('peace', 's')}Diplomacie</button>
     <button class="btn" data-a="close">Rozumím</button>`, '700px')
}

/** Rod dobyl hráčovo sídlo: okno s dobyvatelem, jeho slovy a tím, co hráči zbývá. */
export function showFallAlert(h: Hud, by: number, cityId: number, city: string): void {
  const s = h.s, p = s.players[by], n = NATIONS[p.nation]
  // Hráč, který tím přišel o všechno, uvidí rovnou konec hry.
  if (!h.me.alive || s.over) return
  const line = voice(p.nation, 'take', '', s.turn + p.id)
  const left = citiesOf(s, h.my).length
  const c = s.cities.find(o => o.id === cityId)
  const back = c && c.owner === h.my
  sfx('war')
  h.open('wonderalert', `${dp('war')}Sídlo padlo`, `${fallFilm(p.nation, h.me.nation, seasonOf(s))}
    <div class="contact wonderalert" style="--c:${n.css}">
      <img class="p" src="${portraitUrl(p.nation)}" alt="">
      <div>
        <h3>${esc(`${n.name} dobyli ${city}`)}</h3><small>${esc(`${n.leader}, ${n.title}`)}</small>
        ${line ? `<p class="quote">${esc(`„${line}“`)}</p>` : ''}
        <p class="sub">${esc(back ? 'Sídlo je mezitím zpět ve vašich tlapách.' : `Zbývá vám ${left} ${left === 1 ? 'sídlo' : left >= 2 && left <= 4 ? 'sídla' : 'sídel'}. Dobyté sídlo si můžete vzít zpět jen silou; mír ho nevrátí.`)}</p>
      </div>
    </div>`,
    `${c ? `<button class="btn" data-a="oak-go" data-v="${c.y * s.W + c.x}"${tip('Ukáže dobyté sídlo na mapě.')}>${ic('flag', 's')}Ukázat sídlo</button>` : ''}
     <button class="btn" data-a="diplo"${tip('Diplomacie|Válka, mír a spojenectví.')}>${dp('peace', 's')}Diplomacie</button>
     <button class="btn" data-a="close">Rozumím</button>`, '700px')
}

/** Velký sněm získal jiný rod: okno, které se nedá přehlédnout – kdo, kde, kolik tahů zbývá a co s tím. */
export function showWonderAlert(h: Hud, by: number, taken: boolean): void {
  const s = h.s, p = s.players[by], n = NATIONS[p.nation], my = h.my
  const c = wonderCity(s), left = wonderLeft(s) ?? WONDER_TURNS
  // Mezitím mohl sněm zase změnit pána nebo padnout; pak už výstraha neplatí.
  if (!c || c.owner !== by) return
  const war = atWar(s, my, by)
  const mine = militaryPower(s, my), theirs = militaryPower(s, by)
  const [arrow, cmp, col] = theirs > mine * 1.4 ? ['▲▲', 'výrazně silnější než vy', 'var(--bad)'] : theirs > mine * 1.1 ? ['▲', 'o něco silnější než vy', 'var(--war)'] : theirs > mine * 0.75 ? ['＝', 'vyrovnané s vaším', 'var(--text)'] : ['▼', 'slabší než vaše', 'var(--good)']
  const seen = h.me.explored?.[c.y * s.W + c.x]
  sfx('war')
  h.open('wonderalert', `${ic('warn')}${taken ? 'Velký sněm změnil pána' : 'Velký sněm stojí'}`, `${wonderFilm(p.nation, seasonOf(s), taken)}
    <div class="contact wonderalert" style="--c:${n.css}">
      <img class="p" src="${portraitUrl(p.nation)}" alt="">
      <div>
        <h3>${esc(`${n.name} ${taken ? 'dobyli' : 'dostavěli'} Velký sněm`)}</h3><small>${esc(`${n.leader}, ${n.title}`)}</small>
        <p class="quote">${esc(taken ? `Město ${c.name} padlo a sněm s ním. Odpočet běží znovu od začátku.` : `Předběhli vás. Sněm stojí ve městě ${c.name}${seen ? '' : ', které jste ještě neviděli'}.`)}</p>
        <div class="countdown"><b>${left}</b><span>${esc(`${left === 1 ? 'tah zbývá' : left < 5 ? 'tahy zbývají' : 'tahů zbývá'} do jejich vítězství`)}</span></div>
        <div class="chips">
          <span class="chip"${tip(`Vojsko|Jejich vojsko je ${cmp}.`)}>${ic('str', 's')}<b style="color:${col}">${arrow}</b></span>
          <span class="chip"${tip('Obrana města se sněmem: obránci + palisády')}>${ic('shield', 's')}${cityTotal(c)}</span>
          <span class="chip"${tip('Obyvatel města')}>${ic('pop', 's')}${c.pop}</span>
          <span class="chip"${tip(war ? 'Jste ve válce.' : 'Zatím s nimi máte mír.')}>${dp(war ? 'war' : 'peace', 's')}${war ? 'válka' : 'mír'}</span>
        </div>
        <p class="sub">${esc(`Zastaví je jen dobytí města ${c.name}: kdo ho dobude, získá sněm pro sebe a odpočet začne jemu. Vlastní sněm už postavit nejde.`)}</p>
      </div>
    </div>`,
    `<button class="btn" data-a="temple-go">${ic('flag', 's')}Ukázat město</button>
     <button class="btn" data-a="diplo"${tip('Diplomacie|Válka, mír a spojenectví proti staviteli sněmu.')}>${dp('peace', 's')}Diplomacie</button>
     <button class="btn" data-a="close">Rozumím</button>`, '700px')
}
