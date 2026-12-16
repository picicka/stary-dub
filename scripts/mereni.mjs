// Čtení databáze měření (mereni.db, plní ji scripts/balance.mjs).
//   node scripts/mereni.mjs                      seznam běhů
//   node scripts/mereni.mjs behy                 totéž
//   node scripts/mereni.mjs rody [běh]           rody s vlastní povahou a povahy v jednom běhu (výchozí poslední)
//   node scripts/mereni.mjs srovnej A B          dva běhy vedle sebe + párový rozdíl skóre (stejná partie a hráč v obou bězích)
//   node scripts/mereni.mjs valky [běh] [rod]    pohnutky válek: kdo komu a proč (rod = česky, např. Sovy)
//   node scripts/mereni.mjs ztraty [běh]         kde a jak rody ztrácejí jednotky
//   node scripts/mereni.mjs prubeh [běh] [rod]   vývoj rodu po dvaceti tazích proti ostatním
//   node scripts/mereni.mjs zamery [běh] [rod]   záměry počítače: tažení a míry podle kódu, fáze tažení a co stavějí sídla (snímky)
//   node scripts/mereni.mjs sql "SELECT …"       libovolný dotaz (tabulky runs, games, players, snaps, events; pohledy v_players, v_events, v_snaps)
//   node scripts/mereni.mjs smaz A               smaže běh
//   node scripts/mereni.mjs uklid                velikost databáze a běhů; nic nemaže
//   node scripts/mereni.mjs uklid --nech 10 [--ano]         u starších než posledních 10 běhů smaže podrobnosti (události a snímky), souhrny partií a hráčů zůstanou
//   node scripts/mereni.mjs uklid --smaz-starsi 30 [--ano]  běhy starší než posledních 30 smaže celé
//   node scripts/mereni.mjs uklid --zkousky [--ano]         smaže celé běhy do 20 partií (zkoušky)
//        Bez --ano se jen vypíše, co by se stalo. Po úklidu se soubor zmenší (VACUUM). Příkazy jdou kombinovat.
//   Přepínač --db soubor vybere jinou databázi.
import { openDb } from './mereni-db.mjs'

const argv = process.argv.slice(2)
const di = argv.indexOf('--db')
const file = di >= 0 ? argv.splice(di, 2)[1] : ''
const [cmd = 'behy', ...rest] = argv
const db = openDb(file)
const all = (sql, ...p) => db.prepare(sql).all(...p)
const last = () => all('SELECT max(id) id FROM runs')[0].id
const runOf = x => (x && /^\d+$/.test(x) ? Number(x) : last())

function show(rows) {
  if (!rows.length) { console.log('(nic)'); return }
  const cols = Object.keys(rows[0])
  const txt = v => (v === null || v === undefined ? '–' : typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2).replace('.', ',') : String(v))
  const w = cols.map(c => Math.max(c.length, ...rows.map(r => txt(r[c]).length)))
  const line = vals => vals.map((v, i) => (typeof rows[0][cols[i]] === 'number' ? v.padStart(w[i]) : v.padEnd(w[i]))).join('  ')
  console.log(line(cols)); console.log(w.map(n => '-'.repeat(n)).join('  '))
  for (const r of rows) console.log(line(cols.map(c => txt(r[c]))))
}

// Poměr výher = výhry / očekávané výhry při rovných šancích (1/počet rodů v partii).
const GROUP = (run, mode, col) => all(`SELECT ${col} AS kdo, count(*) partií, sum(win) výher, round(sum(win) / sum(1.0 / n), 2) poměr, round(100.0 * sum(1 - alive) / count(*)) vyhlazen_pct,
  round(avg(score)) skóre, round(avg(cities), 1) sídel, round(avg(techs), 1) tech, round(avg(mil), 1) vojsko, round(avg(lost), 1) ztratil, round(avg(took), 1) dobyl
  FROM v_players WHERE run = ? AND persona_mode = ? GROUP BY 1 ORDER BY 1`, run, mode)

const head = run => { const r = all('SELECT * FROM runs WHERE id = ?', run)[0]; if (!r) { console.error(`Běh ${run} v databázi není.`); process.exit(1) } return `běh ${r.id} (${r.at}, ${r.games} partií, ${r.turns} tahů, ${r.git}) ${r.label}` }

if (cmd === 'behy') {
  show(all(`SELECT r.id běh, r.at kdy, r.games partií, r.turns tahů, r.errors chyb, r.git, r.label popis,
    (SELECT count(*) FROM games g WHERE g.run = r.id AND g.shots > 0) střílelo_se, (SELECT count(*) FROM games g WHERE g.run = r.id AND g.kind = 'dobytí') dobytí FROM runs r ORDER BY r.id`))
} else if (cmd === 'rody') {
  const run = runOf(rest[0])
  console.log(head(run))
  console.log('\nRody s vlastní povahou'); show(GROUP(run, 'nation', "rod || ' (' || povaha || ')'"))
  console.log('\nRody s vylosovanou povahou'); show(GROUP(run, 'random', 'rod'))
  console.log('\nVylosované povahy'); show(GROUP(run, 'random', 'povaha'))
  console.log('\nPartie'); show(all(`SELECT count(*) partií, sum(kind = 'dobytí') dobytí, sum(kind = 'skóre') skóre, sum(oak_planted > 0) strom_zasazen, sum(oak_grown > 0) strom_dospěl, sum(shots > 0) střílelo_se,
    round(avg(shots), 1) odpalů, round(avg(razed), 1) zničených_sídel FROM games WHERE run = ? AND error IS NULL`, run))
} else if (cmd === 'srovnej') {
  const [a, b] = [Number(rest[0]), Number(rest[1])]
  if (!a || !b) { console.error('Použití: srovnej A B'); process.exit(1) }
  console.log('A: ' + head(a)); console.log('B: ' + head(b))
  // Párový rozdíl: tatáž partie (číslo, mapa, rody a losy) a tentýž hráč v obou bězích. Chyba průměru = směrodatná odchylka rozdílů / odmocnina z počtu.
  const cmp = (mode, col) => all(`SELECT ${col.replace(/\b(rod|povaha)\b/g, 'x.$1')} AS kdo, count(*) n,
    round(sum(x.win) / sum(1.0 / x.n), 2) poměr_A, round(sum(y.win) / sum(1.0 / y.n), 2) poměr_B,
    round(100.0 * sum(1 - x.alive) / count(*)) vyhl_A, round(100.0 * sum(1 - y.alive) / count(*)) vyhl_B,
    round(avg(x.cities), 1) sídel_A, round(avg(y.cities), 1) sídel_B,
    round(avg(y.score - x.score)) skóre_rozdíl, round(sqrt((avg((y.score - x.score) * (y.score - x.score)) - avg(y.score - x.score) * avg(y.score - x.score)) / count(*))) chyba
    FROM v_players x JOIN v_players y ON y.run = ? AND y.game = x.game AND y.pid = x.pid AND y.nation = x.nation AND y.persona = x.persona
    WHERE x.run = ? AND x.persona_mode = ? GROUP BY 1 ORDER BY 1`, b, a, mode)
  console.log('\nRody s vlastní povahou (skóre_rozdíl = B − A u téhož hráče téže partie; mimo ±2× chyba je to nejspíš skutečný posun)'); show(cmp('nation', "rod || ' (' || povaha || ')'"))
  console.log('\nRody s vylosovanou povahou'); show(cmp('random', 'rod'))
  console.log('\nVylosované povahy'); show(cmp('random', 'povaha'))
  console.log('\nPartie'); show([a, b].map(run => ({ běh: run, ...all(`SELECT count(*) partií, sum(kind = 'dobytí') dobytí, sum(oak_grown > 0) strom_dospěl, sum(shots > 0) střílelo_se, round(avg(shots), 1) odpalů, round(avg(razed), 1) zničených_sídel,
    round(avg(turn), 1) konec_v_tahu FROM games WHERE run = ? AND error IS NULL`, run)[0] })))
  const unpaired = all('SELECT count(*) n FROM players x WHERE x.run = ? AND NOT EXISTS (SELECT 1 FROM players y WHERE y.run = ? AND y.game = x.game AND y.pid = x.pid AND y.nation = x.nation AND y.persona = x.persona)', a, b)[0].n
  if (unpaired) console.log(`\nPozor: ${unpaired} hráčů běhu A nemá v běhu B dvojici (jiné zadání běhů); do srovnání nevstoupili.`)
} else if (cmd === 'valky') {
  const run = runOf(rest[0]), rod = rest.find(x => !/^\d+$/.test(x))
  console.log(head(run))
  console.log('\nPohnutky válek (kdo vyhlásil)'); show(all(`SELECT coalesce(nullif(why, ''), '(neznámá)') pohnutka, count(*) válek, round(avg(turn)) ø_tah FROM events WHERE run = ? AND kind = 'válka' GROUP BY 1 ORDER BY 2 DESC`, run))
  console.log('\nKomu se války vyhlašují (rody s vlastní povahou; na partii rodu)')
  show(all(`SELECT p.rod || ' (' || p.povaha || ')' AS cíl, count(DISTINCT p.game) partií, round(1.0 * count(e.turn) / count(DISTINCT p.game), 1) válek_proti,
    round(1.0 * sum(e.why LIKE '%Starý dub%') / count(DISTINCT p.game), 1) kvůli_stromu, round(1.0 * sum(e.why LIKE 'převaha%') / count(DISTINCT p.game), 1) z_převahy,
    round(1.0 * sum(e.why LIKE 'přisazení%') / count(DISTINCT p.game), 1) přisazení, round(avg(e.turn)) ø_tah
    FROM v_players p LEFT JOIN events e ON e.run = p.run AND e.game = p.game AND e.kind = 'válka' AND e.b = p.pid WHERE p.run = ? AND p.persona_mode = 'nation' GROUP BY 1 ORDER BY 3 DESC`, run))
  if (rod) { console.log(`\nVálky proti rodu ${rod}`); show(all(`SELECT coalesce(nullif(why, ''), '(neznámá)') pohnutka, rod_a || ' (' || povaha_a || ')' AS kdo, count(*) válek, round(avg(turn)) ø_tah FROM v_events WHERE run = ? AND kind = 'válka' AND rod_b = ? AND persona_mode = 'nation' GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 30`, run, rod)) }
} else if (cmd === 'ztraty') {
  const run = runOf(rest[0])
  console.log(head(run))
  console.log('\nZtráty bojových jednotek na partii rodu (rody s vlastní povahou): jak a kde')
  show(all(`SELECT p.rod || ' (' || p.povaha || ')' AS rod, count(DISTINCT p.game) partií, round(1.0 * count(e.turn) / count(DISTINCT p.game), 1) ztrát,
    round(100.0 * sum(e.why = 'v obraně') / max(1, count(e.turn))) napadena_pct, round(100.0 * sum(e.why = 'při útoku') / max(1, count(e.turn))) při_vlastním_útoku_pct,
    round(100.0 * sum(e.place = 'doma') / max(1, count(e.turn))) doma_pct, round(100.0 * sum(e.place = 'sídlo') / max(1, count(e.turn))) v_sídle_pct,
    round(100.0 * sum(e.place = 'cizí území') / max(1, count(e.turn))) v_cizím_pct, round(100.0 * sum(e.place = 'divočina') / max(1, count(e.turn))) v_divočině_pct
    FROM v_players p LEFT JOIN events e ON e.run = p.run AND e.game = p.game AND e.kind = 'ztráta' AND e.a = p.pid WHERE p.run = ? AND p.persona_mode = 'nation' GROUP BY 1 ORDER BY 1`, run))
  console.log('\nPoměr zabitých ke ztraceným (boje mezi rody, vlastní povaha)')
  show(all(`SELECT p.rod, round(1.0 * (SELECT count(*) FROM events e JOIN games g USING (run, game) JOIN players k USING (run, game) WHERE e.run = ?1 AND e.kind = 'ztráta' AND g.persona_mode = 'nation' AND k.pid = e.b AND k.nation = p.nation)
      / max(1, (SELECT count(*) FROM events e JOIN games g USING (run, game) JOIN players k USING (run, game) WHERE e.run = ?1 AND e.kind = 'ztráta' AND e.b >= 0 AND g.persona_mode = 'nation' AND k.pid = e.a AND k.nation = p.nation)), 2) zabil_na_ztracenou
    FROM (SELECT DISTINCT rod, nation FROM players WHERE run = ?1) p ORDER BY 2 DESC`, run))
} else if (cmd === 'prubeh') {
  const run = runOf(rest[0]), rod = rest.find(x => !/^\d+$/.test(x)) ?? 'Sovy'
  console.log(head(run)); console.log(`\n${rod} proti ostatním (rody s vlastní povahou), průměr na živý i vyhlazený rod`)
  show(all(`SELECT turn tah, round(avg(CASE WHEN rod = ?2 THEN cities END), 1) sídel, round(avg(CASE WHEN rod <> ?2 THEN cities END), 1) sídel_ost,
    round(avg(CASE WHEN rod = ?2 THEN mil END), 1) vojsko, round(avg(CASE WHEN rod <> ?2 THEN mil END), 1) vojsko_ost,
    round(avg(CASE WHEN rod = ?2 THEN power END)) síla, round(avg(CASE WHEN rod <> ?2 THEN power END)) síla_ost,
    round(avg(CASE WHEN rod = ?2 THEN score END)) skóre, round(avg(CASE WHEN rod <> ?2 THEN score END)) skóre_ost,
    round(avg(CASE WHEN rod = ?2 THEN wars END), 1) válek, round(avg(CASE WHEN rod <> ?2 THEN wars END), 1) válek_ost,
    round(avg(CASE WHEN rod = ?2 THEN gold END)) žaludy, round(avg(CASE WHEN rod <> ?2 THEN gold END)) žaludy_ost
    FROM v_snaps WHERE run = ?1 AND persona_mode = 'nation' AND turn % 20 = 0 GROUP BY 1 ORDER BY 1`, run, rod))
} else if (cmd === 'zamery') {
  const run = runOf(rest[0]), rod = rest.find(x => !/^\d+$/.test(x))
  console.log(head(run))
  const who = rod ? 'AND rod_a = ?' : '', arg = rod ? [run, rod] : [run]
  console.log(`\nRozhodnutí o tažení a míru${rod ? ` (${rod})` : ''}, rody s vlastní povahou; na partii rodu`)
  show(all(`SELECT why AS rozhodnutí, count(*) n, round(1.0 * count(*) / (SELECT count(DISTINCT game || ':' || pid) FROM v_players WHERE run = ?1 AND persona_mode = 'nation' ${rod ? 'AND rod = ?2' : ''}), 2) na_partii_rodu, round(avg(turn)) ø_tah
    FROM v_events WHERE run = ?1 AND kind = 'záměr' AND persona_mode = 'nation' ${who.replace('?', '?2')} GROUP BY 1 ORDER BY 2 DESC`, ...arg))
  console.log('\nCo rody chystají (snímky po deseti tazích, podíl snímků živých rodů s vlastní povahou)')
  show(all(`SELECT rod, round(100.0 * sum(siege_phase LIKE 'chystá%') / count(*)) chystá_tažení_pct, round(100.0 * sum(siege_phase IN ('na cestě', 'útočí')) / count(*)) táhne_pct, round(100.0 * sum(pressed) / count(*)) pod_tlakem_pct,
    round(100.0 * sum(b_units) / max(1, sum(cities)), 0) sídel_staví_vojsko_pct, round(100.0 * sum(b_buildings) / max(1, sum(cities)), 0) stavbu_pct, round(100.0 * sum(b_oak) / max(1, sum(cities)), 0) strom_prak_pct
    FROM v_snaps WHERE run = ? AND persona_mode = 'nation' AND alive = 1 AND siege_phase IS NOT NULL GROUP BY 1 ORDER BY 1`, run))
  if (rod) { console.log(`\nPosledních 15 rozhodnutí rodu ${rod}`); show(all(`SELECT game partie, turn tah, why, rod_b proti, substr(text, 1, 120) zdůvodnění FROM v_events WHERE run = ? AND kind = 'záměr' AND rod_a = ? ORDER BY game DESC, turn DESC LIMIT 15`, run, rod)) }
} else if (cmd === 'sql') {
  show(all(rest.join(' ')))
} else if (cmd === 'smaz') {
  const run = Number(rest[0])
  if (!run) { console.error('Použití: smaz A'); process.exit(1) }
  for (const t of ['events', 'snaps', 'players', 'games']) db.prepare(`DELETE FROM ${t} WHERE run = ?`).run(run)
  db.prepare('DELETE FROM runs WHERE id = ?').run(run)
  console.log(`Běh ${run} smazán.`)
} else if (cmd === 'uklid') {
  const { statSync } = await import('node:fs')
  const { DB_FILE } = await import('./mereni-db.mjs')
  const path = file || DB_FILE
  const size = () => { let n = 0; for (const f of [path, path + '-wal']) try { n += statSync(f).size } catch {} ; return n }
  const mb = n => (n / 1048576).toFixed(1).replace('.', ',') + ' MB'
  const num = name => { const i = rest.indexOf('--' + name); return i >= 0 ? Number(rest[i + 1]) : null }
  const go = rest.includes('--ano')
  const runs = all(`SELECT r.id běh, r.at kdy, r.games partií, r.label popis, (SELECT count(*) FROM events e WHERE e.run = r.id) událostí, (SELECT count(*) FROM snaps s WHERE s.run = r.id) snímků FROM runs r ORDER BY r.id`)
  console.log(`Databáze ${path}: ${mb(size())}, běhů ${runs.length}.`)
  show(runs)
  const ids = runs.map(r => r.běh)
  const older = n => (n === null || !(n >= 0) ? [] : ids.slice(0, Math.max(0, ids.length - n)))
  const whole = new Set([...older(num('smaz-starsi')), ...(rest.includes('--zkousky') ? runs.filter(r => r.partií <= 20).map(r => r.běh) : [])])
  const detail = older(num('nech')).filter(id => !whole.has(id) && runs.find(r => r.běh === id).událostí + runs.find(r => r.běh === id).snímků > 0)
  if (!whole.size && !detail.length) { console.log('\nNení co uklízet (nebo chybí --nech N, --smaz-starsi N či --zkousky).'); process.exit(0) }
  if (whole.size) console.log(`\nSmazat celé běhy: ${[...whole].join(', ')}`)
  if (detail.length) console.log(`Smazat jen podrobnosti (události a snímky) běhů: ${detail.join(', ')}`)
  if (!go) { console.log('\nZatím se nic nesmazalo. Pro provedení přidej --ano.'); process.exit(0) }
  const before = size()
  db.exec('BEGIN')
  for (const id of whole) { for (const t of ['events', 'snaps', 'players', 'games']) db.prepare(`DELETE FROM ${t} WHERE run = ?`).run(id); db.prepare('DELETE FROM runs WHERE id = ?').run(id) }
  for (const id of detail) { for (const t of ['events', 'snaps']) db.prepare(`DELETE FROM ${t} WHERE run = ?`).run(id); db.prepare("UPDATE runs SET label = label || ' [bez podrobností]' WHERE id = ? AND label NOT LIKE '%[bez podrobností]'").run(id) }
  db.exec('COMMIT')
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db.exec('VACUUM'); db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  console.log(`\nHotovo: ${mb(before)} → ${mb(size())}.`)
} else { console.error('Neznámý příkaz. Nápověda je v hlavičce scripts/mereni.mjs.'); process.exit(1) }
