// Pomocník pro testy: spustí kód bez vlastních pravidel druhů a bez ročních období,
// aby šlo porovnat, co pravidlo druhu změnilo proti obecným pravidlům.
import { TUNE } from '../src/game/data.ts'

export function plain<T>(fn: () => T): T {
  const was = { kin: TUNE.kin, seasons: TUNE.seasons }
  TUNE.kin = false; TUNE.seasons = false
  try { return fn() } finally { TUNE.kin = was.kin; TUNE.seasons = was.seasons }
}
