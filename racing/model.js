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
  // Straight sections, in driving order. L inserts a full vertical loop,
  // J launches from a jump, S is a short slalom and B is a boost straight.
  const features = [
    'BJBJ', 'BJSBJ', 'BSLJB', 'JSBLJ', 'BSJLB', 'JLSBJ',
    'BSLJJ', 'JLSSL', 'BLJSJ', 'JLSLJ'
  ];
  const tracks = [
    ['Azure Coast','coast', 55, 8.4, [240,225, 180,0, 260,-240, 200,0, 220,-205, 230,290]],
    ['Pine Valley','forest', 65, 8, [180,-230, 160,0, 210,205, 250,280, 160,0, 210,-215, 260,0, 180,-260]],
    ['Red Canyon','desert', 74, 7.7, [230,230, 220,-205, 200,0, 190,-175, 200,195, 230,0, 220,200, 180,-180, 210,0]],
    ['Cape Sunset','sunset', 82, 7.5, [180,-165, 150,0, 230,180, 180,210, 200,-180, 250,0, 180,-150, 170,155, 180,0, 240,250]],
    ['Alpine Pass','alpine', 88, 7.2, [200,170, 160,-140, 150,0, 190,-155, 220,165, 280,0, 180,135, 190,-145, 180,0, 220,-210, 200,175]],
    ['Palm Circuit','coast', 95, 7, [190,-140, 160,135, 200,0, 250,180, 140,-110, 180,-175, 300,0, 180,140, 140,-110, 240,0, 180,125, 180,-160]],
    ['Timber Ridge','forest', 99, 6.8, [190,145, 180,0, 170,-105, 200,155, 160,-135, 190,0, 160,-105, 200,155, 170,115, 200,0, 160,-125, 190,-135, 160,110]],
    ['Copper Gorge','desert', 108, 6.6, [160,-110, 130,95, 180,0, 180,130, 200,-145, 160,0, 170,-105, 160,115, 210,160, 180,-110, 150,0, 190,-120, 140,110, 190,0]],
    ['Glacier Run','alpine', 106, 6.4, [150,100, 210,0, 150,-90, 190,135, 160,-125, 150,95, 180,0, 180,-115, 180,-135, 140,95, 160,0, 140,90, 180,-110, 190,0, 150,110]],
    ['Last Light','sunset', 116, 6.2, [160,-100, 160,105, 120,-85, 200,0, 150,90, 170,-115, 160,-105, 160,0, 150,90, 150,-90, 180,130, 190,0, 170,-100, 140,90, 140,-85, 170,110]]
  ].map(([name, theme, target, width, layout], index) => {
    let length = 0;
    const bends = [], loops = [], ramps = [], pads = [];
    let straight = 0;
    function straightaway(metres) {
      const type = features[index][straight] || 'B';
      const side = (straight + index) % 2 ? -1 : 1;
      const start = length;
      if (type === 'L') {
        metres = 364;
        loops.push({start:start+90, end:start+274, side});
        pads.push({s:start+42, x:0, width:width*1.7});
      } else if (type === 'J') {
        metres = Math.max(metres,206);
        ramps.push({s:start+74, slope:0.14 + (index%3)*0.018});
        pads.push({s:start+22, x:side*2.4, width:3.8});
      } else if (type === 'S') {
        metres = Math.max(216,metres);
        const radius = side*(132-4*index);
        for(let j=0;j<3;j++) {
          bends.push({start:start+j*72,end:start+(j+1)*72,radius:j===1?-radius:radius});
        }
      } else {
        pads.push({s:start+56,x:side*2.5,width:3.8});
      }
      straight++;
      length += metres;
    }
    straightaway(180);
    for (let i=0;i<layout.length;i+=2) {
      if (!layout[i+1]) {
        straightaway(layout[i]);
      } else {
        const radius = Math.sign(layout[i+1])*Math.max(83,Math.abs(layout[i+1])*.84);
        bends.push({start:length,end:length+layout[i],radius});
        length+=layout[i];
      }
    }
    straightaway(190);
    const gallery=[2,4,6,7,8,9].includes(index) ? bends[Math.floor(bends.length*.64)] : null;
    return {name,theme,target,width:width*.86,bends,length,index,loops,ramps,pads,gallery};
  });

  function course(track) {
    const points = [];
    let x=0, y=0, z=0, angle=0;
    for (let s=0;s<=track.length+600;s+=2) {
      const bend=track.bends.find(b=>s>=b.start && s<b.end);
      const curve=bend ? Math.min(1,(s-bend.start)/20,(bend.end-s)/20)/bend.radius : 0;
      const loop=track.loops.find(l=>s>=l.start && s<l.end);
      const ramp=track.ramps.find(r=>s>=r.s-24 && s<r.s+120);
      const pad=track.pads.find(p=>s>=p.s && s<p.s+14);
      const grade=.058*Math.sin(s/82+track.index)+.045*Math.sin(s/42);
      let pitch=grade, drift=0;
      if(loop) {
        pitch=2*Math.PI*(s+1-loop.start)/(loop.end-loop.start);
        // Separate entry and exit laterally so the two decks never intersect.
        drift=loop.side*.14*(1-Math.cos(pitch));
      } else if(ramp) {
        pitch=s<ramp.s ? ramp.slope*(1+(s-ramp.s)/24) : 0;
      } else {
        for(const l of track.loops) pitch*=Math.min(1,Math.abs(s-l.start)/42,Math.abs(s-l.end)/42);
      }
      const bank=curve*13;
      points.push({x,y,z,angle,curve,pitch,bank,loop,pad,launch:s===ramp?.s?ramp.slope:0});
      const forward=Math.cos(pitch)*Math.sqrt(1-drift*drift);
      x+=2*(Math.sin(angle)*forward+Math.cos(angle)*drift);
      z+=2*(Math.cos(angle)*forward-Math.sin(angle)*drift);
      y+=2*Math.sin(pitch);
      angle+=curve*2;
    }
    return points;
  }

  function start() {
    return {s:0,speed:0,lateral:0,offset:0,steer:0,time:0,edge:false,braking:false,
      jump:0,vertical:0,boost:0,lastPad:-1,lastLaunch:-1};
  }

  function step(state, track, points, car, input, dt) {
    const pointIndex = Math.floor(state.s/2);
    const road = points[pointIndex];
    const limit = car.speed/3.6;
    const steer = Number(input.right)-Number(input.left);
    state.steer += (steer-state.steer)*(1-Math.exp(-11*dt));
    state.braking = input.brake;
    state.edge = Math.abs(state.offset)>track.width-.72;
    const pad = road.pad;
    if (pad && pad.s!==state.lastPad && Math.abs(state.offset-pad.x)<pad.width/2 && !state.jump) {
      state.lastPad=pad.s;
      state.boost=1.35;
      state.speed+=6;
    }
    if (road.launch && state.lastLaunch!==pointIndex) {
      state.lastLaunch=pointIndex;
      state.vertical=state.speed*road.launch;
    }
    state.jump=Math.max(0,state.jump+state.vertical*dt-4.905*dt*dt);
    state.vertical=state.jump ? state.vertical-9.81*dt : 0;
    state.boost=Math.max(0,state.boost-dt);
    const grip=car.grip*(state.edge?.64:1);
    const throttle=(input.gas ? car.acceleration : 0)+(state.boost ? 9 : 0);
    const drive=state.jump ? 0 : input.brake ? -grip*1.24 : throttle;
    const drag=(car.acceleration-.35)*(state.speed/limit)**2;
    const rolling=state.edge ? 1.8+state.speed*.19 : .35;
    const gravity=state.jump ? 0 : 9.81*Math.sin(road.pitch);
    // Magnetic rails keep slow cars attached through the inverted section.
    state.speed=Math.max(road.loop?24:0,state.speed+(drive-drag-rolling-gravity)*dt);
    const demand=road.curve*state.speed**2;
    const available=grip*(input.brake?.82:1);
    const correction=state.steer*grip*1.45-state.lateral*1.65;
    const force=Math.max(-available,Math.min(available,correction+9.81*Math.sin(road.bank)));
    if(!state.jump) state.lateral+=(force-demand)*dt;
    state.lateral=Math.max(-state.speed*.45,Math.min(state.speed*.45,state.lateral));
    state.offset+=state.lateral*dt;
    const wall=track.width+.65;
    if(Math.abs(state.offset)>wall) {
      state.offset=Math.sign(state.offset)*wall;
      if(Math.abs(state.lateral)>.5) state.speed*=.74;
      state.lateral*=-.28;
    }
    const advance=Math.sqrt(Math.max(0,state.speed**2-state.lateral**2))*dt;
    state.time+=dt*(advance?Math.min(1,(track.length-state.s)/advance):1);
    state.s=Math.min(track.length,state.s+advance);
  }

  function reward(track, time) {
    return Math.max(5, Math.round((85 + track.index * 12) * (track.target / time) ** 3));
  }
  return {cars, tracks, course, start, step, reward};
})();
