// Ovladač hry: drží stav, výběr a propojuje pravidla, mapu a rozhraní.
import { unitReach } from './game/roles.ts'
import { RESOURCES, IMPROVEMENTS, NATIONS, UNITS, type Difficulty, type ImprovementId, type NationId, type TechId } from './game/data.ts'
import { siteScore, PENDING_BONUS } from './game/ai.ts'
import { exec, type Command, type Result } from './game/commands.ts'
import type { PromoId, ScenarioId, TraditionId } from './game/data.ts'
import { hexDist } from './game/hex.ts'
import {
  atWar, availableTechs, canFoundCity, cityAt, cityById, citiesOf, cityWorkable, drainEvents, idx, isCivilian, isEmbarked,
  cityTargets, captureNeedsWar, attackBlock, escortOf, inMap, isNaval, isWater, traditionReady, borderOptions, borderTarget, mergeTargets, splitBlock, unitSize, tileJobs, jobInfo, recommendJob, jobPending, pillageBlock, upgradeBlock, pathMap, pathTo, pathTurns, previewAttack, reachable, tilesWithin, unitById, unitsAt, unitsOf,
  type PathMap,
 swapBlock, slotOf, neighbors, seasonOf, asleep, disbandGain } from './game/rules.ts'
import { actors, canAct, canResume, clearSave, createGame, deserialize, humanSeats, loadGame, readSaveFile, saveFileText, saveGame, seatIn, seatOut, serialize, stateHash, type GameOptions } from './game/state.ts'
import { giftUnitTarget, isState, QUEST_POINTS, type StateFate } from './game/states.ts'
import { routeBlock, traderHome } from './game/trade.ts'
import { BUILDINGS, OAK } from './game/data.ts'
import { verminVoice } from './game/voice.ts'
import { marvelSpot, marvelTiles } from './game/marvel.ts'
import { isMarvel, type MarvelId } from './game/data.ts'
import { acornBlock, acornLoss, acornRazes, oakPlantBlock, oakTiles, oakWorking, pickSite, sheltered, slingAt, slingSites } from './game/oak.ts'
import { logClear, logEntries, logging, logNote, logNotes, logOn, logRestore, logText, type LogEntry } from './game/log.ts'
import { cleanCode, ClientSession, HostSession, roomCode, type Lobby, type NetEvents, type NetGame, type SavedSeat, type Session } from './net/session.ts'
import { localTransport, NetError, peerTransport, type Transport } from './net/transport.ts'
import type { BuildItem, City, CityFocus, GameEvent, GameState, JobId, Unit } from './game/types.ts'
import { barbId } from './game/types.ts'
import { setMusicMood, setMusicSeason, sfx, unlockAudio } from './audio.ts'
import { Hud } from './ui/hud.ts'
import { playIntro } from './ui/intro.ts'
import type { Lens, MapHost, MapScene } from './view/MapScene.ts'
import type { CursorKind } from './view/cursor.ts'
import { BUILD_INFO, buildLabel } from './build.ts'

export type Attention = { kind: 'research' } | { kind: 'tradition' } | { kind: 'city'; city: City } | { kind: 'unit'; unit: Unit } | { kind: 'end' }

/** Nastavení síťové hry, které hostitel zvolil před otevřením místnosti. */
export interface NetConfig { difficulty: Difficulty; scenario: ScenarioId; opts: GameOptions; seed?: number; info: string; max: number }

const NET_KEY = 'stary-dub-net'
const JOIN_KEY = 'stary-dub-join'
const NAME_KEY = 'stary-dub-name'
/** Obě strany musí mít stejná pravidla; číslo sestavení dosazuje Vite. */
const NET_VERSION = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'
/** Druh řádků ladicího záznamu, které popisují síťové spojení. */
const NET_LOG = 'síť'
const store = {
  get<T>(k: string): T | null { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : null } catch { return null } },
  set(k: string, v: unknown): void { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* bez úložiště */ } },
  del(k: string): void { try { localStorage.removeItem(k) } catch { /* nic */ } },
}
/** Ladicí záznam: zapnutí a posledních pár tisíc řádků si pamatuje prohlížeč, aby přežily obnovení stránky. */
const LOG_ON_KEY = 'trun.log.on', LOG_BUF_KEY = 'trun.log.buf', LOG_KEEP = 4000
/** Místo v cizí hře si pamatuje prohlížeč; při zkoušení mezi panely (?net=local) každý panel zvlášť. */
const LOCAL_NET = new URLSearchParams(location.search).get('net') === 'local'
const seatStore = {
  get(): { code: string; token: string } | null { if (!LOCAL_NET) return store.get(JOIN_KEY); try { const v = sessionStorage.getItem(JOIN_KEY); return v ? JSON.parse(v) : null } catch { return null } },
  set(v: { code: string; token: string }): void { if (!LOCAL_NET) store.set(JOIN_KEY, v); else try { sessionStorage.setItem(JOIN_KEY, JSON.stringify(v)) } catch { /* nic */ } },
  del(): void { if (!LOCAL_NET) store.del(JOIN_KEY); else try { sessionStorage.removeItem(JOIN_KEY) } catch { /* nic */ } },
}
const newToken = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

export class App implements MapHost {
  state!: GameState
  /** Hráč, který se na hru dívá a zadává rozkazy (u jednoho počítače se střídá). */
  me = 0
  scene: MapScene
  hud: Hud
  selUnit = -1
  selCity = -1
  busy = false
  inGame = false
  private reach = new Set<number>()
  private targets = new Set<number>()
  /** Cíle útoku za pochodu: pole s nepřítelem → pole, na které se jednotka nejdřív přesune a odkud zaútočí. */
  private charge = new Map<number, number>()
  private pm: PathMap | null = null
  /** Za kolik tahů dorazí vybraná jednotka na pole pod kurzorem (0 = letos), nebo -1. */
  hoverEta = -1
  /** Tipy rádce: doporučení na mapě i v oknech a panel s radami. Platí pro všechny hry. */
  hints = (() => { try { return localStorage.getItem('stary-dub-hints') !== '0' } catch { return true } })()
  /** Další klik na mapu určí cíl cesty, kterou mají hrabáči postavit. */
  roadMode = false
  private saveWarned = false
  /** Pole, kde mohou vybraní hrabáči stavět vylepšení (index → práce). */
  jobs = new Map<number, string>()
  /** Pole, které rádce hrabáčům doporučuje nejvíc (žárovka), a proč. */
  jobBest = -1
  jobWhy = ''
  /** Pole, která může otevřené město zabrat (jen v ručním režimu růstu hranic). */
  borderPick = new Set<number>()
  /** Pole, kam může vybrané sídlo zasadit Starý dub nebo postavit prak, který právě staví (klik pole vybere). */
  sitePick = new Set<number>()
  /** Hráč vybírá pole pro div hvozdu: které sídlo, který div a jestli jde stavba hned na řadu. */
  marvelPick: { city: number; id: MarvelId; front: boolean } | null = null
  /** Míření obřím žaludem: pole praku, ze kterého se střílí, nebo -1. */
  aim = -1
  /** Hráč vybírá na mapě pole pro sazenici Starého dubu. */
  plant = false
  /** Doporučená místa pro město pro vybrané stěhovavé (index pole → hodnocení). */
  sites = new Map<number, number>()
  /** Za kolik tahů dorazí vybraná jednotka do cíle své cesty, nebo -1. */
  gotoEta = -1
  /** Hra po síti: sezení hostitele nebo připojeného hráče. */
  net: Session | null = null
  private netCfg: NetConfig | null = null
  private transport: Transport = LOCAL_NET ? localTransport() : peerTransport(t => this.netNote(t))
  /** Divák: hra jen ukazuje partii, kterou hraje agent přes MCP (scripts/mcp.mjs); příkazy nepřijímá a nic neukládá. */
  watching = false
  private watchGame = ''
  private watchSeq = -1
  private watchText = ''

  constructor(scene: MapScene) {
    this.scene = scene
    scene.host = this
    this.hud = new Hud(this)
    scene.floater = (wx, wy, text, color) => this.hud.floater(wx, wy, text, color)
    window.addEventListener('keydown', e => this.onKey(e))
    // Ladicí záznam běží v paměti vždy (hru neovlivňuje), aby ho balíček pro diagnostiku měl i od hráče, který o něm nevěděl.
    // Volba v Diagnostice jen určuje, jestli se uchová i přes obnovení stránky.
    logOn(true)
    if (new URLSearchParams(location.search).get('log') === '1') store.set(LOG_ON_KEY, true)
    if (store.get<boolean>(LOG_ON_KEY)) logRestore(store.get<LogEntry[]>(LOG_BUF_KEY) ?? [])
    window.addEventListener('pointerdown', () => unlockAudio(), { capture: true })
    this.hud.showTitle()
    const join = cleanCode(new URLSearchParams(location.search).get('hra') ?? '')
    if (join.length === 5) this.hud.showNet(join)
    else playIntro(this.hud.menu)
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('divak')) window.setInterval(() => void this.watchPoll(), 350)
  }

  // ------------------------------------------------------------ divák

  /**
   * Divák (jen při vývoji, adresa s ?divak): MCP server zapisuje partii po každém příkazu do .divak/partie.json
   * a hra ji odtud čte. Nový příkaz se přehraje s animací, jinak se zobrazení jen srovná se stavem.
   * Stačí i holá uložená partie (nástroj save): co se stalo, se pak odhadne porovnáním jednotek s minulým stavem.
   */
  private async watchPoll(): Promise<void> {
    if (this.busy) return
    let d: { game: string; seq: number; fast: boolean; events: GameEvent[]; windows?: { title: string; text: string }[]; save: string }
    let guess = false
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}.divak/partie.json`, { cache: 'no-store' })
      if (!r.ok) return
      const text = await r.text()
      if (text === this.watchText) return
      const raw = JSON.parse(text)
      guess = typeof raw.save !== 'string'
      d = guess ? { game: `save:${raw.seed}:${raw.W}x${raw.H}`, seq: this.watchSeq + 1, fast: false, events: [], save: text } : raw
      if (this.busy) return
      this.watchText = text
    } catch { return }
    if (d.game === this.watchGame && d.seq === this.watchSeq) return
    const s = deserialize(d.save)
    if (!s) return
    if (guess && this.inGame && this.watching && d.game === this.watchGame) {
      // Bez seznamu událostí: jednotky, které změnily pole, se přesunou, a které zmizely, padnou.
      const old = this.state
      d.fast = s.turn !== old.turn
      for (const u of old.units) {
        const v = unitById(s, u.id)
        if (!v) d.events.push({ e: 'die', unit: u.id, x: u.x, y: u.y })
        else if (v.x !== u.x || v.y !== u.y) d.events.push({ e: 'move', unit: u.id, owner: u.owner, path: [[u.x, u.y], [v.x, v.y]] })
      }
    }
    const next = this.inGame && this.watching && d.game === this.watchGame && d.seq === this.watchSeq + 1
    const same = this.inGame && this.watching && d.game === this.watchGame
    this.watchGame = d.game; this.watchSeq = d.seq
    if (!same) {
      this.leaveNet()
      this.watching = true
      this.begin(s, () => { for (let k = 0; k < 6 && this.hud.modalOpen; k++) this.hud.closeModal(); this.hud.toast('Díváte se na partii, kterou hraje agent.') })
      return
    }
    this.busy = true
    try {
      this.state = s
      this.scene.ensureUnitViews()
      if (next && !document.hidden && d.events.length) {
        // Záběr jde za dějem: za prvním viditelným pohybem nebo útokem.
        const at = d.events.map(e => e.e === 'move' ? e.path[0] : e.e === 'attack' ? e.to : e.e === 'found' || e.e === 'capture' ? [e.x, e.y] as [number, number] : null)
          .find(q => q && s.players[this.me].visible[idx(s, q[0], q[1])])
        if (at && !this.scene.inView(at[0], at[1], 90)) { this.scene.centerOn(at[0], at[1]); await new Promise(r => window.setTimeout(r, 300)) }
        await this.scene.play(d.events, d.fast)
      }
      this.scene.syncAll()
    } finally {
      this.busy = false
    }
    if (this.selUnit >= 0 && !this.unit) this.selUnit = -1
    if (this.selCity >= 0 && !this.city) this.selCity = -1
    // Okna (události, první setkání) si přečetl agent; divákovi by jen zakrývala mapu, proto je z nich krátké oznámení.
    s.popups = s.popups.filter(o => o.pid !== this.me)
    const said = new Set<string>()
    for (const w of d.windows ?? []) { said.add(w.title); this.hud.toast(w.title) }
    for (const m of this.player.met) {
      if (m === barbId(s) || this.greeted.has(`${this.me}:${m}`)) continue
      this.greeted.add(`${this.me}:${m}`)
      const title = `První setkání: ${NATIONS[s.players[m].nation].name}`
      if (!said.has(title)) this.hud.toast(title)
    }
    this.refresh()
    if (s.over) this.hud.showGameOver()
  }

  // ------------------------------------------------------------ start

  /** Nová hra; víc rodů v `nations` = víc lidských hráčů, kteří se střídají u jednoho počítače. */
  newGame(nations: NationId[], difficulty: Difficulty, scenario: ScenarioId = 'valley', opts: GameOptions = {}, seed?: number): void {
    this.watching = false
    logClear()
    this.leaveNet()
    store.del(NET_KEY)
    // Pokaždé jiné startovní místo.
    this.begin(createGame(nations[0], difficulty, scenario, seed, Math.floor(Math.random() * 8), nations.slice(1), opts))
    // Uložit hned: jinak by Pokračovat po odchodu před prvním rozkazem otevřelo předchozí misi.
    // (Přímo, bez varování: to by hned přepsalo okno s úvodem mise a přijde s prvním rozkazem.)
    saveGame(this.state)
    if (this.hotseat) this.handover(() => this.hud.showBriefing())
    else this.hud.showBriefing()
  }

  continueGame(): boolean {
    const s = loadGame()
    if (!s) return false
    this.watching = false
    this.leaveNet()
    const saved = store.get<{ code: string; seats: SavedSeat[]; seat?: number }>(NET_KEY)
    if (saved?.seats?.length === s.players.filter(p => p.human || p.away).length) { void this.resumeHost(s, saved.code, saved.seats, saved.seat ?? 0); return true }
    this.begin(s)
    if (this.hotseat) this.handover()
    return true
  }

  /** Hraje víc lidí u jednoho počítače? */
  get hotseat(): boolean { return !this.net && this.state.players.filter(p => p.human).length > 1 }
  /** Je místní hráč na tahu? */
  get myTurn(): boolean { return canAct(this.state, this.me) }
  get player() { return this.state.players[this.me] }

  /** Provede příkaz místního hráče – jediná cesta, kterou rozhraní mění stav hry. */
  cmd(c: Command): Result {
    if (this.watching) return { ok: false, text: 'Jen se díváte, partii hraje agent.' }
    const net = this.net
    if (net) {
      if (!this.myTurn && c.t !== 'resume') return { ok: false, text: 'Nejste na tahu.' }
      if (!net.ready) return { ok: false, text: 'Spojení je přerušeno, hra čeká na jeho obnovení.' }
    }
    // Táhne-li zároveň někdo další, může hostitel jeho příkaz zařadit dřív: uschováme stav pro přepočet.
    if (net && (actors(this.state).length > 1 || c.t === 'resume')) net.predict()
    const r = exec(this.state, this.me, c)
    net?.local(this.me, c, c.t === 'endTurn' ? stateHash(this.state) : undefined)
    return r
  }

  /** Uloží hru (v síťové hře ji ukládá jen hostitel). */
  private save(): void {
    if (this.watching) return
    // Hráč se spoléhá na průběžné ukládání: když nejde, dozví se to (jednou, a až když není otevřené jiné okno).
    if ((!this.net || this.net.role === 'host') && !saveGame(this.state) && !this.saveWarned && this.inGame && !this.hud.modalOpen) {
      this.saveWarned = true
      this.hud.showNotice('Hru se nedaří ukládat', `Prohlížeč nedovolil hru uložit (plné nebo zakázané úložiště). Po zavření stránky byste o ni přišli: uložte ji v Menu do souboru.`)
    }
    if (this.logOn) store.set(LOG_BUF_KEY, logEntries().slice(-LOG_KEEP))
  }

  // ------------------------------------------------------------ ladicí záznam

  /** Uchovává se záznam i přes obnovení stránky? (V paměti běží vždy.) */
  get logOn(): boolean { return !!store.get<boolean>(LOG_ON_KEY) }
  get logSize(): number { return logEntries().length }

  /** Zapne nebo vypne uchovávání záznamu v prohlížeči; samotný záznam v paměti běží dál. */
  setLog(on: boolean): void {
    if (on) { store.set(LOG_ON_KEY, true); store.set(LOG_BUF_KEY, logEntries().slice(-LOG_KEEP)) }
    else { store.del(LOG_ON_KEY); store.del(LOG_BUF_KEY) }
  }

  /** Stáhne záznam jako textový soubor – stránka nemá server, soubor vznikne přímo v prohlížeči. */
  downloadLog(): void { this.saveFile(`stary-dub-zaznam-tah${this.state.turn}.txt`, logText(this.state), 'text/plain;charset=utf-8') }

  /**
   * Stáhne balíček pro diagnostiku: uloženou hru, ladicí záznam (je-li zapnutý), sestavení a nastavení.
   * Soubor umí načíst vývojový MCP server (nástroj load), takže se partie dá prozkoumat a dohrát přesně z místa, kde potíž nastala.
   */
  downloadDiag(): void {
    const diag = {
      kind: 'stary-dub-diag',
      build: typeof __BUILD__ === 'string' ? __BUILD__ : 'dev', version: typeof __VERSION__ === 'string' ? __VERSION__ : '', buildInfo: BUILD_INFO,
      when: new Date().toISOString(), turn: this.state.turn, me: this.me, net: this.net ? this.net.role : null,
      settings: { fine: this.scene.fine, zoom: this.scene.zoom, dpr: window.devicePixelRatio, screen: [window.innerWidth, window.innerHeight], hints: this.hints, agent: navigator.userAgent },
      log: logText(this.state),
      save: JSON.parse(serialize(this.state)),
    }
    this.saveFile(`stary-dub-diagnostika-tah${this.state.turn}.json`, JSON.stringify(diag), 'application/json')
  }

  /** Řádek o síťovém spojení do ladicího záznamu, s časem na hodinách hráče. */
  private netNote(text: string): void {
    logNote(NET_LOG, `${new Date().toTimeString().slice(0, 8)} ${text}`, this.inGame ? this.state.turn : 0)
  }

  /** Kolik řádků o spojení záznam má. */
  get netLogSize(): number { return logNotes(NET_LOG).length }

  /**
   * Stáhne záznam o síťovém spojení. Jde to i bez rozehrané partie – hráč, kterému se nepodařilo připojit,
   * jiný způsob, jak poslat, co se stalo, nemá.
   */
  downloadNetLog(): void {
    const head = [
      'Starý dub – záznam o síťovém spojení',
      `Sestavení: ${buildLabel()} (značka ${NET_VERSION})`,
      `Staženo: ${new Date().toISOString()}`,
      `Prohlížeč: ${navigator.userAgent}`,
      `Připojení k internetu podle prohlížeče: ${navigator.onLine ? 'ano' : 'ne'}`,
      `Role: ${this.net ? (this.net.role === 'host' ? 'hostitel' : 'připojený hráč') : 'mimo místnost'}${LOCAL_NET ? ', zkušební spojení mezi panely' : ''}`,
      '',
    ]
    this.saveFile('stary-dub-spojeni.txt', [...head, ...logNotes(NET_LOG)].join('\n') + '\n', 'text/plain;charset=utf-8')
  }

  private saveFile(name: string, text: string, type: string): void {
    const blob = new Blob([text], { type })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    document.body.append(a); a.click(); a.remove()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  /** Uloží hru a překreslí rozhraní po příkazu bez animace. */
  private commit(): void {
    this.save()
    // Značky u jednotek (hvězda čekajícího povýšení, hodnost, štít opevnění, šipka přezbrojení) se jinak překreslí až s další animací.
    if (!this.busy && this.inGame) { this.scene.ensureUnitViews(); this.scene.syncUnits() }
    this.refresh()
  }

  // ------------------------------------------------------------ hra po síti

  get playerName(): string { return store.get<string>(NAME_KEY) ?? '' }
  set playerName(v: string) { store.set(NAME_KEY, v.trim().slice(0, 20)) }
  /** Rozehraná síťová hra, do které se dá vrátit (kód místnosti), nebo null. */
  get rejoinCode(): string | null { return seatStore.get()?.code ?? null }
  /** Jméno hráče na daném místě (jen v síťové hře). */
  seatName(pid: number): string { return this.net?.lobby()?.members[pid]?.name ?? '' }
  /** Odkaz, kterým se spoluhráči připojí. */
  get joinUrl(): string {
    const u = new URL(location.href)
    u.search = ''
    u.searchParams.set('hra', this.net?.lobby()?.code ?? '')
    if (LOCAL_NET) u.searchParams.set('net', 'local')
    return u.toString()
  }

  private netGame(): NetGame {
    return {
      apply: (pid, cmd, hashed, at) => this.remote(pid, cmd, hashed, at),
      snapshot: () => serialize(this.state, this.me),
      hash: () => stateHash(this.state),
      replay: (base, confirmed, pending, seat) => this.replay(base, confirmed, pending, seat),
      load: (json, seat, first) => this.netLoad(json, seat, first),
    }
  }

  private netEvents(): NetEvents {
    return {
      lobby: l => this.onLobby(l),
      note: text => this.netNote(text),
      status: text => { this.netNote(`hlášení: ${text}`); if (this.inGame) { this.hud.toast(text); this.hud.render() } },
      closed: (why, keep) => {
        this.net = null
        // Do běžící hry se hráč smí vrátit: žeton místa zůstává (smaže ho až konec hry).
        if (!keep) seatStore.del()
        // Po konci hry si hráč v klidu dočte závěrečnou obrazovku.
        if (this.inGame && this.state.over) return
        this.inGame = false
        this.hud.showNet('', why)
      },
      rejoined: seat => {
        // Za hráče mezitím hrál počítač: od příštího kola hraje zase sám.
        const net = this.net
        // Koho hostitel nahradil počítačem sám, toho vrátí zase jen on.
        if (!net || net.role !== 'host' || !this.inGame || !this.state.players[seat]?.away || this.benched.has(seat)) return
        const cmd: Command = { t: 'back' }
        if (exec(this.state, seat, cmd).ok) { net.local(seat, cmd); this.commit() }
      },
      chat: (from, text) => { if (this.inGame) { sfx('chat'); this.hud.addChat(from, text) } },
      ring: from => {
        // Zvonek budí jen toho, na koho se čeká.
        if (!this.inGame || !canAct(this.state, this.me)) return
        sfx('bell')
        this.hud.showRing(from)
        // Hráč, který má hru na pozadí, to uvidí v názvu panelu.
        if (document.hidden) {
          const title = document.title
          document.title = '🔔 Zvoní na vás – Starý dub'
          const back = () => { if (!document.hidden) { document.title = title; document.removeEventListener('visibilitychange', back) } }
          document.addEventListener('visibilitychange', back)
        }
      },
    }
  }

  private onLobby(l: Lobby): void {
    // Sestava se za hry mění (někdo si vzal volné místo): hostitel si ji ukládá, aby šla hra po obnovení stránky znovu hostit.
    if (this.net?.role === 'host' && this.net.started) store.set(NET_KEY, { code: this.net.code, seats: this.net.seats(), seat: this.net.seat })
    if (this.inGame) this.hud.render()
    else if (!this.net?.started) {
      this.hud.showLobby()
    }
  }

  /** Otevře místnost pro síťovou hru; ostatní se připojí kódem nebo odkazem. */
  async hostGame(cfg: NetConfig): Promise<void> {
    this.leaveNet()
    this.netCfg = cfg
    this.netNote(`zakládám hru: ${cfg.info}, verze ${NET_VERSION}`)
    this.hud.showConnecting('Otevírám místnost…')
    for (let k = 0; k < 4; k++) {
      const code = roomCode()
      try {
        const end = await this.transport.host(code)
        this.net = new HostSession(end, { code, name: this.playerName || 'Hostitel', token: newToken(), max: cfg.max, info: cfg.info, version: NET_VERSION }, this.netGame(), this.netEvents())
        this.hud.showLobby()
        return
      } catch (e) {
        if (e instanceof NetError && e.taken) continue
        this.hud.showNet('', e instanceof NetError ? e.message : 'Místnost se nepodařilo otevřít.')
        return
      }
    }
    this.hud.showNet('', 'Místnost se nepodařilo otevřít.')
  }

  /** Připojí se do místnosti jiného hráče. */
  async joinGame(raw: string): Promise<void> {
    const code = cleanCode(raw)
    if (code.length !== 5) { this.hud.showNet(raw, 'Kód místnosti má pět znaků.'); return }
    this.leaveNet()
    // Stejný kód = návrat na své místo v rozehrané hře.
    const old = seatStore.get()
    const token = old?.code === code ? old.token : newToken()
    this.netNote(`připojuji se do místnosti ${code}${old?.code === code ? ' (návrat na své místo)' : ''}, verze ${NET_VERSION}`)
    this.hud.showConnecting('Připojuji se…')
    const cs = new ClientSession(() => this.transport.join(code), { name: this.playerName || 'Hráč', token, version: NET_VERSION }, this.netGame(), this.netEvents())
    this.net = cs
    try {
      await cs.open()
      seatStore.set({ code, token })
    } catch (e) {
      if (this.net !== cs) return
      this.net = null
      this.hud.showNet(code, e instanceof NetError ? e.message : 'Připojení se nezdařilo.')
    }
  }

  /** Hráč si v místnosti změní jméno; platí i pro příští hry. */
  rename(name: string): void {
    this.playerName = name
    this.net?.rename(this.playerName)
  }

  /** Hostitel spouští hru: rody podle místnosti, zbylá místa vede počítač. */
  netStart(): void {
    const net = this.net, cfg = this.netCfg
    if (net && net.role === 'host' && this.netSaved && !net.started) { this.netStartSaved(net, this.netSaved); return }
    if (!net || net.role !== 'host' || !cfg || net.started) return
    const lobby = net.lobby()
    const nations = lobby.members.map(m => m.nation)
    const s = createGame(nations[0], cfg.difficulty, cfg.scenario, cfg.seed, Math.floor(Math.random() * 8), nations.slice(1), { ...cfg.opts, rivals: lobby.bots })
    this.begin(s, () => this.hud.showBriefing())
    saveGame(s)
    store.set(NET_KEY, { code: net.code, seats: net.seats(), seat: net.seat })
    net.start()
  }

  // ------------------------------------------------------------ uložení do souboru a načtení

  /** Hra načtená ze souboru, nad kterou je otevřená místnost (čeká se na rozebrání pozic). */
  private netSaved: GameState | null = null
  /** Místnost pokračuje v uložené hře (spuštění tedy nic cizího nepřepíše). */
  get netResumes(): boolean { return !!this.netSaved }

  /** Stáhne rozehranou hru jako soubor. Jde načíst v hlavním menu, u jednoho počítače i po síti. */
  saveToFile(): void {
    const s = this.state
    const names = this.net ? s.players.map(p => this.seatName(p.id)) : []
    this.saveFile(`stary-dub-${NATIONS[s.players[this.me].nation].name.toLowerCase()}-tah${s.turn}.json`, saveFileText(s, names, buildLabel()), 'application/json')
  }

  /** Nechá hráče vybrat soubor a vrátí jeho text (null = nic nevybral). */
  pickFile(): Promise<string | null> {
    return new Promise(done => {
      const inp = document.createElement('input')
      inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none'
      inp.addEventListener('change', () => { const f = inp.files?.[0]; inp.remove(); if (!f) done(null); else f.text().then(done, () => done(null)) })
      inp.addEventListener('cancel', () => { inp.remove(); done(null) })
      document.body.append(inp); inp.click()
    })
  }

  /** Pokračuje v načtené hře na tomto počítači (víc lidí se u něj střídá). */
  playLoaded(s: GameState): void {
    this.watching = false
    this.leaveNet()
    store.del(NET_KEY)
    // Za koho v síťové hře hrál počítač, toho u jednoho počítače zase vede hráč.
    for (const pid of humanSeats(s)) seatIn(s, pid)
    this.begin(s)
    saveGame(s)
    if (this.hotseat) this.handover()
    this.hud.toast(`Hra načtena: tah ${s.turn}.`)
  }

  /** Otevře místnost nad načtenou hrou: hráči si rozeberou pozice, zbylé povede počítač. */
  async hostLoaded(s: GameState, names: string[]): Promise<void> {
    this.leaveNet()
    const seats = humanSeats(s)
    if (seats.some((pid, k) => pid !== k)) { this.hud.showNet('', 'Tuhle uloženou hru po síti hostit nejde: místa hráčů v ní nejdou po sobě.'); return }
    const live = seats.filter(pid => s.players[pid].alive)
    if (live.length < 1) { this.hud.showNet('', 'V uložené hře už nežije žádný rod, za který hrál člověk.'); return }
    const slots = seats.map(pid => ({ nation: s.players[pid].nation, name: names[pid] ?? '', ...(s.players[pid].alive ? {} : { dead: true }) }))
    const bots = s.players.filter(p => !p.human && !p.away && p.alive && p.id !== s.players.length - 1).map(p => p.nation)
    const info = `Uložená hra · tah ${Math.min(s.turn, s.maxTurns)} z ${s.maxTurns} · ${live.length === 1 ? '1 pozice' : live.length < 5 ? `${live.length} pozice` : `${live.length} pozic`} pro hráče`
    this.netNote(`zakládám hru ze souboru: ${info}, verze ${NET_VERSION}`)
    this.hud.showConnecting('Otevírám místnost…')
    for (let k = 0; k < 4; k++) {
      const code = roomCode()
      try {
        const end = await this.transport.host(code)
        this.netSaved = s
        this.net = new HostSession(end, { code, name: this.playerName || 'Hostitel', token: newToken(), max: slots.length, info, version: NET_VERSION, slots, bots }, this.netGame(), this.netEvents())
        this.hud.showLobby()
        return
      } catch (e) {
        if (e instanceof NetError && e.taken) continue
        this.hud.showNet('', e instanceof NetError ? e.message : 'Místnost se nepodařilo otevřít.')
        return
      }
    }
    this.hud.showNet('', 'Místnost se nepodařilo otevřít.')
  }

  /** Hostitel spouští načtenou hru: kdo si vybral pozici, hraje; ostatní pozice vede počítač a zůstávají volné. */
  private netStartSaved(net: HostSession, s: GameState): void {
    const taken = net.arrange()
    taken.forEach((on, pid) => { if (on) seatIn(s, pid) })
    taken.forEach((on, pid) => { if (!on) seatOut(s, pid) })
    drainEvents()
    this.netSaved = null
    this.watching = false
    this.begin(s)
    saveGame(s)
    store.set(NET_KEY, { code: net.code, seats: net.seats(), seat: net.seat })
    net.start()
    const free = taken.filter(on => !on).length
    this.hud.toast(free ? `Hra načtena. ${free === 1 ? 'Jednu pozici vede' : `${free} pozice vede`} počítač; kdo se připojí kódem ${net.code}, vezme si ji.` : 'Hra načtena, všechny pozice jsou obsazené.')
  }

  /** Místa, která hostitel předal počítači sám: návrat hráče na ně počítač neodvolá. */
  private benched = new Set<number>()

  /** Hostitel předá rod hráče počítači (kdykoli, i když hráč není na tahu), nebo mu ho vrátí; vrácený hráč hraje od příštího kola. */
  setComputer(pid: number, on: boolean): void {
    const net = this.net, p = this.state.players[pid]
    if (!net || net.role !== 'host' || !net.started || this.busy || !p?.alive || pid === this.me || this.state.over) return
    if (on) {
      if (!p.human) return
      this.benched.add(pid)
      const cmd: Command = { t: 'away' }
      void this.remote(pid, cmd, false, () => net.local(pid, cmd)).then(() => this.hud.render())
    } else {
      this.benched.delete(pid)
      const cmd: Command = { t: 'back' }
      if (exec(this.state, pid, cmd).ok) { net.local(pid, cmd); this.commit() }
    }
  }

  /**
   * Hostitel přesadí hráče z místa `from` na místo `to` (hráči na obou místech se prohodí). Místo, na kterém pak sedí
   * připojený hráč, hraje člověk; místo, kde nikdo připojený není, převezme počítač.
   */
  movePlayer(from: number, to: number): void {
    const net = this.net, s = this.state
    if (!net || net.role !== 'host' || !net.started || this.busy || s.over || !s.players[from]?.alive || !s.players[to]?.alive) return
    if (!net.move(from, to)) return
    for (const pid of [from, to]) {
      this.benched.delete(pid)
      const p = s.players[pid], on = net.online(pid)
      const cmd: Command | null = on && p.away && !p.back ? { t: 'back' } : !on && p.human ? { t: 'away' } : null
      if (cmd && exec(s, pid, cmd).ok) net.local(pid, cmd)
    }
    drainEvents()
    // Hostitel přesadil sám sebe: dívá se odteď za nový rod.
    if (net.seat !== this.me) { this.me = net.seat; this.selUnit = -1; this.selCity = -1; this.scene.reset() }
    this.scene.ensureUnitViews(); this.scene.syncUnits()
    this.commit()
    this.hud.toast('Hráči jsou přesazeni.')
  }

  /** Hostitel uvolní místo hráče bez spojení: vezme si ho kdokoli, kdo se připojí kódem místnosti. */
  releaseSeat(pid: number): void {
    const net = this.net
    if (!net || net.role !== 'host' || !net.release(pid)) return
    this.hud.toast(`Místo rodu ${NATIONS[this.state.players[pid].nation].name} je volné: vezme si ho, kdo se připojí kódem ${net.code}.`)
    this.hud.render()
  }

  /** Hostitel pokračuje v uložené síťové hře: otevře tutéž místnost a hráči se vrátí na svá místa. */
  private async resumeHost(s: GameState, code: string, seats: SavedSeat[], seat = 0): Promise<void> {
    this.hud.showConnecting('Otevírám místnost…')
    try {
      const end = await this.transport.host(code)
      this.net = new HostSession(end, { code, name: seats[seat]?.name ?? seats[0].name, token: seats[seat]?.token ?? seats[0].token, max: seats.length, info: '', version: NET_VERSION, resume: seats, seat }, this.netGame(), this.netEvents())
      this.begin(s)
      this.hud.toast(`Místnost ${code} je znovu otevřená. Spoluhráči se vrátí stejným kódem.`)
    } catch (e) {
      this.hud.showNet('', e instanceof NetError && e.taken ? 'Místnost je ještě obsazená předchozím spojením. Zkuste to za chvíli znovu.' : e instanceof NetError ? e.message : 'Místnost se nepodařilo otevřít.')
      // Bez sítě by uložená hra zůstala nedostupná: dá se dohrát u tohoto počítače.
      if (!(e instanceof NetError && e.taken)) this.hud.confirm('Hrát bez sítě?', 'Místnost se nepodařilo otevřít. Hru můžete dohrát u tohoto počítače: hráči se budou střídat a spoluhráči se do ní po síti už nevrátí.', 'Hrát u jednoho počítače', () => this.playLoaded(s))
    }
  }

  /** Stav hry od hostitele: začátek hry, návrat do ní, nebo oprava po rozejití. */
  private netLoad(json: string, seat: number, first: boolean, quiet = false): void {
    const s = deserialize(json)
    if (!s || !this.net) return
    const again = this.inGame && !first
    const cam = again ? this.scene.cameras.main : null
    const view = cam ? [cam.scrollX, cam.scrollY] : null
    this.me = seat
    this.busy = false
    this.begin(s, () => {
      if (first) this.hud.showBriefing()
      else {
        if (view) this.scene.cameras.main.setScroll(view[0], view[1])
        if (!quiet) this.hud.toast(again ? 'Hra se srovnala se stavem u hostitele.' : 'Jste zpět ve hře.')
        if (this.myTurn) { this.showPopups(); this.hud.checkOffers() }
      }
    })
  }

  /** Provede příkaz jiného hráče, který přišel po síti, a přehraje jeho animaci. */
  private async remote(pid: number, cmd: Command, hashed: boolean, after?: () => void): Promise<string> {
    for (let k = 0; this.busy && k < 400; k++) await new Promise(r => window.setTimeout(r, 25))
    if (!this.inGame) return ''
    const s = this.state
    const wasMine = this.myTurn
    const turn = s.turn
    this.busy = true
    let h = ''
    try {
      exec(s, pid, cmd)
      if (hashed) h = stateHash(s)
      after?.()
      const ev = drainEvents()
      // Panel na pozadí neanimuje (prohlížeč mu zastaví čas), jen srovná jednotky. Stejně tak cizí tah
      // při souběžných tazích: místní hráč právě táhne sám a animace by mu brala ovládání.
      if (document.hidden || (wasMine && s.turn === turn)) { this.scene.ensureUnitViews(); this.scene.syncUnits() }
      else { this.scene.ensureUnitViews(); await this.scene.play(ev, cmd.t === 'endTurn') }
    } finally {
      this.busy = false
    }
    if (s !== this.state) return h
    if (this.selUnit >= 0 && !this.unit) this.selUnit = -1
    if (this.selCity >= 0 && this.city?.owner !== this.me) this.selCity = -1
    this.save()
    this.refresh()
    if (s.over) this.gameOver()
    else if (!wasMine && this.myTurn) this.turnStarts()
    return h
  }

  /**
   * Souběh při souběžných tazích: hostitel zařadil cizí příkaz před naše nepotvrzené. Nový příkaz provedeme
   * i tady a ověříme, že na pořadí nezáleželo; pokud ano, platí stav přepočítaný v hostitelově pořadí.
   */
  private async replay(base: string, confirmed: { pid: number; cmd: Command }[], pending: Command[], seat: number): Promise<void> {
    for (let k = 0; this.busy && k < 400; k++) await new Promise(r => window.setTimeout(r, 25))
    if (!this.inGame || !confirmed.length) return
    const live = this.state
    const wasMine = this.myTurn
    const last = confirmed[confirmed.length - 1]
    exec(live, last.pid, last.cmd)
    const s = deserialize(base)
    if (!s) return
    for (const c of confirmed) exec(s, c.pid, c.cmd)
    for (const c of pending) exec(s, seat, c)
    drainEvents()
    if (stateHash(s) !== stateHash(live)) { this.netLoad(serialize(s), seat, false, true); return }
    if (this.selUnit >= 0 && !this.unit) this.selUnit = -1
    if (this.selCity >= 0 && this.city?.owner !== this.me) this.selCity = -1
    this.scene.ensureUnitViews(); this.scene.syncUnits()
    this.refresh()
    if (live.over) this.gameOver()
    else if (!wasMine && this.myTurn) this.turnStarts()
  }

  /** V síťové hře přišel místní hráč na řadu. */
  private turnStarts(): void {
    if (!this.hud.announceNotes()) sfx('turn')
    this.hud.toast('Jste na tahu.')
    const n = this.idleUnits()[0]
    if (n && !this.hud.modalOpen) this.select(n, true)
    if (!this.hud.modalOpen) this.showPopups()
    this.hud.checkOffers()
    this.hud.checkContacts()
  }

  /** Hostitel může ukončit tah hráče, kterému vypadlo spojení. */
  get canForceEnd(): boolean {
    const net = this.net
    return !!net && net.role === 'host' && net.started && !this.myTurn && !this.state.over && this.offlineActor >= 0 && net.idle
  }

  /** Hráč, který je na tahu a nemá spojení (-1 = nikdo takový). */
  get offlineActor(): number {
    const net = this.net
    return net ? actors(this.state).find(a => !net.online(a)) ?? -1 : -1
  }

  forceEnd(): void {
    const net = this.net
    if (!this.canForceEnd || !net || net.role !== 'host' || this.busy) return
    const pid = this.offlineActor
    // Tah dohraje počítač a hraje za hráče dál, dokud se nevrátí.
    const cmd: Command = { t: 'away' }
    void this.remote(pid, cmd, false, () => net.local(pid, cmd))
  }

  /** Ukončí síťové sezení (hostitel tím hru pro ostatní zavře, uložená mu zůstane). */
  /** Pošle zprávu do chatu síťové hry. */
  say(text: string): void {
    if (!this.net || !text) return
    this.net.say(text)
    this.hud.addChat(this.me, text)
  }

  private rangAt = 0
  /** Zazvoní na hráče, kteří ještě táhnou (nejvýš jednou za pět vteřin). */
  ring(): void {
    if (!this.net) return
    if (Date.now() - this.rangAt < 5000) { this.hud.toast('Zvonit jde jednou za pět vteřin.'); return }
    this.rangAt = Date.now()
    this.net.ring()
    sfx('bell')
    this.hud.toast('Zazvonili jste na hráče, kteří ještě táhnou.')
  }

  leaveNet(): void {
    this.hud.clearChat()
    const net = this.net
    if (!net) return
    this.net = null
    this.netCfg = null
    this.netSaved = null
    this.benched.clear()
    net.close()
  }

  /** Předání počítače dalšímu hráči: zakryje mapu a po potvrzení přepne pohled. */
  private handover(then?: () => void): void {
    this.selUnit = -1; this.selCity = -1
    this.hud.showHandover(this.state.cur, () => { this.takeSeat(); then?.() })
  }

  /** Hráč na tahu usedá k počítači: mapa, mlha a zprávy se přepnou na něj. */
  private takeSeat(): void {
    this.me = this.state.cur
    this.selUnit = -1; this.selCity = -1
    this.aim = -1; this.plant = false; this.roadMode = false; this.marvelPick = null
    const go = () => {
      this.scene.reset()
      this.focusHome()
      this.refresh()
      this.showPopups()
      this.hud.checkOffers()
    }
    if (this.scene.scene.isActive()) go()
    else this.scene.events.once('ready', go)
  }

  private focusHome(): void {
    const s = this.state
    const cap = citiesOf(s, this.me).find(c => c.capital) ?? citiesOf(s, this.me)[0]
    const first = cap ? this.idleUnits()[0] : unitsOf(s, this.me).find(v => v.type === 'settler') ?? unitsOf(s, this.me)[0]
    if (first) this.selUnit = first.id
    const at = first && !cap ? first : cap
    if (at) this.scene.centerOn(at.x, at.y, false)
  }

  /** Ukáže okna určená místnímu hráči (nový věk apod.). */
  /** Dvojice „hráč:rod“, u kterých už proběhlo okno prvního setkání (nebo se potkali před načtením hry). */
  private greeted = new Set<string>()

  /** Rod, se kterým se hráč právě poprvé setkal a ještě ho neviděl v okně setkání (−1 = žádný). */
  nextContact(): number {
    const s = this.state, barb = barbId(s)
    const pid = this.player.met.find(m => m !== barb && s.players[m]?.alive && !this.greeted.has(`${this.me}:${m}`))
    if (pid === undefined) return -1
    this.greeted.add(`${this.me}:${pid}`)
    return pid
  }

  showPopups(): void {
    const s = this.state
    const pop = s.popups.find(o => o.pid === this.me)
    if (!pop) return
    // Ukáže se jedno okno; další čekající přijdou po jeho zavření (viz closeModal).
    s.popups.splice(s.popups.indexOf(pop), 1)
    if (pop.war) { this.greeted.add(`${this.me}:${pop.war.by}`); this.hud.showWarAlert(pop.war.by) }
    else if (pop.fall) this.hud.showFallAlert(pop.fall.by, pop.fall.city, pop.text)
    else if (pop.oak) this.hud.showOakAlert(pop.oak.by, pop.oak.kind, pop.text)
    else if (pop.wonder) {
      // Stavitele sněmu pozná celý svět; okno prvního setkání by teď jen zdržovalo.
      this.greeted.add(`${this.me}:${pop.wonder.by}`)
      this.hud.showWonderAlert(pop.wonder.by, !!pop.wonder.taken)
    } else this.hud.showPopup(pop.title, pop.text)
  }

  private begin(s: GameState, then?: () => void): void {
    this.state = s
    // Setkání z dřívějška (načtená hra) se znovu neohlašují.
    this.greeted.clear()
    for (const p of s.players) for (const m of p.met) this.greeted.add(`${p.id}:${m}`)
    this.me = this.net ? Math.max(0, this.net.seat) : s.players[s.cur]?.human ? s.cur : 0
    this.inGame = true
    this.selUnit = -1; this.selCity = -1
    this.aim = -1; this.plant = false; this.roadMode = false; this.marvelPick = null
    drainEvents()
    const go = () => {
      this.scene.reset()
      const cap = citiesOf(s, this.me).find(c => c.capital) ?? citiesOf(s, this.me)[0]
      const u = unitsOf(s, this.me)[0]
      if (cap) this.scene.centerOn(cap.x, cap.y, false)
      else if (u) this.scene.centerOn(u.x, u.y, false)
      this.hud.enterGame()
      const first = unitsOf(s, this.me).find(v => v.type === 'settler')
      if (first && !cap) this.select(first)
      this.refresh()
      then?.()
    }
    if (this.scene.scene.isActive()) go()
    else this.scene.events.once('ready', go)
  }

  quitToMenu(): void {
    this.inGame = false
    this.leaveNet()
    this.hud.showTitle()
  }

  // ------------------------------------------------------------ výběr

  get unit(): Unit | undefined { return this.selUnit >= 0 ? unitById(this.state, this.selUnit) : undefined }
  get city(): City | undefined { return this.selCity >= 0 ? cityById(this.state, this.selCity) : undefined }

  /**
   * Vybere jednotku. `center`: `true` posune mapu, jen když jednotka není pohodlně v záběru; `'always'` ji vystředí
   * vždy – pro výběr ze seznamu (Tab, přehled), kdy hráč neví, kde na mapě jednotka je.
   */
  select(u: Unit | null, center: boolean | 'always' = false): void {
    this.selCity = -1
    this.selUnit = u ? u.id : -1
    if (u && center && (center === 'always' || !this.scene.inView(u.x, u.y))) this.scene.centerOn(u.x, u.y)
    this.refresh()
  }

  /** Otevře město. `always` = vystředit mapu na město vždy (výběr z přehledu), jinak jen když není v záběru. */
  openCity(c: City | null, always = false): void {
    this.selUnit = -1
    this.selCity = c ? c.id : -1
    if (c && (always || !this.scene.inView(c.x, c.y, 120))) this.scene.centerOn(c.x, c.y)
    this.refresh()
  }

  private computeSelection(): void {
    this.jobBest = -1
    this.reach.clear(); this.targets.clear(); this.charge.clear(); this.pm = null; this.gotoEta = -1; this.jobs.clear(); this.sites.clear()
    if (!this.unit || this.unit.type !== 'worker') this.roadMode = false
    const u = this.unit
    const c = this.city
    if (c && c.owner === this.me) {
      this.scene.showWorked(c.worked, cityWorkable(this.state, c), this.state.players[c.owner].nation)
      this.scene.showCityRing(c.x, c.y)
      this.scene.showWorked(c.worked, cityWorkable(this.state, c), this.state.players[c.owner].nation)
      // Cíle pro střelbu z palisád: město střílí jednou za tah, cíl lze vybrat kliknutím.
      if (this.myTurn && !c.fired) for (const t of cityTargets(this.state, c)) if (this.player.visible[idx(this.state, t.x, t.y)]) this.targets.add(idx(this.state, t.x, t.y))
      this.scene.showTargets([...this.targets])
      // Hranice: kam může město růst a které pole přijde příště.
      this.borderPick = c.border === 'manual' ? new Set(borderOptions(this.state, c)) : new Set()
      // Sídlo staví prak: místo růstu hranic se ukazují pole rodu, kam může přijít, a to zvolené.
      const kind = [c.build, ...c.queue].some(b => b?.kind === 'building' && b.id === 'sling') ? 'sling' as const : null
      // Výběr pole pro div má přednost: ukazují se jen pole, kde smí stát, a to, které by sídlo vybralo samo.
      if (this.marvelPick && (this.marvelPick.city !== c.id || !this.myTurn)) this.marvelPick = null
      const mp = this.marvelPick
      this.sitePick = mp ? new Set(marvelTiles(this.state, c, mp.id)) : kind && this.myTurn ? new Set(slingSites(this.state, c)) : new Set()
      if (mp) this.scene.showBorder([...this.sitePick], marvelSpot(this.state, c, mp.id) ?? -1)
      else if (kind && this.sitePick.size) this.scene.showBorder([...this.sitePick], pickSite(this.state, c, kind) ?? -1)
      else this.scene.showBorder([...this.borderPick], borderTarget(this.state, c))
      return
    }
    this.borderPick = new Set(); this.sitePick = new Set(); this.marvelPick = null
    if (this.plant) this.scene.showBorder(oakTiles(this.state, this.me), -1)
    if (!u || u.owner !== this.me) { this.selUnit = -1; this.scene.showSelection(null, [], []); return }
    const s = this.state
    for (const i of reachable(s, u)) if (s.players[this.me].explored[i]) this.reach.add(i)
    const d = UNITS[u.type]
    for (const [x, y] of tilesWithin(s, u.x, u.y, d.ranged ? d.range! : 1)) {
      const pv = previewAttack(s, u, x, y)
      if (pv && s.players[this.me].visible[idx(s, x, y)]) { this.targets.add(idx(s, x, y)); this.reach.delete(idx(s, x, y)) }
    }
    this.pm = pathMap(s, u, undefined, s.players[this.me])
    this.findCharge(u)
    this.scene.showSelection(u, [...this.reach], [...this.targets])
    this.scene.showCharge([...this.charge.keys()])
    this.hoverReach(...this.scene.lastHover)
    if (this.hints && u.type === 'worker' && !u.work) {
      let best = -1, bv = -Infinity
      for (let i = 0; i < s.tiles.length; i++) {
        if (s.tiles[i].owner !== this.me || !s.players[this.me].explored[i]) continue
        // Rádce navrhuje na každém poli to, co by tam postavila automatika.
        const rj = recommendJob(s, i, this.me)
        const j = rj ? tileJobs(s, i, this.me).find(o => o.ok && o.job === rj) : undefined
        if (!j || this.pm.dist[i] === Infinity) continue
        this.jobs.set(i, j.job)
        // Nejvíc se vyplatí surovina a pole, které město už obdělává; blízkost rozhoduje při shodě.
        const worked = s.cities.find(c => c.owner === this.me && c.worked.includes(i))
        const v = (s.tiles[i].res ? 6 : 0) + (worked ? 4 : 0) + (jobPending(s.tiles[i]) && s.tiles[i].job === j.job ? PENDING_BONUS : 0) - this.pm.dist[i] * 1.2
        if (v > bv) {
          bv = v; best = i
          this.jobWhy = s.tiles[i].res ? `je tu surovina ${RESOURCES[s.tiles[i].res!].name.toLowerCase()}` : worked ? `pole už obdělává město ${worked.name}, vylepšení se projeví hned` : 'z vhodných polí je hrabáčům nejblíž'
        }
      }
      this.jobBest = best
      this.scene.showJobs([...this.jobs].map(([i, job]) => ({ i, job })), best)
    }
    if (this.hints && u.type === 'settler') {
      // Nejlepší známá místa v dosahu několika tahů, dost daleko od sebe.
      const cand: [number, number][] = []
      for (let i = 0; i < s.tiles.length; i++) {
        if (!s.players[this.me].explored[i] || this.pm.dist[i] === Infinity || this.pm.dist[i] > 12) continue
        const sc = siteScore(s, this.me, i % s.W, (i / s.W) | 0)
        // Vzdálenější místo musí být o to lepší; pole, kde stěhovaví stojí, má malou výhodu.
        if (sc >= 44) cand.push([i, sc - this.pm.dist[i] * 1.2 + (this.pm.dist[i] === 0 ? 2 : 0)])
      }
      cand.sort((a, b) => b[1] - a[1])
      const picked: number[] = []
      for (const [i] of cand) {
        if (picked.length >= 5) break
        if (picked.some(j => hexDist(i % s.W, (i / s.W) | 0, j % s.W, (j / s.W) | 0) < 3)) continue
        picked.push(i)
        this.sites.set(i, siteScore(s, this.me, i % s.W, (i / s.W) | 0))
      }
      this.scene.showSites(picked.map((i, k) => ({ i, best: k === 0 })), s.players[this.me].nation)
    }
    const far = u.goto ?? u.roadTo
    if (far && !u.goto) { const path = pathTo(s, this.pm, far[0], far[1]); if (path) this.scene.showRoute(path, [far]) }
    if (u.goto) {
      const path = pathTo(s, this.pm, u.goto[0], u.goto[1])
      if (path) { this.gotoEta = pathTurns(s, u, path); this.scene.showRoute(path, [u.goto, ...u.way]) }
    }
  }

  refresh(): void {
    if (!this.inGame) return
    // Hudba podle hry: válka s jiným rodem, jinak mír podle věku.
    const me = this.player
    if (me) setMusicMood(me.war.some(w => w !== this.state.players.length - 1) ? 'war' : 'peace', me.era)
    // Přelom ročního období má vlastní skladbu.
    setMusicSeason(seasonOf(this.state), this.state.turn, !!me && asleep(this.state, me.id))
    this.computeSelection()
    this.hud.render()
    this.scene.setCursor(this.intent(...this.scene.lastHover))
    // První setkání s rodem se ohlásí hned po akci, která k němu vedla (pohyb, konec tahu, cokoli).
    this.hud.checkContacts()
  }

  /** Co udělá kliknutí na pole – podle toho se mění kurzor myši. Drží se pořadí v `onTileClick`. */
  /**
   * Najde nepřátele, na které jednotka letos zaútočí, když se nejdřív přesune: pro každé pole, kam dojde a zbude
   * jí pohyb, se zkusí, na koho odtud dosáhne. Jednotka se k tomu na chvíli „postaví“ na zkoušené pole (hned se
   * vrací), aby rozhodovala stejná pravidla jako při skutečném útoku – výhled střelců, stroje po přesunu, voda.
   * Vybírá se nejbližší pole; útok, který by znamenal vyhlášení války, se takhle nenabízí.
   */
  private findCharge(u: Unit): void {
    this.charge.clear()
    const s = this.state, d = UNITS[u.type], pm = this.pm, me = this.player
    if (!pm || d.civilian || u.attacked || u.moves <= 0) return
    const range = d.ranged ? d.range! : 1
    const keep = { x: u.x, y: u.y, moves: u.moves, moved: u.moved }
    const stops = [...this.reach].filter(i => pm.dist[i] < keep.moves).sort((a, b) => pm.dist[a] - pm.dist[b])
    try {
      for (const r of stops) {
        u.x = r % s.W; u.y = (r / s.W) | 0; u.moves = keep.moves - pm.dist[r]; u.moved = true
        for (const [x, y] of tilesWithin(s, u.x, u.y, range)) {
          const i = idx(s, x, y)
          if (this.targets.has(i) || this.charge.has(i) || !me.visible[i]) continue
          const pv = previewAttack(s, u, x, y)
          if (pv && pv.needWar < 0 && !attackBlock(s, u, x, y)) this.charge.set(i, r)
        }
      }
    } finally { u.x = keep.x; u.y = keep.y; u.moves = keep.moves; u.moved = keep.moved }
  }

  /** Odhad útoku za pochodu na (x, y): jako by vybraná jednotka už stála na poli, odkud zaútočí. */
  chargePreview(x: number, y: number): ReturnType<typeof previewAttack> {
    const s = this.state, u = this.unit, via = this.charge.get(idx(s, x, y)), pm = this.pm
    if (!u || via === undefined || !pm) return null
    const keep = { x: u.x, y: u.y, moves: u.moves, moved: u.moved }
    try {
      u.x = via % s.W; u.y = (via / s.W) | 0; u.moves = keep.moves - pm.dist[via]; u.moved = true
      const pv = previewAttack(s, u, x, y)
      return pv ? { ...pv, after: true } : null
    } finally { u.x = keep.x; u.y = keep.y; u.moves = keep.moves; u.moved = keep.moved }
  }

  /** Útok za pochodu: jednotka dojde na pole `via` a odtud zaútočí na (x, y). */
  private orderCharge(u: Unit, via: number, x: number, y: number): void {
    const s = this.state, vx = via % s.W, vy = (via / s.W) | 0
    void this.run(() => { const r = this.cmd({ t: 'move', unit: u.id, x: vx, y: vy }); if (!r.ok && r.text) this.hud.toast(r.text) }).then(() => {
      const v = this.unit
      // Cestou se mohlo něco změnit (odkrytý nepřítel, zajatý civilista): útočí se, jen když to pořád jde.
      if (v && v.id === u.id && v.x === vx && v.y === vy && previewAttack(s, v, x, y) && !attackBlock(s, v, x, y)) this.orderAttack(v, x, y)
      else if (!v || v.moves <= 0) this.autoAdvance()
    })
  }

  /** Vlastní jednotka na poli (x, y), se kterou si vybraná jednotka `u` může prohodit místo. */
  /** Krosnář a cizí město, do kterého může vést obchodní cestu (vlastní města se vybírají v panelu jednotky). */
  private tradeCity(u: Unit, x: number, y: number): boolean {
    if (u.type !== 'trader') return false
    const s = this.state, c = cityAt(s, x, y)
    return !!c && c.owner !== this.me && !!this.player.explored[idx(s, x, y)] && !routeBlock(s, this.me, traderHome(s, u), c)
  }

  private swapMate(u: Unit, x: number, y: number): Unit | undefined {
    return unitsAt(this.state, x, y).find(o => o.owner === this.me && !swapBlock(this.state, u, o))
  }

  private intent(x: number, y: number): CursorKind {
    const s = this.state
    // Výběr pole pro sazenici: praporek hned po kliknutí na projekt (i než se myš pohne), křížek nad polem, kam sázet nejde.
    if (this.plant && !this.busy && !this.hud.modalOpen) return x < 0 || !inMap(s, x, y) || !oakPlantBlock(s, this.me, idx(s, x, y)) ? 'found' : 'no'
    if (x < 0 || !inMap(s, x, y) || this.busy || s.over || this.hud.modalOpen) return ''
    const i = idx(s, x, y)
    const own = unitsAt(s, x, y).some(o => o.owner === this.me) || cityAt(s, x, y)?.owner === this.me
    if (this.aim >= 0) return 'shoot'
    const u = this.myTurn ? this.unit : undefined
    if (!u && this.city && this.targets.has(i)) return 'shoot'
    if (!u) return own ? 'select' : ''
    const path = () => !!this.pm && !!pathTo(s, this.pm, x, y)
    if (this.roadMode) return path() ? 'road' : 'no'
    if (this.targets.has(i)) return previewAttack(s, u, x, y)?.ranged ? 'shoot' : 'attack'
    if (this.charge.has(i)) return UNITS[u.type].ranged ? 'shoot' : 'attack'
    const here = u.x === x && u.y === y
    if (here) return own ? 'select' : ''
    // Na poli s vlastní jednotkou klik vybírá, i když je tam návrh práce nebo místo pro město.
    const mate = unitsAt(s, x, y).some(o => o.owner === this.me)
    if (u.type === 'settler' && this.sites.has(i) && !mate) return 'found'
    if (this.tradeCity(u, x, y)) return 'work'
    if (this.jobs.has(i) && !mate) return 'work'
    // Sousední vlastní jednotka stejného druhu: pravým tlačítkem si s ní vybraná jednotka prohodí místo.
    if (this.swapMate(u, x, y)) return 'swap'
    if (own) return 'select'
    if (!path()) return 'no'
    // Neprozkoumané pole neprozradí, že je to voda.
    return this.player.explored[i] && !isNaval(u) && !isEmbarked(s, u) && isWater(s.tiles[i]) ? 'embark' : 'move'
  }

  // ------------------------------------------------------------ akce

  /** Provede změnu stavu, přehraje animace a uloží hru. */
  async run(fn: () => void, fast = false): Promise<void> {
    if (this.busy || this.watching || this.state.over || !this.myTurn) return
    this.busy = true
    const s = this.state
    try {
      fn()
      this.scene.ensureUnitViews()
      this.scene.clearPath()
      await this.scene.play(drainEvents(), fast)
    } finally {
      this.busy = false
    }
    // Hráč mezitím odešel do menu nebo začal jinou hru: dohraný tah se ještě uloží, ale do nové hry ani nad menu nic nepatří.
    if (this.state !== s) return
    if (this.selUnit >= 0 && !this.unit) this.selUnit = -1
    this.save()
    if (!this.inGame) return
    this.refresh()
    if (this.state.over) this.gameOver()
    // Po předání tahu si hráč svá okna přečte, až zase usedne k počítači.
    else if (this.myTurn) { this.showPopups(); this.hud.checkContacts() }
  }

  private gameOver(): void {
    if (!this.net || this.net.role === 'host') { clearSave(); store.del(NET_KEY) }
    seatStore.del()
    const o = this.state.over!
    // U jednoho počítače patří závěrečná obrazovka vítězi.
    if (this.hotseat && this.state.players[o.winner]?.human && this.me !== o.winner) { this.me = o.winner; this.scene.reset(); this.refresh() }
    sfx(o.won && o.winner === this.me ? 'fanfare' : 'defeat')
    this.hud.showGameOver()
  }

  private squeaks = 0
  onTileClick(x: number, y: number, right: boolean, shift = false): void {
    if (this.busy || !this.inGame || this.hud.modalOpen || this.state.over || (!this.myTurn && !this.net)) return
    const s = this.state
    const i = idx(s, x, y)
    // Mimo svůj tah si hráč síťové hry může jen prohlížet a vybírat.
    if (this.aim >= 0) { if (right || !this.myTurn) this.stopAim(); else this.fireAt(x, y); return }
    if (this.plant) {
      if (right || !this.myTurn) { this.stopPlant(); return }
      const err = oakPlantBlock(s, this.me, i)
      if (err) { sfx('error'); this.hud.toast(err); return }
      this.hud.confirm('Zasadit sazenici sem?', 'Tím začne Projekt Starý dub: věda rodu půjde do stromu místo výzkumu a každý tah zaplatíte poplatek v žaludech. Strom už nepřesadíte.', 'Zasadit', () => {
        this.stopPlant()
        void this.run(() => { const r = this.cmd({ t: 'oakPlant', x, y }); if (!r.ok && r.text) this.hud.toast(r.text); else this.hud.showOak() })
      })
      return
    }
    const u = this.myTurn ? this.unit : undefined
    const from = this.city
    // Morské prasátko na kliknutí něco řekne (slovensky); klik, kterým se na ně útočí, zůstává útokem.
    if (!right && this.player.visible[i] && !(u && (this.targets.has(i) || this.charge.has(i))) && unitsAt(s, x, y).some(o => o.type === 'guinea')) this.hud.toast(`${UNITS.guinea.name}: „${verminVoice('click', this.squeaks++)}“`)
    if (this.marvelPick) {
      // Výběr pole pro div: klik na zvýrazněné pole stavbu zadá, cokoli jiného výběr zruší.
      const mp = this.marvelPick
      this.marvelPick = null
      if (from && from.id === mp.city && this.myTurn && !right && this.sitePick.has(i)) { this.chooseBuild(from, { kind: 'building', id: mp.id, tile: i }, mp.front); return }
      this.hud.toast('Výběr pole pro div zrušen.')
      this.refresh()
      return
    }
    if (!u && from && this.myTurn && !right && this.sitePick.has(i)) {
      void this.run(() => { const r = this.cmd({ t: 'site', city: from.id, tile: i }); if (!r.ok && r.text) this.hud.toast(r.text); else sfx('click') })
      return
    }
    if (!u && from && this.myTurn && !right && this.targets.has(i)) {
      void this.run(() => { const r = this.cmd({ t: 'cityShoot', city: from.id, x, y }); if (!r.ok && r.text) this.hud.toast(r.text) })
      return
    }
    if (!u && from && this.myTurn && !right && this.borderPick.has(i)) {
      void this.run(() => { const r = this.cmd({ t: 'border', city: from.id, tile: i }); if (!r.ok && r.text) this.hud.toast(r.text); else sfx('click') })
      return
    }
    if (u && this.roadMode) {
      this.roadMode = false
      if (right) { this.refresh(); return }
      if (!this.pm || !pathTo(s, this.pm, x, y)) { sfx('error'); this.hud.toast('Tam hrabáči stezku nedovedou.'); this.refresh(); return }
      sfx('build')
      void this.run(() => { this.cmd({ t: 'roadTo', unit: u.id, x, y }) }).then(() => { this.hud.toast('Hrabáči postaví stezku až na označené pole.'); this.autoAdvance() })
      return
    }
    if (u) {
      if (this.targets.has(i)) { this.orderAttack(u, x, y); return }
      // Nepřítel, ke kterému jednotka letos dojde a ještě zaútočí: přesun a útok jedním kliknutím.
      if (this.charge.has(i) && !right && !shift) { this.orderCharge(u, this.charge.get(i)!, x, y); return }
      // Nepřítel na dosah, ale útok nejde: říct proč (málo pohybu, výhled, stroj po přesunu).
      const blocked = this.player.visible[i] ? attackBlock(s, u, x, y) : null
      if (blocked) { sfx('error'); this.hud.toast(blocked); return }
      // Civilisté rodu, se kterým je mír: zajmout je znamená válku.
      const foe = this.player.visible[i] ? captureNeedsWar(s, u, x, y) : -1
      if (foe >= 0) {
        const n = NATIONS[s.players[foe].nation]
        const what = unitsAt(s, x, y).find(o => o.owner === foe)!
        this.hud.confirm('Vyhlásit válku?', `${what.type === 'worker' ? 'Zajmout hrabáče' : `Zničit jednotku ${UNITS[what.type].name}`} rodu ${n.name} znamená válku. ${n.leader} vám to jen tak nezapomene.`, 'Vyhlásit válku', () => {
          void this.run(() => { const r = this.cmd({ t: 'move', unit: u.id, x, y, war: true }); if (!r.ok && r.text) this.hud.toast(r.text) }).then(() => { const v = this.unit; if (!v || v.moves <= 0) this.autoAdvance() })
        })
        return
      }
      // Krosnář: klik na cizí město = dojít k němu a založit obchodní cestu.
      if (this.tradeCity(u, x, y) && !right && !shift) { this.orderTrade(u, cityAt(s, x, y)!.id); return }
      // Stěhovaví: klik na doporučené místo = dojít tam a založit město.
      // Na poli s vlastní jednotkou levé tlačítko vybírá – stěhovavé ani hrabáče tam neposílá (to jde pravým).
      const mateHere = unitsAt(s, x, y).some(o => o.owner === this.me)
      if (u.type === 'settler' && this.sites.has(i) && !right && !shift && !mateHere && !(u.x === x && u.y === y)) {
        sfx('build')
        void this.run(() => { this.cmd({ t: 'move', unit: u.id, x, y, todo: 'found' }) }).then(() => {
          const c = cityAt(s, x, y)
          if (c && c.owner === this.me && !this.unit) { this.selCity = c.id; this.refresh() }
          else { this.hud.toast('Stěhovaví vyrazili a na místě založí město.'); this.autoAdvance() }
        })
        return
      }
      // Hrabáči: klik na pole se značkou návrhu = dojít tam a postavit vylepšení.
      const job = this.jobs.get(i)
      if (job && !right && !shift && !mateHere && !(u.x === x && u.y === y)) {
        sfx('build')
        void this.run(() => { this.cmd({ t: 'move', unit: u.id, x, y, todo: job as JobId }) }).then(() => { const v = this.unit; if (v && (v.work || v.moves <= 0 || v.goto)) this.autoAdvance() })
        return
      }
      // Pravé tlačítko (nebo Shift + klik) na sousední vlastní jednotku stejného druhu: prohodit místa.
      const mate = right || shift ? this.swapMate(u, x, y) : undefined
      if (mate) {
        sfx('move')
        void this.run(() => { const r = this.cmd({ t: 'swap', unit: u.id, with: mate.id }); if (!r.ok && r.text) this.hud.toast(r.text) }).then(() => { const v = this.unit; if (!v || v.moves <= 0) this.autoAdvance() })
        return
      }
      // Levé tlačítko pošle jednotku i na vzdálené pole; na poli s vlastní jednotkou či městem vždy vybírá (tam posílá pravé tlačítko).
      const own = unitsAt(s, x, y).some(o => o.owner === this.me) || cityAt(s, x, y)?.owner === this.me
      if (!(u.x === x && u.y === y) && (right || shift || !own)) { this.orderMove(u, x, y, shift); return }
    }
    if (right) return
    // Výběr: postupně voják, stroj, civilista, město.
    // Vlastní žaludový prak bez jednotky na poli: otevře Projekt Starý dub.
    if (slingAt(s, i)?.owner === this.me && !unitsAt(s, x, y).some(o => o.owner === this.me)) { sfx('select'); this.hud.showOak(); return }
    const rank = { mil: 0, eng: 1, civ: 2 } as const
    const mine = unitsAt(s, x, y).filter(o => o.owner === this.me).sort((a, b) => rank[slotOf(a)] - rank[slotOf(b)])
    const c = cityAt(s, x, y)
    const opts: (Unit | City)[] = [...mine]
    if (c && c.owner === this.me) opts.push(c)
    if (!opts.length) { this.selUnit = -1; this.selCity = -1; this.refresh(); return }
    const curIdx = opts.findIndex(o => ('type' in o ? o.id === this.selUnit : o.id === this.selCity))
    const next = opts[(curIdx + 1) % opts.length]
    sfx('select')
    if ('type' in next) this.select(next)
    else this.openCity(next)
  }

  /** Začne mířit obřím žaludem z praku na poli `tile`: další klik na mapu vybere cíl. */
  startAim(tile: number): void {
    if (!this.myTurn || this.busy) return
    this.selUnit = -1; this.selCity = -1
    this.aim = tile
    this.hud.closeModal()
    this.refresh()
    this.onHover(...this.scene.lastHover)
    this.hud.toast('Vyberte cíl obřího žaludu. Zásah dopadne na pole a šest polí kolem. Esc, pravé tlačítko nebo dlouhý stisk prstem míření zruší.')
  }

  stopAim(): void { this.aim = -1; this.scene.showAim([]); this.refresh() }

  /** Začne výběr pole pro sazenici Starého dubu: zvýrazní volná pole rodu, další klik na mapu zasadí. */
  startPlant(): void {
    if (!this.myTurn || this.busy) return
    const err = oakPlantBlock(this.state, this.me)
    if (err) { sfx('error'); this.hud.toast(err); return }
    this.selUnit = -1; this.selCity = -1
    this.plant = true
    this.hud.closeModal()
    this.refresh()
    this.hud.toast('Vyberte pole pro sazenici: kterékoli zvýrazněné pole vašeho území. Nejlépe hluboko ve vlastním kraji, kam cizí čenichové nedohlédnou. Esc, pravé tlačítko nebo dlouhý stisk prstem výběr zruší.')
  }

  stopPlant(): void { this.plant = false; this.scene.showBorder([], -1); this.refresh() }

  /** Přepne vědu rodu mezi Projektem Starý dub a výzkumem. */
  oakWork(on: boolean): void {
    const r = this.cmd({ t: 'oakWork', on })
    if (!r.ok) { if (r.text) this.hud.toast(r.text); return }
    sfx('build')
    this.commit()
  }

  /** Odpal na pole x, y: řekne, proč to nejde, nebo se zeptá na potvrzení a vystřelí. */
  private fireAt(x: number, y: number): void {
    const s = this.state, from = this.aim
    const err = acornBlock(s, this.me, from, x, y)
    if (err) { sfx('error'); this.hud.toast(err); return }
    const i = idx(s, x, y), seen = !!this.player.visible[i]
    const c = this.player.explored[i] ? cityAt(s, x, y) : undefined
    const near = [[x, y] as [number, number], ...neighbors(s, x, y)].filter(n => this.player.visible[idx(s, n[0], n[1])]).flatMap(n => unitsAt(s, n[0], n[1]))
    const foes = near.filter(o => o.owner !== this.me).length, own = near.filter(o => o.owner === this.me).length
    const what = c
      ? `Sídlo ${c.name} (${c.owner === barbId(s) ? 'strážci' : NATIONS[s.players[c.owner].nation].name}) má ${c.pop} obyvatel: ${acornRazes(c) ? 'zásah ho srovná se zemí.' : sheltered(c) ? `má ${BUILDINGS.shelter.name.toLowerCase()}, přijde jen o ${acornLoss(c)} obyvatele a palisády.` : `přijde o ${OAK.pop} obyvatel, palisády a ${OAK.ruin} stavby.`}`
      : seen ? 'Na poli není sídlo.' : 'Co na poli je, nevidíte.'
    const text = `${what}${foes ? ` V zásahu je ${foes} cizích jednotek.` : ''}${own ? ` Pozor: v zásahu jsou i vaše jednotky (${own}).` : ''} Kraj kolem na ${OAK.wild} tahů zaroste houštím a všechny rody vám to budou pamatovat. Odpal stojí ${OAK.shot} žaludů, prak se pak ${OAK.reload} tahů nabíjí.`
    this.hud.confirm('Odpálit obří žalud?', text, 'Odpálit', () => {
      this.aim = -1; this.scene.showAim([])
      void this.run(() => { const r = this.cmd({ t: 'acorn', from, x, y }); if (!r.ok && r.text) this.hud.toast(r.text) })
    })
  }

  private orderMove(u: Unit, x: number, y: number, append = false): void {
    const s = this.state
    if (append && u.goto) {
      const r = this.cmd({ t: 'waypoint', unit: u.id, x, y })
      if (!r.ok) { sfx('error'); if (r.text) this.hud.toast(r.text); return }
      sfx('click'); this.hud.toast(`Průjezdní bod ${u.way.length} přidán do fronty rozkazů.`)
      this.commit()
      return
    }
    if (!this.pm || !pathTo(s, this.pm, x, y)) { sfx('error'); this.hud.toast('Tam se jednotka nedostane.'); return }
    void this.run(() => { this.cmd({ t: 'move', unit: u.id, x, y }) }).then(() => {
      const v = this.unit
      if (v && v.goto && this.gotoEta > 0) this.hud.toast(`${UNITS[v.type].name}: na cestě, dorazí za ${this.gotoEta} ${this.gotoEta === 1 ? 'tah' : this.gotoEta < 5 ? 'tahy' : 'tahů'}.`)
      if (v && v.moves <= 0) this.autoAdvance()
    })
  }

  private orderAttack(u: Unit, x: number, y: number): void {
    const s = this.state
    const pv = previewAttack(s, u, x, y)
    if (!pv) return
    const go = (war = false) => void this.run(() => { this.cmd({ t: 'attack', unit: u.id, x, y, war }) }).then(() => { const v = this.unit; if (!v || v.moves <= 0) this.autoAdvance() })
    if (pv.needWar >= 0 && pv.city?.state) {
      this.hud.confirm('Napadnout svobodný kmen?', `Útokem na ${pv.city.name} přijdete o všechny body vztahu a jeho výhody, palisády po vás začnou střílet. Dobytí vám zazlí i ostatní svobodné kmeny.`, 'Zaútočit', () => { go(true) })
    } else if (pv.needWar >= 0) {
      const n = NATIONS[s.players[pv.needWar].nation]
      this.hud.confirm(`Vyhlásit válku?`, `Útok na rod ${n.name} znamená válku. ${n.leader} vám to jen tak nezapomene.`, 'Vyhlásit válku', () => {
        go(true)
      })
    } else go()
  }

  /** Po vyčerpání pohybu skočí na další jednotku, která čeká na rozkaz. */
  private autoAdvance(): void {
    const n = this.idleUnits()[0]
    if (n) window.setTimeout(() => { if (!this.busy && this.inGame) this.select(n, true) }, 180)
    else { this.selUnit = -1; this.refresh() }
  }

  idleUnits(): Unit[] {
    return unitsOf(this.state, this.me).filter(u => u.moves > 0 && !u.skip && !u.sleep && !u.fortified && !u.work && !u.goto && !u.auto && !u.roadTo && u.escort === undefined)
  }

  attention(): Attention {
    const s = this.state
    const cs = citiesOf(s, this.me), p = this.player
    if (cs.length && !p.research && !oakWorking(s, p.id) && availableTechs(p).length) return { kind: 'research' }
    if (cs.length && traditionReady(p)) return { kind: 'tradition' }
    const c = cs.find(o => !o.build)
    if (c) return { kind: 'city', city: c }
    const idle = this.idleUnits()
    if (idle.length) {
      const cur = this.unit
      const pick = cur && idle.length > 1 ? idle.filter(u => u.id !== cur.id).sort((a, b) => hexDist(a.x, a.y, cur.x, cur.y) - hexDist(b.x, b.y, cur.x, cur.y))[0] : idle[0]
      return { kind: 'unit', unit: pick }
    }
    return { kind: 'end' }
  }

  /** Všechno, co ještě čeká na rozhodnutí, v pořadí, v jakém to nabízí hlavní tlačítko. */
  pending(): Attention[] {
    const s = this.state, cs = citiesOf(s, this.me), p = this.player
    const out: Attention[] = []
    if (cs.length && !p.research && !oakWorking(s, p.id) && availableTechs(p).length) out.push({ kind: 'research' })
    if (cs.length && traditionReady(p)) out.push({ kind: 'tradition' })
    for (const c of cs) if (!c.build) out.push({ kind: 'city', city: c })
    for (const u of this.idleUnits()) out.push({ kind: 'unit', unit: u })
    return out
  }

  /** Skok na položku ze seznamu u hlavního tlačítka. */
  attend(a: Attention): void {
    if (this.busy || this.state.over || !this.myTurn || this.hud.modalOpen) return
    sfx('click')
    if (a.kind === 'research') this.hud.showTech()
    else if (a.kind === 'tradition') this.hud.showTraditions()
    else if (a.kind === 'city') this.openCity(a.city)
    else if (a.kind === 'unit') this.select(a.unit, 'always')
  }

  /** Pohledy na mapu (klávesa O): práce pro hrabáče, nebezpečí příští tah, území rodů, obchodní stezky, místa pro sídlo. */
  cycleLens(to?: Lens): void {
    const order: Lens[] = ['', 'work', 'danger', 'owner', 'trade', 'settle']
    const next = to ?? order[(order.indexOf(this.scene.lens) + 1) % order.length]
    sfx('click')
    this.scene.setLens(next === this.scene.lens && to !== undefined ? '' : next)
    this.refresh()
  }

  /** Hlavní tlačítko: vyřídí, co čeká, jinak ukončí tah. */
  mainAction(force = false): void {
    if (this.busy || this.state.over || this.hud.modalOpen) return
    if (!this.myTurn) {
      if (this.canResume) { this.resumeTurn(); return }
      if (this.canForceEnd) {
        const p = this.state.players[this.offlineActor]
        this.hud.confirm('Předat rod počítači?', `${this.seatName(p.id) || 'Hráč'} nemá spojení. Za rod ${NATIONS[p.nation].name} dohraje tah počítač a povede ho i v dalších tazích. Hráč se může kdykoli vrátit stejným kódem; hrát zase začne od následujícího tahu.`, 'Předat počítači', () => this.forceEnd())
      }
      return
    }
    const a = force ? { kind: 'end' as const } : this.attention()
    sfx('click')
    if (a.kind === 'research') this.hud.showTech()
    else if (a.kind === 'tradition') this.hud.showTraditions()
    else if (a.kind === 'city') this.openCity(a.city)
    else if (a.kind === 'unit') this.select(a.unit, 'always')
    else this.endTurn()
  }

  /** Lze se vrátit k tahu, který hráč už ukončil? */
  get canResume(): boolean { return !!this.net && this.net.ready && canResume(this.state, this.me) }

  resumeTurn(): void {
    if (this.busy || !this.canResume) return
    sfx('click')
    const r = this.cmd({ t: 'resume' })
    this.commit()
    this.hud.toast(r.ok ? 'Jste zpět ve svém tahu.' : r.text ?? 'K tahu se už vrátit nejde.')
  }

  endTurn(): void {
    if (this.busy || this.state.over || !this.myTurn) return
    this.selCity = -1
    sfx('turn')
    this.hud.setWaiting(true)
    this.hud.markNotesRead()
    const s = this.state
    void this.run(() => { this.cmd({ t: 'endTurn' }) }, true).then(() => {
      this.hud.setWaiting(false)
      if (this.state.over || !this.inGame || this.state !== s) return
      // Na řadě je další hráč: po síti jen čekáme, u téhož počítače se předává místo.
      if (!this.myTurn) { if (this.net) this.refresh(); else this.handover(); return }
      const u = this.unit
      if (!u || u.moves <= 0) { const n = this.idleUnits()[0]; if (n) this.select(n, true) }
      this.hud.announceNotes()
      this.hud.checkOffers()
    })
  }

  /** Rozhodnutí o právě dobytém městském státu. */
  stateFate(city: number, fate: StateFate): void {
    if (this.busy || !this.myTurn) return
    this.hud.closeModal()
    void this.run(() => {
      const r = this.cmd({ t: 'stateFate', city, fate })
      if (!r.ok) { sfx('error'); if (r.text) this.hud.toast(r.text) }
      else sfx(fate === 'annex' ? 'build' : 'quest')
    })
  }

  /** Dar v žaludech svobodnému kmeni podle jeho úkolu. */
  stateGift(city: number): void {
    if (this.busy || !this.myTurn) return
    void this.run(() => {
      const r = this.cmd({ t: 'stateGift', state: city })
      if (!r.ok) { sfx('error'); if (r.text) this.hud.toast(r.text) }
    }).then(() => { const c = cityById(this.state, city); if (isState(c)) this.hud.showState(c) })
  }

  unitAction(a: string): void {
    const u = this.unit
    if (!u || this.busy || !this.myTurn) return
    const s = this.state
    const unit = u.id
    if (a === 'stategive') {
      const c = giftUnitTarget(s, u)
      if (!c) return
      this.hud.confirm('Darovat jednotku?', `${UNITS[u.type].name} přejde do služeb svobodného kmene ${c.name}. O jednotku přijdete, vztah vzroste o ${QUEST_POINTS.unit}.`, 'Darovat', () => {
        void this.run(() => { const r = this.cmd({ t: 'stateUnit', unit, state: c.id }); if (!r.ok) { sfx('error'); if (r.text) this.hud.toast(r.text) } else this.selUnit = -1 })
      })
      return
    }
    if (a === 'found') {
      const err = canFoundCity(s, u)
      if (err) { sfx('error'); this.hud.toast(err); return }
      void this.run(() => { const r = this.cmd({ t: 'found', unit }); if (r.city !== undefined) { this.selUnit = -1; this.selCity = r.city } })
      return
    }
    if (a.startsWith('imp:')) {
      const job = a.slice(4) as JobId
      if (this.cmd({ t: 'work', unit, job }).ok) { sfx('build'); this.hud.toast(`${jobInfo(job).name}: hotovo za ${u.workLeft} ${u.workLeft === 1 ? 'tah' : u.workLeft < 5 ? 'tahy' : 'tahů'}.`); this.save(); this.autoAdvance(); this.refresh() }
      return
    }
    if (a === 'merge') {
      // Přednost má větší spojení, pak zdravější soused.
      const to = mergeTargets(s, u).sort((p, q) => unitSize(q) - unitSize(p) || q.hp - p.hp)[0]
      if (!to) { sfx('error'); this.hud.toast('Vedle nestojí stejná jednotka, se kterou by se šlo spojit.'); return }
      void this.run(() => { const r = this.cmd({ t: 'merge', unit, into: to.id }); if (r.ok) { sfx('build'); this.selUnit = to.id } else if (r.text) this.hud.toast(r.text) })
      return
    }
    if (a === 'split') {
      const why = splitBlock(s, u)
      if (why) { sfx('error'); this.hud.toast(why); return }
      void this.run(() => { if (this.cmd({ t: 'split', unit }).ok) sfx('build') })
      return
    }
    if (a === 'pillage') {
      const why = pillageBlock(s, u)
      if (why) { sfx('error'); this.hud.toast(why); return }
      void this.run(() => { if (this.cmd({ t: 'pillage', unit }).ok) sfx('build') }).then(() => this.autoAdvance())
      return
    }
    if (a === 'escort') {
      // Doprovod: přednost má civilista či stroj na stejném poli, jinak ten hned vedle, který doprovod ještě nemá.
      const near = unitsOf(s, this.me).filter(o => slotOf(o) !== 'mil' && hexDist(o.x, o.y, u.x, u.y) <= 1)
        .sort((p, q) => hexDist(p.x, p.y, u.x, u.y) - hexDist(q.x, q.y, u.x, u.y) || Number(!!escortOf(s, p)) - Number(!!escortOf(s, q)))
      const ward = near[0]
      if (!ward) { sfx('error'); this.hud.toast('U jednotky nestojí žádná vaše civilní jednotka ani stroj.'); return }
      void this.run(() => { this.cmd({ t: 'escort', unit, ward: ward.id }) }).then(() => { this.hud.toast(`${UNITS[u.type].name} doprovází jednotku ${UNITS[ward.type].name}: půjde všude s ní.`); this.autoAdvance() })
      return
    }
    if (a.startsWith('trade:')) { this.orderTrade(u, Number(a.slice(6))); return }
    if (a === 'roadto') { this.roadMode = !this.roadMode; sfx('click'); if (this.roadMode) this.hud.toast('Klikněte na pole, kam má stezka vést (pravé tlačítko nebo dlouhý stisk prstem ruší).'); this.refresh(); return }
    if (a.startsWith('promo:')) {
      if (this.cmd({ t: 'promo', unit, id: a.slice(6) as PromoId }).ok) { sfx('quest'); this.commit() }
      return
    }
    if (a === 'upgradeall') {
      // Přezbrojí všechny jednotky téhož druhu, u kterých to právě jde a na které stačí žaludy.
      void this.run(() => { this.cmd({ t: 'upgrade', unit, all: true }) })
      return
    }
    if (a === 'upgrade') {
      const err = upgradeBlock(s, u)
      if (err) { sfx('error'); this.hud.toast(err); return }
      void this.run(() => { this.cmd({ t: 'upgrade', unit }) })
      return
    }
    if (a === 'disband') {
      this.hud.confirm('Rozpustit jednotku?', `${UNITS[u.type].name}: jednotka bude nenávratně rozpuštěna.${disbandGain(this.state, u) ? ' Sídlo, ve kterém stojí, získá zpět obyvatele.' : ''}`, 'Rozpustit', () => {
        void this.run(() => { this.cmd({ t: 'disband', unit }) })
      })
      return
    }
    if (a !== 'auto' && a !== 'fortify' && a !== 'heal' && a !== 'sleep' && a !== 'skip' && a !== 'wake') return
    if (!this.cmd({ t: 'order', unit, o: a }).ok) return
    if (a === 'wake') { this.commit(); return }
    if (a === 'auto') this.hud.toast(u.type === 'worker' ? 'Hrabáči budou sami vylepšovat pole. Zrušíte tlačítkem Probudit.' : 'Jednotka bude sama zkoumat mapu. Zrušíte tlačítkem Probudit.')
    sfx('click')
    this.save()
    this.autoAdvance()
    this.refresh()
  }

  /** Přidá položku do výroby města: na konec fronty, s `front` hned na řadu. */
  chooseBuild(c: City, it: BuildItem, front = false): void {
    // Div hvozdu: napřed se vybere pole, na kterém bude stát.
    if (it.kind === 'building' && isMarvel(it.id) && it.tile === undefined) {
      if (!marvelTiles(this.state, c, it.id).length) { sfx('error'); this.hud.toast('Sídlo nemá pro tento div vhodné pole.'); return }
      this.marvelPick = { city: c.id, id: it.id, front }
      sfx('click')
      this.hud.toast('Vyberte na mapě zvýrazněné pole, kde má div stát. Kliknutí jinam výběr zruší.')
      this.refresh()
      return
    }
    const r = this.cmd({ t: 'build', city: c.id, item: it, front })
    if (!r.ok) { sfx('error'); if (r.text) this.hud.toast(r.text); return }
    sfx('build')
    this.commit()
  }

  /** Krosnář vyrazí založit obchodní cestu do města (nebo ji založí hned, stojí-li u něj). */
  orderTrade(u: Unit, city: number): void {
    void this.run(() => {
      const r = this.cmd({ t: 'trade', unit: u.id, city })
      if (r.ok) sfx('build')
      else { sfx('error'); if (r.text) this.hud.toast(r.text) }
    }).then(() => { const v = this.unit; if (!v || v.goto || v.moves <= 0) this.autoAdvance() })
  }

  routeCancel(from: number, to: number): void {
    const s = this.state, a = cityById(s, from), b = cityById(s, to)
    this.hud.confirm('Zrušit obchodní stezku?', `Stezka ${a?.name ?? '?'} – ${b?.name ?? '?'} přestane vynášet a místo se uvolní pro jinou. Novou stezku musí založit nový krosnář.`, 'Zrušit stezku', () => {
      if (this.cmd({ t: 'unroute', from, to }).ok) { sfx('click'); this.commit() }
    })
  }

  queueRemove(c: City, i: number): void { if (this.cmd({ t: 'unqueue', city: c.id, i }).ok) { sfx('click'); this.commit() } }
  queuePromote(c: City, i: number): void { if (this.cmd({ t: 'promote', city: c.id, i }).ok) { sfx('build'); this.commit() } }

  /** Výnosy polí na mapě (klávesa V). */
  toggleYields(on = !this.scene.yields): void {
    sfx('click')
    this.scene.setYields(on)
    if (this.inGame) this.hud.toast(on ? 'Výnosy polí jsou vidět na mapě. Vypnete je klávesou V.' : 'Výnosy polí skryté. Zapnete je klávesou V nebo v menu.')
  }

  toggleHints(on = !this.hints): void {
    this.hints = on
    try { localStorage.setItem('stary-dub-hints', on ? '1' : '0') } catch { /* bez úložiště */ }
    sfx('click')
    this.hud.toast(on ? 'Tipy zapnuty: žárovka označuje doporučenou volbu.' : 'Tipy vypnuty. Zapnete je žárovkou v horní liště (klávesa I).')
    this.refresh()
  }

  advise(c: City): void {
    if (!this.cmd({ t: 'advise', city: c.id }).ok) return
    sfx('build')
    this.commit()
  }

  /** Zaměření města: obyvatelé se hned přeskupí. */
  focusCity(c: City, focus: CityFocus | null): void {
    if (!this.cmd({ t: 'focus', city: c.id, focus }).ok) return
    sfx('click')
    this.commit()
  }

  /** Růst hranic města: přepnutí režimu a (v ručním režimu) volba dalšího pole kliknutím na mapě. */
  borderMode(c: City, mode: 'auto' | 'manual'): void {
    if (!this.cmd({ t: 'border', city: c.id, mode }).ok) return
    sfx('click')
    if (mode === 'manual') this.hud.toast('Fialově označená pole může město zabrat. Klikněte na to, které má být další.')
    this.commit()
  }

  buyNow(c: City, item?: BuildItem): void {
    void this.run(() => { sfx(this.cmd({ t: 'buy', city: c.id, item }).ok ? 'found' : 'error') })
  }

  chooseTradition(id: TraditionId): void {
    if (!this.cmd({ t: 'tradition', id }).ok) { sfx('error'); return }
    sfx('quest')
    this.commit()
  }

  /** Zvolí výzkum; u vzdálené technologie naplánuje celou cestu k ní. S `append` se zařadí za dosavadní plán. */
  chooseTech(t: TechId, append = false): void {
    if (!this.cmd({ t: 'research', tech: t, append }).ok) return
    sfx('build')
    this.commit()
  }

  /** Přehraje zvuky, které příkaz vyvolal (bez animací). */
  private sounds(): void { for (const ev of drainEvents()) if (ev.e === 'sound') sfx(ev.id) }

  proposePeace(pid: number): { ok: boolean; text: string } {
    if (!atWar(this.state, this.me, pid)) return { ok: true, text: '' }
    const r = this.cmd({ t: 'peace', vs: pid })
    sfx(r.ok ? 'quest' : 'error')
    this.commit()
    return { ok: r.ok, text: r.text ?? '' }
  }

  declare(pid: number): void {
    this.cmd({ t: 'war', vs: pid })
    this.sounds()
    this.commit()
  }

  /** Diplomatická akce hráče; vrací odpověď soupeře. */
  diplo(kind: string, pid: number, arg: string): string {
    const r = this.cmd({ t: 'diplo', kind: kind as 'gift' | 'sell' | 'buy' | 'ally' | 'borders' | 'embassy' | 'expel' | 'view', vs: pid, arg })
    this.sounds()
    sfx(r.ok ? 'quest' : 'error')
    this.commit()
    return r.text ?? ''
  }

  answerOffer(from: number, accept: boolean): void {
    this.cmd({ t: 'answer', from, accept })
    this.sounds()
    this.commit()
  }

  /** Rada rádce přečtena. */
  tipRead(id: string): void { this.cmd({ t: 'tip', id }); this.commit() }

  // ------------------------------------------------------------ vstup

  onHover(x: number, y: number): void {
    if (!this.inGame) return
    this.hud.hover(x, y)
    this.scene.setCursor(this.intent(x, y))
    {
      // Míření střelbou: nad cílem v dostřelu se ukáže oblouk letu od střelce (jednotky, nebo otevřeného sídla).
      const s = this.state, u = this.myTurn ? this.unit : undefined
      const hit = x >= 0 && inMap(s, x, y) && !this.busy && this.aim < 0 && this.targets.has(idx(s, x, y))
      const from: [number, number] | null = !hit ? null : u ? (previewAttack(s, u, x, y)?.ranged ? [u.x, u.y] : null) : this.city ? [this.city.x, this.city.y] : null
      this.scene.showShot(from, [x, y])
    }
    if (this.aim >= 0) { this.scene.showAim(x >= 0 && inMap(this.state, x, y) ? [idx(this.state, x, y), ...neighbors(this.state, x, y).map(n => idx(this.state, n[0], n[1]))] : []); this.scene.clearPath(); return }
    this.hoverReach(x, y)
    const u = this.unit
    this.hoverEta = -1
    if (!u || this.busy || x < 0 || !this.pm) { this.scene.clearPath(); return }
    const i = idx(this.state, x, y)
    if (this.targets.has(i) || (u.x === x && u.y === y)) { this.scene.clearPath(); return }
    // Útok za pochodu: ukázat cestu na pole, odkud jednotka zaútočí.
    const via = this.charge.get(i)
    if (via !== undefined) { const p = pathTo(this.state, this.pm, via % this.state.W, (via / this.state.W) | 0); if (p) this.scene.showPath(p, () => true); else this.scene.clearPath(); return }
    const path = pathTo(this.state, this.pm, x, y)
    if (!path || path.length > 60) { this.scene.clearPath(); return }
    this.hoverEta = pathTurns(this.state, u, path)
    this.hud.hover(x, y)
    this.scene.showPath(path, k => this.reach.has(k) || (this.pm!.dist[k] <= u.moves && u.moves > 0))
  }

  /** Bojová jednotka, kterou hráč na poli vidí (liška v záloze se neprozradí). */
  private shownMilitary(x: number, y: number): Unit | undefined {
    const s = this.state
    if (x < 0 || !inMap(s, x, y) || !this.player.visible[idx(s, x, y)]) return undefined
    return unitsAt(s, x, y).find(o => !UNITS[o.type].civilian && this.scene.unitVisible(o))
  }

  /** Dosah jednotky pod kurzorem: cizí vždy, vlastní jen když není žádná vybraná (jinak by se značky pletly). */
  private hoverReach(x: number, y: number): void {
    const u = this.busy || this.hud.modalOpen ? undefined : this.shownMilitary(x, y)
    const own = !!u && u.owner === this.me
    if (!u || (own && (this.unit || this.city))) {
      // Vybraný střelec ukazuje, kam dostřelí.
      const sel = this.unit
      this.scene.showReach(sel && UNITS[sel.type].ranged && sel.owner === this.me ? { move: [], fire: unitReach(this.state, sel, this.me).fire.filter(i => !this.targets.has(i)) } : null)
      return
    }
    this.scene.showReach(unitReach(this.state, u, this.me), own)
  }

  onCameraMove(): void { if (this.inGame) this.hud.cameraMoved() }
  onUnitHit(id: number, hp: number): void { if (this.inGame && id === this.selUnit) this.hud.unitHit(hp) }
  onCityHit(x: number, y: number, hp: number, walls: number): void { if (this.inGame) this.hud.cityHit(x, y, hp, walls) }

  private onKey(e: KeyboardEvent): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (this.hud.navKey(e)) return
    if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return
    // V menu jde klávesou jen zavřít otevřené okno (návod, encyklopedie).
    if (!this.inGame) { if (e.key === 'Escape' && this.hud.modalOpen) this.hud.closeModal(); return }
    if (this.hud.modalOpen) { if (e.key === 'Escape') this.hud.closeModal(); return }
    const k = e.key.toLowerCase()
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) this.mainAction(e.shiftKey); return }
    // Esc ruší výběr; když není co rušit, otevře menu.
    if (e.key === 'Escape') { if (this.aim >= 0) { this.stopAim(); return } if (this.plant) { this.stopPlant(); return } if (this.roadMode) this.roadMode = false; else if (this.selUnit < 0 && this.selCity < 0) { this.hud.showGameMenu(); return } else { this.selUnit = -1; this.selCity = -1 } this.refresh(); return }
    if (k === 'n' || e.key === 'Tab') { e.preventDefault(); const a = this.idleUnits(); if (a.length) { const cur = a.findIndex(u => u.id === this.selUnit); const to = e.shiftKey ? (cur < 0 ? a.length - 1 : cur + a.length - 1) : cur + 1; this.select(a[to % a.length], 'always') } return }
    if (k === 't') { this.hud.showTech(); return }
    if (k === 'c') { this.hud.showTraditions(); return }
    if (k === 'l') { this.hud.toggleOverview(); return }
    if (k === 'i') { this.toggleHints(); return }
    if (k === 'v') { this.toggleYields(); return }
    if (k === 'q') { this.scene.setTilted(!this.scene.tilted); this.hud.render(); return }
    if (e.key === ',' || e.key === '.') { this.scene.setTurn(e.key === ',' ? -1 : 1); return }
    if (k === 'o') { this.cycleLens(); return }
    if (k === 'm') { this.hud.showMission(); return }
    if (k === 'k') { this.hud.showPedia(); return }
    if (k === 'y' && this.net) { e.preventDefault(); this.hud.toggleChat(); return }
    if (k === 'h' || e.key === '?') { this.hud.showHelp(); return }
    if (e.key === '+' || e.key === '=') { this.scene.zoomBy(1); return }
    if (e.key === '-') { this.scene.zoomBy(-1); return }
    const u = this.unit
    if (!u) return
    if (k === 'b' && u.type === 'settler') this.unitAction('found')
    else if (k === 'f' && !isCivilian(u) && !isEmbarked(this.state, u)) this.unitAction(e.shiftKey && u.hp < 100 ? 'heal' : 'fortify')
    else if (k === 'e' && (u.type === 'worker' || u.type === 'scout' || isNaval(u) || !isCivilian(u))) this.unitAction('auto')
    else if (k === 'r' && u.type === 'worker') this.unitAction('roadto')
    else if (k === 'g' && !isCivilian(u) && !isNaval(u)) this.unitAction(u.escort === undefined ? 'escort' : 'wake')
    else if (k === 'u' && !isCivilian(u)) this.unitAction('upgrade')
    else if (k === 'p' && !isCivilian(u)) this.unitAction('pillage')
    else if (k === 'j' && !isCivilian(u)) this.unitAction('merge')
    else if (k === 'z') this.unitAction('sleep')
    else if (k === 'x') this.unitAction('skip')
  }
}
