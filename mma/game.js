import {
  create,
  step,
  build,
  base,
  styles,
  divisions,
  controls,
  held,
  snapshot,
  clamp,
} from './fight.js'
import { arena } from './arena.js'
import { lobby, safeInput, decode } from './net.js'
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
const palettes = ['Cobalt', 'Crimson', 'Onyx', 'Jade', 'Orchid', 'Gold'],
  cost = [0, 0, 0, 90, 180, 300]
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
stage.configure(cfg.quality)
let s,
  id = 0,
  screen = '',
  view = 'menu',
  resumeTo = '',
  audio,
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
  preview,
  waitForBuild = false,
  interpolation = null
const pressed = new Set()
let key = ''
function clear() {
  pressed.clear()
  key = ''
  document
    .querySelectorAll('#pad button')
    .forEach((b) => b.classList.remove('active'))
}
function tone(hz, length, volume = 0.045) {
  if (!cfg.audio || !audio) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(hz * 0.32, t + length)
  g.gain.setValueAtTime(volume, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(g).connect(audio.destination)
  o.start(t)
  o.stop(t + length)
}
function enableAudio() {
  try {
    if (cfg.audio) {
      audio ??= new AudioContext()
      if (audio.state === 'suspended') audio.resume().catch(() => {})
    }
  } catch {}
}
const btn = (doIt, label, cls = '') =>
  '<button data-do="' + doIt + '" class="' + cls + '">' + label + '</button>'
const back = (to = 'home', label = '← Back') => btn(to, label, 'minor')
const tag = (text) => '<div class="tag">' + text + '</div>'
const title = (text, kicker = 'Breakfall / MMA') =>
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
          (name.endsWith(' XP') ? ' disabled' : '') +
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
function demo() {
  id = 0
  view = 'menu'
  s = create('quick', build(cfg.b))
  const [a, t] = s.people
  a.x = -0.72
  t.x = 0.72
  a.yaw = 1.18
  t.yaw = -1.22
  t.b = build({
    ...base,
    height: 185,
    skin: 2,
    shorts: a.b.shorts === 1 ? 0 : 1,
    gloves: a.b.gloves === 1 ? 0 : 1,
    hair: 3,
    muscle: 77,
  })
  stage.reset(s)
}
function leave() {
  net?.close()
  net = null
  waitForBuild = false
  interpolation = null
}
function home() {
  leave()
  wasOnline = false
  demo()
  menu(
    'home',
    tag('Mixed martial arts') +
      '<h1>Break<em>fall</em></h1><div class="stack">' +
      btn('start:quick', 'Quick match', 'primary') +
      '<div class="grid">' +
      btn('setup', 'Fight now') +
      btn('online', 'Play online') +
      btn('career', 'Career') +
      btn('rank', 'Ranked') +
      btn('fighter', 'My fighter') +
      btn('start:spar', 'Sparring') +
      '</div><div class="row">' +
      back('controls', 'Controls') +
      back('settings', 'Settings') +
      back('full', 'Full screen') +
      '</div></div><div class="row rank muted"><span>' +
      ranks[cfg.rank] +
      ' ・ ' +
      cfg.wins +
      (cfg.wins === 1 ? ' win' : ' wins') +
      '</span><span class="lime">' +
      (saved ? cfg.xp + ' XP' : 'Session only') +
      '</span></div>',
    'landing',
  )
}
function setup() {
  const choices = ['quick', 'stand', 'open', 'bare', 'duos', 'trios', 'spar']
  menu(
    'setup',
    title('Fight now', 'CPU / Exhibition') +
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
      btn('start:' + cfg.mode, 'Start fight', 'primary') +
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
function stats() {
  const b = build(cfg.b)
  $('stats').innerHTML =
    '<b>' +
    b.mass +
    ' kg · ' +
    divisions[b.division] +
    ' · ' +
    b.reach +
    ' cm reach</b><div class="trait">' +
    ['power', 'speed', 'cardio']
      .map((k) => k + ' <strong>' + Math.round(100 * b[k]) + '</strong>')
      .join('') +
    '</div>'
  preview = true
}
function fighter() {
  view = 'build'
  const b = build(cfg.b),
    options = palettes.map((p, i) =>
      cfg.xp >= cost[i] ? p : p + ' · ' + cost[i] + ' XP',
    )
  menu(
    'fighter',
    title('My fighter', cfg.xp + ' XP / Gear') +
      slider('height', 'Height (cm)', 158, 205, b.height) +
      slider('muscle', 'Muscle', 0, 100, b.muscle) +
      slider('fat', 'Body fat index', 0, 100, b.fat) +
      '<div id="stats"></div>' +
      select('skin', 'Complexion', ['Light', 'Tan', 'Brown', 'Deep'], b.skin) +
      select('hair', 'Hair', ['Shaved', 'Crop', 'Curls', 'Beard'], b.hair) +
      select('shorts', 'Shorts', options, b.shorts) +
      select('gloves', 'Gloves', options, b.gloves) +
      select('style', 'Training focus', styles, b.style) +
      '<p>Focus reduces energy use for your specialty. Finish CPU bouts to unlock colors.</p>' +
      btn('home', 'Save fighter', 'primary'),
    'custom',
  )
  stats()
}
function settings() {
  menu(
    'settings',
    title('Settings') +
      select('quality', 'Graphics', [
        'Low · laptop',
        'Medium',
        'High',
        'Ultra',
      ]) +
      select('camera', 'Camera', views) +
      slider('sensitivity', 'Camera response', 40, 160, cfg.sensitivity) +
      select('level', 'Quick match CPU', levels) +
      toggle('audio', 'Fight sounds') +
      toggle('hud', 'Fight HUD') +
      toggle('touch', 'Touch controls') +
      '<p>Low uses reduced resolution and simpler arena lighting. High and Ultra add real shadows and multisampling where available.</p>' +
      back(resumeTo || 'home', '← Done'),
  )
}
function controlsPanel() {
  const entries = [
    ['W S', 'Approach / retreat'],
    ['A D', 'Circle left / right'],
    ['J K', 'Jab / straight'],
    ['U I', 'Hook / uppercut'],
    ['O', 'Feint'],
    ['H L Y', 'Leg / body / head kick'],
    ['T', 'Teep'],
    ['Space', 'High guard'],
    ['Shift + Space', 'Low guard'],
    ['Shift', 'Duck'],
    ['Q E', 'Slip left / right'],
    ['R', 'Check leg kick'],
    ['F → B', 'Catch kick, then sweep'],
    ['X', 'Switch lead leg'],
    ['G', 'Clinch at close range'],
    ['B / V', 'Shoot / hold to sprawl'],
    ['G G B', 'Clinch → underhook, lock, slam'],
    ['J K V', 'Clinch → hook, knee, shove'],
    ['J G V', 'Top → strike, submit, rise'],
    ['V B', 'Bottom → escape, reverse'],
    ['Tab', 'Switch target · lime ring is you'],
    ['C', 'Cycle camera'],
    ['Esc', 'Pause offline / leave online'],
  ]
  menu(
    'controls',
    title('Controls', 'Keyboard / Fight guide') +
      '<div class="reference">' +
      entries
        .map(([k, v]) => '<div><kbd>' + k + '</kbd> ' + v + '</div>')
        .join('') +
      '</div><p>Close the gap before punching. Hold defenses before impact. Release guard to recover. On the ground, repeat G to submit or tap V to escape. After one escape, press B to reverse. Knockdowns recover automatically.</p>' +
      back(resumeTo || 'home'),
  )
}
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
  screen = 'fight'
  resumeTo = ''
  ui.hidden = true
  view = views[cfg.camera]
  clear()
  $('tools').hidden = false
  $('pause').textContent = net ? 'Go offline' : 'Pause'
  $('pad').hidden = !cfg.touch
  $('hud').hidden = !cfg.hud
  hudTime = 0
  $('view').textContent = view
  acc = 0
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
  s = create(type, build(cfg.b), difficulty(type), other)
  if (type !== 'rank' && type !== 'career' && !wasOnline && cfg.rival)
    s.people[1].b.style = cfg.rival - 1
  if (wasOnline && !host) guestTemplate = s
  history = []
  eventID = 0
  netTime = 0
  remote = {}
  stage.reset(s)
  resume()
  flash('Fight · ' + modes[type][0], 1.1)
  tone(940, 0.45)
}

function flash(msg, time = 0.77) {
  $('callout').textContent = msg
  expire = elapsed + time
}
function online() {
  leave()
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
      if (!host) net.send({ b: cfg.b })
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
        remote = { keys: input.keys, key: input.key || remote.key }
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
  let summary = ''
  if (!wasOnline && mode !== 'spar') {
    const gain = won ? 35 : draw ? 15 : 8
    cfg.xp += gain
    if (won) cfg.wins++
    if (mode === 'rank')
      cfg.rank = clamp(cfg.rank + (draw ? 0 : won ? 1 : -1), 0, 4)
    if (mode === 'career' && won)
      cfg.career[a.b.division] = Math.min(3, cfg.career[a.b.division] + 1)
    save()
    summary =
      '+' +
      gain +
      ' XP · ' +
      ranks[cfg.rank] +
      (mode === 'career'
        ? ' · ' + cfg.career[a.b.division] + '/3 title wins'
        : '')
  }
  tone(won ? 880 : 240, 0.6)
  menu(
    'results',
    title(draw ? 'Draw' : won ? 'Victory' : 'Defeat', reason) +
      '<p>' +
      a.hits +
      ' strikes landed · ' +
      a.shots +
      ' takedowns · ' +
      a.drops +
      ' knockdowns</p><p>' +
      summary +
      '</p><div class="stack">' +
      (wasOnline
        ? btn('online', 'Find another fight', 'primary')
        : btn('start:' + mode, 'Fight again', 'primary')) +
      (history.length > 3 ? btn('replay', 'Watch final exchange') : '') +
      btn('home', 'Main menu') +
      '</div>',
  )
}
function updateHUD() {
  const a = s.people[id],
    t = s.people[a.target]
  for (const [slot, f] of [
    ['left', a],
    ['right', t],
  ]) {
    const box = $(slot)
    if (!box.children.length)
      box.innerHTML =
        '<div class="row"><strong></strong><small></small></div><div class="bar"><i></i></div><div class="bar"><i style="background:#cefb49"></i></div><div></div>'
    const [name, hp, st, info] = box.children
    name.firstChild.textContent = f.id === id ? 'You' : f.name
    name.lastChild.textContent = styles[f.b.style] + ' · ' + f.b.mass + ' KG'
    hp.firstChild.style.transform =
      'scaleX(' + Math.min(f.head, f.body) / 100 + ')'
    st.firstChild.style.transform = 'scaleX(' + f.stamina / 100 + ')'
    info.textContent = f.ko
      ? 'Out'
      : f.down
        ? 'Recovering'
        : f.danger
          ? 'Tap risk ' + Math.round(f.danger) + '%'
          : 'Head ' +
            Math.ceil(f.head) +
            ' · Body ' +
            Math.ceil(f.body) +
            ' · ' +
            (f.lead ? 'R' : 'L') +
            ' leg ' +
            Math.ceil(f.legs[f.lead])
  }
  const secs = Math.ceil(s.time)
  $('timer').textContent =
    Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
  const messages = {
    clinch:
      'J Hook · K Knee · ' +
      (a.grip === 2 ? 'B Slam' : a.grip ? 'G Body lock' : 'G Underhook') +
      ' · V Shove',
    bottom: 'V Escape · B Reverse · Space Guard',
    top: 'J Strike · G Submit · V Rise',
    catch: 'B Sweep',
    caught: 'V Escape',
  }
  $('hints').textContent = a.ko
    ? 'Teammates still fighting'
    : a.down
      ? 'Recovering…'
      : messages[a.mode] ||
        (a.legs[a.lead] < 42
          ? 'X Switch stance · Lead leg injured'
          : cfg.touch
            ? 'J Jab · K Cross · G Clinch · B Shoot · V Sprawl'
            : s.mode === 'stand'
              ? 'WASD Move · J K U I Punch · H L Y T Kick · Space Guard'
              : 'WASD Move · J K Punch · H L Y Kick · Space Guard · G Clinch · B Shoot')
}
function camera() {
  cfg.camera = (cfg.camera + 1) % views.length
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
function input(k) {
  if (held.includes(k)) pressed.add(k)
  else if (Object.hasOwn(controls, k) || k === 'tab') key = k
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
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase()
  if (screen === 'replay' && k === 'escape') {
    endReplay()
    return
  }
  if (screen === 'pause' && k === 'escape') {
    resume()
    return
  }
  if (screen !== 'fight') return
  if (
    held.includes(k) ||
    Object.hasOwn(controls, k) ||
    ['tab', 'escape', 'c'].includes(k)
  )
    e.preventDefault()
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (k === 'escape') pause()
  else if (k === 'c') camera()
  else input(k)
})
window.addEventListener('keyup', (e) => pressed.delete(e.key.toLowerCase()))
window.addEventListener('blur', () => {
  clear()
  if (screen === 'fight' && !net) pause()
})
window.addEventListener('resize', () => stage.resize())
document.addEventListener('fullscreenchange', () => stage.resize())
document.addEventListener('input', (e) => {
  const k = e.target.dataset.k
  if (!k) return
  const value =
    e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value)
  if (e.target.type === 'range') e.target.previousElementSibling.value = value
  if (screen === 'fighter') {
    cfg.b[k] = value
    stats()
  } else cfg[k] = value
  if (k === 'quality') stage.configure(value)
  save()
})
function endReplay() {
  s = postFight
  view = views[cfg.camera]
  stage.reset(s)
  screen = 'results'
  ui.hidden = false
  $('tools').hidden = true
  $('view').hidden = false
}
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-do]')
  if (!target) return
  enableAudio()
  const [act, value] = target.dataset.do.split(':')
  if (act === 'home') {
    resumeTo = ''
    home()
  } else if (act === 'start') start(value)
  else if (act === 'setup') setup()
  else if (act === 'mode') {
    cfg.mode = value
    save()
    setup()
  } else if (act === 'career' || act === 'rank') progression(act)
  else if (act === 'fighter') fighter()
  else if (act === 'settings') settings()
  else if (act === 'controls') controlsPanel()
  else if (act === 'online') online()
  else if (['queue', 'join', 'room'].includes(act)) connect(act)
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
  } else if (act === 'replay') {
    screen = 'replay'
    ui.hidden = true
    view = 'Corner'
    playhead = 0
    $('tools').hidden = false
    $('view').hidden = true
    $('pause').textContent = 'End replay'
    stage.reset(history[0])
  }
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
      const inputs = { [id]: { keys: [...pressed], key } }
      if (net) inputs[1] = remote
      step(s, inputs)
      key = ''
      remote.key = ''
      acc -= 1 / 60
    }
  }
  if (net && (netTime >= 0.05 || (!host && key))) {
    net.send(host ? snapshot(s) : { keys: [...pressed], key })
    netTime = 0
    if (!host) key = ''
  }
  for (const e of s.events)
    if (e.id > eventID) {
      eventID = e.id
      flash((e.who === id ? 'You · ' : s.people[e.who].name + ' · ') + e.msg)
      if (e.force) tone(140 + 80 * e.force, 0.15, 0.075)
    }
  if (elapsed >= expire) $('callout').textContent = ''
  if (hudTime <= elapsed) {
    updateHUD()
    hudTime = elapsed + 1 / 24
    history.push(snapshot(s))
    if (history.length > 125) history.shift()
  }
  if (s.end) result()
}
function frame(now) {
  const dt = Math.min(0.15, (now - lastFrame) / 1000)
  if (
    document.hidden ||
    dt <
      1 /
        (screen === 'fight' || screen === 'replay'
          ? 62
          : screen === 'home' || screen === 'fighter'
            ? 26
            : 10)
  ) {
    requestAnimationFrame(frame)
    return
  }
  elapsed += dt
  lastFrame = now
  if (screen === 'fight') play(dt, now)
  else if (screen === 'replay') {
    playhead += dt * 0.64
    const current = history.find(
      (f) => f.elapsed >= history[0].elapsed + playhead,
    )
    if (current) s = current
    else endReplay()
  } else if (view === 'menu' || view === 'build') {
    s.elapsed += dt
    if (preview && screen === 'fighter') {
      s.people[0].b = build(cfg.b)
      stage.reset(s)
      preview = false
    }
  }
  stage.draw(s, id, view, screen === 'pause' ? 0 : dt, cfg.sensitivity / 100)
  requestAnimationFrame(frame)
}
home()
if (/^#[a-f0-9]{10}$/.test(location.hash)) online()
requestAnimationFrame(frame)
clearTimeout(window.bootTimeout)
