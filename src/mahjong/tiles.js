export function tileName(p) {
  const s = p[0],
    n = +p[1] || 5
  return s === 'z'
    ? ' 東南西北白發中'[n]
    : (p[1] === '0' ? '赤' : '') + n + { s: '索', p: '筒', m: '萬' }[s]
}
export function tile(p) {
  if (!p) return '<em class="back"></em>'
  return `<em title="${tileName(p)}" class="face-${p.slice(0, 2)}"></em>`
}
export function list(str) {
  return [...str.matchAll(/([mpsz])([0-9+=-]+)/g)].flatMap(([, s, d]) =>
    [...d.replace(/\D/g, '')].map((n) => s + n),
  )
}
