// Garage thumbnails use the same paint colours as the 3D cars.
const garageCar = (() => {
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

  return carSprite;
})();
