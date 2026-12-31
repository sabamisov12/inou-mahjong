import { method } from '../abilities/catalog.js'
export const branches = [
  ['勝負の瞬間を選ぶ', [0, 2]],
  ['先を読む', [1, 3]],
  ['役を育てる', [5, 7]],
  ['大物手に賭ける', [4, 6]],
]
export function selectAbility(current, card, apply) {
  const box = document.querySelector('#selectAbility')
  const options = branches
    .map(([label, ids]) => {
      const rows = ids
        .map((id) => {
          const [icon, name, description] = card(id)
          return `<button data-skill="${id}" aria-pressed="${current === id}"><span>${icon}</span><div>${name}<small class="method">${method[id]}</small><small>${description}</small></div></button>`
        })
        .join('')
      return `<h3>${label}</h3><div class="branch">${rows}</div>`
    })
    .join('')
  box.innerHTML = `<div class="pickHead"><button id="backToSetup">戻る</button><h2>あなたの異能</h2><small>対局中は固定。回数は毎局リセット。</small></div><div class="pickBody">${options}</div>`
  box.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    box.close()
    if (button.dataset.skill != null) apply(Number(button.dataset.skill))
  }
  box.showModal()
  const selected = box.querySelector('[aria-pressed=true]')
  if (selected) selected.scrollIntoView({ block: 'nearest' })
}
