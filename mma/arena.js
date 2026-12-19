import * as T from './lib/three.module.min.js'
import { fighter, firstPersonArms } from './rig.js?v=2'
import { clamp } from './fight.js?v=2'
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
  c.fillStyle = '#acb6cb'
  c.fillRect(0, 0, w, w)
  c.translate(w / 2, w / 2)
  c.scale(w / 12, w / 12)
  const path = (r, color, line) => {
    c.strokeStyle = color
    c.lineWidth = line
    c.beginPath()
    for (let i = 0; i < 8; i++)
      c.lineTo(
        r * Math.sin(((i + 0.5) * pi) / 4),
        r * Math.cos(((i + 0.5) * pi) / 4),
      )
    c.closePath()
    c.stroke()
  }
  path(5.32, '#172139', 0.28)
  path(5.05, '#172139', 0.035)
  path(2.01, '#72809a', 0.044)
  path(1.92, '#72809a', 0.012)
  c.textAlign = 'center'
  c.fillStyle = '#344662'
  c.save()
  c.transform(1, 0, -0.25, 1, 0, 0)
  for (let i = -1; i < 2; i++)
    c.fillRect(i * 0.32 - 0.125, -0.72, 0.24, 0.96 - Math.abs(i) * 0.15)
  c.restore()
  c.font = 'italic 1000 .39px sans-serif'
  c.fillText('BREAKFALL', 0, 0.76)
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i === 2 ? '#194bcb' : i === 6 ? '#bd1942' : '#37445f'
    c.fillRect(-1.2, -4.55, 2.4, 0.085)
    c.font = 'bold .23px sans-serif'
    c.fillText(
      i % 2 ? 'A A R O N C L O U D' : 'B F   /   F I G H T   N I G H T',
      0,
      -4.11,
    )
    c.rotate(pi / 4)
  }
}
function banner(c, w, h) {
  c.fillStyle = '#121c34'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d1fa40'
  c.fillRect(0, 1, w, 3)
  c.fillRect(0, h - 4, w, 3)
  c.textAlign = 'center'
  c.font = 'italic 900 46px sans-serif'
  c.fillText(
    '///     BREAKFALL     ///     FIGHT NIGHT     ///',
    w / 2,
    h * 0.64,
  )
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
const unlit = (color, map = null) =>
  new T.MeshBasicMaterial({ color, map, side: T.DoubleSide })
const teamColors = ['#1265ff', '#f70d43', '#d0fb48'].map((c) => unlit(c))
function batch(scene, list, geo = cube) {
  const m = new T.InstancedMesh(geo, unlit('white'), list.length),
    o = new T.Object3D()
  list.forEach(([x, y, z, w, h, d, col, theta = 0], i) => {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.y = theta
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
    m.setColorAt(i, new T.Color(col))
  })
  scene.add(m)
  return m
}
function venue(scene) {
  const floor = mesh(
    scene,
    plane,
    new T.MeshStandardMaterial({
      map: canvasMap(1536, 1536, mat),
      roughness: 0.83,
    }),
    0,
    0,
    0,
  )
  floor.rotation.x = -pi / 2
  floor.scale.set(12, 12, 1)
  floor.receiveShadow = true
  const walls = [],
    crowd = [],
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
    const col = [1, 2, 3].includes(i)
      ? '#ff385e'
      : [5, 6, 7].includes(i)
        ? '#2676ff'
        : '#d3fc49'
    mesh(wall, cube, unlit(col), 0, 2.245, 0).scale.set(4.21, 0.016, 0.14)
    mesh(
      wall,
      cube,
      new T.MeshStandardMaterial({ color: col }),
      2.11,
      1.15,
      0,
    ).scale.set(0.24, 2.3, 0.24)
    const ad = mesh(scene, plane, unlit('white', leds), 12 * s, 3.52, 12 * c)
    ad.rotation.y = theta + pi
    ad.scale.set(9.96, 0.94, 1)
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.86
      lights.push([
        12 * s + u * c,
        4.17,
        12 * c - u * s,
        0.74,
        0.045,
        0.08,
        col,
        theta,
      ])
      for (let k = 0; k < 3; k++)
        detail.push([
          10 * s + u * 0.72 * c,
          5.31 + k * 0.2,
          10 * c - u * 0.72 * s,
          0.39,
          0.124,
          0.18,
          k === 2 ? col : '#d4efff',
          theta,
        ])
    }
    for (let j = 0; j < 8; j++) {
      const r = 7 + j * 0.61,
        y = 0.18 + j * 0.325
      lights.push([
        s * r,
        y - 0.66,
        c * r,
        r * 0.826,
        0.8,
        0.64,
        '#101326',
        theta,
      ])
      for (let k = -Math.floor(r * 0.77); k <= Math.floor(r * 0.77); k++) {
        const u = k * 0.51,
          cy = y + Math.random() * 0.2
        crowd.push(
          [
            s * r + c * u,
            cy,
            c * r - s * u,
            0.36,
            0.58,
            0.35,
            ['#263c63', '#383752', '#23293e', '#1a2947', '#482844'][
              Math.floor(Math.random() * 5)
            ],
            theta,
          ],
          [
            s * r + c * u,
            cy + 0.37,
            c * r - s * u,
            0.18,
            0.2,
            0.19,
            '#56516a',
            theta,
          ],
        )
      }
    }
  }
  batch(scene, lights)
  return { walls, crowd: batch(scene, crowd), detail: batch(scene, detail) }
}
export function arena(canvas) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(43, 1, 0.035, 60)
  scene.background = new T.Color('#070c1b')
  scene.fog = new T.FogExp2('#0a1126', 0.042)
  const environment = new T.Group()
  scene.add(environment, cam)
  const set = venue(environment),
    arenaColor = scene.background
  let heading = 0,
    arms = null,
    owner = -1
  const studioLight = new T.DirectionalLight(0xffe1bf, 2)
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
  main.shadow.normalBias = 0.018
  const rim = new T.DirectionalLight(0x709fff, 2.6)
  rim.position.set(-3, 2, -4)
  const edge = new T.DirectionalLight(0xff5169, 1.6)
  edge.position.set(5, 1, -2)
  scene.add(rim, edge, new T.HemisphereLight(0xf4f6ff, 0xd2c8de, 1.85))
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
    renderer.setPixelRatio(
      Math.min([0.75, 1, 1.35, 1.75][q], devicePixelRatio * (q >= 2 ? 1.4 : 1)),
    )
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
    if (arms) cam.remove(arms.root)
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
  }
  function draw(s, id, view, dt, sensitivity) {
    const a = s.people[id],
      t = s.people[a.target],
      menu = ['menu', 'build', 'prep'].includes(view),
      fp = view === 'Eyes',
      ground = ['top', 'bottom'].includes(a.mode)
    environment.visible = !menu
    scene.background = menu ? null : arenaColor
    studioLight.visible = menu
    if (fp && owner !== id) {
      if (arms) cam.remove(arms.root)
      arms = firstPersonArms(cam, a.b, s.mode === 'bare')
      owner = id
    }
    if (arms) arms.root.visible = fp && !a.down
    rigs.forEach((r, i) => {
      const f = s.people[i]
      r.root.visible = menu ? i === 0 : !fp || i !== id
      r.face.visible = !fp || i !== id
      if (!menu || i === 0)
        r.update(
          menu
            ? {
                ...f,
                preview: true,
                portrait: view === 'menu' || (view === 'build' && f.appearance),
              }
            : f,
          s.elapsed,
          dt,
        )
      r.marker.visible = s.people.length > 2 && !f.ko
      r.marker.position.set(f.x, 0.019, f.z)
      r.marker.material = teamColors[f.id === id ? 2 : f.team]
      r.marker.scale.setScalar(f.id === id || a.target === i ? 1.18 : 0.82)
      r.shadow.position.set(f.x, 0.01, f.z)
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
        portrait = view === 'menu'
      const height = a.b.height / 180
      const framing = portrait ? 1.46 : 2.92 + Math.max(0, height - 1) * 2.4
      const targetX = narrow
        ? portrait
          ? 0.68
          : view === 'prep'
            ? 0.74
            : 0.5
        : view === 'prep'
          ? 0.85
          : 0.705
      const targetY = narrow
        ? portrait
          ? 0.4
          : 0.21
        : portrait
          ? 0.565
          : 0.505
      const frame = narrow ? (portrait ? 2.48 : 8.65) : framing
      const y = portrait ? 1.26 * height : 1.01 * height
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
      const scale = team
        ? Math.max(4.8, span * 0.92)
        : Math.max(
            ground ? 3.04 : a.mode === 'clinch' ? 3.4 : 3.63,
            span * 0.88,
          )
      // Widen the lens on portrait screens instead of pulling the camera behind the stands.
      fov = clamp(
        (2 * Math.atan((span + 1.16) / (2 * scale * cam.aspect)) * 180) / pi,
        team ? 53 : 46,
        107,
      )
      // A stable broadcast axis lets the fighters cross on screen without a 180° orbit.
      eye.copy(center)
      eye.z += scale
      eye.y += team ? 3.72 : ground ? 2.25 : 1.02 + Math.max(0, span - 2) * 0.28
    }
    if (!menu && !fp) {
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
      shake = Math.min(0.064, e.force * 0.048)
      const f = s.people[e.who]
      for (let i = 0; i < quality * 4; i++)
        particles.push({
          p: V(f.x, f.mode === 'bottom' ? 0.36 : 1.46, f.z),
          v: V(
            Math.random() * 3 - 1.5,
            Math.random() * 2,
            Math.random() * 3 - 1.5,
          ),
          life: 0.26,
        })
    }
    shake *= Math.exp(-dt * 17)
    cam.lookAt(look.x, look.y + Math.sin(s.elapsed * 112) * shake, look.z)
    for (const wall of set.walls)
      wall.visible = wall.position.dot(cam.position) < 24.7
    particles = particles.filter((o) => (o.life -= dt) > 0).slice(-64)
    fx.count = particles.length
    particles.forEach((o, i) => {
      o.v.y -= 6 * dt
      o.p.addScaledVector(o.v, dt)
      fx.setMatrixAt(
        i,
        new T.Matrix4().makeScale(0.016, o.life * 0.17, 0.016).setPosition(o.p),
      )
    })
    fx.instanceMatrix.needsUpdate = true
    renderer.setRenderTarget(menu ? null : post)
    renderer.render(scene, cam)
    if (!menu && post) {
      renderer.setRenderTarget(null)
      renderer.render(output, flat)
    }
  }
  return { configure, reset, draw, resize, heading: () => heading }
}
