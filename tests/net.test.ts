// Síťová hra: hostitel a dva hráči spojení v paměti hrají stejnou hru a musí se shodnout na stavu.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exec, type Command } from '../src/game/commands.ts'
import { canAct, createGame, deserialize, humanSeats, readSaveFile, saveFileText, seatIn, seatOut, serialize, stateHash } from '../src/game/state.ts'
import type { GameState } from '../src/game/types.ts'
import { cleanCode, ClientSession, HostSession, roomCode, type HostEnd, type Link, type Lobby, type Msg, type NetGame } from '../src/net/session.ts'

const tick = (ms = 5) => new Promise(r => setTimeout(r, ms))
/** Počká, až podmínka platí (nejdéle 2 s). */
async function until(ok: () => boolean, what = 'podmínka'): Promise<void> {
  for (let k = 0; k < 400; k++) { if (ok()) return; await tick(5) }
  assert.fail(`nedočkal jsem se: ${what}`)
}

/** Dvojice propojených konců; zprávy chodí se zpožděním a v pořadí jako po síti. */
function pair(): [Link, Link] {
  let open = true
  const mk = (): Link => ({ send: () => {}, close: () => {}, onMessage: () => {}, onClose: () => {} })
  const a = mk(), b = mk()
  const wire = (from: Link, to: Link) => {
    from.send = (m: Msg) => { const copy = JSON.parse(JSON.stringify(m)) as Msg; setTimeout(() => { if (open) to.onMessage(copy) }, 0) }
    from.close = () => { if (!open) return; open = false; setTimeout(() => { a.onClose(); b.onClose() }, 0) }
  }
  wire(a, b); wire(b, a)
  return [a, b]
}

class Seat implements NetGame {
  s: GameState | null = null
  seat = -1
  loads = 0
  log: string[] = []
  net!: HostSession | ClientSession
  lobby: Lobby | null = null
  closed = ''
  /** Smí si hráč po zavření nechat žeton místa (hra už běžela)? */
  keep: boolean | undefined
  chat: string[] = []
  rings: number[] = []
  ev = { lobby: (l: Lobby) => { this.lobby = l }, status: (t: string) => { this.log.push(t) }, closed: (w: string, keep?: boolean) => { this.closed = w; this.keep = keep }, chat: (from: number, text: string) => { this.chat.push(`${from}:${text}`) }, ring: (from: number) => { this.rings.push(from) }, rejoined: (seat: number) => { const c: Command = { t: 'back' }; if (this.s?.players[seat]?.away && exec(this.s, seat, c).ok) (this.net as HostSession).local(seat, c) } }
  replays = 0
  async apply(pid: number, cmd: Command, hashed: boolean, at?: () => void) { await tick(this.lag); exec(this.s!, pid, cmd); at?.(); const h = hashed ? this.hash() : ''; await tick(1); return h }
  /** Zdržení před provedením cizího příkazu (jako když hostiteli dobíhá animace). */
  lag = 0
  async replay(base: string, confirmed: { pid: number; cmd: Command }[], pending: Command[], seat: number) {
    const s = deserialize(base)!
    for (const c of confirmed) exec(s, c.pid, c.cmd)
    for (const c of pending) exec(s, seat, c)
    this.s = s; this.replays++
  }
  hash() { return stateHash(this.s!) }
  snapshot() { return serialize(this.s!) }
  load(json: string, seat: number) { this.s = deserialize(json); this.seat = seat; this.loads++ }
  /** Místní hráč zadá příkaz. */
  cmd(c: Command) {
    this.net.predict()
    const r = exec(this.s!, this.seat, c)
    this.net.local(this.seat, c, c.t === 'endTurn' ? this.hash() : undefined)
    return r
  }
}

function room(max = 3) {
  const end: HostEnd = { onLink: () => {}, close: () => {} }
  const host = new Seat()
  host.seat = 0
  const hs = new HostSession(end, { code: 'ABCDE', name: 'Host', token: 'h', max, info: 'zkouška', version: '1' }, host, host.ev)
  host.net = hs
  const links: Link[] = []
  const join = (name: string, token = name, version = '1') => {
    const g = new Seat()
    const cs = new ClientSession(async () => { const [a, b] = pair(); links.push(a); end.onLink(b); return a }, { name, token, version }, g, g.ev)
    cs.retryMs = 80
    g.net = cs
    return { g, cs }
  }
  const all: Seat[] = [host]
  const start = async (simul = false) => {
    host.s = createGame(hs.lobby().members[0].nation, 'normal', 'valley', 77, 0, hs.lobby().members.slice(1).map(m => m.nation), { nations: 4, simul })
    hs.start()
    await until(() => all.every(g => g.s), 'všichni mají stav')
  }
  /** Všichni mají stejný stav. */
  const same = () => all.every(g => g.s) && new Set(all.map(g => g.hash())).size === 1
  const joinIn = async (name: string) => { const j = join(name); all.push(j.g); await j.cs.open(); await until(() => j.g.lobby !== null, 'místnost'); return j }
  return { host, hs, join, joinIn, start, links, same, all }
}

/** Hráč na tahu založí město (má-li stěhovavé), nastaví výzkum a ukončí tah. */
function playTurn(g: Seat) {
  const s = g.s!
  const settler = s.units.find(u => u.owner === g.seat && u.type === 'settler')
  if (settler) g.cmd({ t: 'found', unit: settler.id })
  const scout = s.units.find(u => u.owner === g.seat && u.type === 'scout')
  if (scout) g.cmd({ t: 'order', unit: scout.id, o: 'auto' })
  g.cmd({ t: 'endTurn' })
}

test('kód místnosti', () => {
  assert.match(roomCode(), /^[A-Z2-9]{5}$/)
  assert.equal(cleanCode(' ab-cd e9 '), 'ABCDE')
})

test('místnost: připojení, výběr rodu, plná hra, jiná verze', async () => {
  const r = room(2)
  const a = r.join('Anna')
  await a.cs.open()
  await until(() => r.hs.lobby().members.length === 2 && a.g.lobby?.members.length === 2, 'Anna v místnosti')
  assert.equal(a.g.lobby!.you, 1)
  assert.notEqual(a.g.lobby!.members[1].nation, a.g.lobby!.members[0].nation)
  // Obsazený rod vybrat nejde, volný ano (zprávy jdou po jednom spojení v pořadí, druhá volba tedy přijde po první).
  a.cs.pick(r.hs.lobby().members[0].nation)
  a.cs.pick('lume')
  await until(() => r.hs.lobby().members[1].nation === 'lume' && a.g.lobby!.members[1].nation === 'lume', 'volba rodu')
  assert.notEqual(r.hs.lobby().members[1].nation, r.hs.lobby().members[0].nation)
  const b = r.join('Bob')
  await b.cs.open()
  await until(() => b.g.closed !== '', 'odmítnutí plné hry')
  assert.match(b.g.closed, /plná/)
  const c = r.join('Cyril', 'c', '2')
  await c.cs.open()
  await until(() => c.g.closed !== '', 'odmítnutí jiné verze')
  assert.match(c.g.closed, /verzi/)
  // Odchod z místnosti uvolní místo.
  a.cs.close()
  await until(() => r.hs.lobby().members.length === 1, 'uvolnění místa')
})

test('místnost: změna jména a potvrzení připravenosti', async () => {
  const r = room()
  const a = await r.joinIn('Anna')
  const me = () => a.g.lobby!.members[1]
  a.cs.rename('  Anežka z velmi dlouhého hvozdu ')
  a.cs.prepare(true)
  await until(() => !!me().prepared, 'připravena')
  assert.equal(me().name, 'Anežka z velmi dlouh')
  assert.equal(r.hs.lobby().members[0].prepared, undefined)
  r.hs.rename('Kuba')
  a.cs.rename(' ')
  a.cs.prepare(false)
  await until(() => !me().prepared, 'zase nepřipravena')
  assert.deepEqual(a.g.lobby!.members.map(m => m.name), ['Kuba', 'Hráč'])
  // Po výpadku se hráč ohlásí novým jménem a připravenost potvrzuje znovu.
  a.cs.rename('Anežka')
  a.cs.prepare(true)
  await until(() => !!me().prepared, 'znovu připravena')
  r.links[0].close()
  await until(() => r.hs.lobby().members.length === 1, 'výpadek')
  await until(() => r.hs.lobby().members.length === 2, 'návrat')
  assert.equal(r.hs.lobby().members[1].name, 'Anežka')
  assert.equal(r.hs.lobby().members[1].prepared, undefined)
})

test('tři hráči po síti hrají stejnou hru', async () => {
  const r = room()
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start()
  const seats = [r.host, a.g, b.g]
  assert.deepEqual(seats.map(g => g.seat), [0, 1, 2])
  assert.equal(seats[0].s!.players.filter(p => p.human).length, 3)
  for (let k = 0; k < 18; k++) {
    const cur = r.host.s!.cur
    // Kdo není na tahu, příkaz neprosadí.
    assert.equal(exec(seats[(cur + 1) % 3].s!, (cur + 1) % 3, { t: 'endTurn' }).ok, false)
    playTurn(seats[cur])
    await until(r.same, `shoda v kroku ${k}`)
    assert.equal(seats[1].s!.cur, r.host.s!.cur)
  }
  assert.equal(r.host.s!.turn, 7)
  assert.ok(r.host.s!.cities.length >= 3)
  assert.equal(a.g.loads, 1)
  assert.equal(b.g.loads, 1)
})

test('rozejití stavu se opraví stavem od hostitele', async () => {
  const r = room()
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start()
  const seats = [r.host, a.g, b.g]
  b.g.s!.players[2].gold += 5
  playTurn(r.host); await until(() => b.g.loads === 2 && r.same(), 'oprava u Boba')
  // Rozejde se hráč, který je sám na tahu: pozná to hostitel podle otisku u konce tahu.
  a.g.s!.players[1].gold += 9
  playTurn(a.g); await until(() => a.g.loads === 2 && r.same(), 'oprava u Anny')
  playTurn(b.g); await until(r.same, 'shoda')
  assert.equal(seats.length, 3)
  assert.equal(r.host.s!.turn, 2)
})

test('výpadek spojení: hostitel odehraje tah za hráče, ten se vrátí a pokračuje', async () => {
  const r = room()
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start()
  const seats = [r.host, a.g, b.g]
  playTurn(r.host); await until(r.same, 'shoda')
  r.links[0].close()
  await until(() => !r.hs.online(1) && b.g.lobby!.members[1].online === false, 'výpadek')
  // Anna je na tahu a není tu: hostitel její tah ukončí.
  assert.equal(r.host.s!.cur, 1)
  assert.ok(r.hs.idle)
  exec(r.host.s!, 1, { t: 'endTurn' })
  r.hs.local(1, { t: 'endTurn' }, r.host.hash())
  await until(() => r.hs.online(1) && a.g.loads === 2 && r.same(), 'návrat')
  playTurn(b.g); await until(r.same, 'shoda')
  playTurn(r.host); await until(r.same, 'shoda')
  playTurn(a.g); await until(r.same, 'shoda')
  assert.equal(seats.length, 3)
  assert.equal(r.host.s!.turn, 2)
  // Do rozehrané hry se nikdo cizí nedostane.
  const c = r.join('Cyril')
  await c.cs.open()
  await until(() => c.g.closed !== '', 'odmítnutí v rozehrané hře')
  assert.match(c.g.closed, /běží/)
})

test('hostitel obnoví uloženou hru a hráči se vrátí na svá místa', async () => {
  const r = room()
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start()
  playTurn(r.host); await until(r.same, 'shoda')
  const saved = serialize(r.host.s!), seats = r.hs.seats()
  // Nové sezení hostitele se stejnou sestavou.
  const end: HostEnd = { onLink: () => {}, close: () => {} }
  const host = new Seat(); host.seat = 0; host.s = deserialize(saved)
  const hs = new HostSession(end, { code: 'ABCDE', name: 'Host', token: 'h', max: 3, info: '', version: '1', resume: seats }, host, host.ev)
  host.net = hs
  const g = new Seat()
  const cs = new ClientSession(async () => { const [x, y] = pair(); end.onLink(y); return x }, { name: 'Bob', token: 'Bob', version: '1' }, g, g.ev)
  g.net = cs
  await cs.open(); await until(() => g.s !== null, 'stav')
  assert.equal(g.seat, 2)
  assert.equal(g.hash(), host.hash())
  assert.equal(hs.online(1), false)
  assert.equal(hs.online(2), true)
})

test('souběžné tahy po síti: hráči táhnou zároveň a stav se shodne i při souběhu', async () => {
  const r = room()
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start(true)
  const seats = [r.host, a.g, b.g]
  const scout = (g: Seat) => g.s!.units.find(u => u.owner === g.seat && u.type === 'scout')!
  const settler = (g: Seat) => g.s!.units.find(u => u.owner === g.seat && u.type === 'settler')!
  // Všichni tři zadají příkaz v téže chvíli, dřív než komukoli dorazí cizí.
  for (const g of seats) assert.ok(g.cmd({ t: 'found', unit: settler(g).id }).ok, `hráč ${g.seat} založil město`)
  await until(() => r.same() && r.hs.idle, 'shoda po souběžném založení měst')
  assert.equal(r.host.s!.cities.length, 3)
  // Pár kol s pohybem zvědů (odhalování mapy, trosky, krysáci) a konci tahů v různém pořadí.
  for (let round = 0; round < 6; round++) {
    for (const g of seats) {
      const u = scout(g)
      if (u) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]]) if (g.cmd({ t: 'move', unit: u.id, x: u.x + dx, y: u.y + dy }).ok) break
    }
    const order = round % 2 ? [2, 0, 1] : [1, 2, 0]
    for (const i of order) assert.ok(seats[i].cmd({ t: 'endTurn' }).ok, `kolo ${round}: hráč ${i} ukončil tah`)
    await until(() => r.hs.idle && r.same() && r.host.s!.turn === round + 2, `shoda po kole ${round}`)
  }
  assert.equal(r.host.loads + a.g.loads + b.g.loads, 2, 'nikdo nepotřeboval poslat celý stav znovu')
  assert.ok(a.g.replays + b.g.replays > 0, 'souběh nastal a přepočet proběhl')
})

test('souběžné tahy po síti: hostitel táhne, zatímco cizí příkaz čeká na provedení', async () => {
  const r = room(2)
  const a = await r.joinIn('Anna')
  await r.start(true)
  r.host.lag = 30
  const sa = a.g.s!.units.find(u => u.owner === 1 && u.type === 'settler')!
  const sh = r.host.s!.units.find(u => u.owner === 0 && u.type === 'settler')!
  assert.ok(a.g.cmd({ t: 'found', unit: sa.id }).ok)
  await tick(10)
  // Annin příkaz už u hostitele leží, ale ještě není proveden; hostitel mezitím táhne sám.
  assert.ok(r.host.cmd({ t: 'found', unit: sh.id }).ok)
  assert.ok(r.host.cmd({ t: 'endTurn' }).ok)
  await until(() => r.hs.idle && r.same(), 'shoda')
  assert.ok(a.g.cmd({ t: 'endTurn' }).ok)
  await until(() => r.hs.idle && r.same() && r.host.s!.turn === 2, 'nové kolo')
  assert.equal(a.g.loads, 1, 'bez opravy celým stavem')
})

test('místnost: hostitel přidá soupeře vedené počítačem, ti zaberou místo i rod', async () => {
  const r = room(3)
  const a = await r.joinIn('Anna')
  r.hs.addBot()
  await until(() => a.g.lobby?.bots.length === 1, 'soupeř je vidět i u hráče')
  const bot = r.hs.lobby().bots[0]
  assert.ok(!r.hs.lobby().members.some(m => m.nation === bot), 'soupeř má volný rod')
  // Rod soupeře si hráč vzít nemůže; hostitel soupeři rod změní a pak to jde.
  const mine = a.g.lobby!.members[1].nation
  a.cs.pick(bot)
  await tick(40)
  assert.equal(r.hs.lobby().members[1].nation, mine, 'rod soupeře vzít nejde')
  r.hs.cycleBot(0)
  await until(() => a.g.lobby!.bots[0] !== bot, 'změna rodu soupeře')
  a.cs.pick(bot)
  await until(() => r.hs.lobby().members[1].nation === bot, 'uvolněný rod už vzít jde')
  assert.ok(![bot, r.hs.lobby().members[0].nation].includes(r.hs.lobby().bots[0]))
  // Místnost pro tři je plná: dva lidé a jeden počítač.
  r.hs.addBot()
  assert.equal(r.hs.lobby().bots.length, 1)
  const b = r.join('Bob')
  await b.cs.open()
  await until(() => b.g.closed !== '', 'odmítnutí plné hry')
  assert.match(b.g.closed, /plná/)
  r.hs.removeBot(0)
  assert.equal(r.hs.lobby().bots.length, 0)
})

test('chat a zvonek dojdou všem ostatním, odesílateli ne', async () => {
  const r = room(3)
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start()
  a.cs.say('ahoj')
  r.hs.say('vítejte')
  b.cs.ring()
  await until(() => r.host.chat.length === 1 && a.g.chat.length === 1 && b.g.chat.length === 2 && r.host.rings.length === 1 && a.g.rings.length === 1, 'zprávy doručeny')
  assert.deepEqual(r.host.chat, ['1:ahoj'])
  assert.deepEqual(a.g.chat, ['0:vítejte'])
  assert.deepEqual(b.g.chat.slice().sort(), ['0:vítejte', '1:ahoj'])
  assert.deepEqual([r.host.rings, a.g.rings, b.g.rings], [[2], [2], []])
})

test('souběžné tahy po síti: hráč se vrátí k ukončenému tahu a stav zůstane všude stejný', async () => {
  const r = room(3)
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start(true)
  a.g.cmd({ t: 'endTurn' })
  await until(() => r.same() && !canAct(r.host.s!, 1), 'Anna skončila')
  assert.ok(a.g.cmd({ t: 'resume' }).ok)
  await until(() => r.same() && canAct(r.host.s!, 1), 'Anna je zpět na tahu')
  playTurn(a.g); playTurn(b.g); playTurn(r.host)
  await until(() => r.same() && r.host.s!.turn === 2, 'kolo doběhlo')
  assert.equal(r.host.s!.cities.filter(c => c.owner === 1).length, 1)
})

test('odešlého hráče převezme počítač; po návratu hraje od dalšího kola zase sám', async () => {
  const r = room()
  const a = await r.joinIn('Anna'), b = await r.joinIn('Bob')
  await r.start()
  playTurn(r.host); await until(r.same, 'shoda')
  // Anna zavře hru (sama se nevrací).
  a.cs.close()
  await until(() => !r.hs.online(1) && b.g.lobby!.members[1].online === false, 'výpadek')
  // Anna je na tahu a není tu: hostitel její rod předá počítači.
  const s = r.host.s!
  assert.equal(s.cur, 1)
  assert.ok(exec(s, 1, { t: 'away' }).ok)
  r.hs.local(1, { t: 'away' })
  assert.equal(s.players[1].human, false)
  assert.equal(s.cur, 2, 'na tahu je Bob')
  await until(() => b.g.s!.cur === 2 && b.g.hash() === r.host.hash(), 'Bob má stejný stav')
  playTurn(b.g); await until(() => b.g.hash() === r.host.hash() && s.turn === 2, 'kolo doběhlo')
  // Další kolo: po hostiteli táhne rovnou Bob, za Annu hraje počítač.
  playTurn(r.host); await until(() => b.g.hash() === r.host.hash() && s.cur === 2, 'Anna se přeskočila')
  assert.ok(s.cities.some(c => c.owner === 1), 'počítač za Annu založil město')
  // Anna se vrací uprostřed kola: hrát začne až od dalšího.
  const a2 = r.join('Anna')
  r.all[1] = a2.g
  await a2.cs.open()
  await until(() => a2.g.loads === 1 && r.same(), 'návrat')
  assert.equal(s.players[1].back, true)
  assert.equal(s.players[1].human, false)
  playTurn(b.g); await until(() => r.same() && s.turn === 3, 'kolo doběhlo')
  assert.equal(s.players[1].human, true)
  assert.equal(s.players[1].away, undefined)
  playTurn(r.host); await until(() => r.same() && s.cur === 1, 'na tahu je Anna')
  assert.ok(a2.g.cmd({ t: 'endTurn' }).ok)
  await until(() => r.same() && s.cur === 2, 'Anna odehrála')
})

test('místnost: spojení si píše poznámky do záznamu', async () => {
  const end: HostEnd = { onLink: () => {}, close: () => {} }
  const host = new Seat()
  const notes: string[] = []
  const hs = new HostSession(end, { code: 'ABCDE', name: 'Host', token: 'h', max: 3, info: '', version: '1' }, host, { ...host.ev, note: t => { notes.push(t) } })
  host.net = hs
  const join = (name: string, version: string) => {
    const g = new Seat()
    const cs = new ClientSession(async () => { const [a, b] = pair(); end.onLink(b); return a }, { name, token: name, version }, g, { ...g.ev, note: t => { notes.push(t) } })
    g.net = cs
    return { g, cs }
  }
  const a = join('Anna', '1')
  await a.cs.open()
  await until(() => !!a.g.lobby, 'Anna vidí místnost')
  const b = join('Bob', '2')
  await b.cs.open()
  await until(() => !!b.g.closed, 'Bob je odmítnut')
  const has = (part: string) => assert.ok(notes.some(n => n.includes(part)), `v záznamu chybí „${part}“:\n${notes.join('\n')}`)
  has('ohlásil se Anna, verze 1 (moje 1)')
  has('ohlásil se Bob, verze 2 (moje 1)')
  has('odmítám spojení')
  has('konec síťové hry')
})

test('stav pro spoluhráče nenese okna ostatních hráčů (okno nového věku se po srovnání neukáže znovu)', () => {
  const s = createGame('aur', 'normal', 'valley', 5, 0, ['khar'])
  // Hostitel (místo 0) okno hráče 1 nikdy neodklidí; hráč 1 ho u sebe už viděl a smazal.
  s.popups.push({ pid: 1, title: 'Nový věk: Věk bronzu', text: '' }, { pid: 0, title: 'Moje okno', text: '' })
  const sent = deserialize(serialize(s, 0))!
  assert.deepEqual(sent.popups.map(o => o.pid), [0], 'hráč 1 nedostane znovu své staré okno')
  assert.equal(stateHash(sent), stateHash(s), 'okna nemají vliv na otisk stavu')
  // Uložená hra okna zachovává všem.
  assert.equal(deserialize(serialize(s))!.popups.length, 2)
})

// ---------------------------------------------------------------- uložená hra v souboru

/** Rozehraná hra tří lidí a jednoho počítače, pár tahů od začátku. */
function savedGame(): GameState {
  const s = createGame('aur', 'normal', 'valley', 77, 0, ['lume', 'khar'], { nations: 4 })
  for (let k = 0; k < 6; k++) { const pid = s.cur; exec(s, pid, { t: 'endTurn' }) }
  return s
}

test('soubor s uloženou hrou: uložení a načtení, i z balíčku pro diagnostiku a z holého stavu', () => {
  const s = savedGame()
  const f = readSaveFile(saveFileText(s, ['Anna', 'Bob', 'Cyril'], 'zkouška'))
  assert.ok(f, 'soubor se načte')
  assert.equal(stateHash(f.state), stateHash(s))
  assert.deepEqual(f.names, ['Anna', 'Bob', 'Cyril'])
  assert.deepEqual(humanSeats(f.state), [0, 1, 2])
  const diag = readSaveFile(JSON.stringify({ kind: 'stary-dub-diag', log: 'x', save: JSON.parse(serialize(s)) }))
  assert.equal(diag && stateHash(diag.state), stateHash(s))
  assert.equal(stateHash(readSaveFile(serialize(s))!.state), stateHash(s))
  assert.equal(readSaveFile('tohle není hra'), null)
  assert.equal(readSaveFile('{"kind":"stary-dub-save","save":{"version":-1}}'), null)
})

test('pozice po načtení: neobsazenou vede počítač, obsazenou zase člověk', () => {
  const s = savedGame()
  const on = s.cur
  seatOut(s, on)
  assert.equal(s.players[on].away, true, 'hráč na tahu: počítač dohrál tah a hraje dál')
  assert.notEqual(s.cur, on)
  const other = [0, 1, 2].find(p => p !== on && p !== s.cur)!
  seatOut(s, other)
  assert.equal(s.players[other].away, true)
  assert.equal(s.players[other].human, false)
  assert.deepEqual(humanSeats(s), [0, 1, 2], 'místa zůstávají i s počítačem na nich')
  seatIn(s, other)
  assert.equal(s.players[other].human, true)
  assert.equal(s.players[other].away, undefined)
  assert.equal(s.players[other].personality, 'human')
})

/** Místnost nad uloženou hrou: pozice Anna (aur), Bob (lume), Cyril (khar); hostí Bob. */
function savedRoom(hostName = 'Bob') {
  const s = savedGame()
  const end: HostEnd = { onLink: () => {}, close: () => {} }
  const host = new Seat()
  const slots = [{ nation: 'aur' as const, name: 'Anna' }, { nation: 'lume' as const, name: 'Bob' }, { nation: 'khar' as const, name: 'Cyril' }]
  const hs = new HostSession(end, { code: 'ABCDE', name: hostName, token: 'h', max: 3, info: 'uložená hra', version: '1', slots, bots: [s.players[3].nation] }, host, host.ev)
  host.net = hs
  const all: Seat[] = [host]
  const join = async (name: string, token = name) => {
    const g = new Seat()
    const cs = new ClientSession(async () => { const [a, b] = pair(); end.onLink(b); return a }, { name, token, version: '1' }, g, g.ev)
    cs.retryMs = 80
    g.net = cs
    all.push(g)
    await cs.open()
    return { g, cs }
  }
  /** Totéž, co dělá hra při spuštění načtené partie. */
  const start = () => {
    const taken = hs.arrange()
    taken.forEach((on, pid) => { if (on) seatIn(s, pid) })
    taken.forEach((on, pid) => { if (!on) seatOut(s, pid) })
    host.s = s; host.seat = hs.seat
    hs.start()
    return taken
  }
  return { s, host, hs, join, start, all }
}

test('uložená hra po síti: hráči si rozeberou pozice jinak než posledně, volnou vede počítač', async () => {
  const r = savedRoom()
  // Hostitel dostane pozici, na které hrál někdo jeho jména.
  assert.equal(r.hs.lobby().members[0].nation, 'lume')
  assert.equal(r.hs.lobby().slots!.length, 3)
  const d = await r.join('Dana')
  await until(() => d.g.lobby?.members.length === 2, 'Dana v místnosti')
  assert.equal(d.g.lobby!.members[1].nation, 'aur', 'první volná pozice')
  // Rod mimo uloženou hru ani obsazenou pozici vzít nejde; volnou ano.
  d.cs.pick('sylv'); d.cs.pick('lume'); d.cs.pick('khar')
  await until(() => r.hs.lobby().members[1].nation === 'khar', 'Dana si vzala Cyrilovu pozici')
  // Počítačové soupeře v načtené hře přidávat nejde.
  r.hs.addBot()
  assert.equal(r.hs.lobby().bots.length, 1)

  const taken = r.start()
  assert.deepEqual(taken, [false, true, true])
  assert.equal(r.hs.seat, 1, 'hostitel sedí na svém čísle hráče')
  await until(() => d.g.s !== null, 'Dana má stav')
  assert.equal(d.g.seat, 2)
  assert.equal(d.g.hash(), r.host.hash())
  const l = r.hs.lobby()
  assert.equal(l.slots, undefined)
  assert.deepEqual(l.members.map(m => [m.nation, !!m.host, !!m.open]), [['aur', false, true], ['lume', true, false], ['khar', false, false]])
  assert.equal(r.host.s!.players[0].away, true, 'neobsazenou pozici vede počítač')
  assert.equal(r.host.s!.players[1].human && r.host.s!.players[2].human, true)

  // Hraje se dál: kdo je na tahu, táhne, a stav se shoduje.
  for (let k = 0; k < 4; k++) {
    const g = r.all.find(x => x.seat === r.host.s!.cur)!
    const turn = r.host.s!.turn, cur = r.host.s!.cur
    g.cmd({ t: 'endTurn' })
    await until(() => r.all.every(x => x.s!.cur !== cur || x.s!.turn !== turn), 'tah doběhl všem')
  }
  await tick(30)
  assert.equal(d.g.hash(), r.host.hash())
})

test('uložená hra po síti: na volné místo se dá připojit za hry a hostitel umí místo uvolnit', async () => {
  const r = savedRoom()
  const d = await r.join('Dana')
  await until(() => d.g.lobby?.members.length === 2, 'Dana v místnosti')
  d.cs.pick('khar')
  await until(() => r.hs.lobby().members[1].nation === 'khar', 'pozice')
  r.start()
  await until(() => d.g.s !== null, 'Dana má stav')
  // Eva přijde až za hry: vezme si volnou pozici a hostitel se dozví, že se na ni někdo vrátil.
  const e = await r.join('Eva')
  await until(() => e.g.s !== null, 'Eva má stav')
  assert.equal(e.g.seat, 0)
  assert.equal(r.hs.lobby().members[0].name, 'Eva')
  assert.equal(r.hs.lobby().members[0].open, undefined)
  assert.equal(e.g.hash(), r.host.hash())
  // Další už místo nemá.
  const f = await r.join('Filip')
  await until(() => f.g.closed !== '', 'odmítnutí')
  assert.match(f.g.closed, /nemá volné místo/)
  // Dana odejde; dokud hostitel místo neuvolní, nikdo cizí na něj nesmí.
  d.cs.close()
  await until(() => !r.hs.online(2), 'Dana pryč')
  assert.equal(r.hs.release(1), false, 'vlastní místo hostitel neuvolní')
  assert.equal(r.hs.release(0), false, 'ani místo připojeného hráče')
  assert.equal(r.hs.release(2), true)
  assert.equal(r.hs.lobby().members[2].open, true)
  const g = await r.join('Gita')
  await until(() => g.g.s !== null, 'Gita má stav')
  assert.equal(g.g.seat, 2)
  assert.equal(r.hs.seats()[2].name, 'Gita')
  assert.equal(g.g.hash(), r.host.hash())
})

test('uložená hra po síti: hostitele jde po obnovení stránky znovu otevřít i na jiném místě než prvním', async () => {
  const r = savedRoom()
  r.start()
  const seats = r.hs.seats(), seat = r.hs.seat
  assert.equal(seat, 1)
  const end: HostEnd = { onLink: () => {}, close: () => {} }
  const host = new Seat()
  host.s = r.host.s; host.seat = seat
  const hs = new HostSession(end, { code: 'ABCDE', name: seats[seat].name, token: seats[seat].token, max: 3, info: '', version: '1', resume: seats, seat }, host, host.ev)
  assert.equal(hs.seat, 1)
  assert.equal(hs.online(1), true)
  assert.equal(hs.lobby().members[1].host, true)
  assert.deepEqual(hs.lobby().members.map(m => !!m.open), [true, false, true])
})

test('hostitel předá rod počítači kdykoli, i když hráč není na tahu', () => {
  const s = savedGame()
  const off = [0, 1, 2].find(p => p !== s.cur)!
  const cur = s.cur, turn = s.turn
  assert.equal(exec(s, off, { t: 'away' }).ok, true)
  assert.equal(s.players[off].away, true)
  assert.equal(s.players[off].human, false)
  assert.deepEqual([s.cur, s.turn], [cur, turn], 'tah hráče na řadě se tím nehne')
  assert.equal(exec(s, off, { t: 'away' }).ok, false, 'podruhé už ne')
  assert.equal(exec(s, off, { t: 'back' }).ok, true)
  assert.equal(s.players[off].back, true)
})

test('uložená hra po síti: hostitel přesadí hráče na jinou pozici, i sám sebe', async () => {
  const r = savedRoom()
  const d = await r.join('Dana')
  await until(() => d.g.lobby?.members.length === 2, 'Dana v místnosti')
  // Už v místnosti: hostitel posadí Danu na Cyrilovu pozici.
  r.hs.pick('khar', 1)
  await until(() => d.g.lobby?.members[1].nation === 'khar', 'přesazení v místnosti')
  r.start()
  await until(() => d.g.s !== null, 'Dana má stav')
  assert.equal(d.g.seat, 2)
  const loads = d.g.loads
  // Za hry: Dana z pozice 2 na volnou pozici 0; pozice 2 zůstane volná.
  assert.equal(r.hs.move(2, 0), true)
  await until(() => d.g.loads > loads && d.g.seat === 0, 'Dana dostala nové místo')
  assert.deepEqual(r.hs.lobby().members.map(m => [m.name, !!m.open, m.online]), [['Dana', false, true], ['Bob', false, true], ['Volné místo', true, false]])
  assert.equal(d.g.lobby!.you, 0)
  // Hostitel se s Danou prohodí.
  assert.equal(r.hs.move(1, 0), true)
  assert.equal(r.hs.seat, 0)
  await until(() => d.g.seat === 1, 'Dana na hostitelově bývalém místě')
  assert.equal(r.hs.lobby().members[0].host, true)
  assert.equal(r.hs.online(0) && r.hs.online(1), true)
  assert.equal(r.hs.move(1, 1), false)
  // Příkazy pak chodí pod novými čísly hráčů a stav se shoduje.
  r.host.seat = r.hs.seat
  await tick(20)
  assert.equal(d.g.hash(), r.host.hash())
})

test('hostitel nevěří zprávám hosta: rod mimo seznam, druhé ohlášení, cizí předání počítači a pole mimo mapu', async () => {
  const r = room(4)
  const a = await r.joinIn('Anna')
  const raw = r.links[0]
  const before = r.hs.lobby().members[1].nation
  raw.send({ t: 'pick', nation: 'barb' } as unknown as Msg)
  raw.send({ t: 'hello', name: 'Zloděj', token: 'jiný', v: '1' })
  await tick(20)
  assert.equal(r.hs.lobby().members[1].nation, before, 'rod mimo seznam se nevybere')
  assert.equal(r.hs.lobby().members.length, 2, 'druhé ohlášení z téhož spojení nepřidá místo')
  await r.start()
  const u = r.host.s!.units.find(x => x.owner === 1)!
  const at = [u.x, u.y]
  raw.send({ t: 'cmd', n: 0, cmd: { t: 'away' } })
  raw.send({ t: 'cmd', n: 0, cmd: { t: 'move', unit: u.id, x: 9999, y: 0 } })
  await tick(40)
  assert.equal(r.host.s!.players[1].human, true, 'host se sám počítači nepředá')
  assert.deepEqual([u.x, u.y], at, 'jednotka se nepohnula a hostitel běží dál')
  assert.equal(a.g.closed, '')
})

test('žeton místa: po přerušení běžící hry si ho hráč nechá, po odmítnutí před hrou ne', async () => {
  const r = room(2)
  const a = await r.joinIn('Anna')
  const b = r.join('Bob')
  await b.cs.open()
  await until(() => b.g.closed !== '', 'odmítnutí plné hry')
  assert.equal(b.g.keep, false)
  await r.start()
  r.hs.close()
  await until(() => a.g.closed !== '', 'hostitel hru přerušil')
  assert.equal(a.g.keep, true)
})
