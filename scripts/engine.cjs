// バージョンを固定したMITライブラリは作業用コピーだけに変更を加える。
// 三麻でも同種牌は4枚、風牌は4種類、カンは最大4回、王牌は14枚のまま。
const fs = require('node:fs')
const path = require('node:path')
const root = '.cache/engine/@kobalab/'
const alias = {}
for (const [name, version] of [
  ['majiang-core', '1.4.1'],
  ['majiang-ai', '1.3.0'],
]) {
  const pkg = '@kobalab/' + name
  if (
    require('../package.json').dependencies[pkg] !== version ||
    require('../node_modules/' + pkg + '/package.json').version !== version
  )
    throw Error('Review engine adaptation for ' + pkg)
  fs.cpSync('node_modules/' + pkg + '/lib', root + name + '/lib', { recursive: true })
  alias[pkg] = path.resolve(
    root + name + '/lib/' + (name === 'majiang-core' ? 'index' : 'player') + '.js',
  )
}
function adapt(name, changes) {
  const file = root + 'majiang-' + name + '.js'
  let code = fs.readFileSync(file, 'utf8')
  const tablePath = path.relative(path.dirname(file), 'src/mahjong/table.cjs').split(path.sep).join('/')
  const imports = ['"use strict";', '"use strict";\nconst table = require("' + tablePath + '");']
  for (const [before, after] of [imports, ...changes]) {
    const next = code.replaceAll(before, after)
    if (next === code) throw Error('Missing engine pattern in ' + name + ' ' + before)
    code = next
  }
  fs.writeFileSync(file, code)
}
const loop = [' < 4;', ' < table.size;']
const wrap = ['% 4', '% table.size']
const seats = [
  /\[(?:0,0,0,0| 0, 0, 0, 0 | 1, 1, 1, 1 | 0, 1, 2, 3 |0,1,2,3|'','','','')\]/g,
  '$&.slice(0,table.size)',
]
adapt('core/lib/game', [
  loop,
  wrap,
  seats,
  ["['私','下家','対面','上家']", "table.sanma ? ['私','下家','上家'] : $&"],
  ['.length < 4)', '.length < table.size)'],
  [' * 4 - 1', ' * table.size - 1'],
  ['Math.random() * 4', 'Math.random() * table.size'],
  ['model.zhuangfeng * 4', 'model.zhuangfeng * table.size'],
  ['model.jushu / 4', 'model.jushu / table.size'],
  ['== 3 ? 4', '== 3 ? table.size'],
  ['30000', 'table.target'],
  ["'_+=-'", 'table.dirs'],
  ["'_-=+'", 'table.callers'],
  ['(4 + model.lunban', '(table.size + model.lunban'],
  ['this._fengpai  = this._rule', 'this._fengpai  = !table.sanma && this._rule'],
  ['model.lunban == 3', 'model.lunban == table.size-1'],
  ['n_tingpai < 4', 'n_tingpai < table.size'],
  ['(4 - n_tingpai)', '(table.size - n_tingpai)'],
  ['paishu < 4', 'paishu < table.size'],
  ['? 12000', '? 4000*(table.size-1)'],
  ['?  8000', '? 4000+2000*(table.size-2)'],
  // 依存先の同時ロン制限は通常の打牌にしか適用されない。
  // 加槓への搶槓でも3人が和了を宣言したら途中流局にする。
  [
    /reply_gang\(\) \{[\s\S]*?(?= {8}if \(this\._hule\.length\) \{)/g,
    `$&        if (this._hule.length === 3 && this._rule['最大同時和了数'] === 2) {
            const hands = model.shoupai.map((hand, seat) =>
                this._hule.includes(seat) ? hand.toString() : '');
            return this.delay(() => this.pingju('三家和', hands));
        }
`,
  ],
])
adapt('core/lib/board', [
  loop,
  wrap,
  seats,
  ['136 - 13 * 4 - 14', 'table.draws'],
  [' + 4 -', ' + table.size -'],
])
adapt('core/lib/shan', [
  [
    'let s = p[0],',
    'if(table.sanma && p[0]==="m") return p==="m1" ? "m9" : "m1";\n        let s = p[0],',
  ],
  ['for (let i = 0; i < 4; i++)', 'if(!table.has(s,n)) continue;\n                $&'],
])
adapt('core/lib/shoupai', [
  ['get_chi_mianzi(p, check = true) {', '$&\n        if(table.sanma) return [];'],
])
adapt('core/lib/xiangting', [
  ['let n_xiangting = f_xiangting(shoupai);', '$&\n    const melds = table.meldCounts(shoupai._fulou);'],
  [
    'if (bingpai[n] >= 4) continue;',
    'if (!table.has(s,n) || bingpai[n] + (melds?.[s+n] || 0) >= 4) continue;',
  ],
])
adapt('core/lib/hule', [
  loop,
  wrap,
  seats,
  ["'-': 3}", "'-': table.size-1}"],
  ['zhuangjia * 3', 'zhuangjia * (table.size-1)'],
  ['sanjia * 2', 'sanjia * (table.size-2)'],
  ['defen     + chang * 300', 'defen + chang * 100 * (table.size-1)'],
])
adapt('ai/lib/player', [
  wrap,
  [' + 4 -', ' + table.size -'],
  ["['','+','=','-']", 'table.dirs'],
  ['(4 + this._model', '(table.size + this._model'],
])
adapt('ai/lib/suanpai', [
  loop,
  ['this._n_zimo = 70', 'this._n_zimo = table.draws'],
  ['this._n_zimo -= 4', 'this._n_zimo -= table.size'],
  ['this._n_zimo += 4', 'this._n_zimo += table.size'],
  ['m: [hongpai.m', 'm: table.sanma ? [0,4,0,0,0,0,0,0,0,4] : [hongpai.m'],
])
module.exports = alias
