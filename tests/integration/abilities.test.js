// 四麻と三麻で待ち牌の表示、フリテン判定、赤五の扱い、一色天の対象を確認する。
const assert = require('node:assert/strict')
const parseHand = (text) => M.Shoupai.fromString(text)
for (const size of [4, 3]) {
  table.size = size
  const setupHand = (text) => {
    const h = parseHand(text)
    const board = {
      shoupai: Array.from({ length: size }, (_, i) => (i ? parseHand('') : h)),
      he: Array.from({ length: size }, () => new M.He()),
      shan: { baopai: [] },
      zhuangfeng: 0,
    }
    const player = { _menfeng: 0, _rule: gameRules(tableRules, 1), shoupai: h, _neng_rong: true }
    return { board, player }
  }
  for (const riichi of [false, true]) {
    const { board, player } = setupHand('p123456s12346z11' + (riichi ? '*' : ''))
    player._neng_rong = false
    const rows = () => tenpaiGuide(player, board, player.shoupai.get_dapai() || [], false, null, false)
    assert.equal(rows()[0].furiten, true)
    player.shoupai.zimo('p9')
    assert.equal(rows().find((r) => r.code === 'p9_').furiten, riichi)
  }
  // 捨てた赤五、ドラ表示牌、予測したツモを合わせて同種牌の上限4枚を適用する。
  const drawn = setupHand('p123456s12346z11p9')
  drawn.board.he[1].dapai('s0')
  drawn.board.shan.baopai.push('s5')
  const preview = tenpaiGuide(drawn.player, drawn.board, ['p9_'], true, 's5', false)
  assert.deepEqual(
    preview.find((r) => r.code === 'p9_').tiles.map((t) => [t.p, t.count]),
    [['s5', 1]],
  )
  const afterKan = parseHand('p11146789z11,p5550')
  assert.equal(suitStage(afterKan, 'p'), 2)
  assert.equal(seaReady(afterKan), false)
  assert.equal(seaReady(parseHand('p11146789z11,p2222')), true)
  const wall = Array(14).fill('s1').concat('p8', 's7')
  assert.equal(locate(7, afterKan, wall, { stage: 2 }, { color: 'p' }, {}), 14)
  assert.equal(locate(7, parseHand('p11146789z11,p2222'), wall, { stage: 2 }, { color: 'p' }, {}), -1)
  const bridge = drawRidge(
    { eligible: true, count: 2 },
    parseHand('p46z11,p5550,p2222,s3333'),
    Array(14).fill('s1').concat('z1', 'z1', 'p8'),
    3,
  )
  assert.equal(bridge.prepare, 'z1')
  const natural = setupHand('p123456s124z5s9,z555-')
  const hint = discardHint(natural.player, natural.board, 's9_', [], false, null)
  assert(hint.tiles.some((t) => t.route?.waits.length))
  assert(hint.tiles.every((t) => !t.route?.waits.includes('z5')))
  // どちらの単騎待ちも同種牌の5枚目が必要になる。
  const { board, player } = setupHand('p123s12z56s9,z555-,z666+')
  assert.equal(discardHint(player, board, 's9_', [], false, null), null)
}
console.log('Three- and four-player guide, furiten, red fives and suit power checks passed')
