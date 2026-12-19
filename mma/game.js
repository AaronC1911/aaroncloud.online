import { paintBackdrop } from './texture.js?v=2'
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
} from './fight.js?v=2'
import { arena } from './arena.js?v=2'
import { lobby, safeInput, decode } from './net.js?v=2'
import {
  titles,
  pages,
  homeMarkup,
  prepMarkup,
  fighterMarkup,
  controlsMarkup,
  sync,
  roll,
  anatomy,
} from './studio.js?v=2'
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
  clock: false,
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
  waitForBuild = false,
  interpolation = null
const pressed = new Set()
let key = ''
function clear() {
  pressed.clear()
  modifiers.clear()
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
  leave()
  wasOnline = false
  draft = matchBuild = null
  playerName = ''
  resumeTo = ''
  demo()
  menu('home', homeMarkup(cfg, ranks[cfg.rank], saved), 'landing')
}
function studio(type) {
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
    name: type === 'online' ? 'Online rival' : pick(names),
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
      '<p>Choose a weight class in Fight Prep. Adjust the six sliders until the indicator is green, or press T for a legal build. Space starts the bout.</p><h3>Win the exchange</h3><p>Move with WASD. In Broadcast, D moves right and A moves left. Jab with left click, then throw a right-click cross. Hold Space to protect your head or add Shift to cover your body. Hold F and click for leg and body kicks.</p><h3>Watch the silhouette</h3><p>White is healthy, yellow is worn, orange is hurt and pink is critical. Switch your lead leg with N. The yellow bar shows stamina. Repeated blocks wear down your arms.</p><h3>Ground game</h3><p>T shoots and V sprawls. From the top, click to strike or repeat G to submit. From below, tap V to escape or T after an escape attempt to reverse.</p>' +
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
      toggle('clock', '45-second CPU prep timer') +
      toggle('audio', 'Fight sounds') +
      toggle('hud', 'Fight HUD') +
      toggle('touch', 'Touch controls') +
      '<p>Low uses reduced resolution and simpler arena lighting. High and Ultra add real shadows and multisampling where available.</p>' +
      back(resumeTo || 'home', '← Done'),
  )
}
function controlsPanel() {
  menu(
    'controls',
    title('Controls', 'Keyboard / Mouse') +
      controlsMarkup() +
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
    other,
  )
  if (playerName && !wasOnline) {
    const same = s.people.find((p) => p.name === playerName)
    if (same) same.name = s.people[1].name
    s.people[1].name = playerName
  }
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
        remote = { ...input, key: input.key || remote.key }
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
      'Level ' +
      (1 + Math.floor(cfg.xp / 100)) +
      ' · ' +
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
        anatomy +
        '<div class="row"><strong></strong><small></small></div><div class="bar"><i></i></div><div class="bar"><i style="background:#ffdf39"></i></div><div></div>'
    const [body, name, hp, st, info] = box.children
    name.firstChild.textContent = f.id === id ? 'You' : f.name
    name.lastChild.textContent =
      (f.id === id ? titles[f.b.title] : styles[f.b.style]) +
      ' · ' +
      f.b.lbs +
      ' lb'
    hp.firstChild.style.transform =
      'scaleX(' + Math.min(f.head, f.body) / 100 + ')'
    st.firstChild.style.transform = 'scaleX(' + f.stamina / 100 + ')'
    const health = [f.head, f.body, ...f.arms, ...f.legs]
    for (let i = 0; i < 6; i++) {
      const n = health[i]
      body.children[i].style.fill =
        n > 75 ? '#f1faf9' : n > 50 ? '#ffdf37' : n > 25 ? '#ff8e42' : '#ff164f'
    }
    body.setAttribute(
      'aria-label',
      ['Head', 'Body', 'Left arm', 'Right arm', 'Left leg', 'Right leg']
        .map((k, i) => k + ' ' + Math.round(health[i]))
        .join(', '),
    )
    info.textContent = f.ko
      ? 'Out'
      : f.down
        ? 'Recovering'
        : f.danger
          ? 'Tap risk ' + Math.round(f.danger) + '%'
          : (f.lead ? 'Southpaw' : 'Orthodox') +
            ' · STA ' +
            Math.round(f.stamina)
  }
  const secs = Math.ceil(s.time)
  $('timer').textContent =
    Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
  const messages = {
    clinch:
      'Click Hook / Knee · ' +
      (a.grip === 2 ? 'T Slam' : a.grip ? 'G Body lock' : 'G Underhook') +
      ' · V Shove',
    bottom: 'V Escape · T Reverse · Space Guard',
    top: 'Click Strike · G Submit · V Rise',
    catch: 'T Sweep',
    caught: 'V Escape',
  }
  const touch = {
    clinch: 'J Hook · K Knee · G Grip · B Slam · V Shove',
    top: 'J Strike · G Submit · V Rise',
    bottom: 'V Escape · B Reverse',
    catch: 'B Sweep',
    caught: 'V Escape',
  }
  $('hints').textContent = a.ko
    ? 'Teammates still fighting'
    : a.down
      ? 'Recovering…'
      : cfg.touch
        ? touch[a.mode] || 'J Jab · K Cross · G Clinch · B Shoot · V Sprawl'
        : messages[a.mode] ||
          (a.legs[a.lead] < 42
            ? 'N Switch stance · Lead leg injured'
            : 'WASD Move · Click Punch · F / R + Click Kick · Space Block' +
              (s.mode === 'stand' ? '' : ' · G Clinch · T Shoot'))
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
const modifiers = new Set()
const mapping = {
  q: 'u',
  e: 'i',
  h: 'r',
  y: 'f',
  z: 'q',
  x: 'e',
  t: 'b',
  n: 'x',
  b: 'emote',
  1: 'h',
  2: 'l',
  3: 'y',
  4: 't',
}
function input(k) {
  if (held.includes(k)) pressed.add(k)
  if (Object.hasOwn(controls, k) || k === 'tab' || k === 'emote' || k === 'v')
    key = k
}
function localInput() {
  return { keys: [...pressed], key, yaw: stage.heading() }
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
  if (screen === 'fight') e.preventDefault()
})
$('ring').addEventListener('pointerdown', (e) => {
  if (
    screen !== 'fight' ||
    e.pointerType === 'touch' ||
    e.target.closest('button') ||
    e.button > 2
  )
    return
  e.preventDefault()
  const basic = s.people[id].mode !== 'free'
  const pair = basic
    ? 'jk'
    : modifiers.has('f')
      ? 'hl'
      : modifiers.has('r')
        ? 'yt'
        : e.shiftKey
          ? 'ui'
          : 'jk'
  input(e.button === 1 ? 'o' : pair[e.button === 2 ? 1 : 0])
})
function pageKey(e, k) {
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
    } else if (k === 'b') s.people[0].emote = 1.2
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
  const k = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (screen !== 'fight') {
    if (!e.repeat || k === 'a' || k === 'd') pageKey(e, k)
    return
  }
  if (['tab', ' ', 'escape', 'shift'].includes(k)) e.preventDefault()
  if (e.repeat) return
  if (k === 'escape') pause()
  else if (k === 'c') camera()
  else if (k === 'f' || k === 'r') modifiers.add(k)
  else if (!['u', 'i', 'l'].includes(k)) input(mapping[k] || k)
})
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase()
  if (k === 'r' || k === 'f') modifiers.delete(k)
  else pressed.delete(mapping[k] || k)
})

window.addEventListener('blur', () => {
  clear()
  if (screen === 'fight' && !net) pause()
})
window.addEventListener('resize', () => stage.resize())
document.addEventListener('fullscreenchange', () => stage.resize())
document.addEventListener('input', (e) => {
  if (draft && ['fighter', 'prep'].includes(screen)) {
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
  } else if (act === 'start') studio(value)
  else if (act === 'random') randomBuild()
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
  else if (act === 'emote') s.people[0].emote = 1.2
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
  } else if (act === 'replay') {
    screen = 'replay'
    $('ring').dataset.scene = 'fight'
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
      const inputs = { [id]: localInput() }
      if (net) inputs[1] = remote
      step(s, inputs)
      key = ''
      remote.key = ''
      acc -= 1 / 60
    }
  }
  if (net && (netTime >= 0.05 || (!host && key))) {
    net.send(host ? snapshot(s) : localInput())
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
  else if (screen === 'replay') {
    playhead += dt * 0.64
    const current = history.find(
      (f) => f.elapsed >= history[0].elapsed + playhead,
    )
    if (current) s = current
    else endReplay()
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
  stage.draw(s, id, view, screen === 'pause' ? 0 : dt, cfg.sensitivity / 100)
  requestAnimationFrame(frame)
}
home()
if (/^#[a-f0-9]{10}$/.test(location.hash)) online()
requestAnimationFrame(frame)
clearTimeout(window.bootTimeout)
