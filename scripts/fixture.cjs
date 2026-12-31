const read = (file) => require('node:fs').readFileSync(file, 'utf8')
// ブラウザのイベント登録より前に、各テストを独立して実行する。
const parts = read('src/main.js').split('// BOOT_BROWSER')
if (parts.length !== 2) throw Error('Missing browser entry marker')
const stub = `const stub={style:{},append(){},remove(){},addEventListener(){}}
global.document={createElement:()=>stub,body:stub,querySelector:()=>stub,addEventListener(){}}`
module.exports = (test, audit = false) =>
  [
    stub,
    parts[0],
    audit ? read('tests/helpers/audit.js') : '',
    read(test === 'stress' ? 'tests/stress/stress.js' : 'tests/integration/' + test + '.test.js'),
  ].join('\n')
