import { build, divisions, limits, ranges, styles } from './fight.js?v=2'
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
const guards = ['High', 'Low', 'Boxing', 'Muay Thai', 'Philly shell']
const notes = [
  'Both hands up. Absorb more head damage on guard.',
  'Keep elbows tucked for stronger low blocks.',
  'Narrow hands and a long jab. More force on punches.',
  'Extended hands and an upright guard. Stronger kicks.',
  'Lead shoulder raised. Stronger protection on the lead side.',
]
const choices = {
  guard: ['Guard', guards],
  stance: ['Stance', ['Orthodox', 'Southpaw']],
  style: ['Training focus', styles],
  skin: ['Complexion', ['Peach', 'Tan', 'Bronze', 'Umber', 'Fair', 'Ebony']],
  hair: ['Hair', ['Shaved', 'Crop', 'Curls', 'Parted', 'Top knot']],
  dye: [
    'Hair color',
    ['Black', 'Brown', 'Blond', 'Copper', 'Silver', 'Indigo'],
  ],
  beard: ['Facial hair', ['Clean', 'Chin strap', 'Moustache', 'Full beard']],
  eyes: ['Eyes', ['Dark almond', 'Green oval', 'Blue round']],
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
  return `<label class="scale"><span>${labels[k]}</span><output id="value-${k}"></output><div><input type="range" aria-label="${labels[k]}" min="${min}" max="${max}" data-part="${k}">${k === 'height' ? '<small><span>5′4″</span>6′8″</small>' : ''}</div></label>`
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
 <div class="editor"><div class="vs">Body & stance <span>VS ${d.name}</span>${d.clock ? '<time id="clock">0:45</time>' : ''}</div>
 ${groupRows}<h4>Weigh-in</h4><div class="pair">Weight <b id="weightRow"></b></div><label>Save build <span><output id="scope"></output> <input id="saveBuild" type="checkbox"></span></label>${stance}
 </div></div><div id="ratings"></div>`
}
export function fighterMarkup(d) {
  const tabs = ['Build', 'Appearance', 'Gear']
  return `<div class="studioTop"><strong>Customize fighter</strong><button data-do="home">Cancel</button></div>
 <div class="closet"><div class="tabset">${tabs.map((v, i) => `<button data-do="category:${i}" class="${d.tab === i ? 'on' : ''}">${v}</button>`).join('')}</div>
 <div class="editor">${
   d.tab === 0
     ? groupRows + stance + dropdown('style')
     : Object.keys(choices)
         .slice(d.tab === 1 ? 3 : 11, d.tab === 1 ? 11 : undefined)
         .map(dropdown)
         .join('')
 }</div>
 <div class="slots"><select id="slot" aria-label="Preset">${[0, 1, 2].map((i) => `<option value="${i}" ${d.slot === i ? 'selected' : ''}>Preset ${i + 1}${d.slots[i] ? '' : ' · empty'}</option>`).join('')}</select><button data-do="loadSlot" id="loadSlot">Load</button><button data-do="saveSlot">Save & use</button></div>
 </div><div id="ratings"></div>`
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
  if ($('slot')) {
    $('loadSlot').disabled = !d.slots[d.slot]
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
export function controlsMarkup() {
  const entries = [
    ['LMB / RMB', 'Jab / cross'],
    ['Q', 'Lead hook'],
    ['Space', 'High guard'],
    ['W A S D', 'Move relative to camera'],
    ['Shift + L / R click', 'Hook / uppercut'],
    ['F + L / R click', 'Leg / body kick'],
    ['R + L / R click', 'Head kick / teep'],
    ['Middle click / O', 'Feint'],
    ['Space + Shift', 'Low guard'],
    ['Z / X', 'Slip left / right'],
    ['Shift', 'Duck'],
    ['H / Y', 'Check / catch kick'],
    ['G / T', 'Clinch / shoot'],
    ['V', 'Hold to sprawl'],
    ['N', 'Switch stance'],
    ['L / R click', 'Clinch hook / knee'],
    ['G → G → T', 'Clinch to underhook, lock, slam'],
    ['V', 'Shove or escape a catch'],
    ['T', 'Sweep a caught kick'],
    ['L / R click', 'Ground strikes from top'],
    ['G / V', 'Submit / rise from top'],
    ['V / T', 'Escape / reverse from bottom'],
    ['Tab', 'Select target in teams'],
    ['C / B', 'Camera / emote'],
    ['Esc', 'Pause offline / leave online'],
    ['J K Q E', 'Keyboard punches'],
    ['1 2 3 4', 'Keyboard kicks'],
  ]
  const list = (items) =>
    '<div class="reference">' +
    items.map(([k, v]) => `<div><kbd>${k}</kbd> ${v}</div>`).join('') +
    '</div>'
  return (
    '<h3>Community-reported PC inputs</h3>' +
    list(entries.slice(0, 3)) +
    '<p>Menu and prep shortcuts follow the supplied screens. All other combat keys below are browser defaults. They could not be confirmed for Roblox.</p><h3>Browser defaults</h3>' +
    list(entries.slice(3))
  )
}
export const anatomy = `<svg viewBox="0 0 56 88" aria-label="Damage by body part"><circle cx="28" cy="10" r="9"/><path d="M16 21H40L36 49H20Z"/><path d="M42 21L50 25L55 50L47 52L41 36Z"/><path d="M14 21L6 25L1 50L9 52L15 36Z"/><path d="M29 51H37L43 85H34Z"/><path d="M27 51H19L13 85H22Z"/></svg>`
