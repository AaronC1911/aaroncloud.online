import { anatomy } from './anatomy.js'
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
import { tones as skins, dyes } from './likeness.js?v=4'
const ball = new T.SphereGeometry(1, 10, 7),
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
          (a.phase < spec[0] ? v ** 1.72 : clamp(1 - (a.phase - spec[0]) / (spec[1] - spec[0]))),
      )
    : 0
  const lead = a.lead ? -1 : 1,
    hand = strikingSide(a, m) ? -1 : 1
  const kick = ['low', 'body', 'high', 'teep', 'sweep'].includes(m) ? hit : 0
  const duck = a.bend * 0.26 + (m === 'shoot' ? hit * 0.42 : 0) + (a.guard === 'sprawl' ? 0.32 : 0)
  const lean =
      a.lean * 0.26 + Math.tanh(a.sway * 0.26) * 0.14 + (a.hurt ? Math.sin(a.hurt * 9) * 0.1 : 0),
    breath = Math.sin(time * (a.stamina < 40 ? 5 : 2.7) + a.id) * (0.012 + (100 - a.stamina) * 0.00014)
  const drive = Math.sin(v * Math.PI) * (m === 'cross' || m === 'hook' || m === 'overhand' ? 0.047 : 0)
  const bob = 0.025 * Math.sin(a.step * 2) * a.pace,
    drop = duck - bob + (a.toBody ? hit * 0.18 : 0) + (a.hurt ? Math.sin(a.hurt * 12) * 0.045 : 0)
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
    hand * punch * (m === 'overhand' ? 0.21 : 0.154) +
    lead * ((a.portrait || a.relax ? 0.005 : 0.05) - kick * 0.21)
  const leg = a.b.legs * 0.008,
    arm = 1 + a.b.arms * 0.01
  const p = {
    pel: V(
      -hand * drive + Math.sin(a.step) * a.pace * 0.03,
      leg + 0.91 - drop * 0.64,
      -0.04 + punch * 0.063 - kick * 0.046,
    ),
    chest: V(
      lean * 0.63,
      1.38 - drop + breath,
      0.06 +
        (m === 'overhand' ? 0.19 : 0.105) * hit +
        duck * 0.41 -
        kick * 0.16 -
        Math.tanh(a.recoil * 0.22) * 0.125,
    ),
    head: V(
      lean,
      1.64 - drop + breath,
      0.135 +
        (m === 'overhand' ? 0.25 : 0.134) * hit +
        duck * 0.55 -
        Math.tanh(a.recoil * 0.3) * 0.209 -
        kick * 0.27,
    ),
  }
  for (const i of sides) {
    const front = i === lead,
      walk = Math.sin(a.step) * i * a.pace
    const hip = (p['hip' + i] = p.pel
      .clone()
      .add(V(i * 0.105, -0.02, (front ? 0.04 : -0.04) + i * twist * 0.32)))
    const ankle = (p['ank' + i] = V(i * 0.21, 0.074, (front ? 0.29 : -0.33) + walk * 0.18))
    if (a.preview) ankle.z *= a.portrait ? 0.36 : 0.69
    ankle.y += Math.max(0, Math.cos(a.step) * i) * 0.1 * a.pace
    let lift = front && a.guard === 'check' ? 0.87 : i === hand ? (m === 'knee' ? hit : kick) : 0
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
        V(i * (1 - lift) * 0.7, y, m === 'knee' || a.guard === 'check' ? 0.31 : 0.94 + leg),
        lift,
      )
      hip.z += lift * 0.19
    }
    // Push off the rear foot into the strike, then settle the heel.
    if (!front && !lift) {
      ankle.y += punch * 0.046
      ankle.z += punch * 0.069
      ankle.x += i * punch * 0.048
    }
    if (a.guard === 'sprawl') ankle.z -= 0.53
    p['knee' + i] = midpoint(
      hip,
      ankle,
      (a.preview ? 0.427 : 0.447) + leg * 0.5,
      V(i * (0.28 + lift * 0.7), lift, 1),
    )
    const shoulder = (p['sh' + i] = p.chest
      .clone()
      .add(
        V(
          i * (0.202 - Math.abs(twist) * 0.23) * (1 + a.b.shoulders * 0.013),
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
    if (a.portrait || a.relax || a.loose) glove.set(i * 0.37, 0.83 + breath, 0.18)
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
    if (a.ref && a.raise) glove.lerp(V(i * 0.57, i === a.raiseSide ? 1.93 : 1.13, 0.16), a.raise)
    if (a.guard === 'high') glove.set(lean + i * 0.098, 1.635 - drop, 0.316)
    if (a.guard === 'low') glove.set(i * 0.118, 1.208, 0.278)
    if (a.guard === 'catch') glove.set(i * 0.147, 1.13, 0.55)
    if (a.mode === 'clinch' || a.mode === 'catch')
      glove.set(
        i * (a.grip ? 0.235 : 0.263),
        a.mode === 'catch' ? 0.93 : a.grip === 4 || a.grip === 1 ? 1.59 : a.grip >= 2 ? 1.06 : 1.36,
        0.51,
      )
    if (['tie', 'collar', 'trip', 'back', 'underhook', 'lock', 'shove', 'slam', 'shoot'].includes(m))
      glove.lerp(V(i * 0.22, m === 'shoot' ? 0.63 : m === 'slam' ? 1.54 : 1.27, 0.77), hit)
    if (i === hand && punch) {
      const arc = Math.sin(v * Math.PI)
      const hook = ['hook', 'inside', 'elbow', 'overhand'].includes(m)
      glove.lerp(
        V(
          hook ? i * (0.04 + arc * 0.54) : i * 0.066,
          (a.toBody ? 1.1 : 1.614) +
            (m === 'overhand' ? 0.51 * arc : m === 'uppercut' ? 0.09 - arc * 0.48 : 0),
          (m === 'elbow' ? 0.41 : hook ? 0.815 : 0.962) * arm,
        ),
        m === 'feint' ? punch * 0.45 : punch,
      )
    }
    p['el' + i] = midpoint(
      shoulder,
      glove,
      (a.portrait ? 0.284 : 0.313) * arm,
      V(i * (m === 'hook' ? 1.5 : 0.46), -1, -0.4),
    )
    if (m === 'elbow' && i === hand) p['el' + i].lerp(V(i * 0.03, a.toBody ? 1.16 : 1.61, 0.781), punch)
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
      old[k] = pos.clone().add(V(-a.sway * 0.002, -0.003, 0.007 + 0.024 * pos.y))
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
        r.points[k].y = Math.max(k === 'head' || k === 'chest' ? 0.15 : 0.092, r.points[k].y)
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
// Ring strips for fitted clothing and hair.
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
function trunks(root, b, side, shorts, accent) {
  const geo = surface(
    [-0.5, -0.45, -0.4, -0.36, -0.25, -0.18, -0.09, 0.04, 0.29, 0.45, 0.5],
    24,
    (h, u, v) => {
      const folds = 0.017 * Math.cos(u * 17 + h * 6) + 0.018 * Math.sin(v * 17 + h * 12)
      return [u * (0.836 + h * 0.053 + folds), h, v * (0.925 + h * 0.06 + folds)]
    },
  ).toNonIndexed()
  const colors = [],
    p = geo.attributes.position
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3,
      x = side * p.getX(i)
    const stripe =
      y > 0.45 ||
      (x > 0.77 && y > 0.04) ||
      (b.pattern === 1 && ((y < -0.36 && y > -0.4) || (y < -0.09 && y > -0.18))) ||
      (b.pattern === 2 && x > 0.39 + y * 0.6)
    const c = new T.Color(stripe ? accent : shorts)
    for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 }),
  )
  root.add(m)
  m.castShadow = true
  return m
}
function hairstyle(face, b, hair, accent) {
  const f = (k) => b[k] * 0.0001,
    depth = 0.144
  const cut = b.hair
  if (cut && cut !== 17) {
    const height = [
      0, 0.095, 0.118, 0.093, 0.083, 0.112, 0.091, 0.079, 0.059, 0.153, 0.104, 0.115, 0.081, 0.117,
      0.133, 0.093, 0.083, 0.078,
    ][cut]
    // Shape the hairline separately from the crown so the back follows the skull.
    const cap = surface(
      Array.from({ length: 11 }, (_, i) => i / 10),
      36,
      (t, u, v) => {
        const phi = Math.atan2(u, v)
        const ripple = Math.cos(phi * 18 + t * 4) + 0.52 * Math.sin(phi * 9 - t * 2)
        const front = Math.max(0, v)
        const start =
          0.098 -
          0.06 * (1 - v) -
          0.039 * Math.abs(u) ** 6 -
          (cut === 11 ? 0.07 : 0) +
          (cut === 5 || cut === 7 ? 0.04 : 0)
        const fringe = (0.0018 * ripple + 0.006 * u - 0.005 * front) * Math.max(0, 1 - t * 4)
        const top = Math.max(0.209, 0.122 + height) + f('Crown')
        const base = Math.min(0.113, start) + fringe
        const y = base + (top - base) * Math.sin(t * Math.PI * 0.5)
        const dome = Math.sqrt(Math.max(0, 1 - (Math.max(0, y - 0.074) / (top - 0.074)) ** 2))
        const r = dome * (1 + 0.022 * ripple - 0.077 * Math.max(0, 1 - t * 16))
        const width = (cut === 8 ? 0.049 : 0.149 + f('Temples') * 0.8) + 0.005 * front
        const sweep = Math.max(0, y - 0.117) / 0.1
        return [
          width * u * r + (cut === 3 ? sweep * 0.026 : 0),
          y,
          (depth + 0.031 + f('Forehead') * front) * v * r - 0.008 - (cut === 6 ? sweep * 0.047 : 0),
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
        solid(face, ball, hair, i * 0.057, 0.137, 0.003, 0.083, 0.052, 0.143).rotation.z = -i * 0.32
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
    if (cut === 8 || cut === 16) solid(face, ball, hair, 0, 0.141, -0.024, 0.045, 0.105, 0.179)
    if (cut === 11)
      for (const i of sides) solid(face, ball, hair, i * 0.095, -0.003, -0.091, 0.063, 0.181, 0.099)
    if (cut === 12)
      for (let i = -3; i <= 3; i++)
        solid(face, ball, hair, i * 0.034, 0.165 - 0.005 * i * i, -0.011, 0.02, 0.038, 0.134)
    if (cut === 13) solid(face, ball, hair, -0.011, 0.174, 0.059, 0.12, 0.065, 0.093).rotation.z = 0.17
    if (cut === 14) solid(face, tube, hair, 0, 0.194, 0, 0.126, 0.102, 0.132)
  }
  if (b.kit === 1) solid(face, tube, accent, 0, 0.088, 0, 0.144, 0.031, 0.155)
  if (b.kit === 2 || b.kit === 3) {
    const shade = b.kit === 3 ? '#121529' : accent
    for (const i of sides)
      solid(face, ball, shade, i * 0.053, 0.008, depth, 0.049, 0.025, 0.011).rotation.y = i * 0.29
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
  const hips = solid(
      root,
      surface([-0.134, -0.103, -0.064, -0.019, 0.044, 0.088, 0.108], 24, (y, u, v) => {
        const taper = 1 - Math.max(0, -y - 0.04) * 3.7
        return [u * (0.218 - 0.16 * y) * bulk * taper, y, v * 0.165 * bulk * taper]
      }),
      shorts,
    ),
    belt = solid(root, tube, '#101324')
  const body = anatomy(root, face, b, skin, hair, accent, solid, referee, shorts)
  const cap = group(face)
  cap.scale.set(0.52, 0.56, 0.601)
  cap.position.z = -0.001
  hairstyle(cap, b, hair, accent)
  const limbs = sides.map((i) => {
    const glove = group(root)
    if (!bare) {
      if (b.mitt === 1) glove.scale.set(1.13, 1.18, 1.15)
      if (b.mitt === 2) {
        glove.scale.set(0.93, 0.91, 0.94)
        for (let j = 0; j < 4; j++)
          solid(glove, ball, skin, (j - 1.5) * 0.034, 0.064, 0.055, 0.019, 0.032, 0.036)
      }
      solid(glove, block, accent, 0, 0.003, 0.08, 0.073, 0.022, 0.009)
    }

    solid(
      glove,
      ball,
      bare ? skin : gloves,
      0,
      0,
      0,
      bare ? 0.069 : 0.083,
      bare ? 0.078 : 0.091,
      bare ? 0.071 : 0.082,
    )
    solid(glove, ball, bare ? skin : gloves, -i * 0.067, -0.013, 0.025, 0.042, 0.061, 0.054)
    if (b.mitt !== 1 || bare)
      for (let j = 0; j < 4; j++) {
        solid(glove, ball, bare ? skin : gloves, (j - 1.5) * 0.032, 0.047, -0.039, 0.019, 0.04, 0.039)
        solid(glove, ball, skin, (j - 1.5) * 0.032, 0.023, -0.065, 0.016, 0.027, 0.023)
      }
    return {
      i,
      glove,
      wrap: solid(root, tube, bare ? '#ebe7d5' : colors[b.wrap]),

      pants: trunks(root, b, i, shorts, accent),
    }
  })
  const rig = {
    root,
    dispose: () => {
      body.dispose()
      for (const l of limbs) l.pants.material.dispose()
      root.traverse((m) => {
        if (m.geometry && ![block, rod, tube, ball].includes(m.geometry)) m.geometry.dispose()
      })
    },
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
      torso.quaternion.setFromUnitVectors(up, p.chest.clone().sub(p.pel).normalize())

      face.quaternion.copy(torso.quaternion)
      const snap = Math.tanh(a.recoil * 0.29)
      // The head leads, with a slower follow-through from the upper body.
      if (!a.down && a.mode === 'free') {
        const spring = 1 - Math.exp(-dt * 18)
        rig.follow = (rig.follow || 0) + (snap - (rig.follow || 0)) * spring
        p.chest.z -= rig.follow * 0.055
        p.head.z -= rig.follow * 0.046
        p.head.y += Math.max(0, snap) * 0.026
        face.position.copy(p.head)
      } else rig.follow = 0
      face.rotateX((a.preview ? 0.02 : 0.095) - snap * 0.46)
      face.rotateY(-Math.tanh(a.sway * 0.34) * 0.62)
      face.rotateZ(-Math.tanh(a.sway * 0.25) * 0.22)
      body.update(p, torso.quaternion)
      hips.position.copy(p.pel)
      hips.quaternion.copy(torso.quaternion)
      fit(
        belt,
        p.pel.clone().lerp(p.chest, 0.14),
        p.pel.clone().lerp(p.chest, 0.255),
        0.205 * bulk,
        0.167 * bulk,
      )
      for (const l of limbs) {
        const i = l.i,
          sh = p['sh' + i],
          el = p['el' + i],
          hand = p['hand' + i],
          hip = p['hip' + i],
          knee = p['knee' + i],
          ank = p['ank' + i]
        fit(l.wrap, el.clone().lerp(hand, 0.53), el.clone().lerp(hand, 0.81), 0.061 * bulk)
        l.glove.position.copy(hand)
        l.glove.quaternion.setFromUnitVectors(up, hand.clone().sub(el).normalize())
        l.glove.rotateY(i * 0.28)

        fit(
          l.pants,
          hip.clone().lerp(knee, -0.045),
          knee.clone().lerp(hip, b.pattern === 3 ? 0.55 : 0.35),
          0.139 * bulk,
          0.151 * bulk,
          0.05,
        )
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
    if (!bare) solid(glove, block, colors[b.trim], 0, 0.008, 0.093, 0.061, 0.02, 0.006)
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
        ? clamp(a.phase < spec[0] ? a.phase / spec[0] : (spec[1] - a.phase) / (spec[1] - spec[0]))
        : 0
      const zoom = Math.tan((fov * Math.PI) / 360)
      root.scale.setScalar(Math.min(1, aspect * 1.1))
      for (const { i, glove, arm, wrap } of hands) {
        const hit =
          strike && hand === i ? Math.sin((progress * Math.PI) / 2) * (a.move === 'feint' ? 0.42 : 1) : 0
        const x = Math.min(0.284, (aspect * 0.286) / Math.min(1, aspect * 1.1)) * zoom
        const point = V(i * x, (high ? -0.108 : low ? -0.337 : -0.242) * zoom, -0.493)
        point.lerp(V(i * 0.06, a.toBody ? -0.315 : -0.027, a.move === 'elbow' ? -0.58 : -0.81), hit)
        if (a.move === 'overhand') point.y += Math.sin(hit * Math.PI) * 0.174
        if (a.move === 'hook' || a.move === 'elbow') point.x += i * Math.sin(hit * Math.PI) * 0.115
        if (a.move === 'uppercut') point.y -= Math.sin(hit * Math.PI) * 0.14
        const elbow = V(i * x * 1.43, -0.52 * zoom, -0.22)
        glove.position.copy(point)
        fit(arm, elbow, point, 0.07)
        fit(wrap, elbow.clone().lerp(point, 0.54), elbow.clone().lerp(point, 0.75), 0.069)
      }
    },
  }
}
