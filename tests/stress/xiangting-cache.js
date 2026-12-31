// 各色の面子分解は同じ構成につき1回だけ計算する。
// 面子、搭子、孤立牌の数をそれぞれ5ビットで表す。
const suits = new Array(1953125),
  honors = new Array(78125)
function decomposition(b, z) {
  if (!z) {
    const r = mianzi(b)
    const pack = (a) => a[0] + 32 * a[1] + 1024 * a[2]
    const x = pack(r.a),
      y = pack(r.b)
    return x === y ? [x] : [x, y]
  }
  let v = 0
  for (let i = 1; i <= 7; i++) v += b[i] >= 3 ? 1 : b[i] === 2 ? 32 : b[i] === 1 ? 1024 : 0
  return [v]
}
function lookup(b, z) {
  let k = 0
  for (let i = 1; i < b.length; i++) k = k * 5 + b[i]
  const memo = z ? honors : suits
  if (memo[k]) return memo[k]
  const base = decomposition(b, z),
    head = []
  let pairs = 0,
    distinct = 0,
    ends = 0,
    dup = 0
  for (let i = 1; i < b.length; i++) {
    if (b[i] > 0) {
      distinct++
      if (z || i === 1 || i === 9) {
        ends++
        if (b[i] >= 2) dup = 1
      }
    }
    if (b[i] < 2) continue
    pairs++
    b[i] -= 2
    for (const val of decomposition(b, z)) if (!head.includes(val)) head.push(val)
    b[i] += 2
  }
  return (memo[k] = { base, head, pairs, distinct, ends, dup })
}
function combine(a, b, c, d, f, head, min) {
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b.length; j++)
      for (let k = 0; k < c.length; k++)
        for (let l = 0; l < d.length; l++) {
          const v = a[i] + b[j] + c[k] + d[l] + f
          const x = _xiangting(v & 31, (v >> 5) & 31, v >> 10, head)
          if (x < min) min = x
        }
  return min
}
function xiangting(h) {
  const v = h._bingpai,
    f = h._fulou.length
  const a = lookup(v.m, false),
    b = lookup(v.p, false),
    c = lookup(v.s, false),
    d = lookup(v.z, true)
  let min = combine(a.base, b.base, c.base, d.base, f, false, 13)
  if (a.head.length) min = combine(a.head, b.base, c.base, d.base, f, true, min)
  if (b.head.length) min = combine(a.base, b.head, c.base, d.base, f, true, min)
  if (c.head.length) min = combine(a.base, b.base, c.head, d.base, f, true, min)
  if (d.head.length) min = combine(a.base, b.base, c.base, d.head, f, true, min)
  if (f) return min === -1 && h._zimo && h._zimo.length > 2 ? 0 : min
  const seven =
    13 -
    Math.min(7, a.pairs + b.pairs + c.pairs + d.pairs) -
    Math.min(7, a.distinct + b.distinct + c.distinct + d.distinct)
  const orphans = 13 - a.ends - b.ends - c.ends - d.ends - (a.dup | b.dup | c.dup | d.dup)
  return Math.min(min, seven, orphans)
}
