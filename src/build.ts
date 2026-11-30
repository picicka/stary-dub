// Údaje o sestavení, které dosazuje Vite při překladu (viz vite.config.ts). Mimo Vite (testy, MCP server) chybí.

export interface BuildInfo { num: number; at: number; sha: string; dev: boolean; repo?: string }

export const BUILD_INFO: BuildInfo | null = typeof __BUILD_INFO__ === 'object' && __BUILD_INFO__ ? __BUILD_INFO__ : null

const NB = ' '

/** Datum a čas po česku v čase prohlížeče: 30. 11. 2026 14:05. */
export function buildDate(at: number): string {
  const d = new Date(at)
  return `${d.getDate()}.${NB}${d.getMonth() + 1}.${NB}${d.getFullYear()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * Popis sestavení pro hráče: „sestavení č. 42 z 30. 11. 2026 14:05 (8ef1f4b)“.
 * Číslo má jen sestavení z GitHubu; místní překlad a vývojový server se tak i jmenují.
 */
export function buildLabel(b: BuildInfo | null = BUILD_INFO): string {
  if (!b) return 'vývojové sestavení'
  const kind = b.dev ? 'vývojové sestavení' : b.num ? `sestavení č.${NB}${b.num}` : 'místní sestavení'
  return `${kind} z${NB}${buildDate(b.at)}${b.sha ? ` (${b.sha})` : ''}`
}

/**
 * Adresa na GitHubu: sestavení z GitHubu vede na svůj commit, ostatní na repozitář
 * (místní commit tam ještě být nemusí). Bez známého repozitáře prázdný řetězec.
 */
export function buildUrl(b: BuildInfo | null = BUILD_INFO): string {
  if (!b?.repo) return ''
  const base = `https://github.com/${b.repo}`
  return b.num && b.sha && !b.dev ? `${base}/commit/${b.sha}` : base
}
