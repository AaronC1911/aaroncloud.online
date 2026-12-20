import { label } from './controls.js?v=4'
// A step is credited from simulation state after contact. Key presses alone
// cannot complete a strike, catch, sprawl, takedown or submission.
const hit =
  (move, body = false) =>
  ({ a }) =>
    a.landed > 0 && a.move === move && (!body || a.toBody)
const event =
  (name) =>
  ({ s }) =>
    s.events.some((e) => e.msg === name)
const guard =
  (g) =>
  ({ a }) =>
    a.guard === g
const mode =
  (m) =>
  ({ a }) =>
    a.mode === m
const strike = (title, text, move, body) => [title, text, hit(move, body)]
export const courses = ['Striking', 'Wrestling']
export const lessons = [
  [
    'Pads',
    [
      [
        'Footwork',
        'Move with [w] [a] [s] [d]. Take a step to either side. Your fighter faces the coach automatically.',
        ({ a }) => a.pace > 0.26,
      ],
      strike(
        'Jab',
        'Click [lmb] once. Touch the target with your lead hand, then bring the glove back.',
        'jab',
      ),
      strike(
        'Cross',
        'Click [rmb] to drive the rear hand through the target.',
        'cross',
      ),
      strike(
        'Hook',
        'Tap and release [q] or [e] for a short hook. Holding it changes the punch.',
        'hook',
      ),
      strike(
        'Uppercut',
        'Press [z] or [c] up the middle. Uppercuts work best at close range.',
        'uppercut',
      ),
      strike(
        'Body shot',
        'Hold [shift] and click [lmb] to jab below the guard. Body shots cut maximum stamina.',
        'jab',
        true,
      ),
      [
        'Cover up',
        'Hold [space] with both hands high. Stamina still recovers while you block.',
        guard('high'),
      ],
      [
        'Protect the ribs',
        'Keep [space] down and add [shift] for a low block. Release both keys after the block.',
        guard('low'),
        'keepBlock',
      ],
    ],
  ],
  [
    'Heavy bag',
    [
      strike(
        'Round kick',
        'Tap [f] or [v] once to strike the body. Wait for the leg to come back.',
        'body',
      ),
      strike(
        'Teep',
        'Hold [f] or [v] until the front kick extends. Use the push to make space.',
        'teep',
      ),
      strike(
        'Leg kick',
        'Hold [control] or [r], then tap [f] or [v] to chop the lead leg.',
        'low',
      ),
      strike(
        'Head kick',
        'Hold [shift] and tap [f] or [v]. Save this slower kick for an opening.',
        'high',
      ),
      strike(
        'Overhand',
        'Hold [q] or [e] to loop a punch over the guard.',
        'overhand',
      ),
      strike(
        'Elbow',
        'Double-tap [q] or [e] quickly to shorten a hook into an elbow.',
        'elbow',
      ),
      [
        'Switch sides',
        'Tap [y] to change your lead leg. Protect the damaged leg by putting it behind you.',
        ({ a }) => a.lead !== a.b.stance,
      ],
    ],
  ],
  [
    'Signature strike',
    [
      [
        'Sell a feint',
        'Click the middle button [mmb] to draw out the guard. This is a browser control.',
        ({ a }) => a.move === 'feint',
      ],
      [
        'Pick your strike',
        'Tap [j] once to cycle the signature. Watch the selected move change.',
        ({ choice, initial }) => choice !== initial,
      ],
      [
        'Build the meter',
        'Land a [rmb] cross to fill the last part of the yellow signature meter. In a match, build it by landing strikes.',
        ({ a }) => a.signature >= 100,
        'charge',
      ],
      [
        'Spend the meter',
        'Tap [r] and release. Your selected signature must connect. You get a full bar for this drill.',
        ({ a }) => a.special && a.landed > 0,
        'special',
      ],
    ],
  ],
  [
    'Sparring',
    [
      [
        'Slip off the line',
        'Double-tap [a] or [d] to slip to the side.',
        ({ a }) => Math.abs(a.lean) > 0.47,
      ],
      [
        'Duck',
        'Double-tap [s] or [w] to duck under a hook.',
        ({ a }) => a.bend > 0.44,
      ],
      [
        'Block a cross',
        'Watch the shoulder. Hold [space] when the coach punches. Wait for a blocked hit.',
        event('Blocked'),
        'cross',
      ],
      [
        'Check a kick',
        'Just as the leg comes up, tap [shift] + [space]. Release both to try again.',
        event('Checked'),
        'low',
      ],
      [
        'Catch and sweep',
        'Time [shift] + [space] against the body kick. As soon as you catch it, tap [f] or [v] to sweep.',
        ({ a, t }) => a.drops > 0 && t.down > 0,
        'kick',
      ],
      [
        'Win the exchange',
        'Land three clean shots on a moving partner. Use [lmb] and [rmb], or mix in kicks. Close the distance with [w] [a] [s] [d].',
        ({ a }) => a.hits >= 3,
        'live',
      ],
    ],
  ],
  [
    'Clinch',
    [
      [
        'Close the gap',
        'Tap [g] inside punching range to tie up. Both fighters must be standing.',
        mode('clinch'),
      ],
      [
        'Lock the grip',
        'Hold [space] in the clinch to deny a transition.',
        ({ a }) => a.mode === 'clinch' && a.locked,
        'tie',
      ],
      [
        'Inside hook',
        'Release the lock and click [lmb] or [rmb] to punch inside.',
        hit('inside'),
        'tie',
      ],
      [
        'Clinch knee',
        'Tap [f] or [v] while tied up to drive a knee into the body.',
        hit('knee'),
        'tie',
      ],
      [
        'Push off',
        'Hold [shift] + [a] to create space and let go.',
        event('Break'),
        'tie',
      ],
      [
        'Collar tie',
        'Double-tap [g] while close. Grip the neck to set up knees.',
        event('Collar tie'),
      ],
      [
        'Thai clinch',
        'From the collar tie, hold [shift] + [w] to pull the head down.',
        event('Thai clinch'),
        'collar',
      ],
      [
        'Body lock',
        'Hold [shift] + [s] until you have both arms around the waist.',
        event('Body lock'),
        'tie',
      ],
      [
        'Take the back',
        'From the body lock, hold [shift] + [s] again to turn the corner.',
        event('Back control'),
        'lock',
      ],
    ],
  ],
  [
    'Takedowns',
    [
      [
        'Shoot',
        'Hold [shift] and [g] together through contact. Keep both keys down to secure the legs.',
        ({ a }) => a.grapple && a.mode === 'clinch',
      ],
      [
        'Lift',
        'Keep [g] down. Release only [shift] to lift your partner. If you lose the grip, shoot again.',
        ({ a }) => a.lift > 0.43,
        'continue',
      ],
      [
        'Slam',
        'Release [g] while your partner is lifted. Land on top. If needed repeat the shot and lift.',
        mode('top'),
        'continue',
      ],
      [
        'Inside trip',
        'From a clinch, hold [shift] + [d] until the coach hits the mat.',
        mode('top'),
        'tie',
      ],
    ],
  ],
  [
    'Ground and pound',
    [
      [
        'Control the hips',
        'On top, hold [space] to prevent an escape.',
        ({ a }) => a.locked && a.mode === 'top',
        'top',
      ],
      [
        'Posture up',
        'Release the lock and hold [w] until your chest rises.',
        ({ a }) => a.posture > 0.75,
        'top',
      ],
      [
        'Strike from mount',
        'Keep [w] down. Tap [q] or [e] once your torso is upright. Land a punch.',
        hit('hammer'),
        'top',
      ],
      [
        'Stand up',
        'Release [w] and tap [g] to break contact and get back to your feet.',
        event('Break'),
        'top',
      ],
    ],
  ],
  [
    'Submissions',
    [
      [
        'Isolate an arm',
        'Tap [r] from the top position to start an armbar. Watch the submission meter.',
        ({ t }) => t.danger > 0,
        'top',
      ],
      [
        'Finish the armbar',
        'Tap [r] again after each animation. Keep attacking until the coach taps out.',
        ({ s }) => s.end?.reason === 'Tap out' && s.end.winner === 0,
        'armbar',
      ],
      [
        'Escape the hold',
        'You are underneath now. Hold [shift] + [s] to strip the grip, then keep going until you escape.',
        event('Escaped'),
        'danger',
      ],
    ],
  ],
  [
    'Defending',
    [
      [
        'Sprawl',
        'Watch for the level change. Tap [shift] + [space] just before the shot reaches your legs. Release and repeat if you miss.',
        event('Sprawl'),
        'shoot',
      ],
      [
        'Break the lock',
        'Your partner has a body lock. Hold [shift] + [s] to pummel free.',
        event('Escaped'),
        'locked',
      ],
      [
        'Frame and push',
        'On your back, hold [s] to make room. Fill the recovery meter halfway.',
        ({ a }) => a.escape > 53,
        'bottom',
      ],
      [
        'Get up',
        'With enough space, tap [g] to get up. If pushed back, hold [s] again.',
        event('Back to feet'),
        'space',
      ],
    ],
  ],
  [
    'Sparring',
    [
      [
        'Wrestle for position',
        'Close in and tap [g] to clinch a moving opponent. If you end up underneath, escape with [shift] + [s].',
        mode('clinch'),
        'live',
      ],
      [
        'Secure top control',
        'Hold [shift] + [d] from the clinch, or shoot with [shift] + [g] and release after contact.',
        mode('top'),
        'wrestle',
      ],
      [
        'Score from the top',
        'Hold [w], then land a [q] or [e] strike before your opponent gets out.',
        hit('hammer'),
        'resist',
      ],
    ],
  ],
]
const list = (c) => (c ? [4, 5, 6, 7, 8, 9] : [0, 1, 2, 3])
export const nextLesson = (c, mask) =>
  list(c).find((n) => !(mask & (1 << n))) ?? list(c)[0]
export function school(mask, selected) {
  const done = (n) => Boolean(mask & (1 << n))
  const count = (c) => list(c).filter(done).length
  const complete = (c) => count(c) === list(c).length
  return `<div class="gymTop">${['settings', 'controls', 'log', 'leaders'].map((k, i) => `<button data-do="${k}">${['Settings', 'Controls', 'Match history', 'Leaderboards'][i]}</button>`).join('')}</div>
 <div class="gymHead"><h2>How to play</h2><div class="lessons"><div><span>Courses done</span><b>${+complete(0) + +complete(1)} / 2</b></div>${courses.map((name, c) => `<div><span>${name}</span><b>${complete(c) ? 'Done' : count(c) ? count(c) + ' / ' + list(c).length : '—'}</b><i class="${complete(c) ? 'done' : ''}"></i></div>`).join('')}</div></div>
 <div class="courses">${courses
   .map(
     (
       name,
       c,
     ) => `<div class="course ${c === selected ? 'selected' : ''}" data-course="${c}"><div>Learn <em>${complete(c) ? '✓ Complete' : count(c) ? 'Continue' : 'Start here'}</em></div>
 <button class="courseTitle" data-do="practice:${nextLesson(c, mask)}">${name}</button><small>${list(c).length} lessons · The career gym</small><div class="steps">${list(
   c,
 )
   .map(
     (n, i) =>
       `<button class="lesson" data-do="practice:${n}"><b class="${done(n) ? 'done' : ''}">${i + 1}</b>${lessons[n][0]} ${done(n) ? '<small>✓ Done</small>' : ''}</button>`,
   )
   .join('')}</div>
 <div class="courseEnd">${count(c) ? count(c) + ' / ' + list(c).length + ' lessons' : 'Not done yet'}<button data-do="practice:${nextLesson(c, mask)}"><kbd>Enter</kbd> Start</button></div></div>`,
   )
   .join('')}
 <aside><strong>Coach</strong><small>Career gym &nbsp; · &nbsp; Your own session</small><div id="quote"></div></aside></div>
 <div class="gymFoot"><kbd>A / D</kbd> Pick <kbd>Enter</kbd> Start <button data-do="home"><kbd>Backspace</kbd> Back</button><button data-do="start:spar">Free sparring</button></div>`
}
export function coachText(cfg, d) {
  const [name, steps] = lessons[d.n]
  const [title, text] = steps[d.index]
  return `<small>${courses[+(d.n >= 4)]} &nbsp; / &nbsp; ${name} &nbsp; · &nbsp; ${d.index + 1} / ${steps.length}</small><b>${title}</b><p>${text.replace(/\[([a-z]+)\]/g, (_, k) => '<kbd>' + label(cfg, k) + '</kbd>')}</p><small>Backspace · Retry step &nbsp; / &nbsp; Esc · Pause</small>`
}
export function position(s, d) {
  const task = lessons[d.n][1][d.index],
    kind = task[3]
  d.kind = kind
  d.check = task[2]
  d.age = 0
  d.attack = 1.3
  if (kind === 'continue') return
  const [a, t] = s.people
  a.x = -0.43
  t.x = 0.43
  if (kind === 'charge') a.signature = 99.7
  if (kind === 'special') a.signature = 100
  if (
    [
      'top',
      'space',
      'bottom',
      'armbar',
      'danger',
      'resist',
      'tie',
      'collar',
      'lock',
      'locked',
      'wrestle',
    ].includes(kind)
  ) {
    const below = ['bottom', 'space', 'danger'].includes(kind)
    const standing = ['tie', 'collar', 'lock', 'locked', 'wrestle'].includes(
      kind,
    )
    for (const f of [a, t]) {
      f.pair = 1 - f.id
      f.hold = 180
      f.mode = standing ? 'clinch' : f.id === +below ? 'top' : 'bottom'
    }
    if (kind === 'armbar') t.danger = 38
    if (kind === 'space') a.escape = 64
    if (kind === 'danger') a.danger = 64
    if (kind === 'collar') a.grip = 1
    if (kind === 'lock') a.grip = 2
    if (kind === 'locked') t.grip = 2
  }
}
export function partner(s, d) {
  const [a, t] = s.people
  d.age += 1 / 60
  const k = d.kind
  if (
    k === 'live' ||
    (k === 'resist' && d.age > 3) ||
    (k === 'wrestle' && d.age > 3)
  )
    return undefined
  if (
    ['kick', 'low', 'cross', 'shoot'].includes(k) &&
    d.age > d.attack &&
    t.mode === 'free' &&
    !t.move &&
    !t.down
  ) {
    d.attack = d.age + 2.35
    return { key: { kick: 'l', low: 'h', cross: 'k', shoot: 'b' }[k] }
  }
  if (t.mode === 'free' && !t.move && Math.hypot(t.x - a.x, t.z - a.z) > 0.96)
    return { keys: ['w'] }
  return {}
}
