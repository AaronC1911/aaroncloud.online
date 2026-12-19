// A projected ribbon of road, with scenery painted once into reusable sprites.
const Scene = (() => {
  const themes = {
    coast: ['#2093e2','#ffedc4','#77b6b4','#318594','#109aba','#8fba51','#98c553'],
    forest: ['#378dcc','#ffe1a2','#85a5a7','#39686d','#316b55','#84ae48','#8fb749'],
    desert: ['#498ecc','#ffdda0','#db8c61','#ab5245','#d98350','#e49a5e','#f1a968'],
    sunset: ['#65509c','#ffb05d','#b36978','#704979','#845780','#b27658','#c07f5f'],
    alpine: ['#347fbc','#f0faff','#8aa3ba','#4e7895','#7090ab','#c3d9e6','#d9e8f2']
  };
  function surface(w,h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function polygon(ctx, color, ...xy) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(xy[0],xy[1]);
    for (let i=2; i<xy.length; i+=2) ctx.lineTo(xy[i],xy[i+1]);
    ctx.closePath();
    ctx.fill();
  }
  function rect(ctx, color, x,y,w,h) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  function oval(ctx, color, x,y,w,h) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
    ctx.fill();
  }
  function gradient(ctx,y,h,top,bottom) {
    const g = ctx.createLinearGradient(0,y,0,y+h);
    g.addColorStop(0,top);
    g.addColorStop(1,bottom);
    return g;
  }
  function random(seed) {
    return () => {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed/4294967296;
    };
  }

  function panorama(track) {
    const colors = themes[track.theme];
    const water = ['coast','sunset'].includes(track.theme);
    const sky = surface(2048,520);
    const c = sky.getContext('2d');
    const rand = random(91 + track.index);
    rect(c,gradient(c,0,387,colors[0],colors[1]),0,0,2048,520);
    for (let i=0;i<38;i++) {
      const x=rand()*2048, y=80+rand()*230, w=30+rand()*150;
      polygon(c,'#fff9df88',x-w,y,x-w*.4,y-5,x-w*.17,y-14,x+w*.16,y-14,x+w*.3,y-6,x+w,y);
    }
    for (let layer=0; layer<2; layer++) {
      for (let i=0; i<28; i++) {
        const x=i*80, w=80+rand()*180;
        const y=380-(40+rand()*130)*(1-layer*.26)*(water?.65:1);
        polygon(c, colors[2+layer],x-w,400,x-w*.45,y+32,x,y,x+w*.24,y+14,x+w*.33,y+34,x+w,400);
        polygon(c,'#192c511d',x,y,x+w*.24,y+14,x+w*.33,y+34,x+w,400,x+w*.13,400);
        if (track.theme==='alpine') polygon(c,'#eef6fa',x-w*.45,y+32,x,y,x+w*.24,y+14,x+w*.33,y+34,x+w*.1,y+23,x-w*.07,y+38,x-w*.15,y+23);
      }
    }
    rect(c,gradient(c,379,125,colors[4],water?'#51d0cd':colors[5]),0,379,2048,141);
    if (water) {
      for (let i=0;i<650;i++) rect(c,'#fff6cf66',rand()*2048,382+rand()*110,2+rand()*50,1+rand());
      for (let i=0; i<8; i++) {
        const x=80+i*270, y=396+rand()*36;
        polygon(c,'#fff5dc',x,y,x,y-28,x-14,y);
        polygon(c,'#fceccc',x+2,y,x+2,y-21,x+11,y);
        polygon(c,'#364959',x-17,y+2,x+13,y+2,x+9,y+6,x-12,y+6);
      }
    }
    return sky;
  }

  function makeProp(kind,theme) {
    const sprite = surface(160,200);
    const c = sprite.getContext('2d');
    const sand=theme==='desert', snow=theme==='alpine';
    const leaf=snow?'#c4e5ef':'#3d924e';
    if (kind==='tree') {
      rect(c,'#573e36',74,124,12,76);
      for(let i=0;i<3;i++){
        const y=168-i*41,w=63-i*12;
        polygon(c,'#17534b',80,y-83,80+w,y,80-w,y);
        polygon(c,leaf,80,y-83,74,y,80-w,y);
        polygon(c,'#b5d35c70',80,y-83,56,y-20,80-w,y);
      }
    } else if (kind==='palm') {
      polygon(c,'#815138',65,200,79,112,80,64,89,62,85,122,79,200);
      polygon(c,'#da9655',65,200,79,112,80,64,84,64,82,115,70,200);
      for(let i=0;i<9;i++){
        c.save();c.translate(84,64);c.rotate(i*.72);
        polygon(c,i%2?'#1f7650':'#2b9551',0,0,31,-22,56,-17,76,6,47,-5,42,1,34,-5,28,0);
        polygon(c,'#a4c844',0,0,31,-22,56,-17,28,-14);
        c.restore();
      }
    } else if (kind==='house') {
      rect(c,'#ffebc0',14,97,130,103);
      rect(c,'#c78e6a',103,97,41,103);
      polygon(c,'#ba4935',2,102,26,70,124,70,157,102);
      polygon(c,'#eb7542',2,102,26,70,85,70,109,102);
      for(let i=0;i<3;i++) {
        rect(c,'#365464',25+i*28,116,14,23);
        rect(c,'#365464',25+i*28,160,14,i===1?40:23);
      }
      rect(c,'#86604d',114,116,14,23);
    } else if (kind==='rock') {
      polygon(c,sand?'#ab5740':'#686e73',0,200,15,111,47,63,112,58,149,116,160,200);
      polygon(c,sand?'#ec9657':'#ada998',0,200,15,111,47,63,112,58,79,101,49,178);
      polygon(c,sand?'#cf6f41':'#858681',49,178,79,101,112,58,108,154,85,200,17,200);
    } else if (kind==='cactus') {
      c.lineCap='round';c.lineWidth=16;c.strokeStyle='#376e55';
      c.beginPath();c.moveTo(80,200);c.lineTo(80,38);c.moveTo(80,111);c.lineTo(42,94);c.lineTo(42,63);
      c.moveTo(80,148);c.lineTo(121,127);c.lineTo(121,92);c.stroke();
      rect(c,'#78a64a',75,41,5,157);
    } else if (kind==='left' || kind==='right') {
      rect(c,'#b8c0bc',74,106,12,94);
      rect(c,'#202933',18,10,124,120);
      rect(c,'#ffda33',24,16,112,108);
      if(kind==='left'){c.translate(160,0);c.scale(-1,1);}
      polygon(c,'#182330',43,27,80,27,118,70,80,114,43,114,82,70);
    } else {
      rect(c,'#faf5de',71,21,15,179);
      polygon(c,'#ff4b33',86,20,159,44,86,71);
    }
    return sprite;
  }

  function carSprite(car,brake) {
    const img=surface(440,240);
    const c=img.getContext('2d');
    const body=car.color, id=Rally.cars.indexOf(car);
    const roof=[40,24,36,29,47][id];
    const glass=gradient(c,30,90,'#76a5bf','#142435');
    const paint=gradient(c,102,95,body,'#1a172d');
    oval(c,'#09162866',220,214,218,25);
    for (const x of [32,344]) {
      rect(c,'#101525',x,133,64,91);
      rect(c,'#252a33',x+6,143,50,71);
      for(let i=1;i<5;i++)rect(c,'#0e1421',x+i*11,141,3,76);
    }
    polygon(c,body,40,122,93,roof+16,128,roof,309,roof,345,roof+16,400,122);
    polygon(c,'#ffd7ac88',86,roof+27,125,roof,309,roof,352,roof+27,305,roof+7,128,roof+7);
    polygon(c,glass,69,108,112,roof+13,132,roof+9,307,roof+9,330,roof+13,372,108);
    polygon(c,'#d0efff47',115,roof+13,305,roof+10,190,63,92,96);
    polygon(c,'#09162c',97,108,115,86,160,87,171,108,271,108,280,86,326,87,346,108);
    for(const flip of [false,true]){
      c.save();if(flip){c.translate(440,0);c.scale(-1,1);}
      polygon(c,'#202336',66,114,9,91,12,78,42,81);
      polygon(c,body,11,88,13,75,43,76,49,91);
      c.restore();
    }
    polygon(c,body,23,140,48,103,392,103,417,140,411,190,374,209,66,209,29,190);
    polygon(c,paint,25,140,85,132,355,132,415,140,410,191,380,203,60,203,30,191);
    polygon(c,'#ffeddb66',36,121,51,103,386,103,404,119,358,110,80,110);
    if(id===1 || id===3){
      for(const x of [194,225])rect(c,'#faf3d9',x,103,21,84);
    }
    polygon(c,'#121927',37,138,403,138,388,167,52,167);
    for(const x of [51,285]){
      rect(c,brake?'#ff1915':'#bc1726',x,141,104,20);
      rect(c,brake?'#fff2c0':'#ff6759',x,143,104,6);
      if(brake){c.shadowBlur=20;c.shadowColor='#ff3922';rect(c,'#ff6633',x,150,103,9);c.shadowBlur=0;}
      for(let i=1;i<=2;i++)rect(c,'#481d30',x+i*34,140,4,22);
    }
    polygon(c,'#161e2b',35,188,121,182,151,194,289,194,319,182,405,188,378,216,62,216);
    for(const x of [72,368]){
      oval(c,'#b0b2ac',x,201,17,11);oval(c,'#0b101b',x,201,12,8);
    }
    rect(c,'#ffda54',180,155,80,28);
    c.fillStyle='#141c2b';c.textAlign='center';c.font='bold 19px sans-serif';c.fillText('APX 0'+(id+1),220,176);
    if(id!==1){
      for (const x of [78,346]) rect(c,'#161826',x,100,16,25);
      rect(c,'#191f2a',id>1?12:40,93,id>1?416:360,12);
      rect(c,body,15,90,410,5);
    }
    return img;
  }

  function build(track,points) {
    const rand=random(33+track.index);
    const props={};
    for(const key of ['tree','palm','rock','house','left','right','cactus','flag'])props[key]=makeProp(key,track.theme);
    const sea=['coast','sunset'].includes(track.theme);
    const desert=track.theme==='desert';
    const plant=sea?'palm':desert?'cactus':'tree';
    for (let i=0;i<points.length;i++) {
      const p=points[i];
      p.props=[];
      for (const side of [-1,1]) {
        if(i%7===0 && (!sea || side===-1 || i%28===0)){
          const kind=rand()<.18?'rock':plant;
          p.props.push({kind, x:side*(track.width+(sea && side===1?3:4+rand()*6)),h:kind==='rock'?3+rand()*5:5+rand()*6});
        }
        if(i%13===0 && (!sea || side===-1)){
          const kind=desert?'rock':rand()<.35?'house':plant;
          p.props.push({kind,x:side*(track.width+16+rand()*14),h:8+rand()*10});
        }
        if (i%12===0 && Math.abs(p.curve)>.002 && side*p.curve<0) {
          p.props.push({kind:p.curve>0?'right':'left',x:side*(track.width+2.9),h:2.8});
        }
        if(i%7===0 && (i<45 || Math.abs(i*2-track.length)<75))p.props.push({kind:'flag',x:side*(track.width+3),h:4});
      }
    }
    return {sky:panorama(track),props,sea,colors:themes[track.theme]};
  }

  function draw(canvas, track, points, scenery, state, car, flight, low) {
    const c=canvas.getContext('2d',{alpha:false});
    const w=canvas.width,h=canvas.height;
    const menu=flight!==null;
    const focus=menu && w>h ? w*.68 : w*.5;
    const horizon=h*(menu?.37:.405);
    const focal=Math.min(Math.max(w*.86,h*.92),h*1.4);
    const behind=menu?12+14*(1-Math.cos(flight*.24)):8;
    const height=menu?behind*(.30+.04*Math.sin(flight*.21)):2.75;
    const pan=menu?Math.sin(flight*.32)*1.7:0;
    const position=state.s/2;
    const i=Math.floor(position);
    const here=points[i],next=points[i+1];
    const mix=position-i;
    const angle=here.angle+(next.angle-here.angle)*mix;
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const cameraX=here.x+(next.x-here.x)*mix;
    const cameraZ=here.z+(next.z-here.z)*mix;
    const cameraY=here.y+(next.y-here.y)*mix+height;
    const {sky,props,sea,colors}=scenery;
    const skyScale=h/480;
    const shift=(((angle*320+track.index*130)%2048)+2048)%2048;
    const skyY=horizon-379*skyScale;
    rect(c,sea?'#51d0cd':colors[5],0,0,w,h);
    for(let x=-shift*skyScale;x<w;x+=sky.width*skyScale) {
      c.drawImage(sky,x,skyY,sky.width*skyScale,sky.height*skyScale);
    }
    const sunX=w*(.76-.12*Math.sin(angle));
    const sunY=horizon-h*.205;
    const glow=c.createRadialGradient(sunX,sunY,0,sunX,sunY,h*.2);
    glow.addColorStop(0,'#fffaccba');glow.addColorStop(1,'#ffcf7800');
    oval(c,glow,sunX,sunY,h*.2,h*.2);
    oval(c,'#fffada',sunX,sunY,h*.054,h*.054);

    const rows=[];
    const range=low?112:158;
    for(let j=i-Math.ceil(behind/2);j<=i+range;j++) {
      const p=points[Math.max(0,j)];
      const dx=p.x-cameraX,dz=p.z-cameraZ;
      const depth=dx*sin+dz*cos+behind+Math.min(0,j*2);
      if(depth<1 || Math.abs(p.angle-angle)>1.48) continue;
      const unit=focal/depth;
      const x=focus+(dx*cos-dz*sin-state.offset-pan)*unit;
      const y=Math.round(horizon+(cameraY-p.y)*unit);
      rows.push({x,y,unit,j,p});
    }
    function band(a,b,left,right,color) {
      polygon(c,color,a.x+left*a.unit,a.y,a.x+right*a.unit,a.y,
        b.x+right*b.unit,b.y,b.x+left*b.unit,b.y);
    }
    const width=track.width;
    for(let k=rows.length-2;k>=0;k--){
      const a=rows[k],b=rows[k+1];
      if (b.y>h+10 || b.y>=a.y) continue;
      const stripe=Math.floor(a.j/3)%2===0;
      const grass=colors[Math.floor(a.j/7)%2===0?5:6];
      const curb=stripe?'#fff4df':'#ed4838';
      const rightEdge=sea?a.x+(width+4)*a.unit:w;
      const nextEdge=sea?b.x+(width+4)*b.unit:w;
      polygon(c,grass,0,a.y,rightEdge,a.y,nextEdge,b.y,0,b.y);
      band(a,b,-width-2.3,width+2.3,stripe?'#bcae91':'#c7ba9c');
      band(a,b,-width-.66,width+.66,curb);
      band(a,b,-width,width,stripe?'#515868':'#535b6b');
      if (a.j-i<75) {
        for(const side of [-1,1]){
          const line=side*(width-.24);
          band(a,b,line-.105,line+.105,'#fff8de');
          if(a.j%6<3)band(a,b,side*width/3-.08,side*width/3+.08,'#ebe7d9');
          if(a.j-i<32)band(a,b,side*width*.57-.26,side*width*.57+.26,'#262f4117');
        }
      }
      if (a.j===0 || a.j*2===track.length) {
        for(let f=0;f<22;f++) {
          band(a,b,width*(f/11-1),width*((f+1)/11-1),f%2?'#151926':'#fff');
        }
      }
      for(const side of [-1,1]){
        const edge=side*(width+2);
        const ax=a.x+edge*a.unit,bx=b.x+edge*b.unit;
        if (ax<0 && bx<0 || ax>w && bx>w) continue;
        polygon(c,stripe?'#b2b9ba':'#989fa5',ax,a.y,bx,b.y,bx,b.y-.7*b.unit,ax,a.y-.7*a.unit);
        polygon(c,'#fdf4da',ax,a.y-.55*a.unit,bx,b.y-.55*b.unit,bx,b.y-.72*b.unit,ax,a.y-.72*a.unit);
        if(a.j%4===0)rect(c,'#394657',ax-.09*a.unit,a.y-.87*a.unit,.18*a.unit,.87*a.unit);
      }
    }

    for(let k=rows.length-1;k>=0;k--) {
      const {p,x,y,unit,j}=rows[k];
      if(j<0 || y>h*1.5)continue;
      for(const obj of p.props){
        const size=obj.h*unit, center=x+obj.x*unit;
        if(center+size*.4<0 || center-size*.4>w || (low && size<14)) continue;
        oval(c,'#1b293733',center,y,size*.19,size*.025);
        c.drawImage(props[obj.kind],center-size*.4,y-size,size*.8,size);
      }
      if (j*2===track.length) {
        const span=width*unit;
        rect(c,'#1d293c',x-span-unit,y-unit*7,unit,unit*7);
        rect(c,'#1d293c',x+span,y-unit*7,unit,unit*7);
        rect(c,'#ffdc39',x-span-unit,y-7.2*unit,2*(span+unit),unit*1.9);
        c.font='bold '+(unit*1.5)+'px sans-serif';c.textAlign='center';c.fillStyle='#142038';
        c.fillText('FINISH',x,y-5.7*unit);
      }
    }
    const size=focal*2.42/behind;
    const carX=focus-pan*focal/behind, carY=horizon+height*focal/behind;
    c.save();c.translate(carX,carY);
    c.rotate(state.steer*.032);
    c.drawImage(car,-size/2,-size*.51,size,size*240/440);
    c.restore();
  }
  return {build,draw,carSprite};
})();
