// Distances are in metres, times in seconds. A signed radius sets the bend direction.
const Rally = (() => {
  const cars = [
    {name:'Vela GT', color:'#fa392c', speed:180, acceleration:7.3, grip:10.4, price:0},
    {name:'Ion RS', color:'#23bbf1', speed:180, acceleration:7.3, grip:10.4, price:0},
    {name:'Corsa S', color:'#ffbc16', speed:191, acceleration:7.8, grip:10.9, price:320},
    {name:'Kestrel R', color:'#66e5c5', speed:202, acceleration:8.4, grip:11.5, price:750},
    {name:'Astra V12', color:'#a583ff', speed:215, acceleration:9.1, grip:12.1, price:1400}
  ];
  // Each pair is a section length and radius. The first and last straights
  // give every run a clear start and finish.
  const tracks = [
    ['Azure Coast','coast', 51, 8.4, [240,225, 180,0, 260,-240, 200,0, 220,-205, 230,290]],
    ['Pine Valley','forest', 57, 8, [180,-230, 160,0, 210,205, 250,280, 160,0, 210,-215, 260,0, 180,-260]],
    ['Red Canyon','desert', 66, 7.7, [230,230, 220,-205, 200,0, 190,-175, 200,195, 230,0, 220,200, 180,-180, 210,0]],
    ['Cape Sunset','sunset', 67, 7.5, [180,-165, 150,0, 230,180, 180,210, 200,-180, 250,0, 180,-150, 170,155, 180,0, 240,250]],
    ['Alpine Pass','alpine', 75, 7.2, [200,170, 160,-140, 150,0, 190,-155, 220,165, 280,0, 180,135, 190,-145, 180,0, 220,-210, 200,175]],
    ['Palm Circuit','coast', 81, 7, [190,-140, 160,135, 200,0, 250,180, 140,-110, 180,-175, 300,0, 180,140, 140,-110, 240,0, 180,125, 180,-160]],
    ['Timber Ridge','forest', 83, 6.8, [190,145, 180,0, 170,-105, 200,155, 160,-135, 190,0, 160,-105, 200,155, 170,115, 200,0, 160,-125, 190,-135, 160,110]],
    ['Copper Gorge','desert', 85, 6.6, [160,-110, 130,95, 180,0, 180,130, 200,-145, 160,0, 170,-105, 160,115, 210,160, 180,-110, 150,0, 190,-120, 140,110, 190,0]],
    ['Glacier Run','alpine', 90, 6.4, [150,100, 210,0, 150,-90, 190,135, 160,-125, 150,95, 180,0, 180,-115, 180,-135, 140,95, 160,0, 140,90, 180,-110, 190,0, 150,110]],
    ['Last Light','sunset', 94, 6.2, [160,-100, 160,105, 120,-85, 200,0, 150,90, 170,-115, 160,-105, 160,0, 150,90, 150,-90, 180,130, 190,0, 170,-100, 140,90, 140,-85, 170,110]]
  ].map(([name, theme, target, width, layout], index) => {
    let length = 180;
    const bends = [];
    for (let i = 0; i < layout.length; i += 2) {
      const end = length + layout[i];
      if (layout[i+1]) bends.push({start:length, end, radius:layout[i+1]});
      length = end;
    }
    return {name, theme, target, width, bends, length:length + 180, index};
  });

  function curvature(bend, distance) {
    if (!bend || distance <= bend.start || distance >= bend.end) return 0;
    return Math.min(1, (distance-bend.start)/32, (bend.end-distance)/32) / bend.radius;
  }

  function course(track) {
    const points = [];
    let x = 0, z = 0, angle = 0;
    for (let s = 0; s <= track.length + 400; s += 2) {
      const bend = track.bends.find(b => s >= b.start && s < b.end);
      const curve = curvature(bend, s);
      const y = (3 + track.index * 0.5) * Math.sin(s / 115) + 1.6 * Math.sin(s / 63);
      points.push({x, z, y, angle, curve});
      angle += curve * 2;
      x += Math.sin(angle) * 2;
      z += Math.cos(angle) * 2;
    }
    return points;
  }

  function start() {
    return {s:0, speed:0, lateral:0, offset:0, steer:0, time:0, edge:false, braking:false};
  }

  function step(state, track, points, car, input, dt) {
    const pointIndex = Math.floor(state.s / 2);
    const road = points[pointIndex];
    const slope = (points[pointIndex+1].y - road.y) / 2;
    const limit = car.speed / 3.6;
    const steer = Number(input.right) - Number(input.left);
    state.steer += (steer - state.steer) * (1 - Math.exp(-10 * dt));
    state.braking = input.brake;
    state.edge = Math.abs(state.offset) > track.width - 0.65;
    const grip = car.grip * (state.edge ? 0.57 : 1);
    const throttle = input.gas ? car.acceleration : 0;
    const drag = (car.acceleration - 0.35) * (state.speed / limit) ** 2;
    const rolling = state.edge ? 2 + state.speed * 0.24 : 0.35;
    const drive = input.brake ? -grip : throttle;
    state.speed = Math.max(0, state.speed + (drive - drag - rolling - 9.81*slope) * dt);

    // Steering assist follows the road heading. Tyre grip limits how much
    // lateral acceleration is available to hold the turn and change lanes.
    const demand = road.curve * state.speed ** 2;
    const available = grip * (input.brake ? 0.8 : 1);
    const correction = state.steer * grip * 1.4 - state.lateral * 2.2;
    const force = Math.max(-available, Math.min(available, demand * 0.55 + correction));
    state.lateral += (force - demand) * dt;
    state.lateral = Math.max(-state.speed*0.45, Math.min(state.speed*0.45, state.lateral));
    state.offset += state.lateral * dt;
    if (Math.abs(state.offset) > track.width + 1.6) {
      state.offset = Math.sign(state.offset) * (track.width + 1.6);
      if (Math.abs(state.lateral) > 0.5) state.speed *= 0.72;
      state.lateral *= -0.32;
    }
    const advance = Math.sqrt(Math.max(0, state.speed ** 2 - state.lateral ** 2)) * dt;
    state.time += dt * (advance ? Math.min(1, (track.length - state.s) / advance) : 1);
    state.s = Math.min(track.length, state.s + advance);
  }

  function reward(track, time) {
    return Math.max(5, Math.round((85 + track.index * 12) * (track.target / time) ** 3));
  }
  return {cars, tracks, course, start, step, reward};
})();
