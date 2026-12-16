// Okno Obchod: mapka se stezkami a soupis toho, co která stezka a směna nosí oběma stranám.
import { NATIONS, RESOURCES, TECHS, TRADE } from '../game/data.ts'
import { TRADABLE } from '../game/diplo.ts'
import { citiesOf, playerIncome, resourceVisible, UNITS_PER_SOURCE } from '../game/rules.ts'
import { ALLY, STATE_KINDS } from '../game/states.ts'
import { cityTradeTargets, routeFree, routePath, routeSlots, routeValue, routeYield, routesOf, tradeTargets, traderHome, yieldText, type RouteYield } from '../game/trade.ts'
import { barbId, type City, type Route } from '../game/types.ts'
import type { Hud } from './hud.ts'
import { NB, UI, esc, ic, signed, tip, turnsWord } from './hud.ts'

const GOLD = '#ffd23a'

export function showTrade(h: Hud): void {
  const s = h.s, my = h.my, me = h.me
  const city = (id: number) => s.cities.find(c => c.id === id)
  const resIc = (r: string) => `<i class="resic" style="background-image:url(${UI}r_${r}${r === 'gold' ? '_b' : ''}.png)"></i>`
  const gain = (y: RouteYield) => `${ic('gold', 's')}+${y.gold}${y.goods ? ` ${ic(STATE_KINDS[y.goods[0]].icon, 's')}+${y.goods[1]}` : ''}`
  /** Jméno sídla v barvě toho, komu patří. */
  const nm = (c: City | undefined) => !c ? '?' : `<span style="color:${c.state ? NATIONS.free.css : NATIONS[s.players[c.owner].nation].css}">${esc(c.name)}</span>`
  const who = (c: City) => c.state ? `${STATE_KINDS[c.state.kind].name} kmen` : c.owner === my ? 'vaše sídlo' : NATIONS[s.players[c.owner].nation].name
  const parts = (y: RouteYield) => y.parts.map(([n, v]) => `${n}: +${v}`).join('\n')
  // Stezky, o kterých hráč ví: vlastní a cizí do jeho sídel. Číslo řádku je i číslo na mapce.
  const mine = routesOf(s, my), into = s.routes.filter(r => r.owner !== my && city(r.to)?.owner === my && !city(r.to)?.state)
  const numbered: Route[] = [...mine, ...into]
  const row = (r: Route, n: number) => {
    const a = city(r.from), b = city(r.to), y = routeYield(s, r), own = r.owner === my
    if (!a || !b) return ''
    const carried = own && b.owner !== my ? TRADABLE.filter(res => resourceVisible(me, res) && s.tiles.some(t => t.city === b.id && t.res === res)) : []
    const stop = y.idle ? `<span class="idle"${tip(`Stezka stojí|${y.idle}.`)}>${ic('warn', 's')}stojí</span>` : ''
    let meCell: string, themCell: string
    if (own) {
      meCell = stop || `<span${tip(`Co nosí vám|${parts(y)}\nCelkem ${yieldText(y)} za tah.`)}>${gain(y)}</span>${carried.map(res => `<span${tip(`Přiváží surovinu: ${RESOURCES[res].name.toLowerCase()}|Uživí ${UNITS_PER_SOURCE} jednotky, dokud stezka běží.`)}>${resIc(res)}</span>`).join('')}`
      themCell = b.state ? `<span${tip(`${b.name}|Dokud stezka běží, přidá bod vztahu každých ${TRADE.tribeRel} tahů, nejvýš do ${ALLY} bodů.`)}>vztah ${b.state.rel[my] ?? 0}${NB}/${NB}${ALLY}</span>`
        : b.owner === my ? '<span class="sub">–</span>' : y.partner ? `${ic('gold', 's')}+${y.partner}` : '<span class="sub">0</span>'
    } else {
      meCell = y.partner ? `${ic('gold', 's')}+${y.partner}` : stop
      themCell = y.idle ? '<span class="sub">0</span>' : gain(y)
    }
    return `<tr data-a="ov-tile" data-v="${r.path[Math.floor(r.path.length / 2)]}"${tip('Kliknutím stezku ukážete na mapě.')}><td><b class="num" style="--c:${own ? GOLD : NATIONS[s.players[r.owner].nation].css}">${n}</b></td>
      <td>${nm(a)} → ${nm(b)}<small>${esc(own ? who(b) : `stezka rodu ${NATIONS[s.players[r.owner].nation].name}`)}</small></td><td>${meCell}</td><td>${themCell}</td>
      <td>${own ? `<button class="btn small danger" data-a="route-cancel" data-v="${r.from}:${r.to}"${tip('Zrušit stezku|Uvolní místo pro jinou, výnosnější stezku. Krosnář se nevrátí.')}>✕</button>` : ''}</td></tr>`
  }
  const deals = s.deals.filter(d => d.seller === my || d.buyer === my).map(d => {
    const sell = d.seller === my, other = s.players[sell ? d.buyer : d.seller], left = d.until - s.turn
    const good = `${resIc(d.res)}${esc(RESOURCES[d.res].name.toLowerCase())}`
    return `<tr><td></td><td>${sell ? 'Prodáváte' : 'Kupujete'}: ${good}<small><span style="color:${NATIONS[other.nation].css}">${esc(NATIONS[other.nation].name)}</span>, ještě ${left}${NB}${turnsWord(left)}</small></td>
      <td>${sell ? `${ic('gold', 's')}+${d.gpt}` : good}</td><td>${sell ? good : `${ic('gold', 's')}+${d.gpt}`}</td><td></td></tr>`
  }).join('')
  // Kam zavést další stezku. Stojí-li někde krosnář, nabízí se přesně jeho cíle (jako v jeho panelu) a klik ho tam pošle;
  // bez krosnáře jen rada, ze kterého sídla by se stezka vyplatila nejvíc.
  let next = ''
  if (routeFree(s, my) > 0) {
    const cand = (home: City, to: City, y: RouteYield, attr: string, hint: string) => `<tr ${attr}${tip(`Stezka ${home.name} – ${to.name}|${parts(y)}\n${hint}`)}><td></td><td>${nm(home)} → ${nm(to)}<small>${esc(who(to))}</small></td><td>${gain(y)}</td><td>${to.state ? 'vztah' : y.partner ? `${ic('gold', 's')}+${y.partner}` : '<span class="sub">–</span>'}</td><td></td></tr>`
    const traders = s.units.filter(u => u.owner === my && u.type === 'trader' && u.tradeTo === undefined)
    for (const u of traders) {
      const home = traderHome(s, u), tg = home ? tradeTargets(s, u) : []
      if (!home || !tg.length) continue
      next += `<h4>${esc(`Kam poslat krosnáře ze sídla ${home.name}`)}</h4><table class="tradetab">${tg.map(c => cand(home, c.city, routeValue(s, my, home, c.city, routePath(s, my, home, c.city)!), `data-a="trade-send" data-v="${u.id}:${c.city.id}"`, 'Kliknutím sem krosnáře pošlete: dojde k sídlu, stezku založí a tím zanikne.')).join('')}</table>`
    }
    if (!next) {
      const best = new Map<number, { home: City; to: City; y: RouteYield }>()
      for (const home of citiesOf(s, my)) for (const t of cityTradeTargets(s, my, home)) {
        const y = routeValue(s, my, home, t.city, routePath(s, my, home, t.city)!), b = best.get(t.city.id)
        if (!b || t.worth > b.y.gold + (b.y.goods?.[1] ?? 0)) best.set(t.city.id, { home, to: t.city, y })
      }
      const top = [...best.values()].sort((a, b) => b.y.gold + (b.y.goods?.[1] ?? 0) - a.y.gold - (a.y.goods?.[1] ?? 0)).slice(0, 3)
      if (top.length) next = `<h4>Kde by se stezka vyplatila</h4><p class="sub">${esc('Krosnáře teď nemáte. Stezka vede ze sídla, které ho postaví.')}</p><table class="tradetab">${top.map(c => cand(c.home, c.to, c.y, `data-a="ov-tile" data-v="${c.to.y * s.W + c.to.x}"`, `Postavte v sídle ${c.home.name} krosnáře a pošlete ho sem. Kliknutím sídlo ukážete na mapě.`)).join('')}</table>`
    }
  }
  const inc = playerIncome(s, my), slots = routeSlots(s, my)
  const head = !slots ? `<p class="sub">${esc(`Obchodní stezky zpřístupní technologie ${TECHS[TRADE.tech].name}: sídlo pak postaví krosnáře, který stezku zavede.`)}</p>`
    : `<p>${esc('Stezky')} <b>${signed(inc.routes)}</b>${ic('gold', 's')}${esc(' za tah')} · ${esc(`obsazeno ${mine.length} z ${slots}`)}${inc.trade ? ` · ${esc('směna surovin')} <b>${signed(inc.trade)}</b>${ic('gold', 's')}` : ''}</p>`
  const th = '<tr><th></th><th>Odkud kam</th><th>Vám</th><th>Druhé straně</th><th></th></tr>'
  h.open('trade', `${ic('trade')}Obchod`, `${head}
    <canvas class="trademap"></canvas>
    ${numbered.length ? `<h4>Obchodní stezky</h4><table class="tradetab">${th}${numbered.map((r, k) => row(r, k + 1)).join('')}</table>` : slots ? `<p class="sub">${esc('Zatím žádná stezka nevede od vás ani k vám.')}</p>` : ''}
    ${deals ? `<h4>Směna surovin</h4><table class="tradetab">${th}${deals}</table>` : ''}
    ${next}`, undefined, '640px')
  const cv = document.querySelector<HTMLCanvasElement>('#modal canvas.trademap')
  if (!cv) return
  // Mapka: ztlumená krajina, na ní trasy s čísly řádků; šipka míří k cílovému sídlu.
  const cw = Math.max(4, Math.min(10, Math.floor(590 / (s.W + 0.5))))
  cv.width = 8 + Math.ceil((s.W + 0.5) * cw); cv.height = 6 + s.H * cw
  const g = cv.getContext('2d')!
  g.fillStyle = '#0b1020'; g.fillRect(0, 0, cv.width, cv.height)
  h.paintMap(g, cw, false)
  g.fillStyle = '#0b1020a6'; g.fillRect(0, 0, cv.width, cv.height)
  const at = (i: number): [number, number] => { const x = i % s.W, y = (i / s.W) | 0; return [4 + x * cw + (y & 1) * cw / 2 + cw / 2, 3 + y * cw + cw / 2] }
  const draw = (r: Route, col: string, n: number) => {
    const pts = r.path.filter(i => me.explored[i]).map(at)
    if (pts.length < 2) return
    for (const [w, c] of [[4, '#0b1020'], [2, col]] as [number, string][]) {
      g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'
      g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke()
    }
    // Šipka u cíle.
    const [ex, ey] = pts[pts.length - 1], [qx, qy] = pts[Math.max(0, pts.length - 3)], ang = Math.atan2(ey - qy, ex - qx)
    g.fillStyle = col; g.beginPath()
    g.moveTo(ex, ey); g.lineTo(ex - 9 * Math.cos(ang - 0.45), ey - 9 * Math.sin(ang - 0.45)); g.lineTo(ex - 9 * Math.cos(ang + 0.45), ey - 9 * Math.sin(ang + 0.45)); g.closePath(); g.fill()
    if (!n) return
    const [mx, my2] = pts[Math.floor(pts.length / 2)]
    g.fillStyle = '#0b1020'; g.beginPath(); g.arc(mx, my2, 8, 0, 7); g.fill()
    g.strokeStyle = col; g.lineWidth = 2; g.stroke()
    g.fillStyle = col; g.font = 'bold 11px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), mx, my2 + 0.5)
  }
  // Cizí stezky mezi jinými stranami jen tence, ať je vidět, kudy obchod teče.
  for (const r of s.routes) if (!numbered.includes(r) && r.owner !== barbId(s)) { g.globalAlpha = 0.55; draw(r, NATIONS[s.players[r.owner].nation].css, 0); g.globalAlpha = 1 }
  numbered.forEach((r, k) => draw(r, r.owner === my ? GOLD : NATIONS[s.players[r.owner].nation].css, k + 1))
}
