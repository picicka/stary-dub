// Klipy z kostí (zatím křečci v pokusné kresbě): snímky `u_b<druh><typ>h_k<n>` a jejich popis `kosti` v atlas.json
// vyrábí scripts/gemini-atlas.mjs ze sad v shots/asf/anim/kosti. Kde popis chybí, hraje jednotka postaru (unitAnim.ts).
import type { MapScene, UnitView } from './MapScene.ts'
import { A } from './mapData.ts'

interface Clip { f: number[]; ms: number[]; loop?: boolean; hit?: number | null }
/** `src` = čí snímky jednotka používá, `o` = střed základního snímku v rámu klipu (origin). */
interface ClipSet { src: string; /** Kolikrát jemnější body než ostatní jednotky. */ d?: number; o: [number, number]; clips: Record<string, Clip> }
export interface Bones { set: ClipSet; nation: string }

export function bonesOf(sc: MapScene, v: Pick<UnitView, 'key'>): Bones | null {
  // `_o` = obsazený posed, `_0` = veverka bez lupu: vlastní sada snímků
  const m = /^u_b([a-z]+)h(_[o0])?_([a-z0-9]+)$/.exec(v.key)
  const set = m && (sc.textures.get(A).customData as { kosti?: Record<string, ClipSet> }).kosti?.[m[1] + (m[2] ?? '')]
  return m && set ? { set, nation: m[3] } : null
}

/** Snímek klipu na jednotce i na postavách šiku za ní (ty by jinak stály na ořezaném základním snímku). */
export function show(v: Pick<UnitView, 'spr' | 'extra'>, k: Bones, i: number): void {
  for (const im of [v.spr, ...(v.extra ?? [])]) im.setFrame(`u_b${k.set.src}h_k${i}_${k.nation}`).setOrigin(k.set.o[0], k.set.o[1]).setScale(0.5 / (k.set.d ?? 1))
}

/**
 * Zpět do klidu; přeruší běžící klip. Jednotka s klipy stojí na prvním snímku klidu v rámu klipu (základní snímek
 * 42 × 42 by jí uřízl nástroj nebo zadek), ostatní na základním snímku.
 */
export function rest(sc: MapScene, v: UnitView): void {
  v.clip = (v.clip ?? 0) + 1; v.gagging = false
  if (!v.spr.active) return
  const k = bonesOf(sc, v)
  // Sova nad vodou (`lift`) nedosedá: zůstává ve snímku letu.
  const c = k && ((v.lift && k.set.clips.chuze) || k.set.clips.klid)
  if (k && c) show(v, k, c.f[0]); else v.spr.setFrame(v.key).setOrigin(0.5, 0.5)
}

/**
 * Přehraje klipy za sebou a vrátí se na základní snímek (`hold` nechá poslední snímek stát). Ve snímku zásahu zavolá
 * `onHit`. Nový klip nebo `rest` téže jednotky starý přeruší; příslib se splní i tehdy.
 */
export function play(sc: MapScene, v: UnitView, names: string[], sp = 1, onHit?: () => void, hold = false): Promise<void> {
  const k = bonesOf(sc, v)
  if (!k) return Promise.resolve()
  const gen = v.clip = (v.clip ?? 0) + 1
  v.gagging = true
  const seq = names.flatMap(n => { const c = k.set.clips[n]; return c ? c.f.map((f, i) => ({ f, ms: c.ms[i] * sp, hit: c.hit === i })) : [] })
  return new Promise(done => {
    const step = (i: number): void => {
      if (v.clip !== gen || !v.spr.active) return done()
      if (i >= seq.length) { if (hold) v.gagging = false; else rest(sc, v); return done() }
      show(v, k, seq[i].f)
      if (seq[i].hit) onHit?.()
      sc.time.delayedCall(seq[i].ms, () => step(i + 1))
    }
    step(0)
  })
}

/** Snímek smyčky (chůze, práce) v čase `t` ms. */
export function loopFrame(c: Clip, t: number): number {
  let rem = t % c.ms.reduce((a, b) => a + b, 0)
  for (let i = 0; i < c.f.length; i++) { if (rem < c.ms[i]) return i; rem -= c.ms[i] }
  return 0
}
