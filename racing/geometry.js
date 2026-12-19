// Road, scenery and car meshes share one interleaved vertex format.
// Local axes are right, up and forward. Banking and pitch rotate all three.
const Geometry = (() => {
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function unit(a) {
    const length=Math.hypot(...a)||1;
    return a.map(v=>v/length);
  }
  function move(p,axis,d) {
    return p.map((x,i)=>x+d*axis[i]);
  }
  function frame(p) {
    const {sin,cos}=Math;
    const a=p.angle, b=p.bank, t=p.pitch;
    const tangent=[sin(a)*cos(t),sin(t),cos(a)*cos(t)];
    const horizontal=[cos(a),0,-sin(a)];
    const vertical=cross(tangent,horizontal);
    // The loop is a helix. Rotate the local axes into the true direction
    // of travel, including the displacement between entry and exit.
    const drift=p.drift||0;
    const along=Math.sqrt(1-drift*drift);
    const forward=tangent.map((v,i)=>v*along+horizontal[i]*drift);
    const right=horizontal.map((x,i)=>(x*along-tangent[i]*drift)*cos(b)-vertical[i]*sin(b));
    return {origin:[p.x,p.y,p.z],right,up:cross(forward,right),forward};
  }
  function at(f,x,y=0,z=0) {
    return f.origin.map((n,i)=>n+f.right[i]*x+f.up[i]*y+f.forward[i]*z);
  }
  function sample(points,s) {
    const pos=s/2, i=Math.floor(pos), a=points[i], b=points[i+1];
    const blend=key=>a[key]+(b[key]-a[key])*(pos-i);
    const delta=b.pitch-a.pitch;
    const pitch=a.pitch+Math.atan2(Math.sin(delta),Math.cos(delta))*(pos-i);
    return frame({x:blend('x'),y:blend('y'),z:blend('z'),angle:blend('angle'),bank:blend('bank'),drift:blend('drift'),pitch});
  }
  const paint=new Map();
  function rgb(hex) {
    if(!paint.has(hex)) paint.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
    return paint.get(hex);
  }
  class Mesh {
    constructor() {
      this.data=[];
      this.indices=[];
    }
    quad(a,b,c,d,color,material=0,uv=[0,0,1,1]) {
      const n=unit(cross(sub(b,a),sub(c,a)));
      const base=this.data.length/12;
      const [u,v,x,y]=uv;
      const tint=rgb(color);
      for(const [point,s,t] of [[a,u,v],[b,x,v],[c,x,y],[d,u,y]]) {
        this.data.push(...point,...n,...tint,material,s,t);
      }
      this.indices.push(base,base+1,base+2,base,base+2,base+3);
    }
    box(f,x,y,z,w,h,l,color,material=0,taper=1,shift=0) {
      const ring=(dy,k,dz)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
        at(f,x+i*w*k/2,y+dy,z+dz+j*l*k/2));
      const lower=ring(0,1,0), upper=ring(h,taper,shift);
      for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        this.quad(lower[i],lower[j],upper[j],upper[i],color,material);
      }
      this.quad(...upper,color,material);
      this.quad(...lower,color,material);
    }
    trunk(f,x,y,z,r1,r2,h,color,material=0,sides=7) {
      for(let i=0;i<sides;i++) {
        const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;
        const point=(angle,r,dy)=>at(f,x+r*Math.cos(angle),y+dy,z+r*Math.sin(angle));
        this.quad(point(a,r1,0),point(b,r1,0),point(b,r2,h),point(a,r2,h),color,material);
      }
    }
  }

  function plant(mesh,f,theme,size,random) {
    const palm=theme==='coast'||theme==='sunset';
    if(theme==='desert') {
      mesh.trunk(f,0,0,0,.36,.24,size*.6,'#577543');
      for(const sign of [-1,1]) {
        mesh.box(f,sign*.6,size*.21,0,1.3,.38,.42,'#668c54');
        mesh.trunk(f,sign*1.1,size*.21,0,.25,.17,size*random()*.3+.6,'#668c54');
      }
      return;
    }
    mesh.trunk(f,0,-.3,0,.32,.15,palm?size:size*.6,'#775039');
    if(palm) {
      for(let j=0;j<10;j++) {
        const a=j*2.4, r=size*(.35+random()*.2);
        const leaf=(d,y,w)=>at(f,Math.cos(a)*d-Math.sin(a)*w,size+y,Math.sin(a)*d+Math.cos(a)*w);
        const mid=r*(.12+random()*.18);
        const tint=j%2?'#589639':'#34804a';
        mesh.quad(leaf(0,0,0),leaf(.55*r,mid,.55),leaf(r,mid-1.4,0),leaf(.55*r,mid,-.55),tint,8);
      }
    } else {
      for(let i=0;i<3;i++) {
        const y=size*(.15+i*.21), r=size*(.29-i*.046);
        mesh.trunk(f,0,y,0,r,.025,size*.48,i===0?'#19573b':'#287647',8,8);
        if(theme==='alpine')mesh.trunk(f,0,y+size*.088,0,r*.87,.02,size*.411,'#e0eafa',8,8);
      }
    }
  }

  function boulder(mesh,f,size,random,stone) {
    const layers=[];
    const sides=8;
    for(const [height,radius] of [[-.28,.62],[.32,.49],[.68,.29],[.78,.01]]) {
      const ring=[];
      for(let i=0;i<sides;i++) {
        const angle=i*Math.PI*2/sides;
        const r=size*radius*(.8+random()*.36);
        ring.push(at(f,Math.cos(angle)*r,(height+random()*.08)*size,Math.sin(angle)*r));
      }
      layers.push(ring);
    }
    for(let j=1;j<layers.length;j++)for(let i=0;i<sides;i++) {
      const k=(i+1)%sides;
      mesh.quad(layers[j-1][i],layers[j-1][k],layers[j][k],layers[j][i],stone,10);
    }
  }

  function coin() {
    const mesh=new Mesh();
    const f=frame({x:0,y:0,z:0,angle:0,pitch:0,bank:0});
    const point=(i,r,z)=>[Math.cos(i*Math.PI/10)*r,Math.sin(i*Math.PI/10)*r,z];
    for(let i=0;i<20;i++) {
      mesh.quad(point(i,.79,-.12),point(i+1,.79,-.12),point(i+1,.79,.12),point(i,.79,.12),'#d77512');
      for(const sign of [-1,1]) {
        const z=sign*.12;
        mesh.quad(point(i,.79,z),point(i+1,.79,z),point(i+1,.64,z),point(i,.64,z),'#fff784',6);
        mesh.quad(point(i,.64,z),point(i+1,.64,z),[0,0,z],[0,0,z],'#ffb10a',6);
      }
    }
    mesh.box(f,0,-.42,0,.23,.84,.32,'#fff5a1',6);
    return mesh;
  }

  function rampSection(mesh,a,b,ramp,s) {
    const left=ramp.x-ramp.width/2, right=left+ramp.width;
    const height=d=>.03+ramp.slope*12*((d-ramp.s+24)/24)**2;
    const y=height(s), z=height(s+2);
    const paint=ramp.landing?'#fa40bd':'#ffad23';
    mesh.quad(at(a,left,y),at(a,right,y),at(b,right,z),at(b,left,z),paint,12,
      [-ramp.width/2,s,ramp.width/2,s+2]);
    for(const x of [left,right]) {
      mesh.quad(at(a,x),at(a,x,y),at(b,x,z),at(b,x),'#273747');
    }
    if(s+2===ramp.s)mesh.quad(at(b,left),at(b,right),at(b,right,z),at(b,left,z),'#192739');
  }

  function landmark(mesh,f,theme,side) {
    if(theme==='coast'||theme==='sunset') {
      // Lighthouse on a headland.
      mesh.trunk(f,0,-7,0,11,5,8,'#706e64',10,12);
      for(let i=0;i<5;i++)mesh.trunk(f,0,1+i*4,0,4-i*.35,3.65-i*.35,4,i%2?'#df4937':'#fff2da',0,12);
      mesh.trunk(f,0,21,0,3.3,3.3,1,'#243445');
      mesh.trunk(f,0,22,0,2,2,2.6,'#ffe98c',6,12);
      mesh.trunk(f,0,24.6,0,3,.1,2.4,'#d43b2e');
    } else if(theme==='desert') {
      // Layered sandstone pillars and a natural arch.
      for(const z of [-10,10]) {
        mesh.box(f,0,-6,z,10,26,11,'#c17a50',10,.69);
        mesh.box(f,0,19,z,9,3,10,'#934832',10,.83);
      }
      mesh.box(f,0,17,0,6,5,24,'#cf7951',10,.82);
    } else {
      // Waterfall and a foamy pool below a cliff.
      mesh.box(f,side*6,-6,0,11,32,24,'#677478',10,.91);
      mesh.box(f,0,0,0,7,.2,16,'#45bdce',5);
      for(let i=-3;i<=3;i++) {
        mesh.box(f,-side*.9,.2,i*1.45,1.4,25.8,1.5,i%2?'#a7e5f6':'#6fc6e5');
        mesh.box(f,-side*1.4,.1,i*1.55,3,1.2,2.3,'#edfaff',6,.5);
      }
    }
  }

  function viaduct(mesh,a,s,bridge,deck,theme) {
    const d=s-bridge.exit;
    const color=theme==='desert'?'#bf6440':'#d8dde0';
    // Leave the crossing open for the lower road, even at maximum bank.
    if(s>=bridge.arc+40 && d<140 && (s-bridge.arc)%40===0 && (d<30 || d>84)) {
      const upright={origin:a.origin,right:unit([a.forward[2],0,-a.forward[0]]),up:[0,1,0]};
      upright.forward=cross(upright.right,upright.up);
      mesh.box(upright,0,-60,0,4.5,59,3,color);
      mesh.box(a,0,-2.2,0,deck*2,1.7,3,color);
    }
    if(d===16 || d===96) {
      for(const sign of [-1,1]) {
        mesh.box(a,sign*(deck+.56),-3,0,1.45,20,1.6,'#cb492f');
        mesh.box(a,sign*(deck+.56),16.9,0,1.55,.5,1.7,'#fff784',6);
      }
      mesh.box(a,0,13,0,deck*2+2,1.35,1.45,'#cb492f');
    }
    if(d>=16 && d<96) {
      for(const sign of [-1,1]) {
        const x=sign*(deck+.44);
        const height=t=>4+12*((t-56)/40)**2;
        const y=height(d),z=height(d+2);
        mesh.quad(at(a,x,y),at(a,x,y+.28),at(a,x,z+.28,2),at(a,x,z,2),'#e35933');
        if(d%8===0)mesh.box(a,x,0,0,.12,y,.12,'#d0dae1');
      }
    }
  }

  function valley(mesh,point,terrain,stone,sea,random,points) {
    const base=frame({...point,pitch:0,bank:0,drift:0});
    const loop=point.loop, bridge=point.bridge;
    const depth=loop?11:bridge?36:20;
    const center=point.bypass?68:0;
    const extent=loop?260:bridge?590:390;
    mesh.box(base,0,-depth-5,center,extent,5,extent,sea?'#268ca2':terrain,sea?0:2);
    // Keep ridges outside the full swept width of both roads and the chase camera.
    const radius=loop?108:bridge?242:175;
    for(let j=0;j<26;j++) {
      const angle=j*Math.PI/13;
      const origin=at(base,Math.cos(angle)*radius,-depth,center+Math.sin(angle)*radius);
      if(Math.abs(Math.cos(angle))<.5 || bridge && Math.abs(Math.sin(angle))<.55) continue;
      const size=radius*(.23+random()*.15);
      const clearance=16+size*.75;
      if(points.some(p=>(p.x-origin[0])**2+(p.z-origin[2])**2<clearance**2)) continue;
      boulder(mesh,{...base,origin},size,random,stone);
    }
  }

  function landscape(track,points) {
    const mesh=new Mesh(), starts=[];
    const {theme,width}=track;
    const sea=theme==='coast'||theme==='sunset';
    const terrain={coast:'#82a649',forest:'#629644',desert:'#d6955f',alpine:'#eaf1fa',sunset:'#979849'}[theme];
    const stone=theme==='desert'?'#b66343':'#778080';
    let seed=track.index+45;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const frames=points.map(frame);
    const floor=frame({x:0,y:0,z:0,angle:0,pitch:0,bank:0});
    const deck=width+1.65;
    const railPaint=theme==='sunset'?'#ff9738':'#2ee7e8';
    for(let i=0;i<points.length-1;i++) {
      starts.push(mesh.indices.length);
      const p=points[i],a=frames[i],b=frames[i+1],s=i*2;
      const strip=(l,r,h1,h2,color,kind=0)=>{
        mesh.quad(at(a,l,h1),at(a,r,h2),at(b,r,h2),at(b,l,h1),color,kind,[l,s,r,s+2]);
      };
      if(p.bridge)viaduct(mesh,a,s,p.bridge,deck,theme);
      // Keep a clear volume around the stunts. Flat ground sits below
      // both approaches instead of following the road up into the loop.
      const loopZone=track.loops.find(l=>s>=l.start-72 && s<l.end+72);
      const elevated=loopZone || p.bridge || p.bypass;
      if(s===loopZone?.start || s===p.bridge?.arc || s===p.bypass?.turn) {
        valley(mesh,p,terrain,stone,sea,random,points);
      }
      if(!i) mesh.box(a,0,-.55,-20,deck*2,.54,40,'#434756');
      strip(-width,width,0,0,'#505462',1);
      strip(deck,-deck,-.48,-.48,'#343744');
      if(p.ramp && s<p.ramp.s) rampSection(mesh,a,b,p.ramp,s);
      if(p.pad) strip(p.pad.x-p.pad.width/2,p.pad.x+p.pad.width/2,.025,.025,'#15ecff',13);
      if(s===0 || s===track.length) strip(-width,width,.035,.035,'#ffffff',14);
      for(const side of [-1,1]) {
        const verge=side===p.bypass?.side ? p.grass : 0;
        const nextVerge=side===points[i+1].bypass?.side ? points[i+1].grass : 0;
        const edge=side*(deck+verge);
        const nextEdge=side*(deck+nextVerge);
        if(verge || nextVerge) {
          const curb=side*(width+.22);
          strip(side*width,curb,0,0,'#fffbea');
          mesh.quad(at(a,curb),at(a,edge),at(b,nextEdge),at(b,curb),'#56943f',3);
          if(i%7===0 && s<p.bypass.ramp.s) {
            mesh.box(a,edge,.84,0,.11,2.35,.11,'#273747');
            mesh.box(a,edge-side*.58,2.38,0,1.2,.8,.06,'#fe47ac',6);
          }
        } else {
          strip(side*width,edge,0,0,Math.floor(i/3)%2?'#ff4638':'#f5f4e3');
        }
        mesh.quad(at(a,edge,-.5),at(a,edge,.84),at(b,nextEdge,.84),at(b,nextEdge,-.5),p.loop?'#1b2943':'#9da7a8',10);
        mesh.quad(at(a,edge,.84),at(a,edge-side*.16,.84),at(b,nextEdge-side*.16,.84),at(b,nextEdge,.84),'#f4eddd');
        const x1=edge-side*.025,x2=nextEdge-side*.025;
        mesh.quad(at(a,x1,.49),at(a,x1,.7),at(b,x2,.7),at(b,x2,.49),p.loop?railPaint:'#273443',p.loop?6:0);
        if(i%5===0)mesh.box(a,edge,.66,0,.21,.38,.23,'#fff3aa',6);
        if(elevated) {
          if(i%11===0 && side*p.curve<-.002)mesh.box(a,edge,.86,0,.34,1.4,.34,'#ffac27',6);
          continue;
        }

        // A continuous shoulder and raised outer hills hide objects behind crests.
        const land=(f,n,d,h)=>at(f,d*side,h+Math.sin(points[n].bank)*d*side,0);
        const bankHeight=n=>sea && side===1?-19:Math.sin(n*.08)*2+1;
        const ridge=n=>sea && side===1?-33:10+8*Math.sin(n*.055+side)+4*Math.cos(n*.12);
        const inner=deck+1;
        mesh.quad(at(a,edge,-.24),at(b,edge,-.24),land(b,i+1,inner,-.21),land(a,i,inner,-.21),terrain,2);
        mesh.quad(land(a,i,inner,-.21),land(b,i+1,inner,-.21),land(b,i+1,28,bankHeight(i+1)),land(a,i,28,bankHeight(i)),terrain,2);
        mesh.quad(land(a,i,28,bankHeight(i)),land(b,i+1,28,bankHeight(i+1)),land(b,i+1,62,ridge(i+1)),land(a,i,62,ridge(i)),terrain,2);
        if(sea && side===1) continue;
        const nearLoop=track.loops.some(l=>s>l.start-100 && s<l.end+100);
        if(!nearLoop && i%5===0) {
          const d=inner+7+random()*9;
          const base=land(a,i,d,-.4+(bankHeight(i)+.21)*(d-inner)/(28-inner));
          const f={...floor,origin:base};
          const size=5+random()*7;
          if(random()<.22) {
            boulder(mesh,f,size*.88,random,stone);
          } else plant(mesh,f,theme,size,random);
        }
        if(!nearLoop && i%18===0) {
          const f={...floor,origin:land(a,i,38,0)};
          if(i%90===0) landmark(mesh,f,theme,side);
          else if(sea) {
            mesh.box(f,0,-3,0,12,12,9,'#fff1d8');
            mesh.box(f,0,9,0,13,3,10,'#bd5539',10,.54);
            for(let j=-1;j<=1;j++)mesh.box(f,-side*6,5,j*2.8,.1,1.8,1.5,'#23425b',4);
          } else boulder(mesh,f,16+random()*20,random,stone);
        }
        if(i%13===0 && side*p.curve<-.002) {
          mesh.box(a,edge,.7,0,.13,1.35,.13,'#384957');
          mesh.box(a,edge,1.5,0,1.95,1.48,.16,'#ffce24');
          const arrow=(x,y)=>at(a,edge-side*x,2.23+y,-.09);
          for(const sign of [-1,1])mesh.quad(arrow(-.7,.6*sign),arrow(-.12,.6*sign),arrow(.71,0),arrow(.11,0),'#101d2c');
        }
      }
      // Ribbed avalanche galleries above selected mountain and canyon turns.
      const gallery=track.gallery;
      if(gallery && s>=gallery.start && s<gallery.end) {
        strip(-deck-.4,deck+.4,7.4,7.4,'#353b49',10);
        for(const side of [-1,1]) {
          const wall=side*(deck+.15);
          strip(wall,wall,6.3,7.4,'#313947',10);
          strip(wall-side*.1,wall-side*.1,6.5,6.72,railPaint,6);
          if(i%4===0) {
            mesh.box(a,wall,0,0,.72,7.45,.85,'#595f6d',10);
            mesh.box(a,wall-side*.39,1.8,0,.12,3.5,.24,railPaint,6);
            mesh.box(a,0,7,0,2*deck,.42,.85,'#263140');
            mesh.box(a,side*3,6.92,0,2,.1,.34,'#fff4ce',6);
          }
        }
      }
      if(i%9===0 && !p.loop) {
        for(const side of [-1,1]) {
          const post=width+2.15;
          if (s<100 || Math.abs(s-track.length)<90) {
            mesh.box(a,side*post,0,0,.09,4,.09,'#d2d7d8');
            mesh.quad(at(a,side*post,4),at(a,side*(post+1.6),3.8),at(a,side*(post+1.6),3.1),at(a,side*post,3.3),'#ff502a');
          }
        }
      }
      if(s===track.length) {
        for(const side of [-1,1])mesh.box(a,side*(deck-.35),0,0,.65,7,1,'#262f43');
        mesh.box(a,0,5.9,0,deck*2,1.7,.6,'#ffcf26');
        mesh.quad(at(a,-deck,6,-.32),at(a,deck,6,-.32),at(a,deck,7.5,-.32),at(a,-deck,7.5,-.32),'#ffffff',14,[0,0,deck*2,1.5]);
      }
      if(p.loop && i%10===0) {
        for(const side of [-1,1])mesh.box(a,side*(deck+.2),-1.6,0,.8,3,.8,railPaint,6);
        mesh.box(a,0,-1.5,0,2*deck,1,.8,'#303953');
      }
    }
    starts.push(mesh.indices.length);
    return {mesh,starts};
  }

  function vehicle(index) {
    const mesh=new Mesh(), color=Rally.cars[index].color;
    const f=frame({x:0,y:0,z:0,angle:0,pitch:0,bank:0});
    const box=(...args)=>mesh.box(f,...args);
    const black='#131c28';
    box(0,.16,0,2.04,.27,4.32,black,0,1.05);
    box(0,.35,0,2.17,.53,4.45,color,11,.95);
    box(0,.87,0,2.06,.16,4.22,color,11,.9);
    box(0,1,-.14,1.86,.51,2.83,'#153047',4,.69,-.1);
    box(0,1.5,-.24,1.32,.075,1.98,color,11,.94);
    box(0,.51,-2.2,1.98,.27,.1,black);
    box(0,.39,-2.27,.55,.18,.04,'#ffcf57');
    box(0,.26,-2.22,1.14,.08,.16,black);
    // Rear diffuser, engine vents and the high brake strip.
    for(let i=-3;i<=3;i++)box(i*.15,.12,-2.2,.025,.16,.28,black);
    for(let i=0;i<4;i++)box(0,1.038,-1.68-i*.06,1.08,.025,.034,black);
    box(0,1.095,-1.445,.66,.045,.085,'#9c101a',9);
    box(0,.68,-2.264,.17,.055,.02,'#d8e2e8',5);
    for(const side of [-1,1]) {
      box(side*.67,.56,-2.27,.58,.15,.045,'#fb211a',9);
      box(side*.66,.62,-2.30,.55,.032,.025,'#ff9866',6);
      for(const led of [.52,.67,.82])box(side*led,.56,-2.315,.029,.15,.024,black);
      box(side*.96,.84,-1.4,.12,.09,1.25,color,11);
      box(side*.94,.86,.95,.13,.08,1.38,color,11);
      box(side*.75,.71,2.16,.43,.13,.07,'#fff7ce',6);
      box(side*.72,.24,-2.24,.25,.12,.15,'#87969f',5);
      box(side*.72,.255,-2.325,.21,.09,.02,black);
      box(side*.6,1,-1.76,.083,.26,.19,black);
      box(side*1.05,1,.6,.31,.13,.19,color,11);
      box(side*.855,1.01,-.24,.075,.5,.12,black);
      if(index===1 || index===3) box(side*.16,1.58,-.24,.14,.01,1.88,'#ffefc1');
      for(const z of [-1.41,1.38]) {
        const wheel={origin:[side*.86,.38,z],right:[0,1,0],up:[side,0,0],forward:[0,0,1]};
        mesh.trunk(wheel,0,0,0,.38,.38,.26,'#10161f',0,16);
        mesh.trunk(wheel,0,.26,0,.38,.001,.012,'#191e24',0,16);
        mesh.trunk(wheel,0,.275,0,.26,.001,.012,'#86919a',5,12);
        for(let i=0;i<6;i++) {
          const a=i*Math.PI/3;
          mesh.box(wheel,.15*Math.cos(a),.29,.15*Math.sin(a),.105,.01,.105,black);
        }
      }
    }
    box(0,1.24,-1.76,index>1?2.3:2.06,.085,.33,index===1?color:black,11);
    box(0,1.33,-1.76,2.06,.018,.31,color,11);
    return mesh;
  }
  return {landscape,coin,vehicle,sample,frame,at,move,unit,cross,sub};
})();
