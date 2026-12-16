// MCP server nad pravidly hry: nástroj pro vývoj, hráčům se nic nemění.
// Umožní agentovi (např. Claude Code) hru přímo hrát a zkoušet – založit partii, číst stav, dávat příkazy,
// nechat táhnout počítač a u běžícího vývojového serveru pořídit snímek mapy – bez psaní jednorázových skriptů.
//
// Spuštění: node scripts/mcp.mjs (mluví protokolem MCP po standardním vstupu a výstupu, jedna zpráva JSON na řádek).
// Zapojení do Claude Code je v souboru .mcp.json v kořeni projektu.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'
import { createGame, endTurn, serialize, deserialize } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { aiTurn } from '../src/game/ai.ts'
import { NATIONS, UNITS, BUILDINGS, TERRAIN, TECHS, TRADITIONS, PROMOS, OAK, traditionCost } from '../src/game/data.ts'
import { isWild, knownOaks, oakAt, oakCost, oakGrown, oakLeft, oakStageName, slingAt, slingsOf } from '../src/game/oak.ts'
import {
  availableBuilds, availableTechs, cityById, cityYields, citiesOf, drainEvents, idx, inMap, itemCost, itemName, militaryPower, playerIncome,
  previewAttack, reachable, score, tileYield, tilesWithin, unitById, unitsAt, unitsOf,
  seasonOf, seasonLeft, SEASON_NAMES, growthNeed, popCap,
  buyCost, buyItemCost, buyItemBlock, cityWorkable, isCivilian, openTraditions, pendingPromos, promoCount, promoChoices, recommendJob, tileJobs, traditionReady, upgradeBlock, upgradeCost, upgradeTarget,
} from '../src/game/rules.ts'

// Na standardní výstup smí jen protokol; cokoli, co by hra vypsala, jde na chybový výstup.
console.log = (...a) => console.error(...a)

/** Rozehraná partie (jedna na server). Hráč 0 je „člověk“, za kterého agent hraje. */
let s = null
const ME = 0
const need = () => { if (!s) throw new Error('Žádná partie neběží. Nejdřív zavolejte new_game nebo load.') }
const nat = pid => (pid === s.players.length - 1 ? 'krysáci' : NATIONS[s.players[pid].nation].name)
const xy = i => `${i % s.W},${(i / s.W) | 0}`

// Divák: po každé změně se partie zapíše do souboru, který si hra otevřená s ?divak z vývojového serveru čte
// a přehrává (viz App.watch v src/app.ts). Člověk se tak v prohlížeči dívá, jak agent hraje.
const WATCH_FILE = fileURLToPath(new URL('../.divak/partie.json', import.meta.url))
let watchSeq = 0, watchGame = '', lastEvents = [], lastWindows = []
function publish(events = [], fast = false) {
  // DIVAK=0 zápis vypne (zkoušky serveru nemají přepisovat partii, na kterou se někdo dívá).
  if (!s || process.env.DIVAK === '0') return
  try {
    mkdirSync(fileURLToPath(new URL('../.divak/', import.meta.url)), { recursive: true })
    writeFileSync(WATCH_FILE + '.tmp', JSON.stringify({ game: watchGame, seq: ++watchSeq, fast, events, windows: lastWindows, save: serialize(s) }))
    renameSync(WATCH_FILE + '.tmp', WATCH_FILE)
  } catch (e) { console.error('Divák: partii se nepodařilo zapsat', e) }
}
const fresh = () => {
  watchGame = `${Date.now().toString(36)}-${process.pid}`; drainEvents()
  // Zprávy a setkání z dřívějška (načtená partie) se znovu neohlašují.
  seenNotes = new WeakSet(s.notes); metSeen = new Set(s.players[ME].met); lastWindows = []
  publish()
}
/** Zprávy, které už agent dostal. Délkou seznamu to poznat nejde: hráči zůstává jen posledních 60 zpráv. */
let seenNotes = new WeakSet()
/** Rody, jejichž první setkání už agent viděl. */
let metSeen = new Set()

function unitLine(u) {
  const flags = [u.fortified && 'opevněná', u.sleep && 'spí', u.work && `pracuje: ${u.work}`, u.goto && `cíl ${u.goto}`, u.auto && 'automatika'].filter(Boolean).join(', ')
  let more = ''
  if (u.owner === ME && !isCivilian(u)) {
    more += ` · zkušenosti ${u.xp}${u.promos.length ? ` · povýšení: ${[...new Set(u.promos)].map(x => PROMOS[x].name + (promoCount(u, x) > 1 ? ' ×2' : '')).join(', ')}` : ''}`
    const n = pendingPromos(u)
    if (n > 0) more += ` · ⚠ ČEKÁ NA POVÝŠENÍ${n > 1 ? ` ×${n}` : ''} (${promoChoices(u).map(x => x + (promoCount(u, x) ? ' (podruhé)' : '')).join(' | ')}; stojí 1 pohyb${u.moves <= 0 ? ', letos už pohyb nemá' : ''})`
    const to = upgradeTarget(s, u)
    if (to) { const why = upgradeBlock(s, u); more += ` · přezbrojení na ${UNITS[to].name} za ${upgradeCost(s, u)} zl.${why ? ` (teď nejde: ${why})` : ' – LZE HNED'}` }
  }
  return `#${u.id} ${UNITS[u.type].name} (${u.type}) na ${u.x},${u.y} · životy ${u.hp} · pohyb ${u.moves}${flags ? ` · ${flags}` : ''}${more}`
}
/** Co čeká na rozhodnutí hráče 0 – totéž, na co hra v prohlížeči upozorňuje okny a tlačítkem konce tahu. */
function pending() {
  const p = s.players[ME], out = []
  const cities = citiesOf(s, ME), units = unitsOf(s, ME)
  if (cities.length && !p.research && availableTechs(p).length) out.push(`výzkum (lze: ${availableTechs(p).join(', ')})`)
  for (const c of cities) if (!c.build) out.push(`město #${c.id} ${c.name} nic nestaví`)
  for (const c of cities) { const stop = growthStop(c); if (stop && !stop.includes('už je ve stavbě')) out.push(`město #${c.id} ${c.name} neroste, potřebuje ${stop}`) }
  if (traditionReady(p)) out.push(`nová tradice (lze: ${openTraditions(p).join(', ')})`)
  for (const o of s.offers.filter(x => x.to === ME)) out.push(`nabídka od hráče ${o.from} (${nat(o.from)}): ${o.kind === 'ally' ? `spojenectví proti rodu ${nat(o.vs)}` : o.kind === 'borders' ? 'otevření hranic' : o.kind === 'embassy' ? 'vyslanectví (každý platí 20 žaludů)' : o.kind === 'view' ? 'výměna pohledu na města' : 'mír'} – odpovězte {"t":"answer","from":${o.from},"accept":true|false}`)
  for (const c of s.cities.filter(o => o.fallen?.by === ME)) out.push(`dobytý svobodný kmen #${c.id} ${c.name} čeká na rozhodnutí – {"t":"stateFate","city":${c.id},"fate":…}`)
  const promo = units.filter(u => pendingPromos(u) > 0 && u.moves > 0)
  if (promo.length) out.push(`povýšení jednotek: ${promo.map(u => `#${u.id}`).join(' ')}`)
  const idle = units.filter(u => u.moves > 0 && !u.fortified && !u.sleep && !u.work && !u.goto && !u.auto && !u.skip)
  if (idle.length) out.push(`jednotky bez rozkazu: ${idle.map(u => `#${u.id}`).join(' ')}`)
  return out
}
/** Suroviny a obdělávaná pole města, která ještě nemají vylepšení, s prací, kterou tam doporučuje rádce. */
function landLine(c) {
  const todo = []
  for (const i of cityWorkable(s, c)) {
    const t = s.tiles[i]
    if (t.owner !== ME || (t.imp && !t.ruin)) continue
    const job = recommendJob(s, i, ME)
    if (!job || job === 'road') continue
    const worked = c.worked.includes(i)
    if (t.res || worked) todo.push({ i, text: `${xy(i)} ${t.res ?? (t.forest ? 'les' : TERRAIN[t.t].name.toLowerCase())}${worked ? '*' : ''} → ${job}`, rank: (t.res ? 2 : 0) + (worked ? 1 : 0) })
  }
  const done = cityWorkable(s, c).filter(i => s.tiles[i].owner === ME && s.tiles[i].imp).length
  todo.sort((a, b) => b.rank - a.rank)
  return `${c.name}: vylepšeno ${done} polí${todo.length ? ` · chybí: ${todo.slice(0, 8).map(o => o.text).join('; ')}${todo.length > 8 ? ` … (+${todo.length - 8})` : ''}` : ' · nic dalšího rádce nedoporučuje'}`
}
/** Co městu chybí k dalšímu růstu, když narazilo na strop obyvatel (6 bez strouhy, u řeky 8; 12 bez stoky), jinak ''. */
function growthStop(c) {
  if (c.pop < popCap(s, c)) return ''
  const id = c.buildings.includes('aqueduct') ? 'sewer' : 'aqueduct', d = BUILDINGS[id], p = s.players[c.owner]
  const can = availableBuilds(s, c).some(it => it.kind === 'building' && it.id === id)
  const queued = [c.build, ...c.queue].some(it => it?.kind === 'building' && it.id === id)
  return `${d.name} (building:${id})${queued ? ' – už je ve stavbě nebo ve frontě' : can ? ' – lze stavět hned' : d.tech && !p.techs.includes(d.tech) ? ` – nejdřív výzkum ${TECHS[d.tech].name} (${d.tech})` : ' – teď stavět nejde'}`
}
function growthText(c, y) {
  const stop = growthStop(c)
  if (stop) return ` ⚠ NEROSTE (strop ${popCap(s, c)}), potřebuje: ${stop}`
  const need = growthNeed(s, c)
  return y.foodNet > 0 ? ` (růst za ${Math.max(1, Math.ceil((need - c.food) / y.foodNet))} t., zásoby ${c.food}/${need})` : y.foodNet < 0 ? ` ⚠ HLADOVÍ (zásoby ${c.food}/${need})` : ` (neroste: jídlo +0, zásoby ${c.food}/${need})`
}
function cityLine(c) {
  const y = cityYields(s, c), p = s.players[c.owner]
  const price = c.owner === ME && c.build && c.build.kind !== 'project' ? buyCost(s, c) : 0
  const build = c.build ? `${itemName(c.build)}${c.build.kind === 'project' ? ' (projekt)' : ` ${c.prod}/${itemCost(c.build, p, c)}${price > 0 ? `, koupit hned za ${price} zl.` : ''}`}` : 'NIC (čeká na rozkaz)'
  return `#${c.id} ${c.name}${c.capital ? ' ★' : ''} na ${c.x},${c.y} · obyvatel ${c.pop}${c.owner === ME ? growthText(c, y) : ''} · jídlo ${y.foodNet >= 0 ? '+' : ''}${y.foodNet}, výroba ${y.prod}, žaludy ${y.gold}, věda ${y.sci}, kultura ${y.culture} · staví: ${build}${c.queue.length ? ` → ${c.queue.map(itemName).join(', ')}` : ''} · stavby: ${c.buildings.map(b => BUILDINGS[b].name).join(', ') || 'žádné'}`
}

/** Projekt Starý dub: stromy, o kterých hráč ví (cizí sazenice jen odhalené) a vlastní praky s polem (index pole = from v příkazu acorn). */
function oakLines() {
  const trees = knownOaks(s, ME).map(o => `  ${o.owner === ME ? 'VÁŠ' : nat(o.owner)}: ${oakStageName(o)} na ${o.tile % s.W},${(o.tile / s.W) | 0}${oakGrown(o) ? ' – dospělý, praky smějí střílet' : `, vloženo ${o.sci}/${oakCost(s)} vědy, do dospělosti asi ${oakLeft(s, o)} t.${o.owner === ME ? (p.oakWork ? ' (projekt běží)' : ' (projekt pozastaven)') : ''}`}`)
  const slings = slingsOf(s, ME).map(q => `  prak na ${q.tile % s.W},${(q.tile / s.W) | 0} (from ${q.tile}): ${q.ready > s.turn ? `nabíjí se ještě ${q.ready - s.turn} t.` : 'nabitý'}`)
  return trees.length || slings.length ? [`Projekt Starý dub (odpal {"t":"acorn","from":pole,"x":..,"y":..} stojí ${OAK.shot} žaludů):`, ...trees, ...slings] : []
}

/** Přehled stavu z pohledu hráče 0. */
function summary() {
  const p = s.players[ME], inc = playerIncome(s, ME)
  const cities = citiesOf(s, ME), units = unitsOf(s, ME)
  const waiting = pending()
  const rivals = s.players.filter(q => q.id !== ME && q.id !== s.players.length - 1).map(q =>
    `${NATIONS[q.nation].name} (hráč ${q.id}${q.alive ? '' : ', vyhlazen'}${p.met.includes(q.id) ? '' : ', nepotkaný'}): měst ${citiesOf(s, q.id).length}, skóre ${score(s, q.id)}, vojsko ${Math.round(militaryPower(s, q.id))}${p.war.includes(q.id) ? ', VÁLKA' : ''}${q.human ? '' : `, vztah k vám ${q.attitude?.[ME] ?? 0}`}${s.turn < (p.openUntil?.[q.id] ?? 0) ? `, otevřené hranice ještě ${p.openUntil[q.id] - s.turn} t.` : ', hranice zavřené (vojsko jen ve válce nebo po smlouvě {"t":"diplo","kind":"borders","vs":' + q.id + '})'}${s.turn < (q.pactUntil?.[ME] ?? 0) ? `, spojenec ještě ${q.pactUntil[ME] - s.turn} t. (sdílený výhled)` : ''}${p.embassy?.[q.id] ? `, vyslanectví (jejich vztahy: ${s.players.filter(o => o.id !== q.id && o.id !== s.players.length - 1 && o.alive && p.met.includes(o.id)).map(o => `${NATIONS[o.nation].name} ${q.attitude?.[o.id] ?? 0}`).join(', ')})` : `, bez vyslanectví ({"t":"diplo","kind":"embassy","vs":${q.id}}; bez něj nejdou hranice ani spojenectví)`}${p.viewed?.[q.id] ? '' : `, pohled na města nevyměněn ({"t":"diplo","kind":"view","vs":${q.id}})`}`)
  return [
    `Tah ${s.turn}/${s.maxTurns} · ${NATIONS[p.nation].name} · mapa ${s.W}×${s.H} (${s.scenario}), obtížnost ${s.difficulty}${seasonOf(s) ? ` · ${SEASON_NAMES[seasonOf(s)]} (ještě ${seasonLeft(s).left} t., pak ${SEASON_NAMES[seasonLeft(s).next]})` : ''}${s.over ? ` · KONEC HRY: ${s.over.title}` : ''}`,
    `Žaludy ${p.gold} (${inc.gold >= 0 ? '+' : ''}${inc.gold}/tah; z toho údržba vojska −${inc.upkeep}, staveb −${inc.maint}${inc.trade ? `, obchod ${inc.trade >= 0 ? '+' : ''}${inc.trade}` : ''}${inc.routes ? `, stezky +${inc.routes}` : ''}) · věda +${inc.sci} · kultura ${p.culture}/${traditionCost(p.traditions.length)} na další tradici (máte: ${p.traditions.map(x => TRADITIONS[x].name).join(', ') || 'žádnou'}) · výzkum: ${p.research ? `${TECHS[p.research].name} (${p.research})` : 'nic'} · technologií ${p.techs.length} · skóre ${score(s, ME)} · vojsko ${Math.round(militaryPower(s, ME))}`,
    `Města (${cities.length}):`, ...cities.map(c => '  ' + cityLine(c)),
    `Území (pole u měst bez vylepšení; * = město pole obdělává):`, ...cities.map(c => '  ' + landLine(c)),
    `Jednotky (${units.length}):`, ...units.map(u => '  ' + unitLine(u)),
    ...oakLines(),
    `Soupeři:`, ...rivals.map(r => '  ' + r),
    waiting.length ? `Čeká na rozhodnutí: ${waiting.join('; ')}` : 'Nic nečeká, lze ukončit tah.',
  ].join('\n')
}

/** Textová mapa výřezu: terén, města, jednotky; neprozkoumaná pole hráče 0 jako mezera (pokud není all). */
function mapText(cx, cy, r, all) {
  const p = s.players[ME]
  const ch = { ocean: '~', coast: '-', grass: ',', plains: '.', desert: ':', hills: 'n', mountain: 'A' }
  const x0 = Math.max(0, cx - r), x1 = Math.min(s.W - 1, cx + r), y0 = Math.max(0, cy - r), y1 = Math.min(s.H - 1, cy + r)
  const rows = ['     ' + Array.from({ length: x1 - x0 + 1 }, (_, k) => String((x0 + k) % 10)).join(' ')]
  for (let y = y0; y <= y1; y++) {
    let row = String(y).padStart(3) + ' ' + (y & 1 ? ' ' : '')
    for (let x = x0; x <= x1; x++) {
      const i = idx(s, x, y), t = s.tiles[i]
      let c = ch[t.t]
      if (!all && !p.explored[i]) c = ' '
      else {
        if (t.forest) c = 'f'
        if (t.special === 'camp') c = 'X'
        if (t.special === 'ruins') c = '@'
        if (t.special === 'hut') c = 'h'
        const city = s.cities.find(o => o.x === x && o.y === y)
        const us = (all || p.visible[i]) ? unitsAt(s, x, y) : []
        if (city) c = city.owner === ME ? 'C' : 'c'
        else if (us.length) c = us[0].owner === ME ? 'U' : us[0].owner === s.players.length - 1 ? 'b' : 'u'
      }
      row += ' ' + c
    }
    rows.push(row)
  }
  rows.push('Legenda: ~ oceán, - pobřeží, , louka, . pláně, : poušť, n pahorky, A hory, f les, X brloh krysáků, @ trosky, h poustevna, C/c město (vaše/cizí), U/u/b jednotka (vaše/cizí/krysáci), mezera = neprozkoumáno. Liché řady jsou posunuté o půl pole doprava.')
  return rows.join('\n')
}

/** Co se po příkazu stalo: události pro mapu a nové zprávy pro hráče. */
function aftermath() {
  lastEvents = drainEvents()
  // Agent vidí jen to, co by viděl hráč: děj v mlze se nevypisuje (divákovi v prohlížeči jdou události celé, třídí si je sám).
  const p = s.players[ME], vis = (x, y) => inMap(s, x, y) && !!p.visible[idx(s, x, y)], known = (x, y) => inMap(s, x, y) && !!p.explored[idx(s, x, y)]
  const shown = e => e.e === 'move' ? e.owner === ME || e.path.some(q => vis(q[0], q[1]))
    : e.e === 'attack' ? e.owner === ME || vis(e.from[0], e.from[1]) || vis(e.to[0], e.to[1])
    : e.e === 'cityShot' ? vis(e.from[0], e.from[1]) || vis(e.to[0], e.to[1])
    : e.e === 'found' || e.e === 'capture' ? known(e.x, e.y)
    : e.e === 'spawn' ? unitById(s, e.unit)?.owner === ME || vis(e.x, e.y)
    : e.e === 'die' || e.e === 'settle' ? vis(e.x, e.y)
    : e.e === 'route' ? e.owner === ME || s.cities.find(c => c.id === e.to)?.owner === ME
    : e.e !== 'season'
  const ev = lastEvents.filter(e => e.e !== 'sound' && shown(e)).map(e => {
    if (e.e === 'move') return `pohyb jednotky #${e.unit}: ${e.path.map(q => q.join(',')).join(' → ')}`
    if (e.e === 'attack') return `útok jednotky #${e.unit} z ${e.from} na ${e.to}: obránce −${e.dmgDef}, útočník −${e.dmgAtt}`
    if (e.e === 'die') return `jednotka #${e.unit} padla na ${e.x},${e.y}`
    if (e.e === 'found') return `založeno město na ${e.x},${e.y}`
    if (e.e === 'route') return `obchodní stezka ${s.cities.find(c => c.id === e.from)?.name} – ${s.cities.find(c => c.id === e.to)?.name} (${nat(e.owner)})`
    if (e.e === 'capture') return `město na ${e.x},${e.y} dobyl ${nat(e.by)}`
    if (e.e === 'spawn') return `nová jednotka #${e.unit} na ${e.x},${e.y}`
    if (e.e === 'cityShot') return `střelba z palisád ${e.from} na ${e.to}: −${e.dmg}`
    return JSON.stringify(e)
  })
  const unread = s.notes.filter(n => n.pid === ME && !seenNotes.has(n))
  for (const n of s.notes) seenNotes.add(n)
  const notes = unread.map(n => `[${n.kind}${n.act ? ', čeká na vás' : ''}] ${n.text}${n.x !== undefined ? ` (${n.x},${n.y})` : ''}`)
  // Okna, která by hra hráči otevřela: události (nový věk, odměny, Velký sněm) a první setkání s rodem.
  lastWindows = []
  for (const o of s.popups.filter(o => o.pid === ME)) lastWindows.push(o.wonder ? { title: 'Velký sněm', text: `${nat(o.wonder.by)} ${o.wonder.taken ? 'získali Velký sněm' : 'staví Velký sněm'}.${o.text ? ' ' + o.text : ''}` } : { title: o.title, text: o.text })
  s.popups = s.popups.filter(o => o.pid !== ME)
  for (const m of p.met) {
    if (metSeen.has(m) || m === s.players.length - 1) continue
    metSeen.add(m)
    const q = s.players[m], n = NATIONS[q.nation]
    lastWindows.push({ title: `První setkání: ${n.name}`, text: `Vládne jim ${n.leader}${q.personality ? `, povaha ${q.personality}` : ''}. Měst ${citiesOf(s, m).length}, skóre ${score(s, m)}, vojsko ${Math.round(militaryPower(s, m))} (vaše ${Math.round(militaryPower(s, ME))}). Vztah k vám ${q.attitude?.[ME] ?? 0}.` })
  }
  const wins = lastWindows.map(w => `[okno] ${w.title}: ${String(w.text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`)
  return [wins.length ? 'Okna (hra by je otevřela, zde jsou rovnou přečtená):\n  ' + wins.join('\n  ') : '', ev.length ? 'Události:\n  ' + ev.slice(0, 40).join('\n  ') + (ev.length > 40 ? `\n  … a dalších ${ev.length - 40}` : '') : '', notes.length ? 'Zprávy:\n  ' + notes.join('\n  ') : ''].filter(Boolean).join('\n')
}

const TOOLS = [
  { name: 'new_game', description: 'Založí novou partii (nahradí rozehranou). Hráč 0 je váš rod, ostatní vede počítač.',
    inputSchema: { type: 'object', properties: {
      nation: { type: 'string', enum: ['aur', 'khar', 'thal', 'sylv', 'tark', 'zahi', 'morv', 'lume'], description: 'Váš rod (výchozí aur).' },
      difficulty: { type: 'string', enum: ['easy', 'normal', 'hard', 'brutal'], description: 'Výchozí normal.' },
      scenario: { type: 'string', enum: ['valley', 'islands', 'random'], description: 'Mapa (výchozí valley).' },
      seed: { type: 'number', description: 'Semínko mapy a náhody; stejné semínko = stejná partie.' },
      nations: { type: 'number', description: 'Počet rodů ve hře, 2–8 (výchozí 3). Soupeři hrají každý podle povahy svého rodu jako ve hře z rozhraní.' },
    } },
    run: a => { s = createGame(a.nation ?? 'aur', a.difficulty ?? 'normal', a.scenario ?? 'valley', a.seed, 0, [], { nations: a.nations ?? 3 }); fresh(); return summary() } },
  { name: 'state', description: 'Přehled partie z pohledu hráče 0: zdroje, města, jednotky, soupeři a co čeká na rozhodnutí.',
    inputSchema: { type: 'object', properties: {} }, run: () => { need(); return summary() } },
  { name: 'command', description: 'Provede příkaz hry za hráče 0 (stejné příkazy jako rozhraní hry) a vrátí výsledek, události a nové zprávy. Příklady: {"t":"move","unit":3,"x":10,"y":7} · {"t":"found","unit":1} · {"t":"attack","unit":3,"x":11,"y":7} · {"t":"swap","unit":3,"with":4} · {"t":"order","unit":3,"o":"fortify"} · {"t":"work","unit":5,"job":"farm"} · {"t":"build","city":12,"item":{"kind":"building","id":"totem"}} · {"t":"build","city":12,"item":{"kind":"project","id":"wealth"}} · {"t":"trade","unit":7,"city":12} · {"t":"research","tech":"pottery"} · {"t":"war","vs":1} · {"t":"oakPlant","x":10,"y":7} (Projekt Starý dub: zasadí sazenici na vlastní pole, věda pak jde do stromu) · {"t":"oakWork","on":false} (věda zpět do výzkumu; true = do stromu) · {"t":"site","city":12,"tile":345} (pole pro rozestavěný prak, kterékoli volné pole rodu) · {"t":"acorn","from":345,"x":20,"y":9} (odpal obřího žaludu z praku na poli 345) · {"t":"endTurn"}. Úplný seznam je v src/game/commands.ts.',
    inputSchema: { type: 'object', properties: { cmd: { type: 'object', description: 'Příkaz hry; pole t určuje druh.' } }, required: ['cmd'] },
    run: a => { need(); const r = exec(s, ME, a.cmd); const what = aftermath(); publish(lastEvents, a.cmd?.t === 'endTurn'); return `${r.ok ? 'OK' : 'ODMÍTNUTO'}${r.text ? `: ${r.text}` : r.ok ? '' : ' (pravidla neudala důvod – zkontrolujte id, souřadnice a stav přes unit, city nebo tile)'}\n${what}`.trim() } },
  { name: 'end_turn', description: 'Ukončí tah hráče 0 a nechá odehrát soupeře; s count víckrát za sebou. S auto: true za hráče 0 předtím pokaždé zahraje počítač (rychlý posun partie dopředu).',
    inputSchema: { type: 'object', properties: { count: { type: 'number', description: 'Kolik tahů (výchozí 1, nejvýš 200).' }, auto: { type: 'boolean', description: 'Za hráče 0 hraje počítač.' }, force: { type: 'boolean', description: 'Ukončit tah, i když něco čeká na rozhodnutí (výzkum, stavba, tradice, nabídka, povýšení). Bez toho se takový tah neukončí.' } } },
    run: a => {
      need()
      const n = Math.max(1, Math.min(200, a.count ?? 1))
      // Stejně jako tlačítko konce tahu ve hře: dokud něco čeká na rozhodnutí, tah se neukončí (jednotky bez rozkazu nevadí).
      const open = a.auto || a.force ? [] : pending().filter(w => !w.startsWith('jednotky bez rozkazu') && !w.includes(' neroste, potřebuje '))
      if (open.length) return `Tah NEUKONČEN, čeká na rozhodnutí: ${open.join('; ')}.\nRozhodněte, nebo zavolejte end_turn s force: true.`
      let done = 0
      for (; done < n && !s.over; done++) {
        if (a.auto) { aiTurn(s, ME); endTurn(s) }
        else { const r = exec(s, ME, { t: 'endTurn' }); if (!r.ok) return `Tah ukončit nejde: ${r.text ?? 'neznámý důvod'}\n${summary()}` }
      }
      const what = aftermath()
      // Víc tahů najednou se nepřehrává, divák uvidí až výsledek.
      publish(done === 1 ? lastEvents : [], true)
      return `Odehráno tahů: ${done}.\n${n === 1 ? what : what.split('\n').slice(-40).join('\n')}\n\n${summary()}`
    } },
  { name: 'city', description: 'Podrobnosti města hráče 0 a seznam toho, co může stavět (jednotky, budovy, projekty) s cenami.',
    inputSchema: { type: 'object', properties: { id: { type: 'number' } }, required: ['id'] },
    run: a => {
      need(); const c = cityById(s, a.id); if (!c) throw new Error('Takové město neexistuje.')
      const p = s.players[c.owner], y = cityYields(s, c)
      const opts = c.owner === ME ? availableBuilds(s, c).map(it => { const why = it.kind === 'project' ? '' : buyItemBlock(s, c, it); return `  ${it.kind}:${it.id} – ${itemName(it)}${it.kind === 'project' ? '' : ` (${itemCost(it, p, c)} výroby, ${Math.max(1, Math.ceil(itemCost(it, p, c) / Math.max(1, y.prod)))} tahů; koupě ${buyItemCost(s, c, it)} zl.${why && !why.startsWith('Chybí žaludy') ? ` – nejde: ${why}` : ''})`}` }) : []
      return [cityLine(c), `Vlastník: ${nat(c.owner)} · životy ${c.hp} · obdělávaná pole: ${c.worked.map(xy).join(' ')}`, ...(c.owner === ME ? ['Území: ' + landLine(c)] : []), ...(opts.length ? [`Může stavět (máte ${p.gold} zl.):`, ...opts] : [])].join('\n')
    } },
  { name: 'unit', description: 'Podrobnosti jednotky: kam letos dojde a na koho může zaútočit (s odhadem škod).',
    inputSchema: { type: 'object', properties: { id: { type: 'number' } }, required: ['id'] },
    run: a => {
      need(); const u = unitById(s, a.id); if (!u) throw new Error('Taková jednotka neexistuje.')
      const d = UNITS[u.type], out = [unitLine(u), `Vlastník: ${nat(u.owner)} · síla ${d.str ?? 0}${d.ranged ? `, střelba ${d.ranged} na ${d.range}` : ''} `]
      if (u.owner === ME) {
        out.push(`Dojde na: ${reachable(s, u).map(xy).join(' ') || '(nikam)'}`)
        const targets = []
        for (const [x, y] of tilesWithin(s, u.x, u.y, d.ranged ? d.range : 1)) { const pv = previewAttack(s, u, x, y); if (pv) targets.push(`${x},${y} (obránci −${pv.dmgDef}, vám −${pv.dmgAtt}${pv.needWar >= 0 ? ', znamená válku' : ''})`) }
        out.push(`Může zaútočit na: ${targets.join('; ') || '(nikoho)'}`)
      }
      return out.join('\n')
    } },
  { name: 'tile', description: 'Co je na poli: terén, výnosy, vylepšení, surovina, vlastník, město a jednotky.',
    inputSchema: { type: 'object', properties: { x: { type: 'number' }, y: { type: 'number' } }, required: ['x', 'y'] },
    run: a => {
      need(); if (!inMap(s, a.x, a.y)) throw new Error('Pole je mimo mapu.')
      const i = idx(s, a.x, a.y), t = s.tiles[i], y = tileYield(s, i, ME), city = s.cities.find(c => c.x === a.x && c.y === a.y)
      return [`${a.x},${a.y}: ${TERRAIN[t.t].name}${t.forest ? ', les' : ''}${t.river ? ', řeka' : ''}${t.road ? ', stezka' : ''}${t.res ? `, surovina ${t.res}` : ''}${t.imp ? `, vylepšení ${t.imp}${t.ruin ? ' (vypleněné)' : ''}` : ''}${t.special ? `, ${t.special}` : ''}${oakAt(s, i) ? `, Starý dub (${nat(oakAt(s, i).owner)}, ${oakStageName(oakAt(s, i))})` : ''}${slingAt(s, i) ? `, žaludový prak (${nat(slingAt(s, i).owner)})` : ''}${isWild(s, t) ? `, zdivočelý hvozd do tahu ${t.wild}` : ''}`,
        `Výnos: jídlo ${y.food}, výroba ${y.prod}, žaludy ${y.gold} · území: ${t.owner >= 0 ? nat(t.owner) : 'nikoho'}${s.players[ME].explored[i] ? '' : ' · (hráč 0 pole ještě neprozkoumal)'}`,
        s.tiles[i].owner === ME ? `Hrabáči tu mohou: ${tileJobs(s, i, ME).map(j => `${j.job} (${j.name}${j.effect ? `, ${j.effect}` : ''}, ${j.turns} t.)${j.ok ? '' : ` – nejde: ${j.why}`}`).join('; ') || 'nic'}${recommendJob(s, i, ME) ? ` · rádce doporučuje: ${recommendJob(s, i, ME)}` : ''}` : '',
        city ? 'Město: ' + cityLine(city) : '', ...unitsAt(s, a.x, a.y).map(u => `Jednotka (${nat(u.owner)}): ${unitLine(u)}`)].filter(Boolean).join('\n')
    } },
  { name: 'map', description: 'Textová mapa výřezu kolem pole (výchozí kolem hlavního města, poloměr 8). all: true ukáže i to, co hráč 0 nezná.',
    inputSchema: { type: 'object', properties: { x: { type: 'number' }, y: { type: 'number' }, radius: { type: 'number' }, all: { type: 'boolean' } } },
    run: a => { need(); const c = citiesOf(s, ME)[0] ?? unitsOf(s, ME)[0]; return mapText(a.x ?? c?.x ?? (s.W >> 1), a.y ?? c?.y ?? (s.H >> 1), Math.max(1, Math.min(40, a.radius ?? 8)), !!a.all) } },
  { name: 'save', description: 'Uloží rozehranou partii do souboru (JSON).',
    inputSchema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
    run: a => { need(); writeFileSync(a.path, serialize(s)); return `Uloženo do ${a.path}.` } },
  { name: 'load', description: 'Načte partii ze souboru uloženého nástrojem save, nebo z balíčku pro diagnostiku staženého ze hry (Menu → Diagnostika).',
    inputSchema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
    run: a => {
      // Umí i balíček pro diagnostiku stažený ze hry (Menu → Diagnostika): partie je v něm pod klíčem save, záznam se uloží vedle.
      let text = readFileSync(a.path, 'utf8'), head = ''
      const raw = JSON.parse(text)
      if (raw?.kind === 'stary-dub-diag') {
        text = JSON.stringify(raw.save)
        head = `Balíček pro diagnostiku: sestavení ${raw.build}, staženo ${raw.when}, tah ${raw.turn}, hráč ${raw.me}${raw.net ? `, síťová hra (${raw.net})` : ''}; zobrazení ${JSON.stringify(raw.settings)}.\n`
        if (raw.log) { writeFileSync(a.path + '.log.txt', raw.log); head += `Ladicí záznam (${raw.log.split('\n').length} řádků) uložen do ${a.path}.log.txt.\n` } else head += 'Ladicí záznam v balíčku není (hráč ho neměl zapnutý).\n'
      }
      const g = deserialize(text); if (!g) throw new Error('Soubor není platná uložená hra této verze.'); s = g; fresh(); return head + summary()
    } },
  { name: 'screenshot', description: 'Snímek rozehrané partie tak, jak ji vykreslí hra v prohlížeči. Potřebuje běžící vývojový server (npm run dev). Vrací obrázek PNG.',
    inputSchema: { type: 'object', properties: {
      url: { type: 'string', description: 'Adresa vývojového serveru (výchozí http://localhost:5173).' },
      x: { type: 'number', description: 'Pole uprostřed záběru (výchozí hlavní město).' }, y: { type: 'number' },
      zoom: { type: 'number', description: 'Přiblížení 1–5 (výchozí 3).' },
      reveal: { type: 'boolean', description: 'Odkrýt celou mapu (jen ve snímku, partii to nemění).' },
      fine: { type: 'boolean', description: 'Grafika: true = více pixelů, false = méně pixelů (výchozí true).' },
      scale: { type: 'number', description: 'Hustota snímku: 1 = 1280×800 (výchozí, menší obrázek), 2 = 2560×1600 (ostrá jemná grafika jako na displeji s dvojnásobnou hustotou).' },
    } },
    run: async a => {
      need()
      const { chromium } = await import('playwright')
      const url = a.url ?? 'http://localhost:5173'
      const browser = await chromium.launch()
      try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: a.scale === 2 ? 2 : 1 })
        await page.addInitScript(([key, save, fine]) => { localStorage.setItem(key, save); localStorage.setItem('stary-dub-fine', fine ? '1' : '0') }, [`stary-dub-save-v${s.version}`, serialize(s), a.fine !== false])
        await page.goto(url, { timeout: 8000 }).catch(() => { throw new Error(`Vývojový server na ${url} neodpovídá. Spusťte npm run dev, nebo zadejte jeho adresu v url.`) })
        await page.waitForFunction(() => window.game?.isRunning, null, { timeout: 15000 })
        await page.click('[data-a="m-continue"]')
        await page.waitForTimeout(900)
        await page.evaluate(() => { const h = window.app.hud; for (let k = 0; k < 6 && h.modalOpen; k++) h.closeModal() })
        const c = citiesOf(s, ME)[0] ?? unitsOf(s, ME)[0]
        await page.evaluate(([x, y, zoom, reveal]) => {
          const app = window.app, st = app.state, p = st.players[app.me]
          if (reveal) { p.explored.fill(1); p.visible.fill(1) }
          app.select(null); app.scene.syncAll(); app.scene.zoomBy(zoom - app.scene.zoom); app.scene.centerOn(x, y, false)
        }, [a.x ?? c?.x ?? 0, a.y ?? c?.y ?? 0, Math.max(1, Math.min(5, a.zoom ?? 3)), !!a.reveal])
        await page.waitForTimeout(700)
        const png = await page.screenshot()
        return { image: png.toString('base64') }
      } finally { await browser.close() }
    } },
]

// ---------------------------------------------------------------- protokol MCP (JSON-RPC 2.0 po řádcích)
const send = msg => process.stdout.write(JSON.stringify(msg) + '\n')
async function handle(m) {
  if (m.method === 'initialize') return { protocolVersion: m.params?.protocolVersion ?? '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'stary-dub', version: '0.1.0' }, instructions: 'Nástroje pro hraní a zkoušení hry Starý dub přímo nad jejími pravidly. Začněte new_game, pak state; hraje se nástrojem command a tahy se ukončují end_turn. Souřadnice polí jsou x,y od levého horního rohu.' }
  if (m.method === 'ping') return {}
  if (m.method === 'tools/list') return { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) }
  if (m.method === 'tools/call') {
    const tool = TOOLS.find(t => t.name === m.params?.name)
    if (!tool) throw Object.assign(new Error(`Neznámý nástroj: ${m.params?.name}`), { code: -32602 })
    try {
      const out = await tool.run(m.params.arguments ?? {})
      return { content: [typeof out === 'string' ? { type: 'text', text: out } : { type: 'image', data: out.image, mimeType: 'image/png' }] }
    } catch (e) {
      // Chyba nástroje se vrací jako výsledek, aby ji agent viděl a mohl zareagovat.
      return { content: [{ type: 'text', text: `Chyba: ${e?.message ?? e}` }], isError: true }
    }
  }
  throw Object.assign(new Error(`Neznámá metoda: ${m.method}`), { code: -32601 })
}
createInterface({ input: process.stdin }).on('line', async line => {
  if (!line.trim()) return
  let m
  try { m = JSON.parse(line) } catch { send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Neplatný JSON' } }); return }
  if (m.id === undefined) return // oznámení (např. notifications/initialized) odpověď nečekají
  try { send({ jsonrpc: '2.0', id: m.id, result: await handle(m) }) }
  catch (e) { send({ jsonrpc: '2.0', id: m.id, error: { code: e.code ?? -32603, message: e.message } }) }
})
