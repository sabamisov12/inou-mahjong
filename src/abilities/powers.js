import table from '../mahjong/table.cjs'
import M from '@kobalab/majiang-core'
import { list } from '../mahjong/tiles.js'

export const normalize = (p) => p.replace('0', '5')
export function suit(arr) {
  const count = (s) => arr.filter((p) => p[0] === s).length
  return (table.sanma ? ['p', 's'] : ['m', 'p', 's']).sort((a, b) => count(b) - count(a))[0]
}
export function safeChoices(legal, opponents) {
  const danger = new Set()
  for (const h of opponents) {
    if (M.Util.xiangting(h) === 0) for (const p of M.Util.tingpai(h)) danger.add(p)
  }
  const safe = legal.filter((p) => !danger.has(normalize(p.slice(0, 2))))
  return safe.length ? safe : legal
}

export function hasPair(arr) {
  const normal = arr.map(normalize)
  return normal.length >= 3 && normal.some((p) => normal.filter((x) => x === p).length === 2)
}
// 鳴きや山の操作がない場合の次の通常ツモを予測する。
export function forecast(board, seat) {
  const distance = (table.size + seat - board.lunban) % table.size || table.size
  const wall = board.shan._pai
  return wall.length - 14 >= distance ? wall[wall.length - distance] : null
}
export function futureChoices(h, choices, p) {
  if (!p || choices.length < 2) return choices
  const scores = choices.map((code) => M.Util.xiangting(h.clone().dapai(code).zimo(p)))
  const min = Math.min(...scores)
  return choices.filter((_, i) => scores[i] === min)
}

export const terminal = (p) => /^(z.|.[19])$/.test(p)
export const kinds = (h) => new Set(list(h.toString()).filter(terminal)).size
export function pursueOrphans(h, threat, used, active, left) {
  if (h._fulou.length) return false
  const n = kinds(h)
  if (n >= 12) return true
  if (threat && n < 11) return false
  if (left <= 12 && n < 11) return false
  if (used && !active) return n >= 10
  return n >= 7 && (n >= 10 || M.Util.xiangting(h) >= 2)
}
export const starDepth = (stage) => [5, 10, 15][stage]
export const flashDepth = (stage) => [25, 35, Infinity][stage]
export function seaStage(left, ready) {
  if (!ready || left > 20) return 0
  return left <= 8 ? 2 : 1
}

// 通常ツモは配列の末尾から引く。交換対象は王牌を除いた山に限る。
export function prepareSea(w, h, stage) {
  const waits = new Set(M.Util.tingpai(h))
  const last = 14
  const own = last + ((w.length - 1 - last) % table.size)
  const matches = (i) => waits.has(normalize(w[i]))
  function place(target, reserved) {
    if (matches(target)) return true
    for (let i = w.length - 1; i >= last; i--) {
      if (i !== reserved && matches(i)) return swap(w, i, target)
    }
    return false
  }
  const selfSea = own === last
  const personal = stage === 2 && place(own)
  const bottom = selfSea && personal ? true : place(last, personal ? own : -1)
  return { selfSea, personal, bottom, miss: !personal && !bottom }
}
export function suitStage(h, color) {
  const n = list(h.toString()).filter((t) => t[0] === color).length
  return h.menqian && n >= 12 ? 2 : n >= 9 ? 1 : 0
}
export function honorsInSets(h) {
  const out = []
  for (let n = 1; n <= 7; n++) if (h._bingpai.z[n] >= 3) out.push(n)
  for (const m of h._fulou) if (m[0] === 'z') out.push(+m[1])
  return out
}
export function growingStage(p, h, back) {
  if (p === 5) return Math.max(0, Math.min(2, honorsInSets(h).length - 1))
  const n = kinds(h)
  return n >= 12 ? 2 : n >= 9 || back ? 1 : 0
}
export function findTile(w, score, depth = Infinity) {
  let best = -1,
    high = 0
  for (let i = w.length - 1; i >= Math.max(14, w.length - depth); i--) {
    const v = score(normalize(w[i]), w[i])
    if (v > high) {
      best = i
      high = v
    }
  }
  return best
}
export function swap(w, i, j = w.length - 1) {
  if (i < 14 || j < 14 || i >= w.length || j >= w.length) return false
  ;[w[i], w[j]] = [w[j], w[i]]
  return true
}
export function locate(p, h, w, s, job, ctx) {
  const { color, choice } = job
  const stage = s.stage,
    waits = new Set(M.Util.tingpai(h))
  const useful = (t) => +waits.has(t)
  if (p === 0) return findTile(w, useful, flashDepth(stage))
  if (p === 1) {
    const depth = starDepth(stage)
    if (choice != null)
      return Number.isInteger(choice) && choice >= Math.max(14, w.length - depth) && choice < w.length
        ? choice
        : -1
    const dora = ctx.indicators.map((t) => M.Shan.zhenbaopai(t))
    return findTile(
      w,
      (t, raw) =>
        1 + 100 * useful(t) + 8 * dora.includes(t) + 8 * (raw[1] === '0') + h._bingpai[t[0]][t[1]],
      depth,
    )
  }
  if (p === 2) return findTile(w, useful)
  if (p === 5) {
    const sets = honorsInSets(h),
      dragons = sets.filter((x) => x > 4).length
    const remaining = Array(8).fill(0)
    for (let i = 14; i < w.length; i++) if (w[i][0] === 'z') remaining[w[i][1]]++
    return findTile(w, (t) => {
      if (t[0] !== 'z' || sets.includes(+t[1])) return 0
      const dragon = +t[1] > 4
      const favored =
        stage === 0
          ? dragon || ctx.winds.includes(t)
          : stage === 1
            ? dragon
              ? dragons >= 1
              : dragons === 0
            : dragon
              ? dragons >= 2
              : sets.length - dragons >= 3
      const held = h._bingpai.z[t[1]]
      // 新しい対子を作る前に、刻子にできる対子を優先する。
      return (
        1 + 80 * (held === 2) + 32 * (held + remaining[t[1]] >= 3) + 12 * held + 5 * favored + useful(t)
      )
    })
  }
  if (p === 6) {
    const n = kinds(h)
    return findTile(
      w,
      (t) => (terminal(t) && (n === 13 || !h._bingpai[t[0]][t[1]]) ? 1 : 0),
      [20, 30, 40][stage],
    )
  }
  if (p === 7) {
    // カン済みの五が必要になるなど、実際に待てる牌がない場合でも
    // 同種牌の5枚目を探さず、指定した色の牌を引く。
    const winningOnly = stage === 2 && waits.size > 0 && M.Util.xiangting(h) === 0
    return findTile(w, (t) => {
      if (t[0] !== color) return 0
      return winningOnly ? useful(t) : 1 + stage * useful(t)
    })
  }
  return -1
}
