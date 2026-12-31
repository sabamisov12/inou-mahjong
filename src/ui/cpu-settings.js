import { styles, levels, poolFor, defaults, profileKey } from '../cpu/profiles.js'
import { cpuLabels, cpuPowers } from '../abilities/catalog.js'
export function configureCPU(dialog, profiles, enabled, apply) {
  const $ = (selector) => dialog.querySelector(selector)
  const draft = profiles.map((c) => ({ ...c }))
  const select = (i, key, labels, offset = 0) =>
    `<select aria-label="CPU ${i + 1} ${{ style: '打ち方', level: '強さ', ability: '能力' }[key]}" data-seat="${i}" name="${key}" ${key === 'ability' && !enabled ? 'disabled' : ''}>${labels.map((label, j) => `<option value="${j + offset}" ${draft[i][key] === j + offset ? 'selected' : ''}>${label}</option>`).join('')}</select>`
  dialog.innerHTML = `<h2>CPU設定</h2>
 <div class="cpuPresets"><button id="randomCPU">${draft.length === 2 ? '2' : '3'}人ともランダム</button><button id="resetCPU">初期設定</button></div>
 <p>ランダムの項目は対局開始時に抽選し、対局終了まで固定します。</p>
 <div class="config"><div class="row"><small>相手</small><small>強さ</small><small>打ち方</small><small>能力</small></div>${draft
   .map(
     (_, i) =>
       `<div class="row"><b>0${i + 1}</b>${select(i, 'level', ['ランダム', ...levels], -1)}${select(
         i,
         'style',
         ['ランダム', ...styles.map((s) => s.name)],
         -1,
       )}${select(i, 'ability', ['傾向から抽選', '全種から抽選', ...cpuLabels], -2)}</div><small class="pool"></small>`,
   )
   .join('')}</div>

 <p>${enabled ? '異能はCPU同士で重複しません。「傾向から抽選」は決まった打ち方に合わせて選びます。' : '異能なしのため、強さと打ち方だけを適用します。'}</p>
 <div class="save"><button id="cancel">戻る</button><button id="save" class="gold">設定を保存</button></div>`
  function update() {
    dialog.querySelectorAll('select[name=ability]').forEach((el, i) => {
      for (const op of el.options)
        op.disabled = +op.value >= 0 && draft.some((v, j) => j !== i && v.ability === +op.value)
      const c = draft[i],
        ids = poolFor(c).filter((a) => !draft.some((v, j) => i !== j && v.ability === a))
      dialog.querySelectorAll('.pool')[i].textContent =
        (c.style === -1 ? '打ち方は5種類から抽選' : styles[c.style].note) +
        (enabled
          ? ' ｜ ' +
            (c.style === -1 && c.ability === -2
              ? '型に合わせて抽選'
              : ids.length > 5
                ? ids.length + '種'
                : ids.map((a) => cpuPowers[a][1]).join('・'))
          : '')
    })
  }
  dialog.querySelectorAll('select').forEach(
    (el) =>
      (el.onchange = () => {
        draft[el.dataset.seat][el.name] = +el.value
        update()
      }),
  )
  function applyPreset(next) {
    dialog.querySelectorAll('select').forEach((el) => {
      if (el.disabled) return
      const index = Number(el.dataset.seat)
      const value = next[index][el.name]
      draft[index][el.name] = value
      el.value = String(value)
    })
    update()
  }
  $('#randomCPU').onclick = () => applyPreset(draft.map(() => ({ level: -1, style: -1, ability: -1 })))
  $('#resetCPU').onclick = () => applyPreset(defaults())
  $('#cancel').onclick = () => dialog.close()
  $('#save').onclick = () => {
    try {
      localStorage.setItem(profileKey(), JSON.stringify(draft))
    } catch {}
    dialog.close()
    apply(draft)
  }
  update()
  dialog.oncancel = null
  dialog.showModal()
}
