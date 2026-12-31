// 単体HTMLで実際の操作ボタンを使って終局まで進める。
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    chromiumSandbox: process.env.CHROMIUM_SANDBOX !== '0',
  })
  try {
    for (const size of [4, 3]) {
      const page = await browser.newPage({
        viewport: { width: size === 3 ? 390 : 1280, height: 850 },
        reducedMotion: 'reduce',
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript((seed) => {
        Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
      }, size * 17)
      const url = 'https://example.invalid/offline/inou-mahjong.html'
      await page.route('**/*', (route) =>
        route.request().url() === url
          ? route.fulfill({ path: 'offline/inou-mahjong.html' })
          : route.abort(),
      )
      await page.goto(url)
      await page.getByRole('button', { name: size === 3 ? '三麻' : '四麻', exact: true }).click()
      await page.getByRole('button', { name: '一局', exact: true }).click()
      await page.click('#powers .heading button')
      await page.click('#status button')
      await page.getByRole('button', { name: 'CPUを高速化' }).click()
      const result = await page.evaluate(async () => {
        const $ = (s) => document.querySelector(s)
        let cuts = 0,
          rounds = 0
        for (let i = 0; i < 1500; i++) {
          const box = $('dialog[open]')
          if (box) {
            if (box.innerText.includes('対局終了'))
              return { cuts, rounds, rows: box.querySelectorAll('p').length }
            if (!box.innerText.includes('次へ'))
              throw Error('Unexpected end-of-round dialog: ' + box.innerText)
            rounds++
            box.querySelector('button').click()
          } else {
            const commands = [...document.querySelectorAll('.commands button')]
            const act =
              commands.find((el) => /ツモ|ロン/.test(el.innerText)) ||
              commands.find((el) => el.innerText === 'パス')
            const tile = $('.s0 .draw:enabled') || $('.s0 .cards button:enabled')
            if (act) act.click()
            else if (tile) {
              tile.click()
              if (!tile.classList.contains('armed')) throw Error('First press did not arm tile')
              tile.click()
              cuts++
            }
          }
          await new Promise((resolve) => setTimeout(resolve, 40))
        }
        throw Error('Match did not finish: ' + document.body.innerText.slice(-350))
      })
      assert.deepEqual(errors, [])
      assert.equal(result.rows, size)
      assert(result.rounds > 0 && result.cuts > 0)
      await page.keyboard.press('Escape')
      assert(await page.isVisible('dialog[open]'))
      await page.getByText('もう一度', { exact: true }).click()
      await page.waitForSelector('.seatChoice')
      console.log('Standalone', size, result)
      await page.close()
    }
  } finally {
    await browser.close()
  }
})()
