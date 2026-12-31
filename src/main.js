import table from './mahjong/table.cjs'
import { selectAbility } from './ui/selection.js'
import { cpuPowers, playerPowers } from './abilities/catalog.js'
import { loadRules, gameRules, preset } from './mahjong/rules.js'
import { showBook } from './ui/book.js'
import { triplets, ridgeRescue, beginRidge, drawRidge, kind } from './abilities/ridge.js'
import { initSound, sound } from './ui/audio.js'
import {
  normalize,
  suit,
  forecast,
  hasPair,
  starDepth,
  suitStage,
  growingStage,
  kinds,
  seaStage,
  prepareSea,
  findTile,
  locate,
  swap,
} from './abilities/powers.js'
import { titles, ranks, details, method } from './abilities/catalog.js'
import { shouldActivate } from './cpu/cpu-timing.js'
import { winHTML, standingsHTML } from './ui/results.js'
import { makeRival } from './cpu/rival.js'
import { rememberTile, discardOrigin, landTile, callout, cast, victory } from './ui/motion.js'
import M from '@kobalab/majiang-core'
import { recordEffect, openEffects } from './ui/effects.js'
import { tenpaiGuide, guideHTML, discardHint } from './ui/guide.js'
import AI from '@kobalab/majiang-ai'
import { tile, list, tileName } from './mahjong/tiles.js'
import { styles, levels, loadProfiles, drawProfiles, assign } from './cpu/profiles.js'

import { configureCPU } from './ui/cpu-settings.js'
try {
  if (localStorage.getItem('ino.seats') === '3') table.size = 3
} catch {}
const tableRules = loadRules()
const $ = (s) => document.querySelector(s),
  dialog = $('dialog'),
  winds = '東南西北',
  modes = ['一局', '東風', '半荘']
const names = ['あなた', 'CPU 01', 'CPU 02', 'CPU 03']
let profiles = loadProfiles()
function configure() {
  configureCPU(dialog, profiles, enabled, (next) => {
    profiles = next
    render()
  })
}
function switchTable(size) {
  if (started || size === table.size) return
  table.size = size
  profiles = loadProfiles()
  try {
    localStorage.setItem('ino.seats', String(size))
  } catch {}
  render()
}
let notifyCPU = true
try {
  notifyCPU = localStorage.getItem('ino.cpuNotify') !== 'off'
} catch {}
function toggleNotifications() {
  notifyCPU = !notifyCPU
  notice = ''
  document.querySelector('.event-ribbon')?.remove()
  try {
    localStorage.setItem('ino.cpuNotify', notifyCPU ? 'on' : 'off')
  } catch {}
  render()
}
let selected = null
let cpu = null,
  vision = []
let game,
  b,
  you,
  mode = 1,
  enabled = true,
  started = false,
  used,
  options,
  legal,
  riichi,
  notice = '',
  actions = [],
  fast = false
const btn = (label, fn, cls = '', off = false) =>
  `<button class="${cls}" data-i="${actions.push(fn) - 1}" ${off ? 'disabled' : ''}>${label}</button>`
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-i]')
  if (el && !el.disabled) actions[el.dataset.i]?.()
})
function popup(html, label, fn = () => {}) {
  dialog.oncancel = (e) => e.preventDefault()
  dialog.innerHTML = html + '<button class="gold">' + label + '</button>'
  dialog.querySelector('button').onclick = () => {
    dialog.close()
    fn()
  }
  dialog.showModal()
}
$('#history').onclick = () => openEffects(game)
$('#reset').onclick = () => {
  if (!started) return
  if (confirm('現在の対局を終了して設定に戻りますか？')) location.reload()
}
function manual(tab = 0) {
  showBook(tab, tableRules, started, playerPowers, () => {
    if (!started) render()
    if (game?.waitingForEffect) {
      game.waitingForEffect = false
      game.next()
    }
  })
}
$('#help').onclick = () => manual()
function resetChoice() {
  riichi = false
}
function hand(h) {
  return list(h.toString().split(',')[0])
}
let pending = null,
  reserve = null,
  pauseNext = false,
  autoDraw = true
try {
  autoDraw = localStorage.getItem('ino.autoDraw') !== 'off'
} catch {}
// 打牌時は予測だけを表示し、ツモの直前に実際の待ちを再確認する。
function seaReady(h) {
  return M.Util.xiangting(h) === 0 && (!!h._zimo || M.Util.tingpai(h).length > 0)
}
function allowed(id, p, h) {
  if (!enabled || p == null || !playerPowers[p] || game.chain[id]) return false
  if (game.lockedPower != null && id === 0 && p !== game.lockedPower) return false
  const s = game.state[id],
    left = b.shan.paishu
  if (!left) return false
  if (used[id]) return p === 1 && game.chosen[id] === 1 && !h.lizhi && used[id] < (s.stage === 2 ? 3 : 2)
  if (p === 0) return h.lizhi && !game.flashSeen.has(id)
  if (p === 2) {
    if (left > 32) return false
    const ready = seaReady(h)
    return ready ? !!seaStage(left, true) : !h.lizhi
  }
  if (h.lizhi) return false
  if (p === 4)
    return (
      left >= 2 &&
      game._n_gang.reduce((a, x) => a + x, 0) < 4 &&
      (triplets(h).size > 0 || (left >= 3 && hasPair(hand(h))))
    )
  if (p === 6) return !h._fulou.length
  return true
}
class Match extends M.Game {
  lockedPower = enabled ? selected : null
  next() {
    if ($('#effects')?.open || $('#book')?.open) {
      this._timeout_id = clearTimeout(this._timeout_id)
      this.waitingForEffect = true
      return
    }
    super.next()
  }
  qipai(...args) {
    this.ridge = []
    this.chain = []
    this.chosen = []
    this.turns = Array(table.size).fill(0)
    this.plans = []
    this.flashSeen = new Set()
    this.state = Array.from({ length: table.size }, () => ({
      stage: 0,
      streak: 0,
      reach: 0,
      blocked: new Map(),
    }))
    vision = Array(table.size).fill(false)
    used = Array(table.size).fill(0)
    pending = reserve = null
    pauseNext = false
    super.qipai(...args)
  }
  last() {
    if (!mode) {
      this._lianzhuang = false
      return this.jieju()
    }
    super.last()
  }
  report(id, stage, data = {}) {
    const s = this.state[id],
      power = this.chosen[id],
      old = s.stage
    s.stage = Math.max(stage, old)
    announce({
      id,
      power,
      stage: s.stage,
      title: titles[power][s.stage],
      awaken: s.stage > old,
      ...data,
    })
  }
  grow(id, h) {
    const p = this.chosen[id],
      s = this.state[id],
      job = this.chain[id]
    if (!job || ![5, 6].includes(p)) return
    const stage = growingStage(p, h, s.back)
    if (stage > s.stage) {
      if (p === 6) job.total = [3, 4, 6][stage]
      this.report(id, stage, { follow: true, upgrade: true })
    }
  }
  zimo() {
    const l = (b.lunban + 1) % table.size,
      id = b.player_id[l],
      h = b.shoupai[l],
      ctx = { l, id, h }
    const turn = ++this.turns[id]
    if (!enabled || this.chain[id]) return this.take(ctx)
    if (!this._sync && id === 0) return offer(ctx)
    const p = cpu?.[id]
    if (allowed(id, p, h)) {
      const threat = b.shoupai.some((x, k) => k !== l && x.lizhi)
      const plan = (this.plans[id] ??= Math.floor(Math.random() * 4))
      if (
        shouldActivate(p, h, {
          turn,
          style: profiles[id - 1].style,
          plan,
          left: b.shan.paishu,
          threat,
          used: used[id],
        })
      )
        return this.take(ctx, p, p === 7 ? suit(list(h.toString())) : undefined)
    }
    this.take(ctx)
  }
  dapai(p) {
    const seat = b.lunban,
      id = b.player_id[seat]
    this.ridge[id] = null
    if (p.endsWith('*')) this.state[id].reach = b.he[seat]._pai.length + 1
    super.dapai(p)
    if (!enabled) return
    if (p.endsWith('*'))
      for (let i = 0; i < table.size; i++)
        if (vision[i]) {
          const stage = this.moonStage(i)
          if (stage > this.state[i].stage) this.report(i, stage, { follow: true, upgrade: true })
        }
    this.grow(id, b.shoupai[seat])
  }
  moonStage(id) {
    return Math.min(2, b.shoupai.filter((h, l) => h.lizhi && b.player_id[l] !== id).length)
  }
  gangzimo() {
    const l = b.lunban,
      id = b.player_id[l],
      state = this.ridge[id]
    if (state?.key && state.key === kind(this._gang)) {
      const result = drawRidge(
        state,
        b.shoupai[l],
        b.shan._pai,
        this._n_gang.reduce((a, x) => a + x, 0),
      )
      if (result.prepare) this.chain[id] = { power: 4, prepare: result.prepare, previous: state.count }
      this.report(id, Math.floor(result.step / 2), { follow: true, ...result })
    } else this.ridge[id] = null
    super.gangzimo()
  }
  take({ l, id, h }, p, color, choice) {
    const w = b.shan._pai,
      s = this.state[id],
      left = w.length - 14
    if (h.lizhi) this.flashSeen.add(id)
    for (let owner = 0; owner < table.size; owner++) {
      const other = this.state[owner]
      if (
        !vision[owner] ||
        owner === id ||
        other.stage < 1 ||
        !h.lizhi ||
        (other.blocked.get(id) || 0) >= other.stage
      )
        continue
      const waits = new Set(M.Util.tingpai(h))
      if (!waits.has(normalize(w.at(-1)))) continue
      other.blocked.set(id, (other.blocked.get(id) || 0) + 1)
      const ok = swap(
        w,
        findTile(w, (t) => +!waits.has(t)),
      )
      this.report(owner, other.stage, { follow: true, block: true, miss: !ok })
    }
    let job = this.chain[id]
    const follow = !!job
    if (p != null) {
      used[id]++
      this.chosen[id] = p
      if (p === 3) {
        vision[id] = true
        this.report(id, this.moonStage(id))
        return super.zimo()
      }
      job = { power: p, choice, color, count: 0, total: [1, 1, 4, 1, 1, 5, 3, 4][p] }
      if (p === 6) s.back = b.defen[id] <= 10000 && b.defen[id] === Math.min(...b.defen)
    }
    if (!job) return super.zimo()
    p = job.power
    if (p === 4) {
      if (job.prepare) {
        this.chain[id] = null
        const ok =
          left >= 2 &&
          this._n_gang.reduce((a, x) => a + x, 0) < 4 &&
          triplets(h).has(job.prepare) &&
          swap(
            w,
            findTile(w, (t) => +(t === job.prepare)),
          )
        if (ok) this.ridge[id] = { eligible: true, count: job.previous, key: job.prepare }
        this.report(id, s.stage, {
          follow: true,
          resume: true,
          miss: !ok,
          incoming: ok ? [w.at(-1)] : [],
        })
      } else if (!follow && !triplets(h).size) {
        const ok = swap(
          w,
          findTile(w, (t) => +(h._bingpai[t[0]][t[1]] === 2)),
        )
        if (ok) this.chain[id] = job
        this.report(id, 0, { pair: true, miss: !ok, incoming: ok ? [w.at(-1)] : [] })
      } else {
        this.chain[id] = null
        const ridge = (this.ridge[id] = beginRidge(h, w))
        const fallback = !ridge && ridgeRescue(h, w)
        this.report(id, 0, {
          follow,
          eligible: triplets(h).size >= 2,
          fallback,
          miss: !ridge && !fallback,
          incoming: ridge || fallback ? [w.at(-1)] : [],
        })
      }
      return super.zimo()
    }
    let stage = s.stage
    if (p === 0) stage = this._lizhi[l] === 2 || s.reach <= 3 ? 2 : s.reach <= 6 ? 1 : 0
    if (p === 2) {
      const ready = seaReady(h)
      const target = seaStage(left, ready)
      // 次の条件を満たすまで発動状態を保ち、ツモ回数は増やさない。
      if (target > s.stage) {
        this.chain[id] = target === 2 ? null : job
        this.report(id, target, { follow, sea: true, ...prepareSea(w, h, target) })
        return super.zimo()
      }
      if (ready || s.stage > 0 || job.count >= job.total) return super.zimo()
    }
    if (p === 7) stage = Math.max(stage, suitStage(h, job.color))
    if (p === 5 || p === 6) stage = Math.max(stage, growingStage(p, h, s.back))
    if (p === 6) job.total = [3, 4, 6][stage]
    const index = locate(p, h, w, { stage }, job, {
      indicators: b.shan.baopai,
      winds: ['z' + (l + 1), 'z' + (b.zhuangfeng + 1)],
    })
    const ok = swap(w, index)
    job.count++
    if (p === 1) {
      const after = ok ? M.Util.xiangting(h.clone().zimo(w.at(-1))) : Infinity
      const improved = after < M.Util.xiangting(h)
      s.streak = improved ? s.streak + 1 : 0
      if (used[id] <= 2) stage = Math.max(stage, Math.min(after <= 0 ? 2 : 1, s.streak))
    }
    if (ok && p === 7) stage = Math.max(stage, suitStage(h.clone().zimo(w.at(-1)), job.color))
    if (ok && (p === 5 || p === 6))
      stage = Math.max(stage, growingStage(p, h.clone().zimo(w.at(-1)), s.back))
    if (p === 6) job.total = [3, 4, 6][stage]
    this.chain[id] = p === 2 || job.count < job.total ? job : null
    this.report(id, stage, {
      follow,
      miss: !ok,
      incoming: ok ? [w.at(-1)] : [],
      times: used[id],
      remaining: job.total - job.count,
      color: job.color,
    })
    super.zimo()
  }
}
function offer(ctx) {
  const { h } = ctx
  const booked = reserve,
    stop = pauseNext
  pauseNext = false
  reserve = null
  if (!allowed(0, game.lockedPower, h)) return game.take(ctx)
  pending = ctx
  legal = []
  options = []
  resetChoice()
  if (booked != null && allowed(0, booked, h)) return commit(booked)
  if (autoDraw && !h.lizhi && !stop && !(game.lockedPower === 2 && seaReady(h))) return commit()
  render()
}
function commit(p, color, choice) {
  if (!pending || (p != null && !allowed(0, p, pending.h))) return
  if (p === 7 && !color) return choosePower(7)
  if (p === 1 && choice == null) {
    const w = b.shan._pai,
      depth = starDepth(game.state[0].stage)
    const tiles = w.slice(Math.max(14, w.length - depth)).reverse()
    dialog.innerHTML =
      '<h2>' +
      playerPowers[p][1] +
      '</h2>ツモする1枚を選択してください。<div class="stars">' +
      tiles
        .map((t, i) => '<button>' + tile(t) + '<small>' + (i + 1) + '枚目</small></button>')
        .join('') +
      '</div>'
    dialog.oncancel = (e) => e.preventDefault()
    dialog.querySelectorAll('button').forEach(
      (el, i) =>
        (el.onclick = () => {
          dialog.close()
          commit(p, null, w.length - 1 - i)
        }),
    )
    dialog.showModal()
    return
  }
  const ctx = pending
  if (p != null) returnToTable()
  pending = null
  game.take(ctx, p, color, choice)
}
function returnToTable() {
  if (innerWidth <= 950 && $('section').getBoundingClientRect().top < 0) window.scrollTo(0, 0)
}
function skillCard(i) {
  return playerPowers[i]
}
function choosePower(i) {
  if (!started || i !== game.lockedPower) return
  if (!pending) {
    pauseNext = false
    reserve = reserve === i ? null : i
    render()
    if (reserve != null) returnToTable()
    return
  }
  const [, name, desc] = skillCard(i)
  const suits = table.sanma ? 'ps' : 'mps'
  const choices =
    i === 7
      ? ['萬子', '筒子', '索子']
          .slice(table.sanma ? 1 : 0)
          .map((n, k) => n + '・' + ranks[suitStage(pending.h, suits[k])])
      : ['発動']
  dialog.innerHTML =
    '<h2>' +
    name +
    '</h2><p>' +
    desc +
    '</p><p>' +
    (i === 7
      ? '色を選ぶと発動します。'
      : i === 1
        ? '発動後は選び直しやキャンセルができません。'
        : i === 3
          ? '立直者を透視し、和了ツモを妨害します。予測は鳴きや異能で変化します。'
          : i === 4
            ? '対子なら刻子を作り、次巡に4枚目を狙います。引いた4枚目でカンを選ぶと効果が続きます。'
            : i === 2
              ? details[2][seaStage(b.shan.paishu, seaReady(pending.h))] +
                '。海底の順番は鳴きやカンで変わります。'
              : '空振りでも1回分を消費します。') +
    '</p><div class="drawpick">' +
    choices.map((x) => '<button class="gold">' + x + '</button>').join('') +
    '<button>戻る</button></div>'
  dialog.oncancel = null
  dialog.querySelectorAll('button').forEach(
    (el, k) =>
      (el.onclick = () => {
        dialog.close()
        if (k < choices.length) commit(i, i === 7 ? suits[k] : undefined)
        else render()
      }),
  )
  dialog.showModal()
}
function powerState(id) {
  if (!started || !enabled || (id && !notifyCPU)) return ''
  const p = id ? cpu[id] : game.lockedPower,
    s = game.state?.[id]
  if (!s) return ''
  const rank = ranks[s.stage]
  const chain = game.chain[id]
  if (game.ridge[id]?.key) return rank + '・カン可能'
  if (chain)
    return (
      rank +
      '・' +
      (p === 2
        ? s.stage
          ? '極致待ち'
          : chain.count >= chain.total
            ? '聴牌で進化'
            : '有効牌あと最大' + (chain.total - chain.count) + '巡'
        : p === 4
          ? '4枚目待ち'
          : '残り' + (chain.total - chain.count) + '巡')
    )
  if (vision[id]) return rank + '・予測中'
  if (
    p === 1 &&
    used[id] &&
    !b.shoupai[b.player_id.indexOf(id)].lizhi &&
    used[id] < (s.stage === 2 ? 3 : 2)
  )
    return rank + '・残り1回'
  if (used[id]) return rank + '・使用済み'
  if (id) return '待機'
  if (pending) return '発動できます'
  if (p === 0) return game.flashSeen.has(0) ? '機会終了' : '立直待ち'
  if (!you.shoupai || !allowed(0, p, you.shoupai)) return '条件待ち'
  return '次のツモに予約'
}
function tierInfo(p) {
  if (!enabled || p == null) return ''
  const s = started ? game.state?.[0] : null
  const stage = s?.stage ?? 0
  const next = !started ? 0 : Math.min(2, stage + 1)
  const note = started && used?.[0] && p === 0 ? stage : next
  return (
    '<div class="powersInfo"><div class="progressTier">' +
    titles[p]
      .map(
        (n, k) =>
          '<span class="' +
          (started && used?.[0] && stage === k ? 'active' : '') +
          '">' +
          ranks[k] +
          '<b>' +
          n +
          '</b></span>',
      )
      .join('') +
    '</div><small class="tierNote">' +
    method[p] +
    ' ｜ ' +
    ranks[note] +
    '　' +
    details[p][note] +
    '。</small></div>'
  )
}
function announce(event) {
  if (game?._sync || !started) return
  const round = winds[b.zhuangfeng] + '一二三四'[b.jushu] + '局 ' + b.changbang + '本場'
  const detail = { ...event, name: names[event.id], round }
  const notify = event.id === 0 || notifyCPU
  const message = recordEffect(detail, game, notify)
  if (!notify) return
  notice = message
  sound(event.awaken ? (event.stage === 2 ? 'summit' : 'awaken') : 'cast', 0, fast && event.id !== 0)
  cast(detail, event.title || (event.id ? cpuPowers : playerPowers)[event.power][1], fast)
}
const Rival = makeRival(() => ({ cpu, enabled, game, b, profiles, vision }))

function respond(msg) {
  legal = []
  options = []
  resetChoice()
  render()
  you._callback(msg)
}
function add(label, msg) {
  options.push([label, () => respond(msg)])
}
class Human extends AI {
  action_qipai() {
    notice = ''
    legal = []
    options = []
    resetChoice()
    render()
    this._callback()
  }
  action_zimo(z, g) {
    if (z.l !== this._menfeng) {
      render()
      return this._callback()
    }
    this.turn(g)
  }
  turn(g = false) {
    const h = this.shoupai
    legal = this.get_dapai(h)
    options = []
    if (this.select_hule(null, g)) add('ツモ', { hule: '-' })
    if (this.allow_pingju(h)) add('九種九牌', { daopai: '-' })
    for (const m of this.get_gang_mianzi(h)) add('カン ' + tile(list(m)[0]), { gang: m })
    const reach = this.allow_lizhi(h)
    if (reach?.length)
      options.push([
        'リーチ',
        () => {
          riichi = true
          render()
        },
      ])
    if (h.lizhi && !options.length) return respond({ dapai: legal[0] })
    render()
  }
  action_dapai(d) {
    options = []
    if (d.l !== this._menfeng) {
      const p = d.p.slice(0, 2) + table.dirs[(table.size + d.l - this._menfeng) % table.size],
        h = this.shoupai
      if (this.select_hule(d)) add('ロン', { hule: '-' })
      for (const [label, ms] of [
        ['ポン', this.get_peng_mianzi(h, p)],
        ['チー', this.get_chi_mianzi(h, p)],
        ['カン', this.get_gang_mianzi(h, p)],
      ])
        for (const m of ms || []) add(label + list(m).map(tile).join(''), { fulou: m })
    }
    const id = b.player_id[d.l],
      source = discardOrigin(table.position(id))
    this.react()
    sound('tile', fast && id ? 0 : 0.13, fast && id !== 0)
    landTile(table.position(id), source, fast)
    if (d.p.includes('*')) callout(id, 'リーチ', names[id], fast)
  }
  react() {
    if (options.length) add('パス', {})
    render()
    if (!options.length) this._callback()
  }
  action_fulou(f) {
    const tiles = list(f.m).map((p) => p.replace('0', '5'))
    const label = tiles.length === 4 ? 'カン' : tiles[0] === tiles[1] ? 'ポン' : 'チー'
    callout(b.player_id[f.l], label, names[b.player_id[f.l]], fast)
    if (f.l === this._menfeng && !/^.[0-9]{4}/.test(f.m)) {
      legal = this.get_dapai(this.shoupai)
      render()
    } else {
      render()
      this._callback()
    }
  }
  action_gang(g) {
    callout(b.player_id[g.l], 'カン', names[b.player_id[g.l]], fast)
    options = []
    if (g.l !== this._menfeng && this.select_hule(g, true)) add('ロン', { hule: '-' })
    this.react()
  }
  action_hule(r) {
    const tsumo = r.baojia == null
    this.result(r, winHTML(r, names[b.player_id[r.l]], tableRules.count))
    sound(tsumo ? 'tsumo' : 'ron')
    victory(dialog, tsumo)
  }
  action_pingju(r) {
    this.result(r, '<h2>' + (r.name || '流局') + '</h2>')
  }
  result(r, html) {
    popup(
      html + r.fenpei.map((v, l) => `<p>${names[b.player_id[l]]}　${v > 0 ? '+' : ''}${v}</p>`).join(''),
      '次へ',
      this._callback,
    )
  }
  action_jieju(r) {
    popup(standingsHTML(r, names), 'もう一度', () => location.reload())
    this._callback()
  }
}
function pickAbility() {
  if (started || !enabled) return
  selectAbility(selected, skillCard, (id) => {
    if (started) return
    selected = id
    render()
  })
}
function start() {
  if (started) return
  if (enabled && selected == null) return pickAbility()
  started = true
  // 非同期の配牌処理が終わるまで設定ボタンを無効にする。
  actions = []
  you = new Human()
  profiles = drawProfiles(profiles)
  cpu = enabled ? assign(profiles) : null
  game = new Match(
    [you, ...profiles.map(() => new Rival())],
    null,
    gameRules(tableRules, mode),
    '異能麻雀',
  )
  game.dwell = 190
  b = game.model
  game.kaiju(0)
}
let previewFor, anchor, armed
function hideHint() {
  if (!anchor) return
  anchor.removeAttribute('aria-describedby')
  anchor = null
  $('#handHint').hidden = true
  $('#guide .highlight')?.classList.remove('highlight')
}
function render() {
  armed = null
  hideHint()
  actions = []
  const h = you?.shoupai,
    arr = h
      ? hand(h)
      : list((table.sanma ? 'm19p123' : 'm23478') + (tableRules.red ? 'p450' : 'p455') + 's1234z77')
  const can = !!(started && enabled && h && b.shan.paishu && !riichi)
  const discards = riichi ? you.allow_lizhi(h) : legal
  const cancel = () => {
    resetChoice()
    render()
  }
  const next = vision[0] && forecast(b, you._menfeng)
  const guide = h ? tenpaiGuide(you, b, discards, vision[0], next, riichi) : []
  previewFor = (code, all) => discardHint(you, b, code, guide, vision[0], next, all)
  const ready = new Set(guide.filter((r) => r.code).map((r) => r.code.slice(0, 2)))
  $('#guide').innerHTML = guideHTML(guide)
  const rack = arr
    .map((p, i) => {
      const isDraw = i === arr.length - 1 && (!h || h._zimo?.length === 2)
      const code = p + (isDraw ? '_' : '')
      const off = !discards.includes(code)
      const face = !off
        ? tile(p).replace('<em title=', `<em data-discard="${code}" aria-label=`)
        : tile(p)
      return btn(
        face,
        () => {
          const button = document.querySelectorAll('.s0 .cards button')[i]
          if (armed !== button) {
            clearArmed()
            armed = button
            button.classList.add('armed')
            button.setAttribute('aria-pressed', 'true')
            hideHint()
            showPreview({ target: button })
            return
          }
          rememberTile(button.querySelector('em'))
          return respond({ dapai: code + (riichi ? '*' : '') })
        },
        (isDraw ? 'draw ' : '') + (ready.has(p) && !off ? 'ready' : ''),
        off,
      )
    })
    .join('')
  let seats = '',
    scores = ''
  for (let id = 0; id < table.size; id++) {
    const l = b ? b.player_id.indexOf(id) : id,
      sh = b?.shoupai[l],
      river = b?.he[l]._pai || []
    const melds = (sh ? sh._fulou : [])
      .map((m) => '<span>' + list(m).map(tile).join('') + '</span>')
      .join('')
    const score = (b?.defen[id] ?? table.initial).toLocaleString('ja-JP')
    const active = (pending?.l ?? b?.lunban) === l ? 'active' : ''
    scores += `<div class="${active}"><strong>${winds[l]}</strong> ${names[id]}<b>${score}</b>${sh?.lizhi ? '<i>立直</i>' : ''}</div>`
    seats += `<div class="seat s${table.position(id)}"><div class="river">${river.map((p, i) => (/[+=-]$/.test(p) ? '' : `<span class="${p.includes('*') ? 'reach' : ''} ${b.lunban === l && i === river.length - 1 ? 'recent' : ''}">${tile(p)}</span>`)).join('')}</div>
  <div class="cards">${id ? (vision[0] && sh.lizhi ? hand(sh).map(tile).join('') : tile().repeat(13 - 3 * (sh ? sh._fulou.length : 0))) : rack}${melds}</div></div>
  <div class="name n${table.position(id)} ${active}"><strong>${winds[l]}</strong><span>${names[id]}${sh?.lizhi ? '<i>立直</i>' : ''}</span><b>${score}</b></div>`
  }
  const prompt = pending
    ? h.lizhi
      ? playerPowers[game.lockedPower][1] + 'を発動しますか？'
      : playerPowers[game.lockedPower][1] + 'を発動するか、通常ツモを選択'
    : riichi
      ? 'リーチする牌を選択'
      : legal.length
        ? '1回でガイド・もう1回で打牌'
        : options.length
          ? '鳴き・和了を選択'
          : '思考中…'
  const commands = pending
    ? (h.lizhi
        ? btn(playerPowers[game.lockedPower][1] + ' 発動', () => commit(game.lockedPower), 'spark')
        : '') + btn(h.lizhi ? '見送り' : '通常ツモ', () => commit(), 'take')
    : riichi
      ? btn('戻る', cancel)
      : options.map(([label, fn]) => btn(label, fn)).join('')
  const round = winds[b?.zhuangfeng || 0] + '一二三四'[b?.jushu || 0] + '局'
  const honba = (b?.changbang || 0) + '本場',
    sticks = '供託 ' + (b?.lizhibang || 0),
    left = '残り ' + (b?.shan.paishu ?? table.draws) + '枚'
  $('#scorebar').innerHTML =
    `<div class="roundline">${round}　${honba}　${left}　${sticks}</div>${scores}`
  $('#table').innerHTML =
    seats +
    `<div class="center"><small>${modes[mode]}戦　${honba}</small><div>${round}</div><span>${left}</span><span>${sticks}</span></div>
 <div class="dora">ドラ表示<div>${[...(b?.shan.baopai || ['s4']), ...Array(4)].slice(0, 5).map(tile).join('')}</div></div><div class="commands">${commands}</div>`
  $('#mode').innerHTML = started
    ? `<small>${table.sanma ? '三麻' : '四麻'}　/　${modes[mode]}戦</small>` +
      btn(fast ? '通常速度に戻す' : 'CPUを高速化', () => {
        fast = !fast
        game.dwell = fast ? 20 : 190
        render()
      })
    : '<div class="seatChoice">' +
      [4, 3]
        .map((size) =>
          btn(size === 3 ? '三麻' : '四麻', () => switchTable(size), table.size === size ? 'on' : ''),
        )
        .join('') +
      '</div><div class="tabs">' +
      modes
        .map((s, i) =>
          btn(
            s,
            () => {
              mode = i
              render()
            },
            mode === i ? 'on' : '',
          ),
        )
        .join('') +
      '</div>'
  if (!started)
    $('#mode').innerHTML +=
      (table.sanma
        ? '<small class="sanmaNote">二〜八萬なし・チーなし・北抜きなし・ツモ損あり</small>'
        : '') +
      '<div class="reference">' +
      btn('ルール・' + preset(tableRules), () => manual(4)) +
      btn('役一覧', () => manual(2)) +
      btn('点数', () => manual(3)) +
      '</div>'
  if (enabled)
    $('#mode').innerHTML += btn(
      '自動ツモ ' + (autoDraw ? 'ON' : 'OFF'),
      () => {
        autoDraw = !autoDraw
        pauseNext = false
        try {
          localStorage.setItem('ino.autoDraw', autoDraw ? 'on' : 'off')
        } catch {}
        if (autoDraw && pending && !h.lizhi) return commit()
        render()
      },
      'autoDraw' + (autoDraw ? ' on' : ''),
    )
  const pauseButton =
    autoDraw && can && !pending && !h.lizhi && allowed(0, game.lockedPower, h)
      ? btn(
          pauseNext ? '停止予約を解除' : '次のツモ前で止める',
          () => {
            pauseNext = !pauseNext
            reserve = null
            render()
          },
          'pauseNext' + (pauseNext ? ' on' : ''),
        )
      : ''
  const slot = started ? game.lockedPower : selected
  const cards = !enabled
    ? ''
    : slot == null
      ? btn('異能を選ぶ　›', pickAbility, 'chooseSlot')
      : [slot]
          .map((i) => {
            const [, title, description] = skillCard(i)
            let desc = description
            const active = can && allowed(0, i, h)
            if (started && h) {
              if (i === 2 && !used[0]) {
                const ready = seaReady(h)
                desc =
                  b.shan.paishu > 32
                    ? '残り32枚以下から・現在' + b.shan.paishu + '枚'
                    : ready
                      ? active
                        ? titles[2][seaStage(b.shan.paishu, true)] +
                          (b.shan.paishu <= 8 ? '・自分の最終ツモと海底' : '・海底に仕込む')
                        : '聴牌中は残り20枚以下で発動'
                      : '最大4巡、有効牌を狙う'
              }
              if (i === 6)
                desc = h._fulou.length ? '鳴き・カン前のみ' : '一九字牌 ' + kinds(h) + '種 ／ 13種'
              if (i === 4 && !active && !used[0]) desc = '対子・刻子とカン可能な山が必要'
              if (i === 1) desc = '先頭' + starDepth(game.state[0].stage) + '枚から選択'
              if (i === 0 && h.lizhi && !used[0])
                desc =
                  titles[0][
                    game._lizhi[you._menfeng] === 2 || game.state[0].reach <= 3
                      ? 2
                      : game.state[0].reach <= 6
                        ? 1
                        : 0
                  ]
              if (h.lizhi && ![0, 2].includes(i) && !used[0]) desc = '立直後は新規発動不可'
            }
            const marked = reserve === i
            return btn(
              `<div>${marked ? '予約中　' : ''}${title}<small>${desc}</small></div>`,
              started ? () => choosePower(i) : pickAbility,
              'power p' + i + (marked ? ' booked' : ''),
              started && !active && !marked,
            )
          })
          .join('')
  const rivals = profiles
    .map((c, k) => {
      const id = k + 1
      const desc = cpu
        ? cpuPowers[cpu[id]][1]
        : c.ability >= 0
          ? cpuPowers[c.ability][1]
          : c.ability === -1
            ? '全種抽選'
            : '傾向抽選'
      const status = powerState(id)
      return `<span class="${notifyCPU && used?.[id] ? 'spent' : ''}">CPU 0${id} ・ ${levels[c.level] ?? '抽選'}<div>${styles[c.style]?.name ?? '打ち方は抽選'}</div>${enabled ? '<b>' + desc + '</b>' + (started ? status : '') : ''}</span>`
    })
    .join('')

  const state = !enabled
    ? 'なし'
    : pauseNext
      ? '次のツモ前に停止'
      : reserve != null
        ? playerPowers[reserve][1] + ' 予約中'
        : powerState(0)
  $('#powers').innerHTML =
    '<div class="heading">あなたの異能 ' +
    (started
      ? '<small>' + state + '</small>'
      : btn(enabled ? 'あり ●' : 'なし ○', () => {
          enabled = !enabled
          render()
        })) +
    '</div>' +
    pauseButton +
    '<div class="abilities">' +
    cards +
    '</div>' +
    (!started && enabled
      ? '<small class="lockNote">' +
        (selected == null ? '対局前に1種類を選択' : '上の異能を押して変更') +
        '・対局中は固定</small>'
      : '') +
    tierInfo(slot) +
    '<div class="rivals">' +
    rivals +
    '</div>' +
    (enabled
      ? btn(
          'CPU異能の告知 ' + (notifyCPU ? 'ON' : 'OFF'),
          toggleNotifications,
          'cpuNotice' + (notifyCPU ? ' on' : ''),
        )
      : '') +
    (started ? '' : btn('CPU設定　›', configure, 'setup'))
  $('#status').innerHTML = started
    ? `${next ? '<div class="forecast">次のツモ予測　' + tile(next) + '</div>' : ''}<small>${notice || preset(tableRules) + '・' + (tableRules.red ? '赤あり' : '赤なし')}</small><p>${prompt}</p>`
    : btn(
        enabled && selected == null
          ? '異能を選ぶ　→'
          : enabled
            ? playerPowers[selected][1] + 'で対局開始　→'
            : '対局開始　→',
        start,
        'gold',
      )
}
// BOOT_BROWSER
legal = []
options = []
resetChoice()
render()
function fit() {
  const box = $('section'),
    scale = Math.min(box.clientWidth / 1000, box.clientHeight / 780)
  $('#table').style.transform = 'translate(-50%,-50%) scale(' + scale + ')'
}
initSound($('#sound'))
onresize = fit
fit()
const hint = document.createElement('div')
hint.id = 'handHint'
hint.setAttribute('role', 'tooltip')
hint.hidden = true
document.body.append(hint)
function clearArmed() {
  if (!armed) return
  armed.classList.remove('armed')
  armed.removeAttribute('aria-pressed')
  armed = null
  hideHint()
}
document.addEventListener(
  'click',
  (e) => {
    if (armed && !armed.contains(e.target)) clearArmed()
  },
  true,
)
function showPreview(e) {
  const button = e.target.closest('.s0 button:enabled')
  if (!button || button === anchor || (armed && button !== armed)) return
  hideHint()
  const code = button.querySelector('em')?.dataset.discard
  if (!code) return
  const row = previewFor(code, !!armed)
  if (!row) return
  anchor = button
  const key = code.slice(0, 2)
  const line = $(`.waitline[data-cut="${key}"]`)
  if (line) {
    $('#guide .highlight')?.classList.remove('highlight')
    line.classList.add('highlight')
    const box = $('#guide')
    if (
      line.offsetTop < box.scrollTop ||
      line.offsetTop + line.offsetHeight > box.scrollTop + box.clientHeight
    )
      box.scrollTop = line.offsetTop - 4
  }
  const routes = row.tiles.filter((t) => t.route)
  const title =
    row.distance === 1
      ? 'あと一歩でテンパイ'
      : row.advance
        ? row.distance + '向聴・次に引きたい牌'
        : 'テンパイ！ アガリ牌'
  const faces = row.tiles
    .map((t) => `<span>${tile(t.p)}${tileName(t.p)} ×${t.count}${t.yaku === false ? '※' : ''}</span>`)
    .join('')
  const paths = routes
    .map((t) => {
      const { cut, waits, furiten } = t.route
      return `<tr><td>${tileName(t.p)}</td><td>${tileName(cut)}</td><td>${waits.map(tileName).join('・')}${furiten ? '（フリテン）' : ''}</td></tr>`
    })
    .join('')
  hint.innerHTML = `<strong>${tileName(key)}を切ると　${title}</strong>
 ${row.distance === 1 ? '<small class="next-label">次に引きたい牌</small>' : ''}
 <div>${faces}</div>
 ${paths ? '<table><thead><tr><th>次に引く</th><th>切る例</th><th>アガリ牌</th></tr></thead><tbody>' + paths + '</tbody></table>' : ''}
 <small>${armed ? 'もう1回で打牌 ・ ' : ''}× はまだ見えていない枚数${row.furiten ? ' ・ フリテン' : ''}${row.tiles.some((t) => t.yaku === false) ? ' ・ ※ ロンには役が必要' : ''}</small>`
  hint.hidden = false
  button.setAttribute('aria-describedby', hint.id)
  const r = button.getBoundingClientRect(),
    x = r.left + r.width / 2
  const left = Math.max(6, Math.min(innerWidth - hint.offsetWidth - 6, x - hint.offsetWidth / 2))
  hint.style.left = left + 'px'
  hint.style.setProperty('--arrow', x - left + 'px')
  hint.style.top = Math.max(4, r.top - hint.offsetHeight - 24) + 'px'
}
for (const type of ['pointerover', 'focusin']) $('#table').addEventListener(type, showPreview)
for (const type of ['pointerout', 'focusout'])
  $('#table').addEventListener(type, (e) => {
    if (!armed && anchor?.contains(e.target) && !anchor.contains(e.relatedTarget)) hideHint()
  })
addEventListener('resize', () => {
  clearArmed()
  hideHint()
})
addEventListener('scroll', () => {
  clearArmed()
  hideHint()
})
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    clearArmed()
    hideHint()
  }
})
$('#guide').addEventListener('click', (e) => {
  const line = e.target.closest('[data-cut]')
  if (!line) return
  for (const row of document.querySelectorAll('.waitline'))
    row.classList.toggle('highlight', row === line)
  for (const button of document.querySelectorAll('.s0 button.ready'))
    button.classList.toggle(
      'preview',
      button.querySelector('em').dataset.discard.slice(0, 2) === line.dataset.cut,
    )
})
