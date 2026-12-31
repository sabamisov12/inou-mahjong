import M from '@kobalab/majiang-core'
import { tile, list } from '../mahjong/tiles.js'
import { normalize } from '../abilities/powers.js'

const key = (p) => normalize(p.slice(0, 2))
export function visibleCounts(board, seat, vision, peek) {
  const seen = {}
  const add = (p) => {
    const k = key(p)
    seen[k] = (seen[k] || 0) + 1
  }
  board.shan.baopai.forEach(add)
  for (let i = 0; i < board.shoupai.length; i++) {
    const h = board.shoupai[i]
    if (i === seat || (vision && h.lizhi)) list(h.toString().split(',')[0]).forEach(add)
    h._fulou.flatMap(list).forEach(add)
    // 鳴かれた捨て牌は副露の中ですでに数えている。
    board.he[i]._pai.filter((p) => !/[+=-]$/.test(p)).forEach(add)
  }
  if (vision && peek) add(peek)
  return seen
}
export function tenpaiGuide(player, board, legal, vision, peek, riichi) {
  const h = player.shoupai,
    seat = player._menfeng
  if (!h || M.Util.xiangting(h) > 0) return []
  const seen = visibleCounts(board, seat, vision, peek)
  const choices = []
  function add(hand, code, active) {
    if (M.Util.xiangting(hand) !== 0) return
    const waits = M.Util.tingpai(hand)
    if (!waits.length) return
    const furiten =
      waits.some((p) => board.he[seat].find(p) || (code && key(code) === p)) ||
      // 立直後にロンを見逃すと局の終了までフリテンが続く。
      ((!h._zimo || h.lizhi) && player._neng_rong === false)
    const tiles = waits.map((p) => {
      const count = Math.max(0, 4 - (seen[p] || 0))
      const yaku =
        riichi ||
        hand.lizhi ||
        M.Game.allow_hule(player._rule, hand, p + '+', board.zhuangfeng, seat, false, true)
      return { p, count, yaku }
    })
    choices.push({ code, active, tiles, furiten, total: tiles.reduce((s, t) => s + t.count, 0) })
  }
  if (!h._zimo) add(h, null, true)
  else {
    if (h._zimo.length === 2 && !riichi) add(h.clone().dapai(h._zimo + '_'), null, true)
    const shown = new Set()
    for (const code of legal) {
      const p = code.slice(0, 2)
      if (shown.has(p)) continue
      shown.add(p)
      add(h.clone().dapai(code), code, false)
    }
  }
  return choices.sort((a, b) => Number(b.active) - Number(a.active) || b.total - a.total)
}
export function guideHTML(rows) {
  if (!rows.length) return ''
  const options = rows.filter((r) => r.code)
  const current = rows.find((r) => r.active)
  const render = (r) => `<div class="waitline" ${r.code ? 'data-cut="' + r.code.slice(0, 2) + '"' : ''}>
 <div class="cut">${r.code ? tile(r.code) + ' 切り' : '聴牌中'}</div>
 <div class="waits">${r.tiles.map((t) => `<span class="${t.count ? '' : 'empty'}">${tile(t.p)}<b>×${t.count}</b>${t.yaku ? '' : '<sup>※</sup>'}</span>`).join('')}</div>
 <div class="count">${r.total} 枚${r.furiten ? '<small>フリテン</small>' : ''}</div></div>`
  return `<div class="waithead">待ち牌ガイド<small>見えていない枚数</small></div>
 ${current ? render(current) : ''}
 ${options.length ? '<div class="waithead sub">切ると聴牌　' + options.length + '候補</div>' + options.map(render).join('') : ''}
 ${rows.some((r) => r.tiles.some((t) => !t.yaku)) ? '<small>※ 通常のロンには役が必要です</small>' : ''}
 ${rows.some((r) => r.furiten) ? '<small>フリテン中はロン不可</small>' : ''}`
}

// 選択した打牌候補だけを評価し、見えていない山の中身は参照しない。
export function discardHint(player, board, code, rows, vision, peek, all = false) {
  const row = rows.find((r) => r.code?.slice(0, 2) === code.slice(0, 2))
  if (row) return row
  const after = player.shoupai.clone().dapai(code)
  const distance = M.Util.xiangting(after)
  if (!all && distance !== 1) return null
  const seen = visibleCounts(board, player._menfeng, vision, peek)
  const predicted = vision && peek ? key(peek) : null
  const candidates = M.Util.tingpai(after)
  const tiles = []
  let samples = candidates.length <= 4 ? 4 : 1
  for (const p of candidates) {
    const count = Math.max(0, 4 - (seen[p] || 0))
    const candidate = { p, count }
    if (distance === 1) {
      // 次のツモで向聴数が0でも、自分のポンやカンを含めると5枚目が必要な場合がある。
      // 実際に待てる形になる候補だけを表示する。
      const sample = samples > 0 && (count > 0 || p === predicted)
      const route = tenpaiRoute(after, p, code, board.he[player._menfeng], seen, predicted, sample)
      if (!route) continue
      if (sample) {
        candidate.route = route
        samples--
      }
    }
    tiles.push(candidate)
  }
  return tiles.length ? { advance: true, distance, tiles } : null
}

function tenpaiRoute(after, draw, code, river, seen, predicted, compareRoutes) {
  const drawn = after.clone().zimo(draw)
  let best,
    top = -Infinity
  for (const cut of drawn.get_dapai()) {
    const ready = drawn.clone().dapai(cut)
    if (M.Util.xiangting(ready) !== 0) continue
    const waits = M.Util.tingpai(ready)
    if (!waits.length) continue
    const furiten = waits.some((p) => river.find(p) || p === key(code) || p === key(cut))
    const route = { cut: cut.slice(0, 2), waits, furiten }
    if (!compareRoutes) return route
    const score =
      waits.reduce(
        (n, p) => n + Math.max(0, 4 - (seen[p] || 0) - Number(p === draw && p !== predicted)),
        0,
      ) -
      (furiten ? 50 : 0) +
      (cut[1] === '0' ? 0 : 0.1)
    if (score > top) {
      best = route
      top = score
    }
  }
  return best
}
