// ツモ前の発動と段階の変化を検証し、山の操作で牌の内訳が変わらないことを確認する。
import { pursueOrphans } from './abilities/powers.js'
const assert = require('node:assert/strict')
const parseHand = (s) => M.Shoupai.fromString(s)
const h = parseHand('m123456p123s46z11'),
  waiting = parseHand('m123456p123s46z11*')
assert.deepEqual(
  [9, 8, 7, 6, 5, 4, 3, 2, 1].map((left) => seaStage(left, true)),
  [1, 2, 2, 2, 2, 2, 2, 2, 2],
)
assert.equal(seaStage(4, false), 0)
assert.equal(suitStage(parseHand('m1112345678999'), 'm'), 2)
assert.equal(suitStage(parseHand('m123456789p44s12'), 'm'), 1)
assert.equal(growingStage(5, parseHand('z11155567m12345')), 1)
assert.equal(growingStage(5, parseHand('z1115556667m123')), 2)
assert.equal(growingStage(6, parseHand('m19p19s19z1234m578')), 1)
assert.equal(growingStage(6, parseHand('m19p19s19z123456m5')), 2)
assert.equal(growingStage(6, h, true), 1)
const dead = Array(14).fill('s5')
const actors = Array.from({ length: 4 }, () => new Rival())
profiles[-1] = { style: 4, level: 1 }
cpu = [0, 1, 2, 3]
let events = []
announce = (e) => events.push(e)
const original = M.Game.prototype.zimo
M.Game.prototype.zimo = () => {}
function setup(p) {
  selected = p
  game = new Match(actors, null, M.rule({ 場数: 2 }), 'test')
  b = game.model
  game._sync = true
  game.kaiju(0)
  game.qipai()
  events = []
}
function take(p, hand0, live, color, choice) {
  b.shan._pai = dead.concat(live)
  const sorted = b.shan._pai.slice().sort()
  game.take({ l: 0, id: 0, h: hand0 }, p, color, choice)
  assert.deepEqual(b.shan._pai.slice(0, 14), dead)
  assert.deepEqual(b.shan._pai.slice().sort(), sorted)
  return events.at(-1)
}
for (let left = 1; left <= 20; left++) {
  setup(2)
  const live = Array(left).fill('m8')
  live[left - 1] = 's5'
  const e = take(2, waiting, live)
  const own = 14 + ((left - 1) % 4)
  assert(e.sea && !e.miss && e.stage === (left <= 8 ? 2 : 1))
  assert.equal(b.shan._pai[left <= 8 ? own : 14], 's5')
  assert.equal(e.bottom, left > 8 || own === 14)
  if (left <= 8 && own !== 14) {
    setup(2)
    live[left - 2] = 's0'
    const result = take(2, waiting, live)
    assert(result.personal && result.bottom)
    assert.deepEqual([b.shan._pai[14], b.shan._pai[own]].sort(), ['s0', 's5'])
  }
}
setup(2)
const unready = parseHand('m123456p12s46z112')
assert(take(2, unready, Array(28).fill('s5')).stage === 0)
take(undefined, unready, Array(24).fill('s5'))
take(undefined, unready, Array(20).fill('s5'))
take(undefined, unready, Array(16).fill('s5'))
take(undefined, unready, Array(12).fill('s5'))
assert.equal(events.length, 4)
assert.equal(take(undefined, waiting, Array(8).fill('s5')).stage, 2)
assert.equal(used[0], 1)
setup(2)
take(2, unready, Array(20).fill('s5'))
assert(take(undefined, waiting, Array(16).fill('m8')).miss)
take(undefined, waiting, Array(12).fill('s5'))
assert.equal(events.length, 2)
assert(take(undefined, waiting, Array(8).fill('s5')).bottom)
assert.deepEqual(
  events.map((e) => e.stage),
  [0, 1, 2],
)
assert.equal(game.chain[0], null)
setup(2)
b.shan._pai = dead.concat(Array(33).fill('s5'))
assert(!allowed(0, 2, unready))
b.shan._pai.pop()
assert(allowed(0, 2, unready))
assert(!allowed(0, 2, waiting))
assert.equal(seaStage(21, true), 0)
assert.equal(seaStage(20, true), 1)
setup(2)
assert(take(2, waiting, Array(8).fill('m8')).miss)
setup(2)
assert(take(2, h, ['s4', 'z1', 's4']).miss)
setup(2)
assert(!allowed(0, 1, h))
assert(!allowed(0, 2, h))
for (const [turn, double, stage, depth] of [
  [7, false, 0, 25],
  [6, false, 1, 35],
  [3, false, 2, 70],
  [1, true, 2, 70],
]) {
  setup(0)
  game._lizhi[0] = double ? 2 : 1
  game.state[0].reach = turn
  const e = take(0, waiting, ['s5', ...Array(depth - 1).fill('m8')])
  assert.equal(e.stage, stage)
  assert(!e.miss)
  assert(!allowed(0, 0, waiting))
}
setup(1)
assert.equal(take(1, h, ['s5']).stage, 1)
assert.equal(take(1, h, ['s5']).stage, 2)
assert(allowed(0, 1, h))
take(1, h, ['s5'])
assert(!allowed(0, 1, h))
game.qipai()
assert.equal(game.lockedPower, 1)
assert.equal(game.state[0].stage, 0)
assert(allowed(0, 1, h))
assert(!allowed(0, 0, waiting))
setup(4)
assert(take(4, h, ['z1']).pair)
assert(game.chain[0])
assert(take(undefined, parseHand('m111456p123s46z11'), ['s5']).fallback)
assert(!game.ridge[0])
setup(6)
const orphan = parseHand('m19p19s19z12m34567')
assert.equal(take(6, orphan, ['z4']).stage, 1)
assert.equal(game.chain[0].total, 4)
setup(7)
assert.equal(take(7, parseHand('m123456789p44s12'), ['m1'], 'm').stage, 1)
assert.equal(take(undefined, parseHand('m1112345678999'), ['m1']).stage, 2)
setup(3)
b.shoupai[1] = waiting.clone()
b.shoupai[2] = waiting.clone()
assert.equal(take(3, h, ['m8']).stage, 2)
b.shan._pai = dead.concat(['z2', 's5'])
game.take({ id: 1, l: 1, h: waiting })
assert.equal(b.shan._pai.at(-1), 'z2')
assert(events.at(-1).block)
// 対象範囲の最後の牌と範囲外の最初の牌を検証する。
for (const [stage, depth] of [
  [0, 20],
  [1, 30],
  [2, 40],
]) {
  const at = (distance) =>
    locate(6, orphan, dead.concat('z4', Array(distance - 1).fill('m5')), { stage }, {}, {})
  assert.equal(at(depth), 14)
  assert.equal(at(depth + 1), -1)
}
assert.equal(locate(0, waiting, dead.concat('s5', Array(25).fill('m8')), { stage: 0 }, {}, {}), -1)
assert.equal(seaStage(13, true), 1)
assert.equal(seaStage(12, true), 1)
assert.equal(
  locate(
    5,
    parseHand('m123456p123s46z11'),
    dead.concat('z1', 'z5'),
    { stage: 0 },
    {},
    { winds: ['z2', 'z3'] },
  ),
  14,
)
setup(1)
const slow = parseHand('m147p147s147z1234')
assert.equal(take(1, slow, ['m1']).stage, 1)
assert.equal(take(1, slow, ['m1']).stage, 1)
assert(!allowed(0, 1, slow))
setup(3)
b.shoupai[1] = waiting.clone()
assert.equal(take(3, h, ['m8']).stage, 1)
const block = () => {
  b.shan._pai = dead.concat(['z2', 's5'])
  game.take({ id: 1, l: 1, h: waiting })
  return b.shan._pai.at(-1)
}
assert.equal(block(), 'z2')
assert.equal(block(), 's5')
game.report(0, 2, { follow: true, upgrade: true })
assert.equal(block(), 'z2')
assert.equal(block(), 's5')
setup(7)
assert.equal(take(7, parseHand('m12345678p44s123'), ['m9'], 'm').stage, 1)
assert.equal(take(undefined, parseHand('m12345678911p44'), ['m2']).stage, 2)
// 覚醒後、山に同種牌が2枚残っていれば対子から3回目のカンに進める。
const bridgeHand = parseHand('m22p135s79,z5555,z6666')
const bridgeWall = Array(14).fill('p2').concat('m2', 's4', 'm2', 'p8')
const poolBefore = bridgeWall.slice().sort()
const link = drawRidge({ eligible: true, count: 1 }, bridgeHand, bridgeWall, 2)
assert.equal(link.prepare, 'm2')
assert.equal(bridgeWall[0], 'm2')
assert.deepEqual(bridgeWall.slice().sort(), poolBefore)
for (const present of [true, false]) {
  setup(4)
  game.chosen[0] = 4
  game.state[0].stage = 1
  game.chain[0] = { power: 4, prepare: link.prepare, previous: 2 }
  const r = take(undefined, parseHand('m222p135s7,z5555,z6666'), [present ? 'm2' : 's2', 'p8'])
  assert(r.resume && r.miss === !present)
  assert.equal(game.chain[0], null)
  if (present) {
    assert.equal(game.ridge[0].count, 2)
    assert.equal(game.ridge[0].key, 'm2')
    assert.equal(b.shan._pai.at(-1), 'm2')
  }
}
const ten = parseHand('m19p19s19z1234m578')
assert(!pursueOrphans(h, false, false, false, 40))
assert(!pursueOrphans(orphan, false, true, false, 40))
assert(pursueOrphans(ten, false, true, false, 40))
assert(!pursueOrphans(ten, true, true, false, 40))
assert(!pursueOrphans(ten, false, true, false, 12))
assert(pursueOrphans(parseHand('m19p19s19z12345m57'), true, true, false, 8))
const target = parseHand('m123456p123s4z155')
assert.equal(
  locate(5, target, dead.concat('z5', 'z1', 'z1'), { stage: 0 }, {}, { winds: ['z1', 'z2'] }),
  14,
)
console.log('Ridge bridge, orphan retreat and honor pairs OK')
M.Game.prototype.zimo = original
console.log('Fixed selection, resets, normal draws, all upgrade paths and wall swaps OK')
