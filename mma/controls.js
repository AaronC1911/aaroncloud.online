// Keyboard and mouse pages transcribed from the supplied settings recording.
export const guide = {
  Basics: [
    'Fight mode|X',
    'Move|W A S D',
    'Switch target|Wheel / teams tap R',
    'Switch stance|Y',
    'First person|P',
    'Taunt|1 / 2 / 3',
    'All controls|H',
  ],
  Punches: [
    'Jab|LMB',
    'Cross|RMB',
    'Hooks|Q / E',
    'Overhands|Hold Q / E',
    'Elbows|Double-tap Q / E',
    'Uppercuts|Z / C',
    'To the body|Shift + punch',
  ],
  Kicks: [
    'Round kicks|F / V',
    'Teeps|Hold F / V',
    'Head kicks|Shift + kick',
    'Leg kicks|Ctrl or R + kick',
    'Low kick|Double-tap F / V',
    'Signature move|Bar full tap R · pick J',
  ],
  Defense: [
    'Block|Hold Space',
    'Body block|Shift + Space',
    'Slip|Double-tap W A S D',
    'Catch a kick|Shift + Space as it lands',
    'Sweep|Kick caught F / V',
  ],
  Clinch: [
    'Clinch|Tap G',
    'Collar tie|Double-tap G',
    'Move him|W A S D',
    'Hooks|LMB / RMB',
    'Knees|F / V',
    'Lock|Hold Space',
    'Push off|Hold Shift + A',
    'Let go|In control G',
  ],
  Transitions: [
    'Body lock|Hold Shift + S',
    'Thai clinch|Collar tie hold Shift + W',
    'Take his back|Body lock hold Shift + S',
    'Takedown|Hold Shift + D',
    'Escape his lock|Hold Shift + S',
  ],
  Takedowns: [
    'Shoot|G + Shift',
    'Lift|Release Shift',
    'Slam|Release G',
    'Set down|Lifted Shift',
    'Sprawl|Shift + Space as they shoot',
  ],
  Ground: [
    'Posture up|On top hold W',
    'Ground and pound|Postured up Q / E',
    'Hold him down|On top hold Space',
    'Submission|On top R',
    'Push him off|Under him hold S',
    'Escape|Under him Shift + S',
    'Scoot|W / S',
    'Get up|G',
  ],
  Emotes: [
    'Taunts|1 / 2 / 3',
    'Pick a celebration|1 / 2 / 3',
    'Menu emote wheel|B',
    'Menu celebrations|1 / 2 / 3',
    'Menu taunts|4 / 5 / 6',
  ],
  Browser: [
    'Pause / back|Esc / Backspace',
    'Feint|MMB',
    'Check leg kick|Timed Shift + Space',
    'Cycle signature|J',
    'Skip sequence|Space',
  ],
}
const gestures = ['q', 'e', 'f', 'v']
export const buttons =
  'w a s d x r y p 1 2 3 h q e z c f v j g lmb rmb mmb shift control space'.split(
    ' ',
  )
export const token = (k) => (k === ' ' ? 'space' : k.toLowerCase())
export const nameKey = (k) => (k === 'control' ? 'CTRL' : k.toUpperCase())
export function label(cfg, k) {
  return nameKey(buttons.find((code) => (cfg.binds[code] || code) === k) || k)
}
export function bind(cfg, logical, code) {
  const old = buttons.find((k) => (cfg.binds[k] || k) === logical)
  if (logical === 'p' || code === 'p' || !old || !buttons.includes(code))
    return false
  cfg.binds[old] = cfg.binds[code] || code
  cfg.binds[code] = logical
  return true
}
export function keyMarkup(cfg, text) {
  return text.replace(/\b(?:[A-Z123]|Ctrl|Space|[LRM]MB)\b/g, (key) => {
    const k = key === 'Ctrl' ? 'control' : token(key)
    return k === 'p'
      ? '<kbd>P</kbd>'
      : buttons.includes(k)
        ? '<button data-bind="' + k + '">' + label(cfg, k) + '</button>'
        : '<kbd>' + key + '</kbd>'
  })
}
export function gamepad(cfg, now = () => performance.now()) {
  const down = new Set(),
    taps = new Map(),
    pending = new Map()
  let queue = [],
    slip = '',
    until = 0,
    timed = 0,
    rUsed = false,
    shot = false,
    pick = 0
  function send(key, side, body = false, which = pick) {
    if (!key) return
    if (queue.length < 4) queue.push({ key, side, body, pick: which })
  }
  function clear() {
    down.clear()
    taps.clear()
    pending.clear()
    queue = []
    slip = ''
    until = timed = 0
    shot = false
    rUsed = false
  }
  function contact(k, hold, meta) {
    const { side, body, low } = meta
    if (k === 'q' || k === 'e') send(hold ? 'overhand' : 'hook', side, body)
    else send(low ? 'h' : body ? 'y' : hold ? 't' : 'round', side)
  }

  function tick() {
    for (const [k, data] of pending)
      if (now() - data.time >= 185) {
        contact(k, true, data)
        pending.delete(k)
        taps.delete(k)
      }
  }
  function press(code, a, teams) {
    const k = cfg.binds[code] || code
    if (down.has(k)) return
    down.add(k)
    const time = now(),
      again = time - (taps.get(k) ?? -Infinity) < 255
    if (again) taps.delete(k)
    else taps.set(k, time)
    const has = (key) => down.has(key),
      body = has('shift'),
      low = has('control') || has('r')
    const side = ['q', 'f', 'z', 'lmb'].includes(k) ? 0 : 1
    if ((k === 'space' || k === 'shift') && body && has('space'))
      timed = time + 185
    if (k === 'r') {
      rUsed = a.mode === 'top'
      if (rUsed) send('g')
    } else if (k === 'j' && a.mode === 'free') pick = (pick + 1) % 3
    else if (['w', 'a', 's', 'd'].includes(k)) {
      if (again && a.mode === 'free') {
        slip = { a: 'q', d: 'e', w: 'shift', s: 'shift' }[k]
        until = time + 285
      }
    } else if (
      k === 'g' ||
      (k === 'shift' && a.mode === 'free' && has('g') && !shot)
    ) {
      if (a.mode === 'bottom') send('getUp')
      else if (['top', 'caught', 'clinch'].includes(a.mode)) {
        if (!a.grapple) send('v')
      } else if (body) {
        shot = true
        send('charge')
      } else send(again ? 'collar' : 'g')
    } else if (k === 'lmb' || k === 'rmb') {
      if (a.mode === 'clinch') send('inside', side, body)
      else if (a.mode === 'top') send('ground', side)
      else send(side ? 'k' : 'j', side, body)
    } else if (gestures.includes(k)) {
      const kick = k === 'f' || k === 'v'
      if (a.mode === 'top' && !kick) send('ground', side)
      else if (a.mode === 'catch' && kick) send('sweep', side)
      else if (a.mode === 'clinch' && kick) send('knee', side)
      else if (a.mode === 'free') {
        if (kick && low) rUsed = true
        if (again) send(kick ? 'h' : 'elbow', side, body)
        else if (kick && (body || low)) send(low ? 'h' : 'y', side)
        else pending.set(k, { time, side, body, low })
      }
    } else if (k === 'z' || k === 'c') send('uppercut', side, body)
    else if (k === 'mmb') send('o')
    else if (k === 'x') send('loose')
    else if (k === 'y') send('x')
    else if (['1', '2', '3'].includes(k)) send('emote', 0, false, +k - 1)
    else if (k === 'tab' && teams) send('tab')
  }
  function up(code, a, teams) {
    const k = cfg.binds[code] || code
    if (!down.delete(k)) return
    if (pending.has(k)) {
      contact(k, now() - pending.get(k).time >= 185, pending.get(k))
      pending.delete(k)
    }
    if (k === 'g') shot = false
    if (
      k === 'r' &&
      !rUsed &&
      a.mode === 'free' &&
      (teams || a.signature >= 100)
    )
      send(teams ? 'tab' : 'signature')
  }
  function sample(a, t, yaw, touch) {
    tick()
    const has = (k) => down.has(k),
      keys = [...touch]
    for (const k of ['w', 'a', 's', 'd']) if (has(k)) keys.push(k)
    if (has('space')) keys.push(' ')
    if (has('shift')) keys.push('lift')
    if (has('shift') && has('space')) {
      keys.push('shift')
      if (now() < timed) keys.push('timed')
    }
    if (has('g')) keys.push('holdShot')
    if (now() < until) keys.push(slip)
    if (a.mode === 'top' && has('w')) keys.push('post')
    if (a.mode === 'bottom' && has('s')) keys.push('push')
    if (a.mode === 'clinch') {
      if (has('space')) keys.push('lock')
      if (has('shift')) {
        keys.push('shift')
        if (has('s')) keys.push(t.grip >= 2 ? 'freeLock' : 'bodyLock')
        if (has('w')) keys.push('thai')
        if (has('a')) keys.push('break')
        if (has('d')) keys.push('trip')
      }
    }
    return { keys, yaw, ...queue[0] }
  }
  return {
    press,
    up,
    clear,
    sample,
    send,
    consume: () => queue.shift(),
    choice: () => ['Overhand', 'High kick', 'Uppercut'][pick],
  }
}
