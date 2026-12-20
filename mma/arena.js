import * as T from './lib/three.module.min.js'
import { fighter, firstPersonArms } from './rig.js?v=6'
import { clamp, build } from './fight.js?v=4'
const V = (...a) => new T.Vector3(...a)
const pi = Math.PI
function canvasMap(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function mat(c, w) {
  c.fillStyle = '#131016'
  c.fillRect(0, 0, w, w)
  c.translate(w / 2, w / 2)
  c.scale(w / 12, w / 12)
  const path = (r, color, line) => {
    c.strokeStyle = color
    c.lineWidth = line
    c.beginPath()
    for (let i = 0; i < 8; i++)
      c.lineTo(r * Math.sin(((i + 0.5) * pi) / 4), r * Math.cos(((i + 0.5) * pi) / 4))
    c.closePath()
    c.stroke()
  }
  c.clearRect(-6, -6, 12, 12)
  path(6.36, '#1a1f2d', 0.08)
  c.fillStyle = '#151b28'
  c.fill()
  path(5.53, '#e81522', 0.19)
  c.fillStyle = '#e5e0da'
  c.fill()
  path(4.11, '#d61524', 0.047)
  path(3.99, '#171418', 0.071)
  c.textAlign = 'center'
  c.fillStyle = '#272124'
  path(1.03, '#ffcb19', 0.077)
  c.fill()
  path(0.94, '#ffcb19', 0.023)
  c.fillStyle = '#ffce12'
  c.font = '900 .416px sans-serif'
  c.fillText('TMMA', 0, 0.1)
  c.font = 'italic 900 .105px sans-serif'
  c.fillStyle = '#edf3ff'
  c.fillText('FIGHT CHAMPIONSHIP', 0, 0.29)
  path(1.29, '#222737', 0.049)
  path(1.35, '#ec1f49', 0.025)
  for (let j = 0; j < 24; j++) {
    c.fillStyle = j % 3 === 0 ? '#cc1a44' : '#273044'
    c.fillRect(-0.012, 1.41, 0.024, 0.12)
    c.rotate(pi / 12)
  }
  const logos = [
    'VOLT FANG',
    'COLD RIDGE',
    'TITANWAY',
    'OCTOFUEL',
    'VOLT FANG',
    'COLD RIDGE',
    'TITANWAY',
    'OCTOFUEL',
  ]
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 4 === 2 ? '#171415' : '#ce1420'
    if (i % 2) {
      c.fillRect(-1, -4.67, 2, 0.42)
      c.fillStyle = '#fff'
    }
    c.font = '900 .25px sans-serif'
    c.fillText(logos[i], 0, -4.37)
    if (!(i % 4)) {
      c.fillStyle = '#231e20'
      c.font = '900 .318px sans-serif'
      c.fillText('TECHNICAL MMA', 0, -2.58)
      c.font = 'bold .089px sans-serif'
      c.fillText('P R E S E N T E D   B Y   A A R O N C L O U D', 0, -2.39)
    }
    c.rotate(pi / 4)
  }
}
function banner(c, w, h) {
  c.fillStyle = '#09060a'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffca42'
  c.fillRect(0, 1, w, 3)
  c.fillRect(0, h - 4, w, 3)
  c.textAlign = 'center'
  c.font = 'italic 900 46px sans-serif'
  c.fillText('VOLT FANG        TECHNICAL MMA         TITANWAY', w / 2, h * 0.64)
}
function fence(c, w) {
  c.strokeStyle = '#0b1020'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(w, w)
  c.moveTo(w, 0)
  c.lineTo(0, w)
  c.stroke()
}
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const ring = new T.RingGeometry(0.45, 0.49, 24)
function mesh(scene, g, m, x, y, z) {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  scene.add(o)
  return o
}
const unlit = (color, map = null) => new T.MeshBasicMaterial({ color, map, side: T.DoubleSide })
const teamColors = ['#1265ff', '#f70d43', '#d0fb48'].map((c) => unlit(c))
function batch(scene, list, geo = cube) {
  const m = new T.InstancedMesh(geo, unlit('white'), list.length),
    o = new T.Object3D()
  list.forEach(([x, y, z, w, h, d, col, theta = 0, roll = 0, pitch = 0], i) => {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(pitch, theta, roll, 'YXZ')
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
    m.setColorAt(i, new T.Color(col))
  })
  scene.add(m)
  return m
}
// Tables, access stairs, apron and overhead lighting share instanced batches.
function ringside(scene, batch) {
  const steel = [],
    bulbs = [],
    seats = [],
    crowd = new T.Group()
  scene.add(crowd)
  mesh(
    scene,
    new T.CylinderGeometry(6.39, 6.44, 0.86, 8, 1, false, pi / 8),
    new T.MeshStandardMaterial({ color: '#191e2b' }),
    0,
    -0.44,
    0,
  )
  mesh(scene, new T.CylinderGeometry(14, 14, 0.1, 32), unlit('#111623'), 0, -0.94, 0)
  const rail = '#596479',
    black = '#151b26'
  const fans = [[], [], []]
  for (let side = 0; side < 8; side++) {
    const a = (side * pi) / 4,
      s = Math.sin(a),
      c = Math.cos(a)
    const put = (list, x, y, z, w, h, d, col, roll = 0, pitch = 0) =>
      list.push([s * z + c * x, y, c * z - s * x, w, h, d, col, a, roll, pitch])
    for (const y of [6.8, 7.12])
      for (const r of [4.2, 4.48]) put(steel, 0, y, r, 2 * r * 0.831, 0.045, 0.045, rail)
    for (let j = -5; j <= 5; j++) {
      put(steel, j * 0.317, 6.96, 4.2, 0.028, 0.46, 0.032, rail, j % 2 ? 0.78 : -0.78)
      if (j % 2 === 0) {
        put(steel, j * 0.32, 6.62, 4.32, 0.23, 0.38, 0.25, black, 0, 0.39)
        put(
          bulbs,
          j * 0.32,
          6.435,
          4.245,
          0.198,
          0.031,
          0.212,
          side % 2 ? '#f5faff' : '#bddfff',
          0,
          0.39,
        )
      }
    }
    for (const x of [-1.55, 1.55]) put(steel, x, 8, 4.36, 0.033, 1.94, 0.033, rail)
    put(steel, 0, -0.06, 5.89, 4.91, 0.07, 0.12, rail)
    if (side % 4 === 0) {
      for (let k = 0; k < 4; k++) {
        put(steel, 0, -0.2 - 0.21 * k, 6.06 + 0.24 * k, 1.65, 0.17, 0.33, black)
        put(bulbs, 0, -0.123 - 0.21 * k, 6.22 + 0.24 * k, 1.65, 0.022, 0.018, '#8899b2')
      }
    } else {
      put(steel, 0, -0.13, 6.38, 3.88, 0.083, 0.57, '#394158')
      for (const x of [-1.7, 1.7]) put(steel, x, -0.51, 6.38, 0.067, 0.75, 0.48, black)
      for (let j = -1; j <= 1; j++) {
        const u = j * 1.15
        put(steel, u, 0.026, 6.34, 0.39, 0.26, 0.035, black, 0, -0.27)
        put(bulbs, u, 0.026, 6.362, 0.35, 0.22, 0.017, '#87b8dc', 0, -0.27)
        put(steel, u, -0.35, 6.91, 0.46, 0.08, 0.47, black)
        put(steel, u, -0.11, 7.11, 0.46, 0.5, 0.07, '#293043')
      }
    }
    for (let j = 0; j < 5; j++) {
      const r = 7.55 + j * 0.74,
        y = 0.42 + j * 0.395
      put(seats, 0, y - 0.59, r, r * 0.824, 0.42, 0.754, '#141b29')
      for (let k = -Math.floor(r * 0.7); k <= Math.floor(r * 0.7); k++) {
        const u = k * 0.546
        if (Math.abs(u - 2.34) < 0.29) continue
        put(seats, u, y + 0.05, r + 0.18, 0.46, 0.53, 0.081, '#26304a')
        const seed = Math.abs(Math.sin((side * 863 + j * 31 + k) * 5.224)),
          h = 0.87 + seed * 0.22
        put(
          fans[(k + 32 + j) % 3],
          u,
          y,
          r,
          0.95,
          h,
          0.94,
          ['#89313c', '#355182', '#4d5263', '#9d8773', '#253453', '#796392'][Math.floor(seed * 5.999)],
        )
      }
    }
  }
  batch(scene, steel)
  batch(scene, bulbs)
  const chairs = batch(scene, seats)
  // A seated silhouette with shoulders, knees, hair and raised forearms.
  function spectator(cheer) {
    const pos = [],
      colors = [],
      idx = []
    function shape(x, y, z, w, h, d, col, slant = 0) {
      const start = pos.length / 3
      for (const [height, size] of [
        [0, 0.82],
        [0.78, 1],
        [1, 0.63],
      ])
        for (let i = 0; i < 4; i++) {
          const t = (i * 2 * pi) / 4,
            shade = height === 0 ? 0.48 : 1
          pos.push(
            x + slant * height + w * size * Math.sin(t),
            y + h * height,
            z + d * size * Math.cos(t),
          )
          colors.push(...col.map((v) => v * shade))
          const n = start + i,
            b = start + ((i + 1) % 4)
          if (height === 0)
            for (const m of [0, 4]) idx.push(n + m, b + m, n + 4 + m, n + 4 + m, b + m, b + m + 4)
        }
      idx.push(start + 8, start + 9, start + 10, start + 8, start + 10, start + 11)
    }
    const skin = [2.4, 1.55, 1.04],
      cloth = [0.58, 0.59, 0.64]
    shape(0, -0.14, 0, 0.23, 0.52, 0.14, cloth)
    shape(0, 0.38, -0.024, 0.111, 0.212, 0.11, skin)
    shape(0, 0.521, -0.01, 0.116, 0.091, 0.116, [0.19, 0.14, 0.14])
    for (const i of [-1, 1]) {
      shape(
        i * 0.2,
        cheer ? 0.29 : -0.065,
        -0.052,
        0.057,
        cheer ? 0.46 : 0.34,
        0.066,
        skin,
        i * (cheer ? 0.16 : 0.013),
      )
      if (cheer) shape(i * 0.106, -0.32, -0.144, 0.09, 0.27, 0.17, [0.13, 0.17, 0.25])
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(idx)
    return g
  }
  const normal = spectator(false)
  fans.forEach((list, i) => {
    const m = batch(crowd, list, i === 2 ? spectator(true) : normal)
    m.material.vertexColors = true
    m.material.color.setScalar(0.39)
  })
  crowd.userData.chairs = chairs
  return crowd
}

function venue(scene) {
  const floor = mesh(
    scene,
    plane,
    new T.MeshLambertMaterial({
      map: canvasMap(1536, 1536, mat),
    }),
    0,
    0,
    0,
  )
  floor.rotation.x = -pi / 2
  floor.scale.set(12, 12, 1)
  // Clip the corners to the octagonal apron.
  floor.material.alphaTest = 0.5
  floor.material.color.set('#ede8e5')
  floor.receiveShadow = true
  const walls = [],
    lights = [],
    detail = []
  const net = canvasMap(64, 64, fence)
  net.wrapS = net.wrapT = T.RepeatWrapping
  net.repeat.set(32, 16)
  const leds = canvasMap(1024, 128, banner)
  for (let i = 0; i < 8; i++) {
    const theta = (i * pi) / 4,
      s = Math.sin(theta),
      c = Math.cos(theta)
    const wall = new T.Group()
    lights.push([5.34 * s, 0.012, 5.34 * c, 4.43, 0.09, 0.24, '#fa0b22', theta])
    lights.push([5.5 * s, -0.005, 5.5 * c, 4.55, 0.06, 0.12, '#8a0013', theta])
    for (let step = 0; step < 13; step++)
      lights.push([
        s * (7 + step * 0.54) + c * 2.34,
        step * 0.272,
        c * (7 + step * 0.54) - s * 2.34,
        0.21,
        0.034,
        0.12,
        '#ffcd40',
        theta,
      ])
    scene.add(wall)
    walls.push(wall)
    wall.rotation.y = theta
    wall.position.set(5.1 * s, 0, 5.1 * c)
    const panel = mesh(
      wall,
      plane,
      new T.MeshBasicMaterial({
        map: net,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
      0,
      1.08,
      0,
    )
    panel.scale.set(4.24, 2.16, 1)
    for (const y of [0.095, 2.17])
      mesh(wall, cube, unlit('#101527'), 0, y, 0).scale.set(4.25, 0.14, 0.135)
    const col = '#19151a'
    mesh(wall, cube, unlit('#59030b'), 0, 0.22, 0).scale.set(4.21, 0.15, 0.14)
    mesh(wall, cube, new T.MeshStandardMaterial({ color: col }), 2.11, 1.15, 0).scale.set(
      0.24,
      2.3,
      0.24,
    )
    const ad = mesh(scene, plane, unlit('white', leds), 12 * s, 3.52, 12 * c)
    ad.rotation.y = theta + pi
    ad.scale.set(9.96, 0.94, 1)
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.86
      lights.push([12 * s + u * c, 4.17, 12 * c - u * s, 0.74, 0.045, 0.08, '#ffdc68', theta])
      for (let k = 0; k < 3; k++)
        detail.push([
          10 * s + u * 0.72 * c,
          5.31 + k * 0.2,
          10 * c - u * 0.72 * s,
          0.39,
          0.124,
          0.18,
          k === 2 ? '#ffe577' : '#463830',
          theta,
        ])
    }
  }
  // A single baked tier keeps the small-device stands occupied without extra character rigs.
  const fans = canvasMap(1024, 256, (c, w, h) => {
    c.fillStyle = '#090609'
    c.fillRect(0, 0, w, h)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 32; col++) {
        const x = (col + Math.random() * 0.55) * 33,
          y = 28 + row * 48 + Math.random() * 11
        const skin = ['#915a43', '#7a4f3c', '#41221d', '#af7252'][Math.floor(Math.random() * 4)]
        c.fillStyle = skin
        c.beginPath()
        c.ellipse(x, y, 7, 9, 0, 0, 2 * pi)
        c.fill()
        c.fillStyle = '#110d11'
        c.beginPath()
        c.arc(x, y - 3, 7, pi, 0)
        c.fill()
        c.fillStyle = ['#102044', '#471416', '#262225', '#442929', '#181619', '#3d3b38'][
          Math.floor(Math.random() * 6)
        ]
        c.beginPath()
        c.ellipse(x, y + 32, 16, 23, 0, 0, 2 * pi)
        c.fill()
        if (Math.random() < 0.29) {
          c.strokeStyle = skin
          c.lineWidth = 4
          for (const j of [-1, 1]) {
            c.beginPath()
            c.moveTo(x + j * 12, y + 22)
            c.lineTo(x + j * 19, y - 8)
            c.stroke()
          }
        }
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, 256)
    shade.addColorStop(0, '#000d')
    shade.addColorStop(1, '#0003')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
  })
  const seats = new T.Group()
  scene.add(seats)
  for (let i = 0; i < 8; i++) {
    const t = (i * pi) / 4,
      seat = mesh(seats, plane, unlit('white', fans), 8.34 * Math.sin(t), 1.55, 8.34 * Math.cos(t))
    seat.rotation.y = t + pi
    seat.scale.set(6.94, 3.2, 1)
  }
  const billboard = canvasMap(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#080508'
    ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffcb26'
    ctx.font = '900 117px sans-serif'
    ctx.fillText('TMMA', w / 2, 225)
    ctx.fillStyle = 'white'
    ctx.font = '900 75px sans-serif'
    ctx.fillText('TECHNICAL MMA', w / 2, 330)
  })
  for (let j = 0; j < 4; j++) {
    const t = (j * pi) / 2
    const panel = mesh(
      scene,
      plane,
      unlit('white', billboard),
      12.65 * Math.sin(t),
      5.88,
      12.65 * Math.cos(t),
    )
    panel.rotation.y = t + pi
    panel.scale.set(6.1, 3.05, 1)
  }
  batch(scene, lights)
  return {
    seats,
    walls,
    crowd: ringside(scene, batch),
    detail: batch(scene, detail),
  }
}
export function arena(canvas) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(43, 1, 0.035, 60)
  scene.background = new T.Color('#080e1c')
  scene.fog = new T.FogExp2('#101932', 0.049)
  const environment = new T.Group()
  scene.add(environment, cam)
  const set = venue(environment),
    arenaColor = scene.background
  const refBuild = build({
    height: 181,
    skin: 1,
    hair: 0,
    beard: 3,
    shorts: 2,
    gloves: 2,
    trim: 2,
    wrap: 2,
  })
  const ref = fighter(scene, refBuild, false, true)
  let orbit = 0,
    heading = 0,
    arms = null,
    owner = -1
  const studioLight = new T.DirectionalLight(0xffe1bf, 2.65)
  studioLight.position.set(-3, 3, 4)
  scene.add(studioLight)

  const main = new T.DirectionalLight(0xfff3df, 2.35)
  main.position.set(2, 8, 3)
  scene.add(main)
  Object.assign(main.shadow.camera, {
    left: -6,
    right: 6,
    top: 6,
    bottom: -6,
    near: 0.5,
    far: 20,
  })
  main.shadow.normalBias = 0.009
  main.shadow.bias = -0.00023
  const rim = new T.DirectionalLight(0x709fff, 2.6)
  rim.position.set(-3, 2, -4)
  const edge = new T.DirectionalLight(0xff5169, 1.6)
  edge.position.set(5, 1, -2)
  const fill = new T.HemisphereLight(0xf4f6ff, 0xd2c8de, 1.85)
  scene.add(rim, edge, fill)
  const blob = canvasMap(64, 64, (c) => {
    let g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#07122baa')
    g.addColorStop(1, '#07122b00')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const fx = new T.InstancedMesh(cube, unlit('#fff6bd'), 64)
  fx.count = 0
  fx.frustumCulled = false
  scene.add(fx)
  let rigs = [],
    particles = [],
    renderer,
    quality = -1,
    prevScene = '',
    look = V(),
    shake = 0,
    last = 0
  function configure(q) {
    if (quality === q) return
    quality = q
    // A single context, with multisampled render targets on the upper presets.
    if (!renderer) {
      renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'low-power',
      })
    }
    renderer.shadowMap.enabled = main.castShadow = q >= 2
    renderer.shadowMap.type = q === 3 ? T.PCFSoftShadowMap : T.PCFShadowMap
    if (main.shadow.map) {
      main.shadow.map.dispose()
      main.shadow.map = null
    }
    main.shadow.mapSize.setScalar(q === 3 ? 2048 : 1024)
    set.crowd.visible = q > 0
    set.detail.visible = q >= 2
    edge.visible = q >= 2
    rim.intensity = q ? 2.5 : 1.4
    renderer.setPixelRatio(Math.min([0.75, 1, 1.35, 1.75][q], devicePixelRatio * (q >= 2 ? 1.4 : 1)))
    post?.dispose()
    post = null
    if (q >= 2 && renderer.capabilities.isWebGL2) {
      post = new T.WebGLRenderTarget(1, 1, { samples: q === 3 ? 4 : 2 })
      post.texture.colorSpace = T.SRGBColorSpace
      screen.material.map = post.texture
      screen.material.needsUpdate = true
    }
    resize()
  }
  let post = null
  const output = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2),
    screen = mesh(output, plane, unlit('white'), 0, 0, -1)
  screen.scale.set(2, 2, 1)
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    renderer.setSize(w, h, false)
    post?.setSize(canvas.width, canvas.height)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  function reset(s) {
    if (arms) {
      arms.dispose()
      cam.remove(arms.root)
    }
    arms = null
    owner = -1
    for (const r of rigs) scene.remove(r.root, r.shadow, r.marker)
    for (const r of rigs) {
      r.dispose()
      r.shadow.material.dispose()
    }
    rigs = s.people.map((a) => {
      const r = fighter(scene, a.b, s.mode === 'bare')
      r.marker = mesh(scene, ring, teamColors[a.team], 0, 0.018, 0)
      r.marker.rotation.x = -pi / 2
      r.shadow = mesh(
        scene,
        plane,
        new T.MeshBasicMaterial({
          map: blob,
          transparent: true,
          depthWrite: false,
        }),
        0,
        0.012,
        0,
      )
      r.shadow.rotation.x = -pi / 2
      r.shadow.scale.set(1.24, 1.13, 1)
      return r
    })
    shake = last = 0
    particles = []
    prevScene = ''
    orbit = 0
  }
  function draw(s, id, view, dt, sensitivity, cfg = {}, clock = 0) {
    const aerial = ['Fly', 'Wait', 'Class', 'Enter'].includes(view),
      lineup = ['Tape', 'Win', 'Podium'].includes(view),
      cinematic =
        aerial ||
        lineup ||
        view === 'Replay' ||
        view === 'Finish' ||
        view === 'Break' ||
        view === 'Count'
    const a = s.people[id],
      t = s.people[a.target],
      menu = ['menu', 'build', 'prep'].includes(view),
      fp = view === 'Eyes',
      ground = ['top', 'bottom'].includes(a.mode)
    environment.visible = !menu
    scene.background = menu ? null : arenaColor
    studioLight.visible = menu || lineup
    const portraitLight = view === 'menu'
    // A strong overhead key in the portrait, a cool fill in the studio.
    fill.intensity = portraitLight ? 0.95 : menu ? 1.08 : 1.56
    fill.groundColor.setHex(portraitLight ? 0x8b3944 : 0xd2c8de)
    rim.intensity = menu ? (portraitLight ? 3.45 : 3.4) : quality ? 2.5 : 1.4
    rim.color.setHex(portraitLight ? 0xffebdc : 0x709fff)
    studioLight.intensity = portraitLight ? 1.13 : menu ? 1.88 : 2.65
    set.crowd.visible = quality > 0 && cfg.crowd !== false
    set.crowd.userData.chairs.visible = quality > 0 || cfg.crowd === false
    set.seats.visible = quality === 0 && cfg.crowd !== false
    if (set.crowd.visible && !menu)
      set.crowd.children.forEach((row, j) => {
        row.position.y =
          0.022 * Math.sin(s.elapsed * 3.72 + j * 2) + (j === 2 ? 0.067 * Math.min(1, shake * 9) : 0)
      })
    set.detail.visible = quality >= 2 && cfg.glow !== false
    renderer.shadowMap.enabled = main.castShadow = quality >= 2 && cfg.shadows !== false
    edge.visible = quality >= 2 && cfg.glow !== false
    main.intensity = portraitLight ? 3.6 : menu ? 2.8 : 2.65
    if (quality >= 2) {
      main.intensity *= 0.93
      edge.intensity = menu ? 0.72 : 1.45
      rim.intensity *= 0.88
      fill.intensity *= 0.89
    }
    const winner = s.end?.winner ?? -1
    const refLift = clamp((clock - (s.end?.reason === 'Judges’ decision' ? 4.9 : 1.2)) * 1.3)
    const rx = (a.x + t.x) / 2,
      rz = (a.z + t.z) / 2,
      rot = view === 'Replay' ? clock * 0.43 : orbit
    ref.root.visible = !menu && !['Tape', 'Podium', 'Wait', 'Class', 'Fly'].includes(view)
    if (ref.root.visible) {
      const ceremony = view === 'Win',
        stopping = view === 'Finish'
      const x = ceremony ? 0 : clamp(rx - Math.sin(rot) * (stopping ? 1.2 : 2.95), -3.56, 3.56)
      const z = ceremony ? 0 : clamp(rz - Math.cos(rot) * (stopping ? 1.2 : 2.95), -3.56, 3.56)
      ref.update(
        {
          ...a,
          x,
          z,
          yaw: ceremony ? 0 : Math.atan2(rx - x, rz - z),
          mode: 'free',
          guard: '',
          b: refBuild,
          lead: 0,
          down: 0,
          ko: false,
          move: '',
          lean: 0,
          bend: stopping ? 1 : 0,
          loose: 0,
          ref: true,
          relax: true,
          raise: ceremony && winner >= 0 ? refLift : 0,
          raiseSide: winner ? 1 : -1,
          emote: 0,
          gesture: 0,
          pace: ceremony ? 0 : 0.29,
          step: s.elapsed * 6,
          hurt: 0,
          sway: 0,
          recoil: 0,
        },
        s.elapsed,
        dt,
      )
    }
    if (fp && owner !== id) {
      if (arms) {
        arms.dispose()
        cam.remove(arms.root)
      }
      arms = firstPersonArms(cam, a.b, s.mode === 'bare')
      owner = id
    }
    if (arms) arms.root.visible = fp && !a.down
    ref.quality(quality >= 2)
    rigs.forEach((r, i) => {
      r.quality(quality >= 2)
      const f = s.people[i]
      r.root.visible = menu ? i === 0 : !fp || i !== id
      if (
        (aerial && view !== 'Enter') ||
        (lineup && i > 1) ||
        (view === 'Podium' && i !== (winner < 0 ? id : winner))
      )
        r.root.visible = false
      if (view === 'menu' && cfg.model === false) r.root.visible = false
      r.face.visible = !fp || i !== id
      if (!menu || i === 0)
        r.update(
          menu
            ? {
                ...f,
                preview: true,
                guard: view === 'prep' && Math.sin(s.elapsed * 2.4) > 0.23 ? 'high' : '',
                portrait: view === 'menu' || (view === 'build' && f.appearance),
              }
            : lineup
              ? {
                  ...f,
                  down: 0,
                  ko: false,
                  x:
                    view === 'Podium'
                      ? 0
                      : (i ? 1 : -1) *
                        (view === 'Win' ? 0.97 : -(cam.aspect < 1 ? 0.5 : 0.592 * cam.aspect)),
                  z: 0,
                  yaw: view === 'Tape' ? (i ? 0.14 : -0.14) : 0,
                  pace: 0,
                  mode: 'free',
                  move: '',
                  guard: '',
                  lean: 0,
                  bend: 0,
                  relax: view !== 'Tape',
                  recoil: 0,
                  sway: 0,
                  hurt: 0,
                  emote: 0,
                  gesture: view === 'Podium' ? f.gesture : 0,
                  raise: i === winner ? (view === 'Podium' ? 1 : view === 'Win' ? refLift : 0) : 0,
                  raiseSide: view === 'Win' ? (i ? -1 : 1) : undefined,
                }
              : {
                  ...f,
                  carried: s.people[f.pair]?.lift || 0,
                  relax: !!s.rest,
                  rearHold: s.people[f.pair]?.grip === 3,
                  rivalGrip: s.people[f.pair]?.grip || 0,
                  yaw: f.yaw + (s.people[f.pair]?.grip === 3 ? pi : 0),
                },
          s.elapsed + (cinematic && !['Replay', 'Finish'].includes(view) ? clock : 0),
          dt,
        )
      r.marker.visible = !cinematic && s.people.length > 2 && !f.ko
      r.marker.position.set(f.x, 0.019, f.z)
      r.marker.material = teamColors[f.id === id ? 2 : f.team]
      r.marker.scale.setScalar(f.id === id || a.target === i ? 1.18 : 0.82)
      r.shadow.position.set(r.root.position.x, 0.01, r.root.position.z)
      r.shadow.visible = r.root.visible && view !== 'menu'
    })
    const eye = V(),
      focus = V(),
      angle = a.yaw,
      dir = V(Math.sin(angle), 0, Math.cos(angle)),
      side = V(-dir.z, 0, dir.x),
      center = V((a.x + t.x) * 0.5, ground ? 0.58 : 1, (a.z + t.z) * 0.5)
    let fov = 43
    if (menu) {
      // Shift projection instead of rotating the camera to keep the portrait undistorted.
      const narrow = canvas.clientWidth <= 760,
        portrait = view === 'menu',
        zoom = view === 'build' ? a.zoom : 0
      const height = a.b.height / 180
      const close = portrait && !a.training && !narrow
      const framing = portrait
        ? close
          ? 1.15 * height
          : 1.39
        : zoom === 1
          ? 1.01 * height
          : zoom === 2
            ? 1.55
            : zoom === 3
              ? 1.42
              : 2.92 + Math.max(0, height - 1) * 2.4
      const targetX = narrow
        ? portrait
          ? 0.68
          : view === 'prep'
            ? 0.74
            : 0.5
        : view === 'prep' || view === 'build'
          ? zoom === 1
            ? 0.815
            : 0.847
          : a.training
            ? 0.848
            : 0.713
      const targetY = narrow ? (portrait ? 0.4 : 0.21) : portrait ? 0.565 : 0.505
      const frame = narrow ? (portrait ? 2.48 : framing * 3.18) : framing
      const y =
        (portrait
          ? close
            ? 1.42
            : 1.25
          : zoom === 1
            ? 1.548
            : zoom === 2
              ? 1.29
              : zoom === 3
                ? 0.59
                : 1.01) * height
      eye.set(a.x, y, frame / (2 * Math.tan((fov * pi) / 360)))
      focus.set(a.x, y, 0)
      cam.setViewOffset(
        1000 * cam.aspect,
        1000,
        (0.5 - targetX) * 1000 * cam.aspect,
        (0.5 - targetY) * 1000,
        1000 * cam.aspect,
        1000,
      )
    } else if (aerial) {
      const yaw = clock * 0.148 + (view === 'Class' ? 0.68 : view === 'Enter' ? -1.1 : 0),
        r = view === 'Class' ? 9.2 : 12.4
      eye.set(r * Math.sin(yaw), view === 'Class' ? 6.3 : 11.4, r * Math.cos(yaw))
      focus.set(0, 0, 0)
      fov = cam.aspect < 1 ? 78 : 51
    } else if (lineup) {
      eye.set(0, 1.28, view === 'Tape' ? 2.94 : view === 'Win' ? 4.53 - clamp(clock / 5) * 0.31 : 3.73)
      focus.set(0, view === 'Win' ? 0.92 : view === 'Tape' ? 1.19 : 1.06, 0)
      fov = cam.aspect < 1 ? (view === 'Win' ? 79 : view === 'Tape' ? 59 : 43) : 37
      if (cam.aspect < 1 && view === 'Tape') focus.y = 1.79
      if (cam.aspect < 1 && view === 'Podium') {
        eye.x = -0.38
        focus.x = -0.38
      }
    } else if (view === 'Count' || view === 'Break') {
      const corner = view === 'Break',
        back = corner ? 4.4 : 1.73
      eye
        .set(a.x, corner ? 4.43 : 2.01, a.z)
        .addScaledVector(dir, -back)
        .addScaledVector(side, corner ? Math.sin(s.rest * 0.23) * 2.35 : 0.66)
      focus.copy(center)
      focus.y = corner ? 0.49 : 0.82
      fov = corner ? 56 : 64
    } else if (view === 'Finish') {
      eye
        .copy(center)
        .add(V(2.8 * Math.cos(clock * 0.73), 2 + clock * 0.77, 2.8 * Math.sin(clock * 0.73)))
      focus.copy(center)
      focus.y = 0.5
      fov = 53
    } else if (view === 'Replay') {
      const turn =
        Math.atan2(a.z - t.z, t.x - a.x) + (clock < 3.7 ? -0.83 + clock * 0.23 : 2.4 + clock * 0.14)
      eye
        .copy(center)
        .add(
          V(Math.sin(turn) * 3.48, ground ? 1.57 : 0.48 + Math.cos(clock) * 0.32, Math.cos(turn) * 3.48),
        )
      focus.copy(center)
      focus.y = ground ? 0.51 : 1.08
      fov = cam.aspect < 1 ? 74 : 44
    } else if (fp) {
      rigs[id].face.getWorldPosition(eye)
      eye.addScaledVector(dir, 0.055)
      eye.y += 0.028
      rigs[t.id].face.getWorldPosition(focus)
      focus.y -= ground ? 0.035 : 0.15
      if (ground && a.mode === 'top') eye.addScaledVector(dir, -0.22)
      fov = ground ? 96 : 84
    } else if (view === 'Corner') {
      const yaw = s.elapsed * 0.36
      eye.copy(center).add(V(Math.cos(yaw) * 3.8, 1.34, Math.sin(yaw) * 3.8))
      focus.copy(center)
    } else if (view === 'Chase') {
      eye
        .set(a.x, ground ? 2.63 : 2.06, a.z)
        .addScaledVector(dir, -2.72)
        .addScaledVector(side, 0.68)
      focus.copy(center).addScaledVector(dir, 0.29)
      focus.y += 0.11
      fov = 55
    } else {
      const span = Math.hypot(t.x - a.x, t.z - a.z)
      focus.copy(center)
      const team = s.people.length > 2
      // Follow the line between fighters, choosing the nearest of its two normals.
      // Crossing the axis never triggers a sudden reverse shot.
      if (span > 0.46 && !team && a.mode !== 'clinch' && !ground) {
        const axis = Math.atan2(a.z - t.z, t.x - a.x)
        const delta = Math.atan2(Math.sin(2 * (axis - orbit)), Math.cos(2 * (axis - orbit))) / 2
        orbit += clamp(delta * dt * 4.75, -dt * 1.83, dt * 1.83)
      }
      const distance = team ? Math.max(4.8, span * 0.92) : Math.max(ground ? 2.6 : 3.04, span * 0.73)
      eye.copy(center)
      eye.x += Math.sin(orbit) * distance
      eye.z += Math.cos(orbit) * distance
      eye.y += team ? 3.72 : ground ? 1.13 : 0.62 + Math.max(0, span - 2) * 0.22
      fov = Math.max(
        cfg.fov || 62,
        (2 * Math.atan((span + 1.24) / (2 * distance * cam.aspect)) * 180) / pi,
      )
      focus.y = ground ? 0.49 : 0.92
    }
    if (!menu && !fp && !aerial && !lineup && view !== 'Break' && view !== 'Count') {
      focus.y += 0.115
      // Keep sightlines clear of the crowd when fighters reach the fence.
      const radius = Math.hypot(eye.x, eye.z)
      if (radius > 6.1) {
        const offset = eye.clone().sub(focus)
        const fraction = clamp(
          1 - (radius - 6.1) / Math.max(0.01, Math.hypot(offset.x, offset.z)),
          0.35,
          1,
        )
        eye.x = focus.x + offset.x * fraction
        eye.z = focus.z + offset.z * fraction
        eye.y += Math.min(4, (radius - 6.1) * 1.22)
      }
    }
    if (!menu && cam.view?.enabled) cam.clearViewOffset()
    cam.near = fp ? 0.012 : 0.035
    const k =
      prevScene &&
      (prevScene === view ||
        (!cinematic && prevScene !== 'Count' && prevScene !== 'Tape' && prevScene !== 'Break')) &&
      prevScene !== 'menu' &&
      prevScene !== 'build' &&
      prevScene !== 'prep' &&
      !menu
        ? 1 - Math.exp(-dt * sensitivity * (fp ? 25 : 10))
        : menu && prevScene === view
          ? 0.15
          : 1
    cam.position.lerp(eye, k)
    look.lerp(focus, k)
    cam.fov += (fov - cam.fov) * k
    cam.updateProjectionMatrix()
    prevScene = view
    if (fp) arms.update(a, cam.aspect, cam.fov)
    if (Math.hypot(look.x - cam.position.x, look.z - cam.position.z) > 0.01)
      heading = Math.atan2(look.x - cam.position.x, look.z - cam.position.z)
    for (const e of s.events) {
      if (e.id <= last) continue
      last = e.id
      if (!e.force) continue
      shake = (Math.min(0.083, e.force * 0.068) * (cfg.shake ?? 10)) / 10
      const f = s.people[e.who]
      for (let i = 0; i < (cfg.spray === false ? 0 : quality * 4); i++)
        particles.push({
          p: V(f.x, f.mode === 'bottom' ? 0.36 : 1.46, f.z),
          v: V(Math.random() * 3 - 1.5, Math.random() * 2, Math.random() * 3 - 1.5),
          life: 0.26,
        })
    }
    shake *= Math.exp(-dt * 17)
    cam.lookAt(look.x, look.y + Math.sin(s.elapsed * 112) * shake, look.z)
    if (aerial) cam.rotateZ(0.028 * Math.sin(clock * 0.77))
    if (cfg.sway && a.hurt && !cinematic && !menu) cam.rotateZ(Math.sin(s.elapsed * 8) * a.hurt * 0.021)
    for (const wall of set.walls)
      wall.visible = aerial || view === 'Break' || wall.position.dot(cam.position) < 24.7
    particles = particles.filter((o) => (o.life -= dt) > 0).slice(-64)
    fx.count = menu || lineup ? 0 : particles.length
    particles.forEach((o, i) => {
      o.v.y -= 6 * dt
      o.p.addScaledVector(o.v, dt)
      fx.setMatrixAt(i, new T.Matrix4().makeScale(0.016, o.life * 0.17, 0.016).setPosition(o.p))
    })
    fx.instanceMatrix.needsUpdate = true
    renderer.setRenderTarget(menu ? null : post)
    renderer.render(scene, cam)
    if (!menu && post) {
      renderer.setRenderTarget(null)
      renderer.render(output, flat)
    }
  }
  function project(i) {
    if (!rigs[i]) return [0.5, 0.35]
    const p = rigs[i].face.getWorldPosition(V()).project(cam)
    return [clamp((1 + p.x) * 0.5, 0.14, 0.86), clamp((1 - p.y) * 0.5 - 0.085, 0.16, 0.7)]
  }
  return { configure, reset, draw, resize, project, heading: () => heading }
}
