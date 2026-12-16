// Databáze měření (SQLite, soubor mereni.db v kořeni projektu, mimo git). Zapisuje do ní scripts/balance.mjs,
// čte scripts/mereni.mjs. Jeden běh = jedno spuštění balance.mjs; partie mají v každém běhu stejná čísla, mapy a losy,
// takže se dají porovnávat po dvojicích (stejné číslo partie a stejný hráč ve dvou bězích).
import { DatabaseSync } from 'node:sqlite'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const DB_FILE = fileURLToPath(new URL('../mereni.db', import.meta.url))

const SCHEMA = `
CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY, at TEXT, label TEXT, args TEXT, git TEXT, games INTEGER, turns INTEGER, secs REAL, errors INTEGER);
CREATE TABLE IF NOT EXISTS games (run INTEGER, game INTEGER, scenario TEXT, landform TEXT, map TEXT, nations INTEGER, persona_mode TEXT, difficulty TEXT, max_turns INTEGER,
  turn INTEGER, kind TEXT, winner INTEGER, error TEXT, ms INTEGER, oak_planted INTEGER, oak_grown INTEGER, shots INTEGER, razed INTEGER, PRIMARY KEY (run, game));
CREATE TABLE IF NOT EXISTS players (run INTEGER, game INTEGER, pid INTEGER, nation TEXT, rod TEXT, persona TEXT, povaha TEXT, alive INTEGER, win INTEGER, rank INTEGER, n INTEGER,
  score INTEGER, cities INTEGER, pop INTEGER, techs INTEGER, gold INTEGER, mil INTEGER, took INTEGER, lost INTEGER, wars INTEGER, first_city INTEGER, slot TEXT, PRIMARY KEY (run, game, pid));
CREATE TABLE IF NOT EXISTS snaps (run INTEGER, game INTEGER, turn INTEGER, pid INTEGER, alive INTEGER, cities INTEGER, pop INTEGER, score INTEGER, mil INTEGER, power INTEGER, gold INTEGER, techs INTEGER, wars INTEGER, oak INTEGER,
  PRIMARY KEY (run, game, turn, pid));
CREATE TABLE IF NOT EXISTS events (run INTEGER, game INTEGER, turn INTEGER, kind TEXT, a INTEGER, b INTEGER, why TEXT, unit TEXT, x INTEGER, y INTEGER, place TEXT);
CREATE INDEX IF NOT EXISTS events_run ON events (run, kind, game);
-- Hráč s údaji o partii: nejčastější výchozí bod dotazů.
CREATE VIEW IF NOT EXISTS v_players AS SELECT p.*, g.map, g.nations, g.persona_mode, g.kind, g.turn AS end_turn FROM players p JOIN games g USING (run, game);
-- Událost se jmény rodů: a = kdo jednal (nebo komu se to stalo u ztráty a stromu), b = protistrana.
CREATE VIEW IF NOT EXISTS v_events AS SELECT e.*, g.map, g.persona_mode, pa.rod AS rod_a, pa.povaha AS povaha_a, pb.rod AS rod_b, pb.povaha AS povaha_b
  FROM events e JOIN games g USING (run, game) LEFT JOIN players pa ON pa.run = e.run AND pa.game = e.game AND pa.pid = e.a LEFT JOIN players pb ON pb.run = e.run AND pb.game = e.game AND pb.pid = e.b;
CREATE VIEW IF NOT EXISTS v_snaps AS SELECT s.*, p.rod, p.povaha, g.persona_mode, g.map FROM snaps s JOIN players p USING (run, game, pid) JOIN games g USING (run, game);
`

// Sloupce přidané později: záměry počítače (15. 12. 2026). Starší běhy je mají prázdné.
const ADDED = {
  events: { text: 'TEXT' },
  snaps: { siege_to: 'INTEGER', siege_phase: 'TEXT', research: 'TEXT', b_units: 'INTEGER', b_buildings: 'INTEGER', b_oak: 'INTEGER', b_other: 'INTEGER', pressed: 'INTEGER', sci: 'INTEGER', income: 'INTEGER', oak_sci: 'INTEGER', oak_work: 'INTEGER' },
}

export function openDb(file) {
  const db = new DatabaseSync(file || DB_FILE)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec(SCHEMA)
  for (const [table, cols] of Object.entries(ADDED)) {
    const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name))
    for (const [name, type] of Object.entries(cols)) if (!have.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`)
  }
  return db
}

function gitState() {
  try {
    const cwd = fileURLToPath(new URL('..', import.meta.url))
    const head = execSync('git rev-parse --short HEAD', { cwd, encoding: 'utf8' }).trim()
    const dirty = execSync('git status --porcelain --untracked-files=no', { cwd, encoding: 'utf8' }).trim() ? '+změny' : ''
    return head + dirty
  } catch { return '' }
}

/** Uloží výsledky jednoho běhu balance.mjs; vrací číslo běhu. */
export function saveRun(file, results, meta) {
  const { NATIONS, PERSONAS } = globalThis.__data
  const db = openDb(file)
  const ins = (table, n) => db.prepare(`INSERT INTO ${table} VALUES (${Array(n).fill('?').join(',')})`)
  const insCols = (table, cols) => db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${cols.split(',').map(() => '?').join(',')})`)
  const v = x => (x === undefined || x === null || Number.isNaN(x) ? null : typeof x === 'boolean' ? Number(x) : x)
  db.exec('BEGIN')
  const run = Number(db.prepare('INSERT INTO runs (at, label, args, git, games, turns, secs, errors) VALUES (?,?,?,?,?,?,?,?)')
    .run(new Date().toISOString().slice(0, 16).replace('T', ' '), meta.label || '', meta.args || '', gitState(), results.length, results[0]?.spec.maxTurns ?? 0, Math.round(meta.secs), results.filter(r => r.error).length).lastInsertRowid)
  const G = ins('games', 18), P = ins('players', 22), S = insCols('snaps', 'run,game,turn,pid,alive,cities,pop,score,mil,power,gold,techs,wars,oak,siege_to,siege_phase,research,b_units,b_buildings,b_oak,b_other,pressed,sci,income,oak_sci,oak_work'), E = insCols('events', 'run,game,turn,kind,a,b,why,unit,x,y,place,text')
  for (const r of results) {
    const sp = r.spec, map = sp.scenario === 'random' ? `náhodná/${sp.landform}` : sp.scenario
    G.run(run, sp.id, sp.scenario, sp.landform, map, sp.nations, sp.persona, sp.difficulty, sp.maxTurns, r.turn, r.kind, r.winner, v(r.error), r.ms, r.oak.planted, r.oak.grown, r.oak.shots, r.oak.razed)
    r.players.forEach((p, i) => P.run(run, sp.id, i, p.nation, NATIONS[p.nation]?.name ?? p.nation, p.persona, PERSONAS[p.persona]?.name ?? p.persona, v(p.alive), Number(r.winner === i), p.rank, r.players.length,
      p.score, p.cities, p.pop, p.techs, p.gold, p.mil, p.took, p.lost, p.declared, p.firstCity, p.slot))
    for (const s of r.snaps ?? []) S.run(run, sp.id, ...s, ...Array(Math.max(0, 24 - s.length)).fill(null))
    for (const e of r.events ?? []) E.run(run, sp.id, e.t, e.k, v(e.a), v(e.b), v(e.why), v(e.unit), v(e.x), v(e.y), v(e.place), v(e.text))
  }
  db.exec('COMMIT')
  db.close()
  return run
}
