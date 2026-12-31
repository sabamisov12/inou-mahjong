import table from '../mahjong/table.cjs'
import M from '@kobalab/majiang-core'
import AI from '@kobalab/majiang-ai'
import { kind } from '../abilities/ridge.js'
import { chooseDiscard } from './profiles.js'
import { pursueOrphans, normalize, safeChoices, futureChoices, forecast } from '../abilities/powers.js'
function family(p, t) {
  return p === 5 && t[0] === 'z'
}
// 局ごとに卓の状態、席順、見える情報が変わるため、参照は都度取得する。
export function makeRival(context) {
  return class Rival extends AI {
    goal() {
      const { cpu, enabled, game, b } = context()
      const id = this._id,
        p = cpu?.[id]
      if (!enabled || this.shoupai.lizhi) return -1
      if (
        p === 6 &&
        pursueOrphans(
          this.shoupai,
          b.shoupai.some((h, l) => b.player_id[l] !== id && h.lizhi),
          game.chosen[id] === 6,
          !!game.chain[id],
          b.shan.paishu,
        )
      )
        return 6

      if (p === 5) return p
      return -1
    }
    select_fulou(d, info) {
      const { b } = context()
      const goal = this.goal()
      if (goal === 6) return
      if (goal === 5) {
        const useful = +d.p[1] >= 5 || +d.p[1] === this._menfeng + 1 || +d.p[1] === b.zhuangfeng + 1
        if (
          family(goal, d.p.slice(0, 2)) &&
          (useful || !this.shoupai.menqian) &&
          M.Util.xiangting(this.shoupai) > 0
        ) {
          const dir = table.dirs[(table.size + this.model.lunban - this._menfeng) % table.size]
          const pon = this.get_peng_mianzi(this.shoupai, d.p.slice(0, 2) + dir)
          if (pon?.length) return pon[0]
        }
      }
      return super.select_fulou(d, info)
    }
    select_pingju() {
      return this.goal() === 6 ? false : super.select_pingju()
    }
    select_gang(info) {
      const { game } = context()
      if (this.goal() === 6) return
      const key = game.ridge[this._id]?.key
      if (key) {
        const m = this.get_gang_mianzi(this.shoupai)?.find((m) => kind(m) === key)
        if (m) return m
      }
      return super.select_gang(info)
    }
    select_dapai() {
      const { game, b, profiles } = context()
      const goal = this.goal()
      if (game.chain[this._id]?.prepare) {
        const options = this.get_dapai(this.shoupai).filter(
          (p) => normalize(p.slice(0, 2)) !== game.chain[this._id].prepare,
        )
        if (options.length)
          return options
            .map((p) => ({ p, n: M.Util.xiangting(this.shoupai.clone().dapai(p)) }))
            .sort((a, b) => a.n - b.n)[0].p
      }
      if (goal >= 0) {
        const h = this.shoupai,
          legal = this.get_dapai(h)
        if (legal.length > 1) {
          const key = (p) => normalize(p.slice(0, 2))
          if (goal === 6) {
            const middle = legal.filter((p) => !/^(z.|.[19])$/.test(key(p)))
            if (middle.length) return middle[0]
            const dup = legal.filter((p) => h._bingpai[p[0]][+p[1] || 5] >= 2)
            if (dup.length) return dup.sort((a, b) => h._bingpai[b[0]][b[1]] - h._bingpai[a[0]][a[1]])[0]
          } else if (game.chain[this._id]) {
            const options = legal.map((p) => ({ p, n: M.Util.xiangting(h.clone().dapai(p)) }))
            const min = Math.min(...options.map((v) => v.n))
            // 字牌の対子を残しつつ、孤立した字牌より聴牌や手の進みを優先する。
            const best = options.filter((o) => o.n === min)
            const weight = ({ p }) => {
              const t = key(p)
              if (t[0] !== 'z') return 1
              const n = h._bingpai.z[t[1]]
              return n === 1 ? 2 : n === 4 ? 1 : 3
            }
            best.sort((a, b) => weight(a) - weight(b))
            if (min === 0 || weight(best[0]) < 3) return best[0].p
            const keep = options.filter(
              (v) => !family(goal, key(v.p)) && v.n <= min + (min === 0 ? 0 : 1),
            )
            if (keep.length && legal.some((p) => family(goal, key(p))))
              return keep.sort((a, b) => a.n - b.n || Number(a.p[1] === '0') - Number(b.p[1] === '0'))[0]
                .p
          }
        }
      }
      const info = [],
        best = super.select_dapai(info)
      return chooseDiscard(
        this,
        profiles[this._id - 1],
        this.get_dapai(this.shoupai),
        best,
        info,
        b.shan.baopai,
      )
    }
    get_dapai(h) {
      const { vision, b } = context()
      const legal = super.get_dapai(h)
      if (!vision[this._id] || h !== this.shoupai || !legal?.length) return legal
      const safe = safeChoices(
        legal,
        b.shoupai.filter((h, l) => l !== this._menfeng && h.lizhi),
      )
      return futureChoices(h, safe, forecast(b, this._menfeng))
    }
  }
}
