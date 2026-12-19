import * as T from './lib/three.module.min.js'
import { clamp, moves } from './fight.js'
const V = (...a) => new T.Vector3(...a),
  up = V(0, 1, 0),
  sides = [-1, 1]
export const colors = [
  '#147bff',
  '#f02b4f',
  '#1c2032',
  '#17c4a4',
  '#b252fb',
  '#f9b52e',
]
const skins = ['#f0b189', '#bd7049', '#834329', '#522e26']
const ball = new T.SphereGeometry(1, 12, 8),
  block = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(0.78, 1, 1, 10),
  tube = new T.CylinderGeometry(1, 1, 1, 12)
const mats = new Map()
function solid(parent, geo, color, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  if (!mats.has(color))
    mats.set(
      color,
      new T.MeshStandardMaterial({ color, roughness: 0.71, flatShading: true }),
    )
  const m = new T.Mesh(geo, mats.get(color))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.castShadow = true
  parent.add(m)
  return m
}
function group(root) {
  const g = new T.Group()
  root.add(g)
  return g
}
function fit(mesh, a, b, r, d = r, extend = 0) {
  const axis = b.clone().sub(a)
  mesh.position.lerpVectors(a, b, 0.5)
  mesh.scale.set(r, axis.length() + extend, d)
  mesh.quaternion.setFromUnitVectors(up, axis.normalize())
}
function midpoint(a, b, length, pole) {
  const axis = b.clone().sub(a),
    h = Math.sqrt(Math.max(0.001, length ** 2 - axis.lengthSq() / 4))
  axis.normalize()
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  return a.clone().lerp(b, 0.5).addScaledVector(pole, h)
}
function blend(p, target, w) {
  for (const k in target) p[k].lerp(target[k], clamp(w))
}
function pose(a, time) {
  const m = a.move,
    spec = moves[m],
    v = spec ? clamp(a.phase / spec[0]) : 0
  const hit = spec
    ? Math.sin(
        (Math.PI / 2) *
          (a.phase < spec[0]
            ? v
            : clamp(1 - (a.phase - spec[0]) / (spec[1] - spec[0]))),
      )
    : 0
  const lead = a.lead ? 1 : -1,
    hand = ['jab', 'hook', 'feint', 'inside'].includes(m) ? lead : -lead
  const kick = ['low', 'body', 'high', 'teep', 'sweep'].includes(m) ? hit : 0
  const duck =
    a.bend * 0.26 +
    (m === 'shoot' ? hit * 0.42 : 0) +
    (a.guard === 'sprawl' ? 0.32 : 0)
  const lean = a.lean * 0.22 + a.sway * 0.024,
    breath =
      Math.sin(time * (a.stamina < 40 ? 5 : 2.7) + a.id) *
      (0.012 + (100 - a.stamina) * 0.00014)
  const bob = 0.025 * Math.sin(a.step * 2) * a.pace,
    drop = duck - bob
  const punch = [
    'jab',
    'cross',
    'hook',
    'uppercut',
    'inside',
    'hammer',
    'feint',
  ].includes(m)
    ? hit
    : 0
  const twist = hand * punch * 0.14 + lead * (0.05 - kick * 0.21)
  const p = {
    pel: V(0, 0.91 - drop * 0.64, -0.04),
    chest: V(
      lean * 0.63,
      1.38 - drop + breath,
      0.06 + duck * 0.41 - kick * 0.16 - a.recoil * 0.027,
    ),
    head: V(
      lean,
      1.64 - drop + breath,
      0.135 + duck * 0.55 - a.recoil * 0.056 - kick * 0.27,
    ),
  }
  for (const i of sides) {
    const front = i === lead,
      walk = Math.sin(a.step) * i * a.pace
    const hip = (p['hip' + i] = p.pel
      .clone()
      .add(V(i * 0.105, -0.02, front ? 0.04 : -0.04)))
    const ankle = (p['ank' + i] = V(
      i * 0.21,
      0.089,
      (front ? 0.29 : -0.33) + walk * 0.18,
    ))
    ankle.y += Math.max(0, Math.cos(a.step) * i) * 0.1 * a.pace
    let lift = front
      ? a.guard === 'check'
        ? 0.87
        : m === 'teep'
          ? kick
          : 0
      : m === 'knee'
        ? hit
        : m !== 'teep'
          ? kick
          : 0
    if (!front && a.mode === 'caught') lift = 1
    if (lift) {
      const y =
        {
          high: 1.56,
          low: 0.36,
          body: 1.06,
          sweep: 0.23,
          teep: 1.04,
          knee: 0.63,
        }[m] || 0.79
      ankle.lerp(
        V(
          i * (1 - lift) * 0.7,
          y,
          m === 'knee' || a.guard === 'check' ? 0.31 : 0.94,
        ),
        lift,
      )
      hip.z += lift * 0.19
    }
    if (a.guard === 'sprawl') ankle.z -= 0.53
    p['knee' + i] = midpoint(
      hip,
      ankle,
      0.455,
      V(i * (0.28 + lift * 0.7), lift, 1),
    )
    const shoulder = (p['sh' + i] = p.chest
      .clone()
      .add(V(i * 0.207, 0, i * twist)))
    const glove = (p['hand' + i] = V(
      lean + i * 0.153,
      1.49 - drop - (front ? 0.06 : 0) + breath,
      (front ? 0.49 : 0.325) + duck * 0.4,
    ))
    if (a.guard === 'high') glove.set(lean + i * 0.098, 1.635 - drop, 0.316)
    if (a.guard === 'low') glove.set(i * 0.118, 1.208, 0.278)
    if (a.guard === 'catch') glove.set(i * 0.147, 1.13, 0.55)
    if (a.mode === 'clinch' || a.mode === 'catch')
      glove.set(
        i * (a.grip ? 0.235 : 0.263),
        a.mode === 'catch' ? 0.93 : a.grip === 2 ? 1.06 : 1.36,
        0.51,
      )
    if (['tie', 'underhook', 'lock', 'shove', 'slam', 'shoot'].includes(m))
      glove.lerp(
        V(i * 0.22, m === 'shoot' ? 0.63 : m === 'slam' ? 1.54 : 1.27, 0.77),
        hit,
      )
    if (i === hand && punch) {
      const arc = Math.sin(v * Math.PI)
      const hook = m === 'hook' || m === 'inside'
      glove.lerp(
        V(
          hook ? i * (0.04 + arc * 0.66) : i * 0.066,
          m === 'uppercut' ? 1.71 - arc * 0.76 : 1.614,
          hook ? 0.743 : 0.915,
        ),
        m === 'feint' ? punch * 0.45 : punch,
      )
    }
    p['el' + i] = midpoint(
      shoulder,
      glove,
      0.312,
      V(i * (m === 'hook' ? 1.5 : 0.46), -1, -0.4),
    )
  }
  if (a.mode === 'bottom' || a.mode === 'top') {
    const top = a.mode === 'top',
      sub = m === 'submit' || a.danger > 0
    const q = top
      ? {
          pel: V(0, 0.55, 0.16),
          chest: V(0, 0.97, 0.38),
          head: V(0, 1.17, 0.53),
        }
      : {
          pel: V(0, 0.16, -0.06),
          chest: V(0, 0.18, -0.5),
          head: V(0, 0.16, -0.77),
        }
    for (const i of sides) {
      q['hip' + i] = q.pel.clone().add(V(i * 0.12, 0, 0))
      q['knee' + i] = top ? V(i * 0.31, 0.102, 0.35) : V(i * 0.28, 0.49, 0.23)
      q['ank' + i] = top ? V(i * 0.32, 0.09, -0.09) : V(i * 0.27, 0.1, 0.52)
      q['sh' + i] = q.chest.clone().add(V(i * 0.21, 0, 0))
      q['el' + i] = top ? V(i * 0.27, 0.74, 0.62) : V(i * 0.31, 0.21, -0.33)
      q['hand' + i] = top
        ? V(i * 0.13, sub ? 0.46 : 0.88, 0.86)
        : V(i * 0.14, 0.44, a.guard ? -0.71 : -0.48)
      if (top && m === 'hammer' && i === hand) {
        q['hand' + i].lerp(V(0, 0.33, 1.11), hit)
        q.chest.y -= 0.24 * hit
        q.head.y -= 0.25 * hit
      }
      if (!top && m === 'escape') q.pel.y += hit * 0.21
    }
    blend(p, q, clamp(0.16 + a.pairAge * 3.6))
  }
  return p
}
// Verlet joints retain impact velocity. Project the bone lengths after gravity and floor contact.
function ragdoll(rig, p, a, dt) {
  if (!a.down) {
    rig.rag = null
    return
  }
  if (!rig.rag) {
    const points = {},
      old = {},
      bones = [],
      initial = rig.last || p
    for (const k in p) {
      const pos = (points[k] = initial[k].clone())
      old[k] = pos
        .clone()
        .add(V(-a.sway * 0.002, -0.003, 0.007 + 0.024 * pos.y))
    }
    function bone(k, l) {
      bones.push([k, l, points[k].distanceTo(points[l])])
    }
    bone('pel', 'chest')
    bone('chest', 'head')
    bone('pel', 'head')
    bone('sh1', 'sh-1')
    bone('hip1', 'hip-1')
    for (const i of sides) {
      bone('hip' + i, 'pel')
      bone('hip' + i, 'chest')
      bone('sh' + i, 'chest')
      bone('sh' + i, 'pel')
      bone('sh' + i, 'head')
      bone('hip' + i, 'knee' + i)
      bone('knee' + i, 'ank' + i)
      bone('sh' + i, 'el' + i)
      bone('el' + i, 'hand' + i)
    }
    rig.rag = { points, old, bones, acc: 0 }
  }
  const r = rig.rag
  r.acc += Math.min(0.06, dt)
  while (r.acc >= 1 / 60) {
    r.acc -= 1 / 60
    for (const k in p) {
      const cur = r.points[k],
        prev = r.old[k],
        vel = cur
          .clone()
          .sub(prev)
          .multiplyScalar(cur.y < 0.125 ? 0.67 : 0.987)
      prev.copy(cur)
      cur.add(vel)
      cur.y -= 9.81 / 3600
    }
    for (let n = 0; n < 6; n++) {
      for (const [k, l, len] of r.bones) {
        const u = r.points[k],
          v = r.points[l],
          delta = u.clone().sub(v),
          d = Math.max(0.001, delta.length())
        delta.multiplyScalar(0.5 * (1 - len / d))
        u.sub(delta)
        v.add(delta)
      }
      for (const k in p)
        r.points[k].y = Math.max(
          k === 'head' || k === 'chest' ? 0.15 : 0.092,
          r.points[k].y,
        )
    }
  }
  if (a.down < 0.74) {
    const w = Math.sin((a.down / 0.74) * Math.PI)
    for (const k in p) {
      p[k].y *= 1 - w * 0.4
      p[k].z -= w * 0.18
    }
    p.head.z += w * 0.38
    p.chest.z += w * 0.26
  }
  blend(p, r.points, clamp(a.down / 0.75) ** 2)
}
export function fighter(scene, b, bare) {
  const root = group(scene),
    face = group(root),
    torso = group(root),
    skin = skins[b.skin],
    shorts = colors[b.shorts],
    gloves = colors[b.gloves],
    hair = '#211b25'
  const bulk = 0.86 + b.muscle * 0.0023 + b.fat * 0.00175
  root.scale.setScalar(b.height / 180)
  const hips = solid(root, ball, shorts, 0, 0, 0, 0.21 * bulk, 0.167, 0.166),
    belt = solid(root, tube, '#101324')
  solid(
    torso,
    ball,
    skin,
    0,
    0.135,
    0,
    (0.149 + b.fat * 0.00055) * bulk,
    0.25,
    0.13 + b.fat * 0.00042,
  )
  solid(torso, ball, skin, 0, 0.345, 0, 0.237 * bulk, 0.222, 0.153 * bulk)
  for (const i of sides) {
    solid(torso, ball, skin, i * 0.094, 0.397, 0.086, 0.133, 0.107, 0.09)
    solid(face, ball, skin, 0.126 * i, 0, -0.013, 0.029, 0.046, 0.03)
    solid(
      face,
      block,
      '#271d20',
      i * 0.051,
      0.027,
      0.123,
      0.073,
      0.018,
      0.015,
    ).rotation.z = 0.18 * i
    solid(face, block, '#241f24', i * 0.052, 0.005, 0.128, 0.038, 0.012, 0.013)
  }
  solid(face, ball, skin, 0, 0.014, 0, 0.134, 0.166, 0.141)
  solid(face, ball, skin, 0, -0.068, 0.027, 0.11, 0.105, 0.116)
  solid(face, ball, skin, 0, -0.021, 0.137, 0.024, 0.04, 0.027)
  solid(face, block, '#4b2a28', 0, -0.079, 0.137, 0.06, 0.009, 0.008)
  if (b.hair !== 0)
    solid(
      face,
      ball,
      hair,
      0,
      0.106,
      -0.021,
      0.143,
      b.hair === 2 ? 0.131 : 0.095,
      0.156,
    )
  if (b.hair === 2)
    for (let i = 0; i < 11; i++)
      solid(
        face,
        ball,
        hair,
        0.101 * Math.sin(i * 2.4),
        0.171 + 0.024 * Math.sin(i * 3),
        0.105 * Math.cos(i * 2.4),
        0.063,
        0.078,
        0.062,
      )
  if (b.hair === 3)
    solid(face, ball, hair, 0, -0.117, 0.022, 0.118, 0.077, 0.126)
  const neck = solid(root, tube, skin)
  const limbs = sides.map((i) => {
    const glove = group(root)
    solid(
      glove,
      ball,
      bare ? skin : gloves,
      0,
      0,
      0,
      bare ? 0.069 : 0.099,
      bare ? 0.078 : 0.109,
      bare ? 0.071 : 0.103,
    )
    solid(
      glove,
      ball,
      bare ? skin : gloves,
      -i * 0.067,
      -0.013,
      0.025,
      0.042,
      0.061,
      0.054,
    )
    return {
      i,
      glove,
      upper: solid(root, rod, skin),
      shoulder: solid(
        root,
        ball,
        skin,
        0,
        0,
        0,
        0.106 * bulk,
        0.114 * bulk,
        0.11 * bulk,
      ),
      arm: solid(root, rod, skin),
      wrap: solid(root, tube, bare ? '#ebe7d5' : '#17182a'),
      thigh: solid(root, rod, skin),
      pants: solid(root, rod, shorts),
      trim: solid(root, tube, '#efede5'),
      shin: solid(root, rod, skin),
      foot: solid(root, ball, skin, 0, 0, 0, 0.072, 0.065, 0.144),
      knee: solid(root, ball, skin, 0, 0, 0, 0.083, 0.082, 0.094),
      elbow: solid(root, ball, skin, 0, 0, 0, 0.065, 0.072, 0.07),
    }
  })
  const rig = {
    root,
    face,
    update(a, time, dt) {
      root.position.set(a.x, 0, a.z)
      root.rotation.y = a.yaw
      rig.age = rig.mode === a.mode ? rig.age + dt : 0
      rig.mode = a.mode
      const p = pose({ ...a, pairAge: rig.age }, time)
      ragdoll(rig, p, a, dt)
      rig.last = p
      face.position.copy(p.head)
      torso.position.copy(p.pel)
      torso.quaternion.setFromUnitVectors(
        up,
        p.chest.clone().sub(p.pel).normalize(),
      )
      torso.scale.y = p.chest.distanceTo(p.pel) / 0.47
      face.quaternion.copy(torso.quaternion)
      face.rotateX(0.09 - a.recoil * 0.03)
      face.rotateZ(-a.sway * 0.04)
      fit(neck, p.chest, p.head, 0.088)
      hips.position.copy(p.pel)
      hips.quaternion.copy(torso.quaternion)
      fit(
        belt,
        p.pel.clone().lerp(p.chest, 0.14),
        p.pel.clone().lerp(p.chest, 0.255),
        0.199 * bulk,
        0.16,
      )
      for (const l of limbs) {
        const i = l.i,
          sh = p['sh' + i],
          el = p['el' + i],
          hand = p['hand' + i],
          hip = p['hip' + i],
          knee = p['knee' + i],
          ank = p['ank' + i]
        l.shoulder.position.copy(sh)
        l.elbow.position.copy(el)
        l.knee.position.copy(knee)
        fit(l.upper, sh, el, 0.084 * bulk, 0.086 * bulk, 0.03)
        fit(l.arm, el, hand, 0.071 * bulk, 0.073 * bulk, 0.045)
        fit(
          l.wrap,
          el.clone().lerp(hand, 0.53),
          el.clone().lerp(hand, 0.81),
          0.077,
        )
        l.glove.position.copy(hand)
        fit(l.thigh, hip, knee, 0.109 * bulk, 0.11 * bulk, 0.04)
        fit(
          l.pants,
          hip,
          knee.clone().lerp(hip, 0.35),
          0.144 * bulk,
          0.151,
          0.05,
        )
        fit(
          l.trim,
          hip.clone().lerp(knee, 0.565),
          hip.clone().lerp(knee, 0.64),
          0.123 * bulk,
          0.13,
        )
        fit(l.shin, knee, ank, 0.082 * bulk, 0.085 * bulk, 0.035)
        l.foot.position.copy(ank)
        l.foot.position.z += 0.057
        l.foot.position.y -= 0.017
      }
    },
  }
  return rig
}
