// 三麻の牌構成、ドラの順序、チーの禁止、海月の仕込みと精算を検証する。
const assert = require('node:assert/strict')
table.size = 3
const rule = gameRules(tableRules, 1)
const wall = new M.Shan(rule)._pai
assert.equal(wall.length, 108)
assert(!wall.some((p) => /^m[02-8]/.test(p)))
assert.deepEqual(
  ['m1', 'm9', 'p9'].map((p) => M.Shan.zhenbaopai(p)),
  ['m9', 'm1', 'p1'],
)
assert.deepEqual(M.Shoupai.fromString('p12345678s12345').get_chi_mianzi('p3-'), [])
const ready = M.Shoupai.fromString('p123456s12346z11')
const seaWall = Array(20).fill('s1').concat('s5')
assert.equal(prepareSea(seaWall, ready, 2).selfSea, true)
assert.equal(seaWall[14], 's5')
assert.equal(forecast({ lunban: 2, shan: { _pai: seaWall } }, 2), seaWall.at(-3))
const win = (seat, ron) => {
  const h = M.Shoupai.fromString('m119p19s19z123456')
  if (!ron) h.zimo('z7')
  return M.Util.hule(h, ron, {
    rule,
    menfeng: seat,
    zhuangfeng: 0,
    hupai: {},
    baopai: [],
    jicun: { changbang: 1, lizhibang: 0 },
  }).fenpei
}
assert.deepEqual(win(0, null), [32200, -16100, -16100])
assert.deepEqual(win(1, null), [-16100, 24200, -8100])
assert.deepEqual(win(0, 'z7-'), [48300, 0, -48300])
assert.deepEqual(win(2, 'z7+'), [-32300, 0, 32300])
profiles = drawProfiles(loadProfiles())
assert.equal(profiles.length, 2)
assert.equal(new Set(assign(profiles)).size, 3)
table.size = 4
assert.equal(new M.Shan(gameRules(tableRules, 1))._pai.length, 136)
