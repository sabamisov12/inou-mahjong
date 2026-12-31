// 画面幅や卓の人数を変えても麻雀手帖と対局設定を操作できることを確認する。
const { chromium } = require('playwright-core'),
  fs = require('fs'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    chromiumSandbox: process.env.CHROMIUM_SANDBOX !== '0',
  })
  try {
    for (const width of [390, 320, 1280]) {
      const q = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: true })
      q.on('pageerror', (e) => {
        console.error(e)
        process.exitCode = 1
      })
      q.on('request', (r) => {
        if (/^https?:/.test(r.url())) throw Error('external network')
      })
      q.setDefaultTimeout(7000)
      await q.setContent(fs.readFileSync('offline/inou-mahjong.html', 'utf8'))
      await q.tap('#help')
      const encoded = await q.locator('#book a').getAttribute('href')
      assert.equal(
        Buffer.from(encoded.split(',')[1], 'base64').toString(),
        fs.readFileSync('dist/notices.txt', 'utf8'),
      )
      await q.tap('#closeBook')
      const check = async () =>
        assert(
          await q.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              ['#book', '.paper', '.chart'].every((s) => {
                const el = document.querySelector(s)
                return !el || el.scrollWidth <= el.clientWidth + 1
              }),
          ),
        )
      const tab = (i) => q.tap('[data-tab="' + i + '"]')
      const key = (k) => '[data-key="' + k + '"]'
      await q.tap('#help')
      await check()
      assert(await q.locator('#book a').evaluate((a) => a.href.startsWith('data:')))
      await q.tap('#practice')
      assert.match(await q.innerText('#feedback'), /4筒/)
      await q.tap('#practice')
      assert.match(await q.innerText('#feedback'), /切りました/)
      await tab(1)
      assert.equal(await q.locator('.paper details').count(), 8)
      await check()
      await tab(2)
      assert.equal(await q.locator('.paper tbody tr').count(), 41)
      await check()
      await q.tap('[data-filter="1"]')
      assert(!/立直/.test(await q.innerText('.paper')))
      await tab(3)
      await check()
      for (const t of [1, 2, 3, 0]) {
        await q.tap('[data-type="' + t + '"]')
        await check()
        assert.equal(
          await q.locator('.chart tbody tr:nth-child(3) td:nth-child(5)').innerText(),
          ['7,700', '2,000 / 3,900', '11,600', '3,900'][t],
        )
      }
      await tab(4)
      await q.tap('[data-preset="1"]')
      for (const k of ['open', 'late']) assert(!(await q.isChecked(key(k))))
      await q.selectOption(key('ron'), '3')
      for (const k of ['red', 'ippatsu', 'round', 'stack']) await q.tap(key(k))
      assert(await q.isDisabled(key('double')))
      await check()
      await tab(2)
      await q.tap('[data-filter="0"]')
      assert(!/一発|2倍役満/.test(await q.innerText('.paper')))
      await tab(3)
      assert.equal(await q.locator('.chart tbody tr:nth-child(3) td:nth-child(5)').innerText(), '8,000')
      await q.tap('#closeBook')
      await q.waitForSelector('.reference button:has-text("なしなし")')
      await q.tap('.reference button:has-text("なしなし")')
      assert.equal(await q.inputValue(key('ron')), '3')
      await q.tap('#closeBook')
      // 三麻では成立しない役を隠し、同時ロンの人数を制限する。
      // 四麻に戻すと元の設定が復元されることも確認する。
      await q.getByRole('button', { name: '三麻', exact: true }).tap()
      await q.tap('#help')
      await tab(4)
      assert.equal(await q.inputValue(key('ron')), '2')
      assert.equal(await q.locator(key('ron') + ' option').count(), 2)
      assert.match(await q.innerText('.paper'), /35,000点/)
      await check()
      await tab(2)
      assert.doesNotMatch(await q.innerText('.paper'), /三色同順/)
      assert.match(await q.innerText('.paper'), /三色同刻/)
      await check()
      await tab(3)
      await q.tap('[data-type="3"]')
      assert.match(await q.innerText('.paper'), /子2人/)
      await check()
      await q.tap('#closeBook')
      if (width === 320) {
        // 手帖を閉じるとサイドバーが再生成される。
        // 新しい2行の高さを同じフレームで測れるまで待ち、上下の重なりを検査する。
        await q.waitForFunction(() => {
          const seats = [...document.querySelectorAll('.rivals > span')]
          if (seats.length !== 2) return false
          const [first, second] = seats.map((node) => node.getBoundingClientRect())
          return first.height > 0 && second.height > 0 && first.bottom <= second.top
        })
      }
      if (width === 1280) {
        await q.setViewportSize({ width: 1024, height: 670 })
        await q.tap('.chooseSlot')
        await q.tap('[data-skill="6"]')
        assert(
          await q.evaluate(() =>
            ['.abilities', '.powersInfo'].every((selector) => {
              const el = document.querySelector(selector)
              return el.scrollHeight <= el.clientHeight + 1
            }),
          ),
        )
        await q.setViewportSize({ width, height: 850 })
      }
      await q.getByRole('button', { name: '四麻', exact: true }).tap()
      await q.tap('.reference button:has-text("なしなし")')
      assert.equal(await q.inputValue(key('ron')), '3')
      await q.tap('#closeBook')
      await q.tap('#powers .abilities button')
      assert.equal(await q.locator('[data-skill]').count(), 8)
      assert(
        await q.evaluate(
          () =>
            document.querySelector('.pickBody').scrollWidth <=
            document.querySelector('.pickBody').clientWidth,
        ),
      )
      await q.tap('[data-skill="0"]')
      await q.tap('.p0')
      await q.tap('[data-skill="2"]')
      await q.tap('#status button')
      await q.waitForSelector('.s0 .draw:enabled')
      assert(await q.isDisabled('.p2'))
      await q.tap('#help')
      await tab(4)
      assert(await q.isDisabled(key('ron')))
      await q.tap('#closeBook')
      await q.close()
      console.log('Handbook OK', width)
    }
  } finally {
    await browser.close()
  }
})()
