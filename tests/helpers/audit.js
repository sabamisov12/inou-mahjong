// 全席で乱数を固定したCPUを使い、実際の審判処理で対局を進める。
const assert = require('node:assert/strict')
let seed = 20261231
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
let events = 0
class CheckedMatch extends Match {
  add_paipu(entry) {
    super.add_paipu(entry)
    const board = this.model
    const tiles = [...board.shan._pai]
    for (const h of board.shoupai) tiles.push(...list(h.toString()))
    for (const he of board.he) for (const p of he._pai) if (!/[+=-]$/.test(p)) tiles.push(p.slice(0, 2))
    if (entry.qipai) {
      this.stock = tiles.slice().sort()
      assert.equal(tiles.length, table.sanma ? 108 : 136)
      assert.equal(board.shan.paishu, table.draws)
      assert.deepEqual(
        [...board.player_id].sort(),
        Array.from({ length: table.size }, (_, i) => i),
      )
      assert.equal(
        board.defen.reduce((a, v) => a + v, 0) + 1000 * board.lizhibang,
        table.initial * table.size,
      )
      assert(board.jushu < table.size && board.zhuangfeng < Math.max(mode, 1))
    }
    assert.deepEqual(tiles.sort(), this.stock, JSON.stringify(entry))
    events++
  }
}
let stats, activations
function resetAudit() {
  stats = {}
  events = 0
  activations = Array(8).fill(0)
}
const sum = (arr) => arr.reduce((a, v) => a + v, 0)
announce = (e) => {
  assert(enabled && e.id >= 0 && e.id < table.size && e.power === cpu[e.id])
  assert([0, 1, 2].includes(e.stage))
  if (!e.follow) activations[e.power]++
  if (e.incoming?.length) game.incoming = { id: e.id, draw: e.incoming[0] }
}
class Audit extends CheckedMatch {
  add_paipu(entry) {
    super.add_paipu(entry)
    const board = this.model
    const k = Object.keys(entry)[0],
      a = entry[k]
    stats[k] = (stats[k] || 0) + 1
    assert(events < 30000 && stats.qipai <= 120, 'progress guard')
    assert(board.shan.paishu >= 0 && board.shan.paishu <= table.draws)
    if (a.l != null) assert(board.player_id[a.l] != null)
    if (entry.qipai) {
      assert(this.stock.every((p) => !table.sanma || !/^m[02-8]/.test(p)))
      const seen = {}
      for (const p of this.stock) seen[normalize(p)] = (seen[normalize(p)] || 0) + 1
      assert(Object.values(seen).every((n) => n === 4))
      for (const suit of 'mps')
        assert.equal(this.stock.filter((p) => p === suit + '0').length, this._rule.赤牌[suit])
    }
    if (entry.zimo || entry.gangzimo) {
      if (this.incoming) {
        assert.deepEqual(this.incoming, { id: board.player_id[a.l], draw: a.p })
        this.incoming = null
      }
    }
    if (entry.hule || entry.pingju) {
      assert.equal(a.fenpei.length, table.size)
      assert(a.fenpei.every(Number.isSafeInteger))
      if (entry.hule) {
        assert(a.defen > 0 && a.hupai.length > 0 && a.fenpei[a.l] >= a.defen)
        assert.equal(sum(a.fenpei), 1000 * board.lizhibang)
        if (a.baojia != null) {
          stats.ron = (stats.ron || 0) + 1
          assert(a.baojia !== a.l && a.fenpei[a.baojia] < 0)
        }
      } else assert.equal(sum(a.fenpei), 0)
    }
    if (entry.dapai && a.p.includes('*')) stats.riichi = (stats.riichi || 0) + 1
    if (entry.fulou && table.sanma) assert.equal(new Set(a.m.replaceAll('0', '5').match(/\d/g)).size, 1)
  }
}

function checkRecord(record, rules) {
  const ids = Array.from({ length: table.size }, (_, id) => id)
  assert(!game.incoming)
  assert.deepEqual(
    record.rank.slice().sort(),
    ids.map((id) => id + 1),
  )
  assert.equal(record.defen.length, table.size)
  assert.equal(sum(record.defen), table.initial * table.size)
  for (const i of ids)
    for (const j of ids) {
      if (record.defen[i] > record.defen[j]) assert(record.rank[i] < record.rank[j])
    }
  assert(record.log.length === stats.qipai && record.log.length > 0)
  if (!mode) assert.equal(record.log.length, 1)
  for (const round of record.log) {
    assert(round.at(-1).hule || round.at(-1).pingju)
    assert(round.filter((e) => e.hule).length <= rules.最大同時和了数)
  }
}
