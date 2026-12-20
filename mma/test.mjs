import { strict as check } from 'node:assert'
import { step, create, build, snapshot } from './fight.js'
import { decode, safeInput } from './net.js'
let s, a, b
function reset(mode = 'quick') {
  s = create(mode, build(), 1, build())
  ;[a, b] = s.people
  a.x = -0.5
  b.x = 0.5
}
function press(key = '', ticks = 60, keys = [], otherKey = '') {
  for (let i = 0; i < ticks && !s.end; i++)
    step(s, [
      { key: i ? '' : key, keys: [] },
      { key: i ? '' : otherKey, keys },
    ])
}
for (const k of 'jkuiohlytgxb') {
  reset()
  press(k)
  if ('jkuiy'.includes(k)) check.ok(b.head < 100)
  if ('lt'.includes(k)) check.ok(b.body < 100)
  if (k === 'x') check.equal(a.lead, 1)
}
for (const [k, keys] of [
  ['j', ['q']],
  ['u', ['shift']],
  ['l', ['shift', ' ']],
  ['j', [' ']],
  ['b', ['v']],
  ['h', ['r']],
]) {
  reset()
  press(k, 60, keys)
  check.ok(b.head > 98 && b.body > 97 && b.legs[0] === 100 && a.mode === 'free')
}
reset('stand')
press('b')
check.equal(a.mode, 'free')
reset()
press('g')
press('j')
press('k')
check.ok(b.body < 100 && b.head < 100)
press('g')
press('g')
check.equal(a.grip, 2)
press('b')
check.equal(a.mode, 'top')
press('j')
check.ok(b.head < 97)
// Sustained extensions are needed even against a tired opponent.
function extend(ticks, defend = false) {
  for (let i = 0; i < ticks && !s.end && a.mode === 'top'; i++)
    step(s, [{ key: 'g' }, { keys: defend ? ['lift', 'push'] : [] }])
}
extend(180)
check.ok(!s.end && b.danger > 0)
extend(480)
check.equal(s.end.reason, 'Tap out')
reset()
press('b')
b.stamina = 5
extend(180)
check.ok(!s.end && b.danger > 0)
extend(180, true)
check.equal(b.danger, 0)
check.equal(b.mode, 'free')
reset()
press('b')
press('g')
press('', 180)
check.equal(b.danger, 0)
reset()
press('g')
press('v')
check.equal(b.mode, 'free')
reset()
press('l', 28, ['f'])
check.equal(a.mode, 'caught')
press('', 25, [], 'b')
check.ok(a.down > 0)
press('', 200)
check.equal(a.down, 0)
reset()
press('b')
press('', 30, [], 'v')
press('', 40, [], 'b')
check.equal(b.mode, 'top')
press('v')
press('v')
press('v')
check.equal(a.mode, 'free')
reset()
press('h')
check.ok(b.legs[0] < 100)
reset()
press('u')
let hit = 100 - b.head
reset('bare')
press('u')
check.ok(100 - b.head > hit)
reset()
press('j')
s.time = 0.01
press()
check.ok(s.rest > 13 && s.round === 1 && !s.end)
check.ok(decode(snapshot(s), s))
press('', 900)
check.equal(s.round, 2)
check.ok(s.time > 290)
s.round = 3
s.time = 0.01
press()
check.equal(s.end.winner, 0)
reset('trios')
let orig = a.target
press('tab', 1)
check.notEqual(a.target, orig)
let count = 0,
  methods = {}
for (const mode of [
  'quick',
  'duos',
  'trios',
  'stand',
  'bare',
  'open',
  'spar',
  'rank',
  'career',
]) {
  for (let level = 0; level < 4; level++) {
    const fight = create(mode, build(), level)
    for (let i = 0; i < 25000 && !fight.end; i++) {
      step(fight, {})
      for (const p of fight.people)
        if (
          !Number.isFinite(p.x + p.z + p.head + p.body + p.balance + p.stamina)
        )
          throw Error('bad physics')
    }
    check.ok(fight.end)
    methods[fight.end.reason] = (methods[fight.end.reason] || 0) + 1
    count++
  }
}
console.log('CPU bouts', count, methods)
reset()
check.ok(decode(snapshot(s), s))
check.ok(!decode({ people: [{}, {}] }, s))
check.deepEqual(safeInput({ keys: ['f', 'xx'], key: 'unknown' }), {
  keys: ['f'],
  key: '',
})
console.log('all passed')

// Both guard heights recover just under the normal resting rate.
for (const guard of [[' '], [' ', 'shift']]) {
  reset()
  a.stamina = b.stamina = 16
  press('', 60, guard)
  const recovery = (b.stamina - 16) / (a.stamina - 16)
  check.ok(Math.abs(recovery - 0.94) < 1e-6)
}
reset()
press('j', 36, [' '])
check.ok(b.arms[1] < 100 && b.arms[0] === 100)
press('k', 36, [' '])
check.ok(b.arms[0] < 100)
const replay = snapshot(s)
b.arms[0] = 0
check.notEqual(replay.people[1].arms[0], b.arms[0])
reset()
press('j')
const clean = 100 - b.head
check.ok(clean > 0.6 && clean < 1.25)
reset()
a.arms[0] = 10
press('j')
check.ok(100 - b.head < clean * 0.7)
reset()
press('h')
check.ok(b.legs[0] < 100 && b.legs[1] === 100)
press('', 45, [], 'x')
press('h')
check.ok(b.legs[1] < 100)
reset()
press('j', 12, [], 'k')
check.ok(s.events.some((e) => e.msg === 'Counter'))
for (const flip of [1, -1]) {
  for (const [key, x, z] of [
    ['a', -1, 0],
    ['d', 1, 0],
    ['w', 0, -1],
    ['s', 0, 1],
  ]) {
    reset()
    a.x = -flip * 1.8
    b.x = flip * 1.8
    a.yaw = (flip * Math.PI) / 2
    const before = a.x
    for (let i = 0; i < 6; i++) step(s, [{ keys: [key], yaw: Math.PI }, {}])
    check.ok((a.x - before) * x + a.z * z > 0)
    check.ok(Math.abs((a.x - before) * z - a.z * x) < 1e-6)
  }
}
check.equal(safeInput({ yaw: -1, keys: ['v'], key: 'v' }).yaw, -1)
check.equal(safeInput({ yaw: Infinity }).yaw, undefined)
check.ok(build({ arms: 10 }).reach > build().reach)
check.ok(build({ legs: 9 }).kickReach > build().kickReach)
check.ok(build({ shoulders: 8 }).mass > build().mass)
console.log('Guard, limb, build, counter and camera checks passed')

// Exercise the recorded physical controls through the same gesture parser as the browser.
import { gamepad, bind } from './controls.js'
import { roundCard, scoreOf } from './fight.js'
const settings = { binds: {} }
let clock = 1000
const device = gamepad(settings, () => clock)
const sample = () => device.sample(a, b, Math.PI, [])
const down = (k) => device.press(k, a, false)
const up = (k) => device.up(k, a, false)
function tick(n = 1) {
  for (let i = 0; i < n; i++) {
    step(s, [sample(), {}])
    clock += 1000 / 60
    device.consume()
  }
}
function setup() {
  reset()
  device.clear()
}
function tap(k) {
  down(k)
  up(k)
}
for (const [code, expected, side] of [
  ['lmb', 'jab', 0],
  ['rmb', 'cross', 1],
  ['q', 'hook', 0],
  ['e', 'hook', 1],
  ['z', 'uppercut', 0],
  ['c', 'uppercut', 1],
  ['f', 'body', 0],
  ['v', 'body', 1],
]) {
  setup()
  tap(code)
  tick()
  check.equal(a.move, expected)
  check.equal(a.side, side)
  if (code === 'q' || code === 'e' || code === 'f' || code === 'v') {
    setup()
    down(code)
    tick(15)
    check.equal(a.move, ['f', 'v'].includes(code) ? 'teep' : 'overhand')
    setup()
    tap(code)
    tick(6)
    tap(code)
    tick()
    check.equal(a.move, ['f', 'v'].includes(code) ? 'low' : 'elbow')
  }
}
setup()
down('shift')
tap('lmb')
tick(15)
check.ok(b.body < 100 && b.head === 100)
setup()
down('shift')
tap('v')
tick()
check.equal(a.move, 'high')
for (const k of ['control', 'r']) {
  setup()
  down(k)
  tap('f')
  tick()
  up(k)
  check.equal(a.move, 'low')
}
setup()
tap('d')
tick(6)
tap('d')
tick(6)
check.ok(Math.abs(a.lean) > 0.63)
setup()
tap('y')
tick(25)
check.equal(a.lead, 1)
setup()
tap('x')
tick()
check.equal(a.loose, 1)
setup()
a.signature = 100
tap('j')
tap('r')
tick()
check.equal(a.move, 'high')
check.equal(a.signature, 0)
setup()
tap('g')
tick(5)
tap('g')
tick(23)
check.equal(a.grip, 1)
down('shift')
down('w')
tick(20)
check.equal(a.grip, 4)
up('w')
down('a')
tick(45)
check.equal(a.mode, 'free')
setup()
down('g')
tick(3)
down('shift')
tick(32)
check.equal(a.mode, 'clinch')
check.equal(a.grapple, 1)
up('shift')
tick(16)
check.ok(a.lift > 0.5)
up('g')
tick(32)
check.equal(a.mode, 'top')
down('w')
tick(18)
tap('e')
tick(20)
check.ok(b.head < 100)
up('w')
tick(38)
tap('r')
tick(30)
check.ok(b.danger > 0)
check.equal(scoreOf(a)[5], 1)
setup()
down('shift')
down('g')
tick(33)
up('shift')
tick(14)
down('shift')
tick(2)
check.equal(a.mode, 'free')
setup()
tap('g')
tick(30)
down('shift')
down('d')
tick(31)
check.equal(a.mode, 'top')
setup()
tap('g')
tick(35)
tap('f')
tick(24)
check.ok(b.body < 100)
setup()
down('shift')
down('space')
tick()
check.equal(a.guard, 'low')
for (const [key, msg] of [
  ['l', 'Kick caught'],
  ['b', 'Sprawl'],
  ['h', 'Checked'],
]) {
  setup()
  press('', 10, [], key)
  down('space')
  down('shift')
  tick(24)
  check.ok(s.events.some((e) => e.msg === msg))
  if (key === 'l') {
    tap('v')
    tick(18)
    check.ok(b.down > 0)
  }
}
setup()
tap('q')
tick(46)
s.time = 0.01
tick()
check.equal(s.cards[0][0][1], 1)
tick(901)
check.equal(s.round, 2)
check.equal(roundCard(s)[0][1], 0)
check.equal(decode(snapshot(s), create('online', build(), 1, build())).round, 2)
check.equal(safeInput({ key: 'overhand', body: true, side: 1 }).side, 1)
setup()
check.ok(bind(settings, 'q', 'z'))
tap('z')
tick()
check.equal(a.move, 'hook')
console.log(
  'Physical controls, takedowns, posture, timed defense and round cards passed',
)

// Regress the actual render path as well as the simulation. The first
// armbar used to pose the second hand before the rig had created it.
import { Scene } from './lib/three.module.min.js'
import { fighter } from './rig.js'
import { decision } from './fight.js'
for (const bottom of [0, 1]) {
  reset()
  const orig = create('quick', build(), 1, build())
  const rigs = s.people.map((p) => fighter(new Scene(), p.b, false))
  const simulate = (n, key = '', escape = false) => {
    for (let i = 0; i < n; i++) {
      const inputs = [{}, {}]
      if (!i) inputs[1 - bottom] = { key }
      if (escape) inputs[bottom] = { keys: ['lift', 'push'] }
      step(s, inputs)
      const state = decode(snapshot(s), orig)
      check.ok(state)
      rigs.forEach((rig, j) => {
        rig.update(state.people[j], state.elapsed, 1 / 60)
        for (const p of Object.values(rig.last))
          check.ok(Number.isFinite(p.lengthSq()))
      })
    }
  }
  simulate(60, 'b')
  check.equal(s.people[bottom].mode, 'bottom')
  simulate(55, 'g')
  check.ok(s.people[bottom].danger > 0)
  simulate(150, '', true)
  check.equal(s.people[bottom].mode, 'free')
  check.equal(s.people[bottom].danger, 0)
  rigs.forEach((r) => r.dispose())
}
reset()
press('l')
check.ok(b.maxStamina < 99)
const cap = b.maxStamina
press('', 260, [' '])
check.equal(b.stamina, cap)
press('j', 60, [' '])
check.equal(b.maxStamina, cap)
s.time = 0.01
press('', 860)
check.ok(b.maxStamina > cap && b.stamina <= b.maxStamina)
for (const key of ['k', 'h', 'y']) {
  reset()
  press(key, 1)
  const full = a.rate
  reset()
  a.stamina = 26
  press(key, 1)
  check.ok(a.rate < full * 0.8)
}
function travel(energy) {
  reset()
  a.stamina = energy
  for (let i = 0; i < 10; i++) step(s, [{ keys: ['s'] }, {}])
  return Math.abs(a.x + 0.5)
}
check.ok(travel(20) < travel(100) * 0.7)
reset()
s.length = 60
for (let round = 1; round <= 3; round++) {
  s.time = 0.01
  s.people[round === 2 ? 1 : 0].points += 10
  press('', 1)
  if (round !== 3) {
    press('', 901)
    check.equal(s.round, round + 1)
    check.ok(s.time > 59 && s.time <= 60)
  }
}
check.equal(s.end.winner, 0)
check.equal(decision(s).title, 'Unanimous decision')
for (const card of decision(s).cards) check.deepEqual(card.scores, [29, 28])
for (const mode of ['quick', 'duos', 'trios']) {
  const bout = create(mode, build(), 2)
  const packet = snapshot(bout)
  check.ok(decode(packet, bout))
  check.ok(JSON.stringify(packet).length < 32000)
  const joined = decode(packet, create(mode, build(), 2, build()))
  for (const f of packet.people) delete f.b
  const tick = decode(packet, joined, true)
  check.deepEqual(
    tick.people.map((p) => p.b),
    bout.people.map((p) => p.b),
  )
  check.deepEqual(
    tick.people.slice(2).map((p) => p.name),
    bout.people.slice(2).map((p) => p.name),
  )
  packet.people[0].target = 105
  check.ok(!decode(packet, bout))
}
console.log(
  'Armbar rendering and escape, stamina, scorecards and peer team checks passed',
)

import { fitClass, ranges } from './fight.js'
const low = build({ height: 163, muscle: 0, fat: 4 })
const high = build({ height: 203, muscle: 100, fat: 40 })
check.equal(low.lbs, 120)
check.equal(high.lbs, 405)
for (const original of [low, high, build()]) {
  for (const [division, [min, max]] of ranges.entries()) {
    const fitted = fitClass(original, division)
    check.ok(fitted.lbs >= min && fitted.lbs <= max)
    check.equal(fitted.division, division)
    check.equal(fitted.hair, original.hair)
    for (const p of create('trios', fitted).people)
      check.equal(p.b.division, division)
  }
}
for (let d = 0; d < 5; d++) {
  const room = create('quick', fitClass(low, d), 1, fitClass(high, d))
  room.intro = 8
  const guest = decode(snapshot(room), create('quick', build()))
  check.equal(guest.intro, 8)
  check.deepEqual(
    guest.people.map((p) => p.b.division),
    [d, d],
  )
}
