import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, aiRound } from '../src/game/state.ts'
import { assignWorkers, cityYields, drainEvents, endPlayerTurn, foundCity, unitsOf } from '../src/game/rules.ts'
import type { CityFocus } from '../src/game/types.ts'

test('rozmístění obyvatel: sídlo nehladoví, jde-li to, a zaměření dá zvoleného výnosu aspoň tolik co hra bez zaměření', () => {
  let seen = 0
  for (const seed of [3, 11]) {
    const s = createGame('aur', 'normal', 'valley', seed, 0, [], { nations: 4 })
    foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
    for (let t = 0; t < 80 && !s.over; t++) { endPlayerTurn(s, 0); aiRound(s); drainEvents(); if (t % 20 !== 19) continue
      for (const c of s.cities) {
        const keep = { focus: c.focus, worked: [...c.worked] }
        const y = (f: CityFocus | undefined) => { c.focus = f; if (!f) delete c.focus; assignWorkers(s, c); return cityYields(s, c) }
        const food = y('food'), auto = y(undefined), prod = y('prod'), gold = y('gold')
        const where = `${c.name}, tah ${s.turn}, semínko ${seed}`
        if (food.foodNet >= 0) for (const [n, v] of [['samo', auto], ['výroba', prod], ['žaludy', gold]] as const) assert.ok(v.foodNet >= 0, `${where}: ${n} hladoví (${v.foodNet}), ač jídlo dá ${food.foodNet}`)
        assert.ok(prod.prod >= auto.prod, `${where}: výroba ${prod.prod} < samo ${auto.prod}`)
        assert.ok(gold.gold >= auto.gold, `${where}: žaludy ${gold.gold} < samo ${auto.gold}`)
        assert.ok(food.foodNet >= auto.foodNet, `${where}: jídlo ${food.foodNet} < samo ${auto.foodNet}`)
        c.focus = keep.focus; if (!keep.focus) delete c.focus; c.worked = keep.worked
        seen++
      }
    }
    drainEvents()
  }
  assert.ok(seen > 20, `málo sídel: ${seen}`)
})
