// Pokusná kresba z Gemini: druhá sada obrázků v public/assets/gemini (vyrábí ji scripts/gemini-atlas.mjs) se stejnými
// jmény a rozměry snímků jako naše, takže se jen čte z jiné složky. Nahrazeny jsou jen jemné snímky, proto se kresba
// projeví jen v jemné grafice. Přepnutí načte stránku znovu: atlas se čte při startu.
const KEY = 'stary-dub-gemini'
/** Jen ve vývoji (`npm run dev`): složka assets/gemini není v repozitáři, na webu by přepnutí nechalo hru bez atlasu. */
export const GEMINI_DEV: boolean = !!import.meta.env?.DEV
const MODE = GEMINI_DEV ? (() => { try { return localStorage.getItem(KEY) ?? '0' } catch { return '0' } })() : '0'
export const GEMINI = MODE === '1' || MODE === '4'
/** Křečci z kostí ve čtyřnásobné jemnosti místo dvojnásobné (vlastní sada v assets/gemini4, `KOSTI=4 node scripts/gemini-atlas.mjs`). */
export const GEMINI_4X = MODE === '4'
/** Složka s atlasem vůči kořeni webu. */
export const ART = GEMINI_4X ? 'assets/gemini4/' : GEMINI ? 'assets/gemini/' : 'assets/'
export function setGemini(mode: string): void {
  try { localStorage.setItem(KEY, mode) } catch { return }
  location.reload()
}
