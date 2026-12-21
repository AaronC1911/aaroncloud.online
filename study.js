const app = document.querySelector('#app'),
  sample = bank(5, 7)
let data = { stats: {}, miss: {}, recent: [], best: 0, tests: [] },
  saved = true
try {
  Object.assign(data, JSON.parse(localStorage.getItem('nc3-v1')))
} catch {
  saved = false
}
function save() {
  try {
    localStorage.setItem('nc3-v1', JSON.stringify(data))
  } catch {
    saved = false
  }
}
let unit = -1,
  mode,
  deck,
  idx,
  score,
  current,
  timer,
  deadline,
  answered,
  streak,
  historyList,
  skill = -1
const pick = (a) => a[Math.floor(Math.random() * a.length)]
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const btn = (text, act, cls = '') => `<button class="${cls}" data-act="${act}">${text}</button>`
const bar = (n, total) =>
  `<progress value="${n}" max="${total || 1}" aria-label="${n} of ${total}"></progress>`
const topics = () =>
  `<select id="topics" aria-label="Topic">${['All topics', ...units].map((x, i) => `<option value="${i - 1}" ${i === unit + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select>`
const pool = () => sample.filter((q) => unit < 0 || q.unit === unit)
function paint(html) {
  app.innerHTML = html
  window.scrollTo(0, 0)
}
function home() {
  clearInterval(timer)
  mode = 'home'
  skill = -1
  const misses = Object.keys(data.miss).length
  paint(`<small>STUDY / NORTH CAROLINA</small><div class="line"><h1>NC Math 3</h1>${btn('Study sheet →', 'sheet')}</div>
 <article><div class="line"><h2>Practice</h2>${topics()}</div><p>Choose a topic for a drill or a 90-second sprint. The sprint clock pauses while you read explanations.</p><div class="row">${btn('10-question drill', 'Drill', 'primary')}${btn('90s sprint', 'Sprint')}${misses ? btn('Fix mistakes · ' + misses, 'Retry') : ''}</div></article>
 <article><h2>Practice tests</h2><p>All nine topics · Untimed · New questions each time</p><div class="row">${btn('Quick test · 18', 'Quick test')}${btn('Full test · 45', 'Full test')}</div>${data.tests.length ? '<p>Recent scores · ' + data.tests.join(' &nbsp; ') + '</p>' : ''}</article>
 <div class="line"><h2>Accuracy by topic</h2><span>Best streak · ${data.best}</span></div>
 <div class="grid">${units
   .map((x, i) => {
     let [a, b] = data.stats[i] || [0, 0]
     return `<button data-act="topic${i}">${x}${bar(a, b)}${b ? a + ' / ' + b + ' correct · ' + Math.round((a / b) * 100) + '%' : 'Start drill →'}</button>`
   })
   .join(
     '',
   )}</div><p>${saved ? 'Saved in this browser.' : 'Storage unavailable. Progress lasts until you leave.'} <a href="https://drive.google.com/file/d/1f8QDLkB6dAq6_RTbUN1dLz872MEpocRk/view">NC Math 3 standards ↗</a></p>`)
}
function sheet() {
  mode = 'sheet'
  paint(
    `<div class="row">${btn('← Study', 'home')}${topics()}${btn('Print / PDF', 'print')}</div><h1>Study sheet</h1>${units
      .map((u, i) =>
        unit !== -1 && i !== unit
          ? ''
          : `<h2>${u}</h2>${sample
              .filter((q) => q.unit === i)
              .map(
                (q) =>
                  `<details><summary>${q.skill}</summary><p>${q.note}</p>${q.svg}<strong>${q.prompt}</strong><p>${q.why} Answer · ${display(q.answer)}</p>${btn('Practice this skill', 'skill' + q.id)}</details>`,
              )
              .join('')}`,
      )
      .join('')}`,
  )
}
const display = (v) => (typeof v === 'number' ? String(+v.toFixed(5)) : v)
// Numeric grammar, with no evaluation of JavaScript or user-defined names.
function parse(raw) {
  let s = raw
    .toLowerCase()
    .trim()
    .replace(/^([a-z]|θ)\s*=\s*/, '')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s/g, '')
  let i = 0
  const take = (t) => (s.startsWith(t, i) ? ((i += t.length), true) : false)
  function atom() {
    if (take('-')) return -atom()
    if (take('+')) return atom()
    let x
    if (take('(')) {
      x = sum()
      if (!take(')')) return NaN
    } else if (take('pi')) x = Math.PI
    else if (take('sqrt')) x = Math.sqrt(atom())
    else {
      let m = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/)
      if (!m) return NaN
      i += m[0].length
      x = Number(m[0])
    }
    if (take('%') && !current?.prompt.includes('percent number')) x /= 100
    return take('^') ? x ** atom() : x
  }
  function product() {
    let x = atom()
    while (i < s.length) {
      if (take('/')) x /= atom()
      else if (take('*') || /^(pi|sqrt|\()/.test(s.slice(i))) x *= atom()
      else break
    }
    return x
  }
  function sum() {
    let x = product()
    while (i < s.length) {
      if (take('+')) x += product()
      else if (take('-')) x -= product()
      else break
    }
    return x
  }
  let value = sum()
  return i === s.length ? value : NaN
}
const keyOf = (q) => q.prompt + '|' + (q.svg || q.choices ? display(q.answer) : '')
function fresh(id) {
  let q
  for (let i = 0; i < 100; i++) {
    let n = 2 + Math.floor(Math.random() * 14),
      m = 2 + Math.floor(Math.random() * 16)
    q = bank(n, m)[id]
    q.seed = [n, m]
    if (!deck.some((p) => keyOf(p) === keyOf(q)) && (i > 65 || !data.recent.includes(keyOf(q))))
      break
  }
  return q
}
function start(type) {
  mode = type
  idx = score = streak = 0
  deck = []
  historyList = []
  const size =
    skill >= 0
      ? 4
      : mode === 'Full test'
        ? 45
        : mode === 'Quick test'
          ? 18
          : mode === 'Sprint'
            ? 36
            : 10
  if (mode === 'Retry')
    deck = Object.values(data.miss).map(([id, n, m]) => ({ ...bank(n, m)[id], seed: [n, m] }))
  else {
    const tests = mode.endsWith('test')
    const bags = units.map((_, i) => shuffle(sample.filter((q) => q.unit === i)))
    let bag = [],
      tries = 0
    while (deck.length < size && tries++ < size * 5) {
      if (!bag.length) bag = tests ? shuffle(bags.map((b) => b.pop())) : shuffle(pool())
      let id = skill >= 0 ? skill : bag.pop().id
      const q = fresh(id)
      if (deck.some((p) => keyOf(p) === keyOf(q)) && !tests) continue
      deck.push(q)
    }
  }
  deadline = 90000
  question()
}
function question() {
  if (idx >= deck.length || deadline <= 0) return finish()
  current = deck[idx]
  answered = false
  const q = current,
    mc = q.choices || idx % 2 === 0
  const val = q.answer
  const delta = Number.isInteger(val) ? 1 : Math.abs(val) < 1 ? 0.1 : 0.5
  const offsets = shuffle([1, 2, 3, -1, -2, -3].filter((i) => val < 0 || val + delta * i >= 0))
  let answers = mc
    ? shuffle([val, ...(q.choices || offsets.slice(0, 3).map((i) => val + delta * i))])
    : []
  const label = mode === 'Sprint' ? '<b id="time"></b>' : mode
  paint(`<div class="question"><div class="line">${btn('← Exit', 'home')}${label}<b>${score} correct · ${streak} streak</b></div><article><div class="line"><small>${units[q.unit].toUpperCase()}</small>${idx + 1} / ${deck.length}</div><div id="bar">${bar(idx, deck.length)}</div><p>${q.skill}</p><h2>${q.prompt}</h2>${q.svg}
 ${mc ? `<div class="answers">${answers.map((v, i) => btn(display(v), 'answer' + i)).join('')}</div>` : `<form><p>Use a number, fraction or expression like 2pi/3 or sqrt(5). Round to the nearest hundredth or closer.</p><div class="row"><input maxlength="90" autocomplete="off" required aria-label="Your answer" placeholder="Your answer"><button class="primary">Check</button></div></form>`}
 <div id="message" role="status"></div><div id="help" class="row">${btn('Hint', 'hint')}${btn('Show answer', 'reveal')}</div><p id="hint"></p></article></div>`)
  app
    .querySelectorAll('.answers button')
    .forEach((el, i) => (el.onclick = () => grade(answers[i] === val, el)))
  const form = app.querySelector('form')
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault()
      let x = parse(form.querySelector('input').value)
      if (!Number.isFinite(x)) {
        document.querySelector('#message').textContent = 'Check the expression and try again.'
        return
      }
      grade(Math.abs(x - val) <= 0.005000001)
    }
  if (mode === 'Sprint') {
    const end = Date.now() + deadline
    function tick() {
      deadline = end - Date.now()
      document.querySelector('#time').textContent = Math.max(0, Math.ceil(deadline / 1000)) + 's'
      if (deadline <= 0) grade(false)
    }
    timer = setInterval(tick, 100)
    tick()
  }
}
function grade(ok, el) {
  if (answered) return
  clearInterval(timer)
  answered = true
  const q = current
  idx++
  score += +ok
  streak = ok ? streak + 1 : 0
  data.best = Math.max(data.best, streak)
  const stats = (data.stats[q.unit] ??= [0, 0])
  stats[0] += +ok
  stats[1]++
  data.recent = [keyOf(q), ...data.recent].slice(0, 180)
  if (ok) delete data.miss[keyOf(q)]
  else data.miss[keyOf(q)] = [q.id, ...q.seed]
  historyList.push({ q, ok })
  save()
  app.querySelectorAll('article button,input').forEach((b) => (b.disabled = true))
  if (el) el.className = ok ? 'good' : 'bad'
  document.querySelector('#bar').innerHTML = bar(idx, deck.length)
  document.querySelector('#help').remove()
  const message = document.querySelector('#message')
  message.innerHTML = `<p class="${ok ? 'good' : 'bad'}">${ok ? 'Correct' : deadline <= 0 ? 'Time up' : 'Review'} · ${display(q.answer)}</p><p>${q.why}</p>${btn(idx === deck.length || deadline <= 0 ? 'Results' : 'Next →', 'next', 'primary')}`
  message.querySelector('button').focus()
}
function finish() {
  if (mode.endsWith('test')) {
    data.tests = [score + '/' + idx, ...data.tests].slice(0, 5)
    save()
  }
  paint(
    `<small>${mode.toUpperCase()} COMPLETE</small><h1>${score} / ${idx} correct</h1>${bar(score, idx)}<p>${Math.round((100 * score) / idx)}% accuracy</p><div class="row">${btn('Study home', 'home')}${Object.keys(data.miss).length ? btn('Fix mistakes', 'Retry', 'primary') : ''}</div>${historyList.map(({ q, ok }) => `<details><summary>${ok ? '✓' : '✗'} ${q.skill}</summary>${q.svg}<p>${q.prompt}</p><strong>${display(q.answer)}</strong><p>${q.why}</p></details>`).join('')}`,
  )
}
app.onchange = (e) => {
  if (e.target.id === 'topics') {
    unit = +e.target.value
    if (mode === 'sheet') sheet()
  }
}
app.onclick = (e) => {
  const a = e.target.closest('button')?.dataset.act
  if (!a || a.startsWith('answer')) return
  if (a === 'sheet') sheet()
  else if (a === 'home') home()
  else if (a === 'hint') document.querySelector('#hint').textContent = current.hint
  else if (a === 'reveal') grade(false)
  else if (a === 'next') question()
  else if (a === 'print') {
    app.querySelectorAll('details').forEach((d) => (d.open = true))
    window.print()
  } else if (a.startsWith('topic')) {
    unit = +a.slice(5)
    start('Drill')
  } else if (a.startsWith('skill')) {
    skill = +a.slice(5)
    start('Drill')
  } else start(a)
}
home()
