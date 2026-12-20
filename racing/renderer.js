// All quality levels share the same geometry, camera and view distance.
const Scene = (() => {
  const { sample, at, cross, unit, sub, move } = Geometry;
  const distance = 360;
  // Separate zenith and horizon colours for each course.
  const skies = [
    [
      [0.08, 0.49, 0.84],
      [0.77, 0.92, 1],
    ],
    [
      [0.21, 0.5, 0.71],
      [0.94, 0.96, 0.84],
    ],
    [
      [0.12, 0.47, 0.79],
      [1, 0.84, 0.65],
    ],
    [
      [0.32, 0.25, 0.55],
      [1, 0.56, 0.33],
    ],
    [
      [0.07, 0.39, 0.69],
      [0.86, 0.94, 1],
    ],
    [
      [0.04, 0.58, 0.85],
      [0.77, 1, 0.96],
    ],
    [
      [0.27, 0.4, 0.66],
      [1, 0.79, 0.54],
    ],
    [
      [0.29, 0.36, 0.61],
      [1, 0.66, 0.43],
    ],
    [
      [0.15, 0.29, 0.52],
      [0.72, 0.87, 0.96],
    ],
    [
      [0.14, 0.13, 0.4],
      [1, 0.39, 0.36],
    ],
  ];
  const names = ['Performance', 'Medium', 'High'];
  const shared = `#version 300 es
    precision highp float;
    uniform vec3 eye, rightAxis, upAxis, forwardAxis, sun, haze, skyColor;
    uniform vec3 shadowCenter, shadowRight, shadowUp;
    uniform vec2 lens;
    uniform float shift,rise;
    uniform sampler2D grain;
    vec3 shadowPosition(vec3 p) {
      vec3 q=p-shadowCenter;
      return vec3(dot(q,shadowRight)/132.,dot(q,shadowUp)/132.,-dot(q,sun)/390.);
    }
  `;
  const vertex =
    shared +
    `
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 color;
    layout(location=3) in float material;
    layout(location=4) in vec2 tex;
    uniform mat3 basis;
    uniform vec3 center;
    out vec3 world, face, tint;
    out vec2 uv;
    flat out int kind;
    void main() {
      world=center+basis*position;
      face=basis*normal;
      tint=color;
      uv=tex;
      kind=int(material);
      vec3 p=world-eye;
      float z=dot(p,forwardAxis);
      vec2 xy=vec2(dot(p,rightAxis),dot(p,upAxis))*lens;
      gl_Position=vec4(xy.x+shift*z,xy.y+rise*z,1.0010005*z-.36018,z);
    }
  `;
  // Performance shades the vertices, avoiding per-pixel lighting on integrated GPUs.
  const fastVertex = vertex
    .replace('out vec3 world, face, tint;', 'out vec3 world, face, tint; out float fog;')
    .replace(
      'tint=color;',
      `
      vec3 n=dot(eye-world,face)>0.?face:-face;
      tint=color*(.63+.69*max(0.,dot(sun,n))+.12*n.y);
      if(material==6. || material>=9. && material!=10. && material!=11.) tint=color;
      fog=smoothstep(38.,358.,length(eye-world));
    `,
    );
  const fastFragment =
    shared +
    `
    in vec3 world, tint;
    in vec2 uv;
    in float fog;
    flat in int kind;
    uniform float width,brake,boost;
    uniform vec3 groundCar;
    out vec4 result;
    void main() {
      vec3 c=tint;
      if(kind==1) {
        float line=abs(uv.x);
        if(line>width-.27 || (line<.07 && mod(uv.y,10.)<4.))c=vec3(.98,.95,.81);
        vec3 q=world-groundCar;
        vec2 v=vec2(dot(q,rightAxis)*1.45,dot(q,forwardAxis)*.75);
        c*=.35+.65*smoothstep(2.,5.,dot(v,v));
        c+=boost*vec3(.05,.32,.65)*max(0.,1.-dot(v,v)*.065);
      }
      if(kind==15)c*=.9+.1*sin(world.z*3.+sin(world.x));
      if(kind==16)c*=.38+.62*smoothstep(1.,2.6,length(world.xz));
      if(kind==9)c+=brake*vec3(.65,.35,.12);
      if((kind==12 || kind==13) && mod(uv.y+abs(uv.x)*.72,4.)<1.2)c=vec3(1.);
      if(kind==14)c=mix(vec3(.07),vec3(.99),mod(floor(uv.x/.75)+floor(uv.y/.75),2.));
      result=vec4(mix(c,haze,fog),1.);
    }
  `;
  const shadowVertex =
    shared +
    `
    layout(location=0) in vec3 position;
    void main(){gl_Position=vec4(shadowPosition(position),1.);}
  `;
  const fragment = `
    in vec3 world,face,tint;
    in vec2 uv;
    flat in int kind;
    uniform float width, brake, boost, season;
    #if QUALITY == 2
      uniform highp sampler2DArray photos;
      uniform bool photosReady;
      uniform float groundLayer;
      vec3 surfaceMap(vec2 coord,float layer) {
        return texture(photos,vec3(coord,layer)).rgb;
      }
    #endif
    uniform vec3 groundCar;
    uniform highp sampler2DShadow shadows;
    out vec4 result;
    float visibility(vec3 n) {
      #if QUALITY == 2
        vec3 q=shadowPosition(world+n*.12)*.5+.5;
        if(max(abs(q.x-.5),abs(q.y-.5))>.49)return 1.;
        return mix(.42,1.,texture(shadows,q-vec3(0.,0.,.00038)));
      #else
        return 1.;
      #endif
    }
    void main() {
      vec3 view=eye-world;
      float d=length(view);
      view/=d;
      vec3 n=normalize(face);
      if(dot(view,n)<0.)n=-n;
      vec3 c=tint;
      float emission=0.;
      if(kind==1) {
        float line=abs(uv.x);
        if(line>width-.27 || (line<.07 && mod(uv.y,10.)<4.))c=vec3(.98,.95,.81);
        else {
          c*=.91+.09*smoothstep(.05,.52,abs(abs(line-width*.48)-.86));
          c*=1.-.28*smoothstep(width-1.3,width,line);
        }
      } else if(kind==9) {
        c+=brake*vec3(.65,.35,.12);
        emission=.8+brake;
      } else if(kind==6) {
        emission=.8;
      } else if(kind==12 || kind==13) {
        float mark=mod(uv.y+abs(uv.x)*.72,4.);
        if(mark<1.2)c=vec3(.98);
        emission=.65;
      } else if(kind==14) {
        c=mix(vec3(.07),vec3(.99),mod(floor(uv.x/.75)+floor(uv.y/.75),2.));
      }
      #if QUALITY >= 1
        vec2 coords=kind==1?uv:world.xz+vec2(.7,.34)*world.y;
        vec3 detail=texture(grain,coords*.16).rgb-.5;
        if(kind==1) {
          c+=detail.r*.20+detail.g*.09;
          #if QUALITY == 2
            float seam=smoothstep(.49,.50,abs(fract(uv.y*.056+detail.g*.01)-.5));
            c*=1.-.22*seam;
            if(photosReady) {
              vec2 t=uv*.105;
              vec3 stone=surfaceMap(t,0.);
              c*=mix(vec3(1.),stone*3.25,.83);
              vec3 bump=surfaceMap(t,1.)*2.-1.;
              n=normalize(n+vec3(bump.x,0.,bump.y)*.34);
            }
          #endif
        }
        if(kind==2 || kind==3 || kind==8 || kind==10) {
          c*=1.+detail.g*.47+detail.r*.36;
          #if QUALITY == 2
            c*=.8+.4*texture(grain,coords*.025).g;
            n=normalize(n+detail*.32);
            if(photosReady && kind!=8) {
              vec2 t=(abs(n.y)>.6?world.xz:(abs(n.x)>.5?world.zy:world.xy))*.066;
              float layer=kind==3 ? 2. : (kind==2 ? (uv.x>.4?4.:uv.y>.5?3.:groundLayer) : 3.);
              vec3 albedo=surfaceMap(t,layer);
              if(kind==3) c=mix(c,albedo,.38);
              else if(kind==2) c=mix(c,albedo,.68);
              else c=mix(c,albedo*c*2.1,.78);
            }
          #endif
        }
      #endif
      if(kind==15){
        float w=texture(grain,world.xz*vec2(.024,.136)).g;
        c+=vec3(.13,.19,.21)*(w-.42)+.18*smoothstep(.77,.96,w);
        n=normalize(vec3(w*.13-.065,1.,.04*sin(world.z)));
      }
      float shadow=visibility(n);
      float light=max(dot(sun,n),0.);
      vec3 lit=c*(vec3(.51,.57,.66)+(.13*n.y)+vec3(1.,.92,.77)*light*shadow*.79);
      if(kind==4 || kind==5 || kind==11) {
        vec3 ray=reflect(-view,n);
        float fresnel=pow(1.-max(dot(view,n),0.),3.);
        vec3 env=mix(vec3(.09,.15,.18),mix(haze,skyColor,clamp(ray.y,0.,1.)),smoothstep(-.03,.1,ray.y));
        lit=mix(lit,env,kind==4?.62:.08+fresnel*.45);
        #if QUALITY >= 1
          lit+=vec3(1.,.89,.66)*pow(max(0.,dot(ray,sun)),60.)*shadow;
        #endif
        #if QUALITY == 2
          lit+=.22*pow(max(0.,dot(ray,sun)),8.)*shadow;
          lit+=vec3(.10,.11,.13)*smoothstep(.36,.48,ray.y)*fresnel;
        #endif
      }
      #if QUALITY == 2
        if(kind==1)lit+=vec3(.32,.27,.22)*pow(max(0.,dot(reflect(-view,n),sun)),16.)*shadow;
      #endif
      if(kind==16){
        lit*=.23+.77*smoothstep(1.2,2.68,length(world.xz));
        lit+=.054*pow(max(0.,cos(world.x*2.52)),12.);
      }
      if(kind==1 || kind==3 || kind==12 || kind==13) {
        vec3 diff=groundCar-world;
        float contact=length(vec2(dot(diff,rightAxis)*1.5,dot(diff,forwardAxis)*.78));
        lit*=.37+.63*smoothstep(1.3,2.32,contact);
        lit+=boost*vec3(.05,.44,.78)*max(0.,1.-contact*.27);
      }
      lit=mix(lit,c,min(1.,emission));
      float fog=smoothstep(38.,358.,d);
      result=vec4(mix(lit,haze,fog),1.);
    }
  `;
  const skyVertex =
    shared +
    `
    out vec3 ray;
    void main() {
      vec2 clip=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
      ray=forwardAxis+rightAxis*(clip.x-shift)/lens.x+upAxis*clip.y/lens.y;
      gl_Position=vec4(clip,1.,1.);
    }
  `;
  const skyFragment = `
    in vec3 ray;
    uniform float season;
    out vec4 result;
    void main() {
      vec3 r=normalize(ray);
      float glow=max(0.,dot(r,sun));
      vec3 c=mix(haze,skyColor,smoothstep(-.04,.7,r.y));
      #if QUALITY >= 1
        vec2 cloud=r.xz/(max(.045,r.y)+.03);
        float wisps=texture(grain,cloud*.036).b;
        #if QUALITY == 2
          wisps+=.2*(texture(grain,cloud*.123).b-.5);
        #endif
        c=mix(c,vec3(1.,.95,.88),.8*smoothstep(.51,.76,wisps)*smoothstep(.04,.24,r.y));
      #endif
      c+=vec3(1.,.77,.43)*(.32*pow(glow,18.)+.48*pow(glow,170.));
      if(glow>.9992)c=vec3(1.,1.,.91);
      float a=atan(r.x,r.z);
      float peaks=.076+.049*sin(a*6.)+.035*cos(a*17.)+.019*sin(a*36.);
      #if QUALITY >= 1
        peaks+=.065*(texture(grain,r.xz*.64).b-.5)+.014*(texture(grain,r.xz*.7).g-.5);
      #else
        peaks+=.009*sin(a*91.);
      #endif
      if(season==2.)peaks*=1.92;
      if(r.y<peaks) {
        c=mix(haze,vec3(.15,.28,.39),.38+.16*sin(a*24.));
        if(season==2. && r.y>peaks*.73 && r.y>.09)c=mix(haze,vec3(1.),.54);
      }
      // Continue the same atmospheric haze beyond the last terrain tile.
      // A fixed blue horizon leaves a visible seam on the sunset courses.
      if(r.y<.003) {
        c=mix(haze,vec3(.16,.37,.32),smoothstep(.0,.24,-r.y));
        if(season==1.) {
          float distanceToWater=(eye.y+5.)/max(.001,-r.y);
          float atmosphere=smoothstep(38.,358.,distanceToWater);
          c=mix(vec3(.19,.72,.82),vec3(.03,.28,.49),smoothstep(0.,.56,-r.y));
          #if QUALITY >= 1
            vec2 water=eye.xz+r.xz*distanceToWater;
            float ripples=texture(grain,water*vec2(.035,.22)).g;
            c+=.14*(ripples-.4);
            c+=vec3(.92,.72,.38)*ripples*pow(max(dot(reflect(r,vec3(0.,1.,0.)),sun),0.),42.);
          #endif
          c=mix(c,haze,atmosphere);
        }
      }
      result=vec4(c,1.);
    }
  `;

  function create(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const programs = [];
    let road, starts, tiles, segments, shadowOrigin, depthTexture, framebuffer;
    function program(vs, fs) {
      const id = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(id, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id));
      const uniforms = {};
      for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
        const name = gl.getActiveUniform(id, i).name;
        uniforms[name] = gl.getUniformLocation(id, name);
      }
      return { id, uniforms };
    }
    function upload(mesh) {
      const vao = gl.createVertexArray(),
        vertices = gl.createBuffer(),
        indices = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        mesh.data instanceof Float32Array ? mesh.data : new Float32Array(mesh.data),
        gl.STATIC_DRAW,
      );
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        mesh.indices instanceof Uint32Array ? mesh.indices : new Uint32Array(mesh.indices),
        gl.STATIC_DRAW,
      );
      let offset = 0;
      [3, 3, 3, 1, 2].forEach((count, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, count, gl.FLOAT, false, 48, offset);
        offset += count * 4;
      });
      gl.bindVertexArray(null);
      return { vao, vertices, indices, count: mesh.indices.length };
    }
    function drawMesh(mesh, first = 0, end = mesh.count) {
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, end - first, gl.UNSIGNED_INT, first * 4);
    }
    const token = upload(Geometry.coin());
    const cars = Rally.cars.map((_, i) => upload(Geometry.vehicle(i)));
    function build(track, points) {
      if (road) {
        gl.deleteBuffer(road.vertices);
        gl.deleteBuffer(road.indices);
        gl.deleteVertexArray(road.vao);
      }
      const data = Geometry.landscape(track, points);
      road = upload(data.mesh);
      starts = data.starts;
      tiles = data.tiles;
      segments = [];
      for (let i = 0; i < points.length - 1; i += 28) {
        const p = points[Math.min(i + 14, points.length - 1)];
        segments.push({
          x: p.x,
          z: p.z,
          start: starts[i],
          end: starts[Math.min(i + 28, starts.length - 1)],
          s: i * 2,
        });
      }
      shadowOrigin = null;
    }
    function textures() {
      // Tileable noise at three scales for asphalt, rock, clouds and water.
      const size = 512,
        pixels = new Uint8Array(size * size * 4);
      for (const [channel, cells] of [
        [0, 512],
        [1, 100],
        [2, 12],
      ]) {
        const values = Float32Array.from({ length: cells * cells }, () => Math.random() * 255);
        const lookup = (x, y) => values[(y % cells) * cells + (x % cells)];
        for (let y = 0; y < size; y++)
          for (let x = 0; x < size; x++) {
            const u = (x * cells) / size,
              v = (y * cells) / size,
              i = Math.floor(u),
              j = Math.floor(v);
            const a = lookup(i, j) * (1 - u + i) + lookup(i + 1, j) * (u - i);
            const b = lookup(i, j + 1) * (1 - u + i) + lookup(i + 1, j + 1) * (u - i);
            pixels[(y * size + x) * 4 + channel] = a * (1 - v + j) + b * (v - j);
          }
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    function initShadow() {
      depthTexture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, depthTexture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTexture, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    let photosReady = false;
    // Poly Haven CC0 textures, packed locally. Only High downloads these.
    function loadPhotos() {
      const layers = ['asphalt', 'asphalt_02', 'aerial_grass_rock', 'rock_face_03', 'sandy_gravel', 'snow_02'];
      const maps = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, maps);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, 512, 512, layers.length);
      let loaded = 0;
      layers.forEach((name, layer) => {
        const image = new Image();
        image.onload = () => {
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D_ARRAY, maps);
          gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, 512, 512, 1, gl.RGBA, gl.UNSIGNED_BYTE, image);
          if (++loaded === layers.length) {
            gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
            photosReady = true;
            canvas.dispatchEvent(new Event('texturesready'));
          }
        };
        image.src = 'racing/textures/' + name + '.webp';
      });
    }
    function prepare(quality) {
      if (programs[quality]) return programs[quality];
      const header = shared + '\n#define QUALITY ' + quality + '\n';
      const shaders = {
        objects: quality ? program(vertex, header + fragment) : program(fastVertex, fastFragment),
        sky: program(skyVertex, header + skyFragment),
      };
      if (quality && !programs[1] && !programs[2]) textures();
      if (quality === 2) {
        initShadow();
        loadPhotos();
        shaders.depth = program(shadowVertex, shared + 'void main(){}');
      }
      programs[quality] = shaders;
      return shaders;
    }
    let garage;
    function showroom(index, time, enter, swap, direction, quality) {
      if (!garage) garage = upload(Geometry.workshop());
      const shader = prepare(quality).objects,
        u = shader.uniforms;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.useProgram(shader.id);
      const aspect = canvas.width / canvas.height;
      const narrow = aspect <= 1.06;
      const eye = [0.25, 2.23 + enter * 1.5, 7.55 + enter * 2.55];
      const forward = unit(sub([0, 0.78, 0], eye)),
        right = unit(cross([0, 1, 0], forward)),
        up = cross(forward, right);
      const focal = narrow ? Math.min(aspect * 2.22, 1.65) : Math.min(aspect * 1.44, 2.75);
      const sun = unit([-0.45, 1, 0.61]);
      const vectors = {
        eye,
        rightAxis: right,
        upAxis: up,
        forwardAxis: forward,
        sun,
        shadowCenter: [500, 0, 500],
        shadowRight: [1, 0, 0],
        shadowUp: [0, 0, 1],
        groundCar: [0, 0, 0],
        skyColor: [0.12, 0.23, 0.39],
        haze: [0.8, 0.93, 1],
      };
      for (const [name, v] of Object.entries(vectors)) if (u[name]) gl.uniform3fv(u[name], v);
      gl.uniform2f(u.lens, focal / aspect, focal);
      gl.uniform1f(u.shift, narrow ? 0 : 0.36);
      gl.uniform1f(u.rise, narrow ? 0.17 : -0.055);
      gl.uniform1f(u.brake, 0);
      gl.uniform1f(u.boost, 0);
      if (quality === 2) {
        gl.uniform1i(u.shadows, 1);
        gl.uniform1i(u.photos, 2);
        gl.uniform1i(u.photosReady, 0);
      }
      gl.uniformMatrix3fv(u.basis, false, identity);
      gl.uniform3f(u.center, 0, 0, 0);
      drawMesh(garage);
      const theta = 0.82 + time * 0.21 + direction * swap * 0.79;
      const c = Math.cos(theta),
        s = Math.sin(theta);
      gl.uniformMatrix3fv(u.basis, false, [c, 0, -s, 0, 1, 0, s, 0, c]);
      gl.uniform3f(u.center, swap * direction * 1.35, 0, 0);
      drawMesh(cars[index]);
    }

    // Track-space particles stay where the wheels emitted them, even on a bank.
    const sparks = [],
      particleMesh = upload({
        data: new Float32Array(72 * 4 * 12),
        indices: Array.from({ length: 72 }, (_, i) => [0, 1, 2, 0, 2, 3].map((x) => i * 4 + x)).flat(),
      });
    const vertices = new Float32Array(72 * 4 * 12);
    let previous,
      stamp = 0,
      landings = 0;
    function particles(points, state, u, right, up) {
      if (state !== previous) {
        sparks.length = 0;
        stamp = state.time;
        landings = 0;
        previous = state;
      }
      const dt = Math.max(0, Math.min(0.1, state.time - stamp));
      stamp = state.time;
      const impact = state.landed !== landings;
      landings = state.landed;
      const n = impact ? 25 : state.boost ? Math.ceil(dt * 116) : state.skid > 0.78 ? Math.ceil(dt * 76) : 0;
      for (let j = 0; j < n && sparks.length < 72; j++) {
        const sign = j % 2 ? -1 : 1,
          jet = state.boost && !impact;
        sparks.push({
          s: state.s - 1.95,
          x: state.offset + sign * (0.7 + Math.random() * 0.24),
          y: state.jump + 0.21,
          dx: sign * (jet ? 1 : 2 + Math.random() * 5),
          dy: Math.random() * (impact ? 4.8 : 2),
          age: 0,
          life: 0.21 + Math.random() * 0.31,
          jet,
          color: jet ? (j % 3 ? [0.05, 0.77, 1] : [1, 1, 0.95]) : impact ? [1, 0.74, 0.28] : [0.74, 0.8, 0.87],
        });
      }
      let size = 0;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const a = sparks[i];
        a.age += dt;
        if (a.age >= a.life || a.s < 0) {
          sparks.splice(i, 1);
          continue;
        }
        a.x += a.dx * dt;
        a.y += a.dy * dt;
        a.dy -= dt * 5;
        const f = sample(points, a.s),
          p = at(f, a.x, Math.max(0.06, a.y));
        const r = (a.jet ? 0.078 : 0.12) * (1 - a.age / a.life);
        for (const [x, y] of [
          [-1, 0],
          [0, 1],
          [1, 0],
          [0, -1],
        ]) {
          const pos = move(move(p, right, x * r), a.jet ? f.forward : up, y * r * (a.jet ? 6 : 1));
          vertices.set([...pos, 0, 1, 0, ...a.color, 6, 0, 0], size);
          size += 12;
        }
      }
      if (!size) return;
      gl.uniformMatrix3fv(u.basis, false, identity);
      gl.uniform3f(u.center, 0, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, particleMesh.vertices);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices, 0, size);
      drawMesh(particleMesh, 0, size / 8);
    }

    function draw(track, points, state, index, flight, quality, rollout, effects = false) {
      const shaders = prepare(quality);
      let f = sample(points, state.s);
      const carPos = at(f, state.offset, (state.jump || 0) - (state.suspension || 0));
      const menu = flight !== null;
      const looping = points[Math.floor(state.s / 2)].loop;
      const gallery = track.gallery;
      const clearance = gallery
        ? Math.min(1, Math.max(0, gallery.start - state.s - 10, state.s - gallery.end - 30) / 80)
        : 1;
      let travel = menu && !looping ? clearance * (1 - Math.cos(flight * 0.27)) : 0;
      for (const l of track.loops) {
        travel *= Math.min(1, Math.abs(state.s - l.start) / 75, Math.abs(state.s - l.end) / 75);
      }
      const orbit = Math.min(1, rollout / 5);
      const chase = menu ? 9 + 8 * travel : 8 + orbit * 2;
      const lift = menu ? 3.9 + 3.3 * travel : 3.1 + orbit * 1.8;
      const sway = menu ? Math.sin(flight * 0.32) * 2.3 : orbit * 5;
      const height = state.jump || 0;
      const follow = 0.62;
      const eye = at(f, state.offset + sway, lift + height * follow, -chase);
      const target = at(
        f,
        state.offset * 0.84,
        1.05 + height * (follow + 0.08) + (state.tilt || 0) * 2,
        menu ? 3 : 5,
      );
      // Follow the helix from slightly behind the car's heading to show its yaw.
      if (looping) {
        const trailing = sample(points, state.s - 5);
        const weight = Math.min(1, (state.s - looping.start) / 12, (looping.end - state.s) / 12);
        for (let k = 0; k < 3; k++) eye[k] += weight * chase * (f.forward[k] - trailing.forward[k]) * 0.45;
      }
      const forward = unit(sub(target, eye));
      const right = unit(cross(f.up, forward)),
        up = cross(forward, right);
      const aspect = canvas.width / canvas.height;
      const focal = Math.min(1.66, 1.25 * aspect + 0.45);
      const azimuth = [0.51, -0.76, 1.3, -0.24, -1.2, 1.9, 0.86, -0.92, 0.17, 1.25][track.index];
      const elevation = [0.42, 0.53, 0.74, 0.19, 0.51, 0.68, 0.28, 0.33, 0.38, 0.13][track.index];
      const sun = unit([Math.sin(azimuth), elevation, Math.cos(azimuth)]);
      const shadowRight = unit(cross([0, 1, 0], sun)),
        shadowUp = cross(sun, shadowRight);
      const [skyColor, haze] = skies[track.index];
      let first = state.s - 85,
        last = state.s + distance;
      for (const zone of [...track.loops, ...track.flyovers]) {
        if (state.s >= zone.start - 100 && state.s < zone.end + 100) {
          first = Math.min(first, zone.start - 84);
          last = Math.max(last, zone.end + 80);
        }
      }
      // Spatial batches keep a crossing or switchback visible even when
      // its other branch is hundreds of metres away in race order.
      function world(shadow) {
        let first = -1,
          last = -1;
        const visible = (o, r) => {
          const x = o.x - eye[0],
            z = o.z - eye[2];
          const along = x * forward[0] + z * forward[2];
          if (shadow) return x * x + z * z < 230 ** 2;
          if (x * x + z * z > (distance + r) ** 2) return false;
          if (looping || Math.abs(forward[1]) > 0.46) return true;
          return (
            along > -r - 28 &&
            Math.abs(x * right[0] + z * right[2]) <
              (Math.max(0, along) * aspect * (menu ? 1.5 : 1)) / focal + 2 * r + 44
          );
        };
        for (const group of [tiles, segments]) {
          for (const o of group) {
            if (!visible(o, group === tiles ? 58 : 38)) continue;
            if (o.start !== last) {
              if (first >= 0) drawMesh(road, first, last);
              first = o.start;
            }
            last = o.end;
          }
        }
        if (first >= 0) drawMesh(road, first, last);
      }
      const setCamera = (shader) => {
        gl.useProgram(shader.id);
        const u = shader.uniforms;
        const vectors = {
          eye,
          rightAxis: right,
          upAxis: up,
          forwardAxis: forward,
          sun,
          shadowRight,
          shadowUp,
          shadowCenter: shadowOrigin || carPos,
          groundCar: at(f, state.offset),
          skyColor,
          haze,
        };
        for (const [name, value] of Object.entries(vectors)) if (u[name]) gl.uniform3fv(u[name], value);
        gl.uniform2f(u.lens, focal / aspect, focal);
        if (u.rise) gl.uniform1f(u.rise, 0);
        const offset = menu && aspect > 1 ? 0.37 : 0;
        gl.uniform1f(u.shift, aspect > 1.25 && rollout ? Math.min(1, rollout * 2) * 0.41 : offset);
        gl.uniform1f(u.season, ['sunset', 'coast'].includes(track.theme) ? 1 : track.theme === 'alpine' ? 2 : 0);
        return u;
      };
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      if (quality === 2 && (!shadowOrigin || Math.hypot(...sub(carPos, shadowOrigin)) > 68)) {
        shadowOrigin = carPos;
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.viewport(0, 0, 2048, 2048);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        setCamera(shaders.depth);
        world(true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      const u = setCamera(shaders.objects);
      if (quality === 2) {
        gl.uniform1i(u.shadows, 1);
        gl.uniform1i(u.photos, 2);
        gl.uniform1i(u.photosReady, photosReady ? 1 : 0);
        gl.uniform1f(u.groundLayer, track.theme === 'desert' ? 4 : track.theme === 'alpine' ? 5 : 2);
      }
      gl.uniform1f(u.width, track.width);
      gl.uniform1f(u.brake, state.braking ? 1 : 0);
      gl.uniform1f(u.boost, state.boost ? 1 : 0);
      gl.uniformMatrix3fv(u.basis, false, identity);
      gl.uniform3f(u.center, 0, 0, 0);
      world(false);
      track.coins.forEach((coin, i) => {
        if (state.picked & (1 << i) || coin.s < first || coin.s > last) return;
        const road = sample(points, coin.s);
        const phase = (flight ?? state.time) * 2.6 + i;
        const side = unit(move(road.right, road.forward, 0.82 * Math.sin(phase)));
        const normal = cross(side, road.up);
        gl.uniform3fv(u.center, at(road, coin.x, 1.55 + Math.sin(phase) * 0.15));
        gl.uniformMatrix3fv(u.basis, false, [...side, ...road.up, ...normal]);
        drawMesh(token);
      });
      const yaw = state.steer * 0.065 + (state.lateral || 0) / Math.max(state.speed || 0, 20);
      const nose = (state.tilt || 0) - (state.suspension || 0) * 0.16;
      const carForward = unit(move(move(f.forward, f.right, yaw), f.up, nose));
      const carRight = unit(cross(f.up, carForward));
      const carUp = cross(carForward, carRight);
      gl.uniformMatrix3fv(u.basis, false, [...carRight, ...carUp, ...carForward]);
      gl.uniform3fv(u.center, carPos);
      drawMesh(cars[index]);
      if (effects && !menu && !rollout) particles(points, state, u, right, up);
      else previous = null;
      setCamera(shaders.sky);
      gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const software = info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    return { build, draw, showroom, software };
  }
  return { create, names };
})();
