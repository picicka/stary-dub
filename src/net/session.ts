// Síťová hra bez serveru: jeden hráč hru hostí, ostatní se k němu připojí napřímo.
// Všichni drží celý stav hry a provádějí stejné příkazy ve stejném pořadí. Pořadí určuje hostitel:
// příkaz očísluje ve chvíli, kdy ho sám provede, a rozešle všem (i odesílateli jako potvrzení).
// Hráč své příkazy provádí hned; táhne-li zároveň někdo další a hostitel jeho příkaz zařadil dřív,
// hráč si stav přepočítá v hostitelově pořadí. Při neshodě pošle hostitel svůj stav.
// Vrstva nezná prohlížeč ani způsob spojení.
import type { Command } from '../game/commands.ts'
import { PLAYABLE, type NationId } from '../game/data.ts'

export type Msg =
  | { t: 'hello'; name: string; token: string; v: string }
  | { t: 'pick'; nation: NationId }
  | { t: 'rename'; name: string }
  /** Hráč v místnosti hlásí, že hra může začít (nebo to bere zpět). */
  | { t: 'prepared'; on: boolean }
  /** Od hráče bez čísla (`n` = 0); od hostitele s pořadím `n` a hráčem `pid`. */
  | { t: 'cmd'; n: number; pid?: number; cmd: Command }
  | { t: 'hash'; n: number; h: string }
  | { t: 'resync' }
  | { t: 'leave' }
  | { t: 'lobby'; lobby: Lobby }
  | { t: 'start'; state: string; seat: number; n: number; first: boolean }
  | { t: 'deny'; why: string }
  | { t: 'bye' }
  /** Zpráva v chatu a zazvonění na ostatní; `from` doplňuje hostitel. */
  | { t: 'chat'; from?: number; text: string }
  | { t: 'ring'; from?: number }

/** Jedno spojení mezi hostitelem a hráčem. */
export interface Link {
  send(m: Msg): void
  close(): void
  onMessage: (m: Msg) => void
  onClose: () => void
}

/** Hostitelův konec: přijímá nová spojení. */
export interface HostEnd {
  onLink: (l: Link) => void
  close(): void
}

export interface Member { name: string; nation: NationId; online: boolean; host: boolean; /** Místo v běžící hře je volné: může si ho vzít kdokoli, kdo se připojí. */ open?: boolean; /** Hráč v místnosti potvrdil, že hra může začít. */ prepared?: boolean }

/** Pozice z uložené hry, kterou si hráči v místnosti rozebírají: rod a jméno toho, kdo za něj hrál naposled. */
export interface Slot { nation: NationId; name: string; /** Rod už ve hře nežije: pozice se nenabízí. */ dead?: boolean }

/** Místnost, jak ji vidí jeden hráč (`you` = jeho pořadí, zároveň číslo hráče ve hře). */
export interface Lobby { code: string; info: string; max: number; members: Member[]; /** Rody soupeřů vedených počítačem, které přidal hostitel; každý zabírá jedno místo. */ bots: NationId[]; you: number; started: boolean; /** Místnost nad uloženou hrou: pozice k rozebrání (rody jsou dané, nevybírají se). */ slots?: Slot[] }

/** Co síťová vrstva potřebuje od hry. */
export interface NetGame {
  /**
   * Provede příkaz jiného hráče (včetně animace). S `hashed` vrátí otisk stavu hned po provedení –
   * než animace doběhne, může už místní hráč táhnout sám.
   */
  apply(pid: number, cmd: Command, hashed: boolean, at?: () => void): Promise<string>
  snapshot(): string
  /** Otisk současného stavu. */
  hash(): string
  /**
   * Souběh: mezi vlastní nepotvrzené příkazy `pending` zařadil hostitel cizí příkaz. Stav se přepočítá ze
   * snímku `base` v hostitelově pořadí (`confirmed`, poslední je ten nový) a pak se znovu provedou vlastní.
   */
  replay(base: string, confirmed: { pid: number; cmd: Command }[], pending: Command[], seat: number): Promise<void>
  /** Nahradí stav hry stavem od hostitele; `first` = hra právě začala. */
  load(json: string, seat: number, first: boolean): void
}

export interface NetEvents {
  /** Změnila se místnost (hráči, rody, kdo je připojen). */
  lobby(l: Lobby): void
  /** Krátká zpráva pro hráče (někdo se připojil, spojení vypadlo…). */
  status(text: string): void
  /** Spojení s hrou skončilo. `keep` = hra už běžela, hráč v ní má místo a může se vrátit (hostitel ji jen přerušil, místo převzalo jiné okno). */
  closed(why: string, keep?: boolean): void
  /** Zpráva od jiného hráče. */
  chat(from: number, text: string): void
  /** Jiný hráč zvoní. */
  ring(from: number): void
  /** Hostitel: hráč se vrátil do běžící hry (ještě než dostane stav). */
  rejoined(seat: number): void
  /** Řádek do ladicího záznamu: co se na spojení stalo (hráči se neukazuje). */
  note?(text: string): void
}

/** Uložená sestava hráčů, aby šla rozehraná hra znovu hostit. */
export interface SavedSeat { token: string; name: string; nation: NationId; open?: boolean }

interface Peer extends SavedSeat { link: Link | null; /** Má stav hry a dostává příkazy. */ ready: boolean; pending: Msg[]; prepared?: boolean }

export class HostSession {
  readonly role = 'host' as const
  /** Místo hostitele (číslo hráče ve hře); u nové hry 0, u načtené podle zvolené pozice. */
  seat = 0
  readonly code: string
  started = false
  private peers: Peer[]
  private bots: NationId[] = []
  private slots: Slot[] | null = null
  /** Pořadí posledního provedeného příkazu a počet přijatých, které na provedení čekají. */
  private seq = 0
  private queued = 0
  private chain: Promise<void> = Promise.resolve()
  private end: HostEnd
  private max: number
  private info: string
  private version: string
  private game: NetGame
  private ev: NetEvents

  constructor(end: HostEnd, o: { code: string; name: string; token: string; max: number; info: string; version: string; resume?: SavedSeat[]; /** Místo hostitele v obnovené hře. */ seat?: number; /** Hra ze souboru: pozice k rozebrání a rody, které vede počítač. */ slots?: Slot[]; bots?: NationId[] }, game: NetGame, ev: NetEvents) {
    this.end = end; this.code = o.code; this.max = o.max; this.info = o.info; this.version = o.version; this.game = game; this.ev = ev
    const blank = { link: null, ready: false, pending: [] }
    if (o.resume) { this.peers = o.resume.map(m => ({ ...m, ...blank, pending: [] })); this.started = true; this.seat = Math.max(0, Math.min(this.peers.length - 1, o.seat ?? 0)) }
    else if (o.slots?.length) {
      // Hostitel si sedne na pozici, kde hrál někdo jeho jména, jinak na první.
      this.slots = o.slots.map(s => ({ ...s })); this.bots = (o.bots ?? []).slice(); this.max = this.slots.length
      this.peers = [{ token: o.token, name: o.name, nation: (this.slots.find(s => !s.dead && s.name && s.name === o.name) ?? this.slots.find(s => !s.dead) ?? this.slots[0]).nation, ...blank }]
    } else this.peers = [{ token: o.token, name: o.name, nation: PLAYABLE[0], ...blank }]
    end.onLink = l => this.accept(l)
  }

  get ready(): boolean { return this.started }
  /** Nečeká na provedení žádný cizí příkaz. */
  get idle(): boolean { return this.queued === 0 }
  online(seat: number): boolean { return seat === this.seat || !!this.peers[seat]?.link }
  seats(): SavedSeat[] { return this.peers.map(p => ({ token: p.token, name: p.name, nation: p.nation, ...(p.open ? { open: true } : {}) })) }

  lobby(you = this.seat): Lobby {
    return { code: this.code, info: this.info, max: this.max, started: this.started, you, bots: this.bots.slice(), members: this.peers.map((p, i) => ({ name: p.name, nation: p.nation, online: this.online(i), host: i === this.seat, ...(p.open ? { open: true } : {}), ...(p.prepared ? { prepared: true } : {}) })), ...(this.slots ? { slots: this.slots } : {}) }
  }

  private announce(): void {
    this.peers.forEach((p, i) => p.link?.send({ t: 'lobby', lobby: this.lobby(i) }))
    this.ev.lobby(this.lobby())
  }

  /** Změna nastavení hry, dokud se čeká v místnosti. */
  setInfo(info: string, max: number): void { this.info = info; this.max = max; this.announce() }

  pick(nation: NationId, seat = this.seat): void {
    if (!PLAYABLE.includes(nation)) return
    if (this.slots && !this.slots.some(s => s.nation === nation && !s.dead)) return
    if (this.started || this.bots.includes(nation) || this.peers.some((p, i) => i !== seat && p.nation === nation)) return
    this.peers[seat].nation = nation
    this.announce()
  }

  rename(name: string, seat = this.seat): void {
    this.peers[seat].name = name.trim().slice(0, 20) || (seat === this.seat ? 'Hostitel' : 'Hráč')
    this.announce()
  }

  /** První rod, který nemá žádný hráč ani počítač (hledá se od `from`). */
  private freeNation(from = 0): NationId | undefined {
    const pool = this.slots ? this.slots.filter(s => !s.dead).map(s => s.nation) : PLAYABLE
    for (let k = 0; k < pool.length; k++) {
      const n = pool[(from + k) % pool.length]
      if (!this.bots.includes(n) && !this.peers.some(p => p.nation === n)) return n
    }
    return undefined
  }

  /** Hostitel přidá soupeře vedeného počítačem na volné místo. */
  addBot(): void {
    const n = this.freeNation()
    if (this.started || this.slots || !n || this.peers.length + this.bots.length >= this.max) return
    this.bots.push(n)
    this.announce()
  }

  removeBot(i: number): void {
    if (this.started || this.slots || i < 0 || i >= this.bots.length) return
    this.bots.splice(i, 1)
    this.announce()
  }

  /** Dá soupeři další volný rod v pořadí. */
  cycleBot(i: number): void {
    if (this.started || this.slots || i < 0 || i >= this.bots.length) return
    const n = this.freeNation(PLAYABLE.indexOf(this.bots[i]) + 1)
    if (!n) return
    this.bots[i] = n
    this.announce()
  }

  private accept(link: Link): void {
    this.ev.note?.('hostitel: nové spojení, čekám na ohlášení')
    link.onMessage = m => this.recv(link, m)
    link.onClose = () => this.drop(link)
  }

  private recv(link: Link, m: Msg): void {
    const seat = this.peers.findIndex(p => p.link === link)
    if (m.t === 'hello') {
      // Jedno spojení = jedno místo: druhé ohlášení by obsadilo další.
      if (seat >= 0) return
      this.ev.note?.(`hostitel: ohlásil se ${m.name || 'hráč'}, verze ${m.v} (moje ${this.version})`)
      if (m.v !== this.version) { this.deny(link, 'Hostitel má jinou verzi hry. Obnovte oba stránku a zkuste to znovu.'); return }
      let i = this.peers.findIndex((p, k) => k !== this.seat && p.token === m.token)
      if (i < 0 && this.started) {
        // Běžící hra: nový hráč smí jen na místo, které je volné (po načtení ze souboru ho nikdo neobsadil, nebo ho hostitel uvolnil).
        i = this.peers.findIndex((p, k) => k !== this.seat && p.open && !p.link)
        if (i < 0) { this.deny(link, 'Tato hra už běží a nemá volné místo. Hostitel může uvolnit místo hráče, který nemá spojení.'); return }
        this.peers[i].token = m.token; this.peers[i].name = m.name.slice(0, 20) || 'Hráč'
      }
      if (i < 0) {
        const free = this.slots ? this.freeNation() : this.peers.length + this.bots.length >= this.max ? undefined : this.freeNation()
        if (!free) { this.deny(link, 'Hra je plná.'); return }
        i = this.peers.push({ token: m.token, name: m.name.slice(0, 20) || 'Hráč', nation: free, link: null, ready: false, pending: [] }) - 1
      }
      const p = this.peers[i]
      delete p.open
      // Totéž místo z nového spojení (obnovená stránka): staré zavřít bez povyku.
      // Starému oknu se řekne, ať se nevrací – jinak by se obě přetahovala o jedno místo.
      if (p.link && p.link !== link) this.deny(p.link, 'Na vaše místo ve hře se připojilo jiné okno.')
      p.link = link
      this.ev.status(`${p.name}: ${this.started ? 'znovu ve hře' : 'v místnosti'}.`)
      this.announce()
      if (this.started) { this.ev.rejoined(i); this.sync(p, false) }
      return
    }
    if (seat < 0 || seat === this.seat) return
    const p = this.peers[seat]
    if (m.t === 'pick') this.pick(m.nation, seat)
    else if (m.t === 'rename') this.rename(m.name, seat)
    else if (m.t === 'prepared') { if (!this.started) { p.prepared = m.on; this.announce() } }
    else if (m.t === 'leave') { link.close(); this.drop(link) }
    else if (m.t === 'resync') { this.ev.note?.(`hostitel: ${p.name} hlásí rozejití stavu, posílám mu svůj (příkaz ${this.seq})`); if (this.started) this.sync(p, false) }
    else if (m.t === 'chat') { const text = m.text.slice(0, CHAT_MAX).trim(); if (text) { this.ev.chat(seat, text); this.tell({ t: 'chat', from: seat, text }, seat) } }
    else if (m.t === 'ring') { this.ev.ring(seat); this.tell({ t: 'ring', from: seat }, seat) }
    else if (m.t === 'cmd') {
      // Předání rodu počítači a návrat řídí jen hostitel.
      if (!this.started || !p.ready || m.cmd?.t === 'away' || m.cmd?.t === 'back') return
      this.queued += 1
      this.chain = this.chain.then(async () => {
        const turn = m.cmd.t === 'endTurn'
        let n = 0
        // Pořadí dostane příkaz až ve chvíli provedení – mezitím mohl hostitel táhnout sám.
        const h = await this.game.apply(seat, m.cmd, turn, () => { n = ++this.seq; this.relay({ t: 'cmd', n, pid: seat, cmd: m.cmd }, -1) })
        // Na konci tahu si všichni porovnají otisk stavu s hostitelovým.
        if (turn && n) this.relay({ t: 'hash', n, h }, this.seat)
      }).catch(e => console.error(e)).then(() => { this.queued -= 1 })
    }
  }

  private deny(link: Link, why: string): void {
    this.ev.note?.(`hostitel: odmítám spojení – ${why}`)
    link.send({ t: 'deny', why })
    link.onClose = () => {}
    link.onMessage = () => {}
  }

  /** Zprávy mimo hru (chat, zvonek) jdou hned všem připojeným. */
  private tell(m: Msg, except: number): void {
    this.peers.forEach((p, i) => { if (i !== except) p.link?.send(m) })
  }

  say(text: string): void { this.tell({ t: 'chat', from: this.seat, text: text.slice(0, CHAT_MAX) }, this.seat) }
  ring(): void { this.tell({ t: 'ring', from: this.seat }, this.seat) }

  private relay(m: Msg, except: number): void {
    this.peers.forEach((p, i) => {
      if (i === except || !p.link) return
      if (p.ready) p.link.send(m)
      else p.pending.push(m)
    })
  }

  /** Pošle hráči celý stav hry; příkazy přijaté mezitím dostane hned po něm. */
  private sync(p: Peer, first: boolean): void {
    p.ready = false
    p.pending = []
    this.chain = this.chain.then(() => {
      if (!p.link || p.ready) return
      p.link.send({ t: 'start', state: this.game.snapshot(), seat: this.peers.indexOf(p), n: this.seq, first })
      for (const m of p.pending) if ((m.t === 'cmd' || m.t === 'hash') && m.n > this.seq) p.link.send(m)
      p.pending = []
      p.ready = true
    }).catch(e => console.error(e))
  }

  private drop(link: Link): void {
    const i = this.peers.findIndex(p => p.link === link)
    if (i < 0 || i === this.seat) return
    const p = this.peers[i]
    p.link = null; p.ready = false; p.pending = []
    this.ev.note?.(`hostitel: spojení s hráčem ${p.name} skončilo`)
    if (!this.started) this.peers.splice(i, 1)
    this.ev.status(`${p.name}: ${this.started ? 'spojení vypadlo' : 'odešel z místnosti'}.`)
    this.announce()
  }

  /** Hra začíná: stav už je v hostitelově hře, ostatní ho dostanou. */
  start(): void {
    const saved = !!this.slots
    this.slots = null
    this.started = true
    this.seq = 0
    this.announce()
    // Načtená hra pokračuje, kde skončila: úvodní okno mise se neukazuje.
    this.peers.forEach((p, i) => { if (i !== this.seat) this.sync(p, !saved) })
  }

  /**
   * Hra ze souboru: seřadí hráče podle pozic uložené hry (pořadí = číslo hráče ve hře) a vrátí, které pozice někdo obsadil.
   * Neobsazené zůstanou volné – povede je počítač, dokud se na ně někdo nepřipojí. Volá se těsně před `start`.
   */
  arrange(): boolean[] {
    if (!this.slots || this.started) return this.peers.map(() => true)
    const host = this.peers[this.seat]
    const taken = this.slots.map(s => this.peers.some(p => p.nation === s.nation))
    this.peers = this.slots.map(s => this.peers.find(p => p.nation === s.nation) ?? { token: `volne-${Math.random().toString(36).slice(2)}`, name: s.name || 'Volné místo', nation: s.nation, link: null, ready: false, pending: [], ...(s.dead ? {} : { open: true }) })
    this.seat = this.peers.indexOf(host)
    return taken
  }

  /**
   * Hostitel přesadí hráče: sestavy na místech `a` a `b` se prohodí (jedno z nich bývá volné nebo bez spojení).
   * Připojení hráči dostanou stav hry s novým číslem místa. Smí přesadit i sám sebe.
   */
  move(a: number, b: number): boolean {
    const pa = this.peers[a], pb = this.peers[b]
    if (!this.started || a === b || !pa || !pb) return false
    this.peers[a] = pb; this.peers[b] = pa
    // Volné místo nenese jméno toho, kdo hrál jinde.
    for (const p of [pa, pb]) if (p.open && !p.link) p.name = 'Volné místo'
    if (this.seat === a) this.seat = b
    else if (this.seat === b) this.seat = a
    this.announce()
    for (const p of [pa, pb]) if (p.link) this.sync(p, false)
    return true
  }

  /** Hostitel uvolní místo hráče, který nemá spojení: může si ho vzít kdokoli, kdo se připojí kódem místnosti. */
  release(seat: number): boolean {
    const p = this.peers[seat]
    if (!this.started || !p || seat === this.seat || p.link) return false
    p.open = true
    this.announce()
    return true
  }

  /** Příkaz provedený u hostitele (jeho vlastní, nebo ukončení tahu za odpojeného hráče). */
  local(pid: number, cmd: Command, h?: string): void {
    this.seq += 1
    this.relay({ t: 'cmd', n: this.seq, pid, cmd }, this.seat)
    if (h) this.relay({ t: 'hash', n: this.seq, h }, this.seat)
  }

  /** Hostitel nic nepředpovídá: jeho stav je ten platný. */
  predict(): void {}

  close(): void {
    for (const p of this.peers) if (p.link) { p.link.onClose = () => {}; p.link.send({ t: 'bye' }) }
    // Rozloučení musí stihnout odejít, než spojení zanikne.
    setTimeout(() => this.end.close(), 300)
  }
}

export class ClientSession {
  readonly role = 'client' as const
  seat = -1
  started = false
  /** Hra běží a stav souhlasí s hostitelem. */
  ready = false
  view: Lobby | null = null
  private n = 0
  /** Vlastní příkazy, které hostitel ještě nepotvrdil. */
  private pend: Command[] = []
  /** Snímek stavu před prvním nepotvrzeným příkazem a příkazy, které hostitel od té doby potvrdil (pro přepočet při souběhu). */
  private base: string | null = null
  private log: { pid: number; cmd: Command }[] = []
  /** Vlastní otisky stavu po koncích tahů (podle pořadí příkazu), dokud nepřijde hostitelův. */
  private hashes = new Map<number, string>()
  private chain: Promise<void> = Promise.resolve()
  private link: Link | null = null
  private stopped = false
  private timer: ReturnType<typeof setTimeout> | null = null
  private connect: () => Promise<Link>
  private me: { name: string; token: string; version: string }
  private game: NetGame
  private ev: NetEvents
  /** Za jak dlouho zkusit ztracené spojení navázat znovu (ms). */
  retryMs = 3000

  constructor(connect: () => Promise<Link>, me: { name: string; token: string; version: string }, game: NetGame, ev: NetEvents) {
    this.connect = connect; this.me = me; this.game = game; this.ev = ev
  }

  get connected(): boolean { return !!this.link }
  online(seat: number): boolean { return this.view?.members[seat]?.online ?? true }
  lobby(): Lobby | null { return this.view }

  /** Naváže spojení a ohlásí se; chyba znamená, že hra s tímto kódem není dostupná. */
  async open(): Promise<void> {
    this.ev.note?.(`hráč: navazuji spojení, verze ${this.me.version}`)
    let link: Link
    try { link = await this.connect() } catch (e) { this.ev.note?.(`hráč: spojení se nenavázalo – ${e instanceof Error ? e.message : String(e)}`); throw e }
    this.ev.note?.('hráč: spojeno, hlásím se hostiteli')
    if (this.stopped) { link.close(); return }
    this.link = link
    link.onMessage = m => this.recv(m)
    link.onClose = () => this.lost()
    link.send({ t: 'hello', name: this.me.name, token: this.me.token, v: this.me.version })
  }

  private recv(m: Msg): void {
    if (this.stopped) return
    if (m.t === 'lobby') { if (!this.view) this.ev.note?.(`hráč: jsem v místnosti ${m.lobby.code}, místo ${m.lobby.you}`); this.view = m.lobby; this.seat = m.lobby.you; this.ev.lobby(m.lobby) }
    else if (m.t === 'deny') this.finish(m.why)
    else if (m.t === 'bye') this.finish('Hostitel hru ukončil.')
    else if (m.t === 'chat') this.ev.chat(m.from ?? 0, m.text)
    else if (m.t === 'ring') this.ev.ring(m.from ?? 0)
    else if (m.t === 'start') {
      this.chain = this.chain.then(() => {
        this.ev.note?.(`hráč: přišel stav hry (${m.first ? 'začátek' : 'návrat nebo srovnání'}), místo ${m.seat}, příkaz ${m.n}, ${m.state.length} znaků`)
        this.seat = m.seat; this.n = m.n; this.started = true; this.ready = true
        this.hashes.clear(); this.pend = []; this.base = null; this.log = []
        this.game.load(m.state, m.seat, m.first)
      }).catch(e => console.error(e))
    } else if (m.t === 'cmd') {
      this.chain = this.chain.then(async () => {
        if (!this.ready) return
        if (m.n !== this.n + 1) { this.resync(); return }
        this.n = m.n
        const turn = m.cmd.t === 'endTurn'
        if (m.pid === this.seat && this.pend.length) {
          // Potvrzení vlastního příkazu: je proveden, jen dostal pořadí.
          const c = this.pend.shift()!
          if (this.base) this.log.push({ pid: this.seat, cmd: c })
          if (!this.pend.length) { this.base = null; this.log = []; if (turn) this.hashes.set(m.n, this.game.hash()) }
          return
        }
        if (this.pend.length) {
          // Souběh: cizí příkaz přišel na řadu před vlastními nepotvrzenými.
          if (!this.base) { this.resync(); return }
          this.log.push({ pid: m.pid!, cmd: m.cmd })
          await this.game.replay(this.base, this.log, this.pend, this.seat)
          return
        }
        const h = await this.game.apply(m.pid!, m.cmd, turn)
        if (turn) this.hashes.set(m.n, h)
      }).catch(e => console.error(e))
    } else if (m.t === 'hash') {
      this.chain = this.chain.then(() => {
        const mine = this.hashes.get(m.n)
        this.hashes.delete(m.n)
        if (this.ready && mine !== undefined && mine !== m.h) this.resync()
      }).catch(e => console.error(e))
    }
  }

  private resync(): void {
    this.ev.note?.(`hráč: stav se rozešel s hostitelem (po příkazu ${this.n}), žádám o jeho stav`)
    this.ready = false
    this.link?.send({ t: 'resync' })
  }

  /**
   * Volá se těsně před provedením vlastního příkazu, pokud zároveň smí táhnout i někdo jiný:
   * uschová stav, ze kterého se dá při souběhu přepočítat hostitelovo pořadí.
   */
  predict(): void {
    if (this.ready && !this.pend.length) { this.base = this.game.snapshot(); this.log = [] }
  }

  /** Příkaz provedený místním hráčem: hostitel ho zařadí a potvrdí. */
  local(_pid: number, cmd: Command): void {
    if (!this.link || !this.ready) return
    this.pend.push(cmd)
    this.link.send({ t: 'cmd', n: 0, cmd })
  }

  pick(nation: NationId): void { this.link?.send({ t: 'pick', nation }) }
  /** Jméno si pamatuje i pro ohlášení po výpadku spojení. */
  rename(name: string): void { this.me.name = name; this.link?.send({ t: 'rename', name }) }
  prepare(on: boolean): void { this.link?.send({ t: 'prepared', on }) }
  say(text: string): void { this.link?.send({ t: 'chat', text: text.slice(0, CHAT_MAX) }) }
  ring(): void { this.link?.send({ t: 'ring' }) }

  private lost(): void {
    this.link = null
    this.ready = false
    if (this.stopped) return
    this.ev.note?.('hráč: spojení s hostitelem vypadlo')
    this.ev.status('Spojení s hostitelem vypadlo, zkouším ho obnovit…')
    this.retry()
  }

  private retry(): void {
    if (this.stopped) return
    this.timer = setTimeout(() => {
      this.open().then(() => { if (!this.stopped) this.ev.status('Spojení obnoveno.') }, () => this.retry())
    }, this.retryMs)
  }

  private finish(why: string): void {
    this.ev.note?.(`hráč: konec síťové hry – ${why}`)
    this.stop()
    this.ev.closed(why, this.started)
  }

  private stop(): void {
    this.stopped = true
    this.ready = false
    if (this.timer) clearTimeout(this.timer)
    const l = this.link
    this.link = null
    if (l) { l.onClose = () => {}; l.onMessage = () => {}; setTimeout(() => l.close(), 300) }
  }

  close(): void {
    this.link?.send({ t: 'leave' })
    this.stop()
  }
}

export type Session = HostSession | ClientSession
/** Nejdelší zpráva v chatu. */
export const CHAT_MAX = 300

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
/** Kód místnosti: pět znaků bez těch, které se pletou (0/O, 1/I). */
export function roomCode(rnd: () => number = Math.random): string {
  let s = ''
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(rnd() * CODE_CHARS.length)]
  return s
}
export function cleanCode(raw: string): string { return [...raw.toUpperCase()].filter(ch => CODE_CHARS.includes(ch)).join('').slice(0, 5) }
