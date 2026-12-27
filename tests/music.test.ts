// Psané skladby: roční období a žalozpěv. Zápis not se kontroluje už při sestavení (každý takt musí mít 16 šestnáctin).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { _buildFinale, _buildScore, drumKit, ELEGY_NAME, OPENING_NAME, scoreList, scoreRoll, trackList } from '../src/audio.ts'

test('Psané skladby: čtyři roční období a delší žalozpěv jsou v seznamu a mají rozumnou délku', () => {
  const list = scoreList()
  assert.deepEqual(list.map(q => q.name), ['Jarní tání', 'Letní dusno', 'Podzimní listí', 'Zimní mráz', 'Medvědí spánek', OPENING_NAME, ELEGY_NAME, 'Stopy v jehličí', 'Noční lov', 'Světlušky', 'Tanec kolem ohně', 'Kulhavý jezevec'])
  assert.equal(OPENING_NAME, 'Mlha nad hvozdem')
  for (const q of list.slice(0, 6)) {
    assert.ok(q.seconds > 75 && q.seconds < 100, `${q.name} trvá ${q.seconds.toFixed(0)} s`)
    assert.ok(q.notes > 100, `${q.name} má ${q.notes} tónů`)
  }
  const elegy = list[6]
  assert.ok(elegy.seconds > 60 && elegy.seconds < 75, `žalozpěv trvá ${elegy.seconds.toFixed(0)} s`)
  // Stopy v jehličí jsou delší: hrají jako mírový podkres a zrychlují.
  assert.ok(list[7].seconds > 85 && list[7].seconds < 110, `stopy trvají ${list[7].seconds.toFixed(0)} s`)
  for (const q of list.slice(8)) assert.ok(q.seconds > 95 && q.seconds < 130 && q.notes > 500, `${q.name}: ${q.seconds.toFixed(0)} s, ${q.notes} tónů`)
  const tracks = trackList()
  for (const q of list) assert.ok(tracks.some(t => t.name === q.name), `${q.name} je v seznamu skladeb`)
  // Skládané skladby zůstávají v seznamu první (Pochod je desátý, spoléhá na to test v prohlížeči).
  assert.equal(tracks[9].name, 'Pochod')
  assert.deepEqual(tracks.filter(t => /^Začátek/.test(t.when)).map(t => t.when), ['Začátek jara', 'Začátek léta', 'Začátek podzimu', 'Začátek zimy', 'Začátek zimy u medvědů', 'Začátek nové hry'])
  // Úvodní skladba partie patří v přehrávači ke skupině Úvod a říká, kdy hraje.
  assert.deepEqual(tracks.filter(t => t.name === OPENING_NAME).map(t => [t.group, t.when]), [['Úvod', 'Začátek nové hry']])
  // Přehrávač: skupiny jdou za sebou a každá skladba má délku.
  assert.deepEqual([...new Set(tracks.map(t => t.group))], ['Úvod', 'Mír', 'Válka', 'Roční období', 'Starý dub'])
  for (const t of tracks) assert.ok(t.seconds > 20 && t.seconds < 130, `${t.name} trvá ${t.seconds.toFixed(0)} s`)
})

test('Notový pohled: každá psaná skladba má takty a tóny uvnitř své délky', () => {
  for (const q of scoreList()) {
    const r = scoreRoll(q.name)!
    assert.ok(r.bars.length > 10 && r.notes.length >= q.notes, `${q.name}: ${r.bars.length} taktů, ${r.notes.length} tónů`)
    assert.ok(r.bars.every((b, i) => i === 0 || b.t > r.bars[i - 1].t), `${q.name}: takty jdou za sebou`)
    assert.ok(r.notes.every(n => n.t >= 0 && n.t < r.dur && (drumKit().includes(n.inst) ? n.m === 0 : n.m > 20 && n.m < 100)), `${q.name}: tóny v rozsahu`)
    // Každý tón patří kanálu: hlas nástroje s pořadím, plocha smyčců nebo bicí.
    assert.ok(r.notes.every(n => n.ch === n.inst || n.ch.startsWith(n.inst + ' ')), `${q.name}: kanály`)
  }
})

test('Zápis skladby: jiný takt než 4/4 a zlomkové délky (trioly, dvaatřicetiny)', () => {
  const q = _buildScore({ name: 'zkouška', when: '', parts: [
    [{ u: 0.2, inst: ['piano'], meter: [5, 4], perc: 'drive' }, [['Am:20', 'a3:4/3 c4:4/3 e4:4/3 a4:0.5 r:0.5 e4:15']]],
    [{ u: 0.2, inst: ['piano'], meter: [7, 8] }, [['Am:14', 'a3:14']]],
  ] })
  assert.deepEqual(q.bars.map(b => [b.num, b.den]), [[5, 4], [7, 8]])
  // Takt 5/4 trvá 20 šestnáctin, 7/8 čtrnáct; druhý takt začíná hned po prvním.
  assert.ok(Math.abs(q.bars[1].t - 4) < 1e-9 && Math.abs(q.dur - (4 + 2.8 + 3.5)) < 1e-9)
  const third = q.events.filter(e => e.marks?.[0]?.inst === 'piano')[2]
  assert.ok(Math.abs(third.t - 0.2 * 8 / 3) < 1e-9, 'třetí tón trioly leží ve dvou třetinách doby')
  assert.throws(() => _buildScore({ name: 'x', when: '', parts: [[{ u: 0.2, inst: ['piano'], meter: [5, 4] }, [['Am:20', 'a3:16']]]] }), /místo 20/)
  // Jiný takt než 4/4 má ze skladeb ve hře jen Kulhavý jezevec.
  for (const s of scoreList()) if (s.name !== 'Kulhavý jezevec') assert.ok(scoreRoll(s.name)!.bars.every(b => b.num === 4 && b.den === 4), `${s.name} je ve 4/4`)
})

test('Zápis skladby: bicí hlas po úderech (x úder, X důrazný, o slabý) má vlastní kanál podle zvuku', () => {
  const q = _buildScore({ name: 'zkouška', when: '', parts: [[{ u: 0.2, inst: ['kick', 'hat', 'hat'], pad: 0 }, [['Am:16', 'x:4 r:4 X:4 o:4', 'r:2 x:2 r:2 x:2 r:8', 'x:16']]]] })
  const hits = q.events.flatMap(e => e.marks ?? [])
  assert.deepEqual(hits.filter(n => n.inst === 'kick').map(n => +(n.v / 0.3).toFixed(2)), [1, 1.4, 0.6])
  assert.deepEqual([...new Set(hits.map(n => n.ch))].sort(), ['hat', 'hat 2', 'kick'])
  assert.throws(() => _buildScore({ name: 'x', when: '', parts: [[{ u: 0.2, inst: ['kick'] }, [['Am:16', 'x:4 c4:12']]]] }), /Neznámý úder/)
  // Hotové vzorce bicích se rozepíšou na zvuky ze stejné sady.
  const kit = new Set(drumKit())
  const used = new Set(scoreList().flatMap(s => scoreRoll(s.name)!.notes.filter(n => kit.has(n.inst)).map(n => n.inst)))
  assert.deepEqual([...used].sort(), ['clap', 'hat', 'heart', 'kick', 'rumble', 'shaker', 'snap', 'snare', 'sticks', 'tom'])
})

test('Společný závěr: poslední dva takty s tóny zpomalí a ztiší, takt dozvuku za nimi se nepočítá', () => {
  const def = { name: 'Zkouška závěru', when: '', parts: [[{ u: 0.2, inst: ['piano'], pad: 0 }, [['Am:16', 'c4:16'], ['Am:16', 'd4:16'], ['Am:16', 'e4:8 g4:8'], ['Am:16', 'r:16']]]] } as Parameters<typeof _buildScore>[0]
  const plain = _buildScore(def), fin = _buildFinale(def)
  assert.deepEqual(fin.bars.map(b => Math.round(b.u / 0.2 * 100)), [100, 110, 125, 100])
  const v = fin.events.map(e => e.marks![0].v / plain.events[0].marks![0].v)
  assert.deepEqual(v.map(x => Math.round(x * 100)), [100, 92, 85, 85])
  assert.ok(fin.dur > plain.dur)
})

test('Linka hlasitosti kanálu: body v taktech se převedou na vteřiny i se zpomalením závěru', () => {
  const def = { name: 'Zkouška linky', when: '', env: { 'piano 1': [[1, 1], [2.5, 0.4], [9, 0]] }, parts: [[{ u: 0.25, inst: ['piano'], pad: 0 }, [['Am:16', 'c4:16'], ['Am:16', 'd4:16']]]] } as Parameters<typeof _buildScore>[0]
  // Takt trvá 4 s; půlka druhého taktu je v 6. vteřině, bod za koncem skladby se přichytí k poslednímu taktu.
  assert.deepEqual(_buildScore(def).env, { 'piano 1': [[0, 1], [6, 0.4], [32, 0]] })
  // Se závěrem je první takt o desetinu a druhý o čtvrtinu pomalejší: 4,4 s + půlka z 5 s.
  assert.ok(Math.abs(_buildFinale(def).env!['piano 1'][1][0] - 6.9) < 1e-9)
})

test('Kulhavý jezevec: celý v taktu 7/8, s linkami hlasitosti v závěru a posledním tónem na tónice', () => {
  const r = scoreRoll('Kulhavý jezevec')!
  assert.equal(r.bars.length, 46)
  assert.ok(r.bars.every(b => b.num === 7 && b.den === 8))
  // Tempo se celou skladbu drží (až na společný závěr v posledních dvou taktech); plnost dělají nástroje, flétna v ní nehraje.
  assert.equal(new Set(r.bars.slice(0, 44).map(b => b.u)).size, 1)
  assert.ok(!r.notes.some(n => n.inst === 'flute'))
  const voices = (from: number, to: number) => new Set(r.notes.filter(n => n.t >= r.bars[from].t && n.t < r.bars[to].t).map(n => n.ch)).size
  assert.ok(voices(0, 2) < voices(4, 8) && voices(4, 8) < voices(12, 20) && voices(12, 20) < voices(32, 40))
  assert.deepEqual(Object.keys(r.env).sort(), ['marimba 1', 'shaker'])
  // Poslední takt: všechny tóny jsou e nebo h (prázdná kvinta, tercii dává plocha smyčců).
  const last = r.notes.filter(n => n.t >= r.bars[45].t - 1e-6 && n.inst !== 'pad')
  assert.ok(last.length >= 4 && last.every(n => [4, 11].includes(n.m % 12)))
})
