import { paintBackdrop } from './texture.js?v=3'
paintBackdrop()
import {
  create,
  names,
  pick,
  step,
  build,
  base,
  styles,
  divisions,
  controls,
  held,
  snapshot,
  clamp,
} from './fight.js?v=3'
import { arena } from './arena.js?v=3'
import { lobby, safeInput, decode } from './net.js?v=3'
import {
  titles,
  pages,
  homeMarkup,
  prepMarkup,
  fighterMarkup,
  sync,
  roll,
} from './studio.js?v=3'
import { mixer } from './audio.js?v=3'
import {
  guide,
  gamepad,
  keyMarkup,
  bind,
  token,
  buttons,
} from './controls.js?v=3'
import {
  time,
  hud,
  introScene,
  countdown,
  replayTitle,
  win,
  score,
} from './broadcast.js?v=3'
const $ = (id) => document.getElementById(id)
const ui = $('menu'),
  stage = arena($('arena'))
const views = ['Broadcast', 'Chase', 'Eyes', 'Corner'],
  levels = ['Rookie', 'Club', 'Pro', 'Elite'],
  ranks = ['Amateur', 'Prospect', 'Contender', 'Challenger', 'Champion']
const modes = {
  quick: ['Quick match', 'Standard MMA · matched weight'],
  stand: ['Stand and bang', 'Striking only · no grappling'],
  open: ['Open weight', 'Any weight class'],
  bare: ['Bare knuckle', 'Unpadded hands · harder punches'],
  duos: ['2 vs 2', 'One CPU teammate'],
  trios: ['3 vs 3', 'Two CPU teammates'],
  spar: ['Sparring', 'Three minutes · practice'],
  rank: ['Ranked', 'Climb the local ladder'],
  career: ['Career', 'Win two division titles'],
  online: ['Online sparring', 'Direct peer connection'],
}
const low =
  (navigator.hardwareConcurrency || 4) <= 4 ||
  (navigator.deviceMemory || 4) <= 4
const defaults = {
  quality: low ? 0 : 1,
  audio: true,
  hud: true,
  sensitivity: 100,
  camera: 0,
  touch: matchMedia('(pointer:coarse)').matches,
  level: 1,
  rival: 0,
  mode: 'quick',
  xp: 0,
  wins: 0,
  clock: true,
  master: 10,
  music: 7,
  clicks: 8,
  effects: 10,
  menuMusic: true,
  fov: 62,
  shake: 10,
  sway: true,
  first: false,
  model: true,
  shadows: true,
  crowd: true,
  glow: true,
  spray: true,
  calls: true,
  hints: true,
  perf: false,
  binds: {},
  slot: 0,
  slots: [null, null, null],
  log: [],
  rank: 0,
  career: [0, 0, 0, 0, 0],
  b: base,
}
let cfg = { ...defaults },
  saved = true
try {
  const data = JSON.parse(localStorage.getItem('breakfall-v1') || '{}')
  for (const k in cfg) if (typeof data[k] === typeof cfg[k]) cfg[k] = data[k]
  cfg.rank = clamp(Math.round(cfg.rank), 0, 4)
  cfg.b = build(cfg.b)
  cfg.slot = clamp(Math.round(cfg.slot), 0, 2)
  cfg.slots = Array.from({ length: 3 }, (_, i) =>
    cfg.slots?.[i] ? build(cfg.slots[i]) : null,
  )
  cfg.log = Array.isArray(cfg.log)
    ? cfg.log
        .filter(
          (f) =>
            f &&
            Object.hasOwn(modes, f.mode) &&
            Number.isInteger(f.title) &&
            Number.isFinite(f.points) &&
            Number.isFinite(f.when) &&
            ['Win', 'Loss', 'Draw'].includes(f.result) &&
            ['Knockout', 'Body TKO', 'Tap out', 'Judges’ decision'].includes(
              f.reason,
            ),
        )
        .slice(0, 50)
    : []
  cfg.camera = clamp(Math.round(cfg.camera), 0, 3)
  cfg.quality = clamp(Math.round(cfg.quality), 0, 3)
  cfg.level = clamp(Math.round(cfg.level), 0, 3)
  cfg.sensitivity = clamp(cfg.sensitivity, 40, 160)
  if (!Array.isArray(cfg.career) || cfg.career.length !== 5)
    cfg.career = [0, 0, 0, 0, 0]
  cfg.career = cfg.career.map((n) => (Number.isInteger(n) ? clamp(n, 0, 3) : 0))
  if (
    !['quick', 'stand', 'open', 'bare', 'duos', 'trios', 'spar'].includes(
      cfg.mode,
    )
  )
    cfg.mode = 'quick'
} catch {
  saved = false
}
function save() {
  try {
    localStorage.setItem('breakfall-v1', JSON.stringify(cfg))
  } catch {
    saved = false
  }
}
if (
  !cfg.binds ||
  Array.isArray(cfg.binds) ||
  Object.keys(cfg.binds).some((k) => !buttons.includes(k)) ||
  Object.values(cfg.binds).some((v) => !buttons.includes(v)) ||
  new Set(buttons.map((k) => cfg.binds[k] || k)).size !== buttons.length
)
  cfg.binds = {}
cfg.first = cfg.camera === 2
const sound = mixer(cfg)
stage.configure(cfg.quality)
let s,
  id = 0,
  screen = '',
  view = 'menu',
  resumeTo = '',
  acc = 0,
  elapsed = 0,
  history = [],
  playhead = 0,
  eventID = 0,
  expire = 0,
  hudTime = 0,
  wasOnline = false,
  lastFrame = 0
let net = null,
  host = false,
  guestTemplate,
  remote = {},
  netTime = 0,
  postFight,
  waitForBuild = false,
  interpolation = null
const pressed = new Set()

function clear() {
  pressed.clear()
  padInput.clear()
  document
    .querySelectorAll('#pad button')
    .forEach((b) => b.classList.remove('active'))
}
const btn = (doIt, label, cls = '') =>
  '<button data-do="' + doIt + '" class="' + cls + '">' + label + '</button>'
const back = (to = 'home', label = '← Back') => btn(to, label, 'minor')
const tag = (text) => '<div class="tag">' + text + '</div>'
const title = (text, kicker = 'Technical MMA') =>
  tag(kicker) + '<h2>' + text + '</h2>'
function select(k, label, items, value = cfg[k]) {
  return (
    '<label class="setting">' +
    label +
    '<select data-k="' +
    k +
    '">' +
    items
      .map(
        (name, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === value ? 'selected' : '') +
          '>' +
          name +
          '</option>',
      )
      .join('') +
    '</select></label>'
  )
}
function slider(k, label, min, max, value) {
  return (
    '<label class="setting">' +
    label +
    ' <output>' +
    value +
    '</output><input type="range" data-k="' +
    k +
    '" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    value +
    '"></label>'
  )
}
function toggle(k, label) {
  return (
    '<label class="setting">' +
    label +
    '<input type="checkbox" data-k="' +
    k +
    '" ' +
    (cfg[k] ? 'checked' : '') +
    '></label>'
  )
}
function menu(name, content, kind = 'sheet') {
  screen = name
  overlay()
  if (!resumeTo)
    sound.ambient(
      name === 'prep' ? 'prep' : name === 'connecting' ? 'crowd' : 'menu',
    )
  $('ring').dataset.scene = kind === 'studio' ? 'studio' : 'home'
  clear()
  ui.hidden = false
  ui.className = kind
  ui.innerHTML =
    '<section class="' +
    (kind === 'custom' ? 'build' : '') +
    '">' +
    content +
    '</section>'
  ui.scrollTop = 0
  $('hud').hidden = $('tools').hidden = $('pad').hidden = true
}
let draft = null,
  matchBuild = null,
  playerName = '',
  menuIndex = 0
function demo(b = cfg.b) {
  id = 0
  view = 'menu'
  s = create('quick', build(b))
  const a = s.people[0]
  a.yaw = -0.19
  a.z = a.x = 0
  s.people.length = 1
  a.target = 0
  stage.reset(s)
}
function leave() {
  net?.close()
  net = null
  waitForBuild = false
  interpolation = null
}
function home() {
  cur = ''
  clock = 0
  menuIndex = 0
  rematch = null
  binding = ''
  stinger?.()
  stinger = null
  leave()
  wasOnline = false
  draft = matchBuild = null
  playerName = ''
  resumeTo = ''
  demo()
  menu('home', homeMarkup(cfg, ranks[cfg.rank], saved), 'landing')
}
function studio(type, name = pick(names)) {
  const b = build(cfg.b)
  draft = {
    type,
    b,
    initial: b,
    division: b.division,
    tab: 0,
    slot: cfg.slot,
    slots: cfg.slots,
    persist: false,
    name: type === 'online' ? 'Online rival' : name,
    clock: type !== 'online' && cfg.clock,
    remaining: 45,
  }
  demo(b)
  view = type === 'fighter' ? 'build' : 'prep'
  renderStudio()
}
function renderStudio() {
  const custom = draft.type === 'fighter'
  menu(
    custom ? 'fighter' : 'prep',
    custom ? fighterMarkup(draft) : prepMarkup(draft),
    'studio',
  )
  syncPreview()
}
function syncPreview() {
  sync(draft)
  const a = s.people[0]
  a.b = draft.b
  a.lead = a.b.stance
  a.appearance = draft.tab === 1
  stage.reset(s)
}
function savePreset() {
  cfg.b = build(draft.b)
  cfg.slot = draft.slot
  cfg.slots[cfg.slot] = cfg.b
  save()
}
function ready() {
  if (!draft || draft.type === 'fighter' || $('ready').disabled) return
  if (draft.persist) savePreset()
  matchBuild = draft.b
  playerName = draft.name
  const type = draft.type
  draft = null
  if (type === 'online') {
    view = 'menu'
    online()
  } else start(type)
}
function randomBuild() {
  draft.b = roll(draft)
  syncPreview()
}
function resetBuild() {
  draft.b = draft.initial
  draft.division = draft.b.division
  $('division').value = draft.division
  syncPreview()
}
function records(type) {
  const leaders = type === 'leaders'
  let fights = cfg.log.slice()
  if (leaders)
    fights = fights
      .filter((f) => f.result === 'Win')
      .sort((a, b) => b.points - a.points)
      .slice(0, 10)
  menu(
    type,
    title(
      leaders ? 'Leaderboards' : 'Match history',
      'Local profile / Last 50 bouts',
    ) +
      '<p>' +
      (leaders
        ? 'Highest scoring wins on this device.'
        : 'Most recent bouts first.') +
      '</p><div class="recordlist">' +
      (fights.length
        ? fights
            .map(
              (f, i) =>
                `<div><b>${leaders ? '#' + (i + 1) : f.result}</b><span>${modes[f.mode][0]} · ${titles[f.title]}<br>${new Date(f.when).toLocaleDateString()} · ${f.reason}</span><b>${f.points} pts</b></div>`,
            )
            .join('')
        : '<p>Finish a ' +
          (leaders ? 'winning ' : '') +
          'bout to record a result.</p>') +
      '</div>' +
      back(),
  )
}
function learn() {
  menu(
    'learn',
    title('How to play', 'Start here') +
      '<p>Choose a weight class in Fight Prep. Adjust the six sliders until the indicator is green, or press T for a legal build. Space starts the bout.</p><h3>Win the exchange</h3><p>Move with WASD. In Broadcast, D moves right and A moves left. Jab with left click, then throw a right-click cross. Hold Space to protect your head or add Shift to cover your body. Tap F or V for round kicks. Double tap to go low or hold for a teep.</p><h3>Watch the silhouette</h3><p>Watch for yellow, orange and red as damage builds. Switch your lead leg with Y. The yellow-green bar shows stamina. Repeated blocks wear down your arms.</p><h3>Ground game</h3><p>Shift + G shoots. Time Shift + Space to sprawl. From the top, hold W then press Q or E to strike. Use R to submit. Hold Shift + S to escape from below.</p>' +
      btn('start:spar', 'Practice with CPU', 'primary') +
      back() +
      btn('controls', 'Controls', 'minor'),
  )
}

function setup() {
  const choices = ['quick', 'stand', 'open', 'bare', 'duos', 'trios', 'spar']
  menu(
    'setup',
    title('Custom fight', 'CPU / Exhibition') +
      '<div class="grid">' +
      choices
        .map((k) =>
          btn(
            'mode:' + k,
            '<b>' + modes[k][0] + '</b><small>' + modes[k][1] + '</small>',
            'choice ' + (k === cfg.mode ? 'on' : ''),
          ),
        )
        .join('') +
      '</div>' +
      select('level', 'Difficulty', levels) +
      select('rival', 'Opponent style', ['Random', ...styles]) +
      '<div class="bottom">' +
      back() +
      btn('start:' + cfg.mode, 'Fight prep', 'primary') +
      '</div>',
  )
}
function progression(type) {
  const career = type === 'career',
    b = build(cfg.b),
    titles = cfg.career.filter((v) => v >= 3).length
  menu(
    type,
    title(
      career ? 'Road to two belts' : 'Ranked ladder',
      'Local progression / CPU',
    ) +
      (career
        ? '<p>Win three fights per division. Change your build in My fighter to challenge another division. ' +
          (titles >= 2 ? 'Double champion!' : titles + ' of 2 belts earned.') +
          '</p>' +
          divisions
            .map(
              (d, i) =>
                '<div class="setting ' +
                (i === b.division ? 'lime' : '') +
                '">' +
                d +
                '<b>' +
                (cfg.career[i] >= 3 ? 'Champion' : cfg.career[i] + ' / 3') +
                '</b></div>',
            )
            .join('')
        : '<p>Win to advance. A loss drops you one rank. Defend your title at the top.</p>' +
          ranks
            .map(
              (r, i) =>
                '<div class="setting ' +
                (i === cfg.rank ? 'lime' : '') +
                '">' +
                r +
                '<b>' +
                (i === cfg.rank ? 'You' : i < cfg.rank ? '✓' : '') +
                '</b></div>',
            )
            .join('')) +
      '<div class="bottom">' +
      back() +
      btn('fighter', 'My fighter') +
      btn('start:' + type, 'Fight · ' + levels[difficulty(type)], 'primary') +
      '</div>',
  )
}
const tabs = ['Audio', 'Graphics', 'Camera', 'Interface', 'Controls']
let tab = 0,
  category = 'Basics',
  binding = '',
  lastView = 0
const details = {
  master: 'Adjust all audio together.',
  music: 'Menu and walkout music.',
  clicks: 'Clicks and page transitions.',
  effects: 'Impacts, horn, movement and crowd.',
  fov: 'Widen or narrow the broadcast camera.',
  shake: 'Adjust the camera kick on impact.',
  sway: 'Tilt the view briefly when rocked.',
  camera:
    'Broadcast follows both fighters. Press P to enter or leave first person.',
  clock: 'Use the 45 second weigh-in countdown for CPU fights.',
  touch: 'Show the classic on-screen buttons.',
  quality:
    'Low reduces draw calls and resolution. High and Ultra add real shadows and multisampling.',
  shadows: 'Available on High and Ultra.',
  crowd: 'Spectators are hidden on Low.',
  glow: 'Extra arena lights on High and Ultra.',
  calls: 'Show clean shots, counters and defensive reads above the action.',
  hints: 'Show the key reference during the opening exchange.',
  model: 'Draw your fighter on the home screen.',
  spray: 'Show impact particles on Medium and above.',
  perf: 'Display render frame rate.',
}
function options(i = tab) {
  tab = (i + tabs.length) % tabs.length
  binding = ''
  const volume = (k, text) => slider(k, text, 0, 10, cfg[k])
  const content = [
    '<h4>Volume</h4>' +
      volume('master', 'Master volume') +
      volume('music', 'Music volume') +
      volume('effects', 'Sound effects') +
      volume('clicks', 'Menu sounds') +
      '<h4>Music</h4>' +
      toggle('menuMusic', 'Menu music') +
      toggle('audio', 'Enable audio'),
    '<h4>Performance</h4>' +
      select('quality', 'Graphics quality', [
        'Low · laptop',
        'Medium',
        'High',
        'Ultra',
      ]) +
      toggle('shadows', 'Shadows') +
      toggle('crowd', 'Crowd') +
      toggle('model', 'Menu fighter') +
      '<h4>Look</h4>' +
      toggle('glow', 'Glow') +
      toggle('spray', 'Impact effects'),
    '<h4>Fight camera</h4>' +
      slider('fov', 'Field of view', 48, 87, cfg.fov) +
      volume('shake', 'Camera shake') +
      toggle('sway', 'Rocked sway') +
      toggle('first', 'First person') +
      select('camera', 'Camera', views) +
      slider('sensitivity', 'Camera response', 40, 160, cfg.sensitivity),
    '<h4>Fight HUD</h4>' +
      toggle('calls', 'Hit callouts') +
      toggle('hints', 'Control hints') +
      toggle('hud', 'Fight HUD') +
      '<h4>Screen</h4>' +
      toggle('perf', 'Performance stats') +
      '<h4>Match</h4>' +
      toggle('clock', '45-second CPU prep timer') +
      select('level', 'Quick match CPU', levels),
    '<h4>Layout</h4>' +
      btn('resetkeys', 'Reset keys') +
      toggle('hints', 'Controls guide') +
      toggle('touch', 'Touch buttons · Classic') +
      '<h4>Moves</h4>' +
      Object.keys(guide)
        .map((c) => btn('group:' + c, c, c === category ? 'current' : ''))
        .join(''),
  ][tab]
  menu(
    tab === 4 ? 'controls' : 'settings',
    `<nav><kbd>Q</kbd>${tabs.map((name, j) => btn('tab:' + j, name, j === tab ? 'current' : '')).join('')}<kbd>E</kbd></nav>
 <div class="optiongrid"><div class="settingList"><h3>${tabs[tab]} ${!tab ? 'settings' : ''}</h3>${content}</div><aside id="descriptor"></aside></div>
 <footer>${back(resumeTo || 'home', '<kbd>Backspace</kbd> Back')} <kbd>Q / E</kbd> Tab &nbsp; <kbd>A / D</kbd> Change &nbsp; <kbd>R</kbd> Reset</footer>`,
    'options',
  )
  if (tab === 4) explain()
  else describe(ui.querySelector('.setting'))
}
function settings() {
  options(0)
}
function controlsPanel() {
  options(4)
}
function describe(el) {
  const k = el?.querySelector('[data-k]')?.dataset.k
  if (!k) return
  $('descriptor').innerHTML =
    '<h2>' +
    el.firstChild.textContent +
    '</h2><p>' +
    (details[k] || 'Changes apply immediately and save on this device.') +
    '</p>'
}
function explain() {
  const output = $('descriptor')
  output.innerHTML = `<h2>${category}</h2><small id="rebind">${category === 'Browser' ? 'Browser additions' : 'Click a key to change it'}</small>${guide[
    category
  ]
    .map((row) => {
      const [k, v] = row.split('|')
      return (
        '<div class="moveRow"><b>' +
        k +
        '</b><span>' +
        keyMarkup(cfg, v) +
        '</span></div>'
      )
    })
    .join('')}`
  ui.querySelectorAll('[data-do^="group:"]').forEach((b) =>
    b.classList.toggle('current', b.textContent === category),
  )
}
function listen(code) {
  if (!binding) return false
  if (code === 'escape' || code === 'backspace') binding = ''
  else if (bind(cfg, binding, code)) {
    save()
    binding = ''
    $('guide').replaceChildren()
  } else {
    $('rebind').textContent =
      'Choose one of the listed combat keys or mouse buttons'
    return true
  }
  explain()
  return true
}
function optionKeys(k) {
  if (k === 'q' || k === 'e') {
    options(tab + (k === 'q' ? -1 : 1))
    return true
  }
  const rows = [
    ...ui.querySelectorAll(
      '.settingList input,.settingList select,.settingList button',
    ),
  ]
  const active = rows.includes(document.activeElement)
    ? document.activeElement
    : rows[0]
  if (['arrowdown', 'arrowup'].includes(k)) {
    const j =
      (rows.indexOf(active) + (k === 'arrowdown' ? 1 : -1) + rows.length) %
      rows.length
    rows[j].focus()
    return true
  }
  if (!['a', 'd', 'r'].includes(k)) return false
  if (active.tagName === 'BUTTON') {
    if (k === 'r') $('menu').querySelector('[data-do="resetkeys"]')?.click()
    else active.click()
    return true
  }
  const key = active.dataset.k
  active.focus()
  if (active.type === 'checkbox')
    active.checked = k === 'r' ? defaults[key] : !active.checked
  else if (k === 'r') active.value = defaults[key]
  else if (active.tagName === 'SELECT')
    active.selectedIndex =
      (active.selectedIndex + (k === 'd' ? 1 : -1) + active.length) %
      active.length
  else if (k === 'd') active.stepUp()
  else active.stepDown()
  active.dispatchEvent(new Event('input', { bubbles: true }))
  return true
}
function highlight(e) {
  const b = e.target.closest('button,.setting')
  if (!b || b.contains(e.relatedTarget)) return
  sound.play('tick', 0.52)
  const action = b.dataset.do || ''
  if (
    tab === 4 &&
    screen === 'controls' &&
    action.startsWith('group:') &&
    !binding
  ) {
    category = action.split(':')[1]
    explain()
  } else if (screen === 'settings' && b.matches('.setting')) describe(b)
  else if (screen === 'home' && b.matches('.modes button:not(.customize)')) {
    ui.querySelector('.feature')?.classList.remove('feature')
    b.classList.add('feature')
    menuIndex = [...ui.querySelectorAll('.modes button')].indexOf(b)
  }
}
ui.addEventListener('pointerover', highlight)
ui.addEventListener('focusin', highlight)

function pause() {
  if (screen !== 'fight') return
  if (net) {
    disconnectToCPU()
    return
  }

  resumeTo = 'pause'
  menu(
    'pause',
    title('Paused', modes[s.mode][0]) +
      '<div class="stack">' +
      btn('resume', 'Resume', 'primary') +
      btn('controls', 'Controls') +
      btn('settings', 'Settings') +
      btn('home', 'Leave fight') +
      '</div>',
  )
}
function resume() {
  overlay()
  cur = ''
  lastNumber = 0
  forceGuide = false
  sound.ambient('crowd')
  $('guide').replaceChildren()
  $('calls').replaceChildren()
  $('callout').textContent = ''
  screen = 'fight'
  $('ring').dataset.scene = 'fight'
  resumeTo = ''
  ui.hidden = true
  document.activeElement?.blur?.()
  view = views[cfg.camera]
  clear()
  $('tools').hidden = false
  $('pause').textContent = net ? 'Go offline' : 'Pause'
  $('pad').hidden = !cfg.touch
  $('hud').hidden = !cfg.hud
  hudTime = 0
  $('view').textContent = view
  acc = 0
  fightPhase()
}
function difficulty(type) {
  return type === 'rank'
    ? Math.min(3, cfg.rank)
    : type === 'career'
      ? cfg.career[build(cfg.b).division]
      : cfg.level
}
function start(type, other = null) {
  if (!Object.hasOwn(modes, type)) return
  id = type === 'online' && !host ? 1 : 0
  wasOnline = type === 'online'
  const player = build(matchBuild || cfg.b)
  s = create(
    type,
    player,
    type === 'career' ? cfg.career[player.division] : difficulty(type),
    other || rematch,
  )
  if (rematch) s.people[1].name = playerName
  rematch = null
  if (!wasOnline) s.people[0].name = titles[player.title]
  if (playerName && !wasOnline) {
    const same = s.people.find((p) => p.name === playerName)
    if (same) same.name = s.people[1].name
    s.people[1].name = playerName
  }
  if (type !== 'rank' && type !== 'career' && !wasOnline && cfg.rival)
    s.people[1].b.style = cfg.rival - 1
  if (wasOnline && !host) guestTemplate = s
  s.intro = type === 'spar' ? 0 : 5
  if (s.intro) for (const f of s.people) f.x = f.team ? 3.58 : -3.58
  lastStep = 0
  activeCard = 0
  forceGuide = false
  cur = ''
  clock = 0
  $('left').replaceChildren()
  $('right').replaceChildren()
  $('timer').replaceChildren()
  history = []
  eventID = 0
  netTime = 0
  remote = {}
  stage.reset(s)
  if (wasOnline || type === 'spar') resume()
  else
    sequence(
      [
        ['Enter', 4.8],
        ['Tape', 4],
      ],
      resume,
    )
}
function flash(msg, time = 0.77) {
  const box = $('callout')
  box.textContent = msg
  box.getAnimations().forEach((a) => a.cancel())
  box.animate(
    [
      { opacity: 0, transform: 'translateX(-50%) scale(.8)' },
      { offset: 0.14, opacity: 1, transform: 'translateX(-50%) scale(1.05)' },
      { offset: 0.68, opacity: 1, transform: 'translateX(-50%) scale(1)' },
      { opacity: 0, transform: 'translateX(-50%) scale(1)' },
    ],
    { duration: time * 1000, fill: 'forwards' },
  )
  expire = elapsed + time
}
function online() {
  leave()
  demo()
  menu(
    'online',
    title('Online sparring', '1 vs 1 / WebRTC') +
      '<p>Direct, unranked fights. Your peer may see your IP address. Shared PeerJS signaling and some school networks can prevent connections. There is no live pause.</p><div class="stack">' +
      btn('queue', 'Find opponent', 'primary') +
      btn('room', 'Create private room') +
      '<div class="row"><input id="code" placeholder="Room code" aria-label="Room code" maxlength="10" autocomplete="off">' +
      btn('join', 'Join room') +
      '</div></div><p id="status">Public search waits up to 25 seconds.</p>' +
      back() +
      btn('start:spar', 'Spar with CPU'),
  )
  const hash = location.hash.slice(1)
  if (/^[a-f0-9]{10}$/.test(hash)) $('code').value = hash
}
function connect(type) {
  const code =
    type === 'join'
      ? $('code').value.trim().toLowerCase()
      : Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) =>
          n.toString(16).padStart(2, '0'),
        ).join('')
  if (!/^[0-9a-f]{10}$/.test(code)) {
    $('status').textContent = 'Enter the 10-character room code.'
    return
  }
  menu(
    'connecting',
    title(type === 'queue' ? 'Public search' : 'Private room') +
      '<p id="status">Connecting to PeerJS…</p><div id="invite"></div>' +
      back('online', 'Cancel'),
  )
  view = 'Wait'
  clock = 0
  $('ring').dataset.scene = 'fight'
  ui.classList.add('searching')
  net = lobby(type, code, {
    wait() {
      $('status').textContent =
        type === 'queue'
          ? 'Waiting for a second fighter…'
          : 'Waiting for a friend · room closes in two minutes'
      if (type === 'room') {
        $('invite').innerHTML =
          '<h3>' +
          code +
          '</h3><div class="setting"><input id="link" readonly aria-label="Invitation link">' +
          btn('copy', 'Copy link') +
          '</div>'
        $('link').value = location.href.split('#')[0] + '#' + code
      }
    },
    ready(isHost) {
      host = isHost
      waitForBuild = true
      $('status').textContent = 'Opponent connected. Preparing fighters…'
      if (!host) net.send({ b: matchBuild || cfg.b })
    },
    receive(data) {
      if (waitForBuild) {
        if (host) {
          if (!data?.b) return
          waitForBuild = false
          start('online', build(data.b))
          net.send(snapshot(s))
        } else {
          const initial = create('online', build(), 1, build()),
            fresh = decode(data, initial)
          if (!fresh) return
          waitForBuild = false
          start('online', build(cfg.b))
          s = fresh
          guestTemplate = initial
          stage.reset(s)
        }
        return
      }
      if (screen !== 'fight') return
      if (host) {
        const input = safeInput(data)
        remote = input.key
          ? input
          : { ...remote, keys: input.keys, yaw: input.yaw }
      } else {
        const fresh = decode(data, guestTemplate)
        if (!fresh) return
        interpolation = { from: s, to: fresh, at: performance.now() }
        if (fresh.end) {
          s = fresh
          result()
        }
      }
    },
    failed(message) {
      if (screen === 'fight') disconnectToCPU()
      else {
        leave()
        demo()
        menu(
          'failed',
          title('No connection') +
            '<p>' +
            message +
            '</p>' +
            btn('start:spar', 'Spar with CPU', 'primary') +
            back('online', 'Try online again'),
        )
      }
    },
  })
}
function disconnectToCPU() {
  leave()
  s.mode = 'spar'
  for (const a of s.people) a.ai = create('spar', a.b, cfg.level).people[0].ai
  resume()
  flash('Offline · CPU took over', 2)
}
function result() {
  const { winner, reason } = s.end,
    won = winner === id % 2,
    draw = winner === -1,
    a = s.people[id],
    mode = s.mode
  postFight = s
  if (net && host) net.send(snapshot(s))
  if (net) {
    const previous = net
    setTimeout(() => previous.close(), 650)
    net = null
  }
  cfg.log.unshift({
    mode: wasOnline ? 'online' : mode,
    when: Date.now(),
    points: Math.round(a.points),
    title: a.b.title,
    result: draw ? 'Draw' : won ? 'Win' : 'Loss',
    reason,
  })
  cfg.log.length = Math.min(cfg.log.length, 50)
  save()
  gain = 0
  if (!wasOnline && mode !== 'spar') {
    gain = won ? 60 : draw ? 20 : 10
    cfg.xp += gain
    if (won) cfg.wins++
    if (mode === 'rank')
      cfg.rank = clamp(cfg.rank + (draw ? 0 : won ? 1 : -1), 0, 4)
    if (mode === 'career' && won)
      cfg.career[a.b.division] = Math.min(3, cfg.career[a.b.division] + 1)
    save()
  }
  history.push(snapshot(s))
  finish()
}
const show = $('show')
let sceneList = [],
  cur = '',
  clock = 0,
  duration = 0,
  done,
  stinger,
  activeCard = 0,
  gain = 0,
  manualReplay = false
let forceGuide = false,
  lastStep = 0,
  lastNumber = 0,
  rematch = null
function overlay(html = '', kind = '') {
  show.className = kind
  show.innerHTML = html
  show.hidden = !html
}
const skipButton = (text = 'Skip') =>
  '<button class="skip" data-do="skip"><kbd>Space</kbd> ' + text + '</button>'
function begin(type) {
  if (type === 'spar') {
    studio(type)
    return
  }
  if (screen !== 'home') {
    demo()
    menu('home', homeMarkup(cfg, ranks[cfg.rank], saved), 'landing')
  }
  playerName = pick(names)
  s = create(type, build(cfg.b))
  s.people[0].x = 0
  s.people[0].yaw = -0.19
  s.people[0].name = titles[cfg.b.title]
  s.people[1].name = playerName
  stage.reset(s)
  sequence(
    [
      ['Found', 2.67],
      ['Fly', 1.12],
      ['Wait', 2.75],
      ['Class', 4],
    ],
    () => studio(type, playerName),
  )
}
function sequence(list, callback) {
  sceneList = list
  done = callback
  screen = 'sequence'
  clear()
  $('hud').hidden = $('pad').hidden = $('tools').hidden = true
  nextScene()
}
function nextScene(skip = false) {
  stinger?.()
  stinger = null
  lastNumber = 0
  clock = 0
  if (skip || !sceneList.length) {
    overlay()
    cur = ''
    const callback = done
    done = null
    callback?.()
    return
  }
  ;[cur, duration] = sceneList.shift()
  view = cur === 'Found' ? 'menu' : cur
  if (cur !== 'Found') {
    ui.hidden = true
    $('ring').dataset.scene = 'fight'
  }
  if (cur === 'Enter') {
    $('hud').hidden = !cfg.hud
    updateHUD()
  } else $('hud').hidden = true
  sound.ambient(['Enter', 'Wait', 'Class'].includes(cur) ? 'crowd' : '')
  if (cur === 'Found') stinger = sound.play('found')
  if (cur === 'Fly') stinger = sound.play('swoop')
  if (cur === 'Wait') stinger = sound.play('walk')
  if (cur === 'Tape') stinger = sound.play('tape')
  overlay(introScene(cur, s) + skipButton(), 'scene ' + cur)
  sceneTick(0)
}
function sceneTick(dt) {
  clock += dt
  const t = show.querySelector('time')
  if (t) t.textContent = Math.ceil(Math.max(0, duration - clock))
  if (clock >= duration) nextScene()
}
function skip() {
  if (screen === 'sequence') nextScene(true)
  else if (screen === 'fight' && s.intro && !net) {
    s.intro = 0
    fightPhase()
  } else if (screen === 'finish') startReplay(false)
  else if (screen === 'replay') endReplay()
  else if (screen === 'victory') scoreboard()
}
function fightPhase() {
  if (s.intro) {
    if (cur !== 'Count') {
      cur = 'Count'
      overlay(countdown(s, cfg) + (net ? '' : skipButton()), 'scene Count')
      $('pad').hidden = true
      $('tools').hidden = true
    }
    const count = Math.ceil(s.intro)
    if (count !== lastNumber) {
      show.querySelector('time').textContent = count
      sound.play('beep')
      lastNumber = count
    }
  } else if (s.rest) {
    if (cur !== 'Break') {
      cur = 'Break'
      clear()
      sound.play('horn')
      overlay()
      $('pad').hidden = true
    }
  } else if (cur) {
    if (cur === 'Count' || cur === 'Break') {
      sound.play('bell', cur === 'Break' ? 0.52 : 1)
    }
    cur = ''
    overlay()
    $('tools').hidden = false
    $('pad').hidden = !cfg.touch
    lastNumber = 0
  }
}
function updateHUD() {
  hud(s, id, cfg, padInput.choice(), forceGuide)
}
function announce(e) {
  if (!cfg.calls || !e.msg || e.msg.startsWith('Round ')) return
  const target = $('calls'),
    box = document.createElement('b')
  const [x, y] = stage.project(e.who)
  box.textContent = e.msg
  box.style.left = x * 100 + '%'
  box.style.top = y * 100 + '%'
  box.style.color = /Rocked|Stunned|Hurt|Knock/.test(e.msg)
    ? '#ff8e32'
    : /Counter|Sweep/.test(e.msg)
      ? '#ffe12c'
      : '#fff'
  if (target.childElementCount >= 2) target.firstChild.remove()
  if (target.children.length) target.firstChild.style.marginTop = '-1.4em'
  target.append(box)
  setTimeout(() => box.remove(), 790)
}
// Preserve the final score while the winner draws back and the defeated rig falls.
function settle(state, dt) {
  return {
    ...state,
    elapsed: state.elapsed + dt,
    people: state.people.map((a) => {
      const recoil = a.recoil * Math.exp(-dt * 6),
        sway = a.sway * Math.exp(-dt * 6)
      return {
        ...a,
        recoil,
        sway,
        pace: 0,
        guard: '',
        phase: a.phase + dt * 0.93,
        move: dt > 0.37 ? '' : a.move,
        x: a.x + Math.sin(a.yaw) * (a.ko ? -0.13 : -0.33) * clamp(dt * 1.5),
        z: a.z + Math.cos(a.yaw) * (a.ko ? -0.13 : -0.33) * clamp(dt * 1.5),
      }
    }),
  }
}
function finish() {
  clock = 0
  cur = ''
  screen = 'finish'
  view = 'Finish'
  $('tools').hidden = $('pad').hidden = true
  clear()
  updateHUD()
  overlay(skipButton(), 'finish')
  if (s.end.reason.includes('decision')) sound.play('horn')
  sound.play('roar')
}
function startReplay(manual = true) {
  manualReplay = manual
  if (history.length < 3) {
    endReplay()
    return
  }
  screen = 'replay'
  clock = 0
  $('ring').dataset.scene = 'fight'
  ui.hidden = true
  $('hud').hidden = $('tools').hidden = true
  view = 'Replay'
  playhead = Math.max(history[0].elapsed, postFight.elapsed - 3.38)
  s = history.find((f) => f.elapsed >= playhead) || history[0]
  stage.reset(s)
  eventID = s.events.at(-1)?.id || 0
  overlay(replayTitle(postFight) + skipButton('Skip replay'), 'scene replays')
  sound.play('swoop')
}
function replayFrame(dt) {
  clock += dt
  playhead += dt * (postFight.elapsed - playhead < 0.9 ? 0.35 : 0.57)
  const i = history.findIndex((f) => f.elapsed >= playhead)
  if (i < 0) {
    const tail = (playhead - postFight.elapsed) / 0.35
    s = settle(postFight, tail)
    for (const e of s.events)
      if (e.id > eventID) {
        eventID = e.id
        sound.impact(e)
      }
    if (tail > 2.42) endReplay()
    return
  }
  const f = history[i],
    prev = history[Math.max(0, i - 1)]
  const u = clamp(
    (playhead - prev.elapsed) / Math.max(0.001, f.elapsed - prev.elapsed),
  )
  s = {
    ...f,
    people: f.people.map((p, j) => {
      const a = prev.people[j],
        q = { ...p }
      for (const k of [
        'x',
        'z',
        'yaw',
        'step',
        'bend',
        'lean',
        'recoil',
        'sway',
        'impact',
        'posture',
        'lift',
      ])
        q[k] = a[k] + (p[k] - a[k]) * u
      if (p.move === a.move) q.phase = a.phase + (p.phase - a.phase) * u
      return q
    }),
  }
  show.querySelector('time').textContent = time(s.time)
  for (const e of s.events)
    if (e.id > eventID) {
      eventID = e.id
      sound.impact(e)
    }
}
function endReplay() {
  s = postFight
  stage.reset(s)
  clock = 0
  if (manualReplay) {
    scoreboard()
    return
  }
  screen = 'victory'
  view = 'Win'
  sound.play('swoop')
  sound.play('applause')
  overlay(win(s) + skipButton(), 'scene ceremony')
}
function scoreboard() {
  s = postFight
  screen = 'results'
  clock = 0
  view = 'Podium'
  $('hud').hidden = $('tools').hidden = $('pad').hidden = true
  overlay(
    score(s, cfg, id, activeCard, wasOnline, gain, history.length > 3),
    'scoreboard',
  )
}
function card(n) {
  activeCard = (n + s.round + 1) % (s.round + 1)
  scoreboard()
}
function emote(i) {
  const a = s.people[id]
  a.gesture = i
  a.emote = 1.2
  if (screen === 'home') overlay()
}
function wheel() {
  if (!show.hidden) {
    overlay()
    return
  }
  overlay(
    '<div class="wheel">Emote' +
      ['Arms up', 'Respect', 'Showboat', 'Salute', 'Ready', 'Come on']
        .map((v, i) => btn('celebrate:' + i, '<kbd>' + (i + 1) + '</kbd> ' + v))
        .join('') +
      '</div>',
    'emotes',
  )
}
function nextFight(same) {
  if (wasOnline) {
    demo()
    online()
    return
  }
  const mode = postFight.mode
  if (same) {
    rematch = postFight.people[1].b
    start(mode)
  } else {
    home()
    begin(mode)
  }
}

function camera() {
  cfg.camera = (cfg.camera + 1) % views.length
  cfg.first = cfg.camera === 2
  view = views[cfg.camera]
  $('view').textContent = view
  save()
}
const pad = [
  ['q', 'w', 'e', 'a', 's', 'd', 'shift', ' ', 'v', 'r', 'f', 'x'],
  ['u', 'i', 'o', 'j', 'k', 't', 'h', 'l', 'y', 'g', 'b', 'tab'],
]
const labels = [
  'Slip',
  'In',
  'Slip',
  'Left',
  'Out',
  'Right',
  'Duck',
  'Block',
  'V',
  'Check',
  'Catch',
  'Swap',
  'Hook',
  'Upper',
  'Feint',
  'J',
  'K',
  'Push',
  'Leg',
  'Body',
  'High',
  'G',
  'B',
  'Target',
]
$('pad').innerHTML = pad
  .map(
    (row, i) =>
      '<div>' +
      row
        .map(
          (k, j) =>
            '<button data-key="' + k + '">' + labels[i * 12 + j] + '</button>',
        )
        .join('') +
      '</div>',
  )
  .join('')
const padInput = gamepad(cfg)
function input(k) {
  if (held.includes(k)) pressed.add(k)
  if (Object.hasOwn(controls, k) || k === 'tab' || k === 'v') padInput.send(k)
}
function localInput() {
  const a = s.people[id]
  return padInput.sample(a, s.people[a.target], stage.heading(), pressed)
}
$('pad').addEventListener('pointerdown', (e) => {
  const k = e.target.dataset.key
  if (!k) return
  e.preventDefault()
  e.target.setPointerCapture(e.pointerId)
  e.target.classList.add('active')
  input(k)
})
$('pad').addEventListener('lostpointercapture', (e) => {
  pressed.delete(e.target.dataset.key)
  e.target.classList.remove('active')
})
$('ring').addEventListener('contextmenu', (e) => {
  if (screen === 'fight' || screen === 'controls') e.preventDefault()
})
const mouse = ['lmb', 'mmb', 'rmb']
function fightKey(code) {
  const k = cfg.binds[code] || code
  if (code === 'escape') {
    pause()
    return
  }
  if (k === 'p') {
    if (cfg.camera === 2) cfg.camera = lastView === 2 ? 0 : lastView
    else {
      lastView = cfg.camera
      cfg.camera = 2
    }
    cfg.first = cfg.camera === 2
    view = views[cfg.camera]
    $('view').textContent = view
    save()
    return
  }
  if (k === 'h') {
    if (net) {
      forceGuide = !forceGuide
      if (forceGuide)
        overlay(
          '<div class="cheat">' +
            Object.entries(guide)
              .map(
                ([cat, list]) =>
                  '<section><em>' +
                  cat +
                  '</em>' +
                  list
                    .map((row) => '<div>' + row.replace('|', ' · ') + '</div>')
                    .join('') +
                  '</section>',
              )
              .join('') +
            '</div>',
          'quickGuide',
        )
      else overlay()
      return
    }
    resumeTo = 'resume'
    controlsPanel()
    return
  }
  if (s.intro || s.rest) {
    if (code === 'space' && s.intro) skip()
    return
  }
  if (k === 'j' && s.people[id].mode === 'free')
    flash(
      'Signature · ' +
        ['High kick', 'Uppercut', 'Overhand'][
          ['Overhand', 'High kick', 'Uppercut'].indexOf(padInput.choice())
        ],
    )
  padInput.press(code, s.people[id], s.people.length > 2)
}
$('ring').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || e.button > 2) return
  if (binding) {
    e.preventDefault()
    listen(mouse[e.button])
    return
  }
  if (screen !== 'fight' || e.target.closest('button')) return
  e.preventDefault()
  fightKey(mouse[e.button])
})
window.addEventListener('pointerup', (e) => {
  if (screen === 'fight' && mouse[e.button])
    padInput.up(mouse[e.button], s.people[id], s.people.length > 2)
})
$('ring').addEventListener(
  'wheel',
  (e) => {
    if (screen === 'fight') {
      e.preventDefault()
      padInput.send('tab')
    }
  },
  { passive: false },
)

function pageKey(e, k) {
  if (
    ['sequence', 'finish', 'victory', 'replay'].includes(screen) &&
    [' ', 'escape', 'enter'].includes(k)
  ) {
    e.preventDefault()
    skip()
    return
  }
  if (screen === 'results') {
    if (k === 'q' || k === 'e') card(activeCard + (k === 'q' ? -1 : 1))
    else if (k === 'r' && !wasOnline) nextFight(true)
    else if (k === 'f') nextFight(false)
    else if (k === 'enter' || k === 'escape') home()
    else if (['1', '2', '3'].includes(k) && s.end.winner === id) emote(+k - 1)
    else return
    e.preventDefault()
    return
  }
  if (screen === 'controls' || screen === 'settings') {
    if (k === 'backspace' || k === 'escape') {
      e.preventDefault()
      if (resumeTo === 'resume') resume()
      else if (resumeTo) {
        screen = 'fight'
        pause()
      } else home()
      return
    }
    if (
      k ===
        (Object.keys(cfg.binds).find((code) => cfg.binds[code] === 'h') ||
          'h') &&
      resumeTo === 'resume'
    ) {
      resume()
      return
    }
    if (optionKeys(k)) {
      e.preventDefault()
      return
    }
  }
  if (k === 'backspace' && !e.target.closest('input')) k = 'escape'
  if (screen === 'home' && !show.hidden && ['escape', 'b'].includes(k)) {
    overlay()
    return
  }
  if (screen === 'home' && /^[1-6]$/.test(k)) {
    emote(+k - 1)
    return
  }
  if (
    e.target.closest('input:not([type=range]),select,textarea') &&
    k !== 'escape' &&
    screen !== 'prep'
  )
    return
  if (k === 'escape') {
    if (screen === 'replay') endReplay()
    else if (screen === 'pause') resume()
    else if (resumeTo === 'pause') {
      screen = 'fight'
      pause()
    } else if (screen !== 'home') home()
    return
  }
  if (
    !resumeTo &&
    ['home', ...pages].includes(screen) &&
    ['q', 'e'].includes(k)
  ) {
    e.preventDefault()
    const tabs = ['home', ...pages],
      n =
        (tabs.indexOf(screen) + (k === 'e' ? 1 : -1) + tabs.length) %
        tabs.length
    const next = tabs[n]
    if (next === 'home') home()
    else if (next === 'settings') settings()
    else if (next === 'controls') controlsPanel()
    else records(next)
  } else if (screen === 'home') {
    const rows = [...ui.querySelectorAll('.modes button')]
    if (k === 'arrowdown' || k === 'arrowup') {
      e.preventDefault()
      menuIndex =
        (menuIndex + (k === 'arrowdown' ? 1 : -1) + rows.length) % rows.length
      rows[menuIndex].focus()
    } else if (k === 'enter' && !e.target.closest('button,a')) {
      e.preventDefault()
      rows[menuIndex].click()
    } else if (k === 'b') wheel()
  } else if (screen === 'prep') {
    if (!['a', 'd', 'r', 't', ' '].includes(k)) return
    e.preventDefault()
    if (k === 'r') resetBuild()
    else if (k === 't') randomBuild()
    else if (k === ' ') ready()
    else {
      const field =
        ui.querySelector('input[type=range]:focus') ||
        ui.querySelector('input[type=range]')
      field.focus()
      if (k === 'a') field.stepDown()
      else field.stepUp()
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(),
    code = token(k)
  if (binding) {
    e.preventDefault()
    if (!e.repeat) listen(code)
    return
  }
  if (e.metaKey || e.altKey) return
  if (screen !== 'fight') {
    if (
      e.ctrlKey ||
      (e.repeat && !['a', 'd', 'arrowup', 'arrowdown'].includes(k))
    )
      return
    pageKey(e, k)
    return
  }
  if (e.ctrlKey && !['f', 'v', 'control'].includes(code)) return
  if (buttons.includes(code) || ['escape', 'tab'].includes(k))
    e.preventDefault()
  if (!e.repeat) fightKey(code)
})
window.addEventListener('keyup', (e) => {
  if (screen === 'fight')
    padInput.up(token(e.key), s.people[id], s.people.length > 2)
})
window.addEventListener('blur', () => {
  clear()
  if (screen === 'fight' && !net) pause()
})
window.addEventListener('resize', () => stage.resize())
document.addEventListener('fullscreenchange', () => stage.resize())
document.addEventListener('input', (e) => {
  if (draft && ['fighter', 'prep'].includes(screen)) {
    sound.play('tick', 0.44)
    const el = e.target
    if (el.dataset.part) draft.b[el.dataset.part] = Number(el.value)
    else if (el.id === 'slot') draft.slot = Number(el.value)
    else if (el.id === 'saveBuild') draft.persist = el.checked
    else if (el.id === 'division') draft.division = Number(el.value)
    else return
    syncPreview()
    return
  }
  const k = e.target.dataset.k
  if (!k) return
  const value =
    e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value)
  if (e.target.type === 'range') e.target.previousElementSibling.value = value
  cfg[k] = value
  if (k === 'first') cfg.camera = value ? 2 : 0
  if (k === 'camera') cfg.first = value === 2
  if (k === 'camera' || k === 'first') {
    ui.querySelector('[data-k=camera]').value = cfg.camera
    ui.querySelector('[data-k=first]').checked = cfg.first
  }
  if (k === 'quality') stage.configure(value)
  sound.update()
  save()
})
document.addEventListener('click', (e) => {
  const keyBox = e.target.closest('[data-bind]')
  if (keyBox) {
    binding = keyBox.dataset.bind
    $('rebind').textContent = 'Press a key or mouse button · Esc cancels'
    return
  }
  const target = e.target.closest('[data-do]')
  if (!target) return
  sound.play('tick')
  const [act, value] = target.dataset.do.split(':')
  if (act === 'tab') options(+value)
  else if (act === 'group') {
    category = value
    explain()
  } else if (act === 'resetkeys') {
    cfg.binds = {}
    save()
    explain()
  } else if (act === 'skip') skip()
  else if (act === 'again') nextFight(true)
  else if (act === 'next') nextFight(false)
  else if (act === 'celebrate') emote(+value)
  else if (act === 'card') card(+value)
  else if (act === 'home') {
    resumeTo = ''
    home()
  } else if (act === 'start') {
    leave()
    begin(value)
  } else if (act === 'random') randomBuild()
  else if (act === 'ready') ready()
  else if (act === 'category') {
    draft.tab = Number(value)
    renderStudio()
  } else if (act === 'loadSlot') {
    draft.b = build(cfg.slots[draft.slot])
    syncPreview()
  } else if (act === 'saveSlot') {
    savePreset()
    home()
  } else if (act === 'learn') learn()
  else if (act === 'log' || act === 'leaders') records(act)
  else if (act === 'emote') wheel()
  else if (act === 'setup') setup()
  else if (act === 'mode') {
    cfg.mode = value
    save()
    setup()
  } else if (act === 'career' || act === 'rank') progression(act)
  else if (act === 'fighter') studio('fighter')
  else if (act === 'settings') settings()
  else if (act === 'controls') controlsPanel()
  else if (act === 'online') {
    if (screen === 'home') studio('online')
    else online()
  } else if (['queue', 'join', 'room'].includes(act)) connect(act)
  else if (act === 'copy') {
    const field = $('link')
    field.select()
    navigator.clipboard
      ?.writeText(field.value)
      .then(() => (target.textContent = 'Copied'))
      .catch(() => field.select())
  } else if (act === 'view') camera()
  else if (act === 'pause') {
    if (screen === 'replay') endReplay()
    else if (screen === 'fight') pause()
    else {
      screen = 'fight'
      pause()
    }
  } else if (act === 'resume') resume()
  else if (act === 'full') {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else if ($('ring').requestFullscreen)
      $('ring')
        .requestFullscreen()
        .catch(() => (target.textContent = 'Use F11'))
    else target.textContent = 'Use F11'
  } else if (act === 'replay') startReplay()
})
function play(dt, now) {
  netTime += dt
  if (net && !host && interpolation) {
    const { from, to, at } = interpolation,
      k = clamp((now - at) / 52)
    s = {
      ...to,
      people: to.people.map((p, i) => {
        const f = { ...p }
        for (const key of ['x', 'z', 'yaw', 'step', 'lean', 'bend'])
          f[key] = from.people[i][key] * (1 - k) + p[key] * k
        return f
      }),
    }
  }
  if (!net || host) {
    acc = Math.min(0.15, acc + dt)
    while (acc >= 1 / 60 && !s.end) {
      const inputs = { [id]: localInput() }
      if (net) inputs[1] = remote
      step(s, inputs)
      padInput.consume()
      remote.key = ''
      acc -= 1 / 60
    }
  }
  if (net && (netTime >= 0.05 || (!host && localInput().key))) {
    net.send(host ? snapshot(s) : localInput())
    netTime = 0
    if (!host) padInput.consume()
  }
  for (const e of s.events)
    if (e.id > eventID) {
      eventID = e.id
      announce(e)
      sound.impact(e)
    }
  const a = s.people[id]
  if (
    a.pace > 0.38 &&
    elapsed > lastStep &&
    !s.rest &&
    !s.intro &&
    a.mode === 'free'
  ) {
    sound.play(
      Math.random() < 0.5 ? 'step' : 'shuffle',
      0.75 * a.pace,
      0.94 + Math.random() * 0.13,
    )
    lastStep = elapsed + 0.37 - 0.126 * a.pace
  }
  fightPhase()
  if (elapsed >= expire) $('callout').textContent = ''
  if (hudTime <= elapsed) {
    updateHUD()
    hudTime = elapsed + 1 / 24
    if (!s.rest && !s.intro) {
      history.push(snapshot(s))
      while (history.length > 2 && history[0].elapsed < s.elapsed - 4.2)
        history.shift()
    }
  }
  if (s.end) result()
}
function frame(now) {
  const dt = Math.min(0.15, (now - lastFrame) / 1000)
  if (
    document.hidden ||
    dt <
      1 /
        ([
          'fight',
          'replay',
          'finish',
          'victory',
          'results',
          'sequence',
        ].includes(screen)
          ? 62
          : ['home', 'fighter', 'prep'].includes(screen)
            ? 26
            : 10)
  ) {
    requestAnimationFrame(frame)
    return
  }
  elapsed += dt
  lastFrame = now
  if (screen === 'fight') play(dt, now)
  else if (screen === 'sequence') sceneTick(dt)
  else if (screen === 'replay') replayFrame(dt)
  else if (screen === 'finish') {
    clock += dt
    s = settle(postFight, clock)
    if (clock >= 2.82) startReplay(false)
  } else if (screen === 'victory' || screen === 'results') {
    clock += dt
    if (screen === 'victory' && clock > 6.43) scoreboard()
  } else if (['menu', 'build', 'prep'].includes(view)) {
    s.elapsed += dt
    s.people[0].emote = Math.max(0, s.people[0].emote - dt)
    if (screen === 'prep' && draft.clock) {
      draft.remaining = Math.max(0, draft.remaining - dt)
      $('clock').textContent =
        '0:' + String(Math.ceil(draft.remaining)).padStart(2, '0')
      if (!draft.remaining) {
        if ($('ready').disabled) {
          draft.clock = false
          $('clock').textContent = 'Adjust'
        } else ready()
      }
    }
  }
  const viewNow = screen === 'fight' && cur ? cur : view
  stage.draw(
    s,
    id,
    viewNow,
    screen === 'pause' ? 0 : screen === 'replay' ? dt * 0.53 : dt,
    cfg.sensitivity / 100,
    cfg,
    clock,
  )
  if (screen === 'connecting') clock += dt
  $('fps').hidden = !cfg.perf
  if (cfg.perf) $('fps').textContent = Math.round(1 / dt) + ' FPS'
  requestAnimationFrame(frame)
}
home()
if (/^#[a-f0-9]{10}$/.test(location.hash)) online()
requestAnimationFrame(frame)
clearTimeout(window.bootTimeout)
