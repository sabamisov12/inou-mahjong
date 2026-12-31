import table from '../mahjong/table.cjs'
import M from '@kobalab/majiang-core'
import { sharedIds, cpuPowers } from '../abilities/catalog.js'
import { normalize } from '../abilities/powers.js'

export const levels = ['初級', '中級', '上級']
export const styles = [
  { name: '速攻型', pool: [0, 1, 2, 7], note: '受け入れ枚数を優先' },
  { name: '打点型', pool: [4, 5, 6, 7], note: 'ドラと赤5を温存' },
  { name: '守備型', pool: [0, 1, 2, 3], note: 'リーチに対し安全牌を優先' },
  { name: '一発逆転型', pool: [0, 2, 4, 5, 6], note: '三元牌の対子や染め手を重視' },
  { name: 'バランス型', pool: sharedIds, note: '麻雀AIの総合評価を採用' },
]
export const profileKey = () => (table.sanma ? 'ino.cpu.sanma' : 'ino.cpu.yonma')
export const defaults = () =>
  [0, 1, 2].slice(0, table.size - 1).map((style) => ({ style, level: 1, ability: -2 }))
export function loadProfiles() {
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey()))
    if (
      Array.isArray(saved) &&
      saved.length === table.size - 1 &&
      saved.every(
        (c) =>
          Number.isInteger(c.style) &&
          (c.style === -1 || styles[c.style]) &&
          Number.isInteger(c.level) &&
          (c.level === -1 || levels[c.level]) &&
          Number.isInteger(c.ability) &&
          c.ability >= -2 &&
          c.ability < cpuPowers.length,
      )
    ) {
      const fixed = saved.map((c) => c.ability).filter((a) => a >= 0)
      if (new Set(fixed).size === fixed.length) return saved
    }
  } catch {}
  return defaults()
}
// 保存済みの設定と今回の対局の抽選結果を分けて管理する。
export function drawProfiles(settings, random = Math.random) {
  return settings.map((c) => ({
    ...c,
    level: c.level === -1 ? Math.floor(random() * levels.length) : c.level,
    style: c.style === -1 ? Math.floor(random() * styles.length) : c.style,
  }))
}
export function poolFor(c) {
  if (c.style === -1 && c.ability < 0) return sharedIds
  return c.ability >= 0 ? [c.ability] : c.ability === -1 ? styles[4].pool : styles[c.style].pool
}
// 先の席が有利にならないよう、条件を満たす組み合わせから均等に抽選する。
export function assign(profiles) {
  let valid = [[null]]
  for (const profile of profiles) {
    const pool = poolFor(profile)
    valid = valid.flatMap((row) => pool.filter((id) => !row.includes(id)).map((id) => [...row, id]))
  }
  if (!valid.length) throw Error('No distinct CPU ability combination is available')
  return valid[Math.floor(Math.random() * valid.length)]
}
export function chooseDiscard(player, profile, legal, best, info, indicators) {
  if (legal.length < 2) return best
  if (Math.random() < [0.35, 0.1, 0][profile.level])
    return legal[Math.floor(Math.random() * legal.length)]
  if (profile.style === 4) return best
  const type = profile.style
  const risk = player._suanpai.suan_weixian_all(player.shoupai._bingpai)
  if (type === 2) {
    if (!risk) return best
    return legal.reduce((a, p) => (risk(p) < risk(a) ? p : a), best.replace('*', ''))
  }
  const dora = indicators.map((p) => M.Shan.zhenbaopai(p))
  const count = player.shoupai._bingpai
  const totals = ['m', 'p', 's'].map((s) => count[s].slice(1).reduce((a, b) => a + b, 0))
  const dominant = 'mps'[totals.indexOf(Math.max(...totals))]
  const score = (p) => {
    const line = info.find((v) => v.p === p.slice(0, 2) && !v.m)
    if (!line || line.ev == null) return -Infinity
    let value = Math.log(1 + Math.max(0, line.ev)) - line.n_xiangting * 2
    const key = normalize(p.slice(0, 2))
    if (type === 0) value += Math.log(1 + line.n_tingpai) * 2
    if (type === 1 && (dora.includes(key) || p[1] === '0')) value -= 2.5
    if (type === 3) {
      if (/^z[567]/.test(key) && count.z[key[1]] >= 2) value -= 4
      if (p[0] === dominant && Math.max(...totals) >= 6) value -= 2
    }
    return value
  }
  const base = best.replace('*', '')
  if (!Number.isFinite(score(base))) return best
  const choice = legal.reduce((a, p) => {
    if (risk && risk(p) > risk(base)) return a
    return score(p) > score(a) ? p : a
  }, base)
  return choice === base ? best : choice + (player.select_lizhi(choice) ? '*' : '')
}
