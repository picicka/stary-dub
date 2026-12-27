// Změří hlasitost skladeb: každou vykreslí mimo reálný čas (OfflineAudioContext) a vypíše průměr, nejhlasitější
// dvouvteřinové okno a špičku. Slouží k vyrovnání psaných skladeb (roční období, žalozpěv) se skládanými.
// Použití: node scripts/music-check.mjs [složka pro WAV] [část jména skladby]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const wavDir = process.argv[2]
if (wavDir) mkdirSync(wavDir, { recursive: true })
const server = await createServer({ root: new URL('..', import.meta.url).pathname, logLevel: 'silent', server: { port: 5198 } })
await server.listen()
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch()
const page = await browser.newPage()
await page.route('**/music-check.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>hudba</title>' }))
// Zvukový kontext se nahradí vykreslovacím s ručně posouvaným časem a časovač plánovače se volá ručně.
await page.addInitScript(() => {
  const real = window.setInterval
  window.setInterval = (fn, ms, ...rest) => (ms === 300 ? ((window.__tick = fn), 1) : real(fn, ms, ...rest))
  window.AudioContext = function () {
    const off = (window.__off = new OfflineAudioContext(1, 44100 * window.__seconds, 44100))
    window.__now = 0
    return new Proxy(off, { get(o, k) { if (k === 'state') return 'running'; if (k === 'currentTime') return window.__now; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v } })
  }
})

async function measure(name, seconds) {
  await page.goto(url + 'music-check.html')
  return page.evaluate(async ({ name, seconds, wav }) => {
    window.__seconds = seconds
    const a = await import('/src/audio.ts')
    a.setMusicVolume(0.6)
    a.playTrack(name)
    for (let t = 0; t < seconds; t += 0.5) { window.__now = t; window.__tick() }
    const data = (await window.__off.startRendering()).getChannelData(0)
    // První tři vteřiny se nepočítají (doznívá v nich náhodná úvodní skladba).
    const from = 3 * 44100, win = 2 * 44100
    let sum = 0, peak = 0, loud = 0
    for (let i = from; i < data.length; i++) { sum += data[i] * data[i]; peak = Math.max(peak, Math.abs(data[i])) }
    for (let i = from; i + win <= data.length; i += win / 2) { let s = 0; for (let k = i; k < i + win; k++) s += data[k] * data[k]; loud = Math.max(loud, Math.sqrt(s / win)) }
    return { rms: Math.sqrt(sum / (data.length - from)), loud, peak, wav: wav ? Array.from(data, v => Math.max(-32768, Math.min(32767, Math.round(v * 32767 * 2.5)))) : null }
  }, { name, seconds, wav: !!wavDir })
}

await page.goto(url + 'music-check.html')
const scores = await page.evaluate(async () => (await import('/src/audio.ts')).scoreList())
// Třetí parametr omezí měření na skladby, jejichž jméno ho obsahuje.
const only = process.argv[3]
const list = [...['Řeka', 'Trhy a stezky', 'Kamenná města', 'Pochod'].map(name => ({ name, seconds: 30 })), ...scores].filter(q => !only || q.name.includes(only))
for (const q of list) {
  const r = await measure(q.name, Math.ceil(q.seconds) + 2)
  console.log(`${q.name.padEnd(18)} ${String(Math.round(q.seconds)).padStart(3)} s  průměr ${r.rms.toFixed(4)}  nejhlasitější okno ${r.loud.toFixed(4)}  špička ${r.peak.toFixed(3)}`)
  if (wavDir && r.wav) {
    const pcm = Buffer.from(Int16Array.from(r.wav).buffer), head = Buffer.alloc(44)
    head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22)
    head.writeUInt32LE(44100, 24); head.writeUInt32LE(88200, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40)
    writeFileSync(join(wavDir, q.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-').toLowerCase() + '.wav'), Buffer.concat([head, pcm]))
  }
}
await browser.close()
await server.close()
