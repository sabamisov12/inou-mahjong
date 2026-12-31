// 8種類の異能と各3段階の定義を確認し、CPUの異能が重複しないことを検証する。
import assert from 'node:assert/strict'
import { branches } from '../../src/ui/selection.js'
import { playerPowers, cpuPowers, sharedIds, titles, details } from '../../src/abilities/catalog.js'
import { styles, assign } from '../../src/cpu/profiles.js'
assert.equal(playerPowers.length, 8)
assert.equal(cpuPowers, playerPowers)
assert.deepEqual(
  branches.flatMap(([, ids]) => ids).sort((a, b) => a - b),
  sharedIds,
)
for (const i of sharedIds) {
  assert.equal(titles[i].length, 3)
  assert.equal(details[i].length, 3)
}
for (let i = 0; i < styles.length; i++) {
  const ids = assign(Array.from({ length: 3 }, () => ({ ability: -2, style: i }))).slice(1)
  assert.equal(new Set(ids).size, 3)
  assert(ids.every((x) => sharedIds.includes(x)))
}
console.log('8 shared abilities, 24 stages, CPU draws OK')
import { drawProfiles, loadProfiles, defaults } from '../../src/cpu/profiles.js'
const mixed = [
  { level: -1, style: -1, ability: -2 },
  { level: 2, style: -1, ability: 3 },
  { level: -1, style: 2, ability: -1 },
]
global.localStorage = { getItem: () => JSON.stringify(mixed) }
assert.deepEqual(loadProfiles(), mixed)
const low = drawProfiles(mixed, () => 0),
  high = drawProfiles(mixed, () => 0.9999)
assert.deepEqual(
  low.map((p) => [p.level, p.style]),
  [
    [0, 0],
    [2, 0],
    [0, 2],
  ],
)
assert.deepEqual(
  high.map((p) => [p.level, p.style]),
  [
    [2, 4],
    [2, 4],
    [2, 2],
  ],
)
assert.deepEqual(
  mixed.map((p) => p.style),
  [-1, -1, 2],
)
for (const style of styles.keys()) {
  const draw = drawProfiles(mixed, () => style / 5)
  const ids = assign(draw).slice(1)
  assert.equal(ids[1], 3)
  assert(styles[style].pool.includes(ids[0]))
  assert.equal(new Set(ids).size, 3)
}
assert.deepEqual(
  drawProfiles(defaults(), () => {
    throw Error('unexpected draw')
  }),
  defaults(),
)
console.log('Random, fixed and mixed CPU preferences OK')
