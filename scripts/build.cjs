const fs = require('node:fs')
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const { dependencies } = require('../package.json')
const read = (path) => fs.readFileSync(path, 'utf8')
const write = (path, text) => fs.writeFileSync(path, text)

// 許諾文を配布元の版と照合し、想定外の更新があればビルドを止める。
const grants = Object.entries(dependencies).map(([name, version]) => {
  const root = 'node_modules/' + name
  const pkg = JSON.parse(read(root + '/package.json'))
  assert.equal(pkg.version, version)
  assert.equal(pkg.license, 'MIT')
  const license = read('licenses/' + name.split('/')[1] + '.txt')
  assert.equal(license, read(root + '/LICENSE'))
  return [
    name + ' ' + version,
    pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, ''),
    license,
  ].join('\n')
})
const notices = [
  ...grants,
  read('assets/tiles/SOURCE.txt'),
  read('licenses/tiles.md'),
  'Sound effects\nSynthesized locally with Web Audio. No recordings or music are bundled.\n',
].join('\n\n')
const result = buildSync({
  alias: require('./engine.cjs'),
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  metafile: true,
  write: false,
  banner: { js: '/*!\n' + grants.join('\n') + '\n*/' },
})
const js = result.outputFiles[0].text
const packages = new Set()
for (const file of Object.keys(result.metafile.inputs)) {
  if (file.startsWith('src/')) continue
  const name = Object.keys(dependencies).find((n) => file.startsWith('.cache/engine/' + n + '/'))
  assert(name && !file.slice(13).includes('node_modules/'), 'Unreviewed input ' + file)
  packages.add(name)
}
assert.deepEqual(packages, new Set(Object.keys(dependencies)))
const images = new Set()
const css = read('src/style.css').replace(/\.\.\/assets\/tiles\/([a-z0-9]+\.svg)/g, (_, name) => {
  const svg = read('assets/tiles/' + name)
  assert(!/<script|<foreignObject|\bon\w+\s*=|(?:href|src)=["'](?!#)/i.test(svg), name)
  images.add(name)
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
})
assert.equal(images.size, 39)
const html = read('src/index.html')
const offlineJS = js
  .replace('notices.txt', 'data:text/plain;base64,' + Buffer.from(notices).toString('base64'))
  .replace('target="_blank"', 'download="notices.txt"')
const offline = html
  .replace(/<link rel="stylesheet" href="style.css"\s*\/?>/, () => '<style>' + css + '</style>')
  .replace('<script src="game.js"></script>', () => '<script>' + offlineJS + '</script>')
assert(
  offline.includes('download="notices.txt"') &&
    offline.includes('<style>') &&
    offline.includes('data:text/plain;base64,'),
)
for (const folder of ['dist', 'offline']) fs.mkdirSync(folder, { recursive: true })
write('dist/index.html', html)
write('dist/game.js', js)
write('dist/style.css', css)
write('dist/notices.txt', notices)
write('offline/inou-mahjong.html', offline)
console.log('Built dist/ and offline/ with verified MIT notices and', images.size, 'tile SVGs')
