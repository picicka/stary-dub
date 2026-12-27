// Pokusná kresba z Gemini: druhá sada obrázků v public/assets/gemini (vyrábí ji scripts/gemini-atlas.mjs) se stejnými
// jmény a rozměry snímků jako naše, takže se jen čte z jiné složky. Nahrazeny jsou jen jemné snímky, proto se kresba
// projeví jen v jemné grafice. Přepnutí načte stránku znovu: atlas se čte při startu.
const KEY = 'stary-dub-gemini'
/** Jen ve vývoji (`npm run dev`): složka assets/gemini není v repozitáři, na webu by přepnutí nechalo hru bez atlasu. */
export const GEMINI_DEV: boolean = !!import.meta.env?.DEV
export const GEMINI = GEMINI_DEV && (() => { try { return localStorage.getItem(KEY) === '1' } catch { return false } })()
/** Složka s atlasem vůči kořeni webu. */
export const ART = GEMINI ? 'assets/gemini/' : 'assets/'
export function setGemini(on: boolean): void {
  try { localStorage.setItem(KEY, on ? '1' : '0') } catch { return }
  location.reload()
}
