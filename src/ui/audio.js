// 効果音は端末内で合成し、山の生成に使う乱数列に影響させない。
let ctx,
  master,
  enabled = true,
  seed = 13097
try {
  enabled = localStorage.getItem('ino.sound') !== 'off'
} catch {}
function unlock() {
  if (!enabled) return
  try {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return
      ctx = new Audio()
      master = ctx.createGain()
      master.connect(ctx.destination)
    }
    master.gain.value = 0.32
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  } catch {
    ctx = null
  }
}
export function initSound(button) {
  const update = () => {
    button.textContent = enabled ? '音 ON' : '音 OFF'
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? '効果音を消す' : '効果音を鳴らす'
  }
  button.onclick = () => {
    enabled = !enabled
    if (!enabled && master) master.gain.value = 0
    if (enabled) {
      unlock()
      sound('tile')
    }
    try {
      localStorage.setItem('ino.sound', enabled ? 'on' : 'off')
    } catch {}
    update()
  }
  update()
  document.addEventListener('click', unlock, true)
  document.addEventListener('touchend', unlock, { passive: true })
}
export function sound(kind, delay = 0, quiet = false) {
  if (!enabled || !ctx || ctx.state === 'closed') return
  const now = ctx.currentTime + delay
  function voice(f, end, length, gain, offset = 0, attack = 0.002, noise = false) {
    const t = now + offset,
      env = ctx.createGain(),
      src = noise ? ctx.createBufferSource() : ctx.createOscillator()
    let filter
    if (noise) {
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
      const samples = buf.getChannelData(0)
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
        samples[i] = seed / 2147483648 - 1
      }
      src.buffer = buf
      filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.8
      src.connect(filter).connect(env)
    } else src.connect(env)
    const freq = (filter || src).frequency
    freq.setValueAtTime(f, t)
    freq.exponentialRampToValueAtTime(end, t + length)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(gain * (quiet ? 0.4 : 1), t + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, t + length)
    env.connect(master)
    src.start(t)
    src.stop(t + length + 0.005)
  }
  if (kind === 'tile') {
    voice(3400, 1300, 0.063, 0.8, 0, 0.001, true)
    voice(1160, 830, 0.055, 0.38)
    voice(390, 170, 0.088, 0.48, 0.003)
    voice(2150, 1770, 0.044, 0.18, 0.018)
  } else if (kind === 'awaken' || kind === 'summit') {
    const high = kind === 'summit'
    voice(180, 35, 1.12, 0.86)
    voice(5800, 260, 0.62, 0.64, 0.015, 0.008, true)
    voice(320, high ? 7800 : 4900, 1.1, 0.65, 0.1, 0.32, true)
    for (const f of high ? [612, 1162, 2684, 4150] : [415, 901, 1942])
      voice(f, f * 0.99, 1.45, 0.105, 0.24, 0.01)
  } else if (kind === 'cast') {
    voice(420, 6000, 0.52, 0.72, 0, 0.16, true)
    voice(160, 48, 0.54, 0.58, 0.145)
    voice(2230, 2248, 0.64, 0.16, 0.15)
    voice(3452, 3434, 0.55, 0.1, 0.15)
  } else {
    const ron = kind === 'ron'
    voice(ron ? 280 : 185, 46, 0.82, 0.78)
    voice(4700, 320, 0.75, 0.92, 0.01, 0.012, true)
    voice(520, 4200, 0.95, 0.54, 0, 0.21, true)
    for (const [i, f] of [758, 1211, 1844, 2932].entries())
      voice(f, f * (ron ? 0.95 : 1.025), 1.22 - i * 0.11, 0.23 / (i + 1), 0.035, 0.016)
  }
}
