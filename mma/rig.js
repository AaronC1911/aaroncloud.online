import * as T from './lib/three.module.min.js'
import { clamp, moves, strikingSide } from './fight.js?v=4'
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
  '#efede5',
  '#fe0051',
]
import { tones as skins, dyes, irises } from './likeness.js?v=4'
const ball = new T.SphereGeometry(1, 16, 12),
  block = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(0.78, 1, 1, 10),
  tube = new T.CylinderGeometry(1, 1, 1, 12)
const mats = new Map()
function solid(parent, geo, color, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  if (!mats.has(color))
    mats.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.62,
        flatShading: false,
      }),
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
  const lead = a.lead ? -1 : 1,
    hand = strikingSide(a, m) ? -1 : 1
  const kick = ['low', 'body', 'high', 'teep', 'sweep'].includes(m) ? hit : 0
  const duck =
    a.bend * 0.26 +
    (m === 'shoot' ? hit * 0.42 : 0) +
    (a.guard === 'sprawl' ? 0.32 : 0)
  const lean =
      a.lean * 0.26 +
      a.sway * 0.038 +
      (a.hurt ? Math.sin(a.hurt * 9) * 0.1 : 0),
    breath =
      Math.sin(time * (a.stamina < 40 ? 5 : 2.7) + a.id) *
      (0.012 + (100 - a.stamina) * 0.00014)
  const bob = 0.025 * Math.sin(a.step * 2) * a.pace,
    drop =
      duck -
      bob +
      (a.toBody ? hit * 0.18 : 0) +
      (a.hurt ? Math.sin(a.hurt * 12) * 0.045 : 0)
  const punch = [
    'jab',
    'cross',
    'hook',
    'uppercut',
    'elbow',
    'overhand',
    'inside',
    'hammer',
    'feint',
  ].includes(m)
    ? hit
    : 0
  const twist =
    hand * punch * (m === 'overhand' ? 0.26 : 0.183) +
    lead * ((a.portrait || a.relax ? 0.005 : 0.05) - kick * 0.21)
  const leg = a.b.legs * 0.008,
    arm = 1 + a.b.arms * 0.01
  const p = {
    pel: V(0, leg + 0.91 - drop * 0.64, -0.04),
    chest: V(
      lean * 0.63,
      1.38 - drop + breath,
      0.06 +
        (m === 'overhand' ? 0.19 : 0.105) * hit +
        duck * 0.41 -
        kick * 0.16 -
        a.recoil * 0.027,
    ),
    head: V(
      lean,
      1.64 - drop + breath,
      0.135 +
        (m === 'overhand' ? 0.25 : 0.134) * hit +
        duck * 0.55 -
        a.recoil * 0.056 -
        kick * 0.27,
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
    if (a.preview) ankle.z *= a.portrait ? 0.36 : 0.69
    ankle.y += Math.max(0, Math.cos(a.step) * i) * 0.1 * a.pace
    let lift =
      front && a.guard === 'check'
        ? 0.87
        : i === hand
          ? m === 'knee'
            ? hit
            : kick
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
          m === 'knee' || a.guard === 'check' ? 0.31 : 0.94 + leg,
        ),
        lift,
      )
      hip.z += lift * 0.19
    }
    if (a.guard === 'sprawl') ankle.z -= 0.53
    p['knee' + i] = midpoint(
      hip,
      ankle,
      0.455 + leg * 0.5,
      V(i * (0.28 + lift * 0.7), lift, 1),
    )
    const shoulder = (p['sh' + i] = p.chest
      .clone()
      .add(
        V(
          i * 0.204 * (1 + a.b.shoulders * 0.013),
          a.portrait || a.relax ? -0.029 : -0.011,
          i * twist,
        ),
      ))
    const glove = (p['hand' + i] = V(
      lean + i * 0.153,
      1.49 - drop - (front ? 0.06 : 0) + breath,
      (front ? 0.49 : 0.325) + duck * 0.4,
    ))
    const guard = a.b.guard
    if (guard === 0) glove.y += 0.074
    if (guard === 1) glove.y -= front ? 0.34 : 0.16
    if (guard === 2) {
      glove.z += front ? 0.073 : 0
      glove.x *= 0.78
    }
    if (guard === 3) {
      glove.y += 0.102
      glove.z += 0.098
      glove.x *= 1.25
    }
    if (guard === 4) {
      glove.y -= front ? 0.31 : 0
      glove.x -= front ? i * 0.27 : i * 0.048
      shoulder.y += front ? 0.055 : 0
    }
    if (guard === 5) {
      glove.y -= front ? 0.19 : 0.074
      glove.z += front ? 0.062 : 0.022
    }
    if (guard === 6) glove.set(i * 0.27, 1.04 + breath, 0.225)
    if (!a.preview && !a.guard) glove.y -= 0.13 * (1 - a.stamina / 100)
    glove.z += (arm - 1) * 0.65
    if (a.portrait || a.relax || a.loose)
      glove.set(i * 0.338, 0.86 + breath, 0.18)
    if (a.portrait) glove.z -= 0.125
    if (a.emote > 0 || a.raise) {
      const k = a.raise || Math.sin(Math.PI * clamp(a.emote / 1.2)),
        u = a.gesture
      if (a.raiseSide === undefined || a.raiseSide === i)
        glove.lerp(
          u === 1
            ? V(i * 0.29, 1.32, 0.62)
            : u === 2
              ? V(i * 0.74, 1.5, 0.18)
              : u === 3
                ? V(i * 0.24, i < 0 ? 1.71 : 0.96, 0.3)
                : u === 4
                  ? V(i * 0.117, 1.36, 0.45)
                  : u === 5
                    ? V(i * 0.45, 1.43, 0.4 + 0.23 * Math.sin(13 * time))
                    : V(i * (a.raiseSide ? 0.45 : 0.39), 2, 0.15),
          k,
        )
    }
    if (a.ref && a.raise)
      glove.lerp(V(i * 0.57, i === a.raiseSide ? 1.93 : 1.13, 0.16), a.raise)
    if (a.guard === 'high') glove.set(lean + i * 0.098, 1.635 - drop, 0.316)
    if (a.guard === 'low') glove.set(i * 0.118, 1.208, 0.278)
    if (a.guard === 'catch') glove.set(i * 0.147, 1.13, 0.55)
    if (a.mode === 'clinch' || a.mode === 'catch')
      glove.set(
        i * (a.grip ? 0.235 : 0.263),
        a.mode === 'catch'
          ? 0.93
          : a.grip === 4 || a.grip === 1
            ? 1.59
            : a.grip >= 2
              ? 1.06
              : 1.36,
        0.51,
      )
    if (
      [
        'tie',
        'collar',
        'trip',
        'back',
        'underhook',
        'lock',
        'shove',
        'slam',
        'shoot',
      ].includes(m)
    )
      glove.lerp(
        V(i * 0.22, m === 'shoot' ? 0.63 : m === 'slam' ? 1.54 : 1.27, 0.77),
        hit,
      )
    if (i === hand && punch) {
      const arc = Math.sin(v * Math.PI)
      const hook = ['hook', 'inside', 'elbow', 'overhand'].includes(m)
      glove.lerp(
        V(
          hook ? i * (0.04 + arc * 0.66) : i * 0.066,
          (a.toBody ? 1.1 : 1.614) +
            (m === 'overhand'
              ? 0.51 * arc
              : m === 'uppercut'
                ? 0.09 - arc * 0.76
                : 0),
          (m === 'elbow' ? 0.41 : hook ? 0.815 : 0.962) * arm,
        ),
        m === 'feint' ? punch * 0.45 : punch,
      )
    }
    p['el' + i] = midpoint(
      shoulder,
      glove,
      0.312 * arm,
      V(i * (m === 'hook' ? 1.5 : 0.46), -1, -0.4),
    )
    if (m === 'elbow' && i === hand)
      p['el' + i].lerp(V(i * 0.03, a.toBody ? 1.16 : 1.61, 0.781), punch)
    if (a.mode === 'clinch') {
      if (a.grapple) glove.set(i * 0.22, 0.68 + a.lift * 0.54, 0.55)
      if (a.rearHold) glove.set(i * 0.19, 1.09, 0.12)
      if (a.grip === 3) glove.set(i * 0.12, 1.1, 0.66)
    }
  }
  if (a.rivalGrip === 4) {
    p.chest.y -= 0.15
    p.head.y -= 0.22
    p.head.z += 0.16
  }
  if (a.carried) {
    for (const pt of Object.values(p)) pt.y += a.carried * 0.49
    for (const i of sides) p['ank' + i].z -= 0.39 * a.carried
    p.head.z += 0.42 * a.carried
  }
  if (a.grapple && a.mode === 'clinch') {
    p.chest.y -= 0.31 * (1 - a.lift)
    p.head.y -= 0.4 * (1 - a.lift)
    p.head.x += 0.18
    p.head.z += 0.21
  }
  if (a.mode === 'bottom' || a.mode === 'top') {
    const top = a.mode === 'top',
      sub = m === 'submit' || a.danger > 0
    const q = top
      ? {
          pel: V(0, 0.55, 0.16),
          chest: V(0, 0.77 + 0.26 * a.posture, 0.57 - 0.22 * a.posture),
          head: V(0, 0.86 + 0.38 * a.posture, 0.81 - 0.28 * a.posture),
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
      if (top) {
        q['el' + i].y -= 0.28 * (1 - a.posture)
        if (m !== 'hammer') q['hand' + i].y -= 0.39 * (1 - a.posture)
      }
      if (top && sub) {
        q['hand' + i].set(-0.162 + i * 0.065, 0.64, 0.82)
        q['el' + i].set(-0.26 + i * 0.18, 0.57, 0.63)
      }
    }
    // Both sides have to exist before the armbar can pose the trapped arm.
    if (sub && top) {
      q.pel.x = -0.18
      q.chest.x = -0.33
      q.head.x = -0.37
    } else if (sub) {
      q.hand1.set(0.17, 0.68, -0.41)
      q.el1.set(0.2, 0.39, -0.48)
    }
    if (!top && m === 'escape') q.pel.y += hit * 0.21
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
// Join elliptical cross sections to keep the waist, ribcage and shoulders continuous.
// One indexed surface per limb. Each ring follows a smooth bend through
// the elbow/knee, keeping a continuous silhouette even on a deep guard.
function limb(root, skin, arm, bulk) {
  const profile = arm
    ? [
        [-0.32, 0.001],
        [-0.27, 0.052],
        [-0.14, 0.087],
        [0, 0.103],
        [0.19, 0.102],
        [0.37, 0.088],
        [0.54, 0.086],
        [0.72, 0.078],
        [0.87, 0.067],
        [1, 0.067],
        [1.13, 0.07],
        [1.28, 0.073],
        [1.52, 0.064],
        [1.78, 0.049],
        [2, 0.043],
      ]
    : [
        [0, 0.094],
        [0.29, 0.12],
        [0.54, 0.114],
        [0.78, 0.095],
        [0.9, 0.082],
        [1, 0.081],
        [1.12, 0.079],
        [1.34, 0.085],
        [1.56, 0.071],
        [1.76, 0.055],
        [1.91, 0.047],
        [2, 0.048],
        [2.06, 0.026],
        [2.08, 0.001],
      ]
  const g = new T.BufferGeometry(),
    n = 12,
    attr = new T.BufferAttribute(new Float32Array(profile.length * n * 3), 3)
  attr.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', attr)
  const faces = []
  for (let j = 1; j < profile.length; j++)
    for (let k = 0; k < n; k++) {
      const a = j * n + k,
        b = j * n + ((k + 1) % n)
      faces.push(a - n, b - n, a, a, b - n, b)
    }
  g.setIndex(faces)
  const m = solid(root, g, skin)
  m.frustumCulled = false
  const dir = V(),
    across = V(),
    around = V(),
    axis = V(),
    pos = V(),
    p = V(),
    v = V(),
    w = V()
  m.deform = (a, b, c) => {
    v.subVectors(b, a).normalize()
    w.subVectors(c, b).normalize()
    across.crossVectors(v, w)
    if (across.lengthSq() < 0.0001)
      across.crossVectors(v, Math.abs(v.y) > 0.95 ? V(1, 0, 0) : up)
    across.normalize()
    for (let j = 0; j < profile.length; j++) {
      const [t, r] = profile[j],
        blend = clamp((t - 0.67) / 0.66)
      dir.lerpVectors(v, w, blend).normalize()
      axis.crossVectors(dir, across).normalize()
      if (t < 0) pos.copy(a).addScaledVector(v, t * 0.31 * bulk)
      else if (t <= 1) pos.lerpVectors(a, b, t)
      else pos.lerpVectors(b, c, t - 1)
      const bend = clamp((1 - dir.dot(v)) * (1 - dir.dot(w)) * 2)
      around.copy(axis).multiplyScalar(r * bulk * (1 - bend * 0.27))
      for (let k = 0; k < n; k++) {
        const angle = (k * 2 * Math.PI) / n
        p.copy(pos)
          .addScaledVector(across, Math.cos(angle) * r * bulk * 0.945)
          .addScaledVector(around, Math.sin(angle))
        attr.setXYZ(j * n + k, p.x, p.y, p.z)
      }
    }
    attr.needsUpdate = true
    g.computeVertexNormals()
  }
  return m
}
function surface(sections, n, point) {
  const vertices = [],
    indices = []
  sections.forEach((row, j) => {
    for (let k = 0; k < n; k++) {
      const angle = (2 * Math.PI * k) / n
      vertices.push(...point(row, Math.sin(angle), Math.cos(angle)))
      const i = j * n + k,
        l = j * n + ((k + 1) % n)
      if (j) indices.push(i - n, l - n, i, i, l - n, l)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const bell = (x, r) => Math.exp(-(x * x) / (r * r))
function trunk(b, bulk) {
  const width = bulk * (1 + b.shoulders * 0.01),
    waist = (0.145 + b.fat * 0.00145) * bulk
  const belly = 0.106 + 0.00155 * b.fat,
    chest = 0.146 * bulk
  const rows = [
    [0.01, waist, 0.118],
    [0.095, waist, belly],
    [0.17, waist * 0.98, belly],
    [0.245, 0.185 * bulk, belly * 0.48 + chest * 0.52],
    [0.313, 0.211 * width, chest],
    [0.366, 0.235 * width, chest * 1.04],
    [0.418, 0.237 * width, chest],
    [0.47, 0.224 * width, chest * 0.88],
    [0.495, 0.197 * width, 0.11],
    [0.534, 0.106 * width, 0.085],
    [0.56, 0.081, 0.079],
    [0.584, 0.073, 0.073],
  ]
  const contour = []
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      z = rows[i]
    for (let j = 0; j < 4; j++)
      contour.push(a.map((v, k) => v + ((z[k] - v) * j) / 4))
  }
  const muscle = clamp(
    (b.muscle * 0.008 + 0.66) * (1.29 - b.fat * 0.024),
    0.12,
    1.35,
  )
  return surface(contour, 36, ([y, w, d], u, v) => {
    const x = Math.abs(w * u),
      front = Math.max(v, 0)
    const pec =
      0.036 * bell(y - 0.385, 0.072) * bell(x - 0.092, 0.081) -
      0.007 * bell(y - 0.306, 0.014)
    const abs =
      (0.011 + 0.005 * Math.cos((y - 0.162) * 110)) *
      bell(y - 0.22, 0.112) *
      bell(x - 0.047, 0.048)
    const sternum = -0.01 * bell(x, 0.014) * bell(y - 0.31, 0.22)
    const clavicle =
      0.007 * bell(y - 0.467 - x * 0.083, 0.014) * bell(x - 0.09, 0.078)
    const ribs = 0.006 * bell(x - 0.121, 0.027) * bell(y - 0.246, 0.053)
    const back =
      (0.013 * bell(x - 0.106, 0.09) - 0.01 * bell(x, 0.018)) *
      bell(y - 0.38, 0.105)
    return [
      w * u,
      y,
      d * v +
        (front * (pec + abs + sternum + ribs + clavicle) +
          Math.min(v, 0) * back) *
          muscle,
    ]
  })
}
function sculpt(face, b, skin, hair, accent) {
  const f = (k) => b[k] * 0.0001
  const jaw = f('Jawwidth') + f('Jawdefinition') * 0.5,
    chin = f('Chinlength')
  const depth = 0.144 + f('Skulllength') * 0.7
  const shapes = [
    [-0.156, 0.002, 0.045],
    [-0.149, 0.049 + f('Chinwidth'), 0.064],
    [-0.135, 0.073 + f('Chinshape'), 0.069],
    [-0.103, 0.099 + jaw, 0.053],
    [-0.076, 0.109 + jaw, 0.039],
    [-0.042, 0.117, 0.025],
    [-0.014, 0.126, 0.012],
    [0.013, 0.127, 0.008],
    [0.037, 0.129, 0.007],
    [0.082, 0.13, 0.001],
    [0.125, 0.116, -0.005],
    [0.156, 0.086, -0.007],
    [0.175, 0.051, -0.01],
    [0.184, 0.001, -0.011],
  ]
  face.scale.set(1 + f('Headwidth') * 10, 1 + f('Facelength') * 9, 1)
  const sample = []
  for (let j = 1; j < shapes.length; j++)
    for (let k = 0; k < 3; k++)
      sample.push(shapes[j - 1].map((a, i) => a + ((shapes[j][i] - a) * k) / 3))
  const geo = surface([...sample, shapes.at(-1)], 40, ([y, r, o], u, v) => {
    const cheek = bell(y + 0.029 - f('Cheekboneheight'), 0.032),
      jawline = bell(y + 0.092, 0.037),
      chinArea = bell(y + 0.134, 0.024)
    const w =
      r +
      (f('Cheekbonewidth') + 0.004) * cheek +
      f('Temples') * bell(y - 0.05, 0.048) +
      f('Jowls') * jawline
    const x =
      Math.sign(u) * Math.pow(Math.abs(u), 0.87 - f('Headshape') * 9) * w
    const side = Math.abs(x),
      shell = Math.sign(v) * Math.pow(Math.abs(v), 0.78)
    let z = o + (depth - o) * shell
    if (v < 0)
      z =
        o +
        depth * 0.91 * shell * Math.min(1, r / 0.117) -
        o * Math.abs(shell) * 0.4
    if (v > 0) {
      z +=
        v *
        ((0.012 + f('Cheekbones')) * cheek * bell(side - 0.077, 0.03) +
          f('Cheekfullness') *
            bell(y + 0.052, 0.023) *
            bell(side - 0.067, 0.044) -
          (0.007 + f('Eyedepth') * 0.42) *
            bell(y - 0.006, 0.015) *
            bell(side - 0.052, 0.033) +
          (0.006 + f('Browridge') * 0.5) *
            bell(y - 0.033, 0.012) *
            bell(side - 0.052, 0.04) +
          f('Undertheeyes') *
            0.51 *
            bell(y + 0.011, 0.008) *
            bell(side - 0.054, 0.028) +
          f('Forehead') * bell(y - 0.083, 0.036) +
          f('Jawposition') * jawline +
          (f('Chinprojection') -
            (0.004 + f('Chincleft') * 0.4) * bell(side, 0.01)) *
            chinArea -
          (0.003 + f('Smilelines') * 0.3) *
            bell(side - 0.048, 0.008) *
            bell(y + 0.068, 0.021) +
          0.004 * bell(y + 0.081, 0.027) * bell(side, 0.044))
    } else z -= f('Backofhead') * -v
    if (v > 0 && y > 0.081)
      z =
        (o + (depth - o) * shell) * Math.min(1, r / 0.124) +
        f('Forehead') * bell(y - 0.083, 0.036)
    if (v > 0 && y < -0.134) z = o + (z - o) * Math.min(1, r / 0.073)
    return [
      x,
      y -
        chin * chinArea +
        f('Jawangle') * jawline * Math.abs(u) +
        f('Crown') * bell(y - 0.17, 0.04),
      z,
    ]
  })
  solid(face, geo, skin)
  const eyeY = 0.006 + f('Eyeheight'),
    size = 0.029 + f('Eyesize') * 0.57
  for (const i of sides) {
    const ear = group(face)
    ear.position.set(i * (0.126 + f('Earangle')), f('Earheight') * 2, -0.012)
    ear.scale.setScalar(1 + f('Earsize') * 20)
    ear.rotation.z = i * (0.05 + f('Eartilt') * 32)
    solid(ear, ball, skin, 0, 0, 0, 0.023, 0.041, 0.028)
    solid(ear, ball, '#8e5140', i * 0.012, 0.003, 0.011, 0.012, 0.025, 0.014)
    solid(
      ear,
      ball,
      skin,
      i * 0.012,
      -0.005,
      0.019,
      0.012 + f('Cauliflowerear') * 0.6,
      0.017,
      0.011,
    )
    solid(
      ear,
      ball,
      skin,
      0,
      -0.029,
      0.003,
      0.013,
      0.015 + f('Earlobes'),
      0.016,
    )
    const eye = group(face)
    eye.position.set(
      i * (0.05 + f('Eyespacing')),
      eyeY,
      depth - 0.012 - f('Eyedepth') * 0.42,
    )
    eye.rotation.y = i * 0.31
    eye.rotation.z = i * (f('Eyetilt') * 25)
    const ey = 0.011 + f('Eyeopening') * 0.42 - f('Hoodedlids') * 0.18
    solid(eye, ball, '#f2e7dc', 0, 0, 0, size, ey, 0.008)
    const iris = irises[b.eyes]
    solid(
      eye,
      ball,
      iris,
      -i * 0.002,
      0,
      0.0065,
      0.009,
      Math.min(0.01, ey),
      0.0036,
    )
    solid(eye, ball, '#180f11', -i * 0.002, 0, 0.0097, 0.0055, 0.006, 0.0019)
    solid(eye, ball, '#fff', 0.001, 0.003, 0.011, 0.0017, 0.0018, 0.001)
    solid(
      eye,
      ball,
      skin,
      -i * size * 0.8,
      0.005,
      0.003,
      0.004 + f('Innercornerfold') * 0.24,
      0.006,
      0.005,
    )
    solid(
      eye,
      ball,
      '#422623',
      0,
      ey - 0.002,
      0.005,
      size,
      0.0015 + f('Lidcrease') * 0.1,
      0.0025,
    )
    const brow = group(face)
    brow.position.set(
      i * (0.052 + f('Browgap')),
      eyeY + 0.027 + f('Browheight'),
      depth - 0.003 + f('Browridge') * 0.5,
    )
    brow.rotation.set(
      0,
      i * 0.34,
      i * ([0.085, 0.27, -0.045][b.brow] + f('Browangle') * 24),
    )
    const thick = 0.006 + b.brow * 0.001 + f('Browthickness') * 0.35
    solid(
      brow,
      ball,
      hair,
      -i * 0.013,
      0,
      0,
      0.024 + f('Browlength') * 0.5,
      thick,
      0.006,
    ).rotation.z = i * (0.08 + f('Browarch') * 10)
    solid(
      brow,
      ball,
      hair,
      i * 0.017,
      -0.001,
      0,
      0.024 + f('Browlength') * 0.5,
      thick * 0.84,
      0.005,
    ).rotation.z = -i * (0.16 + f('Browarch') * 15)
    if ([1, 3].includes(b.paint))
      solid(
        eye,
        ball,
        b.paint === 1 ? '#251d19' : accent,
        0,
        -0.027,
        0.003,
        0.032,
        0.006,
        0.005,
      )
    if ([2, 3].includes(b.paint))
      solid(
        face,
        ball,
        b.paint === 2 ? '#ad122d' : accent,
        i * 0.023,
        0.065,
        depth - 0.002,
        0.008,
        0.024,
        0.005,
      )
  }
  const nose = group(face)
  nose.position.set(0, -0.021 - f('Noselength') * 0.6, depth)
  nose.rotation.x = f('Tipangle') * 14
  const tip = 0.017 + f('Noseprojection')
  solid(
    nose,
    ball,
    skin,
    0,
    0.009,
    0.003 + f('Nosebridge') * 0.45,
    0.015 + f('Bridgewidth') * 0.4,
    0.038 + f('Noselength') * 0.6,
    0.013,
  ).rotation.x = -0.26
  solid(
    nose,
    ball,
    skin,
    0,
    -0.017,
    tip,
    0.017 + f('Nosewidth') * 0.45,
    0.012 + f('Nosetip') * 0.42,
    0.013,
  )
  const lipY = -0.079 + f('Mouthheight') - f('Philtrum') * 0.4,
    lipZ = depth + 0.004 + f('Lipprojection') * 0.42 + f('Jawposition') * 0.76
  const width = 0.039 + f('Mouthwidth')
  for (const i of sides) {
    const x = i * (0.014 + f('Nostrilflare') * 0.54)
    solid(nose, ball, skin, x, -0.021, 0.005, 0.011, 0.008, 0.01)
    solid(nose, ball, '#64372a', x, -0.025, 0.013, 0.005, 0.0023, 0.0025)
    solid(
      face,
      ball,
      '#934938',
      i * width * 0.44,
      lipY + 0.003,
      lipZ,
      width * 0.57,
      0.005 + f('Upperlip') * 0.26 + f('Lipfullness') * 0.18,
      0.004,
    ).rotation.z = i * (-0.12 + f('Cupidsbow') * 18)
  }
  solid(
    face,
    ball,
    '#ab5c4b',
    0,
    lipY - 0.005,
    lipZ,
    width * 0.82,
    0.006 + f('Lowerlip') * 0.28 + f('Lipfullness') * 0.19,
    0.004,
  )
  for (const i of sides)
    solid(
      face,
      ball,
      '#3e2422',
      i * width * 0.49,
      lipY,
      lipZ + 0.003,
      width * 0.56,
      0.0018,
      0.0025,
    ).rotation.z = i * f('Mouthcorners') * 22
  if ([1, 3, 4, 5, 9, 10, 11].includes(b.beard)) {
    const goatee = [5, 10, 11].includes(b.beard)
    solid(
      face,
      ball,
      hair,
      0,
      -0.122 - chin,
      0.055,
      goatee ? 0.047 : 0.104 + jaw,
      b.beard === 3 ? 0.071 : b.beard === 4 ? 0.037 : 0.05,
      0.092 + f('Chinprojection'),
    )
  }
  for (const i of sides) {
    if ([2, 3, 5, 6, 9, 10, 11].includes(b.beard))
      solid(
        face,
        ball,
        hair,
        i * 0.019,
        lipY + 0.014,
        lipZ + 0.001,
        0.024,
        b.beard === 6 ? 0.01 : 0.007,
        0.006,
      ).rotation.z = -i * 0.22
    if ([1, 3, 4, 7, 9].includes(b.beard))
      solid(
        face,
        ball,
        hair,
        i * 0.089,
        -0.068,
        0.051,
        0.027,
        0.078,
        0.046,
      ).rotation.z = i * 0.24
    if (b.beard === 6)
      solid(
        face,
        ball,
        hair,
        i * 0.041,
        lipY + 0.002,
        lipZ - 0.005,
        0.006,
        0.017,
        0.005,
      ).rotation.z = i * 0.27
  }
  if ([8, 10, 11].includes(b.beard))
    solid(face, ball, hair, 0, lipY - 0.019, lipZ - 0.004, 0.015, 0.009, 0.005)
  const cut = b.hair
  if (cut) {
    const height = [
      0, 0.095, 0.118, 0.093, 0.083, 0.112, 0.091, 0.079, 0.059, 0.153, 0.104,
      0.115, 0.081, 0.117, 0.133, 0.093, 0.099, 0.078,
    ][cut]
    // Shape the hairline separately from the crown so the back follows the skull.
    const cap = surface(
      Array.from({ length: 18 }, (_, i) => i / 17),
      64,
      (t, u, v) => {
        const phi = Math.atan2(u, v)
        const ripple =
          Math.cos(phi * 18 + t * 4) + 0.52 * Math.sin(phi * 9 - t * 2)
        const front = Math.max(0, v)
        const start =
          0.09 -
          0.06 * (1 - v) -
          0.039 * Math.abs(u) ** 6 -
          (cut === 11 ? 0.07 : 0) +
          (cut === 5 || cut === 7 ? 0.04 : 0)
        const fringe =
          (0.003 * ripple + 0.006 * u - 0.005 * front) * Math.max(0, 1 - t * 4)
        const top = Math.max(0.193, 0.113 + height) + f('Crown')
        const base = Math.min(0.113, start) + fringe
        const y = base + (top - base) * Math.sin(t * Math.PI * 0.5)
        const dome = Math.sqrt(
          Math.max(0, 1 - (Math.max(0, y - 0.074) / (top - 0.074)) ** 2),
        )
        const r = dome * (1 + 0.015 * ripple - 0.077 * Math.max(0, 1 - t * 16))
        const width =
          (cut === 8 ? 0.049 : 0.149 + f('Temples') * 0.8) + 0.005 * front
        const sweep = Math.max(0, y - 0.117) / 0.1
        return [
          width * u * r + (cut === 3 ? sweep * 0.026 : 0),
          y,
          (depth + 0.031 + f('Forehead') * front) * v * r -
            0.008 -
            (cut === 6 ? sweep * 0.047 : 0),
        ]
      },
    )
    solid(face, cap, hair)
    if ([2, 9].includes(cut))
      for (let i = 0; i < 18; i++)
        solid(
          face,
          ball,
          hair,
          0.105 * Math.sin(i * 2.4),
          0.154 + 0.026 * Math.sin(i * 3),
          0.109 * Math.cos(i * 2.4),
          0.054,
          0.062,
          0.055,
        )
    if ([3, 10, 11].includes(cut))
      for (const i of sides)
        solid(
          face,
          ball,
          hair,
          i * 0.057,
          0.137,
          0.003,
          0.083,
          0.052,
          0.143,
        ).rotation.z = -i * 0.32
    if (cut === 4 || cut === 15)
      solid(
        face,
        ball,
        hair,
        0,
        cut === 15 ? 0.012 : 0.166,
        -0.154,
        0.073,
        cut === 15 ? 0.157 : 0.084,
        0.087,
      )
    if (cut === 8 || cut === 16)
      solid(face, ball, hair, 0, 0.141, -0.024, 0.045, 0.105, 0.179)
    if (cut === 11)
      for (const i of sides)
        solid(face, ball, hair, i * 0.095, -0.003, -0.091, 0.063, 0.181, 0.099)
    if (cut === 12)
      for (let i = -3; i <= 3; i++)
        solid(
          face,
          ball,
          hair,
          i * 0.034,
          0.165 - 0.005 * i * i,
          -0.011,
          0.02,
          0.038,
          0.134,
        )
    if (cut === 13)
      solid(
        face,
        ball,
        hair,
        -0.011,
        0.174,
        0.059,
        0.12,
        0.065,
        0.093,
      ).rotation.z = 0.17
    if (cut === 14) solid(face, tube, hair, 0, 0.194, 0, 0.126, 0.102, 0.132)
  }
  if (b.kit === 1) solid(face, tube, accent, 0, 0.088, 0, 0.144, 0.031, 0.155)
  if (b.kit === 2 || b.kit === 3) {
    const shade = b.kit === 3 ? '#121529' : accent
    for (const i of sides)
      solid(
        face,
        ball,
        shade,
        i * 0.053,
        0.008,
        depth,
        0.049,
        0.025,
        0.011,
      ).rotation.y = i * 0.29
    solid(face, block, shade, 0, 0.008, depth, 0.039, 0.007, 0.009)
  }
}
export function fighter(scene, b, bare, referee = false) {
  const root = group(scene),
    face = group(root),
    torso = group(root),
    skin = skins[b.skin],
    shorts = colors[b.shorts],
    gloves = colors[b.gloves],
    hair = dyes[b.dye],
    accent = colors[b.trim]
  const bulk = 0.81 + b.muscle * 0.003 + b.fat * 0.0034
  root.scale.setScalar(b.height / 180)
  const hips = solid(root, ball, shorts, 0, 0, 0, 0.21 * bulk, 0.167, 0.166),
    belt = solid(root, tube, '#101324')
  const bodyMesh = trunk(b, bulk)
  solid(torso, bodyMesh, skin)
  sculpt(face, b, skin, hair, accent)
  if (b.backInk)
    for (const i of sides)
      for (let j = 0; j < b.backInk + 2; j++)
        solid(
          torso,
          ball,
          b.backInk === 3 ? '#94222e' : '#2d2231',
          i * (0.047 + 0.018 * j),
          0.39 - 0.016 * j,
          -0.138 * bulk + 0.004 * j,
          0.013,
          0.074 - j * 0.006,
          0.012,
        ).rotation.z = i * -0.49
  if (b.tattoo)
    for (let j = 0; j < 2 + b.tattoo; j++)
      solid(
        torso,
        block,
        '#302634',
        -0.12 + j * 0.021,
        0.403,
        0.165 * bulk,
        0.012,
        0.08 - j * 0.009,
        0.011,
      ).rotation.z = -0.4
  const neck = solid(root, tube, skin)
  const limbs = sides.map((i) => {
    const glove = group(root)
    if (!bare) {
      if (b.mitt === 1) glove.scale.set(1.13, 1.18, 1.15)
      if (b.mitt === 2) {
        glove.scale.set(0.93, 0.91, 0.94)
        for (let j = 0; j < 4; j++)
          solid(
            glove,
            ball,
            skin,
            (j - 1.5) * 0.034,
            0.064,
            0.055,
            0.019,
            0.032,
            0.036,
          )
      }
      solid(glove, block, accent, 0, 0.003, 0.101, 0.073, 0.022, 0.009)
    }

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
      upper: limb(root, skin, true, bulk),
      leg: limb(root, skin, false, bulk),
      legMark:
        b.legInk && (b.legInk === 3 || i === (b.legInk === 1 ? 1 : -1))
          ? solid(root, tube, '#242136')
          : null,
      wrap: solid(root, tube, bare ? '#ebe7d5' : colors[b.wrap]),

      pants: solid(root, rod, shorts),
      trim: solid(root, tube, b.pattern === 3 ? shorts : accent),
      tattoo:
        b.armInk && (b.armInk === 3 || i === (b.armInk === 1 ? 1 : -1))
          ? solid(root, tube, '#312839')
          : null,
      stripe:
        b.pattern === 1 || b.pattern === 2 ? solid(root, tube, accent) : null,

      foot: solid(root, ball, skin, 0, 0, 0, 0.072, 0.065, 0.144),
    }
  })
  if (referee) {
    const dark = solid(torso, block, '#0c0b10', 0, 0.235, 0, 0.27, 0.414, 0.215)
    torso.children.forEach((x) => (x.material = dark.material))
    solid(torso, block, '#efbc27', -0.102, 0.394, 0.158, 0.044, 0.04, 0.011)
    for (const l of limbs) {
      const sleeve = l.upper.geometry
      // First six rows of each upper-arm mesh form the referee's short sleeves.
      const seam = 6 * 12 * 6
      sleeve.addGroup(0, seam, 0)
      sleeve.addGroup(seam, sleeve.index.count - seam, 1)
      l.upper.material = [dark.material, l.upper.material]
      for (const k of ['leg', 'foot', 'trim', 'pants', 'wrap'])
        l[k].material = dark.material
    }
    solid(face, tube, '#ae0c23', 0, 0.16, 0, 0.128, 0.12, 0.13)
    solid(face, tube, '#ebe6d9', 0, 0.108, 0, 0.14, 0.036, 0.14)
    solid(face, ball, '#d7202d', 0.039, 0.217, 0, 0.099, 0.048, 0.079)
    solid(face, ball, '#f7efeb', 0.132, 0.19, 0, 0.046, 0.046, 0.046)
  }
  const rig = {
    root,
    dispose: () =>
      root.traverse((m) => {
        if (m.geometry && ![block, rod, tube, ball].includes(m.geometry))
          m.geometry.dispose()
      }),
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
      face.rotateX((a.preview ? 0.028 : 0.09) - a.recoil * 0.03)
      face.rotateZ(-a.sway * 0.04)
      fit(neck, p.chest, p.head, 0.075, 0.078)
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
        l.upper.deform(sh, el, hand)
        l.leg.deform(hip, knee, ank)
        if (l.legMark)
          fit(
            l.legMark,
            knee.clone().lerp(ank, 0.25),
            knee.clone().lerp(ank, 0.41),
            0.088 * bulk,
          )
        fit(
          l.wrap,
          el.clone().lerp(hand, 0.53),
          el.clone().lerp(hand, 0.81),
          0.073 * bulk,
        )
        l.glove.position.copy(hand)
        l.glove.quaternion.setFromUnitVectors(
          up,
          hand.clone().sub(el).normalize(),
        )
        l.glove.rotateY(i * 0.28)

        if (l.tattoo)
          fit(
            l.tattoo,
            sh.clone().lerp(el, 0.34),
            sh.clone().lerp(el, 0.62),
            0.092 * bulk,
          )
        if (l.stripe)
          fit(
            l.stripe,
            hip.clone().lerp(knee, 0.26),
            hip.clone().lerp(knee, b.pattern === 1 ? 0.326 : 0.492),
            0.142 * bulk,
            0.15,
          )

        fit(
          l.pants,
          hip,
          knee.clone().lerp(hip, b.pattern === 3 ? 0.55 : 0.35),
          0.144 * bulk,
          0.151,
          0.05,
        )
        fit(
          l.trim,
          hip.clone().lerp(knee, b.pattern === 3 ? 0.385 : 0.565),
          hip.clone().lerp(knee, b.pattern === 3 ? 0.46 : 0.64),
          0.123 * bulk,
          0.13,
        )

        l.foot.position.copy(ank)
        l.foot.position.z += 0.057
        l.foot.position.y -= 0.017
      }
    },
  }
  return rig
}

// Camera-local arms have their own depth range, so a guard can never cross the eye.
export function firstPersonArms(camera, b, bare) {
  const root = group(camera)
  const hands = sides.map((i) => {
    const glove = group(root)
    const color = bare ? skins[b.skin] : colors[b.gloves]
    solid(glove, ball, color, 0, 0, 0, 0.083, 0.104, 0.094)
    solid(glove, ball, color, -i * 0.066, -0.027, 0.015, 0.033, 0.058, 0.051)
    if (!bare)
      solid(glove, block, colors[b.trim], 0, 0.008, 0.093, 0.061, 0.02, 0.006)
    return {
      glove,
      arm: solid(root, rod, skins[b.skin]),
      wrap: solid(root, tube, colors[b.wrap]),
      i,
    }
  })
  root.traverse((o) => (o.castShadow = false))
  return {
    root,
    update(a, aspect, fov) {
      const spec = moves[a.move],
        lead = a.lead ? 1 : -1
      const high = a.guard === 'high',
        low = a.guard === 'low'
      const strike = [
        'jab',
        'cross',
        'hook',
        'inside',
        'hammer',
        'uppercut',
        'elbow',
        'overhand',
        'feint',
      ].includes(a.move)
      const hand = strikingSide(a, a.move) ? 1 : -1
      const progress = spec
        ? clamp(
            a.phase < spec[0]
              ? a.phase / spec[0]
              : (spec[1] - a.phase) / (spec[1] - spec[0]),
          )
        : 0
      const zoom = Math.tan((fov * Math.PI) / 360)
      root.scale.setScalar(Math.min(1, aspect * 1.1))
      for (const { i, glove, arm, wrap } of hands) {
        const hit =
          strike && hand === i
            ? Math.sin((progress * Math.PI) / 2) *
              (a.move === 'feint' ? 0.42 : 1)
            : 0
        const x =
          Math.min(0.284, (aspect * 0.286) / Math.min(1, aspect * 1.1)) * zoom
        const point = V(
          i * x,
          (high ? -0.108 : low ? -0.337 : -0.242) * zoom,
          -0.493,
        )
        point.lerp(
          V(
            i * 0.06,
            a.toBody ? -0.315 : -0.027,
            a.move === 'elbow' ? -0.58 : -0.81,
          ),
          hit,
        )
        if (a.move === 'overhand') point.y += Math.sin(hit * Math.PI) * 0.174
        if (a.move === 'hook' || a.move === 'elbow')
          point.x += i * Math.sin(hit * Math.PI) * 0.115
        if (a.move === 'uppercut') point.y -= Math.sin(hit * Math.PI) * 0.14
        const elbow = V(i * x * 1.43, -0.52 * zoom, -0.22)
        glove.position.copy(point)
        fit(arm, elbow, point, 0.07)
        fit(
          wrap,
          elbow.clone().lerp(point, 0.54),
          elbow.clone().lerp(point, 0.75),
          0.069,
        )
      }
    },
  }
}
