// CPUの異能告知をオフにしても履歴と自分の演出が残ることを確認する。
import assert from 'node:assert/strict'
global.window = { matchMedia: () => ({ matches: true }) }
started = true
b = { zhuangfeng: 0, jushu: 0, changbang: 0 }
game = { _rule: M.rule() }
let popups = 0
const article = { classList: { add() {} }, style: { setProperty() {} }, insertAdjacentHTML() {} }
stub.showModal = () => {
  popups++
  stub.open = true
}
article.focus = () => {}
article.querySelector = () => article
article.querySelectorAll = () => []
stub.querySelector = (s) => (s === '.log' ? null : article)
const event = { id: 1, power: 4, step: 2, stage: 1, awaken: true, title: '嶺上開天' }
notifyCPU = false
announce(event)
assert.equal(popups, 0)
assert.equal(notice, '')
assert.equal(powerState(1), '')
openEffects(game)
assert.match(stub.innerHTML, /CPU 01/)
assert.match(stub.innerHTML, /嶺上開天/)
stub.open = false
announce({ ...event, id: 0 })
assert.match(notice, /あなた/)
assert.equal(popups, 2)
stub.open = false
notifyCPU = true
announce(event)
assert.match(notice, /CPU 01/)
assert.equal(popups, 3)
console.log('CPU notifications, hidden triggers, history and player effects OK')
