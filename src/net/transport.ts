// Spojení mezi hráči: WebRTC přes PeerJS (jen seznámení jde přes veřejný server, hra pak teče napřímo),
// a pro zkoušení na jednom počítači náhrada přes BroadcastChannel mezi panely prohlížeče.
import type { DataConnection, Peer as PeerT } from 'peerjs'
import { iceServers, STUN_ONLY } from './ice.ts'
import type { HostEnd, Link, Msg } from './session.ts'

export interface Transport {
  /** Otevře místnost s daným kódem. Odmítne, když je kód obsazený. */
  host(code: string): Promise<HostEnd>
  /** Připojí se do místnosti. Odmítne, když neexistuje nebo se nejde spojit. */
  join(code: string): Promise<Link>
}

/** Chyba s textem pro hráče; `taken` = kód místnosti už někdo používá. */
export class NetError extends Error {
  taken: boolean
  constructor(text: string, taken = false) { super(text); this.taken = taken }
}

const PREFIX = 'starytrun-v1-'
const PING_MS = 4000
const DEAD_MS = 15000
/** Hostitel si přístup k TURN obnovuje dřív, než vyprší (platí 24 h), aby se dalo připojit i do dlouho otevřené místnosti. */
const RENEW_MS = 6 * 3600 * 1000

/** Kam transport píše, co se na spojení děje (ladicí záznam); hráči se to neukazuje. */
export type NetNote = (text: string) => void

/** Chyby PeerJS, za kterými stojí seznamovací server nebo cesta k němu. */
const SERVER_ERRORS = ['network', 'server-error', 'socket-error', 'socket-closed', 'ssl-unavailable', 'disconnected']

function errorText(type: string, fallback: string): string {
  if (type === 'browser-incompatible') return 'Tento prohlížeč neumí přímé spojení (WebRTC). Zkuste jiný prohlížeč.'
  if (SERVER_ERRORS.includes(type)) return 'Nepodařilo se spojit se seznamovacím serverem. Zkontrolujte připojení k internetu.'
  return fallback
}

/**
 * Sleduje vyjednávání přímého spojení (ICE) a píše ho do záznamu: jaké cesty prohlížeč našel
 * (host = místní síť, srflx = přes STUN, relay = přes TURN), chyby serverů STUN/TURN a změny stavu.
 * Vrací shrnutí pro chvíli, kdy spojení nevznikne.
 */
function watchIce(conn: DataConnection, who: string, note: NetNote): () => string {
  const pc = conn.peerConnection as RTCPeerConnection | undefined
  const found: Record<string, number> = {}
  if (!pc) { note(`${who}: prohlížeč nedal přístup k vyjednávání spojení`); return () => 'ICE neznámé' }
  const servers = (pc.getConfiguration().iceServers ?? []).flatMap(s => s.urls).join(', ')
  note(`${who}: servery ICE ${servers || 'žádné'}`)
  pc.addEventListener('icecandidate', e => {
    const c = e.candidate
    if (!c) { note(`${who}: hledání cest skončilo, nalezeno ${summary()}`); return }
    const kind = `${c.type ?? '?'}/${c.protocol ?? '?'}`
    found[kind] = (found[kind] ?? 0) + 1
  })
  // Tatáž chyba téhož serveru se hlásí pro každé síťové rozhraní zvlášť; do záznamu stačí jednou.
  const failed = new Set<string>()
  pc.addEventListener('icecandidateerror', e => {
    const line = `server ICE ${e.url} selhal, chyba ${e.errorCode} ${e.errorText}`
    if (!failed.has(line)) { failed.add(line); note(`${who}: ${line}`) }
  })
  pc.addEventListener('iceconnectionstatechange', () => note(`${who}: stav ICE ${pc.iceConnectionState}`))
  pc.addEventListener('connectionstatechange', () => note(`${who}: stav spojení ${pc.connectionState}`))
  const summary = () => Object.entries(found).map(([k, n]) => `${k}×${n}`).join(', ') || 'žádné cesty'
  return () => `ICE ${pc.iceConnectionState}, hledání ${pc.iceGatheringState}, moje cesty: ${summary()}`
}

/** Kudy navázané spojení vede: typ místního a vzdáleného konce vybrané cesty. */
async function route(conn: DataConnection): Promise<string> {
  try {
    const stats = await (conn.peerConnection as RTCPeerConnection).getStats()
    const all = new Map<string, Record<string, unknown>>()
    stats.forEach((r: Record<string, unknown>) => all.set(r.id as string, r))
    let pair: Record<string, unknown> | undefined
    for (const r of all.values()) if (r.type === 'transport' && r.selectedCandidatePairId) pair = all.get(r.selectedCandidatePairId as string)
    if (!pair) for (const r of all.values()) if (r.type === 'candidate-pair' && (r.selected || (r.nominated && r.state === 'succeeded'))) pair = r
    if (!pair) return 'cesta neznámá'
    const end = (id: unknown) => { const c = all.get(id as string); return c ? `${c.candidateType}/${c.protocol}` : '?' }
    return `cesta ${end(pair.localCandidateId)} ↔ ${end(pair.remoteCandidateId)}`
  } catch { return 'cesta neznámá' }
}

function blankLink(send: (m: Msg) => void, close: () => void): Link {
  return { send, close, onMessage: () => {}, onClose: () => {} }
}

/** Obalí spojení PeerJS: zprávy jako text, k tomu hlídání, že druhá strana ještě žije. */
function peerLink(conn: DataConnection, note: NetNote, after?: () => void): Link {
  let open = true
  let last = Date.now()
  const shut = (why = 'zavřeno zde') => {
    if (!open) return
    open = false
    note(`spojení s ${conn.peer} končí: ${why}`)
    clearInterval(timer)
    try { conn.close() } catch { /* už zavřeno */ }
    after?.()
    link.onClose()
  }
  const link = blankLink(m => { if (open) try { conn.send(JSON.stringify(m)) } catch { shut('zprávu nešlo odeslat') } }, () => shut())
  const timer = setInterval(() => {
    if (Date.now() - last > DEAD_MS) { shut(`druhá strana se ${Math.round((Date.now() - last) / 1000)} s neozvala`); return }
    try { conn.send('"ping"') } catch { shut('zprávu nešlo odeslat') }
  }, PING_MS)
  conn.on('data', d => {
    last = Date.now()
    if (typeof d !== 'string') return
    let m: unknown
    try { m = JSON.parse(d) } catch { return }
    if (m && typeof m === 'object') link.onMessage(m as Msg)
  })
  conn.on('close', () => shut('zavřela druhá strana nebo prohlížeč'))
  conn.on('error', e => shut(`chyba ${e.type}: ${e.message}`))
  return link
}

export function peerTransport(note: NetNote = () => {}): Transport {
  const load = async () => (await import('peerjs')).Peer
  // Adresa s ?net=relay zakáže přímé cesty: zkouška, že funguje prostředník (TURN).
  const relay = new URLSearchParams(location.search).get('net') === 'relay'
  const config = async (list?: RTCIceServer[]): Promise<RTCConfiguration> => ({ iceServers: list ?? await iceServers(note), ...(relay ? { iceTransportPolicy: 'relay' as const } : {}) })
  // Návrat po výpadku zkouší spojení každých pár vteřin: přístup k TURN (platí 24 h) se hodinu nežádá znovu, jinak narazí na limit Workeru.
  let ice: { at: number; list: RTCIceServer[] } | null = null
  const joinIce = async (): Promise<RTCIceServer[]> => {
    if (ice && Date.now() - ice.at < 3_600_000) return ice.list
    const list = await iceServers(note)
    if (list !== STUN_ONLY) ice = { at: Date.now(), list }
    return list
  }
  return {
    async host(code) {
      const [Peer, cfg] = await Promise.all([load(), config()])
      return new Promise<HostEnd>((resolve, reject) => {
        const peer: PeerT = new Peer(PREFIX + code, { config: cfg })
        const renew = setInterval(() => { void config().then(c => { if (c.iceServers !== STUN_ONLY) peer.options.config = c }) }, RENEW_MS)
        peer.on('close', () => clearInterval(renew))
        const end: HostEnd = { onLink: () => {}, close: () => peer.destroy() }
        let ready = false
        peer.on('open', id => { ready = true; note(`hostitel: seznamovací server mě přijal jako ${id}`); resolve(end) })
        peer.on('connection', conn => {
          note(`hostitel: žádost o spojení od ${conn.peer}`)
          watchIce(conn, `hostitel ↔ ${conn.peer}`, note)
          conn.on('error', e => note(`hostitel ↔ ${conn.peer}: chyba ${e.type}: ${e.message}`))
          conn.on('open', () => {
            void route(conn).then(r => note(`hostitel ↔ ${conn.peer}: spojeno, ${r}`))
            end.onLink(peerLink(conn, note))
          })
        })
        // Výpadek seznamovacího serveru běžící spojení neruší; bez něj by se ale nikdo nový nepřipojil.
        peer.on('disconnected', () => { note('hostitel: seznamovací server se odpojil, zkouším se vrátit'); if (!peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect() }, 2000) })
        peer.on('error', e => {
          note(`hostitel: chyba PeerJS ${e.type}: ${e.message}`)
          if (ready) return
          peer.destroy()
          reject(e.type === 'unavailable-id' ? new NetError('Kód místnosti je obsazený.', true) : new NetError(errorText(e.type, 'Místnost se nepodařilo otevřít.')))
        })
      })
    },
    async join(code) {
      const [Peer, cfg] = await Promise.all([load(), joinIce().then(config)])
      return new Promise<Link>((resolve, reject) => {
        const peer: PeerT = new Peer({ config: cfg })
        let done = false
        const fail = (text: string) => { if (done) return; done = true; clearTimeout(timer); peer.destroy(); reject(new NetError(text)) }
        let ice = () => 'k vyjednávání spojení vůbec nedošlo'
        const timer = setTimeout(() => {
          note(`hráč: spojení nevzniklo do 20 s – ${ice()}`)
          fail('Spojení se nepodařilo navázat. Síť jednoho z vás přímé spojení nepustí, nebo hostitel hru zavřel.')
        }, 20000)
        peer.on('open', id => {
          note(`hráč: seznamovací server mě přijal jako ${id}, žádám o spojení s místností ${code}`)
          const conn = peer.connect(PREFIX + code, { reliable: true })
          ice = watchIce(conn, 'hráč', note)
          conn.on('open', () => {
            if (done) return
            done = true; clearTimeout(timer)
            void route(conn).then(r => note(`hráč: spojeno s hostitelem, ${r}`))
            resolve(peerLink(conn, note, () => peer.destroy()))
          })
          conn.on('error', e => { note(`hráč: chyba spojení ${e.type}: ${e.message}; ${ice()}`); fail('Spojení se nepodařilo navázat.') })
        })
        peer.on('disconnected', () => note('hráč: seznamovací server se odpojil'))
        peer.on('error', e => {
          note(`hráč: chyba PeerJS ${e.type}: ${e.message}; ${ice()}`)
          fail(e.type === 'peer-unavailable' ? 'Hra s tímto kódem neexistuje. Zkontrolujte kód; hostitel musí mít hru otevřenou.' : errorText(e.type, 'Spojení se nepodařilo navázat.'))
        })
      })
    },
  }
}

type Wire = { k: 'conn' | 'ack' | 'close'; id: string; to: 'host' | 'client' } | { k: 'msg'; id: string; to: 'host' | 'client'; m: Msg }

/** Spojení mezi panely téhož prohlížeče (adresa s ?net=local): zkoušení bez internetu. */
export function localTransport(): Transport {
  const chan = (code: string) => new BroadcastChannel(PREFIX + code)
  return {
    async host(code) {
      const bc = chan(code)
      const links = new Map<string, Link>()
      const end: HostEnd = { onLink: () => {}, close: () => { for (const id of links.keys()) bc.postMessage({ k: 'close', id, to: 'client' } satisfies Wire); bc.close() } }
      bc.onmessage = e => {
        const w = e.data as Wire
        if (w.to !== 'host') return
        if (w.k === 'conn') {
          const id = w.id
          const link = blankLink(m => bc.postMessage({ k: 'msg', id, to: 'client', m } satisfies Wire), () => { if (links.delete(id)) { bc.postMessage({ k: 'close', id, to: 'client' } satisfies Wire); link.onClose() } })
          links.set(id, link)
          bc.postMessage({ k: 'ack', id, to: 'client' } satisfies Wire)
          end.onLink(link)
        } else if (w.k === 'msg') links.get(w.id)?.onMessage(w.m)
        else if (w.k === 'close') { const l = links.get(w.id); if (l && links.delete(w.id)) l.onClose() }
      }
      window.addEventListener('pagehide', () => end.close())
      return end
    },
    join(code) {
      return new Promise<Link>((resolve, reject) => {
        const bc = chan(code)
        const id = Math.random().toString(36).slice(2)
        let open = false
        const shut = (tell: boolean) => { if (!open) return; open = false; if (tell) bc.postMessage({ k: 'close', id, to: 'host' } satisfies Wire); bc.close(); link.onClose() }
        const link = blankLink(m => { if (open) bc.postMessage({ k: 'msg', id, to: 'host', m } satisfies Wire) }, () => shut(true))
        const timer = setTimeout(() => { bc.close(); reject(new NetError('Hra s tímto kódem neexistuje. Zkontrolujte kód; hostitel musí mít hru otevřenou.')) }, 1200)
        bc.onmessage = e => {
          const w = e.data as Wire
          if (w.to !== 'client' || w.id !== id) return
          if (w.k === 'ack') { clearTimeout(timer); open = true; resolve(link) }
          else if (w.k === 'msg') link.onMessage(w.m)
          else if (w.k === 'close') shut(false)
        }
        bc.postMessage({ k: 'conn', id, to: 'host' } satisfies Wire)
        window.addEventListener('pagehide', () => shut(true))
      })
    },
  }
}
