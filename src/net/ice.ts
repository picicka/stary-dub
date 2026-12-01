// Servery pro navázání přímého spojení: STUN vždy, TURN (prostředník) s dočasným přístupem od Workeru (worker/turn.js).

/** Adresa Workeru s přístupy k TURN; prázdná = jen přímé spojení. Při vývoji ji přebije VITE_TURN_URL. */
export const TURN_URL: string = import.meta.env?.VITE_TURN_URL ?? 'https://stary-trun-turn.stary-trun-turn.workers.dev/'

/** Bez Workeru zbývá STUN: přímé spojení, které přísné sítě nepustí. */
export const STUN_ONLY: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]

/** Vyžádá servery ICE. Nikdy neselže: když Worker včas neodpoví použitelně, vrátí jen STUN. */
export async function iceServers(note: (text: string) => void, url = TURN_URL, waitMs = 3000): Promise<RTCIceServer[]> {
  if (!url) { note('TURN: není nastaven, zkouší se jen přímé spojení'); return STUN_ONLY }
  try {
    const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(waitMs) })
    if (!r.ok) throw new Error(`odpověď ${r.status}`)
    const list = (await r.json() as { iceServers?: unknown }).iceServers
    if (!Array.isArray(list) || !list.some(s => s?.urls && s.username && s.credential)) throw new Error('odpověď bez přístupu')
    note('TURN: přístup získán')
    return list as RTCIceServer[]
  } catch (e) {
    note(`TURN: přístup se nepodařilo získat (${e instanceof Error ? e.message : String(e)}), zkouší se jen přímé spojení`)
    return STUN_ONLY
  }
}
