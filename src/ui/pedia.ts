// Encyklopedie: přehled jednotek, staveb, výzkumu, rodů, polí, pravidel a kláves.
// Čte jen herní data, ne stav hry – jde tedy otevřít i z hlavního menu.
import {
  BRANCHES, BRANCH_IDS, branchOf, CLEAR, BUILDINGS, BUILDING_IDS, ERAS, GOLDEN_TURNS, IMPROVEMENTS, NATION_BUILDING, NATIONS, PERSONAS, PLAYABLE, PROMOS, PROMO_IDS, RESOURCES, ROAD, TECHS, TECH_IDS,
  TERRAIN, TRADITIONS, TRADITION_IDS, TUNE, UNITS, UNIT_IDS, XP_LEVELS, traditionCost, unitFor,
  type BuildingId, type ImprovementId, type NationId, type ResourceId, type TechId, type TerrainId, type UnitDef, type UnitId, PROJECTS, OAK, SUNFLOWER, acornWord } from '../game/data.ts'
import { GARRISON_SHARE, REPAIR_COST, BORDER_BASE, BORDER_STEP, POP_CAP, WALL_HP, WALL_MELEE, WALL_RANGED, CONQUEST_TURNS, RAM_BONUS, RAM_COVER, SIEGE_UNITS, SIEGE_VS_CITY, SIEGE_VS_UNIT, UNITS_PER_SOURCE, WONDER_TURNS, KIN_RULES, SEASON, SEASON_NAMES, SEASON_TEXT, COUNTER, kinSeasons, type Season } from '../game/rules.ts'
import { CITY_WORD, kinUnitName, kinWay, WORLD_DESC } from '../game/world.ts'
import { unitIconUrl } from '../view/nationArt.ts'
import { esc, goldIcon, ic, roleRow, tip, UI, portraitUrl } from './hud.ts'

export type PediaTab = 'units' | 'buildings' | 'techs' | 'nations' | 'land' | 'rules' | 'keys'
export const PEDIA_TABS: [PediaTab, string][] = [
  ['units', 'Jednotky'], ['buildings', 'Stavby'], ['techs', 'Výzkum'], ['nations', 'Rody'], ['land', 'Pole a suroviny'], ['rules', 'Pravidla'], ['keys', 'Klávesy'],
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
    const stats = stat('prod', d.cost, 'Cena ve výrobě') + (d.maint ? stat('gold', `−${d.maint}`, 'Údržba: žaludy za tah') : '')
    return entry('buildings', id, `<img class="pi" src="${UI}b_${id}.png" alt="">`, d.name, stats, esc(d.desc), [fact('Technologie', d.tech ? techLink(d.tech) : 'žádná, jde stavět od začátku')])
  })
  // Rodové stavby: každý rod staví jednu běžnou stavbu ve vlastní, lepší podobě.
  const own = PLAYABLE.filter(n => NATION_BUILDING[n]).map(n => {
    const nb = NATION_BUILDING[n]!, d = BUILDINGS[nb.base]
    return entry('buildings', `n_${n}`, `<img class="pi" src="${UI}b_n_${n}.png" style="border-color:${NATIONS[n].css}" alt="">`, nb.name, stat('prod', d.cost, 'Cena ve výrobě') + (d.maint ? stat('gold', `−${d.maint}`, 'Údržba: žaludy za tah') : ''), esc(nb.desc),
      [fact('Rod', link('nations', n, NATIONS[n].name)), fact('Místo stavby', buildingLink(nb.base)), fact('Technologie', d.tech ? techLink(d.tech) : 'žádná, jde stavět od začátku')])
  })
  return `<p class="plead">${esc('Každou stavbu může mít město jen jednou. Údržba se platí ze společné pokladny každý tah.')}</p><div class="pgrid">${cards.join('')}</div>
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
    <h4>Krajina</h4>
    <table class="scores ptab"><tr><th>Pole</th><th>Výnos</th><th>Obrana</th><th></th></tr>${terrain}
      <tr><td><b>Les</b></td><td><span class="ps">${ic('prod', 's')}+1</span></td><td>+25 %</td><td>${esc('Roste na loukách, pláních i pahorkatině. Jídlo pole sníží nejvýš na 1, krok sem stojí 2 body pohybu.')}</td></tr>
      <tr><td><b>Řeka</b></td><td><span class="ps">${ic('gold', 's')}+1</span></td><td>–</td><td>${esc('Teče po hranách polí. Přechod stojí bod pohybu navíc a útok zblízka přes řeku je o 20 % slabší; stezka na obou březích je lávkou až s Tesařstvím. Spojuje s hlavním městem jako stezka sídla na svých březích i hned vedle nich. Sídlo u řeky má sladkou vodu: bez strouhy roste do 8 obyvatel místo 6 a smí postavit Vodní mlýnek.')} ${esc(`Na jaře je rozvodněná a brod stojí o ${SEASON.flood} bod pohybu víc, v zimě zamrzne: přejde se bez zdržení a útok přes ni slabší není.`)}</td></tr>
    </table>
    <h4>Suroviny</h4>
    <table class="scores ptab"><tr><th>Surovina</th><th>Výnos</th><th></th></tr>${resources}</table>
    <h4>Vylepšení polí</h4>
    <p>${esc('Staví je hrabáči na vlastním území. Na poli stojí jen jedno; na rovině se volí mezi záhonem a trhovou vsí. Výnos se přičítá k výnosu pole a suroviny. Záhon u řeky dává se Stružkami +1 jídlo navíc, dřevárna u řeky +1 výrobu, trhová ves ve městě spojeném s hlavním městem +1 žalud (s Výměnným obchodem). Přestavba na jiné vylepšení trvá o 2 tahy déle; vypleněné vylepšení nefunguje, dokud ho hrabáči za polovinu doby neopraví.')}</p>
    <p>${esc(`Roční období: ${IMPROVEMENTS.farm.name.toLowerCase()} dává na podzim +${SEASON.harvest} jídlo a v zimě −${SEASON.winterFarm}. Bobří ${IMPROVEMENTS.farm.name.toLowerCase()} u řeky je hráz: +${KIN_RULES.damFood} jídlo a v zimě o nic nepřijde; křeččí pole nepřijdou v zimě o nic a nejdou vyplenit.`)}</p>
    <p>${esc(`${IMPROVEMENTS.sunflower.name} roste jen na poušti a rodí jen půl roku: v létě dává ${SUNFLOWER.summerFood} jídla (semínka), na podzim ${SUNFLOWER.autumnProd} výroby (olej) a místo jídla ze sklizně ${SUNFLOWER.harvestGold} ${acornWord(SUNFLOWER.harvestGold)}; na jaře a v zimě nic. Obyvatelé sídla na ně v létě sami přejdou a po podzimu se vrátí jinam. ${BUILDINGS.dryer.name} na ně nepůsobí. Na poušti u řeky nebo na obilí si vybíráte mezi nimi a záhonem.`)}</p>
    <table class="scores ptab"><tr><th>Vylepšení</th><th>Výnos</th><th>Práce</th><th>Technologie</th></tr>${imps}
      <tr><td><b>${esc(ROAD.name)}</b></td><td>–</td><td>${esc(`${ROAD.turns} tahy, v lese a pahorkatině ${ROAD.rough}`)}</td><td>${techLink(ROAD.tech)}</td></tr>
      <tr><td><b>${esc(CLEAR.name)}</b></td><td>${esc(`jednorázově +${CLEAR.prod} výroby`)}</td><td>${esc(`${CLEAR.turns} tahy`)}</td><td>${techLink(CLEAR.tech)}</td></tr>
    </table>
    <p>${esc('Krok ze stezky na stezku stojí půl bodu pohybu; města se počítají jako stezka.')}</p>`
}

// ---------------------------------------------------------------- pravidla

function rulesTab(nation: NationId): string {
  const walls = BUILDINGS.walls, bastion = BUILDINGS.bastion
  const engines = list(UNIT_IDS.filter(u => UNITS[u].siege && !UNITS[u].engine && shown(u, nation)).map(unitLink))
  return `
    <h4>Cesty k vítězství</h4><ul>
      <li>${esc(`Dobytí: držte své sídelní město a většinu cizích po ${CONQUEST_TURNS} tahů.`)}</li>
      <li>${buildingLink('oak')}${esc(`: strom roste ${OAK.stages * OAK.stageTurns} tahů (v zimě stojí). S dospělým dubem střílí `)}${buildingLink('sling')}${esc(` přes celou mapu: odpal stojí ${OAK.shot} žaludů, prak se pak ${OAK.reload} tahů nabíjí. Zásah zničí jednotky, sídlu vezme ${OAK.pop} obyvatel a palisády a kraj na ${OAK.wild} tahů zaroste houštím; sídlo s nejvýš ${OAK.pop} obyvateli zanikne a sídelní město se střelci počítá jako dobyté. Strom jde pokácet: nepřátelské vojsko, které na něm začne tah, mu vezme stupeň. Dokud roste, soupeři na dosah proti němu vytáhnou do války bez ohledu na smlouvy; vojsko mějte připravené dřív, než ho zasadíte.`)}</li>
      <li>${esc('Skóre: po posledním tahu vyhrává rod s nejvyšším skóre.')}</li></ul>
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
    <h4>${esc('Obléhání měst')}</h4><ul>
      <li>${esc(`Město má ${TUNE.cityHp} životů, jednou za tah střílí na nepřítele do 2 polí (cíl vyberete v otevřeném městě kliknutím, jinak střílí samo na nejslabšího) a každý tah si ${TUNE.cityHeal} životů opraví. Dobudete ho tak, že mu životy srazíte na nulu a vstoupíte jednotkou pro boj zblízka.`)}</li>
      <li>${esc(`Stavby ${walls.name} a ${bastion.name} přidají městu po ${WALL_HP} bodech palisád. Dokud palisády stojí, berou rány místo obránců: od pěchoty jen ${Math.round(WALL_MELEE * 100)} % škody (stojí-li u města ${UNITS.ram.name}, plnou), od střelců ${Math.round(WALL_RANGED * 100)} %, od dobývacích strojů plnou. Co palisády nepoberou, projde na obránce. Palisády se opravují stejně jako obránci, ${TUNE.cityHeal} bodů za tah mimo obležení. Dobytému městu zůstanou palisády tak pobořené, jak jsou, a obráncům čtvrtina životů. Zhruba polovina ostatních staveb se při dobývání poškodí: nefungují, dokud je ve výrobě města neopravíte za ${Math.round(REPAIR_COST * 100)} % ceny.`)}</li>
      <li>${buildingLink('walls')}: ${esc(walls.desc)} ${buildingLink('bastion')}: ${esc(bastion.desc)}</li>
      <li>${esc(`Obklíčení: stojí-li hned u města aspoň ${SIEGE_UNITS} nepřátelské bojové jednotky (stroje se nepočítají), město se neopravuje.`)}</li>
      <li>${engines}${esc(`: proti městům mají ${num(SIEGE_VS_CITY)}násobný účinek, proti jednotkám jen ${num(SIEGE_VS_UNIT)}násobný. Potřebují doprovod.`)}</li>
      <li>${unitLink('ram')}${esc(` a `)}${unitLink('tower')}${esc(`: do boje nejdou a jezdí s pěchotou – smějí stát na jednom poli s bojovou jednotkou, která je kryje. Palisády ani nepřítel na krytý stroj nemíří; padne-li krycí jednotka v boji zblízka, vítěz stroj ukořistí.`)}</li>
      <li>${unitLink('ram')}${esc(`: stojí-li hned u města, má vaše pěchota při útoku na město +${pct(RAM_BONUS)} síly, palisády od ní berou plnou ránu a vaše jednotky hned u města mají +${pct(RAM_COVER)} obrany proti odvetě i střelbě z palisád.`)}</li>
      <li>${unitLink('tower')}${esc(`: jednotka na jejím poli hned u města palisády přeleze – rána jde rovnou na obránce, palisády a trnitý val městu obranu nepřidají a město padne, i když palisády ještě stojí. Proti odvetě se brání o ${pct(RAM_COVER)} lépe.`)}</li>
      <li>${esc(`Posádka: bojová jednotka ve městě přidá městu ${Math.round(GARRISON_SHARE * 100)} % své základní síly. Sama se nebrání a škodu nebere; když město padne, padne s ním.`)}</li></ul>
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
      <li>${esc('Plavidla se spojují stejně jako pozemní vojsko: dvě stejná ve flotilu')} (${techLink('navigation')}), ${esc('tři v loďstvo')} (${techLink('shipbuilding')}).</li>
      <li>${esc('Plenění: bojová jednotka na poli nepřítele vyřadí vylepšení, napodruhé stezku, a získá žaludy. Vypleněné pole nefunguje, dokud ho hrabáči neopraví.')}</li></ul>
    <h4>Povýšení</h4>
    <p>${esc(`Jednotky sbírají bojem zkušenosti. Při ${list(XP_LEVELS.map(String))} bodech si vyberou jedno povýšení. Totéž povýšení lze vzít nejvýš dvakrát, účinek se pak sečte. Výběr stojí 1 bod pohybu a vyléčí 25 životů:`)}</p>
    <table class="scores ptab">${PROMO_IDS.map(id => `<tr><td><b>${esc(PROMOS[id].name)}</b></td><td>${esc(PROMOS[id].desc)}</td></tr>`).join('')}</table>
    <h4>Tradice</h4>
    <p>${esc(`Kultura měst se sčítá do pokladnice rodu a platí se jí za tradice, trvalé výhody pro celý rod. První stojí ${traditionCost(0)} kultury, druhá ${traditionCost(1)}, třetí ${traditionCost(2)} a každá další víc, takže všechny se za hru stihnout nedají. Tradice jsou ve čtyřech větvích a v každé se postupuje odshora; kdo větev dokončí, získá zlatý věk na ${GOLDEN_TURNS} tahů.`)}</p>
    <table class="scores ptab">${BRANCH_IDS.map(b => `<tr><th colspan="2">${esc(BRANCHES[b].name)}</th></tr>` + branchOf(b).map((id, k) => `<tr><td><b>${k + 1}. ${esc(TRADITIONS[id].name)}</b></td><td>${esc(TRADITIONS[id].desc)}</td></tr>`).join('')).join('')}</table>
    <h4>${esc('Hranice a velikost měst')}</h4>
    <p>${esc(`Město při založení dostane šest sousedních polí. Další zabírá za kulturu po jednom, nejdál 3 pole od sebe: první stojí ${BORDER_BASE} kultury a každé další o ${BORDER_STEP} víc. Samo si bere nejdřív suroviny, pak pole u řeky a výnosná pole; v okně města lze přepnout na ruční výběr. Obdělávat jde každé zabrané pole. Kulturu dává město samo, jeho stavby a +1 za každé 4 obyvatele. Bez strouhy město neporoste přes ${POP_CAP[0]} obyvatel, bez stoky přes ${POP_CAP[1]}.`)}</p>
    <p class="plead">${esc('Města, pokladnu, obchod a nalodění popisuje nápověda (klávesa H).')}</p>`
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
    ['T', 'Technologie.'], ['C', 'Tradice.'], ['M', 'Cíle mise.'], ['L', 'Přehled měst a jednotek.'], ['K', 'Encyklopedie.'], ['H, ?', 'Nápověda.'], ['I', 'Tipy rádce zapnout a vypnout.'],
  ]],
  ['Mapa', [
    ['W A S D, šipky', 'Posun mapy.'], ['+ −', 'Přiblížit a oddálit.'], ['V', 'Výnosy polí na mapě zapnout a vypnout.'],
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
]

function keysTab(): string {
  return KEYS.map(([title, rows]) => `<h4>${esc(title)}</h4><table class="scores ptab keys">${rows.map(([k, d]) => `<tr><td>${k.split(', ').map(x => `<kbd>${esc(x)}</kbd>`).join(' ')}</td><td>${esc(d)}</td></tr>`).join('')}</table>`).join('')
}

/** Obsah okna encyklopedie: záložky a zvolená kapitola. `nation` určuje barvy obrázků běžných jednotek. */
export function pediaHtml(tab: PediaTab, nation: NationId): string {
  const body = tab === 'units' ? unitsTab(nation) : tab === 'buildings' ? buildingsTab() : tab === 'techs' ? techsTab(nation) : tab === 'nations' ? nationsTab() : tab === 'land' ? landTab(nation) : tab === 'rules' ? rulesTab(nation) : keysTab()
  // Každý rod má jednotky nakreslené a pojmenované po svém, proto jde přepnout, čí podobu okno ukazuje.
  const kin = tab !== 'keys' ? `<div class="pkin"><span>${esc('Očima rodu:')}</span>${PLAYABLE.map(id => `<button class="tabbtn ${id === nation ? 'on' : ''}" style="--c:${NATIONS[id].css}" data-a="pedia-kin" data-v="${id}"${tip(`${NATIONS[id].name}|Jednotky, jejich jména a slovo pro sídlo ukáže tak, jak je má tento rod.`)}><img src="${UI}ic_pop_${id}.png" alt="">${esc(NATIONS[id].name)}</button>`).join('')}</div>` : ''
  return `<div class="pedia"><div class="ptabs">${PEDIA_TABS.map(([id, name]) => `<button class="tabbtn ${id === tab ? 'on' : ''}" data-a="pedia" data-v="${id}">${esc(name)}</button>`).join('')}</div>${kin}<div class="pscroll">${body}</div></div>`
}
