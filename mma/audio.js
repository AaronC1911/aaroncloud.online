// Cue offsets and lengths in seconds in a single mono audio sprite.
const clips = {
  crowd: [0.1, 12.74],
  beep: [12.90667, 0.22],
  bell: [13.19333, 2.64],
  horn: [15.9, 1.1],
  roar: [17.06667, 5.28],
  applause: [22.41333, 8.03],
  step: [30.51, 0.312],
  shuffle: [30.88867, 0.318],
  jab: [31.27333, 0.2],
  hook: [31.54, 0.33],
  cross: [31.93667, 0.208],
  slam: [32.21133, 0.4],
  block: [32.678, 0.246],
  knee: [32.99067, 0.304],
  clean: [33.36133, 0.208],
  ko: [33.636, 0.52],
}
export function mixer(cfg) {
  let ctx,
    bed,
    desired = '',
    muted = document.hidden,
    lastTick = -1,
    lastCheer = -10
  const buses = {},
    buffers = {}
  // Start both downloads and decoding during boot, even on autoplay-restricted browsers.
  function prepare() {
    try {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      for (const name of ['music', 'effects', 'clicks']) {
        buses[name] = ctx.createGain()
        buses[name].connect(ctx.destination)
      }
      update()
      for (const [name, path] of [
        ['menu', 'music.mp3'],
        ['crowd', 'soundtrack.mp3?v=4'],
      ])
        fetch(new URL(path, import.meta.url))
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
          .then((data) => ctx.decodeAudioData(data))
          .then((decoded) => {
            buffers[name] = decoded
            if (desired === name && !bed) bed = play(name, 1, 1, true)
          })
          .catch(() => {})
      const noise = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * 0.55),
        ctx.sampleRate,
      )
      const d = noise.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = 2 * Math.random() - 1
      buffers.noise = noise
    } catch {}
  }
  function unlock() {
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  // Dry transients have no recorded menu, background music or reverb.
  function soundFX(bus, level, hz, end, length, noise = false, delay = 0) {
    const src = noise ? ctx.createBufferSource() : ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + delay
    let pitch = src.frequency
    if (noise) {
      src.buffer = buffers.noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      pitch = filter.frequency
      src.connect(filter).connect(gain)
    } else src.connect(gain)
    pitch.setValueAtTime(hz, t)
    pitch.exponentialRampToValueAtTime(end, t + length)
    gain.connect(buses[bus])
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(
      level,
      t + Math.min(0.0015 + length * 0.007, 0.008),
    )
    gain.gain.exponentialRampToValueAtTime(0.00001, t + length)
    src.start(t)
    src.stop(t + length + 0.002)
  }
  function update() {
    if (!ctx) return
    for (const name in buses) {
      const gain =
        cfg.audio && !muted && (name !== 'music' || cfg.menuMusic)
          ? (cfg.master * cfg[name]) / 100
          : 0
      buses[name].gain.setTargetAtTime(gain, ctx.currentTime, 0.025)
    }
  }
  function play(name, level = 1, rate = 1, loop = false) {
    if (!ctx) return
    const t = ctx.currentTime
    if (name === 'tick') {
      if (ctx.state !== 'running' || t - lastTick < 0.048) return
      lastTick = t
      soundFX('clicks', 0.14 * level, 3700, 1800, 0.023, true)
      soundFX('clicks', 0.058 * level, 1280, 700, 0.031)
      return
    }
    if (name === 'swoop' || name === 'found') {
      soundFX('clicks', 0.18 * level, 1400, 120, 0.42, true)
      soundFX('clicks', 0.15 * level, 150, 48, 0.34)
      if (name === 'found')
        for (const [i, f] of [330, 495, 660].entries())
          soundFX('clicks', 0.076, f, f, 0.73, false, 0.075 * i)
      return
    }
    const musical = name === 'menu'
    const buffer = buffers[musical ? 'menu' : 'crowd']
    if (!buffer || (!musical && !clips[name])) return
    const [offset, length] = musical ? [0, buffer.duration] : clips[name]
    if (name === 'roar') {
      if (t - lastCheer < 3.3) return
      lastCheer = t
    }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain()
    const bus = musical ? 'music' : 'effects'
    src.buffer = buffer
    src.playbackRate.value = rate
    src.connect(gain).connect(buses[bus])
    gain.gain.value = level
    if (loop) {
      src.loop = true
      src.loopStart = offset
      src.loopEnd = offset + length
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(level, t + 0.035)
      src.start(t, offset)
    } else src.start(t, offset, length)
    return () => {
      const t = ctx.currentTime
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, 0.045)
      src.stop(t + 0.24)
    }
  }
  function ambient(name) {
    if (name === 'prep') name = 'menu'
    if (desired === name) return
    bed?.()
    desired = name
    bed = name ? play(name, 1, 1, true) : null
  }
  function impact(e) {
    if (!e.force) return
    const k =
      e.msg === 'Knockout' || e.msg === 'Body TKO'
        ? 'ko'
        : /Blocked|Checked/.test(e.msg)
          ? 'block'
          : /Slam|Takedown|Knockdown/.test(e.msg)
            ? 'slam'
            : e.force < 0.29
              ? 'jab'
              : e.force > 0.74
                ? 'hook'
                : ['clean', 'cross', 'knee'][e.id % 3]
    if (ctx) {
      const body = k === 'knee' || k === 'slam',
        force = Math.min(1, e.force + 0.16)
      soundFX('effects', 0.21 * force, body ? 119 : 170, 48, 0.175)
      soundFX('effects', 0.27 * force, body ? 1700 : 3900, 760, 0.083, true)
    }
    play(k, 0.94, 0.935 + Math.random() * 0.13)
    if (/Rocked|Knockdown|Counter/.test(e.msg)) play('roar', 0.61)
  }
  document.addEventListener('visibilitychange', () => {
    muted = document.hidden
    update()
  })
  prepare()
  for (const evt of ['keydown', 'pointerdown'])
    window.addEventListener(evt, unlock, true)
  return {
    play,
    update,
    ambient,
    impact,
    ready: () => !!(buffers.menu && buffers.crowd),
  }
}
