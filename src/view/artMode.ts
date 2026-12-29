// Malovaná kresba (postavy z kostí, sídla, divy, ikony, řeky): druhá sada obrázků v public/assets/gemini (vyrábí ji scripts/gemini-atlas.mjs)
// se stejnými jmény a rozměry snímků jako původní, takže se jen čte z jiné složky. Nahrazeny jsou jen jemné snímky, proto se
// projeví jen v jemné grafice. Je výchozí; přepnutí v Nastavení načte stránku znovu, atlas se čte při startu.
const KEY = 'stary-dub-gemini'
const MODE = (() => { try { return localStorage.getItem(KEY) ?? '1' } catch { return '1' } })()
export const GEMINI = MODE === '1' || MODE === '4'
/** Křečci z kostí ve čtyřnásobné jemnosti místo dvojnásobné (vlastní sada v assets/gemini4, `KOSTI=4 node scripts/gemini-atlas.mjs`). */
export const GEMINI_4X = MODE === '4'
/** Složka s atlasem vůči kořeni webu. */
export const ART = GEMINI_4X ? 'assets/gemini4/' : GEMINI ? 'assets/gemini/' : 'assets/'
export function setGemini(mode: string): void {
  try { localStorage.setItem(KEY, mode) } catch { return }
  location.reload()
}
