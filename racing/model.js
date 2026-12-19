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
  const impactPenalty=1.5;
  const coinValue=4;
  const tracks = [
    ['Azure Coast','coast', 54, 8.4, [240,225, 180,0, 260,-240, 200,0, 220,-205, 230,290]],
    ['Pine Valley','forest', 81, 8, [180,-230, 160,0, 210,205, 250,280, 160,0, 210,-215, 260,0, 180,-260]],
    ['Red Canyon','desert', 96, 7.7, [230,230, 220,-205, 200,0, 190,-175, 200,195, 230,0, 220,200, 180,-180, 210,0]],
    ['Cape Sunset','sunset', 118, 7.5, [180,-165, 150,0, 230,180, 180,210, 200,-180, 250,0, 180,-150, 170,155, 180,0, 240,250]],
    ['Alpine Pass','alpine', 111, 7.2, [200,170, 160,-140, 150,0, 190,-155, 220,165, 280,0, 180,135, 190,-145, 180,0, 220,-210, 200,175]],
    ['Palm Circuit','coast', 109, 7, [190,-140, 160,135, 200,0, 250,180, 140,-110, 180,-175, 300,0, 180,140, 140,-110, 240,0, 180,125, 180,-160]],
    ['Timber Ridge','forest', 121, 6.8, [190,145, 180,0, 170,-105, 200,155, 160,-135, 190,0, 160,-105, 200,155, 170,115, 200,0, 160,-125, 190,-135, 160,110]],
    ['Copper Gorge','desert', 140, 6.6, [160,-110, 130,95, 180,0, 180,130, 200,-145, 160,0, 170,-105, 160,115, 210,160, 180,-110, 150,0, 190,-120, 140,110, 190,0]],
    ['Glacier Run','alpine', 129, 6.4, [150,100, 210,0, 150,-90, 190,135, 160,-125, 150,95, 180,0, 180,-115, 180,-135, 140,95, 160,0, 140,90, 180,-110, 190,0, 150,110]],
    ['Last Light','sunset', 151, 6.2, [160,-100, 160,105, 120,-85, 200,0, 150,90, 170,-115, 160,-105, 160,0, 150,90, 150,-90, 180,130, 190,0, 170,-100, 140,90, 140,-85, 170,110]]
  ].map(([name, theme, target, width, layout], index) => {
    let length = 0;
    const bends = [], loops = [], ramps = [], pads = [];
    const flyovers=[], bypasses=[];
    let straight = 0;
    function flyover(side) {
      // A rising 270-degree exit ramp crosses above its own approach.
      const start=length;
      const arc=start+160, exit=arc+280;
      const bend={start:arc,end:exit,radius:side*260/(1.5*Math.PI)};
      bends.push(bend);
      flyovers.push({start,arc,exit,end:exit+184,side});
      length=exit+184;
    }
    function bypass(side) {
      const start=length;
      const takeoff=start+244, turn=takeoff+64, landing=turn+240+12;
      // Two half bends flank the return arc. Matching the integrated
      // heading at either end keeps the landing straight on the launch axis.
      bends.push({start:turn,end:turn+60,radius:side*80,ease:20});
      bends.push({start:turn+60,end:turn+180,radius:-side*96,ease:24});
      bends.push({start:turn+180,end:turn+240,radius:side*80,ease:20});
      const ramp={s:takeoff,x:-side*(width*.86+4.6),width:2.85,slope:.22,landing};
      ramps.push(ramp);
      bypasses.push({start,turn,landing,end:landing+80,ramp,side:-side});
      length=landing+80;
    }
    function straightaway(metres) {
      const type = features[index][straight] || 'B';
      const side = (straight + index) % 2 ? -1 : 1;
      if (straight===1 && [1,3,5,7,9].includes(index)) {
        bypass(index%4===1 ? side : -side);
        straight++;
        return;
      }
      const start = length;
      if (type === 'L') {
        metres = 364;
        loops.push({start:start+90, end:start+274, side});
        pads.push({s:start+42, x:0, width:width*1.7});
      } else if (type === 'J') {
        metres = Math.max(metres,206);
        ramps.push({s:start+74,x:side*2.65,width:3.9,slope:0.14 + (index%3)*0.018});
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
    if ([2,3,4,6,7,8,9].includes(index)) flyover([3,4,8].includes(index) ? -1 : 1);
    straightaway(190);
    const ordinary=bends.filter(b=>Math.abs(b.radius)>80 && !b.ease);
    const gallery=[2,4,6,7,8,9].includes(index) ? ordinary[Math.floor(ordinary.length*.64)] : null;
    const coins=[.18,.48,.81].map((fraction,i)=>{
      const bend=ordinary[Math.floor(ordinary.length*fraction)];
      return {s:Math.round((bend.start+bend.end)/4)*2,x:Math.sign(bend.radius)*width*.41};
    });
    return {name,theme,target,width:width*.86,bends,length,index,loops,ramps,pads,gallery,coins,flyovers,bypasses};
  });

  function smooth(t) {
    const u=Math.max(0,Math.min(1,t));
    return u*u*(3-2*u);
  }

  function grassWidth(bypass,s) {
    if(!bypass) return 0;
    const d=s-bypass.ramp.s;
    return 8*smooth((d+142)/28)*smooth((64-d)/36);
  }

  function course(track) {
    const points = [];
    let x=0, y=0, z=0, angle=0;
    for (let s=0;s<=track.length+600;s+=2) {
      const bend=track.bends.find(b=>s>=b.start && s<b.end);
      // Ease curvature and banking continuously instead of snapping to a fixed radius.
      const curve=bend ? smooth(Math.min(s-bend.start,bend.end-s)/(bend.ease||20))/bend.radius : 0;
      const loop=track.loops.find(l=>s>=l.start && s<l.end);
      const ramp=track.ramps.find(r=>s>=r.s-24 && s<=r.s);
      const bridge=track.flyovers.find(b=>s>=b.start && s<b.end);
      const bypass=track.bypasses.find(b=>s>=b.start && s<b.end);
      const pad=track.pads.find(p=>s>=p.s && s<p.s+14);
      const grade=.058*Math.sin(s/82+track.index)+.045*Math.sin(s/42);
      let pitch=grade, drift=0;
      if(loop) {
        const phase=2*Math.PI*(s-loop.start)/(loop.end-loop.start);
        pitch=phase-.22*Math.sin(phase);
        // Separate entry and exit laterally so the two decks never intersect.
        drift=loop.side*.14*(1-Math.cos(pitch));
      } else if(bridge) {
        const climb=Math.max(0,Math.min(1,(s-bridge.arc)/280));
        const descent=Math.max(0,Math.min(1,(s-bridge.exit-82)/102));
        pitch=.109*Math.sin(Math.PI*climb)-.18*Math.sin(Math.PI*descent);
      } else if(bypass || track.ramps.some(r=>!r.landing && s>=r.s-30 && s<r.s+126)) {
        pitch=0;
      } else {
        for(const l of track.loops) pitch*=Math.min(1,Math.abs(s-l.start)/42,Math.abs(s-l.end)/42);
      }
      const bank=.24*Math.tanh(curve*54);
      const grass=grassWidth(bypass,s);
      points.push({x,y,z,angle,curve,pitch,bank,loop,pad,ramp,bridge,bypass,drift,grass});
      const forward=Math.cos(pitch)*Math.sqrt(1-drift*drift);
      x+=2*(Math.sin(angle)*forward+Math.cos(angle)*drift);
      z+=2*(Math.cos(angle)*forward-Math.sin(angle)*drift);
      y+=2*Math.sin(pitch);
      angle+=curve*2;
    }
    // Blend hill crests where the rolling terrain meets a flat stunt deck.
    const heights=points.map(p=>p.y);
    for(let i=5;i<points.length-5;i++) {
      if(points[i].loop || points[i].bypass || points[i].bridge) continue;
      let height=0;
      for(let d=-5;d<=5;d++)height+=heights[i+d]*(6-Math.abs(d));
      points[i].y=height/36;
    }
    for(let i=1;i<points.length-1;i++) {
      if(!points[i].loop) points[i].pitch=Math.atan2(points[i+1].y-points[i-1].y,4);
    }
    for(const {ramp,landing} of track.bypasses) {
      const a=points[ramp.s/2], b=points[landing/2];
      a.chord=Math.hypot(b.x-a.x,b.z-a.z);
    }
    return points;
  }

  function start() {
    return {s:0,speed:0,lateral:0,offset:0,steer:0,time:0,edge:false,braking:false,
      jump:0,vertical:0,boost:0,lastPad:-1,lastLaunch:-1,riding:null,flight:null,
      tilt:0,suspension:0,compression:0,impacts:0,contact:0,picked:0,notice:'',noticeTime:0};
  }

  function notify(state,message) {
    state.notice=message;
    state.noticeTime=1.25;
  }

  function land(state) {
    state.compression=Math.min(3,Math.abs(state.vertical)*.36);
    state.jump=0;
    state.vertical=0;
    state.flight=null;
  }

  function step(state, track, points, car, input, dt) {
    state.noticeTime=Math.max(0,state.noticeTime-dt);
    state.compression-=(270*state.suspension+22*state.compression)*dt;
    state.suspension+=state.compression*dt;
    if(state.flight) {
      const flight=state.flight;
      flight.elapsed=Math.min(flight.duration,flight.elapsed+dt);
      const progress=flight.elapsed/flight.duration;
      state.s=flight.start+(flight.end-flight.start)*progress;
      state.offset=flight.offset*(1-smooth(progress));
      state.vertical=flight.lift-9.81*flight.elapsed;
      state.jump=(1-progress)*(flight.height+4.905*flight.duration*flight.elapsed);
      state.tilt+= (Math.atan2(state.vertical,state.speed)*.68-state.tilt)*(1-Math.exp(-10*dt));
      state.time+=dt;
      if(progress>=1) {
        land(state);
        notify(state,'Shortcut landed');
      }
      return;
    }
    const pointIndex = Math.floor(state.s/2);
    const road = points[pointIndex];
    const limit = car.speed/3.6;
    const steer = Number(input.right)-Number(input.left);
    state.steer += (steer-state.steer)*(1-Math.exp(-11*dt));
    state.braking = input.brake;
    const onGrass=road.grass>0 && state.offset*road.bypass.side>track.width;
    state.grass=onGrass;
    state.edge = !onGrass && Math.abs(state.offset)>track.width-.72;
    const pad = road.pad;
    if (pad && pad.s!==state.lastPad && Math.abs(state.offset-pad.x)<pad.width/2 && !state.jump) {
      state.lastPad=pad.s;
      state.boost=1.35;
      state.speed+=6;
    }
    const ramp=road.ramp;
    if (ramp && state.lastLaunch!==ramp.s && state.s<ramp.s-21) {
      state.lastLaunch=ramp.s;
      if(Math.abs(state.offset-ramp.x)<ramp.width*.5) state.riding=ramp;
    }
    if(state.riding && Math.abs(state.offset-state.riding.x)>state.riding.width/2+.35) {
      state.riding=null;
      state.vertical=0;
    }
    let tiltTarget=0;
    if(state.riding) {
      const r=state.riding;
      const u=Math.min(1,(state.s-r.s+24)/24);
      state.jump=r.slope*12*u*u;
      tiltTarget=r.slope*u;
      if(state.s>=r.s) {
        state.riding=null;
        // A clean takeoff follows the chord over the chicane. Solve for
        // vertical launch speed so the ballistic arc meets the landing deck.
        if(r.landing && state.speed*3.6>=140 && Math.abs(state.offset-r.x)<.62 && Math.abs(state.lateral)<1.0) {
          // A clean lip gives a small launch impulse after the grass drag.
          state.speed+=5;
          const duration=road.chord/state.speed;
          const lift=4.905*duration-state.jump/duration;
          state.grass=false;
          state.flight={offset:state.offset,start:r.s,end:r.landing,duration,lift,height:state.jump,elapsed:0};
          state.steer=state.lateral=0;
          state.boost=0;
          return;
        }
        if(r.landing) {
          state.speed*=.62;
          notify(state,'Shortcut missed');
        }
        state.vertical=r.landing?0:state.speed*r.slope;
      }
    } else if(state.jump>0) {
      state.jump+=state.vertical*dt-4.905*dt*dt;
      state.vertical-=9.81*dt;
      tiltTarget=Math.atan2(state.vertical,state.speed)*.74;
      if(state.jump<=0) land(state);
    }
    state.tilt+=(tiltTarget-state.tilt)*(1-Math.exp(-12*dt));
    const airborne=state.jump>0 && !state.riding;
    state.boost=Math.max(0,state.boost-dt);
    const grip=car.grip*(onGrass ? .72 : state.edge ? .64 : 1);
    const throttle=(input.gas ? car.acceleration : 0)+(state.boost ? 9 : 0);
    const drive=airborne ? 0 : input.brake ? -grip*1.24 : throttle;
    const drag=(car.acceleration-.35)*(state.speed/limit)**2;
    const rolling=onGrass && !state.riding ? 1.4+state.speed*.145 :
      state.edge ? 1.8+state.speed*.19 : .35;
    const gravity=airborne ? 0 : 9.81*Math.sin(road.pitch);
    // Magnetic rails keep slow cars attached through the inverted section.
    state.speed=Math.max(road.loop?24:0,state.speed+(drive-drag-rolling-gravity)*dt);
    const demand=road.curve*state.speed**2;
    const available=grip*1.085*(input.brake ? .82 : 1);
    const correction=state.steer*grip*1.53-state.lateral*1.65;
    const force=Math.max(-available,Math.min(available,correction+9.81*Math.sin(road.bank)));
    if(!airborne) state.lateral+=(force-demand)*dt;
    state.lateral=Math.max(-state.speed*.45,Math.min(state.speed*.45,state.lateral));
    state.offset+=state.lateral*dt;
    const verge=road.bypass && state.offset*road.bypass.side>0 ? road.grass : 0;
    const wall=track.width+.65+verge;
    if(Math.abs(state.offset)<wall-.48) state.contact=0;
    if(Math.abs(state.offset)>wall) {
      const side=Math.sign(state.offset);
      if(state.contact!==side) {
        state.contact=side;
        state.impacts++;
        state.time+=impactPenalty;
        notify(state,'Wall +'+impactPenalty.toFixed(1)+' s');
      }
      state.offset=Math.sign(state.offset)*wall;
      if(Math.abs(state.lateral)>.5) state.speed*=.74;
      state.lateral*=-.28;
    }
    track.coins.forEach((coin,i)=>{
      if(!(state.picked & (1<<i)) && Math.abs(state.s-coin.s)<1.4 && Math.abs(state.offset-coin.x)<1.45 && state.jump<1.8) {
        state.picked|=1<<i;
        notify(state,'+'+coinValue+' coins');
      }
    });
    const advance=Math.sqrt(Math.max(0,state.speed**2-state.lateral**2))*dt;
    state.time+=dt*(advance?Math.min(1,(track.length-state.s)/advance):1);
    state.s=Math.min(track.length,state.s+advance);
  }

  function reward(track, time) {
    return Math.max(3, Math.round((32 + track.index * 5) * (track.target / time) ** 3));
  }
  return {cars, tracks, course, start, step, reward, impactPenalty, coinValue};
})();
