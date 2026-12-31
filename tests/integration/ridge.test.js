// 天嶺でカンを4回連続させ、覚醒、極致、四槓子の成立と次局のリセットを確認する。
const assert = require('node:assert/strict')
assert.deepEqual([...triplets(M.Shoupai.fromString('m055p123s1,z555-,s2222'))], ['m5', 'z5'])
assert.equal(
  beginRidge(M.Shoupai.fromString('m055p123456s123z7'), Array(14).fill('m5').concat(['s9'])),
  null,
)
const testHand = M.Shoupai.fromString('m055p123456s123z7')
assert.equal(beginRidge(testHand, Array(14).fill('s5').concat(['m5'])).eligible, false)
const only = { count: 0, eligible: false }
const wall = Array(14).fill('s3').concat(['z7', 'm1'])
const plain = drawRidge(only, M.Shoupai.fromString('m123p123s123z7,z5555'), wall, 1)
assert(plain.winning && wall[0] === 'z7' && !only.key)
assert.equal(kind('m055-5'), 'm5')
const actors = Array.from({ length: 4 }, () => new Rival())
profiles[-1] = { style: 4, level: 2 }
cpu = [4, null, null, null]
game = new Match(actors, null, M.rule({ 場数: 1 }), 'test')
game._sync = true
b = game.model
game.kaiju(0)
const shan = new M.Shan(M.rule()),
  pool = shan._pai.slice()
function remove(p) {
  const i = pool.indexOf(p)
  assert(i >= 0, p)
  return pool.splice(i, 1)[0]
}
const initial = list('m111p222s333z5557').map(remove)
const next = list('m1p2s3z5').map(remove)
const last = remove('z7')
const hidden = list('z77').map(remove)
const ordinary = pool
  .filter((p) => p !== 'z7')
  .slice(0, 3)
  .map(remove)
const dead = [...ordinary, last, ...pool.splice(0, 10)]
shan._pai = [...dead, ...pool.splice(0, 66), ...next.reverse(), ...pool, ...hidden, ...initial.reverse()]
shan._baopai = [dead[4]]
shan._fubaopai = [dead[9]]
assert.equal(shan._pai.length, 136)
const before = shan._pai.slice().sort()
const ev = []
announce = (e) => ev.push(e)
game.qipai(shan)
assert(allowed(0, 4, b.shoupai[0]))
game.zimo()
for (let i = 1; i <= 4; i++) {
  const m = game.get_reply(0).gang
  assert(m, 'kan ' + i)
  game.reply_zimo()
  assert.equal(game._status, 'gang')
  game.reply_gang()
  assert.equal(game._status, 'gangzimo')
  assert.equal(ev.at(-1).step, i)
  assert.deepEqual(b.shan._pai.slice(0, 14 - i), dead.slice(i))
  assert.deepEqual(b.shan.baopai, dead.slice(4, 5 + i))
  assert.deepEqual(b.shan._fubaopai, dead.slice(9, 10 + i))
}
assert.deepEqual(
  ev.filter((x) => x.awaken).map((x) => x.title),
  ['嶺上開天', '四嶺封神'],
)
assert(game.get_reply(0).hule)
const after = [...b.shan._pai, ...b.shoupai.flatMap((x) => [...hand(x), ...x._fulou.flatMap(list)])]
assert.deepEqual(after.sort(), before)
game.reply_zimo()
const roles = game._paipu.log.at(-1).at(-1).hule.hupai
assert(roles.some((r) => r.name === '四槓子'))
console.log(
  'Four consecutive kans, both awakenings, CPU, indicators, full tile conservation and scoring OK',
  roles.length,
  'yaku',
)
game.qipai()
assert.equal(game.ridge.length, 0)
