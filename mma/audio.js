// Cue offsets and lengths in seconds in a single mono audio sprite.
const clips = {
  menu: [0.1, 9.0],
  tick: [9.16667, 0.108],
  swoop: [9.34133, 0.62],
  found: [10.028, 2.64],
  walk: [12.73467, 5.21],
  prep: [18.01133, 24.62],
  tape: [42.698, 3.82],
  crowd: [46.58467, 12.74],
  beep: [59.39133, 0.22],
  bell: [59.678, 2.64],
  horn: [62.38467, 1.1],
  roar: [63.55133, 5.28],
  applause: [68.898, 8.03],
  step: [76.99467, 0.312],
  shuffle: [77.37333, 0.318],
  jab: [77.758, 0.2],
  hook: [78.02467, 0.33],
  cross: [78.42133, 0.208],
  slam: [78.696, 0.4],
  block: [79.16267, 0.246],
  knee: [79.47533, 0.304],
  clean: [79.846, 0.208],
  ko: [80.12067, 0.52],
}
export function mixer(cfg) {
  let ctx,
    buffer,
    bed,
    desired = '',
    loading,
    muted = false,
    lastTick = -1,
    lastCheer = -10
  const buses = {}
  const source = fetch(new URL('./soundtrack.mp3', import.meta.url))
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null)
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
  function unlock() {
    try {
      if (!ctx) {
        ctx = new AudioContext()
        for (const k of ['music', 'effects', 'clicks']) {
          buses[k] = ctx.createGain()
          buses[k].connect(ctx.destination)
        }
        update()
        loading = source
          .then((data) => data && ctx.decodeAudioData(data))
          .then((decoded) => {
            buffer = decoded
            if (buffer && desired) bed = play(desired, 1, 1, true)
          })
          .catch(() => {})
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch {}
  }
  function play(name, level = 1, rate = 1, loop = false) {
    if (!ctx || !clips[name]) return
    if (!buffer) {
      if (!loop && loading) {
        const at = performance.now()
        loading.then(() => {
          if (buffer && performance.now() - at < 300) play(name, level, rate)
        })
      }
      return
    }
    const [offset, length] = clips[name],
      t = ctx.currentTime
    if (name === 'tick') {
      if (t - lastTick < 0.055) return
      lastTick = t
    }
    if (name === 'roar') {
      if (t - lastCheer < 3.3) return
      lastCheer = t
    }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain()
    const bus = ['menu', 'prep', 'walk', 'tape'].includes(name)
      ? 'music'
      : ['tick', 'swoop', 'found'].includes(name)
        ? 'clicks'
        : 'effects'
    src.buffer = buffer
    src.playbackRate.value = rate
    src.connect(gain).connect(buses[bus])
    gain.gain.value = level
    if (loop) {
      src.loop = true
      src.loopStart = offset
      src.loopEnd = offset + length
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(level, t + 0.35)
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
    play(k, 1, 0.935 + Math.random() * 0.13)
    if (/Rocked|Knockdown|Counter/.test(e.msg)) play('roar', 0.61)
  }
  document.addEventListener('visibilitychange', () => {
    muted = document.hidden
    update()
  })
  for (const evt of ['keydown', 'pointerdown'])
    window.addEventListener(evt, unlock, true)
  return { play, update, ambient, impact, ready: () => !!buffer }
}
