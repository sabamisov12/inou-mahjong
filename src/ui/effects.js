import { cpuPowers, playerPowers } from '../abilities/catalog.js'
import { tile } from '../mahjong/tiles.js'

const events = []
let enabled = false
try {
  enabled = localStorage.getItem('ino.showEffects') === 'on'
} catch {}
export function describeEffect(e) {
  const { power: p, stage, remaining, miss, step } = e
  if (e.block)
    return miss
      ? '入れ替えられる牌がなく、妨害は失敗しました。'
      : '立直者の和了ツモを1回回避させました。'
  if (e.sea) {
    if (miss) return '待ち牌が山に残っておらず、仕込めませんでした。'
    if (e.selfSea) return '自分の最後の通常ツモが海底です。そこに待ち牌を確保しました。'
    if (e.personal)
      return e.bottom
        ? '自分の最後の通常ツモと海底の両方に待ち牌を確保しました。'
        : '残る待ち牌は1枚。自分の最後の通常ツモに確保しました。'
    return '海底に待ち牌を確保しました。他家がその牌を切れば河底ロンのチャンスです。'
  }
  if (e.prepare) return '嶺上牌で対子を刻子にしました。刻子を残すと次の通常ツモで4枚目を狙います。'
  if (e.resume)
    return miss
      ? '4枚目を引き寄せられず、カンの連鎖が終了しました。'
      : '4枚目を引きました。この牌でカンすると連鎖が続きます。'
  if (e.fallback) return '4枚目がないため、先頭20枚から有効牌を引きました。連鎖は終了です。'
  if (e.pair)
    return miss
      ? '対子の3枚目が残っていませんでした。'
      : '対子から刻子を作りました。次の通常ツモで4枚目を狙います。'
  if (step)
    return (
      '第' +
      step +
      '槓。' +
      (e.winning
        ? '和了形が完成しました。'
        : e.link
          ? '次のカンを狙えます。'
          : miss
            ? '通常の嶺上牌を引きました。'
            : '有効牌を引きました。')
    )
  if (e.upgrade && p !== 3) return '条件を満たし、継続効果が進化しました。'
  const suffix = remaining && p !== 2 ? ' 残り' + remaining + '巡。' : ''
  if (miss) return '対象が見つからず通常ツモになりました。' + suffix
  return (
    [
      '立直後の初ツモで和了牌を引きました。',
      '候補から1枚選びました。' +
        (e.times < 2 || (stage === 2 && e.times === 2)
          ? '次は先頭' + [5, 10, 15][stage] + '枚から選べます。'
          : ''),
      '聴牌に近づく有効牌を引きました。',
      [
        '次の通常ツモを予測します。',
        '立直者を透視し、和了ツモを1回まで妨害します。',
        '立直者全員を透視し、各人につき累計2回まで和了ツモを妨害します。',
      ][stage],
      '4枚目を引きました。この牌でカンすると嶺上牌にも効果が続きます。',
      '字牌を引き寄せました。',
      '国士無双の必要牌を引きました。',
      '指定色の牌を引きました。',
    ][p] + suffix
  )
}
export function recordEffect(event, game, notify = true) {
  const { id, power, name, round, follow, incoming = [] } = event
  const title = event.title || (id ? cpuPowers : playerPowers)[power][1]
  const result =
    (event.awaken ? (event.stage === 2 ? '　極致' : '　覚醒') : follow ? '　追加効果' : '　発動') +
    (event.miss ? '・空振り' : '')
  const subtitle = round + '　' + name + result
  const row = (label, tiles) =>
    tiles.length
      ? `<div class="changes"><span>${label}</span><div>${tiles.map(tile).join('')}</div></div>`
      : ''
  // 他家の異能は公開情報だけを履歴に保存する。
  const changes = id ? '' : row('ツモ牌', incoming)
  const entry = `<article><small>${subtitle}</small><h2>${title}</h2><p>${describeEffect(event)}</p>${changes}</article>`
  events.unshift(entry)
  if (notify && (enabled || (event.awaken && power === 4)) && !document.querySelector('#effects')?.open)
    openEffects(game, false)
  return name + '　' + title + result
}
export function openEffects(game, history = true) {
  const box = document.querySelector('#effects')
  if (!box || !box.showModal) return
  box.innerHTML =
    (history
      ? '<h2>能力履歴</h2><div class="log">' +
        (events.join('') || '<p>まだ発動した能力はありません。</p>') +
        '</div>'
      : events[0]) +
    '<label><input type="checkbox" ' +
    (enabled ? 'checked' : '') +
    '> 発動時にポップアップを表示</label><button class="gold">' +
    (history ? '閉じる' : '対局に戻る') +
    '</button>'
  const checkbox = box.querySelector('input')
  checkbox.onchange = () => {
    enabled = checkbox.checked
    try {
      localStorage.setItem('ino.showEffects', enabled ? 'on' : 'off')
    } catch {}
  }
  box.querySelector('button').onclick = () => box.close()
  box.onclose = () => {
    if (game?.waitingForEffect && !box.open) {
      game.waitingForEffect = false
      game.next()
    }
  }
  box.showModal()
  box.querySelector('button').focus({ preventScroll: true })
}
