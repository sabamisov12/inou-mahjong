// 演出は手番の進行やゲームの乱数列に影響させない。
const $ = (s) => document.querySelector(s)
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const tones = ['#b5f1ff', '#d2abff', '#67f4df', '#ff7568', '#ffcd58', '#ffa07a', '#dda7ff', '#8cf7a5']
const marks = '閃星海月嶺龍極染'
const midpoint = (el) => {
  if (!el) return
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }
}
let selected
export function rememberTile(el) {
  selected = midpoint(el)
}
export function discardOrigin(id) {
  const source =
    (!id && selected) || midpoint($(`.s${id} .cards${id ? '' : ' .draw'}`)) || midpoint($('.s0 .cards'))
  selected = null
  return source
}
export function landTile(id, source, fast) {
  if (!source || still()) return
  const span = $(`.s${id} .river span:last-child`),
    face = span?.querySelector('em')
  if (!face?.animate) return
  const end = midpoint(face),
    scale = $('#table').getBoundingClientRect().width / 1000
  if (!scale) return
  const reach = span.classList.contains('reach')
  const dx = (source.x - end.x) / scale,
    dy = (source.y - end.y) / scale
  // 席の向きと立直宣言牌の横向きの回転を打ち消す。
  const x = [dx, -dy, -dx, dy][id],
    y = [dy, dx, -dy, -dx][id]
  const pose = (u, v, z, a) =>
    `translate(${reach ? v / 0.77 : u}px,${reach ? -u / 0.77 : v}px) rotate(${a - (reach ? 90 : 0)}deg) scale(${z / (reach ? 0.77 : 1)})`
  if (!fast || !id) {
    const size = !id && source.w < scale * 70 ? source.w / scale / 26 : 1.15
    face.animate(
      [
        { transform: pose(x, y, size, 0), offset: 0 },
        {
          transform: pose(x * 0.53, y * 0.55, size * 1.08, -7),
          filter: 'drop-shadow(0 10px 6px #001823aa)',
          offset: 0.42,
        },
        { transform: pose(x * 0.08, y * 0.08, 1.12, reach ? 75 : 3), offset: 0.78 },
        { transform: 'none', offset: 1 },
      ],
      { duration: 165, easing: 'cubic-bezier(.22,.62,.5,1)' },
    )
  }
  span.classList.add('landed')
  if (fast && id) span.style.setProperty('--impact', '0ms')
}
function particles(n) {
  return Array.from(
    { length: n },
    (_, i) =>
      `<i style="--a:${(360 * i) / n}deg;--r:${42 + ((i * 37) % 84)}px;--delay:${(i * 43) % 180}ms"></i>`,
  ).join('')
}
function banner(id, title, name, tone, fast) {
  const table = $('section')
  table.querySelector('.event-ribbon')?.remove()
  if (still()) return
  const node = document.createElement('div')
  node.className = 'event-ribbon'
  node.setAttribute('aria-hidden', 'true')
  node.style.setProperty('--tone', tone)
  node.innerHTML = `<small>${name}</small><b>${title}</b>`
  table.append(node)
  node.animate(
    [
      { opacity: 0, transform: 'scaleX(.42)' },
      { opacity: 1, transform: 'scaleX(1)', offset: 0.18 },
      { opacity: 1, offset: 0.72 },
      { opacity: 0, transform: 'translateY(-12px)' },
    ],
    { duration: fast ? 520 : 850 },
  ).onfinish = () => node.remove()
}
export function callout(id, title, name, fast) {
  banner(id, title, name, '#ffcd82', fast)
}
export function cast(event, title, fast) {
  const { id, power, name } = event,
    tone = event.step === 4 ? '#ffe28d' : event.step >= 2 ? '#8af9ff' : tones[power]
  const box = $('#effects')
  if (!box.open || !box.querySelector('article') || box.querySelector('.log')) {
    banner(
      id,
      (event.awaken ? (event.stage === 2 ? '極致・' : '覚醒・') : '') +
        title +
        (event.miss ? '・空振り' : ''),
      name,
      tone,
      fast,
    )
    return
  }
  const article = box.querySelector('article')
  article.classList.add('casting')
  article.style.setProperty('--tone', tone)
  if (event.awaken && power === 4) {
    const last = event.step === 4
    article.classList.add('ascend')
    article.insertAdjacentHTML(
      'afterbegin',
      `<div class="peaks" aria-hidden="true">
   <svg viewBox="0 0 420 154" preserveAspectRatio="none">
   <path d="M0 90L40 53 76 80 141 33 195 78 258 38 310 86 350 52 420 102V154H0Z" opacity=".17"/>
   <path d="M0 121L78 70 106 94 162 47 206 101 263 58 304 88 365 76 420 114V154H0Z" opacity=".32"/>
   <path d="M0 154V137L93 91 123 111 210 17 275 91 320 73 420 131V154Z" fill="#071727" stroke="currentColor"/>
   <path d="M170 61L210 17 243 55 220 45 217 54 203 39 195 52 192 48Z"/>
   <path d="M0 150L70 112 104 134 211 88 260 127 309 93 420 147V154H0Z" opacity=".22"/>
   </svg><div class="sparks">${particles(32)}</div>
   <strong>${last ? '極 致' : '覚 醒'}</strong></div>`,
    )
    article
      .querySelector('h2')
      .insertAdjacentHTML(
        'afterend',
        '<span class="reading">' + (last ? 'しれいほうしん' : 'りんしゃんかいてん') + '</span>',
      )
    cascade(article.querySelectorAll('.changes em'))
    return
  }
  const icon = marks[power]
  article.insertAdjacentHTML(
    'afterbegin',
    `<div class="sigil" aria-hidden="true"><div class="aura"></div><div class="sparks">${particles(20)}</div><b>${icon}</b></div>`,
  )
  cascade(article.querySelectorAll('.changes em'))
}
function cascade(tiles) {
  if (still()) return
  tiles.forEach((el, i) =>
    el.animate?.(
      [
        { opacity: 0.2, transform: 'translateY(-10px) rotate(-6deg)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 220, delay: 80 + 26 * i, fill: 'backwards' },
    ),
  )
}
export function victory(dialog, tsumo) {
  const hero = dialog.querySelector('.victory')
  hero.style.setProperty('--tone', tsumo ? '#7affdc' : '#ffad70')
  hero.insertAdjacentHTML(
    'afterbegin',
    `<div class="aura"></div><div class="sparks" aria-hidden="true">${particles(36)}</div>`,
  )
  cascade(dialog.querySelectorAll('.win em'))
}
