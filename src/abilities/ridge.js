import M from '@kobalab/majiang-core'
import { normalize } from './powers.js'

export const ridgeNames = ['天嶺', '天嶺', '嶺上開天', '嶺上開天・第三境', '四嶺封神']
export const kind = (m) => normalize(m.slice(0, 2))

// 暗刻とポンだけを数え、槓子と順子は除く。
export function triplets(h) {
  const result = new Set()
  for (const s of 'mpsz') {
    const counts = h._bingpai[s]
    for (let n = 1; n < counts.length; n++) if (counts[n] === 3) result.add(s + n)
  }
  for (const m of h._fulou) {
    const digits = m.slice(1).replace(/\D/g, '').replace(/0/g, '5')
    if (digits.length === 3 && new Set(digits).size === 1) result.add(kind(m))
  }
  return result
}
function find(w, targets) {
  for (let i = w.length - 1; i >= 14; i--) if (targets.has(normalize(w[i]))) return i
  return -1
}
// 救済のツモからはカンの連鎖を開始しない。
export function ridgeRescue(h, w) {
  const waits = new Set(M.Util.tingpai(h)),
    top = w.length - 1
  for (let i = top; i >= Math.max(14, w.length - 20); i--) {
    if (!waits.has(normalize(w[i]))) continue
    ;[w[i], w[top]] = [w[top], w[i]]
    return true
  }
  return false
}
export function beginRidge(h, w) {
  const sets = triplets(h),
    i = find(w, sets)
  if (i < 0) return null
  const top = w.length - 1
  ;[w[i], w[top]] = [w[top], w[i]]
  return { eligible: sets.size >= 2, count: 0, key: normalize(w[top]) }
}
// 搶槓の判定が終わってから呼ぶ。エンジンは配列の先頭を嶺上牌として引くため、
// 王牌のうち先頭以外は操作しない。
export function drawRidge(state, h, w, kans) {
  const step = ++state.count
  const canChain = state.eligible && step < 4 && kans < 4 && w.length >= 16
  const next = canChain ? triplets(h) : new Set()
  const useful = new Set(M.Util.tingpai(h))
  const winning = useful.size > 0 && M.Util.xiangting(h) === 0
  const seek = (set) => (set.has(normalize(w[0])) ? 0 : find(w, set))
  // 2回目のカン以降は、4連続のカンに進める可能性を残す。
  let index = next.size ? seek(next) : -1
  let prepare = null
  if (index < 0 && step >= 2 && canChain && w.length >= 17 && !winning) {
    const pairs = new Set()
    for (const s of 'mpsz')
      for (let n = 1; n < h._bingpai[s].length; n++) if (h._bingpai[s][n] === 2) pairs.add(s + n)
    if (pairs.size) {
      index = seek(pairs)
      if (index >= 0) prepare = normalize(w[index])
    }
  }
  if (index < 0) index = seek(useful)
  if (index >= 14) [w[0], w[index]] = [w[index], w[0]]
  const key = normalize(w[0])
  state.key = next.has(key) ? key : null
  return {
    step,
    prepare,
    title: ridgeNames[step],
    awaken: step === 2 || step === 4,
    miss: index < 0,
    incoming: [w[0]],
    link: !!state.key,
    winning: winning && useful.has(key),
  }
}
