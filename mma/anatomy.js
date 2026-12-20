import * as T from './lib/three.module.min.js'
import { vertices, triangles } from './athlete.js'
import { irises } from './likeness.js?v=4'
const V = (...a) => new T.Vector3(...a),
  bell = (x, r) => Math.exp(-(x * x) / (r * r))
const sides = [-1, 1],
  head = V(0, 1.64, 0.057),
  pel = V(0, 0.938, 0.007),
  ch = V(0, 1.4, 0.022)
const ball = new T.SphereGeometry(1, 10, 7)
export function anatomy(root, face, b, skin, hair, accent, solid, ref, shorts) {
  const g = new T.BufferGeometry(),
    pos = [],
    indices = [],
    weights = [],
    colors = []
  const f = (k) => (b[k] || 0) * 0.00007
  const tone = new T.Color(skin),
    ink = new T.Color(hair),
    brown = new T.Color('#221719')
  const width = 1 + f('Headwidth') * 12,
    length = 1 + f('Facelength') * 11
  const eyeX = 0.0305 + f('Eyespacing'),
    eyeY = f('Eyeheight'),
    eyeZ = 0.0725 - f('Eyedepth') * 0.5
  const muscle = b.muscle / 100,
    fat = (b.fat - 14) / 26
  for (let j = 0; j < vertices.length; j += 11) {
    let x = vertices[j] / 10000,
      y = vertices[j + 1] / 10000,
      z = vertices[j + 2] / 10000
    const X = Math.abs(x),
      i = Math.sign(x),
      c = tone.clone(),
      bone = vertices[j + 3]
    indices.push(...vertices.slice(j + 3, j + 7))
    weights.push(...vertices.slice(j + 7, j + 11))
    if (y > 1.49) {
      const h = y - 1.64,
        front = z > 0.092,
        side = X > 0.064 && z < 0.1
      x *= 1 + 0.071 * bell(h + 0.077, 0.042)
      const jaw = bell(h + 0.09, 0.035),
        chin = bell(h + 0.108, 0.023) * bell(x, 0.032),
        cheek = bell(h + 0.03, 0.025) * bell(X - 0.044, 0.026)
      const eye = bell(X - 0.03, 0.023) * bell(h, 0.018),
        nose = bell(x, 0.016) * bell(h + 0.034, 0.026),
        lip = bell(x, 0.027) * bell(h + 0.069, 0.012)
      if (front) {
        x +=
          i *
          (jaw * (f('Jawwidth') + f('Jawdefinition') * 0.5 + f('Jowls') * 0.45) +
            chin * (f('Chinwidth') + f('Chinshape') * 0.4) +
            f('Cheekbonewidth') * cheek +
            eye * (f('Eyespacing') + (X - 0.03) * f('Eyesize') * 23) +
            nose * (f('Nosewidth') + f('Nostrilflare') * 0.5 + f('Bridgewidth') * 0.4) +
            lip * f('Mouthwidth'))
        y +=
          jaw * f('Jawangle') -
          chin * f('Chinlength') +
          cheek * f('Cheekboneheight') +
          eye * (eyeY + (X - 0.03) * f('Eyetilt') * 22 + h * (f('Eyeopening') - f('Hoodedlids')) * 38) -
          nose * (f('Noselength') - f('Tipangle') * 0.6) +
          lip *
            (f('Mouthheight') + f('Mouthcorners') * X * 37 + f('Cupidsbow') * 0.3 + f('Philtrum') * 0.3)
        z +=
          chin * (f('Chinprojection') - bell(x, 0.006) * f('Chincleft')) +
          jaw * f('Jawposition') +
          cheek * (f('Cheekbones') + f('Cheekfullness')) +
          eye * (eyeZ - 0.0725 + f('Innercornerfold') * 0.2) +
          nose * (f('Noseprojection') + f('Nosebridge') * 0.46 + f('Nosetip') * 0.6) +
          lip * (f('Lipprojection') + f('Lipfullness') + (h < -0.069 ? f('Lowerlip') : f('Upperlip'))) +
          bell(h - 0.04, 0.027) * f('Forehead') +
          bell(h - 0.017, 0.009) * f('Browridge')
        c.multiplyScalar(
          1 -
            0.38 * eye -
            0.23 * bell(h + 0.067, 0.0028) * bell(x, 0.023) -
            (0.12 + f('Undertheeyes') * 12) * bell(h + 0.012, 0.009) * bell(X - 0.03, 0.018) -
            (0.12 + f('Lidcrease') * 12) * bell(h - 0.008, 0.005) -
            (0.06 + f('Smilelines') * 8) * bell(X - 0.026, 0.006) * jaw,
        )
        c.lerp(new T.Color('#943c37'), lip * 0.68)
        if (
          (b.paint & 1 && Math.abs(h) < 0.012 && X > 0.012) ||
          (b.paint & 2 && Math.abs(X - 0.042) < 0.008 && h > -0.055 && h < 0.045)
        )
          c.set(accent)
      }
      if (side) {
        x += i * (f('Earangle') + f('Earsize') * 0.6 + f('Cauliflowerear') * 0.5)
        y += f('Earheight') + f('Eartilt') * h * 10 - f('Earlobes') * jaw
      }
      if (
        b.hair &&
        b.hair !== 8 &&
        y > 1.62 + Math.max(0, z - 0.064) * 0.84 + (b.hair === 5 || b.hair === 7 ? 0.012 : 0)
      )
        c.copy(ink)
      const beard = b.beard,
        stache =
          [2, 3, 5, 6, 9, 10, 11].includes(beard) &&
          Math.abs(h + 0.054 + X * 0.27) < 0.006 &&
          X < (beard === 6 ? 0.034 : 0.026)
      if (
        z > 0.074 &&
        (stache ||
          ([1, 3, 4, 7, 9].includes(beard) &&
            X > 0.052 &&
            h < -0.012 &&
            h > -0.09 &&
            (beard !== 7 || h > -0.054)) ||
          ([1, 3, 4, 5, 8, 9, 10, 11].includes(beard) &&
            h < -0.087 + X * (beard === 3 ? 0.72 : 0.37) &&
            X < ([5, 8, 10, 11].includes(beard) ? (beard === 8 ? 0.009 : 0.022) : 0.065) &&
            h > -0.13))
      ) {
        c.lerp(ink, beard === 4 ? 0.48 : 0.94)
        if (beard === 3) {
          y -= 0.009 * chin
          z += 0.003
        }
      }
      x *= 1 + bell(h - 0.04, 0.02) * f('Temples') * 10 + f('Headshape') * h * 80
      z += z < 0.02 ? -f('Backofhead') : 0
      if (y > 1.5 && y < 1.53 && z > 0.096) c.multiplyScalar(0.83)
      const blend = Math.min(1, (y - 1.49) * 20)
      x *= 1 + blend * (width * 1.1 - 1)
      y += blend * ((y - 1.64) * (length * 1.06 - 1) + f('Crown') * bell(h - 0.105, 0.025))
      z += (z - 0.057) * blend * (0.05 + f('Skulllength') * 10)
    } else {
      const arm = [3, 4, 9, 10].includes(bone),
        leg = [5, 6, 11, 12].includes(bone)
      if (arm || leg) {
        const start = arm ? V(i * 0.188, 1.4, 0.021) : V(i * 0.11, 0.933, -0.004),
          mid = arm ? V(i * 0.355, 1.208, 0.019) : V(i * 0.153, 0.507, 0.031),
          end = arm ? V(i * 0.488, 1.082, 0.207) : V(i * 0.196, 0.072, 0.019)
        const upper = [3, 5, 9, 11].includes(bone),
          axis = new T.Line3(upper ? start : mid, upper ? mid : end),
          p = V(x, y, z),
          q = axis.closestPointToPoint(p, true, V())
        p.sub(q)
          .multiplyScalar(0.92 + 0.29 * muscle + 0.14 * fat)
          .add(q)
        x = p.x
        y = p.y
        z = p.z
        if (leg && y > (b.pattern === 3 ? 0.78 : 0.705)) {
          const t = Math.min(1, (y - (b.pattern === 3 ? 0.78 : 0.705)) * 35)
          x += (q.x - x) * t * 0.4
          z += (q.z - z) * t * 0.4
          c.lerp(new T.Color(shorts), t)
        }
        const mark = arm ? b.armInk || (b.tattoo & 1 ? 1 : 0) : b.legInk
        if (
          (mark === 3 || mark === (i > 0 ? 1 : 2)) &&
          (arm ? y > 1.22 && y < 1.426 : y > 0.24 && y < 0.42) &&
          Math.sin(y * 145 + Math.sin(x * 98) * 2 + z * 46) > 0.04
        )
          c.lerp(brown, 0.83)
      } else if (y > 0.94) {
        if (y < 1.015) c.set(shorts)
        const waist = bell(y - 1.09, 0.19),
          pec = bell(y - 1.316, 0.074)
        x *= 1 + (0.22 * fat + 0.035) * waist + (0.095 * muscle + b.shoulders * 0.008) * pec
        z += (z - 0.026) * (0.28 * muscle + 0.49 * fat * waist)
        if (z > 0.08) {
          const cuts =
            bell(x, 0.009) +
            bell(y - 1.257, 0.012) * bell(X - 0.077, 0.085) +
            bell(x, 0.09) * bell(y - 1.16, 0.089) * Math.pow(Math.cos(y * 53), 8)
          z += 0.014 * pec * bell(X - 0.085, 0.085) * muscle - 0.006 * cuts * muscle
          c.multiplyScalar(
            1 - 0.18 * cuts * muscle - 0.47 * bell(X - 0.106, 0.012) * bell(y - 1.29, 0.009),
          )
        }
        if (
          ((b.tattoo & 2 && x < -0.025 && y > 1.28 && y < 1.382 && z > 0.11) ||
            (b.backInk && z < -0.048 && y > 1.16 && y < 1.39)) &&
          Math.cos(Math.hypot(x, y - 1.33) * 147 + Math.sin(x * 60) * 2 + b.backInk + b.tattoo) > 0.03
        )
          c.lerp(brown, 0.8)
      }
      if (ref && y > 0.91 && (!arm || y > 1.27)) c.set('#151724')
    }
    pos.push(x, y, z)
    colors.push(c.r, c.g, c.b)
  }
  g.setIndex(triangles)
  for (const [key, data, n] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['skinWeight', weights, 4],
    ['skinIndex', indices, 4],
  ])
    g.setAttribute(
      key,
      key === 'skinIndex' ? new T.Uint16BufferAttribute(data, n) : new T.Float32BufferAttribute(data, n),
    )
  g.computeVertexNormals()
  const mesh = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }))
  // Rest-space shading moves with the skin, including during replays.
  mesh.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 rest;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n rest=position;')
    shader.fragmentShader =
      'varying vec3 rest;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 p=vec2(abs(rest.x),rest.y);
 if(p.x<.206 && p.y>1.022 && p.y<1.45 && rest.z>.065){
 float cut=exp(-pow(p.x/.008,2.));
 float chest=1.253+1.8*(p.x-.079)*(p.x-.079);
 cut+=exp(-pow(abs(p.y-chest)*93.,2.));
 cut+=(1.-smoothstep(.055,.108,p.x))*(1.-smoothstep(1.235,1.26,p.y))*pow(abs(cos((p.y-p.x*.094)*49.)),12.);
 float nipple=length((p-vec2(.106,1.288))*vec2(1.,1.3));
 diffuseColor.rgb*=1.-.16*cut-.34*(1.-smoothstep(.006,.013,nipple));
 }
 diffuseColor.rgb*=.974+.05*fract(sin(dot(floor(rest*640.),vec3(12.98,78.23,39.21)))*4375.3);`,
      )
  }
  const bones = Array.from({ length: 15 }, () => new T.Bone())
  mesh.bind(new T.Skeleton(bones), new T.Matrix4())
  mesh.bindMode = T.DetachedBindMode
  mesh.normalizeSkinWeights()
  mesh.frustumCulled = false
  mesh.castShadow = true
  root.add(mesh)
  face.scale.set(width * 1.1, length * 1.06, 1.05 + f('Skulllength') * 10)
  for (const i of sides) {
    const eye = new T.Group()
    face.add(eye)
    eye.position.set(i * eyeX, eyeY, eyeZ)
    eye.rotation.y = i * 0.18
    const r = 0.0155 + f('Eyesize') * 0.42
    solid(eye, ball, '#e0d6c8', 0, 0, 0, r, r, r)
    solid(eye, ball, irises[b.eyes], -i * 0.002, 0, r * 0.94, 0.0064, 0.0066, 0.0018)
    solid(eye, ball, '#120e12', -i * 0.002, 0, r * 1.04, 0.0033, 0.0034, 0.0008)
    solid(eye, ball, '#ffffff', -i * 0.002 - 0.002, 0.002, r * 1.08, 0.001, 0.001, 0.0006)
    for (let j = 0; j < 2; j++) {
      const a = solid(
        face,
        ball,
        hair,
        i * (eyeX - 0.007 + j * 0.021 + f('Browgap')),
        eyeY + 0.015 + f('Browheight') + j * (0.002 + f('Browarch')),
        0.098 - j * 0.006,
        0.015 + f('Browlength') * 0.44,
        0.0035 + b.brow * 0.0005 + f('Browthickness') * 0.25,
        0.003,
      )
      a.rotation.y = i * (0.12 + j * 0.34)
      a.rotation.z = i * ((j ? -0.16 : 0.19) + f('Browangle') * 24 + b.brow * 0.05)
    }
  }
  // Map the Blender rest joints to the current simulation in fighter-local space.
  const bone = (n, a, b, c, d, r, scale = 1) => {
    const src = b.clone().sub(a),
      dst = d.clone().sub(c),
      factor = dst.length() / src.length()
    const q = r || new T.Quaternion().setFromUnitVectors(src.normalize(), dst.normalize())
    const axis = src.normalize(),
      u = axis.x,
      v = axis.y,
      w = axis.z,
      k = factor - scale
    const m = bones[n].matrixWorld
    m.makeRotationFromQuaternion(q).multiply(
      new T.Matrix4().set(
        scale + k * u * u,
        k * u * v,
        k * u * w,
        0,
        k * u * v,
        scale + k * v * v,
        k * v * w,
        0,
        k * u * w,
        k * v * w,
        scale + k * w * w,
        0,
        0,
        0,
        0,
        1,
      ),
    )
    m.setPosition(c.clone().sub(a.clone().applyMatrix4(m)))
  }
  return {
    dispose() {
      mesh.skeleton.dispose()
      mesh.material.dispose()
    },
    update(p, rot) {
      const q = rot
        .clone()
        .multiply(
          new T.Quaternion().setFromAxisAngle(
            V(0, 1, 0),
            -Math.atan2(p.sh1.z - p['sh-1'].z, 0.42) * 0.64,
          ),
        )
      bone(0, pel, ch, p.pel, p.chest, q)
      bones[1].matrixWorld
        .makeRotationFromQuaternion(face.quaternion)
        .setPosition(p.head.clone().sub(head.clone().applyQuaternion(face.quaternion)))
      bone(2, ch, head, p.chest, p.head)
      for (const i of sides) {
        const n = i < 0 ? 3 : 9,
          sh = V(i * 0.188, 1.4, 0.021),
          el = V(i * 0.355, 1.208, 0.019),
          hip = V(i * 0.11, 0.933, -0.004),
          knee = V(i * 0.153, 0.507, 0.031),
          ank = V(i * 0.196, 0.072, 0.019)
        bone(n, sh, el, p['sh' + i], p['el' + i])
        bone(n + 1, el, V(i * 0.488, 1.082, 0.207), p['el' + i], p['hand' + i])
        bone(n + 2, hip, knee, p['hip' + i], p['knee' + i])
        bone(n + 3, knee, ank, p['knee' + i], p['ank' + i])
        const foot = p['ank' + i],
          lift = Math.min(1, Math.max(0, (foot.y - 0.13) * 2))
        const fq = new T.Quaternion().setFromEuler(
          new T.Euler(lift * 0.79, i * (0.19 + lift * 0.65), -i * lift * 0.32),
        )
        bones[n + 4].matrixWorld
          .makeRotationFromQuaternion(fq)
          .setPosition(foot.clone().sub(ank.applyQuaternion(fq)))
        bone(n + 5, ch, sh, p.chest, p['sh' + i])
      }
    },
  }
}
