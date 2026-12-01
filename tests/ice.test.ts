// Přístupy k TURN: Worker hlídá původ, počet žádostí a tajný token, hra se bez něj obejde.
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { iceServers, STUN_ONLY } from '../src/net/ice.ts'
// @ts-expect-error Worker je obyčejný JavaScript bez typů.
import worker from '../worker/turn.js'

const real = globalThis.fetch
afterEach(() => { globalThis.fetch = real })
const LIST = [{ urls: ['stun:x'] }, { urls: ['turn:x'], username: 'u', credential: 'c' }]
const env = { CLOUDFLARE_TURN_KEY_ID: 'id', CLOUDFLARE_TURN_API_TOKEN: 'tajne' }
const req = (origin?: string, method = 'GET') => new Request('https://w.example/', { method, headers: origin ? { Origin: origin } : {} })
const stub = (f: (url: string, init: RequestInit) => Response | Promise<Response>) => { globalThis.fetch = (async (u: string, i: RequestInit) => f(u, i)) as typeof fetch }

test('Worker vydá přístup jen povolenému původu a token neprozradí', async () => {
  let auth = ''
  stub((_, i) => { auth = (i.headers as Record<string, string>).Authorization; return Response.json({ iceServers: LIST }, { status: 201 }) })
  const r = await worker.fetch(req('https://picicka.github.io'), env)
  assert.equal(r.status, 200)
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://picicka.github.io')
  const body = await r.text()
  assert.deepEqual(JSON.parse(body), { iceServers: LIST })
  assert.equal(auth, 'Bearer tajne')
  assert.ok(!body.includes('tajne'))
  assert.equal((await worker.fetch(req('http://localhost:5173'), env)).status, 200)
  for (const o of [undefined, 'https://zly.example', 'https://picicka.github.io.zly.example', 'http://localhost.zly.example']) assert.equal((await worker.fetch(req(o), env)).status, 403)
})

test('Worker odmítne příliš mnoho žádostí a přizná chybu TURN služby', async () => {
  stub(() => new Response('', { status: 401 }))
  const o = 'https://picicka.github.io'
  assert.equal((await worker.fetch(req(o), { ...env, LIMIT: { limit: async () => ({ success: false }) } })).status, 429)
  assert.equal((await worker.fetch(req(o), env)).status, 502)
  assert.equal((await worker.fetch(req(o, 'POST'), env)).status, 405)
})

test('hra použije přístup od Workeru, jinak zůstane u STUN', async () => {
  const get = (url = 'https://w.example/') => iceServers(() => {}, url, 50)
  stub(() => Response.json({ iceServers: LIST }))
  assert.deepEqual(await get(), LIST)
  assert.deepEqual(await get(''), STUN_ONLY)
  stub(() => new Response('', { status: 429 }))
  assert.deepEqual(await get(), STUN_ONLY)
  stub(() => Response.json({ iceServers: [] }))
  assert.deepEqual(await get(), STUN_ONLY)
  stub((_, i) => new Promise((_ok, no) => { i.signal!.addEventListener('abort', () => no(i.signal!.reason)) }))
  assert.deepEqual(await get(), STUN_ONLY)
})
