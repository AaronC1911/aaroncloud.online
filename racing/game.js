(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { cars, tracks } = Rally;
  const storageKey = 'aaroncloud.slipstream.v1';
  const profile = {
    coins: 0,
    car: 0,
    owned: [0, 1],
    best: [],
    track: 0,
    quality: 0,
    open: 0,
    version: 5,
    effects: false,
    sound: true,
    motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(profile));
    } catch {
      $('notice').textContent = 'Storage unavailable. Progress lasts for this visit.';
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.best) && Array.isArray(saved.owned)) {
      Object.assign(profile, saved);
      if ((saved.version || 0) < 5) {
        profile.previousCoursesV4 = saved.best;
        profile.best = [];
        profile.version = 5;
        profile.effects = profile.quality !== 0;
        save();
      }
      if (!saved.version || saved.version < 2) {
        const oldTargets = [51, 57, 66, 67, 75, 81, 83, 85, 90, 94];
        profile.legacyBest = saved.best;
        profile.best = [];
        profile.open = 0;
        while (profile.open < 9 && saved.best[profile.open] < oldTargets[profile.open] && saved.best[profile.open])
          profile.open++;
        profile.quality = saved.low === false ? 1 : 0;
        profile.effects = profile.quality !== 0;
        profile.version = 5;
        save();
      }
    }
  } catch {
    $('notice').textContent = 'Saved progress unavailable.';
  }
  function unlocked(i) {
    return i <= profile.open;
  }
  if (!tracks[profile.track] || !unlocked(profile.track)) profile.track = 0;
  if (!cars[profile.car] || !profile.owned.includes(profile.car)) profile.car = 0;
  const canvas = $('world');
  const renderer = Scene.create(canvas);
  if (!renderer) {
    $('page').textContent = 'This game needs WebGL 2. Enable hardware acceleration in your browser to play.';
    return;
  }
  const sprites = cars.map((car) => garageCar(car, false));
  let track,
    points,
    state,
    phase = 'menu',
    tab = 'play',
    preview = profile.car;
  let rollout = 0,
    lastFrame = 0,
    lastDraw = 0,
    countdown = 0,
    flight = 0,
    carry = 0;
  let audio, engine, volume;
  const input = { left: false, right: false, gas: false, brake: false };
  const bindings = {
    ArrowUp: 'gas',
    KeyW: 'gas',
    ArrowDown: 'brake',
    KeyS: 'brake',
    Space: 'brake',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };
  const two = (n) => String(n).padStart(2, '0');
  function time(seconds) {
    if (seconds == null) return '—';
    const ticks = Math.floor(seconds * 100);
    return two(Math.floor(ticks / 6000)) + ':' + two(Math.floor(ticks / 100) % 60) + '.' + two(ticks % 100);
  }
  function resize() {
    // Keep the same geometry and viewport policy across graphics modes.
    const cap = renderer.software ? 760 : 1440;
    const scale = Math.min(1, cap / innerWidth, (cap * 0.68) / innerHeight);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    lastDraw = 0;
  }
  function loadTrack() {
    track = tracks[profile.track];
    points = Rally.course(track);
    renderer.build(track, points);
    state = Rally.start();
    flight = 0;
    lastDraw = 0;
  }
  // The recording is a steady engine loop. A six-speed automatic changes
  // playback rate with wheel speed, cutting throttle briefly during shifts.
  function initAudio() {
    if (!profile.sound || !window.AudioContext) return;
    if (!audio) {
      audio = new AudioContext({ latencyHint: 'interactive' });
      volume = audio.createGain();
      volume.gain.value = 0;
      volume.connect(audio.destination);
      fetch('racing/engine.mp3')
        .then((r) => r.arrayBuffer())
        .then((b) => audio.decodeAudioData(b))
        .then((buffer) => {
          engine = audio.createBufferSource();
          engine.buffer = buffer;
          engine.loop = true;
          engine.connect(volume);
          engine.start();
        })
        .catch(() => {
          $('notice').textContent = 'Engine audio unavailable. Racing is still available.';
        });
    }
    audio.resume().catch(() => {});
  }
  const ratios = [0.205, 0.348, 0.51, 0.69, 0.875, 1.085];
  let gear = 0,
    shiftEnd = 0;
  function updateAudio() {
    const v = (state.speed * 3.6) / cars[profile.car].speed;
    if (phase === 'countdown') {
      gear = 0;
      shiftEnd = 0;
    }
    if (phase === 'race' && state.time > shiftEnd && !state.jump) {
      const old = gear;
      if (gear < 5 && v > ratios[gear]) gear++;
      else if (gear > 0 && v < ratios[gear - 1] * 0.84) gear--;
      if (old !== gear) shiftEnd = state.time + 0.19;
    }
    $('gear').textContent = gear + 1;
    if (!audio || !engine) return;
    const shifting = shiftEnd > state.time;
    const rpm = Math.min(1.13, v / ratios[gear] + (input.gas ? 0.04 : 0) + (state.jump ? 0.14 : 0));
    engine.playbackRate.setTargetAtTime(0.64 + rpm * 1.47 - (shifting ? 0.18 : 0), audio.currentTime, 0.054);
    const gain = phase === 'race' ? (shifting ? 0.14 : input.gas ? 0.5 : 0.24) : phase === 'countdown' ? 0.14 : 0;
    volume.gain.setTargetAtTime(profile.sound ? gain : 0, audio.currentTime, 0.033);
  }

  function displayCar(index) {
    const picture = $('carImage');
    picture.width = 440;
    picture.height = 240;
    picture.getContext('2d').drawImage(sprites[index], 0, 0);
  }
  function button(action, label, style = 'secondary', disabled = false) {
    return (
      '<button class="' +
      style +
      '" data-action="' +
      action +
      '" ' +
      (disabled ? 'disabled' : '') +
      '>' +
      label +
      '</button>'
    );
  }
  function times(labels) {
    return (
      '<div class="times">' +
      labels
        .map(([name, value]) => '<div><small>' + name + '</small><strong>' + value + '</strong></div>')
        .join('') +
      '</div>'
    );
  }
  let lastGarageDraw = 0,
    garageTime = 0,
    entered = 0,
    changed = 0,
    direction = 1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function renderMenu() {
    const workshop = tab === 'garage';
    if (workshop !== $('menu').classList.contains('workshop')) {
      $('menu').classList.toggle('workshop', workshop);
      if (workshop) {
        garageTime = 0;
        entered = performance.now();
        changed = 0;
      }
      canvas.setAttribute('aria-label', workshop ? '3D car showroom' : 'Race course');
      if (!reduced.matches) canvas.animate([{ opacity: 0.1 }, { opacity: 1 }], { duration: 460 });
    }

    $('wallet').textContent = profile.coins.toLocaleString();
    document
      .querySelectorAll('[data-tab]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
    const page = $('page');
    if (tab === 'play') {
      page.innerHTML =
        '<div class="label">Time trial &nbsp; / &nbsp; Track ' +
        two(track.index + 1) +
        ' of 10</div>' +
        '<h2>' +
        track.name +
        '</h2>' +
        times([
          ['Distance', (track.length / 1000).toFixed(2) + ' km'],
          ['Target', time(track.target)],
          ['Best', time(profile.best[track.index])],
        ]) +
        button(
          'garage',
          '<canvas id="carImage"></canvas><b>' + cars[profile.car].name + '</b> Change car &nbsp; ›',
          'selection',
        ) +
        button('start', 'Start run <span>➜</span>', 'primary') +
        '<div class="keys"><span><kbd>W</kbd> Gas</span><span><kbd>A</kbd> <kbd>D</kbd> Steer</span><span><kbd>S</kbd> Brake</span><span><kbd>Esc</kbd> Pause</span></div>';
      displayCar(profile.car);
    } else if (tab === 'tracks') {
      page.innerHTML =
        '<div class="track-list">' +
        tracks
          .map((t, i) => {
            const open = unlocked(i);
            const info = open
              ? profile.best[i]
                ? 'Best ' + time(profile.best[i])
                : 'Target ' + time(t.target)
              : 'Beat track ' + two(i);
            return button(
              'track-' + i,
              '<em>' + two(i + 1) + '</em><span><b>' + t.name + '</b><small>' + info + '</small></span>',
              i === track.index ? 'active' : '',
              !open,
            );
          })
          .join('') +
        '</div><p class="help">Finish below the target time to open the next track.</p>';
    } else if (tab === 'garage') {
      const car = cars[preview],
        owned = profile.owned.includes(preview);
      const selected = preview === profile.car;
      function stat(name, value, max, unit) {
        return (
          '<div class="stat">' +
          name +
          '<meter max="' +
          max +
          '" value="' +
          value +
          '"></meter><span>' +
          value +
          ' ' +
          unit +
          '</span></div>'
        );
      }
      const label = selected ? 'Selected' : owned ? 'Select car' : 'Unlock · ' + car.price + ' coins';
      page.innerHTML =
        '<div class="garage"><div class="label">Vehicle bay &nbsp; / &nbsp; ' +
        two(preview + 1) +
        ' of 05</div><div class="actions">' +
        button('prev', '‹', 'arrow') +
        '<h3>' +
        car.name +
        '</h3>' +
        button('next', '›', 'arrow') +
        '</div><div class="swatches">' +
        cars
          .map(
            (c, i) =>
              '<button data-action="show-' +
              i +
              '" aria-label="' +
              c.name +
              '" aria-pressed="' +
              (preview === i) +
              '" style="--paint:' +
              c.color +
              '"></button>',
          )
          .join('') +
        '</div>' +
        stat('Top speed', car.speed, 220, 'km/h') +
        stat('Acceleration', car.acceleration, 10, 'm/s²') +
        stat('Grip', car.grip, 13, 'm/s²') +
        button('select', label, 'primary', selected || (!owned && profile.coins < car.price)) +
        '</div>' +
        '<p class="help">Faster times earn more coins. Track coins pay 4 each at the finish. Unlocking a car also selects it.</p>';
      page.querySelector('[data-action=prev]').ariaLabel = 'Previous car';
      page.querySelector('[data-action=next]').ariaLabel = 'Next car';
    } else {
      page.innerHTML =
        button('quality', 'Graphics <b>' + Scene.names[profile.quality] + ' ›</b>', 'row') +
        button('effects', 'Particles <b>' + (profile.effects ? 'On' : 'Off') + '</b>', 'row') +
        button('sound', 'Engine sound <b>' + (profile.sound ? 'On' : 'Off') + '</b>', 'row') +
        button('motion', 'Menu flyover <b>' + (profile.motion ? 'On' : 'Off') + '</b>', 'row') +
        '<p class="help">Use WASD or the arrow keys to drive. Brake before tight turns, aim for cyan boosts and launch from orange ramps. Approach ramps straight for maximum lift. A sideways hit scrubs speed. Wall impacts add 1.5 s. Press Esc to pause or R to restart. Touch controls appear on phones and tablets.</p>' +
        '<p class="help">Progress saves in this browser. All modes show the same distance. Medium adds surface textures. High adds sun shadows, reflections and finer detail.</p>' +
        '<p class="help">Engine recording · <a href="https://opengameart.org/content/car-engine-loop-96khz-4s" target="_blank" rel="noopener">qubodup</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a> · Converted to mono and pitch shifted.</p>';
    }
    lastDraw = 0;
  }

  function clearInput() {
    for (const key in input) input[key] = false;
  }
  function goMenu() {
    phase = 'menu';
    tab = 'play';
    clearInput();
    updateAudio();
    $('hud').hidden = $('overlay').hidden = true;
    $('menu').hidden = false;
    renderMenu();
  }
  function start() {
    clearInput();
    state = Rally.start();
    rollout = 0;
    phase = 'countdown';
    countdown = 3;
    lastFrame = performance.now();
    carry = 0;
    $('menu').hidden = $('overlay').hidden = true;
    $('hud').hidden = false;
    $('target').textContent = time(track.target);
    $('countdown').textContent = '3';
    updateHud();
    initAudio();
    updateAudio();
    document.activeElement.blur();
  }
  function dialog(title, content) {
    $('dialog').innerHTML =
      '<div class="label">' +
      track.name +
      ' &nbsp; / &nbsp; ' +
      cars[profile.car].name +
      '</div><h2 id="headline">' +
      title +
      '</h2>' +
      content;
    $('overlay').classList.toggle('results', phase === 'result');
    $('overlay').hidden = false;
    $('dialog').querySelector('button').focus();
  }
  function pause() {
    if (phase !== 'race' && phase !== 'countdown') return;
    phase = 'paused';
    clearInput();
    updateAudio();
    $('countdown').textContent = '';
    dialog(
      'Paused',
      button('resume', 'Resume', 'primary') +
        '<div class="actions">' +
        button('retry', 'Restart') +
        button('menu', 'Main menu') +
        '</div>',
    );
  }
  function finish() {
    phase = 'result';
    $('hud').hidden = true;
    clearInput();
    updateAudio();
    const previous = profile.best[track.index];
    const record = !previous || state.time < previous;
    const passed = state.time < track.target;
    const pickups = track.coins.filter((_, i) => state.picked & (1 << i)).length;
    const bonus = pickups * Rally.coinValue;
    const earned = Rally.reward(track, state.time) + bonus;
    const next = tracks[track.index + 1];
    if (record) profile.best[track.index] = state.time;
    if (passed && next) profile.open = Math.max(profile.open, track.index + 1);
    profile.coins += earned;
    save();
    const title = !previous ? 'First finish' : record ? 'New personal best' : 'Run complete';
    let message = passed
      ? 'Target beaten. '
      : 'Target missed by ' + (state.time - track.target).toFixed(2) + ' s. ';
    if (passed && next) message += next.name + ' is open.';
    if (passed && !next) message += 'All ten tracks cleared!';
    if (!record) message += ' Best time stands.';
    dialog(
      title,
      times([
        ['Time', time(state.time)],
        ['Target', time(track.target)],
        ['Best', time(profile.best[track.index])],
      ]) +
        '<p>' +
        message +
        '</p><p>' +
        state.impacts +
        ' wall hits · +' +
        (state.impacts * Rally.impactPenalty).toFixed(1) +
        ' s included</p>' +
        '<b><i class="coin"></i> +' +
        earned +
        ' coins</b> · ' +
        bonus +
        ' from pickups' +
        '<div class="actions">' +
        (passed && next ? button('advance', 'Next track', 'primary') : '') +
        button('retry', 'Retry', passed && next ? 'secondary' : 'primary') +
        '</div>' +
        button('menu', 'Main menu'),
    );
  }
  function chooseTrack(index) {
    if (!tracks[index] || !unlocked(index)) return;
    profile.track = index;
    save();
    loadTrack();
    goMenu();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.id === 'pause') return pause();
    const action = b.dataset.action;
    if (phase === 'paused' || phase === 'result') {
      if (action === 'resume') {
        phase = countdown > 0 ? 'countdown' : 'race';
        lastFrame = performance.now();
        $('overlay').hidden = true;
      }
      if (action === 'retry') start();
      if (action === 'advance') chooseTrack(track.index + 1);
      if (action === 'menu') goMenu();
      return;
    }
    if (phase !== 'menu') return;
    if (b.dataset.tab || action === 'garage') {
      tab = b.dataset.tab || 'garage';
      preview = profile.car;
    } else if (action === 'start') return start();
    else if (action?.startsWith('track-')) return chooseTrack(Number(action.slice(6)));
    else if (action === 'prev' || action === 'next' || action?.startsWith('show-')) {
      const pick = action.startsWith('show-') ? Number(action.slice(5)) : null;
      direction = pick === null ? (action === 'next' ? 1 : -1) : Math.sign(pick - preview);
      preview = pick ?? (preview + direction + cars.length) % cars.length;
      changed = performance.now();
    } else if (action === 'select') {
      if (!profile.owned.includes(preview)) {
        if (profile.coins < cars[preview].price) return;
        profile.coins -= cars[preview].price;
        profile.owned.push(preview);
      }
      profile.car = preview;
      save();
      tab = 'play';
    } else if (['quality', 'sound', 'motion', 'effects'].includes(action)) {
      if (action === 'quality') {
        profile.quality = (profile.quality + 1) % 3;
        if (!profile.effectsChosen) profile.effects = profile.quality !== 0;
      } else profile[action] = !profile[action];
      if (action === 'effects') profile.effectsChosen = true;
      save();
    } else return;
    renderMenu();
  });

  for (const b of document.querySelectorAll('[data-input]')) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      input[b.dataset.input] = true;
    });
    b.addEventListener('lostpointercapture', () => {
      input[b.dataset.input] = false;
    });
  }
  window.addEventListener('keydown', (e) => {
    if (phase === 'menu' && tab === 'garage') {
      const action = { ArrowLeft: 'prev', ArrowRight: 'next', Enter: 'select' }[e.code];
      if (e.code === 'Escape') goMenu();
      if (action && !(e.code === 'Enter' && e.target.closest('button'))) {
        e.preventDefault();
        if (!e.repeat) document.querySelector('[data-action=' + action + ']').click();
      }
      return;
    }
    if (e.code === 'Escape' && phase === 'paused')
      return $('dialog').querySelector('[data-action="resume"]').click();
    if (phase !== 'race' && phase !== 'countdown') return;
    if (bindings[e.code]) {
      e.preventDefault();
      input[bindings[e.code]] = true;
    }
    if (!e.repeat && e.code === 'Escape') pause();
    if (!e.repeat && e.code === 'KeyR') start();
  });
  window.addEventListener('keyup', (e) => {
    if (bindings[e.code]) input[bindings[e.code]] = false;
  });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('resize', resize);
  canvas.addEventListener('texturesready', () => {
    lastDraw = 0;
  });

  function updateHud() {
    $('clock').textContent = time(state.time);
    $('speed').textContent = Math.round(state.speed * 3.6);
    $('distance').style.width = (state.s / track.length) * 100 + '%';
    const bend = track.bends.find((b) => b.end > state.s + 5);
    let cue = '';
    if (bend && bend.start - state.s < Math.max(60, state.speed * 3)) {
      const safe = Math.floor(Rally.cornerSpeed(bend.radius, cars[profile.car]) * 3.6);
      const arrow = bend.radius < 0 ? '◀' : '▶';
      cue = arrow + ' ' + Math.min(cars[profile.car].speed, safe) + ' km/h';
    }
    if (state.boost > 0 && !cue) cue = 'Boost';
    if (points[Math.floor(state.s / 2)].loop) cue = 'Loop';
    if (state.jump > 0 && !state.riding) cue = 'Airborne';
    if (state.edge) cue = 'Off road';
    $('cue').textContent = state.noticeTime > 0 ? state.notice : cue;
    $('pickups').textContent =
      track.coins.filter((_, i) => state.picked & (1 << i)).length + ' / ' + track.coins.length;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.max(0, (now - lastFrame) / 1000);
    lastFrame = now;
    if (document.hidden) return;
    if (phase === 'menu' && profile.motion && tab !== 'garage') flight += Math.min(elapsed, 0.1);
    if (phase === 'result') {
      const dt = Math.min(elapsed, 0.1);
      rollout += dt;
      state.speed *= Math.exp(-0.44 * dt);
      state.s = Math.min(track.length + 205, state.s + state.speed * dt);
      state.offset *= Math.exp(-dt);
      state.steer = 0;
      state.lateral = 0;
      state.braking = false;
      state.boost = 0;
      state.tilt = 0;
      state.suspension = 0;
    }
    if (phase === 'countdown') {
      countdown -= elapsed;
      $('countdown').textContent = String(Math.ceil(countdown));
      if (countdown <= 0) {
        phase = 'race';
        $('countdown').textContent = '';
        carry = -countdown;
      }
    } else if (phase === 'race') {
      if (elapsed > 0.5) return pause();
      carry += elapsed;
    }
    while (phase === 'race' && carry >= 1 / 60) {
      Rally.step(state, track, points, cars[profile.car], input, 1 / 60);
      carry -= 1 / 60;
      if (state.s >= track.length) finish();
    }
    const menu = phase === 'menu';
    if (lastDraw && (phase === 'paused' || (menu && (tab === 'garage' ? reduced.matches : !profile.motion))))
      return;
    if (lastDraw && phase === 'result' && rollout > 14) return;
    const fps = menu ? 24 : 60;
    if (lastDraw && now - lastDraw < 1000 / fps - 1) return;
    lastDraw = now;
    if (menu && tab === 'garage') {
      if (!reduced.matches) garageTime += Math.min(0.1, (now - (lastGarageDraw || now)) / 1000);
      lastGarageDraw = now;
      const easing = (start, speed) =>
        !start || reduced.matches ? 0 : Math.max(0, 1 - (now - start) / speed) ** 3;
      renderer.showroom(
        preview,
        garageTime,
        easing(entered, 1060),
        easing(changed, 760),
        direction,
        profile.quality,
      );
      return;
    }
    let view = state;
    if (menu) {
      const s = (flight * 19 + 115) % track.length;
      view = { s, offset: 0, steer: 0, braking: false };
    } else if (phase !== 'result') {
      updateHud();
      updateAudio();
    }
    const car = profile.car;
    renderer.draw(
      track,
      points,
      view,
      car,
      menu ? flight : null,
      profile.quality,
      menu ? 0 : rollout,
      phase === 'race' && profile.effects,
    );
  }
  resize();
  loadTrack();
  renderMenu();
  requestAnimationFrame(frame);
})();
