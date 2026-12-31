// 1ページで1卓を扱い、対局の開始から終了まで人数を固定する。
module.exports = {
  size: 4,
  position(id) {
    return this.sanma && id === 2 ? 3 : id
  },
  get sanma() {
    return this.size === 3
  },
  get draws() {
    return this.sanma ? 55 : 70
  },
  get initial() {
    return this.sanma ? 35000 : 25000
  },
  get target() {
    return this.sanma ? 40000 : 30000
  },
  get dirs() {
    return this.sanma ? '_+-' : '_+=-'
  },
  get callers() {
    return this.sanma ? '_-+' : '_-=+'
  },
  // 手牌の枚数には副露と暗槓が含まれない。
  // 赤五と通常の五は合わせて4枚まで。
  meldCounts(melds) {
    if (!melds.length) return null
    const counts = {}
    for (const meld of melds) {
      for (const digit of meld.match(/\d/g)) {
        const key = meld[0] + (digit === '0' ? '5' : digit)
        counts[key] = (counts[key] || 0) + 1
      }
    }
    return counts
  },
  has(s, n) {
    return !this.sanma || s !== 'm' || n === 1 || n === 9
  },
}
