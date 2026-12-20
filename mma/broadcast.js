import {
  divisions,
  ranges,
  styles,
  roundCard,
  decision,
  scoreOf,
  moves,
  clamp,
} from './fight.js?v=4'
import { anatomy } from './studio.js?v=4'
import { label } from './controls.js?v=4'
export function time(v) {
  const secs = Math.ceil(Math.max(0, v))
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
}
const division = (s) =>
  s.mode === 'open' ? 'Open weight' : divisions[s.people[0].b.division]
const button = (cmd, name) => `<button data-do="${cmd}">${name}</button>`
const measure = (b) => {
  const inch = Math.round(b.height / 2.54)
  return [
    Math.floor(inch / 12) + '′' + (inch % 12) + '″',
    b.lbs,
    Math.round(b.reach / 2.54) + '″',
    ['High', 'Low', 'Boxing', 'Muay Thai', 'Shell', 'Classic', 'Hands down'][
      b.guard
    ],
    b.style ? styles[b.style] : 'Balanced',
  ]
}
export function tape(s) {
  const [red, blue] = s.people,
    r = measure(red.b),
    b = measure(blue.b)
  return `<div class="versus"><b>${blue.name}<small>Blue corner</small></b>
 <div class="tale"><strong>◈ &nbsp; Technical MMA</strong><h3>${division(s)} bout</h3><small>MMA</small>
 ${['Height', 'Weight', 'Reach', 'Guard', 'Style'].map((k, i) => `<div><b>${b[i]}</b><span>${k}</span><b>${r[i]}</b></div>`).join('')}
 <footer>Tale of the tape</footer></div><b>${red.name}<small>Red corner</small></b></div>`
}
export function introScene(key, s) {
  const [red, blue] = s.people,
    match = `${red.name} <em>vs</em> ${blue.name}`
  const footer = (tag, tip) =>
    `<div class="lower"><b>${match}<small>Tip &nbsp; · &nbsp; ${tip}</small></b><b>${tag}<small>MMA &nbsp; · &nbsp; ${division(s)}</small></b></div>`
  switch (key) {
    case 'Found':
      return `<div class="queuecard">Fight now<b>Opponent found</b></div><div class="found">Match found<em>${match}</em><small>Fight starts in &nbsp;<time></time></small></div>`
    case 'Fly':
      return '<div class="fly">Heading to the arena</div>'
    case 'Wait':
      return `<div class="waiting">Waiting for your opponent<small>${blue.name} warming up</small></div>${footer('Waiting', 'Time your block to catch a kick')}`
    case 'Class':
      return `<div class="classcard"><em>Tonight’s weight class</em><strong>${division(s)}</strong>${s.mode === 'open' ? 'Any weight' : ranges[red.b.division].join(' – ') + ' lbs'}</div>${footer('Get ready &nbsp; <time></time>', 'Adjust your build for this fight')}`
    case 'Enter':
      return footer(
        'Entering the arena',
        'Don’t stand in front of a rocked opponent',
      )
    case 'Tape':
      return tape(s)
  }
}
export function countdown(s, cfg) {
  return `<div class="count">Fight starts in<time></time><small>Round 1 · ${division(s)} bout</small><b>Press [${label(cfg, 'p')}] for first person</b></div>`
}
export function resultTime(s) {
  return time(Math.floor(s.length - s.time + 0.001))
}
const onPoints = (s) => s.end.reason === 'Judges’ decision'
const verdict = (s) => (onPoints(s) ? decision(s).title : s.end.reason)
export function judges(s) {
  const d = decision(s)
  return `<div class="judges"><header>◈ &nbsp; The judges’ scorecards<span>${d.title}</span></header><div>${d.cards.map(({ scores, vote }, i) => `<article style="--delay:${i * 1.5 + 0.25}s;--side:${vote === 1 ? '#2797ff' : vote === 0 ? '#ff2940' : '#ddd'}">Judge ${i + 1}<b>${scores.join(' – ')}</b><small>${s.people[vote]?.name || 'Draw'}</small></article>`).join('')}</div></div>`
}
export function win(s) {
  const p = s.people[s.end.winner]
  return `<div class="winner ${s.end.winner === 1 ? 'blue' : ''}"><small>${p ? 'Winner' : 'Judges’ decision'}</small>${p?.name || 'Draw'}<footer>By ${verdict(s)} &nbsp; · &nbsp; Round ${s.round} &nbsp; · &nbsp; ${resultTime(s)}</footer></div>`
}
export function replayTitle(s) {
  return `<div class="replayhead">◉ &nbsp; Replay <small>Slow motion</small> <span>Round ${s.round} &nbsp; <time></time></span></div>`
}
function stats(s, n) {
  const tabs = `<div>Fight statistics</div><nav><kbd>Q</kbd> <kbd>E</kbd> ${Array.from({ length: s.round + 1 + Number(onPoints(s)) }, (_, i) => `<button class="${n === i ? 'chosen' : ''}" data-do="card:${i}">${i > s.round ? 'Judges' : i ? 'Round ' + i : 'Overall'}</button>`).join('')}</nav>`
  if (n > s.round) {
    const { cards } = decision(s)
    return (
      tabs +
      `<div class="stat">Round ${cards.map((_, i) => '<b>Judge ' + (i + 1) + '</b>').join('')}</div>` +
      Array.from(
        { length: s.round + 1 },
        (_, i) =>
          `<div class="stat">${i === s.round ? 'Total' : 'R' + (i + 1)} ${cards.map((c) => '<b>' + (c.breakdown[i] || c.scores).join(' – ') + '</b>').join('')}</div>`,
      ).join('') +
      '<small>Red corner first · ' +
      verdict(s) +
      '</small>'
    )
  }
  const cards = n ? [...s.cards, roundCard(s)][n - 1] : s.people.map(scoreOf)
  const side = (i) => {
    const x = cards
      .filter((_, j) => j % 2 === i)
      .reduce((sum, row) => row.map((v, j) => sum[j] + v), Array(10).fill(0))
    return [
      x[0] + ' / ' + x[1],
      x[2],
      x[3],
      x[4] + ' / ' + x[5],
      x[6],
      time(Math.floor(x[7])),
      time(Math.floor(x[8])),
    ]
  }
  const b = side(1),
    r = side(0)
  return (
    tabs +
    `${['Total strikes', 'Stunned / wobbled', 'Knockdowns', 'Takedowns', 'Sub attempts', 'Top control', 'Clinch control'].map((k, j) => `<div class="stat"><b>${b[j]}</b>${k}<b>${r[j]}</b></div>`).join('')}`
  )
}
export function score(s, cfg, id, n, online, gain, replay) {
  const { winner, reason } = s.end,
    won = winner === id,
    tie = winner === -1
  const f = s.people[s.end.finisher] || s.people[id]
  const knockout = /Knockout|TKO/.test(reason)
  const title = knockout
    ? ['Left', 'Right'][f.lastSide] + ' ' + Object.keys(moves)[f.strike]
    : reason === 'Tap out'
      ? 'Submission'
      : decision(s)
          .cards.map((c) => c.scores.join('–'))
          .join(' &nbsp; · &nbsp; ')
  const result = tie ? 'Draw' : won ? 'Victory' : 'Defeat'
  const name = (i) =>
    `<div><small>${i ? 'Blue' : 'Red'} corner</small>${s.people[i].name} &nbsp; <b>${tie ? 'D' : winner === i ? 'W' : 'L'}</b></div>`
  const losses = cfg.log.findIndex((e) => e.result !== 'Win')
  return `<div class="scorehead">${name(0)}<div>${result}<small>${verdict(s)} &nbsp; R${s.round} ${resultTime(s)}</small></div>${name(1)}</div>
 <div class="breakdown"><section>Progression
 <div class="stat">Fighter level ${1 + Math.floor(cfg.xp / 100)}<em>+${gain} XP</em></div>
 <div class="stat">Win %<b>${Math.round((100 * cfg.log.filter((e) => e.result === 'Win').length) / Math.max(1, cfg.log.length))}%</b></div>
 <div class="stat">Win streak<b>W${losses < 0 ? cfg.log.length : losses}</b></div>
 <div class="level"><i style="width:${cfg.xp % 100}%"></i></div>
 ${knockout || reason === 'Tap out' ? 'The finish' : 'Decision'}
 <article>${title}<small>${knockout ? 'To the ' + ['head', 'body', 'leg'][f.lastZone] + ' · ' : ''}Round ${s.round} · ${resultTime(s)} ${tie ? '' : ' · ' + s.people[winner].name}</small></article>
 ${replay ? button('replay', '▷ &nbsp; Watch replay') : ''}</section>
 <section>${stats(s, n)}</section></div>
 ${won ? '<div class="celebrate">Celebrate &nbsp; ' + [1, 2, 3].map((v, i) => button('celebrate:' + i, v)).join('') + '</div>' : ''}
 <div class="next">${online ? '' : button('again', '<kbd>R</kbd> Rematch')}${button('home', '<kbd>Enter</kbd> Continue')}${button('next', '<kbd>F</kbd> Find next match')}</div>`
}
export function hud(s, id, cfg, choice, forceGuide) {
  const a = s.people[id],
    t = s.people[a.target],
    $ = (k) => document.getElementById(k)
  for (const [slot, f] of [
    ['left', a],
    ['right', t],
  ]) {
    const box = $(slot)
    if (!box.children.length)
      box.innerHTML = `<strong></strong><div class="energy"><i></i><u></u>Stamina</div>${['Head', 'Body', 'Leg L', 'Leg R', 'Block', 'Signature'].map((k) => '<div class="meterline">' + k + '<span><i></i></span></div>').join('')}${anatomy}`
    box.classList.toggle('isblue', !!f.team)
    box.firstChild.textContent = f.name
    box.children[1].firstChild.style.transform =
      'scaleX(' + f.stamina / 100 + ')'
    const energy = box.children[1]
    energy.children[1].style.transform = 'scaleX(' + f.maxStamina / 100 + ')'
    energy.classList.toggle('spent', f.stamina < 25)
    energy.setAttribute(
      'aria-label',
      'Stamina ' + Math.round(f.stamina) + ' of ' + Math.round(f.maxStamina),
    )
    const color = (n) =>
      n > 65 ? '#00edb0' : n > 43 ? '#ffdb34' : n > 23 ? '#fe7939' : '#ef3239'
    ;[
      f.head,
      f.body,
      ...f.legs,
      (f.arms[0] + f.arms[1]) / 2,
      f.signature,
    ].forEach((v, i) => {
      const item = box.children[i + 2],
        bar = item.lastChild.firstChild
      item.hidden = i === 5 && !v
      bar.style.background = i === 5 ? '#ffda1c' : color(v)
      bar.style.transform = 'scaleX(' + clamp(v / 100) + ')'
    })
    const health = [f.head, f.body, ...f.arms, ...f.legs]
    const body = box.lastChild
    health.forEach(
      (n, i) => (body.children[i].style.fill = n > 75 ? '#fff' : color(n)),
    )
    body.setAttribute(
      'aria-label',
      ['Head', 'Body', 'Left arm', 'Right arm', 'Left leg', 'Right leg']
        .map((k, i) => k + ' ' + Math.round(health[i]))
        .join(', '),
    )
  }
  const timer = $('timer')
  if (!timer.children.length)
    timer.innerHTML =
      '<b></b><span>◈</span><time></time><em></em><i></i><b></b><footer></footer>'
  const nodes = timer.children
  nodes[0].textContent = s.people[1].name
  nodes[5].textContent = s.people[0].name
  nodes[2].textContent = time(s.time)
  nodes[3].textContent = 'R' + s.round
  nodes[4].textContent = 'I'.repeat(s.round) + '·'.repeat(s.rounds - s.round)
  nodes[6].textContent = s.end
    ? s.end.reason
    : s.rest
      ? 'End of round ' +
        s.round +
        '  ·  Round ' +
        (s.round + 1) +
        ' in ' +
        time(s.rest)
      : s.intro
        ? 'Round 1'
        : division(s) + ' bout'
  const hints = $('hints'),
    l = (k) => label(cfg, k)
  const clinch = a.grapple
    ? `Release ${l('shift')} to lift · Release ${l('g')} to slam · ${l('shift')} to set down`
    : ([
        'Over-under clinch',
        'Collar tie',
        'Body lock',
        'Back control',
        'Thai clinch',
      ][a.grip] || 'Clinch') +
      `  ·  ${['w', 'a', 's', 'd'].map(l).join('')} move him  ·  Hold ${l('space')} lock  ·  ${l('shift')} + ${l('a')} push off  ·  ${l('shift')} + ` +
      (a.grip === 1 ? l('w') + ' Thai clinch' : l('s') + ' body lock') +
      `  ·  ${l('shift')} + ${l('d')} takedown`
  const msg = {
    clinch,
    bottom: `Bottom   /   Hold ${l('s')} push   ·   ${l('g')} get up   ·   ${l('shift')} + ${l('s')} escape   ·   ${l('space')} block`,
    top:
      'Mount · Top  /  ' +
      (a.posture > 0.37
        ? `${l('q')} / ${l('e')} punch`
        : `Hold ${l('w')} posture up`) +
      `   ·   ${l('space')} hold down   ·   ${l('r')} armbar   ·   ${l('g')} stand up`,
    catch: `Kick caught · ${l('f')} / ${l('v')} sweep`,
    caught: `Kick caught · ${l('g')} escape`,
  }
  hints.textContent =
    s.rest || s.intro || s.end
      ? ''
      : a.ko
        ? 'Teammates still fighting'
        : a.down
          ? 'Recovering…'
          : a.danger
            ? 'Armbar danger ' +
              Math.round(a.danger) +
              '%  ·  Hold ' +
              (cfg.touch ? 'V' : l('shift') + ' + ' + l('s'))
            : cfg.touch
              ? {
                  clinch: 'J Hook · K Knee · G Grip · B Slam · V Shove',
                  top: 'J Strike · G Submit · V Rise',
                  bottom: 'V Escape · B Reverse',
                  catch: 'B Sweep',
                  caught: 'V Escape',
                }[a.mode] || ''
              : msg[a.mode] ||
                (a.legs[a.lead] < 40
                  ? l('y') + ' Switch stance · Lead leg injured'
                  : a.signature >= 100
                    ? l('r') + ' ' + choice + ' · ' + l('j') + ' Pick signature'
                    : '')
  const guide = $('guide')
  guide.hidden = !!(
    s.intro ||
    s.rest ||
    s.end ||
    cfg.touch ||
    a.mode !== 'free' ||
    (!forceGuide && (!cfg.hints || s.elapsed > 13))
  )
  if (!guide.hidden && !guide.children.length)
    guide.innerHTML = `<em>Controls</em>${[
      ['x', 'Fight mode'],
      ['lmb/rmb', 'Jab · cross'],
      ['q/e', 'Hooks'],
      ['f/v', 'Kicks'],
      ['space', 'Block'],
      ['g', 'Clinch'],
      ['h', 'All controls'],
    ]
      .map(
        ([k, v]) =>
          '<div><span>' +
          k
            .split('/')
            .map((key) => '<kbd>' + l(key) + '</kbd>')
            .join(' / ') +
          '</span>' +
          v +
          '</div>',
      )
      .join('')}`
  $('state').textContent = a.loose ? 'Free movement' : 'Fight mode'
  $('damage').style.opacity = clamp(a.hurt * 0.29 + a.impact * 0.43)
  const grapple = $('controlbar')
  grapple.hidden = !['top', 'bottom'].includes(a.mode)
  if (!grapple.hidden) {
    const bottom = a.mode === 'bottom' ? a : t
    grapple.firstChild.style.width =
      clamp((bottom.danger ? bottom.danger : bottom.escape) * 0.01) * 100 + '%'
  }
}
