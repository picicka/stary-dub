// Encyklopedie: přehled jednotek, staveb, výzkumu, rodů, polí, pravidel a kláves.
// Čte jen herní data, ne stav hry – jde tedy otevřít i z hlavního menu.
import { MARVEL_REPAIR } from '../game/rules.ts'
import {
  BRANCHES, BRANCH_IDS, branchOf, CLEAR, BUILDINGS, BUILDING_IDS, ERAS, GOLDEN_TURNS, IMPROVEMENTS, NATION_BUILDING, NATIONS, PERSONAS, PLAYABLE, PROMOS, PROMO_IDS, RESOURCES, ROAD, TECHS, TECH_IDS,
  TERRAIN, TRADITIONS, TRADITION_IDS, TUNE, UNITS, UNIT_IDS, XP_LEVELS, traditionCost, unitFor,
  type BuildingId, type ImprovementId, type NationId, type ResourceId, type TechId, type TerrainId, type UnitDef, type UnitId, PROJECTS, OAK, SUNFLOWER, acornWord } from '../game/data.ts'
import { GARRISON_SHARE, REPAIR_COST, BORDER_BASE, BORDER_STEP, POP_CAP, WALL_HP, WALL_MELEE, WALL_RANGED, CONQUEST_TURNS, RAM_BONUS, RAM_COVER, SIEGE_UNITS, SIEGE_VS_CITY, SIEGE_VS_UNIT, UNITS_PER_SOURCE, WONDER_TURNS, KIN_RULES, SEASON, SEASON_NAMES, SEASON_TEXT, COUNTER, kinSeasons, type Season, ATT, DIPLO_TECH, EMBASSY_ATT, EMBASSY_COST, EMBASSY_EXPEL, EMBASSY_MIN, OPEN_AT, OPEN_TURNS, embassyWord } from '../game/rules.ts'
import { GIFT, GIFT_ATT } from '../game/diplo.ts'
import { ALLY, FOE_TURNS, FRIEND, KEEP_RANGE, LORD_LEVEL, REVOLT_TURNS, STATE_BONUS, STATE_FROM, STATE_MAX } from '../game/states.ts'
import { SQUIRREL, SWAN, MARVEL, MARVEL_IDS, LAIR, DIFFICULTY, type Difficulty } from '../game/data.ts'

const LEVELS = Object.keys(DIFFICULTY) as Difficulty[]
import { guidePages } from './help.ts'
import { CITY_WORD, kinUnitName, kinWay, WORLD_DESC } from '../game/world.ts'
import { unitIconUrl } from '../view/nationArt.ts'
import { esc, goldIcon, ic, roleRow, tip, UI, portraitUrl } from './hud.ts'

export type PediaTab = 'guide' | 'units' | 'buildings' | 'techs' | 'nations' | 'land' | 'economy' | 'war' | 'diplo' | 'world' | 'keys'
export const PEDIA_TABS: [PediaTab, string][] = [
  ['guide', 'Jak hrát'], ['units', 'Jednotky'], ['buildings', 'Stavby'], ['techs', 'Výzkum'], ['nations', 'Rody'], ['land', 'Pole a suroviny'], ['economy', 'Sídla'], ['war', 'Boj'], ['diplo', 'Diplomacie'], ['world', 'Svět'], ['keys', 'Klávesy'],
]
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
/** Encyklopedie ukazuje jednotky jednoho rodu: zvláštní jednotky ostatních rodů se vynechají. */
/** Jednotky, které rod opravdu staví: bez cizích rodových a bez běžné, kterou mu nahrazuje vlastní rodová. */
const shown = (id: UnitId, nation: NationId) => (!UNITS[id].nation || UNITS[id].nation === nation) && unitFor(nation, id) === id

/** Odkaz na jiné heslo encyklopedie. */
const link = (tab: PediaTab, id: string, text: string) => `<a class="pl" data-a="pedia" data-v="${tab}:${id}">${esc(text)}</a>`
const techLink = (t: TechId) => link('techs', t, TECHS[t].name)
const unitLink = (u: UnitId) => link('units', u, UNITS[u].name)
const buildingLink = (b: BuildingId) => link('buildings', b, BUILDINGS[b].name)
const list = (a: string[], last = ' a ') => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')}${last}${a[a.length - 1]}`)
const pct = (m: number) => `${Math.round(Math.abs(m - 1) * 100)} %`
const num = (n: number) => String(n).replace('.', ',')
const stat = (icon: string, value: string | number, label: string) => `<span class="ps"${tip(label)}>${ic(icon, 's')}${value}</span>`
const fact = (label: string, html: string) => `<span><i>${esc(label)}</i> ${html}</span>`
const entry = (tab: PediaTab, id: string, img: string, name: string, stats: string, desc: string, facts: string[]) => `
  <div class="pe" id="pd-${tab}-${id}">${img}<div><div class="ph"><b>${esc(name)}</b>${stats}</div><p>${desc}</p>${facts.length ? `<div class="pf">${facts.join('')}</div>` : ''}</div></div>`
const yields = (o: { food: number; prod: number; gold: number }) => {
  const a = [o.food ? `${ic('food', 's')}${o.food}` : '', o.prod ? `${ic('prod', 's')}${o.prod}` : '', o.gold ? `${ic('gold', 's')}${o.gold}` : ''].filter(Boolean)
  return a.length ? `<span class="ps">${a.join(' ')}</span>` : '–'
}

// ---------------------------------------------------------------- jednotky

const UNIT_GROUPS: [string, string, (d: UnitDef) => boolean][] = [
  ['Civilní jednotky', 'Civilní jednotky', d => !!d.civilian],
  ['Plavidla', 'Plavidla', d => !!d.naval],
  ['Dobývací stroje', 'Dobývací stroje', d => !!d.siege],
  ['Rychlí útočníci', 'Rychlí útočníci', d => !!d.mounted],
  ['Střelci', 'Střelci', d => !!d.ranged],
  ['Pěchota a průzkum', 'Pěchota a průzkum', () => true],
]

/** Jak téže jednotce říkají ostatní rody: hráč vidí na mapě cizí jednotky pod jejich jmény. */
function kinNames(id: UnitId): string {
  const by = new Map<string, string[]>()
  for (const n of PLAYABLE) {
    const name = kinUnitName(n, id)
    if (name !== UNITS[id].name) by.set(name, [...(by.get(name) ?? []), NATIONS[n].name])
  }
  return [...by].map(([name, who]) => `${name} (${who.join(', ')})`).join(', ')
}

function unitEntry(id: UnitId, nation: NationId): string {
  const d = UNITS[id]
  const stats = [
    stat('prod', d.cost, 'Cena ve výrobě'),
    d.str ? stat('str', d.str, 'Síla v boji zblízka a při obraně') : '',
    d.ranged ? stat('rng', `${d.ranged} na ${d.range} pole`, 'Síla střelby a dostřel') : '',
    stat('move', d.move, 'Pohyb: kolik polí ujde za tah'),
  ].join('')
  const facts: string[] = []
  if (d.nation) facts.push(fact('Jen', link('nations', d.nation, NATIONS[d.nation].name)))
  facts.push(fact('Technologie', d.tech ? techLink(d.tech) : 'žádná, jde stavět od začátku'))
  if (d.needs) facts.push(fact('Surovina', esc(`${RESOURCES[d.needs].name} (jeden zdroj uživí ${UNITS_PER_SOURCE} jednotky)`)))
  if (d.sight) facts.push(fact('Rozhled', esc(`${d.sight} pole místo obvyklých 2`)))
  const up = [...new Set((d.upgrade ?? []).map(o => unitFor(nation, o)))].filter(o => shown(o, nation))
  if (up.length) facts.push(fact('Přezbrojení na', list(up.map(unitLink), ' nebo ')))
  const from = UNIT_IDS.filter(o => UNITS[o].upgrade?.some(t => unitFor(nation, t) === id) && shown(o, nation))
  if (from.length) facts.push(fact('Vzniká přezbrojením z', list(from.map(unitLink))))
  const variants = UNIT_IDS.filter(o => UNITS[o].replaces === id && shown(o, nation))
  if (variants.length) facts.push(fact('Obdoba rodu', list(variants.map(o => `${unitLink(o)} (${esc(NATIONS[UNITS[o].nation!].name)})`))))
  // Jednotky jednoho rodu se jinde nejmenují: staví je jen on. Jména jsou vlastní, slovník světa je nesmí přepsat.
  const other = !d.nation ? kinNames(id) : ''
  if (other) facts.push(fact('U jiných rodů', other))
  return entry('units', id, `<img class="pi" src="${unitIconUrl(id, d.nation ?? nation)}" alt="">`, d.name, stats, roleRow(id, d.nation ?? nation, false, true) + esc(d.desc), facts)
}

function unitsTab(nation: NationId): string {
  const left = new Set(UNIT_IDS)
  let out = `<p class="plead">${esc('Cena se platí výrobou města, za žaludy lze rozestavěnou jednotku dokoupit. Jednotky s označením rodu jsou unikátní: staví je jen ten rod.')} ${esc(`Každý rod má jednotky ve své podobě a říká jim po svém; tady jsou tak, jak je má rod zvolený nahoře, včetně jeho vlastní jednotky (zvláštní jednotky ostatních rodů najdete po přepnutí rodu), a u každé je, jak jí říkají jinde. Čísla jsou základní: medvědí vojsko stojí o ${pct(KIN_RULES.bearCost)} víc a je o ${pct(KIN_RULES.bearStr)} silnější, křeččí je o ${pct(KIN_RULES.hoardWeak)} slabší a soví o ${pct(KIN_RULES.owlMelee)} slabší zblízka.`)}</p>`
  for (const [, title, test] of UNIT_GROUPS) {
    const all = [...left].filter(id => test(UNITS[id]))
    for (const id of all) left.delete(id)
    const ids = all.filter(id => shown(id, nation))
    // Unikátní jednotka na místě té, kterou nahrazuje.
    ids.sort((a, b) => ids.indexOf(UNITS[a].replaces ?? a) - ids.indexOf(UNITS[b].replaces ?? b) || (UNITS[a].replaces ? 1 : 0) - (UNITS[b].replaces ? 1 : 0))
    if (ids.length) out += `<h4>${title}</h4><div class="pgrid">${ids.map(id => unitEntry(id, nation)).join('')}</div>`
  }
  return out
}

// ---------------------------------------------------------------- stavby

function buildingsTab(): string {
  const cards = BUILDING_IDS.map(id => {
    const d = BUILDINGS[id]
    const stats = id === 'oak' ? stat('sci', OAK.cost, 'Cena ve vědě (v běžné hře)') + stat('gold', `−${OAK.fee}`, 'Poplatek: žaludy za každý tah, kdy projekt běží')
      : stat('prod', d.cost, 'Cena ve výrobě') + (d.maint ? stat('gold', `−${d.maint}`, 'Údržba: žaludy za tah') : '')
    return entry('buildings', id, `<img class="pi" src="${UI}b_${id}.png" alt="">`, d.name, stats, esc(d.desc), [fact('Technologie', d.tech ? techLink(d.tech) : 'žádná, jde stavět od začátku'), ...(d.upgrades ? [fact('Přestavba stavby', `${buildingLink(d.upgrades)} – jde postavit jen v sídle, kde tato stavba stojí; její účinek zůstává a sídlo ukazuje jen vyšší stupeň`)] : [])])
  })
  // Rodové stavby: každý rod staví jednu běžnou stavbu ve vlastní, lepší podobě.
  const own = PLAYABLE.filter(n => NATION_BUILDING[n]).map(n => {
    const nb = NATION_BUILDING[n]!, d = BUILDINGS[nb.base]
    return entry('buildings', `n_${n}`, `<img class="pi" src="${UI}b_n_${n}.png" style="border-color:${NATIONS[n].css}" alt="">`, nb.name, stat('prod', d.cost, 'Cena ve výrobě') + (d.maint ? stat('gold', `−${d.maint}`, 'Údržba: žaludy za tah') : ''), esc(nb.desc),
      [fact('Rod', link('nations', n, NATIONS[n].name)), fact('Místo stavby', buildingLink(nb.base)), fact('Technologie', d.tech ? techLink(d.tech) : 'žádná, jde stavět od začátku')])
  })
  return `<p class="plead">${esc('Každou stavbu může mít město jen jednou. Údržba se platí ze společné pokladny každý tah. Některé pozdní stavby jsou přestavby: postaví se jen tam, kde stojí nižší stavba téže řady, stojí zhruba polovinu a účinek nižší stavby k nim patří dál.')}</p><div class="pgrid">${cards.join('')}</div>
    <h4>Stavby rodů</h4><p class="plead">${esc('Každý rod staví jednu běžnou stavbu ve vlastní podobě: stojí stejně, ale dává něco navíc. Dobyté město ji promění ve stavbu nového pána.')}</p><div class="pgrid">${own.join('')}</div>`
}

// ---------------------------------------------------------------- výzkum

/** Obrázek k technologii: to hlavní, co odemyká (jednotka, stavba, nebo vylepšení pole). */
export function techArtUrl(id: TechId, nation: NationId): string {
  if (id === 'irrigation') return `${UI}r_wheat.png`
  if (id === 'empire') return `${UI}ic_${goldIcon()}.png`
  const unit = UNIT_IDS.find(u => UNITS[u].tech === id && !UNITS[u].replaces)
  if (unit) return unitIconUrl(unitFor(nation, unit), nation)
  const b = BUILDING_IDS.find(o => BUILDINGS[o].tech === id)
  if (b) return `${UI}b_${b}.png`
  const imp = (Object.keys(IMPROVEMENTS) as ImprovementId[]).find(i => IMPROVEMENTS[i].tech === id)
  return imp ? `${UI}i_${imp}.png` : ''
}

function techEntry(id: TechId, nation: NationId): string {
  const d = TECHS[id]
  const facts: string[] = []
  facts.push(fact('Vyžaduje', d.req.length ? list(d.req.map(techLink)) : 'nic, jde zkoumat od začátku'))
  const units = UNIT_IDS.filter(u => UNITS[u].tech === id && shown(u, nation))
  if (units.length) facts.push(fact('Jednotky', list(units.map(unitLink))))
  const builds = BUILDING_IDS.filter(b => BUILDINGS[b].tech === id)
  if (builds.length) facts.push(fact('Stavby', list(builds.map(buildingLink))))
  const imps = (Object.keys(IMPROVEMENTS) as ImprovementId[]).filter(i => IMPROVEMENTS[i].tech === id).map(i => esc(IMPROVEMENTS[i].name))
  if (ROAD.tech === id) imps.push(esc(ROAD.name))
  if (imps.length) facts.push(fact('Vylepšení polí', list(imps)))
  const projects = Object.values(PROJECTS).filter(pr => pr.tech === id).map(pr => esc(`${pr.name} (${pr.desc})`))
  if (projects.length) facts.push(fact('Projekty měst', list(projects)))
  const next = TECH_IDS.filter(t => TECHS[t].req.includes(id))
  if (next.length) facts.push(fact('Vede k', list(next.map(techLink))))
  return entry('techs', id, `<img class="pi" src="${techArtUrl(id, nation)}" alt="">`, d.name, stat('sci', d.cost, 'Cena ve vědě'), esc(d.unlocks), facts)
}

function techsTab(nation: NationId): string {
  const tiers = [...new Set(TECH_IDS.map(t => TECHS[t].tier))].sort((a, b) => a - b)
  let out = `<p class="plead">${esc(`Technologie se zkoumá, jakmile znáte všechny, které vyžaduje. Počet objevených technologií vás posouvá věky: ${ERAS.slice(1).map(e => `${e.name} při ${e.techs}`).join(', ')}. Kdo do věku vstoupí první, získá na ${GOLDEN_TURNS} tahů zlatý věk.`)}</p>`
  for (const tier of tiers) {
    const ids = TECH_IDS.filter(t => TECHS[t].tier === tier).sort((a, b) => TECHS[a].row - TECHS[b].row)
    out += `<h4>${tier}. stupeň</h4><div class="pgrid">${ids.map(t => techEntry(t, nation)).join('')}</div>`
  }
  return out
}

// ---------------------------------------------------------------- rody

function nationsTab(): string {
  const cards = PLAYABLE.map(id => {
    const n = NATIONS[id]
    const p = PERSONAS[n.persona]
    const way = kinWay(id), year = kinSeasons(id), home = CITY_WORD[id]?.[0]
    return entry('nations', id, `<img class="pi big" src="${portraitUrl(id)}" style="border-color:${n.css}" alt="">`, n.name, `<span class="ps">${esc(`${n.leader}, ${n.title}`)}</span>`, esc(n.lore), [
      fact(n.trait, esc(n.traitDesc)),
      ...(way ? [fact(way.name, esc(way.desc))] : []),
      // Slovo pro sídlo je vlastní jméno věci: slovník světa ho nesmí přepsat slovem toho, kdo se dívá.
      ...(home ? [fact('Sídlu říkají', home)] : []),
      // Na kartě rodu se jednotky jmenují tak, jak jim říká on, ne ten, kdo se dívá.
      fact('Jednotka rodu', `${link('units', n.unique, kinUnitName(id, n.unique))}; nestárne – s každým věkem sílí`),
      ...(NATION_BUILDING[id] ? [fact('Stavba rodu', `${link('buildings', `n_${id}`, NATION_BUILDING[id]!.name)} místo stavby ${buildingLink(NATION_BUILDING[id]!.base)}: ${esc(NATION_BUILDING[id]!.desc)}`)] : []),
      ...(year ? [`<div class="pyear"><i>Rok</i>${SEASONS.map(sn => `<span class="${sn}">${ic(sn, 's')}<b>${esc(SEASON_NAMES[sn])}</b> ${esc(year[sn])}</span>`).join('')}</div>`] : []),
      fact('Vede-li ho počítač', esc(`${p.name}. ${p.desc}`)),
    ])
  })
  const lead = `<p class="plead">${esc(`${WORLD_DESC} Každý rod má vlastnost, vlastní pravidlo, kterým hraje jinak než ostatní, svou jednotku a stavbu – a každý prožívá rok po svém: u každého rodu je, co pro něj znamená jaro, léto, podzim a zima. Obecná pravidla období jsou v záložce Pravidla.`)}</p>`
  return `${lead}<div class="pgrid wide">${cards.join('')}</div>`
}

// ---------------------------------------------------------------- pole a suroviny

function landTab(nation: NationId): string {
  const def = (n: number) => (n ? `+${Math.round(n * 100)} %` : '–')
  const note: Partial<Record<TerrainId, string>> = {
    ocean: `Jen pro jednotku ${UNITS.trireme.name} a naloděné jednotky (technologie ${TECHS.navigation.name}).`,
    coast: `Pro plavidla a naloděné jednotky (technologie ${TECHS.sailing.name}). Bobři a vydry tu plavou a sovy létají bez voru. V zimě je tu led: pozemní jednotky po něm chodí jako po souši (bez Vorařství, bez obranné výhody; dobývací stroje na něj nesmějí) a plavidla v něm stojí.`,
    hills: 'Krok sem stojí 2 body pohybu.',
    mountain: 'Neprostupné.',
    desert: `Sama nedá nic. U řeky a na obilí unese záhon, všude ${IMPROVEMENTS.sunflower.name.toLowerCase()} (${TECHS.irrigation.name}).`,
  }
  const terrain = (Object.keys(TERRAIN) as TerrainId[]).map(id => {
    const t = TERRAIN[id]
    return `<tr><td><b>${esc(t.name)}</b></td><td>${yields(t)}</td><td>${def(t.defense)}</td><td>${esc(note[id] ?? '')}</td></tr>`
  }).join('')
  const resources = (Object.keys(RESOURCES) as ResourceId[]).map(id => {
    const r = RESOURCES[id]
    const notes = [
      r.improvement ? `Vylepšuje ji ${IMPROVEMENTS[r.improvement].name.toLowerCase()}.` : 'Nevylepšuje se.',
      r.strategic ? `Strategická: s vylepšením uživí ${UNITS_PER_SOURCE} jednotky (${list(UNIT_IDS.filter(u => UNITS[u].needs === id && shown(u, nation)).map(u => UNITS[u].name.toLowerCase()))}).` : '',
    ].filter(Boolean).join(' ')
    return `<tr><td><img class="ri" src="${UI}r_${id}.png" alt=""><b>${esc(r.name)}</b></td><td>${yields(r)}</td><td>${esc(notes)}${r.tech ? ` Na mapě ji odhalí ${techLink(r.tech)}.` : ''}</td></tr>`
  }).join('')
  const imps = (Object.keys(IMPROVEMENTS) as ImprovementId[]).map(id => {
    const m = IMPROVEMENTS[id]
    return `<tr><td><img class="ri" src="${UI}i_${id}.png" alt=""><b>${esc(m.name)}</b></td><td>${id === 'sunflower' ? `<span class="ps">${esc('léto')} ${ic('food', 's')}${SUNFLOWER.summerFood} · ${esc('podzim')} ${ic('prod', 's')}${SUNFLOWER.autumnProd} ${ic('gold', 's')}${SUNFLOWER.harvestGold}</span>` : yields(m)}</td><td>${esc(`${m.turns} ${m.turns < 5 ? 'tahy' : 'tahů'}`)}</td><td>${techLink(m.tech)}</td></tr>`
  }).join('')
  return `
    <h4>Jak pole fungují</h4><p>${esc('Louky dávají jídlo, pláně jídlo i výrobu, pahorkatina výrobu, les výrobu. Na poli stojí vždy jen jedno vylepšení a na rovině si vybíráte: záhon (jídlo), nebo trhová ves (žaludy). Na pahorkatině se hrabou lomy, v lese stojí dřevárny – nebo les vymýtíte za jednorázovou výrobu pro město. Kozli a zvěř chtějí ohradu, ryby loviště (staví ho nalodění hrabáči). Stružky přidají jídlo jen záhonům u řeky, dřevárna u řeky dává výrobu navíc. Poušť sama nedá nic, ale se Stružkami na ní vyroste slunečnicové pole: v létě dává 6 jídla, na podzim 2 výroby a 1 žalud, na jaře a v zimě nic; obyvatelé na ně v létě přejdou sami. Přestavba na jiné vylepšení trvá o 2 tahy déle. Rozpracovaná práce na poli zůstane, i když hrabáči odejdou. Kozly a křemen je nutné vylepšit, aby šlo stavět rychlé útočníky a těžkou pěchotu.')}</p>
    <h4>Strategické suroviny</h4><p>${esc('Obilí, zvěř, ryby, kámen a doubrava zvyšují výnos pole. Kozli a křemen jsou strategické: teprve s ohradou (kozli) či lomem (křemen) na vašem území jdou stavět rychlí útočníci a těžká pěchota, a každý takový zdroj uživí jen 2 jednotky. Kdo chce víc rychlých útočníků či těžké pěchoty, potřebuje víc ložisek nebo surovinu dokoupit; přijdete-li o zdroj, hotové jednotky vám zůstanou, ale nové nepostavíte. Křemen se na mapě objeví až po objevu Bodců. Stav obou surovin ukazují ikony v horní liště, všechny suroviny na vašem území najdete v Přehledu (L). Chybějící surovinu lze koupit v Diplomacii.')}</p>
    <h4>Krajina</h4>
    <table class="scores ptab"><tr><th>Pole</th><th>Výnos</th><th>Obrana</th><th></th></tr>${terrain}
      <tr><td><b>Les</b></td><td><span class="ps">${ic('prod', 's')}+1</span></td><td>+25 %</td><td>${esc('Roste na loukách, pláních i pahorkatině. Jídlo pole sníží nejvýš na 1, krok sem stojí 2 body pohybu.')}</td></tr>
      <tr><td><b>Řeka</b></td><td><span class="ps">${ic('gold', 's')}+1</span></td><td>–</td><td>${esc('Teče po hranách polí. Přechod stojí bod pohybu navíc a útok zblízka přes řeku je o 20 % slabší; stezka na obou březích je lávkou až s Tesařstvím. Spojuje s hlavním městem jako stezka sídla na svých březích i hned vedle nich. Sídlo u řeky má sladkou vodu: bez strouhy roste do 8 obyvatel místo 6 a smí postavit Vodní mlýnek.')} ${esc(`Na jaře je rozvodněná a brod stojí o ${SEASON.flood} bod pohybu víc, v zimě zamrzne: přejde se bez zdržení a útok přes ni slabší není.`)}</td></tr>
    </table>
    <h4>Suroviny</h4>
    <table class="scores ptab"><tr><th>Surovina</th><th>Výnos</th><th></th></tr>${resources}</table>
    <h4>Vylepšení polí</h4>
    <p>${esc('Staví je hrabáči na vlastním území. Na poli stojí jen jedno; na rovině se volí mezi záhonem a trhovou vsí. Výnos se přičítá k výnosu pole a suroviny. Záhon u řeky dává se Stružkami +1 jídlo navíc, dřevárna u řeky +1 výrobu, trhová ves ve městě spojeném s hlavním městem +1 žalud (s Výměnným obchodem). Přestavba na jiné vylepšení trvá o 2 tahy déle; vypleněné vylepšení nefunguje, dokud ho hrabáči za polovinu doby neopraví.')}</p>
    <p>${esc(`Roční období: ${IMPROVEMENTS.farm.name.toLowerCase()} dává na podzim +${SEASON.harvest} jídlo a v zimě −${SEASON.winterFarm}. V zimě navíc leží sníh: úrodná země mimo les a záhony (pole se 2 a více jídla) dává −${SEASON.winterSnow} jídlo, všem rodům stejně. Bobří ${IMPROVEMENTS.farm.name.toLowerCase()} u řeky je hráz: +${KIN_RULES.damFood} jídlo a v zimě o nic nepřijde; křeččí pole nepřijdou v zimě o nic a nejdou vyplenit.`)}</p>
    <p>${esc(`${IMPROVEMENTS.sunflower.name} roste jen na poušti a rodí jen půl roku: v létě dává ${SUNFLOWER.summerFood} jídla (semínka), na podzim ${SUNFLOWER.autumnProd} výroby (olej) a místo jídla ze sklizně ${SUNFLOWER.harvestGold} ${acornWord(SUNFLOWER.harvestGold)}; na jaře a v zimě nic. Obyvatelé sídla na ně v létě sami přejdou a po podzimu se vrátí jinam. ${BUILDINGS.dryer.name} na ně nepůsobí. Na poušti u řeky nebo na obilí si vybíráte mezi nimi a záhonem.`)}</p>
    <table class="scores ptab"><tr><th>Vylepšení</th><th>Výnos</th><th>Práce</th><th>Technologie</th></tr>${imps}
      <tr><td><b>${esc(ROAD.name)}</b></td><td>–</td><td>${esc(`${ROAD.turns} tahy, v lese a pahorkatině ${ROAD.rough}`)}</td><td>${techLink(ROAD.tech)}</td></tr>
      <tr><td><b>${esc(CLEAR.name)}</b></td><td>${esc(`jednorázově +${CLEAR.prod} výroby`)}</td><td>${esc(`${CLEAR.turns} tahy`)}</td><td>${techLink(CLEAR.tech)}</td></tr>
    </table>
    <p>${esc('Krok ze stezky na stezku stojí půl bodu pohybu; města se počítají jako stezka.')}</p>`
}

// ---------------------------------------------------------------- diplomacie

/** Diplomacie: co jde s jiným rodem sjednat, co to stojí a co si o vás rody pamatují. Čísla se berou z pravidel. */
function diploTab(): string {
  const w = embassyWord()
  const neg = (n: number) => `−${Math.abs(n)}`
  const pic = (id: string) => `<img class="pi" src="${UI}dp_${id}.png" alt="">`
  const d = (id: string, name: string, stats: string, desc: string, facts: string[]) => entry('diplo', id, pic(id), name, stats, esc(desc), facts)
  const f = (label: string, text: string) => fact(label, esc(text))
  const turns = (n: number) => stat('turn', n, 'Na kolik tahů')
  return `
    <p class="plead">${esc('S každým rodem, kterého potkáte, máte vztah od −100 do +100. Ukazuje ho okno Diplomacie; rozhoduje o tom, co vám rod dovolí a jak snadno vás napadne. Stejně se k sobě chovají i počítače.')}</p>
    <h4>Vztah</h4>
    <table class="scores ptab">
      <tr><td><b>${esc('+40 a víc')}</b></td><td>${esc('Přátelský. Počítač přítele sám nenapadne.')}</td></tr>
      <tr><td><b>${esc(`+${OPEN_AT} až +39`)}</b></td><td>${esc(`Vstřícný. Otevře hranice; od +20 přijme spojenectví proti třetímu rodu.`)}</td></tr>
      <tr><td><b>${esc(`${neg(EMBASSY_MIN)} až +${OPEN_AT - 1}`)}</b></td><td>${esc(`Neutrální. Od 0 přijme výměnu pohledu; ${w.acc} sjedná až do vztahu ${neg(EMBASSY_MIN)}.`)}</td></tr>
      <tr><td><b>${esc(`${neg(EMBASSY_MIN - 1)} až ${neg(EMBASSY_EXPEL + 1)}`)}</b></td><td>${esc(`Chladný. ${w.acc[0].toUpperCase()}${w.acc.slice(1)} už nesjedná; od ${neg(ATT.rally)} se proti vám spojí s kýmkoli, ke komu je aspoň neutrální.`)}</td></tr>
      <tr><td><b>${esc(`${neg(EMBASSY_EXPEL)} a méně`)}</b></td><td>${esc('Nepřátelský. Počítač značku zruší a do války s vámi jde spíš a dřív.')}</td></tr></table>
    <p>${esc(`Vztah se časem vrací k výchozí hodnotě podle povahy rodu: výbojné rody začínají nedůvěřivě (−10), mírumilovné vstřícněji (+5). Výbojné povahy si z každého zlepšení vezmou jen tři čtvrtiny.`)}</p>
    <h4>${esc('Co jde sjednat')}</h4>
    <div class="pgrid wide">
      ${d('view', 'Výměna pohledu', '', 'Oba rody uvidí polohu měst toho druhého a okolí do 6 polí. Jde sjednat hned při prvním setkání.', [f('Podmínka', 'vztah 0 a lepší'), f('Cena', 'nic')])}
      ${d('mark', w.nom, stat('gold', EMBASSY_COST, 'Cena pro každou stranu v žaludech'), `Ukáže hlavní město druhého rodu a jeho vztahy k ostatním. Bez ní nejde sjednat otevřené hranice ani spojenectví. Dokud stojí, ustálí se vztah o ${ATT.bond} výš. Válka ji zavře, vy ji můžete zrušit kdykoli (vztah −10).`, [fact('Technologie', techLink(DIPLO_TECH.embassy)), f('Podmínka', `vztah ${neg(EMBASSY_MIN)} a lepší`), f('Vztah', `+${EMBASSY_ATT}`), f('Počítač ji zruší', `při vztahu ${neg(EMBASSY_EXPEL)} a horším`)])}
      ${d('borders', 'Otevřené hranice', turns(OPEN_TURNS), `Vojsko obou rodů smí na území toho druhého. Bez smlouvy tam v míru projdou jen civilní jednotky a zvědové; kdo na cizím území zůstane po konci smlouvy, na začátku tahu z něj odejde. Se značkou ustálí vztah o dalších ${Math.round(ATT.bond / 2)} výš.`, [fact('Technologie', techLink(DIPLO_TECH.treaty)), f('Podmínka', `${w.nom.toLowerCase()} a vztah +${OPEN_AT}`), f('Žádost', `vyhověná +${ATT.openAsk}, odmítnutá ${neg(ATT.openRefuse)}`)])}
      ${d('ally', 'Spojenectví', turns(25), `Spojenectví je vždy proti třetímu rodu: spojenec mu vyhlásí válku. Spojenec vás po dobu smlouvy nenapadne, hranice jsou otevřené a vidíte navzájem, co vidí vaše jednotky a města. Proti rodu, který sám nenávidí (vztah ${neg(ATT.rally)} a horší), se spojí i ten, kdo je k vám jen neutrální.`, [fact('Technologie', techLink(DIPLO_TECH.treaty)), f('Podmínka', `${w.nom.toLowerCase()} a vztah +20`), f('Vztah', '+10')])}
      ${d('gift', 'Dar', stat('gold', GIFT, 'Cena v žaludech'), 'Nejrychlejší cesta, jak vztah zlepšit. Počítač dává dary sám, když si chce koupit klid na stavbu Starého dubu.', [f('Vztah', `+${GIFT_ATT}`)])}
      ${d('trade', 'Obchod se surovinami', '', 'Kozly a křemen lze prodávat a kupovat za žaludy za tah. Koupená surovina uživí jednotky stejně jako vlastní ložisko. Přiveze je i obchodní stezka do cizího sídla, na jehož území leží. Obchod i obchodní stezky mezi rody vztah zlepšují a válku oddalují; válka obchod ukončí.', [])}
    </div>
    <h4>${esc('Válka a mír')}</h4>
    <div class="pgrid wide">
      ${d('war', 'Válka', '', `Vyhlašuje se v okně Diplomacie, nebo útokem na rod, se kterým máte mír – hra se nejdřív zeptá a ukáže, co to s kým udělá. Dokud válka trvá, křivda se nepromlčí: vztah se začne vracet až po míru.`, [f('Napadený', String(ATT.war).replace('-', '−')), f('Jeho přátelé', String(ATT.friendWar).replace('-', '−'))])}
      ${d('peace', 'Mír', turns(12), 'Mír se nabízí v okně Diplomacie. Počítač ho přijme, když je slabší nebo válka trvá dlouho; odmítne, dokud úspěšně obléhá. Po míru si rody stanovenou dobu válku znovu nevyhlásí, leda věrolomně.', [f('Vztah', `+${ATT.peace}`)])}
      ${d('fame', 'Pověst a paměť', '', `Válku si nepamatuje jen napadený. Každý rod, který vás oba zná a napadeného nemá v nenávisti, si o vás zhorší mínění; kdo s napadeným sám válčí, vás naopak přivítá. Za dobyté sídlo si připíše křivdu bývalý majitel i ostatní. Bublina u srdce v Diplomacii vypíše, co si o vás rod naposled zapamatoval.`, [f('Válečná pověst', neg(ATT.warmonger)), f('Společný nepřítel', `+${ATT.foeOfFoe}`), f('Dobyté sídlo', `${neg(ATT.capture)} majiteli, ${neg(Math.round(ATT.capture / 3))} ostatním`)])}
      ${d('betray', 'Věrolomnost', '', 'Válka vyhlášená přes čerstvý mír, spojenectví nebo otevřené hranice. Počítá se navíc k běžnému postihu za válku a pamatují si ji všichni, kdo vás znají.', [f('Napadený', neg(ATT.betray)), f('Všichni ostatní', neg(ATT.betray / 2))])}
    </div>
    <h4>${esc('Co vztah kazí a zlepšuje')}</h4><ul>
      <li>${esc(`Zlepšuje: dary, obchod, obchodní stezky, mír, společný boj, ${w.nom.toLowerCase()} a otevřené hranice.`)}</li>
      <li>${esc(`Kazí: vyhlášení války, válka s jeho přítelem, sídlo založené do ${ATT.settleDist} polí od jeho (${String(ATT.settle).replace('-', '−')}) a vojsko u jeho hranic (${String(ATT.border).replace('-', '−')} za tah, stojí-li tam aspoň ${ATT.borderUnits} jednotky).`)}</li>
      <li>${esc('Kdo sází Starý dub, s tím se počítá jinak: dokud strom roste, soupeři na dosah mu mohou vyhlásit válku i bez jiného důvodu. Spojenec to neudělá nikdy, příteli jen ochladne vztah.')}</li></ul>
    <p class="plead">${esc('Svobodné kmeny mají vlastní pravidla náklonnosti; popisuje je záložka ')}${link('world', '', 'Svět')}.</p>`
}

// ---------------------------------------------------------------- pravidla

// ---------------------------------------------------------------- jak hrát

/** Návod pro začátek: stránky průvodce pod sebou a ovládání. Podrobná pravidla jsou v dalších záložkách. */
function guideTab(nation: NationId): string {
  return `
    <p class="plead">${esc('Krátký návod na první partii. Podrobná pravidla najdete v dalších záložkách: Sídla, Boj, Diplomacie a Svět; všechny zkratky v záložce Klávesy.')}</p>
    ${guidePages(nation).map(([title, pics, text]) => `<h4>${esc(title)}</h4><div class="guide inpedia"><div class="pics">${pics}</div><div class="txt">${text}</div></div>`).join('')}
    <h4>Ovládání</h4><ul>
      <li>${esc('Levé tlačítko: výběr jednotky či města. S vybranou jednotkou kliknutí na pole = pohyb (i na více tahů, jednotka pak chodí sama), na červený rámeček = útok, na oranžový = dojít k nepříteli a hned zaútočit.')}</li>
      <li>${esc('Shift + klik: přidá jednotce na cestě další průjezdní bod (fronta rozkazů, nejvýš 6). Pravé tlačítko: pošle jednotku i na pole s vlastní jednotkou či městem.')}</li>
      <li>${esc('Prohození: pravé tlačítko (nebo Shift + klik) na sousední vlastní jednotku stejného druhu si s ní vymění místo, mají-li obě ještě pohyb. Kurzor nad ní ukáže dvě šipky.')}</li>
      <li>${esc('Na tabletu: klepnutí vybírá; rozkaz vybrané jednotce první klepnutí jen ukáže (cesta, odhad boje) a druhé na stejné pole provede. Dlouhý stisk nahrazuje pravé tlačítko, dva prsty přibližují mapu.')}</li>
      <li>${esc('Najetím myši na kteroukoli ikonu, tlačítko, stavbu nebo technologii zobrazíte nápovědu.')}</li>
      <li>${esc('Tažení myší nebo WASD / šipky: posun mapy. Kolečko nebo + a −: přiblížení.')}</li>
      <li>${esc('Stěhovaví: blikající světlé značky ukazují doporučená místa pro město, kliknutím tam stěhovavé pošlete a po příchodu město sami založí. Po najetí myší na pole uvidíte, jak je pro město dobré.')}</li>
      <li>${esc('I: tipy rádce zapnout / vypnout. Žárovka značí doporučenou volbu – stavbu ve městě, technologii, tradici, místo pro město i pole pro hrabáče.')}</li>
      <li>${esc('L: přehled měst a jednotek – postranní seznam, co se kde staví a co která jednotka dělá.')}</li>
      <li>${esc('Enter: další rozhodnutí nebo konec tahu (Shift+Enter ukončí tah hned). Tab nebo N: další jednotka, Shift + Tab předchozí. T: technologie. M: mise. K: encyklopedie se všemi zkratkami. Esc: zrušit výběr.')}</li>
      <li>${esc('Jednotky: B založit město, F opevnit, G doprovázet civilní jednotku (voják s ní pak chodí sám), Z spát, X přeskočit tah, E automatika (hrabáči vylepšují pole, čenich a plavidla zkoumají mapu).')}</li></ul>`
}

// ---------------------------------------------------------------- sídla a hospodářství

function economyTab(): string {
  return `
    <h4>Města</h4><p>${esc('Obyvatelé obdělávají pole, která město zabralo (nejdál 3 pole od něj), a přinášejí jídlo (růst), výrobu (stavby a jednotky) a žaludy. Každé sídlo má navíc 1 jídlo. Každý obyvatel sní 2 jídla; každí dva obyvatelé dávají 1 vědu. Kultura (totem, svatyně) rozšiřuje hranice pole po poli: první stojí 8 kultury, každé další o 2 víc. Za žaludy lze rozestavěnou položku dokončit ihned. Bojová jednotka a stěhovaví vezmou sídlu při dokončení jednoho obyvatele (ve výrobě značka −1), proto je vyrobí jen sídlo s aspoň 2 obyvateli; hrabáči a krosnář obyvatele neberou. Jednotka rozpuštěná ve vlastním sídle mu obyvatele vrátí, pokud sídlo nestojí na stropu obyvatel. Některé pozdní stavby jsou přestavby nižší stavby téže řady (Vysoká síň nad Síní svitků, Žaludnice nad Trhem pod lípou, Zpěvná mýtina nad Svatyní, Zimní spíž nad Zásobárnou, Zbrojná nora nad Cvičištěm, Trnitý val nad Palisádami, Stoka nad Strouhou): postavíte je jen tam, kde nižší stavba stojí, její účinek zůstává a v okně sídla je vidět jen vyšší stupeň.')}</p>
    <p>${esc('Fronta výroby: kliknutí na položku ji zařadí na konec fronty, Shift + klik ji začne stavět hned. Ve frontě lze položky posouvat dopředu (▲) a rušit (✕).')}</p>
    <h4>${esc('Hranice a velikost měst')}</h4>
    <p>${esc(`Město při založení dostane šest sousedních polí. Další zabírá za kulturu po jednom, nejdál 3 pole od sebe: první stojí ${BORDER_BASE} kultury a každé další o ${BORDER_STEP} víc. Samo si bere nejdřív suroviny, pak pole u řeky a výnosná pole; v okně města lze přepnout na ruční výběr. Obdělávat jde každé zabrané pole. Kulturu dává město samo, jeho stavby a +1 za každé 4 obyvatele. Bez strouhy město neporoste přes ${POP_CAP[0]} obyvatel, bez stoky přes ${POP_CAP[1]}.`)}</p>
    <h4>Pokladna</h4><p>${esc('Každá vojenská jednotka nad volný limit (3 + 2 za město) stojí 1 žalud za tah, některé budovy také. Prázdná pokladna brzdí výzkum.')}</p>
    <h4>Kultura, tradice a věky</h4><p>${esc('Kultura měst se sčítá do společné pokladnice rodu. Jakmile jí je dost, vyberete si tradici (klávesa C) – trvalou výhodu pro celý rod. První stojí 30 kultury, každá další víc. Zároveň každé město svou kulturou rozšiřuje hranice.')}</p>
    <p>${esc(`Výzkum vás posouvá věky: ${ERAS.slice(1).map(e => `${e.name} při ${e.techs} technologiích`).join(', ')}. Vstup do věku je milník s odměnou v žaludech a kultuře; rod, který do věku vstoupí první, získá zlatý věk (+1 výroba, žaludy a kultura v každém městě na ${GOLDEN_TURNS} tahů). Každý rod začíná s jednou technologií, kterou si přinesl z domoviny.`)}</p>
    <h4>Tradice</h4>
    <p>${esc(`Kultura měst se sčítá do pokladnice rodu a platí se jí za tradice, trvalé výhody pro celý rod. První stojí ${traditionCost(0)} kultury, druhá ${traditionCost(1)}, třetí ${traditionCost(2)} a každá další víc, takže všechny se za hru stihnout nedají. Tradice jsou ve čtyřech větvích a v každé se postupuje odshora; kdo větev dokončí, získá zlatý věk na ${GOLDEN_TURNS} tahů.`)}</p>
    <table class="scores ptab">${BRANCH_IDS.map(b => `<tr><th colspan="2">${esc(BRANCHES[b].name)}</th></tr>` + branchOf(b).map((id, k) => `<tr><td><b>${k + 1}. ${esc(TRADITIONS[id].name)}</b></td><td>${esc(TRADITIONS[id].desc)}</td></tr>`).join('')).join('')}</table>
    <h4>Heuréky</h4><p>${esc('Skoro každá technologie má úkol – postavit záhon, potkat jiný rod, vypálit brloh. Jeho splnění ji zlevní o 40 %, i když ji už zkoumáte. Úkol najdete ve stromu technologií v bublině nad kartou; splněný má zlatý štítek. Lišta pod stromem ukazuje, jak daleko jsou ve výzkumu rody, které znáte.')}</p>
    <h4>Stezky a řeky</h4><p>${esc('Po objevu Trakaře stavějí hrabáči stezky (2 tahy na pole, v lese a pahorkatině 3; rozkaz Stezka do… postaví celou trasu). Krok ze stezky na stezku stojí půl bodu pohybu, města se počítají jako stezka. Řeky tečou po hranách polí: pole u řeky dává +1 žalud, přechod řeky stojí bod pohybu navíc a útok zblízka přes řeku je o 20 % slabší. Stezka sama řeku nepřeklene; lávka na ní vznikne, až rod, kterému některý břeh patří, objeví Tesařství. Město spojené s hlavním městem stezkou, řekou (břehy téže řeky se spojují samy a připojí se i sídlo nebo stezka hned vedle břehu) nebo přístavištěm na přístaviště má po objevu Výměnného obchodu z každé trhové vsi +1 žalud navíc. Sídlo u řeky má sladkou vodu: bez strouhy roste do 8 obyvatel místo 6 a smí postavit Vodní mlýnek (+1 výroba z každého obdělávaného pole u řeky).')}</p>
    <h4>Obchodní stezky</h4><ul>
      <li>${esc('Po objevu Žaludové měny může město postavit jednotku Krosnář. Vyberte ji a klikněte na cizí město (nebo zvolte město v jejím panelu): krosnář k němu dojde, založí obchodní stezku z města, kde vznikl, a tím zanikne.')}</li>
      <li>${esc('Stezka vynáší žaludy každý tah. Víc dává vzdálenější město, cizí rod a suroviny, které výchozí město nemá. Majitel cizího města dostává podíl, takže mír se vyplácí oběma. S cizím rodem stezce přidá po žaludu pachová značka a otevřené hranice a vztah díky ní pomalu roste; kdo má do cizího sídla vlastní stezku a vyhlásí válku, porušuje smlouvu.')}</li>
      <li>${esc('Stezka do svobodného kmene nosí navíc výchozímu sídlu to, čím kmen je (výrobu, jídlo, vědu nebo kulturu, u kupeckého další žaludy), a dokud běží, přidá každých osm tahů bod vztahu, nejvýš do hranice spojenectví.')}</li>
      <li>${esc('Leží-li na území cizího cílového sídla kozli nebo křemen, stezka je přiveze: uživí dvě jednotky jako vlastní ložisko, dokud běží.')}</li>
      <li>${esc('Rod smí mít dvě stezky a za každou Hospodu u stezky další. Okno Obchod v horní liště ukáže mapku stezek a co která nosí vám a druhé straně; stezky tam lze i zrušit.')}</li>
      <li>${esc('Válka s majitelem cílového města stezku zruší. Nepřítel nebo krysák, který se postaví na její trasu, ji může přepadnout: odnese si kořist a stezka osm tahů nevynáší.')}</li></ul>`
}

// ---------------------------------------------------------------- boj a obléhání

function warTab(nation: NationId): string {
  const walls = BUILDINGS.walls, bastion = BUILDINGS.bastion
  const engines = list(UNIT_IDS.filter(u => UNITS[u].siege && !UNITS[u].engine && shown(u, nation)).map(unitLink))
  return `
    <h4>Boj</h4><ul>
      <li>${esc('Na jednom poli smí stát jedna bojová jednotka, jeden stroj (kláda, posed) a jedna civilní jednotka.')}</li>
      <li>${esc('V boji zblízka utrpí ztráty obě strany, střelci odvetu nedostanou.')}</li>
      <li>${esc('Obránce má v pahorkatině a v lese +25 %, opevněný dalších +25 %. Útok zblízka přes řeku je o 20 % slabší.')}</li>
      <li>${esc('Jednotka, která se celý tah nehýbe, se léčí; nejrychleji ve městě.')}</li>
      <li>${esc('Opevnění (+25 % k obraně) platí hned, jen když jednotka v tahu neútočila a zbyl jí pohyb; jinak až od příštího tahu.')}</li>
      <li>${esc('Útok zblízka stojí tolik pohybu jako vstup na pole cíle; jednotka s plným pohybem smí zaútočit vždy.')}</li>
      <li>${esc('Střelci na dvě pole nevidí přes les, pahorkatinu ani hory. Z pahorkatiny se střílí přes les i přes jiné pahorky, ne však přes zalesněnou pahorkatinu a hory. Jednotky s dostřelem 3 střílejí přes překážky.')}</li>
      <li>${esc('Dobývací stroje nestřílejí v tahu, kdy se přesunuly.')}</li>
      <li>Po objevu technologie ${techLink('tactics')}${esc(': útok zblízka +10 % za každou další vaši jednotku pro boj zblízka u cíle, obránce +10 % za každou svou jednotku vedle sebe.')}</li>
      <li>${esc('Těžká pěchota')} (${list(UNIT_IDS.filter(u => UNITS[u].antiSpear && shown(u, nation)).map(unitLink))}) ${esc(`má +${Math.round(COUNTER * 100)} % proti jednotkám`)} ${list(UNIT_IDS.filter(u => UNITS[u].antiMounted && shown(u, nation)).map(unitLink))}${esc(`, ty zase +50 % proti rychlým útočníkům; rychlí útočníci mají +${Math.round(COUNTER * 100)} % proti střelcům a strojům.`)}</li>
      <li>${esc('Zraněná jednotka ztrácí nejvýš 35 % síly.')}</li>
      <li>${esc('Na území rodu, se kterým válčíte, se jednotky léčí jen o 5 životů za tah.')}</li>
      <li>${esc('Šik a voj: dvě stejné jednotky vedle sebe se spojí v šik (+50 % síly; technologie')} ${techLink('tactics')}), ${esc('tři ve voj (+90 %; technologie')} ${techLink('armory')}${esc('). Životy se zprůměrují a zůstává jich nejvýš 100; žold a suroviny se platí za každou jednotku. Rozdělit jde jen na vlastním území.')}</li>
      <li>${esc('Plavidla se spojují stejně jako pozemní vojsko: dvě stejná ve flotilu')} (${techLink('navigation')}), ${esc('tři ve vorstvo')} (${techLink('shipbuilding')}).</li>
      <li>${esc('Opevněná jednotka má na mapě štít. Opevnit do uzdravení (Shift + F) znamená opevnit se a léčit: jakmile má jednotka zase 100 životů, nebo když se objeví nepřítel na dohled, sama se ozve.')}</li>
      <li>${esc('Zkoumat (E) umí každá bojová jednotka, nejen čenich a plavidla.')}</li>
      <li>${esc('Spící jednotku probudí jen nepřítel, kterého vidíte do dvou polí.')}</li>
      <li>${esc('Plenění: bojová jednotka na poli nepřítele vyřadí vylepšení, napodruhé stezku, a získá žaludy. Vypleněné pole nefunguje, dokud ho hrabáči neopraví.')}</li></ul>
    <h4>${esc('Obléhání měst')}</h4><ul>
      <li>${esc(`Město má ${TUNE.cityHp} životů, jednou za tah střílí na nepřítele do 2 polí (cíl vyberete v otevřeném městě kliknutím, jinak střílí samo na nejslabšího) a každý tah si ${TUNE.cityHeal} životů opraví. Dobudete ho tak, že mu životy srazíte na nulu a vstoupíte jednotkou pro boj zblízka.`)}</li>
      <li>${esc(`Stavby ${walls.name} a ${bastion.name} přidají městu po ${WALL_HP} bodech palisád. Dokud palisády stojí, berou rány místo obránců: od pěchoty jen ${Math.round(WALL_MELEE * 100)} % škody (stojí-li u města ${UNITS.ram.name}, plnou), od střelců ${Math.round(WALL_RANGED * 100)} %, od dobývacích strojů plnou. Co palisády nepoberou, projde na obránce. Palisády se opravují stejně jako obránci, ${TUNE.cityHeal} bodů za tah mimo obležení. Dobytému městu zůstanou palisády tak pobořené, jak jsou, a obráncům čtvrtina životů. Zhruba polovina ostatních staveb se při dobývání poškodí: nefungují, dokud je ve výrobě města neopravíte za ${Math.round(REPAIR_COST * 100)} % ceny.`)}</li>
      <li>${buildingLink('walls')}: ${esc(walls.desc)} ${buildingLink('bastion')}: ${esc(bastion.desc)}</li>
      <li>${esc(`Obklíčení: stojí-li hned u města aspoň ${SIEGE_UNITS} nepřátelské bojové jednotky (stroje se nepočítají), město se neopravuje.`)}</li>
      <li>${engines}${esc(`: proti městům mají ${num(SIEGE_VS_CITY)}násobný účinek, proti jednotkám jen ${num(SIEGE_VS_UNIT)}násobný. Potřebují doprovod.`)}</li>
      <li>${unitLink('ram')}${esc(` a `)}${unitLink('tower')}${esc(`: do boje nejdou a jezdí s pěchotou – smějí stát na jednom poli s bojovou jednotkou, která je kryje. Palisády ani nepřítel na krytý stroj nemíří; padne-li krycí jednotka v boji zblízka, vítěz stroj ukořistí.`)}</li>
      <li>${unitLink('ram')}${esc(`: stojí-li hned u města, má vaše pěchota při útoku na město +${pct(RAM_BONUS)} síly, palisády od ní berou plnou ránu a vaše jednotky hned u města mají +${pct(RAM_COVER)} obrany proti odvetě i střelbě z palisád.`)}</li>
      <li>${unitLink('tower')}${esc(`: jednotka na jejím poli hned u města palisády přeleze – rána jde rovnou na obránce, palisády a trnitý val městu obranu nepřidají a město padne, i když palisády ještě stojí. Proti odvetě se brání o ${pct(RAM_COVER)} lépe.`)}</li>
      <li>${esc(`Posádka: bojová jednotka ve městě přidá městu ${Math.round(GARRISON_SHARE * 100)} % své základní síly. Sama se nebrání a škodu nebere; když město padne, padne s ním.`)}</li>
      <li>${esc('Rozpis obrany ukazuje okno města po najetí na štít.')}</li></ul>
    <h4>Povýšení</h4>
    <p>${esc(`Jednotky sbírají bojem zkušenosti. Při ${list(XP_LEVELS.map(String))} bodech si vyberou jedno povýšení. Totéž povýšení lze vzít nejvýš dvakrát, účinek se pak sečte. Výběr stojí 1 bod pohybu a vyléčí 25 životů:`)}</p>
    <table class="scores ptab">${PROMO_IDS.map(id => `<tr><td><b>${esc(PROMOS[id].name)}</b></td><td>${esc(PROMOS[id].desc)}</td></tr>`).join('')}</table>
    <h4>Přezbrojení a značky na mapě</h4><p>${esc('Výběr povýšení stojí 1 bod pohybu a vyléčí 25 životů; jednotka bez pohybu si ho vybere až v dalším tahu. Jednotky získávají bojem zkušenosti a při 10, 25 a 45 bodech si vyberou povýšení: Výcvik (+15 % síly vždy, při útoku i při napadení), Zocelení (+20 % síly, když je jednotka napadena), Ranhojič (+10 životů každý tah, i po pochodu a boji) nebo Pochodník (+1 pohyb, terén ani brod ji nezdrží). Totéž povýšení lze vzít i podruhé a účinek se sečte; napadená jednotka se dvěma Výcviky a jedním Zocelením se brání silou o 50 % vyšší. Zastaralou jednotku lze na vlastním území za žaludy přezbrojit (klávesa U): rváč → bodlinář → drápník, čenich → běžec, vor → velký vor. Na mapě má jednotka u nohou zlatý šíp za každé povýšení, nad jednotkou čekající na povýšení se pohupuje hvězda a šipka nahoru značí, že ji lze přezbrojit – bílá hned, šedá až na vlastním území nebo s dostatkem žaludů.')}</p>
    <h4>Šik a voj</h4><p>${esc('Plavidla se spojují stejně: dvě ve flotilu (Hvězdná plavba), tři ve vorstvo (Stavba vorů). Dvě stejné jednotky stojící vedle sebe se po objevu Válečného šiku spojí v šik (klávesa J), s Krunýři tři ve voj. Vznikne jedna jednotka na jednom poli se silou +50 %, respektive +90 %; hodí se tam, kde je málo místa, hlavně u palisád. Životů má dál nejvýš 100 – při spojení dostane průměr spojovaných jednotek – a zkušenosti přebírá od zkušenější. Žold a suroviny se platí dál za každou jednotku. Rozdělit ji lze jen na vlastním území. Spojovat se smí pěchota, rychlí útočníci a střelci.')}</p>
    <h4>Plenění</h4><p>${esc('Bojová jednotka na poli rodu, se kterým válčíte, může pole vyplenit (klávesa P): vylepšení, napodruhé i stezka, přestane fungovat, dokud je hrabáči neopraví, a vy získáte žaludy. Vypleněný lom či ohrada nedodává surovinu, vypleněná stezka přeruší spojení měst. Oprava trvá polovinu doby stavby. Plení i krysáci.')}</p>
    <h4>Plavidla a nalodění</h4><p>${esc('Technologie Vorařství dovolí pozemním jednotkám vstoupit na pobřežní vody, Hvězdná plavba i na oceán. Nalodění i vylodění ukončí tah; naloděná jednotka pluje 3 pole za tah (s Hvězdnou plavbou 4), nemůže útočit a brání se silou 4. Pobřežní město staví lehká plavidla (boj zblízka proti plavidlům a vorům) a těžká plavidla (střelba na 2 pole, i na břeh a města) a přístaviště (+1 jídlo z vodních polí, +2 žaludy).')}</p>`
}

// ---------------------------------------------------------------- hra a svět

function worldTab(): string {
  return `
    <h4>Cesty k vítězství</h4><ul>
      <li>${esc(`Dobytí: držte své sídelní město a většinu cizích po ${CONQUEST_TURNS} tahů.`)}</li>
      <li>${buildingLink('oak')}${esc(`: vědecký projekt. Sazenice se sází ve výzkumu na volné pole rodu a roste jeho vědou místo výzkumu (${OAK.cost} vědy a ${OAK.fee} žaludů za tah; v zimě neroste a věda se mění na žaludy). S dospělým dubem střílí `)}${buildingLink('sling')}${esc(` přes celou mapu: odpal stojí ${OAK.shot} žaludů, prak se pak ${OAK.reload} tahů nabíjí. Zásah zničí jednotky, sídlu vezme ${OAK.pop} obyvatel a palisády a kraj na ${OAK.wild} tahů zaroste houštím; sídlo s nejvýš ${OAK.pop} obyvateli zanikne a sídelní město se střelci počítá jako dobyté. ${BUILDINGS.shelter.name} zásah zeslabí: sídlo ztratí jen ${OAK.shelterPop} obyvatele a palisády a nezanikne. Do skóre se počítá každý stupeň vlastního stromu (${OAK.scoreStage} bodů) a každé sídlo srovnané se zemí (${OAK.scoreRaze} bodů). Strom jde pokácet: nepřátelské pěší vojsko, které na něm začne tah, mu vezme stupeň (čenich, rychlí útočníci ani stroje kácet neumějí). Pokácený stupeň bere i vloženou vědu; kdo získá pole pod stromem, získá i strom. Sazenice je tajemství: ví o ní jen spojenec a kdo na ni dohlédne; dospělý dub vidí všichni. Dokud roste, soupeři na dosah, kteří o něm vědí, proti němu vytáhnou do války (lovci stromů i přes smlouvy); vojsko mějte připravené dřív, než ho zasadíte.`)}</li>
      <li>${esc('Skóre: po posledním tahu vyhrává rod s nejvyšším skóre.')}</li></ul>
    <h4>Divy hvozdu</h4>
    <p>${esc(`Šestnáct staveb, z\u00a0nichž každá smí na světě stát jen jednou. Odemyká je výzkum, staví je sídlo jako každou stavbu, ale stojí na vlastním poli jeho území: po zadání stavby vyberete zvýrazněné pole. Každý div má podmínku místa (les, řeka, pahorkatina u\u00a0hor…). Pole s\u00a0divem ani se staveništěm se neobdělává a\u00a0div nahradí vylepšení i\u00a0les, které na něm byly. Koupit za žaludy ho nejde.`)}</p>
    <p>${esc(`Je to závod: kdo dostaví první, má div; ostatním se rozestavěná stavba zruší a\u00a0vložená výroba se jim vrátí v\u00a0žaludech. Div patří tomu, komu patří pole pod ním, takže s\u00a0dobytím sídla nebo posunem hranic přejde k\u00a0novému majiteli. Nepřítel může staveniště rozbořit (polovina vložené výroby propadne) a\u00a0hotový div vyplenit: pak neplatí, dokud ho hrabáči za ${MARVEL_REPAIR}\u00a0tahů neopraví. Vyplení ho i\u00a0dopad obřího žaludu. Za každý div, který rod drží, má ${MARVEL.score}\u00a0bodů do skóre.`)}</p>
    <ul>${MARVEL_IDS.map(id => `<li>${buildingLink(id)}${esc(` (${TECHS[BUILDINGS[id].tech!].name}, ${BUILDINGS[id].cost} výroby): ${BUILDINGS[id].desc}`)}</li>`).join('')}</ul>
    <h4>Roční období</h4>
    <p>${esc(`Rok má ${KIN_RULES.sleepEvery}\u00a0tahů: jaro ${SEASON.spring}, léto ${SEASON.summer}, podzim ${KIN_RULES.sleepEvery - SEASON.winter - SEASON.spring - SEASON.summer} a\u00a0zima ${SEASON.winter}. Hra začíná na jaře a\u00a0první zima přijde ve ${KIN_RULES.sleepEvery}.\u00a0tahu. Které období právě je a\u00a0kolik tahů ještě potrvá, ukazuje horní lišta.`)}</p><ul>
      ${(['spring', 'summer', 'autumn', 'winter'] as Season[]).map(sn => `<li>${ic(sn)} <b>${esc(SEASON_NAMES[sn])}.</b> ${esc(SEASON_TEXT[sn])}</li>`).join('')}
      <li>${esc('Led na pobřežní vodě unese každou pozemní jednotku kromě dobývacích strojů a bojuje se na něm jako na souši; plavidla v něm do jara stojí a zblízka je lze napadnout. Oceán nezamrzá: kdo po něm pluje, smí plout dál a vystoupit na led, ale z ledu ani ze souše se na něj v zimě nenalodí. Kdo stojí na ledu, až roztaje, ocitne se na voru. Dva tahy před zimou začne období na horní liště blikat a tah před ní přijde varování.')}</li></ul>
    <p>${esc('Každý rod prožívá rok jinak:')}</p>
    <table class="scores ptab pyears"><tr><th>Rod</th>${SEASONS.map(sn => `<th>${ic(sn, 's')}${esc(SEASON_NAMES[sn])}</th>`).join('')}</tr>
      ${PLAYABLE.filter(n => kinSeasons(n)).map(n => `<tr><td>${link('nations', n, NATIONS[n].name)}</td>${SEASONS.map(sn => `<td>${esc(kinSeasons(n)![sn])}</td>`).join('')}</tr>`).join('')}</table>
    <h4>Rody a jejich pravidla</h4>
    <table class="scores ptab">${PLAYABLE.filter(n => kinWay(n)).map(n => `<tr><td>${link('nations', n, NATIONS[n].name)}</td><td><b>${esc(kinWay(n)!.name)}.</b> ${esc(kinWay(n)!.desc)}</td></tr>`).join('')}</table>
    <p>${esc('Liščí zálohu prokoukne jen ten, kdo s liškou sousedí; počítač o liškách v lese ví. První sídlo smí každý rod založit kdekoli, omezení bobrů a jezevců platí až pro další.')}</p>
    <h4>Krysí brlohy</h4><p>${esc(`Brloh své krysáky vyrábí jako malé sídlo: každý tah přidá na rozpracovanou jednotku ${LEVELS.map(l => DIFFICULTY[l].barb.work).join(' / ')} výroby (podle obtížnosti, po ${LAIR.late}. tahu o 1 víc) a jednotka vyleze, až je zaplacená celá její cena. V tahu, kdy vznikla, netáhne ani neútočí. Co brloh vyrábí a za kolik tahů to bude, ukáže popis jeho pole, když na něj dohlédnete. Brloh uživí dvě jednotky, po ${LAIR.late}. tahu tři; plný brloh nevyrábí.`)}</p>
    <p>${esc(`Když se k brlohu přiblíží cizí jednotka a brloh nemá koho poslat, pracuje dvojnásobným tempem; stejně rychle verbuje brloh, který zůstal bez bojovníků. Každé pole, které jeho nájezdníci vyplení, mu přidá ${LAIR.pillage} výroby, proto za vylepšenými poli chodí záměrně a pole, na kterém stojí, vyplení vždy (přednost má jen kořist na dosah). Nejvíc je lákají hrabáči, které nezabíjejí: odvlečou je k brlohu, kde pracují na nejvýnosnějším poli do ${LAIR.radius} polí a jeho výrobu přidávají brlohu. Osvobodíte je, když na jejich pole vstoupíte vojskem.`)}</p>
    <h4>Svobodné kmeny</h4><p>${esc(`Krysí brloh, který přežije dost dlouho (první kolem ${STATE_FROM}. tahu), se usadí a stane se svobodným kmenem; odpočet vidíte u brlohu na mapě. Nevznikne na území některého rodu ani blízko města a za hru jich přibudou nejvýš ${STATE_MAX}. Svobodný kmen se nerozpíná a sám neútočí. Zadává úkoly (vypálit brloh, poslat žaludy, darovat jednotku, objevit technologii, postavit stavbu) a za každý přičte body vztahu; bod přidává i běžící obchodní stezka (do hranice spojenectví). Od ${FRIEND} bodů jste přítel a dostáváte +${STATE_BONUS} podle zaměření kmene (výroba, žaludy, jídlo, věda, nebo kultura). Kdo má aspoň ${ALLY} bodů a nejvíc ze všech, je spojenec s dvojnásobnou výhodou; spojenec je vždy jen jeden. Krysáci z brlohu se nerozprchnou: stráž i nájezdníci se stanou posádkou města, stojí před ním na stráži a každý mu přidává díl své síly.`)}</p>
    <p>${esc(`Kmen lze i dobýt – útokem ale přijdete o body. Po dobytí si vyberete. Připojit: město je vaše jako každé jiné, jeho zvláštní výhoda zaniká a ostatní kmeny vám to zazlí (vztah −2). Podrobit: město si vládne dál samo a brání se vlastní posádkou, vám ale odvádí +${STATE_BONUS * LORD_LEVEL} podle svého zaměření a nikomu jinému neslouží; ostatní kmeny to zazlí méně (−1). Platí to, dokud do ${KEEP_RANGE} polí od města stojí vaše bojová jednotka – po ${REVOLT_TURNS} tazích bez ní se kmen vzbouří a ${FOE_TURNS} tahů s vámi nejedná. Kdo dobude cizí podrobený kmen, může ho navíc osvobodit: získá spojence a ostatní kmeny to ocení (+1). Bez rozhodnutí se dobyté město na konci tahu připojí.`)}</p>
    <h4>Veverky</h4><p>${esc(`Druhá havěť vedle krysáků. Veverka nebojuje a nic neplení: vyleze z lesa, u sídla rodu, který má aspoň ${SQUIRREL.rich} žaludů (dostanete zprávu), a příští tah k němu doběhne. Jakmile je u sídla, ukradne každý tah desetinu pokladnice (nejméně ${SQUIRREL.min}, nejvíc ${SQUIRREL.max} žaludů) a po ${SQUIRREL.bag} krádežích uteče do lesa, kde zmizí i s lupem. Kdo ji chytí, dostane všechno, co nese, i když kradla jinde. Je slabá (síla 3), ale rychlá a terén ji nezdrží. Na podzim si dělá zásoby a chodí dvakrát častěji, v zimě nevylézá. Sovy loví hlodavce: proti krysákům i veverkám jsou o polovinu silnější. Nastavení Havěť při zakládání hry platí pro krysáky i veverky: žádná, málo, běžně, nebo hodně.`)}</p>
    <h4>Labutě</h4><p>${esc(`Třetí havěť, z vody. Nájezd z moře připlouvá na labutích: přivezou morská prasátka (bojují jako pěší havěť, mluví slovensky a po kliknutí vám něco řeknou), nebo veverku zlodějku. Labuť, která je doprovází, pak neodpluje. Usadí se na pobřežní vodě u vašeho území (ne hned vedle sídla) a žere: každý tah ${SWAN.eat} jídla za každé pole břehu, se kterým sousedí – ze zásoby sídla i z přírůstku toho tahu. Obyvatelé z těch polí před ní utečou pracovat jinam. Pod nulu sídlo nevyjí, takže kvůli ní nehladoví, ale přestane růst. Sama neodpluje: musíte ji zabít. Má sílu 4 a brání se. Zblízka na ni dosáhne i pěšák ze sousedního pole břehu, jinak střelec nebo plavidlo; palisády na ni nestřílejí. Odměna za ni není žádná. Jen v zimě, když pobřeží zamrzne, odpluje sama.`)}</p>
    <h4>Více hráčů</h4><p>${esc('Při zakládání hry zvolte, kolik rodů se utká (2–8) a kolik z nich vedou lidé u tohoto počítače. Každý si vybere rod a pak táhnete jeden po druhém; mezi tahy mapu zakryje opona a počítač si předáte. Po posledním z vás táhnou soupeři vedení počítačem a krysáci. Zprávy, mlhu i rady má každý své. Mezi sebou si můžete vyhlásit válku, nabídnout mír (druhý hráč odpoví, až bude na tahu) a poslat dar; vše ostatní si domluvíte u stolu.')}</p>
    <h4>Hra po síti</h4><p>${esc('Chat otevřete tlačítkem s bublinou nahoře (klávesa Y), zvonek vedle něj zazvoní hráčům, kteří ještě táhnou. Když táhnete zároveň s ostatními a ukončíte tah dřív, hlavní tlačítko vás k tahu vrátí, dokud ostatní ještě táhnou. Útok na rod, se kterým máte mír, i zajetí jeho hrabáčů znamená válku – hra se nejdřív zeptá.')}</p>`
}

// ---------------------------------------------------------------- klávesy

/** Klávesové zkratky; při změně v `App.onKey` upravit i tady. */
const KEYS: [string, [string, string][]][] = [
  ['Tah a výběr', [
    ['Enter, mezerník', 'Další rozhodnutí, které na vás čeká; když nic nečeká, konec tahu.'],
    ['Shift + Enter', 'Ukončit tah hned.'],
    ['Tab, N', 'Další jednotka, která čeká na rozkaz.'],
    ['Shift + Tab', 'Předchozí jednotka, která čeká na rozkaz.'],
    ['Esc', 'Zrušit výběr nebo zavřít okno.'],
  ]],
  ['Okna', [
    ['T', 'Technologie.'], ['C', 'Tradice.'], ['M', 'Cíle mise.'], ['L', 'Přehled měst a jednotek.'], ['K', 'Encyklopedie.'], ['H, ?', 'Jak hrát (první záložka encyklopedie).'], ['I', 'Tipy rádce zapnout a vypnout.'],
  ]],
  ['Mapa', [
    ['W A S D, šipky', 'Posun mapy.'], ['+ −', 'Přiblížit a oddálit.'], ['V', 'Výnosy polí na mapě zapnout a vypnout.'], ['O', 'Pohledy na mapu: práce pro hrabáče, nebezpečí příští tah, území rodů, obchodní stezky, místa pro sídlo.'],
  ]],
  ['Vybraná jednotka', [
    ['B', 'Založit město (stěhovaví).'], ['F', 'Opevnit se (vojenské jednotky).'], ['Shift + F', 'Opevnit do uzdravení: zdravá jednotka se sama ozve.'], ['E', 'Automatika: hrabáči vylepšují pole, ostatní jednotky zkoumají mapu.'],
    ['R', 'Stezka do… (hrabáči postaví celou trasu).'], ['G', 'Doprovázet civilní jednotku na stejném nebo sousedním poli; znovu G doprovod zruší.'], ['U', 'Přezbrojit na novější jednotku.'], ['Z', 'Spát: jednotka přestane čekat na rozkaz.'], ['X', 'Přeskočit tah.'],
  ]],
  ['Myš', [
    ['Levé tlačítko', 'Výběr jednotky či města; s vybranou jednotkou pohyb na pole nebo útok.'],
    ['Shift + klik na mapě', 'Přidá jednotce další průjezdní bod.'],
    ['Pravé tlačítko', 'Pošle jednotku i na pole s vlastní jednotkou či městem.'],
    ['Shift + klik ve městě', 'Začne položku stavět hned, místo zařazení na konec fronty.'],
    ['Shift + klik na technologii', 'Zařadí technologii do fronty výzkumu.'],
    ['Tažení, kolečko', 'Posun a přiblížení mapy.'],
  ]],
  ['Dotyk', [
    ['Klepnutí', 'Výběr jednotky či města. Rozkaz vybrané jednotce: první klepnutí ukáže cestu nebo odhad boje, druhé na stejné pole ho provede.'],
    ['Dlouhý stisk', 'Totéž co pravé tlačítko myši: ruší míření a pošle jednotku i na pole s vlastní jednotkou či městem.'],
    ['Tažení prstem, dva prsty', 'Posun a přiblížení mapy.'],
  ]],
]

function keysTab(): string {
  return KEYS.map(([title, rows]) => `<h4>${esc(title)}</h4><table class="scores ptab keys">${rows.map(([k, d]) => `<tr><td>${k.split(', ').map(x => `<kbd>${esc(x)}</kbd>`).join(' ')}</td><td>${esc(d)}</td></tr>`).join('')}</table>`).join('')
}

/** Obsah okna encyklopedie: záložky a zvolená kapitola. `nation` určuje barvy obrázků běžných jednotek. */
export function pediaHtml(tab: PediaTab, nation: NationId): string {
  const body = tab === 'units' ? unitsTab(nation) : tab === 'buildings' ? buildingsTab() : tab === 'techs' ? techsTab(nation) : tab === 'nations' ? nationsTab() : tab === 'land' ? landTab(nation) : tab === 'guide' ? guideTab(nation) : tab === 'economy' ? economyTab() : tab === 'war' ? warTab(nation) : tab === 'diplo' ? diploTab() : tab === 'world' ? worldTab() : keysTab()
  // Každý rod má jednotky nakreslené a pojmenované po svém, proto jde přepnout, čí podobu okno ukazuje.
  const kin = tab !== 'keys' && tab !== 'diplo' ? `<div class="pkin"><span>${esc('Očima rodu:')}</span>${PLAYABLE.map(id => `<button class="tabbtn ${id === nation ? 'on' : ''}" style="--c:${NATIONS[id].css}" data-a="pedia-kin" data-v="${id}"${tip(`${NATIONS[id].name}|Jednotky, jejich jména a slovo pro sídlo ukáže tak, jak je má tento rod.`)}><img src="${UI}ic_pop_${id}.png" alt="">${esc(NATIONS[id].name)}</button>`).join('')}</div>` : ''
  return `<div class="pedia"><div class="ptabs">${PEDIA_TABS.map(([id, name]) => `<button class="tabbtn ${id === tab ? 'on' : ''}" data-a="pedia" data-v="${id}">${esc(name)}</button>`).join('')}</div>${kin}<div class="pscroll">${body}</div></div>`
}
