import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'

const git = (args: string): string => { try { return execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }

// Základní adresa: lokálně kořen, na GitHub Pages podsložka s názvem repozitáře (nastavuje ji workflow).
// __BUILD__ = značka sestavení; síťová hra jí ověřuje, že mají všichni hráči stejnou verzi.
// __BUILD_INFO__ = co se ukazuje hráči: číslo běhu workflow na GitHubu (mimo GitHub 0), čas překladu, commit a repozitář.
export default defineConfig(({ command }) => {
  const at = Date.now()
  const run = Number(process.env.GITHUB_RUN_NUMBER) || 0
  // Repozitář „vlastník/název“: na GitHubu z prostředí, jinde z adresy vzdáleného repozitáře.
  const repo = process.env.GITHUB_REPOSITORY || (git('remote get-url origin').match(/github\.com[:/](.+?)(?:\.git)?$/)?.[1] ?? '')
  const info = { num: run, at, sha: (process.env.GITHUB_SHA || git('rev-parse HEAD')).slice(0, 7), dev: command === 'serve', repo }
  return {
    base: process.env.BASE_PATH ?? '/',
    // Herd posílá https://stary-dub.test na vývojový server (herd proxy stary-dub http://localhost:5173 --secure); pevný port, aby adresa neutekla.
    server: { port: 5173, strictPort: true, allowedHosts: ['stary-dub.test'] },
    define: { __BUILD__: JSON.stringify(at.toString(36)), __BUILD_INFO__: JSON.stringify(info), __VERSION__: JSON.stringify(process.env.npm_package_version ?? '') },
  }
})
