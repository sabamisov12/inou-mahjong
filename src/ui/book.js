import table from '../mahjong/table.cjs'
import { details, titles, ranks, method } from '../abilities/catalog.js'
import { tile, list } from '../mahjong/tiles.js'
import { defaults, preset, saveRules } from '../mahjong/rules.js'

const faces = (s) => list(s).map(tile).join('')
const strip = (s) => '<span class="strip">' + faces(s) + '</span>'
const group = (title, body) => '<details><summary>' + title + '</summary>' + body + '</details>'
const pick = (items, selected, name) =>
  '<div class="choices">' +
  items
    .map(
      (s, i) =>
        '<button data-' +
        name +
        '="' +
        i +
        '" aria-pressed="' +
        (i === selected) +
        '">' +
        s +
        '</button>',
    )
    .join('') +
  '</div>'
function intro() {
  const call = table.sanma ? '三麻ではチーはできません。' : '左の人の捨て牌で連番を作るのがチーです。'
  return `<div class="lesson"><b>01　基本の形を作る</b>
 <div class="sets">${['p123', 's456', 'z555', 'p345', 'z11'].map((s, i) => '<div>' + strip(s) + '<small>' + (i === 4 ? 'ペア' : '1組') + '</small></div>').join('')}</div>
 同じ牌3枚か同じ色の連番で4組、ペアを1つ。さらに役が必要です。この例は白3枚で1翻です。</div>
 <div class="lesson"><b>02　切る牌を2回タップ</b>
 <div class="drill">${strip('p35')}<button id="practice" aria-label="9筒を選ぶ">${tile('p9')}</button><span>→</span><div id="answer"></div></div>
 <div id="feedback" aria-live="polite">練習用の9筒を押してみましょう。ほかの3組とペアは完成済みです。</div></div>
 <div class="lesson"><b>03　対局前に選んだ異能を予約</b>
 <div class="flow"><span>異能を押す</span>→<span>打牌</span>→<span>次のツモで発動</span></div>
 他家の手番にも予約できます。同じ異能をもう一度押すと解除。発動前に毎回止めたいときは自動ツモをOFFにします。</div>
 ${group('待ち牌ガイドの読み方', '<p>「待ち」は和了の形が完成する牌。「聴牌に進む牌」は、引いてもう1枚切ると聴牌できる牌です。×2なら、まだ見えていない牌が2枚。他家の手牌や王牌にも含まれます。</p><p>自分の捨て牌に待ちが1種類でもあればフリテン。どの待ちでもロンできませんが、ツモは可能です。</p>')}
 ${group('鳴き・リーチ・和了', '<p>' + call + '誰かの捨て牌で同じ牌を3枚にするのがポン。4枚ならカンです。</p><p>鳴かずにあと1枚になったら、1,000点を出してリーチできます。自分で引けばツモ、他家が切ればロンを押します。</p>')}
 <p><a href="notices.txt" target="_blank">牌素材・麻雀エンジンのライセンス</a></p>`
}
function skills(powers) {
  return (
    '<p>対局前に1種類を選び、毎局リセット。上位条件からの発動も可能です。対象がなければ空振りになり、回数は消費します。</p>' +
    powers
      .map(([, name], i) =>
        group(
          name + '<small>' + method[i] + '</small>',
          details[i]
            .map((text, j) => '<p><b>' + ranks[j] + '　' + titles[i][j] + '</b><br>' + text + '。</p>')
            .join(''),
        ),
      )
      .join('') +
    '<p>海月は発動後、自分の通常ツモ前に条件を満たすと自動で進化します。ツモ順は変わりません。自分の最終ツモが海底なら1枚だけ仕込みます。残り1枚は入れ替えられません。鳴きやカン、別の異能で仕込みが外れる場合があります。</p><p>「CPU告知」をOFFにすると、CPUの発動演出・音・ポップアップ・使用状態を隠します。能力履歴は手動で確認できます。</p>'
  )
}
function yaku(r, filter) {
  const dbl = r.stack && r.double ? '2倍役満' : '役満'
  const rows = [
    ['立直', '1', '門前で聴牌し、1,000点を出して宣言'],
    ['一発', '1', '立直から1巡以内、途中に鳴きやカンなし', '', r.ippatsu],
    ['門前清自摸和', '1', '門前で自分のツモ牌で和了'],
    ['断幺九', r.open ? '1/1' : '1', '2〜8の数牌だけ', 's345'],
    ['平和', '1', '4順子、役牌以外のペア、両面待ち', 'p45'],
    ['一盃口', '1', '同じ色の同じ順子が2組', 'p234234'],
    ['役牌', '1/1', '白・發・中・自風・場風の刻子か槓子。各1翻、連風牌は2翻', 'z777'],
    ['嶺上開花', '1/1', 'カンで引いた嶺上牌でツモ'],
    ['槍槓', '1/1', '他家が加槓する牌でロン'],
    ['海底摸月', '1/1', '最後の通常ツモで和了'],
    ['河底撈魚', '1/1', '最後の捨て牌でロン'],
    ['ダブル立直', '2', '鳴きやカンが入る前の第一打で立直'],
    ['七対子', '2', '異なる7種類のペア。25符固定', 'p2277z66'],
    ['対々和', '2/2', '4組すべて刻子か槓子', 'p333s888'],
    ['三暗刻', '2/2', '自分で揃えた刻子か槓子を3組'],
    ['三槓子', '2/2', '自分が3回カン'],
    ['三色同刻', '2/2', '3色で同じ数字の刻子か槓子', 'm111p111s111'],
    ['三色同順', '2/1', '3色で同じ並びの順子', 'm123p123s123'],
    ['一気通貫', '2/1', '同じ色で123・456・789', 's123456789'],
    ['混全帯幺九', '2/1', '全組とペアに一九字牌。順子・字牌あり', 'p123z55'],
    ['混老頭', '2/2', '一九字牌だけ', 'm111z777'],
    ['小三元', '2/2', '三元牌の2種を刻子か槓子、残りをペア', 'z55566677'],
    ['混一色', '3/2', '1色の数牌と字牌', 'p123z666'],
    ['純全帯幺九', '3/2', '全組とペアに1か9。順子あり', 's789p11'],
    ['二盃口', '3', '一盃口が2組', 's123123 p456456'],
    ['清一色', '6/5', '1色の数牌だけ', 'p234456'],
    ['天和', '役満', '親が最初の配牌で和了する'],
    ['地和', '役満', '子が鳴きやカンのない最初のツモで和了'],
    ['国士無双', '役満', '一九字牌13種と、そのうち1種をもう1枚'],
    ['四暗刻', '役満', '自分で揃えた刻子か槓子を4組'],
    ['九蓮宝燈', '役満', '同色の1112345678999に同色1枚'],
    ['大三元', '役満/役満', '白・發・中をすべて刻子か槓子に', 'z555666777'],
    ['小四喜', '役満/役満', '風牌3種を刻子か槓子、残りをペア'],
    ['字一色', '役満/役満', '字牌だけ', 'z1234567'],
    ['緑一色', '役満/役満', '索子の23468と發だけで構成', 's23468z6'],
    ['清老頭', '役満/役満', '1と9だけ', 'm111s999'],
    ['四槓子', '役満/役満', '自分が4回カンして和了'],
    ['国士無双十三面', dbl, '国士無双の13種類すべてが待ち'],
    ['四暗刻単騎', dbl, '四暗刻のペア待ち'],
    ['純正九蓮宝燈', dbl, '九蓮宝燈の9面待ち'],
    ['大四喜', dbl + '/' + dbl, '風牌4種をすべて刻子か槓子に', 'z1234'],
  ]
  const shown = rows.filter(
    ([name, v, , , on]) =>
      (!table.sanma || name !== '三色同順') &&
      on !== false &&
      (!filter || (filter === 1 ? v.includes('/') : v.includes('役満'))),
  )
  return (
    pick(['すべて', '鳴いても可', '役満'], filter, 'filter') +
    '<p>各役の数字は翻数。牌の図は形の例です。ドラだけでは和了できません。</p><table><thead><tr><th>役と条件</th><th>門前</th><th>鳴き</th></tr></thead><tbody>' +
    shown
      .map(([n, v, d, s]) => {
        const [a, b] = v.split('/')
        return (
          '<tr><td><b>' +
          n +
          '</b><small>' +
          d +
          '</small>' +
          (s ? s.split(' ').map(strip).join(' ') : '') +
          '</td><td>' +
          a +
          '</td><td>' +
          (b || '—') +
          '</td></tr>'
        )
      })
      .join('') +
    '</tbody></table><p>流し満貫は流局時の特別扱い。捨て牌がすべて一九字牌で、1枚も鳴かれていないと成立します。</p>'
  )
}
export function points(base, dealer, tsumo) {
  const pay = (k) => (Math.ceil((base * k) / 100) * 100).toLocaleString('ja-JP')
  return tsumo ? (dealer ? pay(2) : pay(1) + ' / ' + pay(2)) : pay(dealer ? 6 : 4)
}
function scores(r, type) {
  const dealer = type >= 2,
    tsumo = type % 2 === 1
  const value = (base) => points(base, dealer, tsumo)
  const rows = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110]
    .map(
      (fu) =>
        '<tr><td>' +
        fu +
        '符</td>' +
        [1, 2, 3, 4]
          .map((han) => {
            const raw = fu * 2 ** (han + 2)
            const invalid =
              (fu === 20 && (!tsumo || han < 2)) ||
              (fu === 25 && han < (tsumo ? 3 : 2)) ||
              (tsumo && fu === 110 && han === 1)
            return (
              '<td>' +
              (invalid ? '—' : value(Math.min(2000, r.round && raw === 1920 ? 2000 : raw))) +
              '</td>'
            )
          })
          .join('') +
        '</tr>',
    )
    .join('')
  const limits = [
    ['満貫', '5翻', 2000],
    ['跳満', '6〜7翻', 3000],
    ['倍満', '8〜10翻', 4000],
    ['三倍満', r.count ? '11〜12翻' : '11翻以上', 6000],
    ['役満', r.count ? '役満役・13翻以上' : '役満役', 8000],
  ]
  if (r.stack) limits.push(['二倍役満', r.double ? '複合・特定の役満' : '複合のみ', 16000])
  return (
    pick(['子ロン', '子ツモ', '親ロン', '親ツモ'], type, 'type') +
    '<p>' +
    (tsumo
      ? dealer
        ? table.sanma
          ? '子2人がそれぞれ支払う点数です。'
          : '子3人がそれぞれ支払う点数です。'
        : '子1人あたり / 親の支払額です。'
      : '放銃した1人が支払う点数です。') +
    ' 本場・供託・責任払いを除きます。</p><div class="chart"><table><thead><tr><th>符</th><th>1翻</th><th>2翻</th><th>3翻</th><th>4翻</th></tr></thead><tbody>' +
    rows +
    '</tbody></table></div><table>' +
    limits
      .map(
        ([n, h, b]) => '<tr><td><b>' + n + '</b></td><td>' + h + '</td><td>' + value(b) + '</td></tr>',
      )
      .join('') +
    '</table><p>1本場ごとにロンは300点、ツモは各100点を加算。供託は1本1,000点です。</p>' +
    group(
      '翻と符の数え方',
      '<p>役の翻数にドラを加えます。例として立直1翻＋平和1翻＋ドラ1枚なら3翻。門前ロンなら30符で、子は3,900点です。</p><p>基本20符。門前ロンは＋10、ツモは＋2、役牌のペアは＋2（連風は＋4）、単騎・嵌張・辺張は＋2。刻子は2符、槓子は8符から始め、暗刻・暗槓なら2倍、一九字牌ならさらに2倍です。合計を10符単位に切り上げます。</p><p>平和ツモは20符、七対子は25符、鳴いて符のつかないロンは30符です。</p>',
    )
  )
}
function settings(r, locked) {
  const row = (key, name, note, disabled = false) =>
    '<label><span>' +
    name +
    '<small>' +
    note +
    '</small></span><input type="checkbox" data-key="' +
    key +
    '" ' +
    (r[key] && !disabled ? 'checked' : '') +
    (locked || disabled ? ' disabled' : '') +
    '></label>'
  return (
    '<p>' +
    (locked
      ? '対局中は確認のみ。次の対局の開始前に変更できます。'
      : '選ぶとすぐに反映されます。「ありあり」「なしなし」で変わるのは最初の2項目です。') +
    '</p><fieldset ' +
    (locked ? 'disabled' : '') +
    '>' +
    pick(['ありあり', 'なしなし'], r.open === r.late ? +!r.open : -1, 'preset') +
    row('open', '喰いタン', '鳴いても断幺九が成立') +
    row(
      'late',
      '後付け',
      'なしの場合、鳴いた手は全ての待ちで通常役が必要。2回目以降に鳴いた役牌だけでは和了不可。海底など偶然役だけの和了も不可（この卓の取り決め）。',
    ) +
    '<label>同時ロン<select data-key="ron">' +
    ['頭ハネ', 'ダブロン', 'トリロン']
      .slice(0, table.size - 1)
      .map(
        (v, i) =>
          '<option value="' +
          (i + 1) +
          '" ' +
          (Math.min(table.size - 1, r.ron) === i + 1 ? 'selected' : '') +
          '>' +
          v +
          '</option>',
      )
      .join('') +
    '</select></label><small>' +
    (table.sanma && r.ron > 1
      ? '2人まで和了'
      : ['', '放銃者からツモ順の近い1人だけ和了', '2人まで和了。3人なら途中流局', '3人まで和了'][
          r.ron
        ]) +
    '</small>' +
    row('red', '赤五', table.sanma ? '筒・索に各1枚。' : '萬・筒・索に各1枚。') +
    row('ippatsu', '一発', '立直後の1巡以内に1翻') +
    row('ura', '裏ドラ', '立直和了時の裏ドラ・カン裏') +
    row('stack', '役満の複合', 'オフなら役満はすべて1倍') +
    row('double', 'ダブル役満', '国士十三面・四暗刻単騎・純正九蓮・大四喜', !r.stack) +
    row('count', '数え役満', '13翻以上。オフなら三倍満まで') +
    row('round', '切り上げ満貫', '30符4翻・60符3翻を満貫に') +
    (table.sanma
      ? '<p>三麻は二萬〜八萬を除く108枚。萬子のドラは一萬と九萬が交互。チー・北抜きなし。北は客風牌。ツモは2人分の支払いのみ。東風は東三局、半荘は南三局まで。</p><p>あなたが起家。35,000点開始、'
      : '<p>あなたが起家。25,000点開始、') +
    '延長なし。東風・半荘は連荘あり。一局戦は流局でも終了します。</p><button data-default>初期設定に戻す</button></fieldset>'
  )
}
export function showBook(tab, r, locked, powers, onclose) {
  const box = document.querySelector('#book')
  let filter = 0,
    type = 0,
    step = 0
  box.innerHTML =
    '<div class="bookTop"><div><b>麻雀手帖</b><small></small></div><button id="closeBook">閉じる</button></div><nav></nav><div class="paper" tabindex="0"></div>'
  const paper = box.querySelector('.paper')
  function draw(keep = false) {
    const y = keep ? paper.scrollTop : 0
    box.querySelector('.bookTop small').textContent = preset(r) + '・' + (r.red ? '赤あり' : '赤なし')
    box.querySelector('nav').innerHTML = pick(['遊び方', '異能', '役一覧', '点数', 'ルール'], tab, 'tab')
    paper.innerHTML = [
      intro,
      () => skills(powers),
      () => yaku(r, filter),
      () => scores(r, type),
      () => settings(r, locked),
    ][tab]()
    paper.scrollTop = y
    step = 0
  }
  function update() {
    saveRules(r)
    draw(true)
  }
  box.onchange = (e) => {
    if (locked || !e.target.dataset.key) return
    const k = e.target.dataset.key
    r[k] = k === 'ron' ? Number(e.target.value) : e.target.checked
    update()
    paper.querySelector('[data-key="' + k + '"]').focus({ preventScroll: true })
  }
  box.onclick = (e) => {
    const btn = e.target.closest('button')
    if (!btn || btn.disabled) return
    const d = btn.dataset
    if (btn.id === 'closeBook') return box.close()
    if (btn.id === 'practice') {
      step = (step + 1) % 3
      btn.classList.toggle('raised', step === 1)
      btn.setAttribute('aria-label', ['9筒を選ぶ', '9筒を切る', '再練習'][step])
      btn.innerHTML = step === 2 ? '再練習' : tile('p9')
      paper.querySelector('#answer').innerHTML = step ? strip('p4') + ' 待ち' : '？'
      paper.querySelector('#feedback').textContent = [
        '9筒を選んでみましょう。',
        '9筒を切ると聴牌。3筒と5筒の間に4筒が入れば和了です。もう1回押すと確定。',
        '9筒を切りました。4筒待ちです。',
      ][step]
      return
    }
    if ('tab' in d) tab = +d.tab
    else if ('type' in d) type = +d.type
    else if ('filter' in d) filter = +d.filter
    else if (!locked && 'preset' in d) {
      r.open = r.late = d.preset === '0'
      return update()
    } else if (!locked && 'default' in d) {
      Object.assign(r, defaults)
      return update()
    } else return
    draw()
  }
  box.onclose = onclose
  draw()
  box.showModal()
}
