// Cloudflare Worker: vydává hráčům dočasné přístupy k TURN serveru (prostředník pro sítě, které přímé spojení nepustí).
// Tajný token zůstává tady jako secret; prohlížeč dostane jen přístup s omezenou platností.

/** Platnost přístupu v sekundách (Cloudflare dovolí nejvýš 48 hodin). */
const TTL = 86400

/** Odkud se smí žádat: stránka hry a vývojový server. Mimo prohlížeč jde původ zfalšovat, proto i omezení počtu. */
export function allowed(origin) {
  return origin === 'https://picicka.github.io' || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') ?? ''
    if (!allowed(origin)) return new Response('Nepovolený původ', { status: 403, headers: { Vary: 'Origin' } })
    const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Cache-Control': 'no-store' }
    const fail = (status, error) => Response.json({ error }, { status, headers })
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET' } })
    if (req.method !== 'GET') return fail(405, 'method')
    if (env.LIMIT) {
      const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') ?? '?' })
      if (!success) return fail(429, 'limit')
    }
    try {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.CLOUDFLARE_TURN_KEY_ID}/credentials/generate-ice-servers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.CLOUDFLARE_TURN_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: TTL }),
      })
      if (!r.ok) return fail(502, `turn ${r.status}`)
      const { iceServers } = await r.json()
      return Response.json({ iceServers }, { headers })
    } catch { return fail(502, 'turn') }
  },
}
