const fs = require('node:fs')
const { Worker } = require('node:worker_threads')
const { parseArgs } = require('node:util')
const path = require('node:path')
const { values } = parseArgs({
  options: { per: { type: 'string' }, id: { type: 'string' }, plain: { type: 'boolean' } },
})
const single = values.id !== undefined
const count = Number(single ? values.id : (values.per ?? 600))
if (
  !Number.isSafeInteger(count) ||
  count < (single ? 0 : 1) ||
  count > (single ? 2399 : 600) ||
  (single && values.per !== undefined)
)
  throw Error('Specify --per 1..600 or --id 0..2399')
const ids = single ? [count] : Array.from({ length: count * 4 }, (_, n) => n)
const cached = !single && !values.plain
fs.mkdirSync('.cache', { recursive: true })
const dir = fs.mkdtempSync('.cache/stress-')
const outfile = path.resolve(dir, 'worker.cjs')
const cachePlugin = {
  name: 'test-only-suit-cache',
  setup(build) {
    build.onLoad({ filter: /majiang-core[/\\]lib[/\\]xiangting\.js$/ }, ({ path }) => {
      const source = fs.readFileSync(path, 'utf8')
      const a = source.indexOf('function xiangting(shoupai)')
      const b = source.indexOf('function tingpai(')
      if (a < 0 || b < a) throw Error('Review test cache for this engine version')
      return {
        contents:
          source.slice(0, a) +
          fs.readFileSync('tests/stress/xiangting-cache.js', 'utf8') +
          '\n' +
          source.slice(b),
      }
    })
  },
}
async function run() {
  await require('esbuild').build({
    alias: require('./engine.cjs'),
    plugins: cached ? [cachePlugin] : [],
    stdin: { contents: require('./fixture.cjs')('stress', true), resolveDir: 'src' },
    bundle: true,
    platform: 'node',
    outfile,
  })
  console.log('Results', dir)
  let finished = 0,
    hands = 0,
    events = 0,
    failures = 0
  const pending = ids.slice()
  function launch() {
    const worker = new Worker(outfile)
    let current
    function next() {
      if (!pending.length) {
        worker.terminate()
        return
      }
      current = pending.shift()
      worker.postMessage(current)
    }
    worker.on('message', (row) => {
      if (row.n !== current) throw Error('Unexpected match ID')
      if (row.error) {
        failures++
        process.exitCode = 1
        fs.writeFileSync(dir + '/' + row.n + '.json', JSON.stringify(row, null, 2))
        delete row.log
        console.error('Replay: npm run test:stress -- --id ' + row.n, row.error)
      }
      fs.appendFileSync(dir + '/matches.jsonl', JSON.stringify(row) + '\n')
      hands += row.stats.qipai || 0
      events += row.events || 0
      finished++
      if (finished % 100 === 0 || finished === ids.length)
        console.log({ finished, hands, events, failures })
      next()
    })
    next()
  }
  for (let j = 0; j < Math.min(4, ids.length, require('node:os').availableParallelism()); j++) launch()
  process.on('beforeExit', () => {
    if (finished !== ids.length) throw Error('Incomplete test run')
  })
}
run()
