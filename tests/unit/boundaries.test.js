// 人数別のツモ精算と、カンや山の残り枚数が上限に達したときの処理を確認する。
import assert from 'node:assert/strict'
import M from '@kobalab/majiang-core'
import table from '../../src/mahjong/table.cjs'
import { defaults, gameRules } from '../../src/mahjong/rules.js'
import { forecast, prepareSea } from '../../src/abilities/powers.js'

for (const size of [4, 3]) {
  table.size = size
  const rule = gameRules(defaults, 1)
  // 平和と門前ツモに立直とドラの四筒2枚が加わると満貫になる。
  const hand = M.Shoupai.fromString('p23445688s12367')
  const tsumo = (seat, limit) =>
    M.Util.hule(hand.clone().zimo('s5'), null, {
      rule,
      menfeng: seat,
      zhuangfeng: 0,
      hupai: { lizhi: limit ? 1 : 0 },
      baopai: limit ? ['p3'] : [],
      jicun: { changbang: 1, lizhibang: 2 },
    })
  for (const [limit, parent, child] of [
    [false, 700, 400],
    [true, 4000, 2000],
  ]) {
    for (const seat of [0, 1]) {
      const win = tsumo(seat, limit)
      assert.equal(win.fu, 20)
      assert.equal(win.fanshu, limit ? 5 : 2)
      const points = parent + (size - 2) * (seat ? child : parent)
      assert.equal(win.defen, points)
      assert.deepEqual(
        win.fenpei,
        Array.from({ length: size }, (_, i) =>
          i === seat ? points + 100 * (size - 1) + 2000 : -(i && seat ? child : parent) - 100,
        ),
      )
    }
  }
  // 槓ドラなしでもカン4回で嶺上牌を使い切る。
  for (const dora of [true, false]) {
    const wall = new M.Shan({ ...rule, カンドラあり: dora })
    const stock = wall._pai.slice()
    const drawn = []
    for (let k = 0; k < 4; k++) {
      drawn.push(wall.gangzimo())
      if (dora) {
        assert.throws(() => wall.zimo())
        wall.kaigang()
      }
    }
    assert.throws(() => wall.gangzimo())
    assert.equal(wall.baopai.length, dora ? 5 : 1)
    assert.equal(wall.fubaopai, null)
    while (wall.paishu) drawn.push(wall.zimo())
    assert.equal(wall._pai.length, 14)
    assert.throws(() => wall.zimo())
    assert.deepEqual([...drawn, ...wall._pai].sort(), stock.sort())
    assert.equal(wall.close().fubaopai.length, dora ? 5 : 1)
  }
  // 和了牌が残り1枚なら自分の最後のツモを優先する。
  for (let left = 1; left <= 8; left++) {
    const wall = Array(14)
      .fill('z7')
      .concat(Array(left - 1).fill('s1'), 's5')
    const sea = prepareSea(wall, hand, 2)
    const last = (left - 1) % size
    assert.equal(wall[14 + last], 's5')
    assert.equal(sea.personal, true)
    assert.equal(sea.bottom, last === 0)
    assert.deepEqual(wall.slice(0, 14), Array(14).fill('z7'))
    for (let l = 0; l < size; l++) {
      const next = (l + 1) % size
      assert.equal(forecast({ lunban: l, shan: { _pai: wall } }, next), wall.at(-1))
      assert.equal(forecast({ lunban: l, shan: { _pai: wall } }, l), left < size ? null : wall.at(-size))
    }
  }
}
console.log('Three/four player tsumo payments, kan limits, dead wall and last draws OK')
