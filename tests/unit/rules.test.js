// 後付けなしの和了条件と、ダブル役満や複合役満の設定による得点差を確認する。
import M from '@kobalab/majiang-core'
import { gameRules, defaults } from '../../src/mahjong/rules.js'
import assert from 'node:assert/strict'
const check = (text, p, opts = {}, special = false) => {
  const r = gameRules({ ...defaults, ...opts }, 1),
    h = M.Shoupai.fromString(text)
  assert.equal(M.Util.xiangting(h), 0, text)
  const ron = M.Game.allow_hule(r, h, p + '+', 0, 1, special, true)
  assert(!M.Game.allow_hule(r, h, p + '+', 0, 1, special, false))
  const tsumo = M.Game.allow_hule(r, h.clone().zimo(p), null, 0, 1, special)
  assert.equal(ron, tsumo, text)
  return ron
}
const no = { late: false, open: false }
for (const [h, p] of [
  ['m345789p66z55,s123-', 'z5'],
  ['m123678p4,s234-,z555+', 'p4'],
  ['m234678p4,s123-,z222+', 'p4'],
]) {
  assert(check(h, p))
  assert(!check(h, p, no, true))
}
assert(check('m123678p4,z555+,s234-', 'p4', no))
assert(check('m123678p4,z111+,s234-', 'p4', no))
assert(check('m123p456s66z55,z777+', 'z5', no))
assert(check('m234p456s46z44,z555+', 's5', no))
assert(check('m234p456s46p22,s234-', 's5'))
assert(!check('m234p456s46p22,s234-', 's5', no))
assert(check('m234p456s46p22,s234-', 's5', { late: false }))
assert(check('m123456p123s46z55', 's5', no, true))
const score = (s, p, opts) =>
  M.Util.hule(M.Shoupai.fromString(s), p, {
    rule: gameRules({ ...defaults, ...opts }, 2),
    menfeng: 1,
    zhuangfeng: 0,
    hupai: {},
    baopai: [],
    jicun: { changbang: 0, lizhibang: 0 },
  })
assert.equal(score('m19p19s19z1234567', 'm1+', {}).defen, 64000)
assert.equal(score('m19p19s19z1234567', 'm1+', { double: false }).defen, 32000)
assert.equal(score('m19p19s19z1234567', 'm1+', { stack: false }).defen, 32000)
console.log('Rules OK')
