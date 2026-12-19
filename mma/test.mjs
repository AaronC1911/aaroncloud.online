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
    for (let i = 0; i < 12000 && !fight.end; i++) {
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
