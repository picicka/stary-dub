/// <reference types="vite/client" />

/** Značka sestavení (čas překladu); síťová hra jí ověřuje, že mají všichni stejnou verzi. */
declare const __BUILD__: string | undefined
/** Údaje o sestavení pro hráče: číslo běhu workflow na GitHubu (mimo GitHub 0), čas překladu, commit, příznak vývojového serveru a repozitář na GitHubu. */
declare const __BUILD_INFO__: { num: number; at: number; sha: string; dev: boolean; repo: string } | undefined
/** Verze hry z package.json. */
declare const __VERSION__: string | undefined
