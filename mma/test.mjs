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
check.ok(b.head < 94)
press('g')
press('g')
press('g')
check.equal(s.end.reason, 'Tap out')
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
check.ok(clean > 2 && clean < 4)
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
