// Obrázek z Gemini podle pokynu v souboru, na srovnání s vlastní kresbou. Klíč GEMINI_API_KEY v .env, každý obrázek se platí.
//   node --env-file=.env scripts/gemini.mjs <pokyn.txt> [--model <id>] [předloha.png …]
// Výsledek: shots/gemini/<pokyn>-<model>-<čas>.png. Předlohy se pošlou s pokynem (např. první list jako vzor pro druhý).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { basename, extname } from 'node:path'

const args = process.argv.slice(2)
const mi = args.indexOf('--model')
const model = mi >= 0 ? args.splice(mi, 2)[1] : 'gemini-nano-banana-3'
const [promptFile, ...refs] = args
const key = process.env.GEMINI_API_KEY
if (!promptFile || !key) { console.error('Použití: node --env-file=.env scripts/gemini.mjs <pokyn.txt> [--model <id>] [předloha.png …]'); process.exit(1) }

const parts = [
  { text: readFileSync(promptFile, 'utf8') },
  ...refs.map(f => ({ inlineData: { mimeType: extname(f) === '.png' ? 'image/png' : 'image/jpeg', data: readFileSync(f).toString('base64') } })),
]
const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
  method: 'POST',
  headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
  body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }),
})
const json = await res.json()
if (!res.ok) { console.error(res.status, json.error?.message ?? JSON.stringify(json)); process.exit(1) }

const out = json.candidates?.[0]?.content?.parts ?? []
const images = out.filter(p => p.inlineData)
for (const p of out) if (p.text) console.log(p.text)
if (!images.length) { console.error('Žádný obrázek v odpovědi:', JSON.stringify(json).slice(0, 600)); process.exit(1) }
mkdirSync('shots/gemini', { recursive: true })
const stamp = new Date().toISOString().slice(11, 19).replaceAll(':', '')
images.forEach((p, i) => {
  const file = `shots/gemini/${basename(promptFile, '.txt')}-${model}-${stamp}${i ? `-${i}` : ''}.${p.inlineData.mimeType.split('/')[1]}`
  writeFileSync(file, Buffer.from(p.inlineData.data, 'base64'))
  console.log(file)
})
console.log('tokeny:', JSON.stringify(json.usageMetadata ?? {}))
