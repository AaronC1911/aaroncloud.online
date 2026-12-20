// Distances are in metres, times in seconds. A signed radius sets the bend direction.
const Rally = (() => {
  const cars = [
    { name: 'Vela GT', color: '#fa392c', speed: 180, acceleration: 7.3, grip: 10.4, price: 0 },
    { name: 'Ion RS', color: '#23bbf1', speed: 180, acceleration: 7.3, grip: 10.4, price: 0 },
    { name: 'Corsa S', color: '#ffbc16', speed: 191, acceleration: 7.8, grip: 10.9, price: 320 },
    { name: 'Kestrel R', color: '#66e5c5', speed: 202, acceleration: 8.4, grip: 11.5, price: 750 },
    { name: 'Astra V12', color: '#a583ff', speed: 215, acceleration: 9.1, grip: 12.1, price: 1400 },
  ];
  const impactPenalty = 1.5,
    coinValue = 4;
  // Road book: signed bend radius : change of heading in degrees.
  // J = jump, B = boost, L = vertical loop, X = climbing interchange.
  const tracks = [
    ['Azure Coast', 'coast', 55, 7.2, 'B 170:42 -124:54 112:36 J -152:69 95:43 -112:30 B 144:60 -100:48 165:26 J'],
    [
      'Pine Valley',
      'forest',
      75,
      6.9,
      'B -132:52 102:66 -90:44 124:47 -86:42 J 141:82 -94:53 87:29 -104:72 X49 144:52 -97:56 B',
    ],
    [
      'Red Canyon',
      'desert',
      64,
      6.7,
      'B 111:57 -90:49 81:71 -76:52 111:33 L -117:81 88:105 -116:38 J -80:62 106:41 -95:65 74:56 B',
    ],
    [
      'Cape Sunset',
      'sunset',
      91,
      6.45,
      'B -120:72 98:50 X-48 -154:71 81:47 -86:32 104:58 J 127:72 -90:44 X46 96:56 -74:68 113:39 B',
    ],
    [
      'Alpine Pass',
      'alpine',
      84,
      6.25,
      'B 108:64 -87:51 66:136 -82:82 -95:42 B 88:58 -64:142 80:62 94:46 X45 120:58 -72:84 69:68 -100:58 J',
    ],
    [
      'Palm Circuit',
      'coast',
      82,
      6.1,
      'J -116:64 78:106 -73:78 B 119:62 -69:55 73:43 -103:78 L 92:51 -84:58 X-43 -108:45 72:88 -95:44 J',
    ],
    [
      'Timber Ridge',
      'forest',
      89,
      5.95,
      'B 78:54 -82:79 66:49 -102:41 90:48 X44 76:91 -71:104 101:40 J -70:43 88:40 -76:90 65:57 L 84:56 -87:49 65:53 -63:66 81:47 B',
    ],
    [
      'Copper Gorge',
      'desert',
      99,
      5.75,
      'B -89:66 71:80 X-42 -82:65 68:46 -64:83 106:50 J 71:59 -70:51 X41 96:60 -61:114 83:87 -98:42 68:48 -88:76 66:55 L',
    ],
    [
      'Glacier Run',
      'alpine',
      96,
      5.6,
      'B 79:56 -68:86 74:56 L -98:48 61:103 -74:76 92:42 X40 81:65 -63:104 74:77 J -87:54 68:85 -65:57 76:45 L -62:86 79:72 -68:52 B',
    ],
    [
      'Last Light',
      'sunset',
      112,
      5.4,
      'J -83:65 64:78 -70:58 X-41 -89:45 62:96 -79:69 68:54 L -77:72 64:67 -59:51 85:73 -77:47 X39 84:55 -62:98 73:62 -63:54 77:39 J 65:59 -60:79 82:54 B',
    ],
  ].map(([name, theme, target, width, layout], index) => {
    const bends = [],
      loops = [],
      ramps = [],
      pads = [],
      flyovers = [],
      ordinary = [];
    let length = 0,
      side = index % 2 ? 1 : -1;
    for (const token of layout.split(' ')) {
      const start = length;
      if (token.startsWith('X')) {
        const radius = Number(token.slice(1)),
          arc = start + 144;
        const exit = arc + 2 * Math.round(Math.abs(radius) * Math.PI * 0.75) + 20;
        const end = exit + 176;
        bends.push({ start: arc, end: exit, radius: ((exit - arc - 20) * Math.sign(radius)) / (Math.PI * 1.5) });
        flyovers.push({ start, arc, exit, end, side: Math.sign(radius) });
        length = end;
      } else if (token === 'L') {
        loops.push({ start: start + 80, end: start + 264, side });
        pads.push({ s: start + 34, x: 0, width: width * 1.7 });
        length += 346;
      } else if (token === 'J') {
        const x = side * Math.min(2.65, width - 3.32);
        ramps.push({ s: start + 84, x, width: 4.2, slope: 0.134 + 0.011 * (index % 3) });
        pads.push({ s: start + 22, x, width: 3.8 });
        length += 236;
      } else if (token === 'B') {
        pads.push({ s: start + 46, x: side * 2.25, width: 4 });
        length += start ? 138 : 158;
      } else {
        const [radius, degrees] = token.split(':').map(Number);
        length += 20 + 2 * Math.round((Math.abs(radius) * degrees * Math.PI) / 360);
        const bend = { start, end: length, radius };
        bends.push(bend);
        ordinary.push(bend);
        continue;
      }
      side = -side;
    }
    const gallery = [2, 4, 6, 7, 8, 9].includes(index) ? ordinary[Math.floor(ordinary.length * 0.64)] : null;
    const coins = [0.18, 0.48, 0.81].map((n) => {
      const b = ordinary[Math.floor(n * ordinary.length)];
      return { s: 2 * Math.round((b.start + b.end) / 4), x: Math.sign(b.radius) * width * 0.41 };
    });
    return { name, theme, target, width, bends, length, index, loops, ramps, pads, gallery, coins, flyovers };
  });

  function smooth(t) {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  }

  function course(track) {
    const points = [];
    let x = 0,
      y = 0,
      z = 0,
      angle = 0;
    for (let s = 0; s <= track.length + 600; s += 2) {
      const bend = track.bends.find((b) => s >= b.start && s < b.end);
      // Ease curvature and banking continuously instead of snapping to a fixed radius.
      const curve = bend ? smooth(Math.min(s - bend.start, bend.end - s) / (bend.ease || 20)) / bend.radius : 0;
      const loop = track.loops.find((l) => s >= l.start && s < l.end);
      const ramp = track.ramps.find((r) => s >= r.s - 24 && s <= r.s + 2);
      const bridge = track.flyovers.find((b) => s >= b.start && s < b.end);
      const pad = track.pads.find((p) => s >= p.s && s < p.s + 14);
      const t = Math.min(1, s / track.length);
      const roll = Math.sin(s / 83 + track.index) * 0.053 + Math.sin(s / 43) * 0.043;
      const grade =
        [
          0.014 * Math.sin(s / 90),
          roll,
          0.027 + roll * 1.43,
          0.017 * Math.sin(s / 79),
          0.127 + roll * 0.77,
          0.012 * Math.sin(s / 51),
          0.121 * Math.cos(t * 6.28) + roll,
          0.112 * Math.sin(t * 7) + roll * 0.8,
          -0.123 + roll * 0.69,
          0.018 * Math.sin(s / 65),
        ][track.index] *
        smooth(s / 70) *
        smooth((track.length - s) / 108);
      let pitch = grade,
        drift = 0;
      if (loop) {
        const phase = (2 * Math.PI * (s - loop.start)) / (loop.end - loop.start);
        pitch = phase - 0.22 * Math.sin(phase);
        // Separate entry and exit laterally so the two decks never intersect.
        drift = loop.side * 0.14 * (1 - Math.cos(pitch));
      } else if (bridge) {
        const climb = (s - bridge.arc) / (bridge.exit - bridge.arc);
        pitch = climb > 0 && climb < 1 ? 0.142 * Math.sin(Math.PI * climb) : 0;
      } else {
        for (const l of track.loops) pitch *= smooth(Math.min(Math.abs(s - l.start), Math.abs(s - l.end)) / 46);
        for (const r of track.ramps) pitch *= smooth(Math.max(r.s - 32 - s, s - r.s - 136) / 44);
        for (const b of track.flyovers) pitch *= smooth(Math.min(Math.abs(s - b.start), Math.abs(s - b.end)) / 34);
      }
      const bank = 0.24 * Math.tanh(curve * 54);

      points.push({ x, y, z, angle, curve, pitch, bank, loop, pad, ramp, bridge, drift });
      const forward = Math.cos(pitch) * Math.sqrt(1 - drift * drift);
      x += 2 * (Math.sin(angle) * forward + Math.cos(angle) * drift);
      z += 2 * (Math.cos(angle) * forward - Math.sin(angle) * drift);
      y += 2 * Math.sin(pitch);
      angle += curve * 2;
    }
    // Blend hill crests where the rolling terrain meets a flat stunt deck.
    const heights = points.map((p) => p.y);
    for (let i = 5; i < points.length - 5; i++) {
      if (points[i].loop || points[i].bridge) continue;
      let height = 0;
      for (let d = -5; d <= 5; d++) height += heights[i + d] * (6 - Math.abs(d));
      points[i].y = height / 36;
    }
    for (let i = 1; i < points.length - 1; i++) {
      if (!points[i].loop) points[i].pitch = Math.atan2(points[i + 1].y - points[i - 1].y, 4);
    }
    return points;
  }

  function start() {
    return {
      s: 0,
      speed: 0,
      lateral: 0,
      offset: 0,
      steer: 0,
      time: 0,
      edge: false,
      braking: false,
      jump: 0,
      vertical: 0,
      boost: 0,
      lastPad: -1,
      riding: null,
      cleared: null,
      landed: 0,
      skid: 0,
      tilt: 0,
      suspension: 0,
      compression: 0,
      impacts: 0,
      contact: 0,
      picked: 0,
      notice: '',
      noticeTime: 0,
    };
  }

  function notify(state, message) {
    state.notice = message;
    state.noticeTime = 1.25;
  }

  function land(state) {
    state.compression = Math.min(3, Math.abs(state.vertical) * 0.36);
    state.jump = 0;
    state.vertical = 0;
    state.landed++;
  }

  function step(state, track, points, car, input, dt) {
    state.noticeTime = Math.max(0, state.noticeTime - dt);
    state.compression -= (270 * state.suspension + 22 * state.compression) * dt;
    state.suspension += state.compression * dt;
    const pointIndex = Math.floor(state.s / 2);
    const road = points[pointIndex];
    const limit = car.speed / 3.6;
    const steer = Number(input.right) - Number(input.left);
    state.steer += (steer - state.steer) * (1 - Math.exp(-14 * dt));
    state.braking = input.brake;
    state.edge = Math.abs(state.offset) > track.width - 0.72;
    const pad = road.pad;
    if (pad && pad.s !== state.lastPad && Math.abs(state.offset - pad.x) < pad.width / 2 && !state.jump) {
      state.lastPad = pad.s;
      state.boost = 1.35;
      state.speed += 6;
    }
    const ramp = road.ramp;
    // The nose can mount only the low edge. Track how straight the car
    // stayed for the whole climb, including steering just before the lip.
    if (
      ramp &&
      state.s < ramp.s - 22 &&
      !state.jump &&
      !state.riding &&
      Math.abs(state.offset - ramp.x) < ramp.width / 2 + 0.34
    ) {
      state.riding = ramp;
      state.line = 1;
    }
    let tiltTarget = 0;
    if (state.riding) {
      const r = state.riding;
      const u = Math.min(1, (state.s - r.s + 24) / 24);
      const across = Math.abs(state.lateral) / Math.max(1, state.speed);
      const outside = Math.abs(state.offset - r.x) - r.width * 0.5;
      state.line = Math.min(state.line, 1 - smooth((across - 0.04) / 0.16), 1 - smooth((outside + 0.58) / 1.05));
      state.jump = r.slope * 12 * u * u;
      tiltTarget = r.slope * u;
      const slipped = outside > 1.14;
      if (state.s >= r.s || slipped) {
        if (!slipped) state.cleared = r;
        state.riding = null;
        state.vertical = slipped ? 0 : state.speed * r.slope * (0.08 + 0.92 * state.line);
        state.speed *= 0.84 + 0.16 * state.line;
      }
    } else if (state.jump > 0) {
      state.jump += state.vertical * dt - 4.905 * dt * dt;
      state.vertical -= 9.81 * dt;
      tiltTarget = Math.atan2(state.vertical, state.speed) * 0.74;
      if (state.jump <= 0) land(state);
    }
    state.tilt += (tiltTarget - state.tilt) * (1 - Math.exp(-12 * dt));
    const airborne = state.jump > 0 && !state.riding;
    state.boost = Math.max(0, state.boost - dt);
    const grip = car.grip * (state.edge ? 0.77 : 1);
    const throttle = (input.gas ? car.acceleration : 0) + (state.boost ? 9 : 0);
    const drive = airborne ? 0 : input.brake ? -grip * 1.24 : throttle;
    const drag = (car.acceleration - 0.35) * (state.speed / limit) ** 2;
    const rolling = state.edge ? 1.8 + state.speed * 0.19 : 0.35;
    const gravity = airborne ? 0 : 9.81 * Math.sin(road.pitch);
    // Magnetic rails keep slow cars attached through the inverted section.
    state.speed = Math.max(road.loop ? 24 : 0, state.speed + (drive - drag - rolling - gravity) * dt);
    const demand = road.curve * state.speed ** 2;
    // Speed-sensitive rack and downforce. Full lock holds a ~79 m
    // radius at 180 km/h in a stock car. Tight exits still reward braking.
    const available = grip * (1.68 + 0.00055 * state.speed ** 2) * (input.brake ? 0.92 : 1);
    const correction = state.steer * available - state.lateral * 3.45;
    const force = Math.max(-available, Math.min(available, correction + 9.81 * Math.sin(road.bank)));
    state.skid = airborne ? 0 : (Math.abs(force) / available) * Math.min(1, state.speed / 30);
    if (!airborne) state.lateral += (force - demand) * dt;
    state.lateral = Math.max(-state.speed * 0.45, Math.min(state.speed * 0.45, state.lateral));
    state.offset += state.lateral * dt;
    // Swept side contact for the car footprint. Resolve sideways without
    // turning a glancing blow into a launch or tunnelling through the deck.
    if (
      ramp &&
      state.cleared !== ramp &&
      !state.riding &&
      state.s >= ramp.s - 22 &&
      state.s < ramp.s + 2.3 &&
      !airborne
    ) {
      const side = Math.sign(state.offset - ramp.x) || 1;
      const yaw = Math.abs(state.steer * 0.065 + state.lateral / Math.max(state.speed, 20));
      const clearance = ramp.width / 2 + 1.12 + Math.min(0.7, yaw * 2.23);
      if (Math.abs(state.offset - ramp.x) < clearance) {
        state.offset = ramp.x + side * clearance;
        if (state.lateral * side < 0) {
          state.speed = Math.max(0, state.speed - Math.abs(state.lateral) * 0.36);
          state.lateral *= -0.14;
          state.skid = 1;
        }
      }
    }
    const wall = track.width + 0.65;
    if (Math.abs(state.offset) < wall - 0.48) state.contact = 0;
    if (Math.abs(state.offset) > wall) {
      const side = Math.sign(state.offset);
      if (state.contact !== side) {
        state.contact = side;
        state.impacts++;
        state.time += impactPenalty;
        notify(state, 'Wall +' + impactPenalty.toFixed(1) + ' s');
      }
      state.offset = Math.sign(state.offset) * wall;
      if (Math.abs(state.lateral) > 0.5) state.speed *= 0.74;
      state.lateral *= -0.28;
    }
    track.coins.forEach((coin, i) => {
      if (
        !(state.picked & (1 << i)) &&
        Math.abs(state.s - coin.s) < 1.4 &&
        Math.abs(state.offset - coin.x) < 1.45 &&
        state.jump < 1.8
      ) {
        state.picked |= 1 << i;
        notify(state, '+' + coinValue + ' coins');
      }
    });
    const advance = Math.sqrt(Math.max(0, state.speed ** 2 - state.lateral ** 2)) * dt;
    if (state.riding) {
      // Match the quadratic deck at the new position, including its pitch.
      const r = state.riding,
        u = Math.min(1, (state.s + advance - r.s + 24) / 24);
      state.jump = 0.03 + r.slope * 12 * u * u;
      state.tilt = Math.atan(r.slope * u);
    }
    state.time += dt * (advance ? Math.min(1, (track.length - state.s) / advance) : 1);
    state.s = Math.min(track.length, state.s + advance);
  }

  function cornerSpeed(radius, car) {
    const r = Math.abs(radius) * car.grip;
    return Math.min(car.speed / 3.6, Math.sqrt((1.65 * r) / Math.max(0.12, 1 - 0.00055 * r)));
  }
  function reward(track, time) {
    return Math.max(3, Math.round((32 + track.index * 5) * (track.target / time) ** 3));
  }
  return { cornerSpeed, cars, tracks, course, start, step, reward, impactPenalty, coinValue };
})();
