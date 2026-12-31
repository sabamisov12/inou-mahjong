// 人数、異能の有無、対局形式の全組み合わせで終局まで牌の内訳と点数を検証する。
let totalEvents = 0
for (table.size of [4, 3]) {
  for (enabled of [true, false]) {
    for (mode of [0, 1, 2]) {
      profiles = drawProfiles(loadProfiles())
      profiles[-1] = { style: 4, level: 1 }
      cpu = enabled ? Array.from({ length: table.size }, (_, i) => (mode * 3 + i) % 8) : null
      const rules = gameRules(
        { ...tableRules, open: enabled, late: enabled, red: enabled, ron: mode + 1 },
        mode,
      )
      resetAudit()
      game = new Audit(
        Array.from({ length: table.size }, () => new Rival()),
        null,
        rules,
        'test',
      )
      b = game.model
      game.do_sync()
      const record = game._paipu
      checkRecord(record, rules)
      totalEvents += events
      console.log(
        table.size,
        enabled ? 'powers' : 'plain',
        ['single', 'east', 'half'][mode],
        record.log.length,
        'hands',
      )
    }
  }
}
console.log(totalEvents, 'events checked for tile conservation')
