import * as T from './lib/three.module.min.js'
import { fabricData, handData } from './athlete.js?v=6'
export function unpack(data, stride) {
  const raw = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
    count = new DataView(raw.buffer).getUint32(0, true) * stride
  return [new Int16Array(raw.buffer, 4, count), new Uint16Array(raw.buffer, 4 + count * 2)]
}
const [cloth, faces] = unpack(fabricData, 13),
  [fingers, polys] = unpack(handData, 6)
const attr = (g, k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n))
function fabric(mat, leather = false) {
  mat.customProgramCacheKey = () => (leather ? 'glove' : 'shorts')
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 localP;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalP=position;')
    s.fragmentShader =
      'varying vec3 localP;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float grain=fract(sin(dot(floor(localP*840.),vec3(17.1,71.8,93.7)))*4375.);
 diffuseColor.rgb*=.92+.16*grain;
 ${
   leather
     ? 'diffuseColor.rgb*=.85+.15*smoothstep(.0,.0016,abs(abs(localP.x)-.045));'
     : `
 float h=localP.y;
 float x=abs(localP.x);
 float belt=smoothstep(.986,.989,h);
 float seam=abs(x-.21+.033*sin(h*8.));
 float stitch=step(.48,fract(h*247.));
 diffuseColor.rgb*=.90+.1*sin(380.*h+sin(76.*x)*3.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.014,.024)*(.85+.25*sin(620.*x)),belt);
 if(abs(h-.994)<.0016 || abs(h-1.024)<.0014)diffuseColor.rgb+=vec3(.16)*step(.4,fract((localP.x+localP.z)*186.));
 if(seam<.002)diffuseColor.rgb*=.48+stitch*.8;
 if(h>.997&&h<1.021&&localP.z>.09&&abs(localP.x)<.04)diffuseColor.rgb=vec3(.88)*step(.37,fract(63.*x-15.*h));
 `
 }`,
      )
  }
  return mat
}
// One garment with a continuous crotch, bound to the pelvis and both thigh bones.
export function shortsMesh(root, skeleton, b, shorts, accent) {
  const g = new T.BufferGeometry(),
    p = [],
    cols = [],
    w = [],
    ids = []
  const fat = (b.fat - 14) / 26,
    m = b.muscle / 100
  for (let j = 0; j < cloth.length; j += 13) {
    let x = cloth[j] / 10000,
      y = cloth[j + 1] / 10000,
      z = cloth[j + 2] / 10000
    const i = Math.sign(x),
      h = T.MathUtils.clamp((y - 0.64) / 0.39, 0, 1)
    const waist = T.MathUtils.smoothstep(y, 0.86, 1.01)
    const axis = i * (0.11 + 0.1 * (0.93 - y)) * (1 - waist)
    const scale = 1.07 + 0.235 * m + 0.165 * fat
    const fold =
      0.004 * Math.sin(102 * x + 21 * y + Math.sin(z * 60)) + 0.003 * Math.sin(55 * y - 34 * z)
    x =
      axis +
      (x - axis) * T.MathUtils.lerp(scale, 1.117 + 0.17 * fat + 0.042 * m, waist) +
      i * fold * (1 - waist)
    z =
      0.02 +
      (z - 0.02) * T.MathUtils.lerp(scale, 1.18 + 0.35 * fat + 0.15 * m, waist) +
      Math.sign(z - 0.02) * fold
    y = Math.max(0.646, Math.min(1.043, y))
    if (b.pattern === 3) y += 0.108 * (1 - h) ** 2
    const side = Math.abs(x),
      stripe =
        h < 0.095 ||
        (b.pattern === 1 && h < 0.25 && h > 0.155) ||
        (b.pattern === 2 && side > 0.179 + 0.033 * Math.sin(11 * y)) ||
        (side > 0.185 && Math.abs(z - 0.03) < 0.013)
    const c = new T.Color(stripe ? accent : shorts)
    p.push(x, y, z)
    cols.push(c.r, c.g, c.b)
    ids.push(...cloth.subarray(j + 3, j + 7))
    w.push(...cloth.subarray(j + 7, j + 11))
  }
  attr(g, 'position', p, 3)
  attr(g, 'color', cols, 3)
  attr(g, 'skinWeight', w, 4)
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setIndex(new T.BufferAttribute(faces, 1))
  g.computeVertexNormals()
  const obj = new T.SkinnedMesh(
    g,
    fabric(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, side: T.DoubleSide })),
  )
  obj.bind(skeleton, new T.Matrix4())
  obj.bindMode = T.DetachedBindMode
  obj.normalizeSkinWeights()
  obj.frustumCulled = false
  obj.castShadow = true
  root.add(obj)
  return obj
}
export function fist(root, i, b, bare, skin, paint, trim) {
  const geo = new T.BufferGeometry(),
    pos = [],
    col = [],
    idx = []
  // The thumb points inwards. Mirror triangle winding with the hand.
  for (let j = 0; j < fingers.length; j += 6) {
    const x = fingers[j] / 10000,
      y = fingers[j + 1] / 10000,
      z = fingers[j + 2] / 10000
    const back = fingers[j + 5] / 10000,
      along = fingers[j + 4] / 10000
    const covered =
      !bare && back > -0.029 && along < (b.mitt === 1 ? 0.191 : b.mitt === 2 ? 0.109 : 0.142)
    const c = new T.Color(covered ? paint : skin)
    if (covered && along < 0.024) c.set(trim)
    c.multiplyScalar(0.81 + 0.19 * Math.cos(54 * z))
    pos.push(x * 1.08, y - 0.081, z + 0.014)
    col.push(c.r, c.g, c.b)
  }
  idx.push(...polys)
  if (!bare) {
    const rows = [
      [-0.02, 0.036, 0.029, 0.0],
      [0.003, 0.04, 0.033, 0],
      [0.014, 0.042, 0.034, 0],
      [0.018, 0.04, 0.032, 0],
      [0.034, 0.046, 0.033, 0.002],
      [0.069, 0.057, 0.036, 0.004],
      [0.098, 0.063, 0.038, 0.004],
      [0.117, 0.064, 0.036, -0.002],
      [0.131, 0.061, 0.029, -0.012],
      [0.14, 0.053, 0.017, -0.022],
      [0.141, 0.046, 0.011, -0.032],
    ]
    const n = 24,
      base = pos.length / 3
    rows.forEach(([y, w, d, z], k) => {
      for (let l = 0; l < n; l++) {
        const u = (l * Math.PI * 2) / n,
          curve = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.71)
        const x = w * curve(Math.sin(u)),
          back = curve(Math.cos(u)),
          pad = b.mitt === 1 ? 1.17 : b.mitt === 2 ? 0.91 : 1
        const ridge = 0.0025 * Math.cos(203 * x) * Math.max(0, back) * Math.max(0, (y - 0.07) / 0.07)
        pos.push(x * pad, y - 0.081 + ridge, z + 0.013 + back * d * pad + ridge)
        const c = new T.Color(k === 2 || k === 3 || (k === 8 && l <= 2) ? trim : paint)
        c.multiplyScalar(k === 4 || l === 6 || l === 18 ? 0.43 : 1)
        col.push(c.r, c.g, c.b)
        if (k) {
          const a = base + k * n + l,
            b = base + k * n + ((l + 1) % n)
          idx.push(a - n, b - n, a, a, b - n, b)
        }
      }
    })
  }
  attr(geo, 'position', pos, 3)
  attr(geo, 'color', col, 3)
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const m = new T.Mesh(
    geo,
    fabric(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: bare ? 0.54 : 0.38,
        side: T.DoubleSide,
      }),
      true,
    ),
  )
  m.scale.x = -i
  m.castShadow = true
  root.add(m)
  return m
}
