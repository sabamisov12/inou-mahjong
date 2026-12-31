import table from './table.cjs'
import M from '@kobalab/majiang-core'
export const defaults = {
  open: true,
  late: true,
  red: true,
  ron: 2,
  double: true,
  stack: true,
  count: true,
  round: false,
  ippatsu: true,
  ura: true,
}
const key = 'ino.rules'
export function loadRules() {
  const values = { ...defaults }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    for (const k in defaults)
      if (k === 'ron' ? [1, 2, 3].includes(saved?.ron) : typeof saved?.[k] === 'boolean')
        values[k] = saved[k]
  } catch {}
  return values
}
export function saveRules(r) {
  try {
    localStorage.setItem(key, JSON.stringify(r))
  } catch {}
}
export const preset = (r) => (r.open === r.late ? (r.open ? 'ありあり' : 'なしなし') : '個別設定')
export function gameRules(r, mode) {
  const n = +r.red
  return M.rule({
    場数: mode,
    配給原点: table.initial,
    ...(table.sanma ? { 順位点: ['20', '0', '-20'] } : {}),
    延長戦方式: 0,
    赤牌: { m: table.sanma ? 0 : n, p: n, s: n },
    クイタンあり: r.open,
    後付けあり: r.late,
    最大同時和了数: Math.min(table.size - 1, r.ron),
    役満の複合あり: r.stack,
    ダブル役満あり: r.stack && r.double,
    数え役満あり: r.count,
    切り上げ満貫あり: r.round,
    一発あり: r.ippatsu,
    裏ドラあり: r.ura,
    カン裏あり: r.ura,
  })
}
// 審判、各プレイヤー、ガイドで和了判定を共通化する。
// 後付けなしでは状況役を除き、手の形から求めた待ちごとに役を確認する。
const standard = M.Game.allow_hule
M.Game.allow_hule = function (rule, h, p, round, seat, situational, canRon) {
  if (!standard(rule, h, p, round, seat, situational, canRon)) return false
  if (rule['後付けあり'] !== false || h.menqian) return true
  const before = p ? h : h.clone().dapai(h._zimo + '_')
  const open = before._fulou.filter((m) => /[+=-]/.test(m))
  const later = new Set(
    open
      .slice(1)
      .filter((m) => m[0] === 'z')
      .map((m) => ' 東南西北白發中'[m[1]]),
  )
  const waits = M.Util.tingpai(before)
  return (
    waits.length > 0 &&
    waits.every((t) => {
      const score = M.Util.hule(before, t + '+', {
        rule,
        zhuangfeng: round,
        menfeng: seat,
        hupai: {},
        baopai: [],
        jicun: { changbang: 0, lizhibang: 0 },
      })
      return score.hupai?.some(
        (y) =>
          !y.name.includes('ドラ') && !(/^(場風|自風|翻牌) /.test(y.name) && later.has(y.name.at(-1))),
      )
    })
  )
}
