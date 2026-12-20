import * as T from './lib/three.module.min.js'
import { bodyData } from './athlete.js?v=6'
import { unpack, shortsMesh } from './equipment.js?v=6'
const [vertices, triangles] = unpack(bodyData, 13)
// Mindfront Aksel, CC0, color balanced and packed for custom skin tones.
// https://static.makehumancommunity.org/assets/assetpacks/skins02.html
const loader = typeof document === 'undefined' ? null : new T.TextureLoader()
const skinMap = loader?.load(new URL('./skin.webp', import.meta.url).href)
let poreMap
function detailMap() {
  if (!poreMap && loader) poreMap = loader.load(new URL('./pores.webp', import.meta.url).href)
  return poreMap
}
import { irises } from './likeness.js?v=4'
const V = (...a) => new T.Vector3(...a),
  bell = (x, r) => Math.exp(-(x * x) / (r * r))
const sides = [-1, 1],
  head = V(0, 1.64, 0.057),
  pel = V(0, 0.938, 0.007),
  ch = V(0, 1.4, 0.022)

export function anatomy(root, face, b, skin, hair, accent, solid, ref, shorts) {
  const g = new T.BufferGeometry(),
    pos = [],
    uv = [],
    rest = [],
    indices = [],
    weights = [],
    colors = []
  const f = (k) => T.MathUtils.clamp(b[k] || 0, -100, 100) * 0.000048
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
  for (let j = 0; j < vertices.length; j += 13) {
    let x = vertices[j] / 10000,
      y = vertices[j + 1] / 10000,
      z = vertices[j + 2] / 10000
    uv.push(vertices[j + 11] / 10000, vertices[j + 12] / 10000)
    rest.push(x, y, z)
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
        // Positive scales make the centerline invariant, even with all sliders at minimum.
        const wing = bell(X - 0.013, 0.009) * bell(h + 0.045, 0.007)
        const bridge = bell(x, 0.012) * bell(h + 0.016, 0.017)
        const shift =
          jaw * (f('Jawwidth') + f('Jawdefinition') * 0.48 + f('Jowls') * 0.33) +
          chin * (f('Chinwidth') + f('Chinshape') * 0.35) +
          f('Cheekbonewidth') * cheek +
          eye * (f('Eyespacing') + (X - 0.03) * f('Eyesize') * 18) +
          lip * f('Mouthwidth')
        x *=
          1 +
          T.MathUtils.clamp(
            shift / Math.max(0.023, X) +
              nose * f('Nosewidth') * 41 +
              bridge * f('Bridgewidth') * 28 +
              wing * f('Nostrilflare') * 26,
            -0.29,
            0.32,
          )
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
          nose * (f('Noseprojection') + f('Nosetip') * 0.45) +
          bridge * f('Nosebridge') * 0.52 +
          wing * f('Nostrilflare') * 0.26 +
          lip *
            (f('Lipprojection') +
              f('Lipfullness') * 0.44 +
              T.MathUtils.lerp(f('Lowerlip'), f('Upperlip'), T.MathUtils.smoothstep(h, -0.076, -0.062)) *
                0.45) +
          bell(h - 0.04, 0.027) * f('Forehead') +
          bell(h - 0.017, 0.009) * f('Browridge')
        c.multiplyScalar(
          1 -
            0.13 * eye -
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
        const ease =
          T.MathUtils.smoothstep(X, 0.064, 0.081) * (1 - T.MathUtils.smoothstep(z, 0.079, 0.1))
        x += i * ease * (f('Earangle') + f('Earsize') * 0.6 + f('Cauliflowerear') * 0.5)
        y += ease * (f('Earheight') + f('Eartilt') * h * 10 - f('Earlobes') * jaw)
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
      z -= f('Backofhead') * (1 - T.MathUtils.smoothstep(z, 0.004, 0.044))
      if (y > 1.5 && y < 1.53 && z > 0.096) c.multiplyScalar(0.83)
      const blend = Math.min(1, (y - 1.49) * 20)
      x *= 1 + blend * (width * 1.1 - 1)
      y += blend * ((y - 1.64) * (length * 1.06 - 1) + f('Crown') * bell(h - 0.105, 0.025))
      z += (z - 0.057) * blend * (0.05 + f('Skulllength') * 10)
    } else {
      const arm = [3, 4, 9, 10].includes(bone),
        leg = [5, 6, 11, 12].includes(bone)
      // Fade both deformations at the shoulder seam where the dominant bone changes.
      const sleeve = T.MathUtils.smoothstep(X, 0.155, 0.276)
      if (arm || leg) {
        const start = arm ? V(i * 0.188, 1.4, 0.021) : V(i * 0.11, 0.933, -0.004),
          mid = arm ? V(i * 0.355, 1.208, 0.019) : V(i * 0.153, 0.507, 0.031),
          end = arm ? V(i * 0.488, 1.082, 0.207) : V(i * 0.196, 0.072, 0.019)
        const upper = [3, 5, 9, 11].includes(bone),
          axis = new T.Line3(upper ? start : mid, upper ? mid : end),
          p = V(x, y, z),
          q = axis.closestPointToPoint(p, true, V())
        p.sub(q)
          .multiplyScalar(1 + (arm ? sleeve : 1) * (-0.08 + 0.29 * muscle + 0.14 * fat))
          .add(q)
        x = p.x
        y = p.y
        z = p.z
        if (leg && y > (b.pattern === 3 ? 0.75 : 0.648)) {
          const t = Math.min(1, (y - (b.pattern === 3 ? 0.75 : 0.648)) * 29)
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
        if (y < 1.026) {
          c.set(shorts)
          const tuck = T.MathUtils.smoothstep(1.036 - y, 0, 0.05)
          x *= 1 - 0.19 * tuck
          z *= 1 - 0.22 * tuck
        }
        const waist = bell(y - 1.09, 0.19),
          pec = bell(y - 1.316, 0.074)
        const chestMask =
          1 - T.MathUtils.smoothstep(X, 0.105, 0.187) * T.MathUtils.smoothstep(y, 1.164, 1.27)
        x *=
          1 + ((0.22 * fat + 0.035) * waist + (0.095 * muscle + b.shoulders * 0.008) * pec) * chestMask
        z +=
          (z - 0.026) *
          (0.28 * muscle + 0.49 * fat * waist) *
          chestMask *
          T.MathUtils.smoothstep(1.49 - y, 0, 0.09)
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
  g.setIndex(new T.BufferAttribute(triangles, 1))
  for (const [key, data, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['basePoint', rest, 3],
    ['color', colors, 3],
    ['skinWeight', weights, 4],
    ['skinIndex', indices, 4],
  ])
    g.setAttribute(
      key,
      key === 'skinIndex' ? new T.Uint16BufferAttribute(data, n) : new T.Float32BufferAttribute(data, n),
    )
  g.computeVertexNormals()
  const mesh = new T.SkinnedMesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.54, map: skinMap || null }),
  )
  // Rest-space shading moves with the skin, including during replays.
  const brows = new T.Vector4(
    0.032 + f('Browgap'),
    1.656 + f('Browheight'),
    0.021 + f('Browlength'),
    0.0036 + b.brow * 0.0005 + f('Browthickness') * 0.29,
  )
  const shape = new T.Vector2(0.003 + f('Browarch'), 0.003 + b.brow * 0.001 + f('Browangle'))
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.brows = { value: brows }
    shader.uniforms.shape = { value: shape }
    shader.uniforms.dye = { value: ink }

    shader.vertexShader =
      'attribute vec3 basePoint; varying vec3 rest;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n rest=basePoint;')
    shader.fragmentShader =
      'uniform vec4 brows; uniform vec2 shape; uniform vec3 dye;varying vec3 rest;\n' +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          // Blue is roughness. Reconstruct tangent-space Z from the other channels.
          T.ShaderChunk.normal_fragment_maps.replace(
            'mapN.xy *= normalScale;',
            'mapN.z = sqrt(max(.001,1.-dot(mapN.xy,mapN.xy))); mapN.xy *= normalScale;',
          ),
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
#ifdef USE_NORMALMAP
 roughnessFactor=clamp(texture2D(normalMap,vNormalMapUv).b*.64,.34,.62);
#endif`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec2 p=vec2(abs(rest.x),rest.y);
 if(rest.z>.117 && p.y>1.62){
 float u=(p.x-brows.x)/brows.z;
 float arch=brows.y+shape.x*(1.-u*u)+shape.y*u;
 float h=(p.y-arch)/brows.w;
 float strands=fract(sin(floor((p.x-p.y*.62)*1780.))*198.7);
 float edge=abs(h)+.58*u*u+.5*max(u,0.)+.32*strands;
 float mask=(1.-smoothstep(.79,1.22,edge)) * smoothstep(-1.13,-.93,u);
 diffuseColor.rgb=mix(diffuseColor.rgb,dye*(.53+strands),mask*.97);
 }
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
  mesh.receiveShadow = true
  root.add(mesh)
  face.scale.set(width * 1.1, length * 1.06, 1.05 + f('Skulllength') * 10)
  const kit = shortsMesh(root, mesh.skeleton, b, shorts, accent)
  // A single recessed corneal surface per socket, with the iris shaded in place.
  const eyes = []
  for (const i of sides) {
    const globe = new T.SphereGeometry(0.0149 + f('Eyesize') * 0.27, 24, 16)
    const mat = new T.MeshStandardMaterial({ roughness: 0.24, color: '#e7d6c8' })
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.iris = { value: new T.Color(irises[b.eyes]) }
      shader.vertexShader =
        'varying vec3 gaze;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngaze=normal;')
      shader.fragmentShader =
        'uniform vec3 iris; varying vec3 gaze;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      float d=length(gaze.xy);
      float striation=.81+.18*sin(atan(gaze.y,gaze.x)*54.+d*8.);
      vec3 eye=mix(vec3(.004),iris*striation,smoothstep(.14,.17,d));
      diffuseColor.rgb=mix(eye,diffuseColor.rgb,smoothstep(.38,.415,d))*(1.-.6*smoothstep(.0,.42,gaze.y));`,
        )
    }
    const eye = new T.Mesh(globe, mat)
    eye.position.set(i * eyeX, eyeY, eyeZ)
    face.add(eye)
    eyes.push(eye)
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
      kit.material.dispose()
      eyes.forEach((e) => e.material.dispose())
      mesh.skeleton.dispose()
      mesh.material.dispose()
    },
    quality(high) {
      if (!!mesh.material.normalMap === high) return
      mesh.material.normalMap = high ? detailMap() : null
      mesh.material.normalScale.set(0.63, 0.63)
      mesh.material.needsUpdate = true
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
