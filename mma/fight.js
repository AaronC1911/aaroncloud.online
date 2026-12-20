// Metres, kilograms and seconds. The simulation advances at 60 Hz on the host.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  rand = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)]
export const divisions = [
  'Lightweight',
  'Welterweight',
  'Middleweight',
  'Heavyweight',
  'Super Heavyweight',
]
export const styles = [
  'All-rounder',
  'Boxer',
  'Kickboxer',
  'Wrestler',
  'Counter',
  'Pressure',
]
export const names = [
  'R. Torres',
  'Kai Brooks',
  'Hugo Vale',
  'J. Park',
  'Alex Silva',
  'Theo King',
  'Mo Rivers',
  'Leon Fox',
  'Eli West',
  'Max Tran',
]
import { cosmetics, cosmeticLimits } from './likeness.js?v=4'
export const base = {
  ...cosmetics,
  height: 180,
  muscle: 55,
  fat: 16,
  shoulders: 0,
  arms: 0,
  legs: 0,
  guard: 0,
  stance: 0,
  skin: 0,
  hair: 1,
  dye: 1,
  beard: 0,
  eyes: 0,
  brow: 0,
  paint: 0,
  tattoo: 0,
  shorts: 2,
  pattern: 0,
  gloves: 2,
  mitt: 0,
  wrap: 2,
  trim: 6,
  title: 0,
  style: 0,
}
export const ranges = [
  [120, 155],
  [156, 172],
  [173, 205],
  [206, 240],
  [241, 405],
]
export const limits = {
  height: [163, 203],
  muscle: [0, 100],
  fat: [4, 40],
  shoulders: [-12, 12],
  arms: [-10, 10],
  legs: [-10, 10],
  guard: [0, 4],
  stance: [0, 1],
  skin: [0, 5],
  hair: [0, 4],
  dye: [0, 5],
  beard: [0, 3],
  eyes: [0, 2],
  brow: [0, 2],
  paint: [0, 3],
  tattoo: [0, 3],
  pattern: [0, 3],
  mitt: [0, 2],
  title: [0, 5],
  style: [0, 5],
  ...cosmeticLimits,
}
export function build(data = base) {
  const b = { ...base }
  for (const k in b)
    if (Number.isInteger(data?.[k]))
      b[k] = clamp(data[k], ...(limits[k] || [0, 7]))
  const { height: h, muscle: m, fat: f, shoulders: w, arms: u, legs: l } = b
  const frame =
    (h / 180) ** 2 *
    (52 + 0.36 * m + 0.5 * f + 0.17 * w + 0.056 * u + 0.112 * l)
  // Extend the upper end of the build curve without moving middleweight presets.
  const kg = clamp(
    frame + Math.max(0, frame - 95) ** 2 * 0.026,
    120 / 2.20462,
    405 / 2.20462,
  )
  const lbs = Math.round(kg * 2.20462)
  return {
    ...b,
    lbs,
    mass: kg,
    reach: Math.round(h * (1.024 + u * 0.0068 + w * 0.0019)),
    kickReach: (h / 180) * (1 + l * 0.008),
    power: 0.68 + kg * 0.0026 + m * 0.0024 + w * 0.002,
    speed: clamp(1.04 - (kg - 80) * 0.004 + m * 0.0004 - u * 0.001, 0.74, 1.2),
    cardio: clamp(1.27 - kg * 0.002 - f * 0.004 - m * 0.001, 0.62, 1.2),
    division: ranges.findIndex(([, max]) => lbs <= max),
  }
}
// Camera look direction projected onto the mat. The right vector is perpendicular to it.
export function cameraMotion(yaw, forward, right) {
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw)
  return [forward * sn - right * cs, forward * cs + right * sn]
}
export function strikingSide(a, m) {
  if (m && m === a.move && a.side >= 0) return a.side
  return ['jab', 'hook', 'feint', 'inside', 'teep'].includes(m)
    ? a.lead
    : 1 - a.lead
}
// Preserve appearance, stance and proportions. Move the three body sliders
// together toward the closest end of the scale until the fighter qualifies.
export function fitClass(data, division) {
  const b = build(data)
  if (b.division === division) return b
  const end = +(b.division < division)
  const [min, max] = ranges[division]
  const target = min + (max - min) * rand(0.18, 0.82)
  let best = b
  for (let i = 1; i <= 100; i++) {
    const next = { ...b }
    for (const k of ['height', 'muscle', 'fat'])
      next[k] = Math.round(b[k] + ((limits[k][end] - b[k]) * i) / 100)
    const candidate = build(next)
    if (Math.abs(candidate.lbs - target) < Math.abs(best.lbs - target))
      best = candidate
  }
  return best
}

export function opponent(b, open = false) {
  let other
  for (let i = 0; i < 70; i++) {
    other = build({
      height: Math.round(rand(160, 202)),
      muscle: Math.floor(rand(18, 98)),
      fat: Math.floor(rand(5, 36)),
      skin: Math.floor(rand(0, 4)),
      hair: Math.floor(rand(0, 4)),
      shorts: (b.shorts + 1 + Math.floor(rand(0, 5))) % 6,
      gloves: 1,
      style: Math.floor(rand(0, 6)),
    })
    if (open || other.division === b.division) return other
  }
  return fitClass(other, b.division)
}
// Startup, total time, distance, energy, damage, target
export const moves = {
  jab: [0.14, 0.35, 1.39, 5, 6, 'head'],
  cross: [0.21, 0.49, 1.45, 10, 12, 'head'],
  hook: [0.24, 0.52, 1.19, 11, 14, 'head'],
  uppercut: [0.26, 0.54, 1.12, 12, 16, 'head'],
  overhand: [0.37, 0.72, 1.41, 17, 21, 'head'],
  elbow: [0.18, 0.45, 1.02, 10, 15, 'head'],
  collar: [0.22, 0.47, 1.23, 8, 0, ''],
  thai: [0.24, 0.49, 1.2, 8, 0, ''],
  back: [0.31, 0.56, 1.2, 10, 0, ''],
  trip: [0.36, 0.73, 1.25, 14, 0, ''],
  freeLock: [0.22, 0.44, 1.25, 7, 0, ''],
  feint: [0.13, 0.24, 1.45, 2, 0, ''],
  low: [0.27, 0.58, 1.65, 11, 17, 'leg'],
  body: [0.33, 0.7, 1.72, 14, 16, 'body'],
  high: [0.43, 0.84, 1.64, 21, 24, 'head'],
  teep: [0.28, 0.6, 1.82, 11, 10, 'body'],
  tie: [0.21, 0.43, 1.18, 7, 0, ''],
  shoot: [0.38, 0.78, 1.39, 19, 0, ''],
  switch: [0.13, 0.26, 0, 1, 0, ''],
  knee: [0.2, 0.49, 1.25, 10, 14, 'body'],
  inside: [0.16, 0.4, 1.2, 8, 10, 'head'],
  underhook: [0.24, 0.49, 1.2, 6, 0, ''],
  lock: [0.28, 0.55, 1.2, 8, 0, ''],
  slam: [0.42, 0.85, 1.3, 16, 18, 'body'],
  shove: [0.15, 0.38, 1.3, 6, 0, ''],
  hammer: [0.23, 0.53, 1.5, 10, 13, 'head'],
  submit: [0.39, 1.18, 1.5, 8, 0, ''],
  escape: [0.18, 0.37, 2, 6, 0, ''],
  reverse: [0.35, 0.65, 1.4, 13, 0, ''],
  pushOff: [0.22, 0.49, 2, 5, 0, ''],
  getUp: [0.24, 0.42, 2, 5, 0, ''],
  rise: [0.15, 0.4, 2, 3, 0, ''],
  sweep: [0.19, 0.48, 2, 7, 10, 'leg'],
}
export const controls = {
  j: 'jab',
  k: 'cross',
  u: 'hook',
  i: 'uppercut',
  o: 'feint',
  h: 'low',
  l: 'body',
  y: 'high',
  t: 'teep',
  g: 'tie',
  b: 'shoot',
  x: 'switch',
  collar: 'collar',
  elbow: 'elbow',
  overhand: 'overhand',
  hook: 'hook',
  uppercut: 'uppercut',
  round: 'body',
  charge: 'shoot',
}
export const held = [
  'w',
  'a',
  's',
  'd',
  ' ',
  'shift',
  'q',
  'e',
  'r',
  'f',
  'v',
  'timed',
  'lift',
  'holdShot',
  'lock',
  'post',
  'push',
  'freeLock',
  'bodyLock',
  'thai',
  'break',
  'trip',
  'stride',
  'getup',
]
const kicks = ['low', 'body', 'high', 'teep'],
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function action(a, key) {
  if (a.mode === 'clinch')
    return {
      inside: 'inside',
      knee: 'knee',
      bodyLock: a.grip >= 2 ? 'back' : 'lock',
      thai: 'thai',
      trip: 'trip',
      break: 'shove',
      freeLock: 'freeLock',
      j: 'inside',
      k: 'knee',
      g: a.grip ? 'lock' : 'underhook',
      b: 'slam',
      v: 'shove',
    }[key]
  if (a.mode === 'top')
    return {
      ground: 'hammer',
      j: 'hammer',
      k: 'hammer',
      g: 'submit',
      v: 'rise',
    }[key]
  if (a.mode === 'bottom')
    return { v: 'escape', b: 'reverse', pushOff: 'pushOff', getUp: 'getUp' }[
      key
    ]
  if (a.mode === 'catch')
    return key === 'b' || key === 'sweep' ? 'sweep' : 'shove'
  if (a.mode === 'caught') return key === 'v' ? 'escape' : null
  return controls[key]
}
export const commands = new Set([
  ...Object.keys(controls),
  'v',
  'tab',
  'emote',
  'inside',
  'knee',
  'bodyLock',
  'thai',
  'trip',
  'break',
  'freeLock',
  'sweep',
  'ground',
  'signature',
  'loose',
  'getUp',
])
const totals = [
  'landed',
  'attempts',
  'stuns',
  'drops',
  'shots',
  'takes',
  'subs',
  'topTime',
  'tieTime',
  'points',
]
export const scoreOf = (a) => totals.map((k) => a[k])
export function roundCard(s) {
  const prev = s.cards.flat()
  return s.people.map((a, i) =>
    scoreOf(a).map(
      (v, j) =>
        v -
        prev.reduce(
          (n, row, k) => n + (k % s.people.length === i ? row[j] : 0),
          0,
        ),
    ),
  )
}
// Three ten-point-must scorecards. Damage leads, with different emphasis
// on effective strikes, knockdowns, takedowns and positional control.
export function decision(s) {
  const rounds = [...s.cards, roundCard(s)]
  const cards = [
    [0.8, 0.38, 2, 2, 0.045],
    [0.95, 0.12, 4, 1, 0.025],
    [0.72, 0.19, 1, 3, 0.13],
  ].map(([damage, volume, drops, shots, control]) => {
    const scores = [0, 0]
    const breakdown = rounds.map((rows) => {
      const diff = rows.reduce(
        (sum, row, i) =>
          sum +
          (i % 2 ? -1 : 1) *
            (damage * row[9] +
              volume * row[0] +
              drops * row[3] +
              shots * row[4] +
              control * (row[7] + row[8] * 0.5) +
              row[6] * 0.9),
        0,
      )
      const loser = Math.abs(diff) < 0.15 ? 10 : Math.abs(diff) > 52 ? 8 : 9
      const pair = diff >= 0 ? [10, loser] : [loser, 10]
      scores[0] += pair[0]
      scores[1] += pair[1]
      return pair
    })
    return {
      scores,
      breakdown,
      vote: scores[0] === scores[1] ? -1 : +(scores[1] > scores[0]),
    }
  })
  const votes = [0, 1].map((n) => cards.filter((c) => c.vote === n).length)
  const winner = votes[0] >= 2 ? 0 : votes[1] >= 2 ? 1 : -1
  const title =
    winner < 0
      ? 'Draw'
      : votes[winner] === 3
        ? 'Unanimous decision'
        : votes[1 - winner]
          ? 'Split decision'
          : 'Majority decision'
  return { winner, title, cards }
}
function brain(level) {
  return {
    skill: clamp(rand(level * 0.22, level * 0.22 + 0.29)),
    delay: rand(0.15, 0.6),
    bold: rand(0.3, 0.95),
    range: rand(-0.17, 0.19),
    shotAt: rand(2, 6),
    lockAt: 0,
    reserve: rand(16, 45),
    keys: [],
    read: { high: 0, kick: 0, shot: 0, head: 0 },
    last: null,
    combo: null,
  }
}
function think(s, a, t, dt) {
  const b = a.ai,
    skill = b.skill,
    d = dist(a, t),
    read = b.read
  for (const k in read) read[k] *= 1 - dt * 0.09
  read.high += t.guard === 'high' ? dt * 0.53 : 0
  if (t.move && t.seq !== b.last) {
    b.last = t.seq
    const kind = kicks.includes(t.move)
      ? 'kick'
      : t.move === 'shoot'
        ? 'shot'
        : 'head'
    read[kind] += 0.38
    if (Math.random() < skill)
      b.delay = Math.min(b.delay, rand(0.1, 0.34) - skill * 0.065)
  }
  b.delay -= dt
  if (b.delay > 0) return { keys: b.keys }
  b.delay =
    rand(0.18, 0.48) * (1.35 - skill * 0.72) +
    (Math.random() < 0.2 - skill * 0.17 ? rand(0.18, 0.59) : 0)
  const keys = (b.keys = []),
    chance = (p) => Math.random() < p,
    style = a.b.style
  const keyed = (key) => ({ keys, key })
  const wrestler = style === 3
  const canShoot = s.elapsed >= b.shotAt && a.stamina > 21 && t.pair < 0
  if (a.mode === 'clinch' && t.grapple) {
    if (chance(skill * 0.6)) return keyed('v')
    return keyed('j')
  }
  if (a.mode === 'clinch') {
    if (
      a.grip === 2 &&
      s.elapsed >= b.shotAt &&
      a.stamina > 25 &&
      chance(wrestler ? 0.55 : 0.22)
    )
      return keyed('b')
    return keyed(pick(['j', 'k', 'k', 'g', 'v', wrestler ? 'g' : 'j']))
  }
  if (a.mode === 'top') {
    if (a.move && a.phase < moves[a.move][1] - 0.17) return keyed()
    if (t.danger > 0 && a.stamina > 9 && chance(0.82 + 0.15 * skill))
      return keyed('g')
    if (a.stamina < 29 || chance(0.15)) {
      keys.push('lock')
      b.delay = rand(0.45, 0.88)
      return keyed()
    }
    if (s.elapsed >= b.lockAt && a.stamina > 29 && !t.danger && t.escape < 46) {
      b.lockAt = s.elapsed + rand(4, 7)
      if (chance((wrestler ? 0.48 : 0.28) + (t.stamina < 34 ? 0.19 : 0)))
        return keyed('g')
    }
    if (!wrestler && !t.danger && chance(0.085)) return keyed('v')
    return keyed('j')
  }
  if (a.mode === 'bottom' || a.mode === 'caught') {
    if (chance(0.5)) keys.push(' ')
    return keyed(a.mode === 'bottom' && !a.danger && chance(0.25) ? 'b' : 'v')
  }
  if (a.mode === 'catch') return keyed('b')
  const hurt = t.stun > 0 || t.balance < 37 || t.head < 25
  const closing = style === 5 || style === 3 || hurt
  const range =
    (style === 2 ? 1.48 : closing ? 0.85 : style === 4 ? 1.44 : 1.15) +
    b.range +
    rand(-0.16, 0.16)
  if (a.legs[a.lead] + 19 < a.legs[1 - a.lead] && chance(0.57))
    return keyed('x')
  if (
    !a.move &&
    d < 1.94 &&
    (t.move || chance(0.13)) &&
    chance(0.23 + skill * 0.61 + (style === 4 ? 0.13 : 0))
  ) {
    let block = pick([' ', 'q', 'e', 'shift', 's'])
    if (chance(skill * 0.77))
      block =
        t.move === 'shoot'
          ? 'v'
          : t.move === 'low'
            ? 'r'
            : kicks.includes(t.move)
              ? 'f'
              : pick([' ', 'q', ' '])
    else if (read.kick > 0.9) block = pick(['r', 'f', 'shift'])
    else if (read.shot > 0.72) block = 'v'
    if (block === 'shift' && chance(0.65)) keys.push(' ')
    keys.push(block)
    b.combo = chance(skill) ? pick(['k', 'u', 'j']) : null
    return keyed()
  }
  if (a.stamina < b.reserve + rand(-7, 7) || (a.head < 19 && chance(0.28))) {
    if (d < 1.9) keys.push('s')
    else if (chance(0.4)) keys.push(pick(['a', 'd']))
    if (chance(0.2)) keys.push(' ')
    return keyed()
  }
  if (d > range + 0.1) keys.push('w')
  else if (d < range - 0.14 && chance(0.6)) keys.push('s')
  if (chance(0.47)) keys.push(pick(['a', 'd']))
  if (
    a.move ||
    d > rand(1.52, 2.04) ||
    !chance(0.25 + skill * 0.23 + b.bold * 0.3 + (closing ? 0.28 : 0))
  )
    return keyed()
  let options = [
    'jjkuhiltybg',
    'jjjkkuiuo',
    'hllyythjk',
    'bbggbkjht',
    'ojjkkuht',
    'ujkkuigb',
  ][style]
  if (read.high > 0.5) options += 'llhhbgt'
  if (t.legs[t.lead] < 60) options += 'hhhh'
  if (hurt) options += 'kkuyj'
  if (d > 1.45) options += 'ltyhj'
  if (!canShoot || d > 1.55 || !chance(wrestler ? 0.8 : 0.57))
    options = options.replace(/b/g, 'k')
  if (s.elapsed < b.shotAt || !chance(wrestler ? 0.9 : 0.73))
    options = options.replace(/g/g, 'j')
  if (s.mode === 'bare')
    options = options.replace(/[gbhtly]/g, () => pick(['j', 'k', 'u', 'i']))
  if (s.mode === 'stand') options = options.replace(/[gb]/g, 'j')
  let key = b.combo || pick(options)
  b.combo = chance(0.11 + skill * 0.31) ? pick(d < 1.26 ? 'ukij' : 'klt') : null
  if (chance(0.14 * (1 - skill))) key = pick('yiuo')
  if (a.signature >= 100 && d < 1.37 && chance(0.29 + skill * 0.45))
    key = 'signature'
  else if (key === 'u' && chance(0.4))
    key = chance(d < 1 ? 0.62 : 0.15) ? 'elbow' : 'overhand'
  return keyed(key)
}
export function create(mode, player, level = 1, other = null) {
  const count = mode === 'duos' ? 2 : mode === 'trios' ? 3 : 1
  const s = {
    mode,
    level,
    length: mode === 'spar' ? 180 : 300,
    time: mode === 'spar' ? 180 : 300,
    round: 1,
    rounds: mode === 'spar' ? 1 : 3,
    rest: 0,
    intro: 0,
    cards: [],
    elapsed: 0,
    people: [],
    events: [],
    end: null,
    serial: 0,
  }
  const roster = [...names]
  for (let i = 0; i < count * 2; i++) {
    const team = i % 2,
      b = !i
        ? player
        : i === 1 && other
          ? other
          : opponent(player, mode === 'open')
    s.people.push({
      id: i,
      team,
      b,
      name:
        i === 0
          ? 'Red'
          : i === 1 && other
            ? 'Blue'
            : roster.splice(Math.floor(Math.random() * roster.length), 1)[0],
      ai: brain(level),
      x: team ? 1.14 : -1.14,
      z: (Math.floor(i / 2) - (count - 1) / 2) * 1.88,
      vx: 0,
      vz: 0,
      yaw: team ? -Math.PI / 2 : Math.PI / 2,
      target: team ? i - 1 : i + 1,
      head: 100,
      body: 100,
      legs: [100, 100],
      arms: [100, 100],
      lead: b.stance,
      emote: 0,
      counter: 0,
      stamina: 100,
      maxStamina: 100,
      balance: 100,
      guard: '',
      mode: 'free',
      pair: -1,
      hold: 0,
      grip: 0,
      danger: 0,
      escape: 0,
      down: 0,
      fall: 0,
      stun: 0,
      bend: 0,
      lean: 0,
      impact: 0,
      recoil: 0,
      sway: 0,
      step: 0,
      pace: 0,
      move: '',
      seq: 0,
      phase: 0,
      rate: 1,
      ko: false,
      points: 0,
      hits: 0,
      side: -1,
      toBody: 0,
      loose: 0,
      gesture: 0,
      posture: 0,
      clasp: 0,
      signature: 0,
      special: 0,
      grapple: 0,
      lift: 0,
      locked: 0,
      landed: 0,
      attempts: 0,
      stuns: 0,
      takes: 0,
      subs: 0,
      topTime: 0,
      tieTime: 0,
      hurt: 0,
      strike: 0,
      lastSide: 0,
      lastZone: 0,

      shots: 0,
      drops: 0,
      buffer: 0,
      key: '',
    })
  }
  return s
}
function signal(s, a, msg, force = 0) {
  s.events.push({ id: ++s.serial, who: a.id, msg, force })
  if (s.events.length > 6) s.events.shift()
}
function clear(a) {
  a.mode = 'free'
  a.pair = -1
  a.lift = a.posture = a.clasp = a.grapple = a.locked = 0
  a.hold = a.grip = a.danger = a.escape = a.pressure = 0
  a.move = ''
  a.buffer = 0
}
function release(s, a) {
  const t = s.people[a.pair]
  if (t) {
    clear(t)
    t.stun = 0.16
  }
  clear(a)
}
function link(s, a, t, mode, other, duration) {
  release(s, a)
  release(s, t)
  a.mode = mode
  t.mode = other
  a.hold = t.hold = duration
  if (mode === 'top' && a.ai) {
    a.ai.lockAt = s.elapsed + rand(2.2, 4.3)
    a.ai.shotAt = s.elapsed + rand(16, 27)
  }
  a.pair = a.target = t.id
  t.pair = t.target = a.id
}
function push(t, force, angle) {
  t.vx += (Math.sin(angle) * force * 82) / t.b.mass
  t.vz += (Math.cos(angle) * force * 82) / t.b.mass
}
function fall(s, a, t, force) {
  release(s, t)
  t.down = 1.65 + (100 - t.stamina) * 0.012
  t.fall = t.down
  t.balance = 12
  t.stun = 0
  a.drops++
  a.points += 15
  push(t, force, a.yaw)
  signal(s, t, 'Knockdown', 1)
}
function finish(s, a, t, msg) {
  release(s, t)
  t.ko = true
  t.down = t.fall = 2
  t.guard = ''
  t.move = ''
  signal(s, t, msg, 1)
  if (!s.people.some((p) => p.team === t.team && !p.ko))
    s.end = { winner: a.team, reason: msg, finisher: a.id }
}
function specialty(a, m) {
  return [
    ['jab', 'teep'],
    ['jab', 'cross', 'hook', 'uppercut'],
    kicks,
    ['tie', 'shoot', 'slam', 'submit'],
    ['feint', 'cross', 'check'],
    ['knee', 'inside', 'hook', 'hammer'],
  ][a.b.style].includes(m)
}
function start(s, a, key, input = {}) {
  if (key === 'loose') {
    a.loose = 1 - a.loose
    return
  }
  const special = key === 'signature' && a.signature >= 100 && a.mode === 'free'
  const m = special
      ? ['overhand', 'high', 'uppercut'][input.pick || 0]
      : action(a, key),
    spec = moves[m]
  if (
    s.mode === 'bare' &&
    [...kicks, 'tie', 'collar', 'shoot', 'elbow'].includes(m)
  )
    return
  if (!spec || (s.mode === 'stand' && ['tie', 'collar', 'shoot'].includes(m)))
    return
  if (key === 'ground' && a.posture < 0.36) return
  if (a.grapple && a.mode === 'clinch' && key !== 'b') return
  if (
    (m === 'thai' && a.grip !== 1) ||
    (m === 'back' && [3, 4].includes(a.grip))
  )
    return
  if (m === 'slam' && a.grip < 2) {
    signal(s, a, 'Hold Shift + S for body lock')
    return
  }
  if (a.stamina < spec[3] * 0.74 && m !== 'escape' && m !== 'rise') {
    signal(s, a, 'Recover stamina')
    return
  }
  a.special = +special
  if (special) a.signature = 0
  a.side = input.side === 0 || input.side === 1 ? input.side : -1
  a.toBody = +(
    !!input.body &&
    [
      'jab',
      'cross',
      'hook',
      'elbow',
      'overhand',
      'uppercut',
      'inside',
      'hammer',
    ].includes(m)
  )
  const finishingShot = a.grapple
  a.grapple = +(key === 'charge')
  if (spec[4] && m !== 'slam') a.attempts++
  if (['shoot', 'trip'].includes(m) || (m === 'slam' && !finishingShot))
    a.takes++
  if (a.ai && ['shoot', 'slam', 'trip'].includes(m))
    a.ai.shotAt = s.elapsed + (a.b.style === 3 ? rand(11, 18) : rand(18, 29))
  if (m === 'submit' && !s.people[a.pair]?.danger) a.subs++
  a.seq++
  a.move = m
  a.phase = 0
  a.guard = ''
  a.rate =
    a.b.speed *
    (0.48 + 0.52 * Math.pow(a.stamina / 100, 0.82)) *
    (1 - (100 - a.legs[a.lead]) * 0.0016)
  a.stamina = Math.max(
    0,
    a.stamina - (spec[3] * (specialty(a, m) ? 0.86 : 1)) / a.b.cardio,
  )
}
function contact(s, a, t) {
  const m = a.move,
    [, , reach, cost, damage, target] = moves[m],
    zone = a.toBody ? 'body' : target
  if (m === 'switch') {
    a.lead = 1 - a.lead
    return
  }
  if (m === 'feint' || !t || t.ko) return
  if (m === 'rise' || m === 'shove') {
    release(s, a)
    push(t, 5, a.yaw)
    signal(s, a, 'Break')
    return
  }
  if (m === 'pushOff' || m === 'getUp') {
    const force = m === 'pushOff' ? 22 : 15
    a.escape += force * (t.locked ? 0.61 : 1 + t.posture * 0.7)
    if (
      a.escape >= 96 ||
      (m === 'getUp' && (a.escape > 54 || t.stamina < 12) && !t.locked)
    ) {
      release(s, a)
      push(t, 4, a.yaw)
      signal(s, a, 'Back to feet')
    }
    return
  }
  if (m === 'escape') {
    a.danger = Math.max(0, a.danger - 33)
    if (!a.danger && t.ai) t.ai.lockAt = s.elapsed + rand(5, 9)
    a.escape += (32 + rand(0, 7)) * (t.locked ? 0.78 : 1)
    if (a.escape >= 95 || a.mode === 'caught') {
      release(s, a)
      push(t, 4, a.yaw)
      signal(s, a, 'Escaped')
    }
    return
  }
  if (m === 'reverse') {
    if ((a.escape > 28 || a.stamina > t.stamina + 12) && !a.danger) {
      link(s, a, t, 'top', 'bottom', 9)
      signal(s, a, 'Reversal')
    } else signal(s, a, 'Escape first · V')
    return
  }
  if (m === 'submit') {
    // Isolate the arm first. Subsequent extensions depend on relative fatigue.
    if (!t.danger) signal(s, t, 'Armbar')
    t.danger += t.danger
      ? clamp(19 + (a.stamina - t.stamina) * 0.052, 15, 23)
      : 13
    t.pressure = 2.15
    t.stamina = Math.max(0, t.stamina - 4)
    if (t.danger >= 100) finish(s, a, t, 'Tap out')
    return
  }
  if (['freeLock', 'thai', 'back'].includes(m)) {
    a.grip = m === 'back' ? 3 : m === 'thai' ? 4 : 0
    t.grip = 0
    signal(
      s,
      a,
      m === 'back' ? 'Back control' : m === 'thai' ? 'Thai clinch' : 'Escaped',
    )
    return
  }
  if (m === 'trip') {
    if (t.locked && t.stamina > a.stamina - 8) {
      signal(s, t, 'Defended')
      return
    }
    ground(s, a, t)
    return
  }
  if (m === 'underhook' || m === 'lock') {
    if (t.locked && t.stamina > a.stamina) {
      signal(s, t, 'Locked')
      return
    }
    t.grip = 0
    a.grip = m === 'lock' ? 2 : 1
    signal(s, a, a.grip === 2 ? 'Body lock' : 'Underhook')
    return
  }
  if (a.mode === 'free') {
    const d = dist(a, t),
      along =
        ((t.x - a.x) * Math.sin(a.yaw) + (t.z - a.z) * Math.cos(a.yaw)) /
        Math.max(0.1, d)
    const miss =
      d > reach * (kicks.includes(m) ? a.b.kickReach : a.b.reach / 184) ||
      along < 0.67 ||
      t.down > 0 ||
      ['top', 'bottom'].includes(t.mode) ||
      (zone === 'head' &&
        ((Math.abs(t.lean) > 0.6 && ['jab', 'cross', 'uppercut'].includes(m)) ||
          (t.bend > 0.56 && m !== 'uppercut')))
    if (miss) {
      a.stamina = Math.max(0, a.stamina - cost * 0.29)
      a.balance -= cost * 0.44
      if (d < 1.95 && damage) t.counter = 0.43
      return
    }
    if (['shoot', 'tie', 'collar'].includes(m)) {
      if (t.pair !== -1) return
      if (
        t.guard === 'sprawl' ||
        (m === 'shoot' && t.guard === 'low' && t.clasp > 0)
      ) {
        a.stun = 0.55
        a.balance -= 22
        push(a, -3, a.yaw)
        signal(s, t, 'Sprawl')
        return
      }
      if (m === 'shoot') {
        if (a.grapple) {
          link(s, a, t, 'clinch', 'clinch', 5)
          a.grapple = 1
          a.grip = 2
          signal(s, a, 'Double leg')
        } else ground(s, a, t)
      } else {
        link(s, a, t, 'clinch', 'clinch', 13)
        a.grip = m === 'collar' ? 1 : 0
        signal(s, t, a.grip ? 'Collar tie' : 'Clinch')
      }
      return
    }
    if (
      (t.guard === 'catch' || (t.guard === 'low' && t.clasp > 0)) &&
      kicks.includes(m) &&
      m !== 'low' &&
      s.mode !== 'stand' &&
      t.pair < 0
    ) {
      link(s, t, a, 'catch', 'caught', 1.18)
      signal(s, t, 'Kick caught')
      return
    }
    if (
      (t.guard === 'check' || (t.guard === 'low' && t.clasp > 0)) &&
      m === 'low'
    ) {
      a.legs[strikingSide(a, m)] = Math.max(0, a.legs[strikingSide(a, m)] - 6)
      a.stun = 0.24
      a.balance -= 14
      signal(s, t, 'Checked', 0.3)
      return
    }
  }
  if (m === 'slam') {
    link(s, a, t, 'top', 'bottom', 11)
    a.shots++
    a.points += 10
  }
  const blocked =
    t.stamina > 4 &&
    ((t.guard === 'high' && zone === 'head') ||
      (t.guard === 'low' && zone !== 'head'))
  const foot = kicks.includes(m) || m === 'knee'
  const limb = strikingSide(a, m)
  const health = (foot ? a.legs : a.arms)[limb]
  const defending = 1 - limb
  const guardArm = t.arms[defending]
  const guardStyle = t.b.guard
  const shell = guardStyle === 4 && defending === t.lead
  const cover =
    (guardStyle === 0 && zone === 'head') ||
    (guardStyle === 1 && zone !== 'head') ||
    (guardStyle === 5 && zone === 'body') ||
    shell
  const counter =
    !blocked &&
    ((t.move && t.phase < moves[t.move][0] && moves[t.move][4] > 0) ||
      a.counter > 0)
  const closing = clamp(
    (a.vx - t.vx) * Math.sin(a.yaw) + (a.vz - t.vz) * Math.cos(a.yaw),
    -2,
    2,
  )
  const bare = s.mode === 'bare' && !foot ? 1.22 : 1
  const style =
    (!foot && a.b.guard === 2) || (foot && a.b.guard === 3) ? 1.035 : 1
  const impulse =
    damage *
    0.38 *
    (a.special ? 1.45 : 1) *
    (m === 'knee' && a.grip === 4 ? 1.24 : 1) *
    a.b.power *
    bare *
    style *
    (0.8 + a.stamina * 0.002 + closing * 0.07) *
    (0.54 + health * 0.0046) *
    (counter ? 1.17 : 1)
  const vulnerability =
    zone === 'body'
      ? 1 + (100 - t.body) * 0.003
      : zone === 'head'
        ? 1 + (100 - t.head) * 0.0017
        : 1
  a.landed++
  a.strike = Object.keys(moves).indexOf(m)
  a.lastSide = limb
  a.lastZone = ['head', 'body', 'leg'].indexOf(zone)
  const chip =
    (cover ? 0.095 : guardStyle === 6 ? 0.21 : 0.155) + (100 - guardArm) * 0.004
  const harm = impulse * (blocked ? chip : vulnerability)
  // A hard shot can stagger someone without taking its entire impulse
  // off their health. Repeated clean contact increases lasting damage.
  const wear =
    harm *
    (s.mode === 'bare'
      ? 0.67
      : zone === 'leg'
        ? 0.68
        : zone === 'body'
          ? 0.52
          : 0.43)
  if (blocked)
    t.arms[defending] = Math.max(0, guardArm - impulse * (cover ? 0.46 : 0.61))
  if (zone === 'leg') t.legs[t.lead] = Math.max(0, t.legs[t.lead] - wear)
  else t[zone] = Math.max(0, t[zone] - wear)
  t.stamina = Math.max(
    0,
    t.stamina - (blocked ? 0.13 : zone === 'body' ? 0.85 : 0.08) * impulse,
  )
  // Permanent fatigue is separate from the immediately recoverable cost.
  // A blocked strike wears down the arms but preserves cardio.
  if (!blocked) {
    const fatigue = zone === 'body' ? 0.36 : zone === 'leg' ? 0.072 : 0.14
    t.maxStamina = Math.max(42, t.maxStamina - (harm * fatigue) / t.b.cardio)
    t.stamina = Math.min(t.stamina, t.maxStamina)
  }
  t.balance -= ((harm * 82) / t.b.mass) * (t.stamina < 25 ? 3.8 : 2.45)
  a.signature = clamp(a.signature + impulse * (blocked ? 0.23 : 1.22), 0, 100)
  t.signature = clamp(t.signature + harm * 0.47, 0, 100)
  t.impact = harm / 10
  t.recoil += harm * (zone === 'head' ? 0.58 : zone === 'body' ? -0.24 : 0.11)
  t.sway +=
    (['hook', 'elbow', 'overhand', 'high', 'inside'].includes(m) ? 1 : -0.35) *
    harm *
    (limb ? -0.53 : 0.53)
  const shock =
    harm * 1.19 * (zone === 'head' ? 1 + (100 - t.head) * 0.006 : 0.7)
  const rocked = shock >= 10.9 && t.mode === 'free' && !blocked
  const stunned = shock >= 8 && t.mode === 'free' && !blocked
  if (!blocked) {
    a.hits++
    if (stunned) a.stuns++
    if (rocked) t.hurt = 1.56
    a.points += harm
    if (stunned) t.stun = Math.max(t.stun, rocked ? 0.4 : 0.17)
    if (rocked) signal(s, t, counter ? 'Counter' : 'Clean')
    if (rocked && t.move && t.phase < moves[t.move][0]) t.move = ''
  }
  a.counter = 0
  if (t.mode === 'free')
    push(
      t,
      (m === 'teep' ? 4.2 : impulse * 0.145) * (blocked ? 0.38 : 1),
      a.yaw,
    )
  signal(
    s,
    t,
    blocked
      ? 'Blocked'
      : m === 'slam'
        ? 'Slam'
        : rocked
          ? 'Rocked'
          : counter
            ? 'Counter'
            : stunned
              ? 'Stunned'
              : m === 'hammer'
                ? 'Ground strike'
                : 'Clean',
    Math.max(blocked ? 0.125 : 0, harm / 14),
  )
  if (t.head <= 0 || t.body <= 0) {
    finish(s, a, t, t.head <= 0 ? 'Knockout' : 'Body TKO')
    return
  }
  if (
    m === 'sweep' ||
    (t.mode === 'free' &&
      (t.balance <= 0 ||
        (zone === 'leg' && t.legs[t.lead] < 14 && !blocked) ||
        (shock > 15 && t.head < 28 && !blocked)))
  )
    fall(s, a, t, 3)
  else if (t.balance < 30 && !blocked && t.mode === 'free') {
    t.stun = 0.46
    push(t, 2.2, a.yaw)
    signal(s, t, 'Stumbled')
  }
}
function ground(s, a, t) {
  link(s, a, t, 'top', 'bottom', 24)
  a.shots++
  a.points += 8
  signal(s, t, 'Takedown', 0.56)
}
function corner(s, dt) {
  s.rest = Math.max(0, s.rest - dt)
  for (const a of s.people) {
    if (a.ko) continue
    const dx = (a.team ? 3.75 : -3.75) - a.x,
      dz = (Math.floor(a.id / 2) - (s.people.length / 2 - 1) / 2) * 1.6 - a.z
    const k = Math.min(1, (dt * 2.5) / Math.max(0.01, Math.hypot(dx, dz)))
    a.x += k * dx
    a.z += k * dz
    a.pace = clamp(Math.hypot(dx, dz))
    a.step += a.pace * dt * 10
    a.yaw = a.team ? -Math.PI / 2 : Math.PI / 2
    a.maxStamina = Math.min(100, a.maxStamina + dt * 0.2)
    a.stamina = Math.min(a.maxStamina, a.stamina + dt * 5.6 * a.b.cardio)
    a.balance = Math.min(100, a.balance + dt * 7)
    a.head = Math.min(100, a.head + dt * 0.57)
    a.body = Math.min(100, a.body + dt * 0.46)
    for (let i = 0; i < 2; i++) a.arms[i] = Math.min(100, a.arms[i] + dt * 0.47)
  }
  if (!s.rest) {
    s.round++
    s.time = s.length
    signal(
      s,
      s.people.find((a) => !a.ko),
      'Round ' + s.round,
    )
  }
}
export function step(s, inputs, dt = 1 / 60) {
  if (s.end) return
  s.elapsed += dt
  if (s.intro > 0) {
    s.intro = Math.max(0, s.intro - dt)
    return
  }
  if (s.rest > 0) {
    corner(s, dt)
    return
  }
  s.time = Math.max(0, s.time - dt * (s.rounds > 1 ? 2.5 : 1))
  for (const a of s.people) {
    a.hurt = Math.max(0, a.hurt - dt)
    a.clasp = Math.max(0, a.clasp - dt)
    if (a.mode === 'top') a.topTime += dt
    if (
      a.mode === 'clinch' &&
      (a.grip || a.locked || s.people[a.pair]?.grip === 0)
    )
      a.tieTime += dt
    a.counter = Math.max(0, a.counter - dt)
    a.emote = Math.max(0, a.emote - dt)
    a.impact = Math.max(0, a.impact - dt * 3)
    a.recoil *= Math.exp(-dt * 8.7)
    a.sway *= Math.exp(-dt * 7.8)
    a.stun = Math.max(0, a.stun - dt)
    if (!a.ko) a.down = Math.max(0, a.down - dt)
    if (a.mode === 'bottom' && a.danger) {
      a.pressure = Math.max(0, (a.pressure || 0) - dt)
      if (!a.pressure) a.danger = Math.max(0, a.danger - dt * 10)
    }
    a.hold -= dt
    if (a.pair !== -1 && a.hold <= 0) {
      const t = s.people[a.pair]
      release(s, a)
      push(t, 3, a.yaw)
    }
    const foes = s.people
      .filter((t) => !t.ko && t.team !== a.team)
      .sort((p, q) => dist(p, a) - dist(q, a))
    if (!foes.length) continue
    const input = inputs[a.id]
    if (input?.key === 'tab' && a.pair === -1) {
      a.target =
        foes[(foes.findIndex((t) => t.id === a.target) + 1) % foes.length].id
      a.manual = 3
    }
    a.manual = (a.manual || 0) - dt
    let t = s.people[a.target]
    if (
      t.ko ||
      (a.ai &&
        !input &&
        a.pair < 0 &&
        !a.move &&
        dist(t, a) > dist(foes[0], a) + 0.48) ||
      (a.pair < 0 && a.manual < 0 && dist(t, a) > dist(foes[0], a) + 1.7)
    )
      t = foes[0]
    a.target = t.id
    const angle = Math.atan2(t.x - a.x, t.z - a.z) - a.yaw
    if (!a.down)
      a.yaw += clamp(
        Math.atan2(Math.sin(angle), Math.cos(angle)),
        -dt * 7,
        dt * 7,
      )
    let forward = 0,
      strafe = 0,
      lean = 0,
      duck = 0
    a.guard = ''
    if (!a.ko && !a.down) {
      const { keys = [], key } = input || think(s, a, t, dt),
        has = (k) => keys.includes(k)
      a.locked = +(has('lock') || (a.mode === 'top' && has(' ')))
      a.posture = clamp(
        a.posture + (has('post') || a.move === 'hammer' ? 3 : -3) * dt,
      )
      if (has('timed')) a.clasp = 0.12
      if (a.mode === 'clinch' && a.locked && t.grapple) t.grip = 1
      if (a.grapple && a.mode === 'clinch') {
        if (!has('holdShot')) {
          if (a.lift > 0.18) {
            a.grip = 2
            start(s, a, 'b')
          } else ground(s, a, t)
          a.grapple = 0
        } else if (!has('lift')) a.lift = Math.min(1, a.lift + dt * 3.4)
        else if (a.lift > 0.15) {
          a.grapple = 0
          a.lift = 0
          release(s, a)
          signal(s, a, 'Set down')
        }
      }
      let intent = key
      if (key === 'loose') {
        a.loose = 1 - a.loose
        intent = ''
      }
      if (a.mode === 'bottom' && has('push'))
        intent = has('lift') ? 'v' : 'pushOff'
      if (a.mode === 'clinch' && !a.grapple) {
        for (const k of ['break', 'freeLock', 'thai', 'bodyLock', 'trip'])
          if (has(k)) intent = k
      }
      if (
        a.move &&
        ((intent === 'charge' && a.move === 'tie') ||
          (intent === 'elbow' && a.move === 'hook') ||
          (intent === 'h' && a.move === 'body') ||
          (intent === 'collar' && a.move === 'tie')) &&
        a.phase < moves[a.move][0]
      ) {
        if (moves[a.move][4]) a.attempts--
        a.stamina = Math.min(a.maxStamina, a.stamina + moves[a.move][3] * 0.8)
        a.move = ''
      }
      if (intent === 'emote' && a.mode === 'free') {
        a.emote = 1.2
        a.gesture = a.b['taunt' + (1 + (input?.pick || 0))]
      } else if (intent && intent !== 'tab') {
        a.emote = 0
        a.key = intent
        a.pending = { side: input?.side, body: input?.body, pick: input?.pick }
        a.buffer = 0.22
      }
      a.buffer -= dt
      if (!a.stun && !a.move && a.buffer > 0) {
        start(s, a, a.key, a.pending)
        a.buffer = 0
      }
      if (!a.move && !a.stun) {
        if (has(' ') && !a.move) {
          a.emote = 0
          a.guard = has('shift') ? 'low' : 'high'
        } else if (a.mode === 'free') {
          a.guard = has('v')
            ? 'sprawl'
            : has('f')
              ? 'catch'
              : has('r')
                ? 'check'
                : ''
          lean = +has('e') - has('q')
          duck = +has('shift')
        }
      }
      if (a.mode === 'free' && !a.stun) {
        const speed =
          2.66 *
          (a.loose ? 1.13 : 1) *
          a.b.speed *
          (0.46 + 0.0039 * a.legs[a.lead] + 0.0015 * a.legs[1 - a.lead]) *
          (a.guard ? 0.45 : a.move ? 0.46 : 1) *
          (0.41 + 0.59 * Math.pow(a.stamina / 100, 0.88))
        forward = (+has('w') - 0.79 * has('s')) * speed
        strafe = (+has('d') - has('a')) * speed * 0.84
      }
      if (forward || strafe) a.emote = 0
      const guarding = a.guard === 'high' || a.guard === 'low'
      const effort =
        Math.hypot(forward, strafe) * 1.6 +
        (a.guard && !guarding ? 5 : 0) +
        Math.abs(lean) * 4 +
        duck * 4
      const regen =
        a.move || a.stun || (!guarding && a.guard) || lean || duck
          ? 0
          : (effort ? 10 : 16) * (guarding ? 0.94 : 1)
      a.stamina = clamp(
        a.stamina +
          dt *
            (regen * a.b.cardio * (0.45 + a.body * 0.0055) -
              effort / a.b.cardio),
        0,
        a.maxStamina,
      )
      a.balance = clamp(a.balance + dt * (a.stun ? 0 : a.move ? 7 : 21), 0, 100)
      if (a.move) {
        const [startup, total] = moves[a.move],
          before = a.phase
        a.phase += dt * a.rate
        if (before < startup && a.phase >= startup) contact(s, a, t)
        if (a.phase >= total) a.move = ''
        if (s.end) return
      }
    }
    a.lean += (lean - a.lean) * dt * 18
    a.bend += (duck - a.bend) * dt * 18
    if (a.pair >= 0)
      forward = clamp(
        (dist(t, a) -
          (a.mode === 'clinch'
            ? a.grip === 3 || t.grip === 3
              ? 0.48
              : 0.64
            : a.mode === 'top' || a.mode === 'bottom'
              ? 0.43
              : 0.82)) *
          6,
        -1.8,
        3,
      )
    const yaw =
      a.mode === 'free' && Number.isFinite(input?.yaw) ? input.yaw : a.yaw
    let [mx, mz] = cameraMotion(yaw, forward, strafe)
    if (a.pair >= 0 && ['clinch', 'top', 'bottom'].includes(a.mode)) {
      const drive = (p) => {
        const inp = inputs[p.id],
          keys = inp?.keys || []
        if (!inp || keys.includes('shift')) return [0, 0]
        const factor =
          p.mode === 'bottom'
            ? 0.32
            : p.mode === 'top'
              ? 0.38
              : p.grip
                ? 1.09
                : 0.72
        return cameraMotion(
          inp.yaw ?? p.yaw,
          p.mode === 'top'
            ? 0
            : (+keys.includes('w') - keys.includes('s')) * factor,
          (+keys.includes('d') - keys.includes('a')) * factor,
        )
      }
      const u = drive(a),
        v = drive(t)
      mx += u[0] + v[0]
      mz += u[1] + v[1]
    }
    const drag = 1 - Math.exp(-dt * (a.down ? 4 : 11))
    a.vx += (mx - a.vx) * drag
    a.vz += (mz - a.vz) * drag
    a.x += a.vx * dt
    a.z += a.vz * dt
    a.pace = Math.min(1, Math.hypot(a.vx, a.vz) * 0.62)
    a.step += a.pace * dt * 11
  }
  for (const a of s.people) {
    if (!a.ko && !a.down)
      for (const b of s.people) {
        if (a.id >= b.id || b.ko || b.down || a.pair === b.id) continue
        const d = dist(a, b) || 0.001
        if (d < 0.79) {
          const x = ((a.x - b.x) / d) * (0.79 - d),
            z = ((a.z - b.z) / d) * (0.79 - d),
            r = b.b.mass / (a.b.mass + b.b.mass)
          a.x += x * r
          a.z += z * r
          b.x -= x * (1 - r)
          b.z -= z * (1 - r)
        }
      }
    for (let i = 0; i < 8; i++) {
      const theta = (i * Math.PI) / 4,
        x = Math.cos(theta),
        z = Math.sin(theta),
        pen = a.x * x + a.z * z - 4.63
      if (pen > 0) {
        a.x -= x * pen
        a.z -= z * pen
      }
    }
  }
  if (!s.time) {
    if (s.round < s.rounds) {
      s.cards.push(roundCard(s))
      s.rest = 15
      for (const a of s.people) {
        clear(a)
        a.guard = ''
        if (!a.ko)
          a.down =
            a.stun =
            a.hurt =
            a.bend =
            a.lean =
            a.vx =
            a.vz =
            a.pace =
            a.impact =
            a.recoil =
            a.sway =
              0
      }
      return
    }
    s.end = {
      winner: decision(s).winner,
      reason: 'Judges’ decision',
    }
  }
}
export function snapshot(s) {
  return {
    ...s,
    events: s.events.slice(-2),
    people: s.people.map(({ ai, ...p }) => ({
      ...p,
      arms: [...p.arms],
      legs: [...p.legs],
    })),
  }
}
