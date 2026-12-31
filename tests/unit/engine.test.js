// 四麻と三麻の待ち、立直、同時ロン、搶槓、流局精算を検証する。
import assert from 'node:assert/strict'
import M from '@kobalab/majiang-core'
import table from '../../src/mahjong/table.cjs'
import { defaults, gameRules } from '../../src/mahjong/rules.js'

const hand = (str) => M.Shoupai.fromString(str)
const waits = (str) => M.Util.tingpai(hand(str))
const total = (xs) => xs.reduce((a, b) => a + b, 0)

// 打牌または加槓の五筒に他家全員がロンを宣言する。
// 審判の和了判定をそのまま使い、非同期の結果処理だけを差し替える。
function claims(ron, kan) {
  const rule = gameRules({ ...defaults, ron }, 1)
  const game = new M.Game([], null, rule)
  game._sync = true
  game._status = kan ? 'gang' : 'dapai'
  game._gang = kan ? 'p555+5' : null
  game._dapai = 'p5'
  game._neng_rong = Array(table.size).fill(true)
  game._hule = []
  game._reply = Array.from({ length: table.size }, () => ({ hule: '-' }))
  const model = game.model
  model.lunban = table.size - 1
  model.shan = { paishu: 20 }
  model.shoupai = ['p46s123456789z11*', 'p46s123456789z22*', 'p46s123456789z33*']
    .slice(0, table.size - 1)
    .map(hand)
  model.shoupai.push(hand(kan ? 'p123s123z4567,p555+5' : 'p123s123z4567,p555+'))
  let result
  game.hule = () => (result = game._hule)
  game.pingju = (name, hands) => {
    assert.equal(hands.filter(Boolean).length, 3)
    assert.equal(hands[model.lunban], '')
    result = name
  }
  if (kan) game.reply_gang()
  else game.reply_dapai()
  return result
}

for (const size of [3, 4]) {
  table.size = size
  const rule = gameRules(defaults, 1)
  // 自分が4枚持つ場合と、捨て牌で残りがなくなった場合を区別する。
  assert.deepEqual(waits('p1s123456789,p111-'), [])
  assert.deepEqual(waits('p0s123456789,p555-'), [])
  assert.deepEqual(waits('p5s123456789,p550-'), [])
  assert.deepEqual(waits('p23s123456z11,p1111'), ['p4'])
  assert.deepEqual(waits('p23s123456z11,p111-'), ['p1', 'p4'])
  const ready = hand('p23s123456z11,p1111').zimo('s9')
  assert.equal(M.Game.allow_lizhi(rule, ready, 's9_', size - 1, 1000), false)
  assert.equal(M.Game.allow_lizhi(rule, ready, 's9_', size, 1000), true)
  for (const kan of [false, true]) {
    assert.deepEqual(claims(1, kan), [0])
    assert.deepEqual(claims(2, kan), size === 3 ? [0, 1] : '三家和')
    assert.deepEqual(claims(3, kan), size === 3 ? [0, 1] : [0, 1, 2])
  }
  for (let winner = 0; winner < size; winner++) {
    for (let from = 0; from < size; from++) {
      if (winner === from) continue
      const dir = table.dirs[(from + size - winner) % size]
      assert.equal((from + table.callers.indexOf(dir)) % size, winner)
      const result = M.Util.hule(hand('p46s123456789z11'), 'p5' + dir, {
        rule,
        menfeng: winner,
        zhuangfeng: 0,
        hupai: { lizhi: 1 },
        baopai: [],
        jicun: { changbang: 2, lizhibang: 1 },
      })
      assert.equal(result.fenpei.length, size)
      assert.equal(total(result.fenpei), 1000)
      assert.equal(result.fenpei[from], -result.defen - 600)
      assert.equal(result.fenpei[winner], result.defen + 1600)
    }
  }
  const game = new M.Game([], null, rule)
  game.add_paipu = game.call_players = () => {}
  game.model.he = Array.from({ length: size }, () => ({ _pai: ['p2'] }))
  game.model.shoupai = Array.from({ length: size }, () => hand('p1s123456789,p111-'))
  game.model.shoupai[0] = hand('p46s123456789z11')
  game.pingju()
  assert.deepEqual(game._fenpei, [3000, ...Array(size - 1).fill(-3000 / (size - 1))])
  game.model.he[1]._pai = ['p1', 'z4', 's9']
  game.pingju()
  assert.deepEqual(game._fenpei, size === 3 ? [-4000, 6000, -2000] : [-4000, 8000, -2000, -2000])
}
console.log('Three- and four-player waits, riichi, ron, robbed kans and draw payments OK')
