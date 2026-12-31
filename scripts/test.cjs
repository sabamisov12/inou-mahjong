const fs = require('node:fs')
const { buildSync } = require('esbuild')
const { execFileSync } = require('node:child_process')
const read = (file) => fs.readFileSync(file, 'utf8')
const fixture = require('./fixture.cjs')
fs.mkdirSync('.cache', { recursive: true })
const standalone = ['rules', 'catalog', 'engine', 'boundaries']
const integrated = ['predraw', 'ridge', 'notifications', 'sanma', 'abilities', 'matches']
const all = [...standalone, ...integrated]
const requested = process.argv.slice(2)
for (const test of requested.length ? requested : all) {
  if (!all.includes(test)) throw Error('Unknown test ' + test)
  const contents = integrated.includes(test)
    ? fixture(test, test === 'matches')
    : read('tests/unit/' + test + '.test.js')
  const outfile = '.cache/' + test + '.cjs'
  buildSync({
    alias: require('./engine.cjs'),
    stdin: { contents, resolveDir: integrated.includes(test) ? 'src' : 'tests/unit' },
    bundle: true,
    platform: 'node',
    outfile,
  })
  execFileSync(process.execPath, [outfile], { stdio: 'inherit' })
}
