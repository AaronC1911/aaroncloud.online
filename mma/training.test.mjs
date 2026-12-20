import { build, create, step, moves } from './fight.js'
import { position, lessons, partner } from './training.js'
import { gamepad } from './controls.js'
import { strict as assert } from 'node:assert'
// A suffix of + holds a button and - releases it. Other entries are taps.
// Contact timing, posture and live drills are driven below on simulation ticks.
const actions = [
  ['d+', 'lmb', 'rmb', 'q', 'z', 'shift+ lmb', 'space+', 'shift+'],
  ['f', 'v+', 'control+ v', 'shift+ f', 'q+', 'q q', 'y'],
  ['mmb', 'j', 'rmb', 'r'],
  ['a a', 's s', 'space+', 'timed', 'catch', 'live'],
  [
    'g',
    'space+',
    'rmb',
    'f',
    'shift+ a+',
    'g g',
    'shift+ w+',
    'shift+ s+',
    'shift+ s+',
  ],
  ['shift+ g+', 'shift-', 'g-', 'shift+ d+'],
  ['space+', 'w+', 'w+', 'g'],
  ['r', 'r', 'shift+ s+'],
  ['timed', 'shift+ s+', 's+', 'g'],
  ['g', 'shift+ d+', 'w+'],
]
let ms = 0
const device = gamepad({ binds: {} }, () => ms)
let s,
  a,
  t,
  total = 0
for (const [n, [name, steps]] of lessons.entries()) {
  for (const [index, task] of steps.entries()) {
    const d = { n, index, initial: device.choice() }
    if (task[3] !== 'continue') {
      s = create('spar', build(), 0, build())
      ;[a, t] = s.people
      if (task[3] !== 'keepBlock') device.clear()
    }
    // Script the partner for reproducibility. test.mjs runs full AI bouts.
    t.ai.delay = 50
    const press = (k) => device.press(k, a, false)
    const release = (k) => device.up(k, a, false)
    const tap = (k) => {
      press(k)
      release(k)
    }
    position(s, d)
    const method = actions[n][index]
    let complete = false
    for (let tick = 0; tick < 500; tick++) {
      const cpu = partner(s, d)
      if (!tick)
        for (const key of method.split(' ')) {
          if (['live', 'catch', 'timed'].includes(key)) continue
          if (key.endsWith('+')) press(key.slice(0, -1))
          else if (key.endsWith('-')) release(key.slice(0, -1))
          else tap(key)
        }
      if (method === 'live' && tick % 40 === 0) tap('lmb')
      if (method === 'catch' && a.mode === 'catch') tap('f')
      if (
        ['catch', 'timed'].includes(method) &&
        t.move &&
        t.phase >= moves[t.move][0] - 0.07
      ) {
        press('shift')
        press('space')
      }
      if (d.kind === 'armbar' && tick % 50 === 0) tap('r')
      if ((d.kind === 'top' || d.kind === 'resist') && tick === 25) tap('q')
      step(s, [device.sample(a, t, Math.PI, []), cpu])
      device.consume()
      ms += 1000 / 60
      if (d.check({ a, t, s, initial: d.initial, choice: device.choice() })) {
        complete = true
        break
      }
    }
    if (!complete)
      console.log(
        'failed',
        name,
        index,
        task[0],
        a.mode,
        a.move,
        a.landed,
        a.hits,
        a.escape,
        a.grip,
        a.grapple,
        s.events.map((e) => e.msg),
      )
    else total++
  }
}
console.log('Passed', total, 'of', lessons.flatMap((l) => l[1]).length)
assert.equal(total, lessons.flatMap((l) => l[1]).length)
