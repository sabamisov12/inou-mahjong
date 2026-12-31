import M from '@kobalab/majiang-core'
import { list, tile } from '../mahjong/tiles.js'
export function winHTML(r, name, counted) {
  const h = M.Shoupai.fromString(r.shoupai)
  const tsumo = r.baojia == null
  const value = r.damanguan
    ? r.damanguan > 1
      ? r.damanguan + '倍役満'
      : '役満'
    : (r.fu ? r.fu + '符 ' : '') + r.fanshu + '翻' + (r.fanshu >= 13 && counted ? ' 数え役満' : '')
  const lines = r.hupai
    .map(
      (y) =>
        y.name +
        (typeof y.fanshu === 'number' ? ' ' + y.fanshu + '翻' : y.fanshu === '**' ? ' 2倍' : ''),
    )
    .join(' ・ ')
  return `<div class="victory"><small>${name}</small><h2>${tsumo ? 'ツモ' : 'ロン'}</h2><strong>${r.defen.toLocaleString('ja-JP')} 点</strong></div><div class="win">${[...list(h.toString().split(',')[0]), ...h._fulou.flatMap(list)].map(tile).join('')}</div><p>${lines}<br><b>${value}</b></p>`
}
export function standingsHTML(r, names) {
  return (
    '<h2>対局終了</h2>' +
    r.rank
      .map((rank, i) => ({ rank, name: names[i], score: r.defen[i] }))
      .sort((a, b) => a.rank - b.rank)
      .map(({ rank, name, score }) => `<p>${rank} 位　${name}　${score} 点</p>`)
      .join('')
  )
}
