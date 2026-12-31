import M from '@kobalab/majiang-core'
import { kinds, pursueOrphans } from '../abilities/powers.js'
import { triplets } from '../abilities/ridge.js'

// 判断材料は手牌、公開情報、残り枚数、席ごとに一度決めた方針に限る。
// 山の中身を調べるのは発動が確定してから。
const firstTurn = [1, 3, 1, 6, 6, 3, 2, 4]
const pace = [-1, 0, 2, 1, 0]
export function shouldActivate(power, h, { turn, style, plan, left, threat, used }) {
  switch (power) {
    case 0:
      return true
    case 1:
      if (used) return true
      break
    case 2:
      return M.Util.xiangting(h) !== 1 || left <= 8 || plan === 0
    case 4:
      return triplets(h).size >= 2 || turn >= 9 || left <= 28 || threat
    case 6:
      return (turn >= 2 + plan || kinds(h) >= 9) && pursueOrphans(h, threat, false, false, left)
  }
  return turn >= Math.max(2, firstTurn[power] + pace[style] + plan) || threat || left <= 16
}
