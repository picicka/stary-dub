import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDate, buildLabel, buildUrl } from '../src/build.ts'

const at = new Date(2026, 10, 30, 9, 5).getTime()

test('sestavení: datum po česku s pevnými mezerami', () => {
  assert.equal(buildDate(at), '30. 11. 2026 9:05')
})

test('sestavení: popis z GitHubu, místní, vývojový a bez údajů', () => {
  assert.equal(buildLabel({ num: 42, at, sha: '8ef1f4b', dev: false }), 'sestavení č. 42 z 30. 11. 2026 9:05 (8ef1f4b)')
  assert.equal(buildLabel({ num: 0, at, sha: '8ef1f4b', dev: false }), 'místní sestavení z 30. 11. 2026 9:05 (8ef1f4b)')
  assert.equal(buildLabel({ num: 42, at, sha: '', dev: true }), 'vývojové sestavení z 30. 11. 2026 9:05')
  assert.equal(buildLabel(null), 'vývojové sestavení')
})

test('sestavení: odkaz na GitHub vede na commit, mimo GitHub na repozitář', () => {
  assert.equal(buildUrl({ num: 42, at, sha: '8ef1f4b', dev: false, repo: 'kdosi/hra' }), 'https://github.com/kdosi/hra/commit/8ef1f4b')
  assert.equal(buildUrl({ num: 0, at, sha: '8ef1f4b', dev: false, repo: 'kdosi/hra' }), 'https://github.com/kdosi/hra')
  assert.equal(buildUrl({ num: 42, at, sha: '8ef1f4b', dev: false }), '')
  assert.equal(buildUrl(null), '')
})
