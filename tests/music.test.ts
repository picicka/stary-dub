// Psané skladby: roční období a žalozpěv. Zápis not se kontroluje už při sestavení (každý takt musí mít 16 šestnáctin).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ELEGY_NAME, OPENING_NAME, scoreList, trackList } from '../src/audio.ts'

test('Psané skladby: čtyři roční období a delší žalozpěv jsou v seznamu a mají rozumnou délku', () => {
  const list = scoreList()
  assert.deepEqual(list.map(q => q.name), ['Jarní tání', 'Letní dusno', 'Podzimní listí', 'Zimní mráz', 'Medvědí spánek', OPENING_NAME, ELEGY_NAME, 'Stopy v jehličí', 'Noční lov', 'Světlušky', 'Tanec kolem ohně'])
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
