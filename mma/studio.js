import { build, divisions, limits, ranges, styles } from './fight.js?v=4'
import {
  features,
  featureKey,
  detail,
  tones as skins,
  dyes,
  irises,
  gestures,
  haircuts,
  beards,
} from './likeness.js?v=4'
export const titles = [
  'Contender',
  'The Howl',
  'Iron Will',
  'Nightfall',
  'High Voltage',
  'The Artist',
]
const tones = [
  'Cobalt',
  'Crimson',
  'Onyx',
  'Jade',
  'Orchid',
  'Gold',
  'Ivory',
  'Pink',
]
const guards = [
  'High',
  'Low',
  'Boxing',
  'Muay Thai',
  'Philly shell',
  'Classic',
  'Hands down',
]
const notes = [
  'Both hands up. Absorb more head damage on guard.',
  'Keep elbows tucked for stronger low blocks.',
  'Narrow hands and a long jab. More force on punches.',
  'Extended hands and an upright guard. Stronger kicks.',
  'Lead shoulder raised. Stronger protection on the lead side.',
  'Relax the lead arm and keep the rear hand close to protect your ribs.',
  'Both hands near the hips. Blocking takes more damage.',
]
const choices = {
  kit: ['Style accessories', ['Off', 'Headband', 'Visor', 'Shades']],
  guard: ['Guard', guards],
  stance: ['Stance', ['Orthodox', 'Southpaw']],
  style: ['Training focus', styles],
  brow: ['Brows', ['Natural', 'Angled', 'Heavy']],
  paint: ['Warpaint', ['None', 'Eye black', 'Red stripes', 'Team colors']],
  tattoo: ['Tattoos', ['None', 'Arm band', 'Chest marks', 'Both']],
  pattern: [
    'Shorts style',
    ['Classic', 'Double stripe', 'Color block', 'Short cut'],
  ],
  shorts: ['Shorts', tones],
  mitt: ['Glove style', ['Standard', 'Padded', 'Open finger']],
  gloves: ['Gloves', tones],
  wrap: ['Wraps', tones],
  trim: ['Accent', tones],
  title: ['Profile title', titles],
}
const groups = [
  ['Build', ['muscle', 'fat', 'height']],
  ['Proportions', ['shoulders', 'arms', 'legs']],
]
const labels = {
  muscle: 'Muscle mass',
  fat: 'Body fat',
  height: 'Height',
  shoulders: 'Shoulder width',
  arms: 'Arm length',
  legs: 'Leg length',
}
export const pages = ['settings', 'controls', 'log', 'leaders']
export function homeMarkup(cfg, rank, saved) {
  return `<div class="mast"><h1>Technical <b>MMA</b></h1><div><kbd>Q</kbd>${pages.map((p, i) => `<button data-do="${p}">${['Settings', 'Controls', 'Match history', 'Leaderboards'][i]}</button>`).join('')}<kbd>E</kbd></div><button data-do="full" aria-label="Toggle fullscreen" title="Fullscreen">⛶</button></div>
 <div class="modes"><small>Play modes</small>
 <button data-do="start:quick" class="feature">Fight now</button>
 <button data-do="online">VS players</button><button data-do="rank">Ranked</button><button data-do="career">Career <small>Beta</small></button><button data-do="setup">Custom fight</button>
 <button data-do="learn" class="learn">How to play <i>i</i><small>Start here</small><em>New? Learn the basics</em></button>
 <div></div><button data-do="fighter" class="customize">Customize fighter</button></div>
 <div class="footbar"><div><kbd>Enter</kbd> Open <kbd>Q/E</kbd> Change page <button data-do="emote"><kbd>B</kbd> Emote</button></div>
 <div class="profile"><b>${rank}</b><div>${titles[cfg.b.title]}<small>LV ${Math.floor(cfg.xp / 100) + 1} &nbsp; • &nbsp; ${saved ? 'Local profile' : 'Session only'}</small></div></div></div>`
}
function formatted(k, v) {
  if (detail[k]) return (v > 0 ? '+' : '') + v
  if (k === 'height') {
    const n = Math.round(v / 2.54)
    return Math.floor(n / 12) + "'" + (n % 12) + '"'
  }
  if (k === 'muscle')
    return ['Lean', 'Athletic', 'Power', 'Bodybuilder'][
      Math.min(3, Math.floor(v / 25))
    ]
  return (v > 0 && k !== 'fat' ? '+' : '') + v + '%'
}
function row(k) {
  const [min, max] = limits[k]
  return `<label class="scale"><span>${labels[k] || detail[k]}</span><output id="value-${k}"></output><div><input type="range" aria-label="${labels[k] || detail[k]}" min="${min}" max="${max}" data-part="${k}">${k === 'height' ? '<small><span>5′4″</span>6′8″</small>' : ''}</div></label>`
}
function dropdown(k) {
  const [text, options] = choices[k]
  return `<label>${text}<select data-part="${k}">${options.map((v, i) => `<option value="${i}">${v}</option>`).join('')}</select></label>`
}
const groupRows = groups
  .map(([label, keys]) => `<h4>${label}</h4>${keys.map(row).join('')}`)
  .join('')
const stance = `<h4>Stance</h4>${dropdown('guard')}<p id="guardNote"></p>${dropdown('stance')}`
export function prepMarkup(d) {
  return `<div class="studioTop"><strong>Fight prep</strong><button data-do="home">← Back</button></div>
 <div class="prepgrid"><div class="weightcol"><div class="weigh">
 <label>Weight class<select id="division" aria-label="Weight class">${divisions.map((v, i) => `<option value="${i}" ${i === d.division ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
 <strong id="bounds"></strong>
 <div class="meter"><i></i><b id="needle"></b><span id="minlbs"></span><span id="maxlbs"></span></div>
 <div class="pair">Your weight <b id="lbs"></b></div><strong id="onweight"></strong><p id="weightNote"></p></div>
 <div class="prepActions"><button data-do="random">Random build <kbd>T</kbd></button><button data-do="ready" id="ready">Ready <kbd>Space</kbd></button><div class="hotkeys"><kbd>A / D</kbd> Change &nbsp; <kbd>R</kbd> Reset</div></div></div>
 <div class="editor"><div class="vs">Body & stance <span>VS ${d.name}</span>${d.clock ? '<small class="prepTime">Time left</small><time id="clock">0:45</time>' : ''}</div>
 ${groupRows}<h4>Weigh-in</h4><div class="pair">Weight <b id="weightRow"></b></div><label>Save build <span><output id="scope"></output> <input id="saveBuild" type="checkbox"></span></label>${stance}
 </div></div><div id="ratings"></div>`
}
export const categories = [
  'Save slots',
  'Body',
  'Face',
  'Skin',
  'Hair',
  'Facial hair',
  'Fight kit',
  'Tattoos',
  'Fight style',
  'Emotes',
]
export const parts = [
  [],
  [],
  Object.keys(features),
  [],
  [],
  [],
  ['Shorts', 'Gloves'],
  ['Chest', 'Back', 'Arms', 'Legs'],
  [],
  ['Taunts', 'Celebrations'],
]
const pickButton = (action, title, cls = '') =>
  `<button data-do="${action}" class="${cls}">${title}</button>`
const palette = [
  '#147bff',
  '#f02b4f',
  '#1c2032',
  '#17c4a4',
  '#b252fb',
  '#f9b52e',
  '#efede5',
  '#fe0051',
]
function grid(k, items, kind, colors = []) {
  return `<div class="looks ${kind}" data-grid="${k}">${items.map((text, i) => `<button data-do="look:${k}:${i}" style="--sample:${colors[i] || '#eee'}" title="${text}" aria-label="${text}" aria-pressed="false">${kind === 'swatches' ? '' : icon(k, i) + '<span>' + text + '</span>'}</button>`).join('')}</div>`
}
function icon(k, i) {
  const wrap = (content) =>
    `<svg viewBox="0 0 64 56" aria-hidden="true" fill="var(--sample)">${content}</svg>`
  if (k === 'shorts')
    return wrap(
      '<path d="M11 7H53L59 44L37 49L32 35L27 49L5 44Z"/><path d="M11 7H53V14H11Z" fill="#fff4"/><path d="M20 14H49L32 36Z" fill="#0005"/>',
    )
  if (k === 'gloves')
    return wrap(
      '<path d="M14 21Q13 4 32 4Q51 4 49 21L45 34L37 39H18ZM19 41H40V50H19ZM49 27Q61 17 55 33L45 39Z"/><path d="M20 14Q35 4 42 15L27 16Z" fill="#fff5"/>',
    )
  if (k === 'hair' || k === 'beard') {
    const hair = [
      '',
      'M13 18Q11 1 32 2T51 18L44 13H20Z',
      'M13 20Q1 8 19 6Q29 -5 40 4Q58 2 51 19Z',
      'M11 24Q8 0 31 4Q56 -2 53 25L33 13Z',
      'M16 15Q11 4 26 6Q28 -4 39 2L45 15Z',
      'M14 12L19 2H44L50 12Z',
      'M12 20Q9 -1 45 3L55 14Z',
      'M14 13Q30 1 50 13Z',
      'M24 16L29 0H37L41 16Z',
      'M11 29Q0 2 29 1Q61 -2 53 31Z',
      'M10 28Q7 2 31 4Q57 -3 53 29L32 12Z',
      'M9 39Q1 2 30 4Q65 -1 54 39Z',
      'M13 19L17 5H46L51 19Z',
      'M14 19Q-1 -2 45 3L50 17Z',
      'M13 19V1H50V19Z',
      'M11 36Q2 2 32 5L53 16Z',
      'M16 12L31 0L49 12Z',
      'M15 14Q30 4 48 14Z',
    ]
    return wrap(
      (k === 'hair' ? '' : '<path d="M13 22Q13 1 32 3Q51 1 51 22Z"/>') +
        '<path d="M22 31L20 43L4 52H60L44 43L42 31Z" fill="#aaa"/><path d="M15 17Q17 6 32 7Q47 6 49 17L46 32L38 40H26L18 32Z"/>' +
        (k === 'hair'
          ? '<path fill="#fff" d="' + (hair[i] || 'M0 0') + '"/>'
          : i
            ? `<path fill="#222" d="M18 26L27 ${i % 3 ? 35 : 31}H37L46 26L44 36L37 ${36 + ((i * 5) % 11)}H27L20 35Z"/>`
            : ''),
    )
  }
  if (k.startsWith('taunt') || k.startsWith('win'))
    return wrap(
      `<circle cx="32" cy="7" r="6"/><path fill="none" stroke="#eee" stroke-width="5" d="M32 13V31L24 52M32 31L41 52M10 ${[3, 23, 16, 6, 30, 18][i]}L32 17L54 ${[3, 23, 16, 31, 30, 18][i]}"/>`,
    )
  return wrap(
    `<path d="M12 9L27 3H36L52 9L48 48H16Z"/><path stroke="#151722" stroke-width="4" d="${['M0 0', 'M17 14L44 29', 'M44 14L17 29', 'M20 15L32 30L45 15'][i]}"/>`,
  )
}
const swatches = (key, label, colors) =>
  '<h4>' +
  label +
  '</h4>' +
  grid(
    key,
    colors.map((v, i) => label + ' ' + (i + 1)),
    'swatches',
    colors,
  )
function editor(d) {
  const tab = d.tab,
    part = d.part,
    sub = parts[tab][part]
  switch (tab) {
    case 0:
      return (
        '<h4>Your fighters</h4>' +
        d.slots
          .map((slot, i) => {
            const b = i === d.slot ? d.b : slot
            return pickButton(
              'loadSlot:' + i,
              `<div>Slot ${i + 1}<strong>${b ? formatted('height', b.height) + ' &nbsp; · &nbsp; ' + b.lbs + ' lbs' : 'Empty'}</strong><small>${b ? divisions[b.division] + ' · ' + guards[b.guard] : 'Make a new fighter here'}</small></div><em>${i === d.slot ? 'Editing' : slot ? 'Edit' : '+ New fighter'}</em>`,
              'saveRow' + (i === d.slot ? ' selected' : ''),
            )
          })
          .join('') +
        '<p>Save to use this fighter in every mode. Each slot keeps its own build, look and fight style.</p>'
      )
    case 1:
      return groupRows + dropdown('title')
    case 2:
      return (
        (part === 3 ? swatches('eyes', 'Eye color', irises) : '') +
        '<h4>Presets</h4>' +
        (part === 0 ? profile('Face', 'all') : '') +
        profile(sub, 'part') +
        '<h4>Fine-tune</h4>' +
        features[sub].map((v) => row(featureKey(v))).join('') +
        (part === 4 ? dropdown('brow') : '')
      )
    case 3:
      return (
        swatches('skin', 'Skin tone', skins) +
        '<h4>Face paint</h4>' +
        dropdown('paint')
      )
    case 4:
      return (
        swatches('dye', 'Hair color', dyes) +
        '<h4>Style</h4>' +
        grid('hair', haircuts, 'silhouette')
      )
    case 5:
      return (
        swatches('dye', 'Hair color', dyes) +
        '<h4>Style</h4>' +
        grid('beard', beards, 'silhouette')
      )
    case 6:
      return part === 0
        ? '<h4>Cut</h4>' +
            dropdown('pattern') +
            '<h4>Shorts</h4>' +
            grid('shorts', tones, 'gearGrid', palette) +
            swatches('trim', 'Trim', palette)
        : '<h4>Fit</h4>' +
            dropdown('mitt') +
            '<h4>Gloves</h4>' +
            grid('gloves', tones, 'gearGrid', palette) +
            swatches('wrap', 'Hand wraps', palette)
    case 7:
      return (
        '<h4>' +
        sub +
        '</h4>' +
        grid(
          ['tattoo', 'backInk', 'armInk', 'legInk'][part],
          part > 1
            ? ['None', 'Left', 'Right', 'Both']
            : ['None', 'Slash', 'Stripes', 'Wings'],
          'gearGrid',
        )
      )
    case 8:
      return (
        stance +
        dropdown('style') +
        '<h4>Accessories</h4>' +
        dropdown('kit') +
        '<p>Accessories appear in menus and fights.</p>'
      )
    case 9: {
      const key = part ? 'win' : 'taunt'
      return (
        '<h4>Show · ' +
        sub +
        '</h4><div class="emoteSlots">' +
        [1, 2, 3]
          .map((j) =>
            pickButton(
              'equip:' + j,
              (part ? 'Celebration ' : 'Taunt ') +
                j +
                '<br>' +
                gestures[d.b[key + j]],
              d.equip === j ? 'selected' : '',
            ),
          )
          .join('') +
        '</div><h4>Slot ' +
        d.equip +
        '</h4>' +
        grid(key + d.equip, gestures, 'gearGrid') +
        '<p>' +
        (part
          ? 'Press 1, 2 or 3 after a win to celebrate.'
          : 'Press 1, 2 or 3 in a fight. A taunt drops your guard. Move to cancel.') +
        '</p>'
      )
    }
  }
}
function profile(part, which) {
  return `<label>${part} preset<select data-preset="${which}"><option disabled selected>Custom</option><option>Natural</option><option>Angular</option><option>Soft</option><option>Broad</option></select></label>`
}
export function changeFace(d, which, n) {
  const keys =
    which === 'all'
      ? Object.keys(detail)
      : features[parts[2][d.part]].map(featureKey)
  for (const [i, k] of keys.entries())
    d.b[k] = [
      0,
      0,
      i % 3 === 0 ? 44 : -31,
      i % 3 === 0 ? -32 : 20,
      i % 2 ? 25 : 51,
    ][n]
}
export function fighterMarkup(d) {
  const partList = parts[d.tab]
  return `<div class="studioTop"><strong>Customize fighter &nbsp; · &nbsp; Slot ${d.slot + 1}</strong><button data-do="home">Cancel</button></div>
 <div class="workshop"><nav>${categories.map((name, i) => pickButton('category:' + i, name, i === d.tab ? 'selected' : '')).join('')}${pickButton('saveSlot', 'Save', 'saveFighter')}</nav>
 <div class="editor"><div class="workTitle">${categories[d.tab]}</div>
 ${partList.length ? '<div class="parts"><kbd>Q</kbd>' + partList.map((v, i) => pickButton('part:' + i, v, d.part === i ? 'selected' : '')).join('') + '<kbd>E</kbd></div>' : ''}
 ${editor(d)}</div></div>
 <div class="studioKeys"><kbd>Backspace</kbd> Back &nbsp; <kbd>Q / E</kbd> Part &nbsp; <kbd>A / D</kbd> Change &nbsp; <kbd>T</kbd> Random &nbsp; <kbd>R</kbd> Reset</div><div id="ratings" ${d.tab === 1 ? '' : 'hidden'}></div>`
}

const $ = (id) => document.getElementById(id)
export function sync(d) {
  const b = (d.b = build(d.b))
  for (const field of document.querySelectorAll('[data-part]')) {
    const k = field.dataset.part
    field.value = b[k]
    if (field.type === 'range') {
      $('value-' + k).textContent = formatted(k, b[k])
      field.style.setProperty(
        '--fill',
        (100 * (b[k] - Number(field.min))) / (field.max - field.min) + '%',
      )
    }
  }
  if ($('guardNote')) $('guardNote').textContent = notes[b.guard]
  $('ratings').innerHTML = [
    ['Weight', b.lbs + ' lb'],
    ['Reach', b.reach + ' cm'],
    ...['power', 'speed', 'cardio'].map((k) => [k, Math.round(100 * b[k])]),
  ]
    .map(([k, v]) => `<span>${k}<b>${v}</b></span>`)
    .join('')
  if (d.type === 'fighter') {
    for (const item of document.querySelectorAll('[data-grid] button')) {
      const [, key, value] = item.dataset.do.split(':')
      item.setAttribute('aria-pressed', String(b[key] === +value))
    }
    return
  }
  const [min, max] = ranges[d.division],
    under = b.lbs < min,
    over = b.lbs > max
  const state = under ? 'Under weight' : over ? 'Over weight' : 'On weight'
  $('bounds').textContent = min + ' – ' + max + ' lbs'
  $('lbs').textContent = b.lbs + ' lbs'
  $('needle').style.left =
    Math.max(1, Math.min(99, 30 + (40 * (b.lbs - min)) / (max - min))) + '%'
  $('minlbs').textContent = min
  $('maxlbs').textContent = max
  $('onweight').textContent = '• ' + state
  $('onweight').classList.toggle('warning', under || over)
  $('weightRow').textContent = b.lbs + ' lbs · ' + state
  $('scope').textContent = d.persist
    ? 'Save to preset ' + (d.slot + 1)
    : 'This fight only'
  $('saveBuild').checked = d.persist
  $('weightNote').textContent =
    under || over
      ? 'Adjust your weight or choose another class.'
      : 'Build adjusted for ' +
        divisions[d.division] +
        ' · ' +
        $('scope').textContent
  $('ready').disabled = over || under
}
export function roll(d) {
  let b
  for (let i = 0; i < 500; i++) {
    b = { ...d.b }
    for (const k in labels) {
      const [lo, hi] = limits[k]
      b[k] = lo + Math.floor(Math.random() * (hi - lo + 1))
    }
    b = build(b)
    if (b.division === d.division) return b
  }
  return build({
    ...d.b,
    arms: 0,
    legs: 0,
    shoulders: 0,
    muscle: 55,
    fat: 16,
    height: [164, 173, 181, 199, 203][d.division],
    ...(d.division === 4 ? { muscle: 90 } : {}),
  })
}
export const anatomy = `<svg viewBox="0 0 56 88" aria-label="Damage by body part"><circle cx="28" cy="10" r="9"/><path d="M16 21H40L36 49H20Z"/><path d="M42 21L50 25L55 50L47 52L41 36Z"/><path d="M14 21L6 25L1 50L9 52L15 36Z"/><path d="M29 51H37L43 85H34Z"/><path d="M27 51H19L13 85H22Z"/></svg>`
