const { parentPort } = require('node:worker_threads')
// 不具合の再現のため、対局番号と乱数列の対応を固定する。
class StressMatch extends Audit {
  kaiju() {
    super.kaiju(0)
  }
}
parentPort.on('message', (n) => {
  table.size = n % 4 < 2 ? 4 : 3
  mode = 1 + (n % 2)
  const i = Math.floor(n / 4)
  const key = (seed = 18000000 + n)
  enabled = i % 10 !== 9
  const settings = drawProfiles(
    Array.from({ length: table.size }, () => ({ style: -1, level: -1, ability: -1 })),
  )
  profiles = settings.slice(1)
  profiles[-1] = settings[0]
  cpu = enabled ? assign(settings).slice(1) : null
  const options = { ...tableRules }
  if (i % 5 === 3) Object.assign(options, { open: false, late: false, ron: 1, red: false })
  if (i % 5 === 1)
    Object.assign(options, {
      ron: 3,
      double: false,
      stack: false,
      ura: false,
      ippatsu: false,
      round: true,
      count: false,
    })
  const rules = gameRules(options, mode)
  resetAudit()
  const row = { n, key, size: table.size, mode, enabled, settings, cpu, options, stats, activations }
  game = null
  try {
    game = new StressMatch(
      settings.map(() => new Rival()),
      null,
      rules,
      'audit',
    )
    b = game.model
    game.do_sync()
    const r = game._paipu
    checkRecord(r, rules)
    parentPort.postMessage({ ...row, scores: r.defen, ranks: r.rank, events })
  } catch (err) {
    parentPort.postMessage({ ...row, error: err.stack, log: game?._paipu })
  }
})
