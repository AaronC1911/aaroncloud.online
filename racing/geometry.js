// Road, scenery and car meshes share one interleaved vertex format.
// Local axes are right, up and forward. Banking and pitch rotate all three.
const Geometry = (() => {
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function unit(a) {
    const length = Math.hypot(...a) || 1;
    return a.map((v) => v / length);
  }
  function move(p, axis, d) {
    return p.map((x, i) => x + d * axis[i]);
  }
  function frame(p) {
    const { sin, cos } = Math;
    const a = p.angle,
      b = p.bank,
      t = p.pitch;
    const tangent = [sin(a) * cos(t), sin(t), cos(a) * cos(t)];
    const horizontal = [cos(a), 0, -sin(a)];
    const vertical = cross(tangent, horizontal);
    // The loop is a helix. Rotate the local axes into the true direction
    // of travel, including the displacement between entry and exit.
    const drift = p.drift || 0;
    const along = Math.sqrt(1 - drift * drift);
    const forward = tangent.map((v, i) => v * along + horizontal[i] * drift);
    const right = horizontal.map((x, i) => (x * along - tangent[i] * drift) * cos(b) - vertical[i] * sin(b));
    return { origin: [p.x, p.y, p.z], right, up: cross(forward, right), forward };
  }
  function at(f, x, y = 0, z = 0) {
    return f.origin.map((n, i) => n + f.right[i] * x + f.up[i] * y + f.forward[i] * z);
  }
  function sample(points, s) {
    const pos = s / 2,
      i = Math.floor(pos),
      a = points[i],
      b = points[i + 1];
    const blend = (key) => a[key] + (b[key] - a[key]) * (pos - i);
    const delta = b.pitch - a.pitch;
    const pitch = a.pitch + Math.atan2(Math.sin(delta), Math.cos(delta)) * (pos - i);
    return frame({
      x: blend('x'),
      y: blend('y'),
      z: blend('z'),
      angle: blend('angle'),
      bank: blend('bank'),
      drift: blend('drift'),
      pitch,
    });
  }
  const paint = new Map();
  function rgb(hex) {
    if (!paint.has(hex))
      paint.set(
        hex,
        [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255),
      );
    return paint.get(hex);
  }
  // A growable typed buffer avoids retaining millions of boxed numbers
  // during course changes. Upload only the initialized prefix.
  class Stream {
    constructor(Type) {
      this.array = new Type(2048);
      this.length = 0;
    }
    push(...xs) {
      if (this.length + xs.length > this.array.length) {
        const a = new this.array.constructor(Math.ceil(this.array.length * 1.45));
        a.set(this.array);
        this.array = a;
      }
      for (let i = 0; i < xs.length; i++) this.array[this.length++] = xs[i];
    }
    view() {
      return this.array.subarray(0, this.length);
    }
  }
  class Mesh {
    constructor() {
      this.data = [];
      this.indices = [];
    }
    quad(a, b, c, d, color, material = 0, uv = [0, 0, 1, 1]) {
      const n = unit(cross(sub(b, a), sub(c, a)));
      const base = this.data.length / 12;
      const [u, v, x, y] = uv;
      const tint = rgb(color);
      for (const [point, s, t] of [
        [a, u, v],
        [b, x, v],
        [c, x, y],
        [d, u, y],
      ]) {
        this.data.push(...point, ...n, ...tint, material, s, t);
      }
      this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    box(f, x, y, z, w, h, l, color, material = 0, taper = 1, shift = 0) {
      const ring = (dy, k, dz) =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => at(f, x + (i * w * k) / 2, y + dy, z + dz + (j * l * k) / 2));
      const lower = ring(0, 1, 0),
        upper = ring(h, taper, shift);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        this.quad(lower[i], lower[j], upper[j], upper[i], color, material);
      }
      this.quad(...upper, color, material);
      this.quad(...lower, color, material);
    }
    trunk(f, x, y, z, r1, r2, h, color, material = 0, sides = 7) {
      for (let i = 0; i < sides; i++) {
        const a = (i * 2 * Math.PI) / sides,
          b = ((i + 1) * 2 * Math.PI) / sides;
        const point = (angle, r, dy) => at(f, x + r * Math.cos(angle), y + dy, z + r * Math.sin(angle));
        this.quad(point(a, r1, 0), point(b, r1, 0), point(b, r2, h), point(a, r2, h), color, material);
      }
    }
  }

  function plant(mesh, f, theme, size, random) {
    const palm = theme === 'coast' || theme === 'sunset';
    if (theme === 'desert') {
      mesh.trunk(f, 0, 0, 0, 0.36, 0.24, size * 0.6, '#577543');
      for (const sign of [-1, 1]) {
        mesh.box(f, sign * 0.6, size * 0.21, 0, 1.3, 0.38, 0.42, '#668c54');
        mesh.trunk(f, sign * 1.1, size * 0.21, 0, 0.25, 0.17, size * random() * 0.3 + 0.6, '#668c54');
      }
      return;
    }
    mesh.trunk(f, 0, -0.3, 0, 0.32, 0.15, palm ? size : size * 0.6, '#775039');
    if (palm) {
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4,
          r = size * (0.35 + random() * 0.2);
        const leaf = (d, y, w) =>
          at(f, Math.cos(a) * d - Math.sin(a) * w, size + y, Math.sin(a) * d + Math.cos(a) * w);
        const mid = r * (0.12 + random() * 0.18);
        const tint = j % 2 ? '#589639' : '#34804a';
        mesh.quad(
          leaf(0, 0, 0),
          leaf(0.55 * r, mid, 0.55),
          leaf(r, mid - 1.4, 0),
          leaf(0.55 * r, mid, -0.55),
          tint,
          8,
        );
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const y = size * (0.15 + i * 0.21),
          r = size * (0.29 - i * 0.046);
        mesh.trunk(f, 0, y, 0, r, 0.025, size * 0.48, i === 0 ? '#19573b' : '#287647', 8, 8);
        if (theme === 'alpine')
          mesh.trunk(f, 0, y + size * 0.088, 0, r * 0.87, 0.02, size * 0.411, '#e0eafa', 8, 8);
      }
    }
  }

  function boulder(mesh, f, size, random, stone) {
    const layers = [];
    const sides = 8;
    for (const [height, radius] of [
      [-0.28, 0.62],
      [0.32, 0.49],
      [0.68, 0.29],
      [0.78, 0.01],
    ]) {
      const ring = [];
      for (let i = 0; i < sides; i++) {
        const angle = (i * Math.PI * 2) / sides;
        const r = size * radius * (0.8 + random() * 0.36);
        ring.push(at(f, Math.cos(angle) * r, (height + random() * 0.08) * size, Math.sin(angle) * r));
      }
      layers.push(ring);
    }
    for (let j = 1; j < layers.length; j++)
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        mesh.quad(layers[j - 1][i], layers[j - 1][k], layers[j][k], layers[j][i], stone, 10);
      }
  }

  function coin() {
    const mesh = new Mesh();
    const f = frame({ x: 0, y: 0, z: 0, angle: 0, pitch: 0, bank: 0 });
    const point = (i, r, z) => [Math.cos((i * Math.PI) / 10) * r, Math.sin((i * Math.PI) / 10) * r, z];
    for (let i = 0; i < 20; i++) {
      mesh.quad(
        point(i, 0.79, -0.12),
        point(i + 1, 0.79, -0.12),
        point(i + 1, 0.79, 0.12),
        point(i, 0.79, 0.12),
        '#d77512',
      );
      for (const sign of [-1, 1]) {
        const z = sign * 0.12;
        mesh.quad(
          point(i, 0.79, z),
          point(i + 1, 0.79, z),
          point(i + 1, 0.64, z),
          point(i, 0.64, z),
          '#fff784',
          6,
        );
        mesh.quad(point(i, 0.64, z), point(i + 1, 0.64, z), [0, 0, z], [0, 0, z], '#ffb10a', 6);
      }
    }
    mesh.box(f, 0, -0.42, 0, 0.23, 0.84, 0.32, '#fff5a1', 6);
    return mesh;
  }

  function rampSection(mesh, a, b, ramp, s) {
    const left = ramp.x - ramp.width / 2,
      right = left + ramp.width;
    const height = (d) => 0.03 + ramp.slope * 12 * ((d - ramp.s + 24) / 24) ** 2;
    const y = height(s),
      z = height(s + 2);
    const paint = '#ffad23';
    mesh.quad(at(a, left, y), at(a, right, y), at(b, right, z), at(b, left, z), paint, 12, [
      -ramp.width / 2,
      s,
      ramp.width / 2,
      s + 2,
    ]);
    for (const x of [left, right]) {
      mesh.quad(at(a, x), at(a, x, y), at(b, x, z), at(b, x), '#273747');
    }
    if (s + 2 === ramp.s) mesh.quad(at(b, left), at(b, right), at(b, right, z), at(b, left, z), '#192739');
  }

  function landmark(mesh, f, theme, side) {
    if (theme === 'coast' || theme === 'sunset') {
      // Lighthouse on a headland.
      mesh.trunk(f, 0, -7, 0, 11, 5, 8, '#706e64', 10, 12);
      for (let i = 0; i < 5; i++)
        mesh.trunk(f, 0, 1 + i * 4, 0, 4 - i * 0.35, 3.65 - i * 0.35, 4, i % 2 ? '#df4937' : '#fff2da', 0, 12);
      mesh.trunk(f, 0, 21, 0, 3.3, 3.3, 1, '#243445');
      mesh.trunk(f, 0, 22, 0, 2, 2, 2.6, '#ffe98c', 6, 12);
      mesh.trunk(f, 0, 24.6, 0, 3, 0.1, 2.4, '#d43b2e');
    } else if (theme === 'desert') {
      // Layered sandstone pillars and a natural arch.
      for (const z of [-10, 10]) {
        mesh.box(f, 0, -6, z, 10, 26, 11, '#c17a50', 10, 0.69);
        mesh.box(f, 0, 19, z, 9, 3, 10, '#934832', 10, 0.83);
      }
      mesh.box(f, 0, 17, 0, 6, 5, 24, '#cf7951', 10, 0.82);
    } else {
      // Waterfall and a foamy pool below a cliff.
      mesh.box(f, side * 6, -6, 0, 11, 32, 24, '#677478', 10, 0.91);
      mesh.box(f, 0, 0, 0, 7, 0.2, 16, '#45bdce', 5);
      for (let i = -3; i <= 3; i++) {
        mesh.box(f, -side * 0.9, 0.2, i * 1.45, 1.4, 25.8, 1.5, i % 2 ? '#a7e5f6' : '#6fc6e5');
        mesh.box(f, -side * 1.4, 0.1, i * 1.55, 3, 1.2, 2.3, '#edfaff', 6, 0.5);
      }
    }
  }

  // One continuous height field per course. The terrain is independent of
  // road order, so both levels of a crossing share the same valley floor.
  function countryside(mesh, track, points, random, terrain, stone, sea, deck, floor) {
    const { index, theme } = track;
    const cell = 7,
      tile = 10,
      water = -5;
    const samples = points.filter((p, i) => i % 2 === 0 && !p.loop);
    const tree = (list, k = 0) => {
      if (!list.length) return null;
      const axis = k ? 'x' : 'z',
        mid = list.length >> 1;
      list.sort((a, b) => a[axis] - b[axis]);
      return { p: list[mid], axis, l: tree(list.slice(0, mid), 1 - k), r: tree(list.slice(mid + 1), 1 - k) };
    };
    const root = tree(samples);
    const route = tree(points.filter((_, i) => i % 2 === 0));
    let near, dist;
    function search(node, x, z) {
      if (!node) return;
      const { p, axis, l, r } = node,
        dx = x - p.x,
        dz = z - p.z;
      const d = dx * dx + dz * dz;
      if (d < dist) {
        near = p;
        dist = d;
      }
      const diff = axis === 'x' ? dx : dz;
      search(diff < 0 ? l : r, x, z);
      if (diff * diff < dist) search(diff < 0 ? r : l, x, z);
    }
    function nearest(x, z, treeRoot = route) {
      dist = Infinity;
      search(treeRoot, x, z);
      return Math.sqrt(dist);
    }
    const ease = (t) => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    };
    const mix = (a, b, u) => a + (b - a) * u;
    const grid = new Map(),
      tiles = new Map();
    const key = (i, j) => i * 65536 + j;
    for (const p of samples) {
      const a = Math.floor(p.x / (cell * tile)),
        b = Math.floor(p.z / (cell * tile));
      if (tiles.has(key(a, b)) && tiles.get(key(a, b)).center) continue;
      for (let i = a - 6; i <= a + 6; i++)
        for (let j = b - 6; j <= b + 6; j++) {
          if (!tiles.has(key(i, j))) tiles.set(key(i, j), { i, j, x: (i + 0.5) * 70, z: (j + 0.5) * 70 });
        }
      tiles.get(key(a, b)).center = true;
    }
    // Clearance from the lowest deck takes priority over nearby ridges.
    const caps = new Map();
    for (let n = 0; n < points.length; n += 2) {
      const p = points[n],
        u = Math.round(p.x / cell),
        v = Math.round(p.z / cell);
      for (let i = u - 3; i <= u + 3; i++)
        for (let j = v - 3; j <= v + 3; j++) {
          const d = Math.hypot(i * cell - p.x, j * cell - p.z);
          if (d > 21) continue;
          const id = key(i, j),
            cap = p.y - 2.9 - Math.abs(p.bank) * deck + Math.max(0, d - 17);
          caps.set(id, Math.min(cap, caps.get(id) ?? Infinity));
        }
    }
    function vertex(i, j) {
      const id = key(i, j);
      if (grid.has(id)) return grid.get(id);
      const x = i * cell,
        z = j * cell,
        d = nearest(x, z, root),
        p = near;
      const across = (x - p.x) * Math.cos(p.angle) - (z - p.z) * Math.sin(p.angle);
      const wave =
        Math.sin(x * 0.029 + index) + 0.63 * Math.cos(z * 0.041) + 0.26 * Math.sin(x * 0.087 + z * 0.091);
      const rolling = Math.sin(z * 0.017 - x * 0.011) + Math.cos(x * 0.023 + z * 0.008);
      const h = [11, 16, 32, 22, 53, 12, 26, 46, 65, 20][index];
      const climb = ease((d - 13) / 70);
      let y = p.y - 3 + climb * (h * (0.95 + rolling * 0.34 + wave * 0.32) + wave * 3);
      if (!sea) {
        const drop = index === 4 || index === 8 ? across * (index === 4 ? 1 : -1) : 0;
        y -= ease((drop - 16) / 65) * climb * 95;
        if (theme === 'desert') y += climb * 6 * Math.tanh(wave * 4);
        if (p.bridge) y -= 16;
      } else {
        const bay = !!p.bridge;
        const coast = ease((across - 4) / 18);
        y = mix(y, water + 1.9 + 0.65 * wave - (d - 20) * 0.165, coast);
        if (bay) y = water - 4 + wave;
      }
      y = Math.min(y, caps.get(id) ?? Infinity);
      const node = { x, y, z, d, beach: sea && (across > 8 || y < water + 2) };
      grid.set(id, node);
      return node;
    }
    // Smooth changes in the closest road, then restore the safety envelope.
    for (const { i, j } of tiles.values())
      for (let u = -1; u <= tile + 1; u++) for (let v = -1; v <= tile + 1; v++) vertex(i * tile + u, j * tile + v);
    for (let pass = 0; pass < 4; pass++) {
      for (const [id, p] of grid) {
        let h = p.y * 2;
        for (const k of [-65536, 65536, -1, 1]) h += grid.get(id + k)?.y ?? p.y;
        p.next = Math.min(h / 6, caps.get(id) ?? Infinity);
      }
      for (const p of grid.values()) p.y = p.next;
    }
    function ground(x, z) {
      const i = Math.floor(x / cell),
        j = Math.floor(z / cell),
        u = x / cell - i,
        v = z / cell - j;
      const a = vertex(i, j).y,
        b = vertex(i + 1, j).y,
        c = vertex(i, j + 1).y,
        d = vertex(i + 1, j + 1).y;
      return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (b - d) * (1 - v) + (c - d) * (1 - u);
    }
    const sand = rgb('#edcf93'),
      grass = rgb(index === 6 ? '#859948' : terrain);
    for (const t of tiles.values()) {
      t.start = mesh.indices.length;
      const stride = tile + 1;
      for (let u = 0; u <= tile; u++)
        for (let v = 0; v <= tile; v++) {
          const i = t.i * tile + u,
            j = t.j * tile + v,
            p = vertex(i, j);
          const n = unit([
            vertex(i - 1, j).y - vertex(i + 1, j).y,
            2 * cell,
            vertex(i, j - 1).y - vertex(i, j + 1).y,
          ]);
          const rock = ease((0.94 - n[1]) / 0.23),
            beach = p.beach ? 1 - ease((p.y - water - 2) / 6) : 0;
          const color = grass.map((c, k) => mix(mix(c, rgb(stone)[k], rock), sand[k], beach));
          const a = mesh.data.length / 12;
          mesh.data.push(p.x, p.y, p.z, ...n, ...color, 2, beach, rock);
          if (u && v) mesh.indices.push(a - 1 - stride, a - stride, a - 1, a - 1, a - stride, a);
        }
      if (sea)
        mesh.quad(
          [t.x - 35, water, t.z - 35],
          [t.x - 35, water, t.z + 35],
          [t.x + 35, water, t.z + 35],
          [t.x + 35, water, t.z - 35],
          '#159ac0',
          15,
        );
      // Scatter groups on the actual triangles, independent of draw order.
      const density = theme === 'forest' ? 28 : theme === 'alpine' ? 13 : 7;
      for (let k = 0; k < density; k++) {
        const x = t.x + (random() - 0.5) * 70,
          z = t.z + (random() - 0.5) * 70;
        const d = nearest(x, z),
          y = ground(x, z);
        if (d < 18 || d > 205 || (d < 34 && near.y - y > 9)) continue;
        if (near.bridge && d < 35) continue;
        const f = { ...floor, origin: [x, y - 0.25, z] };
        if (sea && y <= water + 0.12) {
          if (k === 0 && d > 43 && y < water - 1.3) sail(mesh, { ...f, origin: [x, water, z] }, random);
          continue;
        }
        if (sea && y < water + 2 && d < 50 && k % 2 === 0 && (index === 0 || index === 5)) {
          // Alternating canvas panels on the resort beaches.
          mesh.trunk(f, 0, -0.5, 0, 0.07, 0.07, 3.5, '#efe6cb', 0, 6);
          const paint = ['#ed5345', '#279dc7', '#ffb128'][(k / 2) % 3];
          for (let j = 0; j < 10; j++) {
            const rim = (i, h, r) => at(f, r * Math.cos((i * Math.PI) / 5), h, r * Math.sin((i * Math.PI) / 5));
            mesh.quad(
              rim(j, 2.48, 2),
              rim(j + 1, 2.48, 2),
              rim(j + 1, 3.04, 0.07),
              rim(j, 3.04, 0.07),
              j % 2 ? paint : '#fffae1',
            );
          }
        } else if (sea && d > 27 && k === 1 && y > water + 2 && (index !== 0 || random() < 0.46)) {
          house(mesh, f, random, index === 9 || index === 5);
        } else if (theme === 'desert' && d > 36 && k === 0) {
          const h = 14 + random() * 31;
          mesh.trunk(f, 0, -15, 0, 10, 5, h + 15, '#b85f3f', 10, 9);
          mesh.trunk(f, 0, h - 0.4, 0, 6.2, 5.9, 2, '#f0a25d', 10, 9);
          mesh.trunk(f, 0, h + 1.6, 0, 5.9, 0, 0.3, '#f0a25d', 10, 9);
        } else if (d < 105 && k < 6 && random() < 0.38) boulder(mesh, f, 4 + random() * 8, random, stone);
        else if (d < 82 && k < 6) plant(mesh, f, theme, 5 + random() * 8, random);
        else if (!sea && theme !== 'desert') {
          const h = 6 + random() * 11;
          const tint = index === 6 && k % 3 === 0 ? '#d28a39' : theme === 'alpine' ? '#9ebbb8' : '#245944';
          mesh.trunk(f, 0, -1.8, 0, h * 0.23, 0.025, h * 0.86, tint, 8, 5);
          mesh.trunk(f, 0, h * 0.33, 0, h * 0.165, 0.025, h * 0.64, tint, 8, 5);
        }
      }
      t.end = mesh.indices.length;
    }
    return { tiles: [...tiles.values()], ground, nearest };
  }
  function sail(m, f, random) {
    const h = 6 + random() * 8;
    m.box(f, 0, -0.72, 0, 2.4, 1.3, 7, '#faf6ea', 0, 1.2);
    m.box(f, 0, 0.35, 0, 0.13, h, 0.14, '#3f4960');
    for (const s of [-1, 1])
      m.quad(
        at(f, 0, 1, 0),
        at(f, s * 0.7, 1, s * 3.6),
        at(f, 0.1, h * (s < 0 ? 0.7 : 1), 0),
        at(f, 0, h * 0.75, 0),
        s < 0 ? '#ff643a' : '#fffdef',
      );
  }
  function house(m, f, random, tall) {
    const h = tall ? 13 + random() * 26 : 5 + random() * 5;
    m.box(f, 0, -12, 0, 11, h + 12, 9, '#fff0d6');
    m.box(f, 0, h, 0, 12, tall ? 1 : 3, 10, tall ? '#434f63' : '#c84c32', 0, tall ? 1 : 0.43);
    for (let j = 1; j < h - 1; j += 3.6)
      for (const sign of [-1, 1]) {
        m.box(f, 0, j, sign * 4.51, 9, 1.55, 0.1, '#23546a', 4);
        m.box(f, sign * 5.51, j, 0, 0.12, 1.55, 7, '#23546a', 4);
      }
  }

  function structure(m, f, g, p, s, deck, land, track) {
    const bridge = p.bridge,
      d = s - (bridge?.exit ?? 0);
    const color = track.theme === 'desert' ? '#b34124' : track.theme === 'sunset' ? '#eb5638' : '#dde5e8';
    const base = frame({ ...p, pitch: 0, bank: 0, drift: 0 });
    const depth = Math.max(6, p.y - land.ground(p.x, p.z) + 5);
    const tower = bridge && (d === 6 || d === 100);
    const elevated = bridge || p.loop || track.loops.some((l) => s >= l.start - 22 && s <= l.end + 22);
    if (!elevated) {
      // Retaining walls follow the bank into the terrain, including the runoff.
      for (const sign of [-1, 1]) {
        const a = at(f, sign * deck, -0.42),
          b = at(g, sign * deck, -0.42);
        const foot = (q) => [q[0], Math.min(q[1] - 0.3, land.ground(q[0], q[2]) - 2), q[2]];
        m.quad(a, b, foot(b), foot(a), '#737878', 10);
      }
    } else {
      for (const side of [-1, 1]) {
        const x = side * (deck - 0.55);
        m.quad(at(f, x, -0.4), at(f, x, -1.36), at(g, x, -1.36), at(g, x, -0.4), color);
        m.quad(
          at(f, x - 0.35, -1.36),
          at(f, x + 0.35, -1.36),
          at(g, x + 0.35, -1.36),
          at(g, x - 0.35, -1.36),
          '#454d61',
        );
      }
      // At each vertical tangent carry the spine from behind the deck.
      // A column directly below the rising arc would pierce its approach.
      if (p.loop && (s - p.loop.start === 54 || p.loop.end - s === 54)) {
        const origin = at(f, 0, -2.5);
        const height = origin[1] - land.ground(origin[0], origin[2]) + 5;
        m.box({ ...base, origin }, 0, -height, 0, 3.2, height, 2.45, '#596d7b');
        m.box(f, 0, -3.3, 0, 2 * deck, 2.84, 2.7, color);
      }
      if (!p.loop && s % 24 === 0 && (!bridge || d < 0 || d > 112)) {
        m.box(base, 0, -depth, 0, 3.4, depth - 0.65, 3.2, '#939ca4', 0, 0.69);
        m.box(base, 0, -3.15, 0, 3.1, 2.1, 3.2, '#afbbc1', 0, 1.42);
        m.box(f, 0, -1.67, 0, deck * 2, 1.22, 3.6, color);
      }
    }
    if (tower) {
      for (const sign of [-1, 1]) {
        const x = sign * (deck + 1.45),
          q = at(base, x);
        const h = Math.max(depth, q[1] - land.ground(q[0], q[2]) + 6);
        m.box(base, x, -h, 0, 4.4, h + 1, 5.5, '#5b6573');
        m.box(base, x, -2, 0, 2.9, 33, 3.2, color, 0, 0.69);
        m.box(base, x, 31, 0, 2, 0.42, 2.2, '#fff399', 6);
        for (let j = 4; j <= 28; j += 4) m.box(base, x, j, 0, 2.45, 0.24, 2.8, '#ffeabb', 6);
      }
      for (const h of [-2, 18, 27]) m.box(base, 0, h, 0, deck * 2 + 4, 1.65, 2.15, color);
    }
    if (bridge && d >= 6 && d < 144) {
      const height = (v) => (v > 100 ? 29 - (v - 100) * 0.66 : 6 + 23 * ((v - 53) / 47) ** 2);
      for (const side of [-1, 1]) {
        const x = side * (deck + 1.45),
          y = height(d),
          z = height(d + 2);
        m.quad(at(f, x, y), at(f, x, y + 0.49), at(g, x, z + 0.49), at(g, x, z), color);
        m.quad(at(f, x - 0.21, y), at(f, x + 0.21, y), at(g, x + 0.21, z), at(g, x - 0.21, z), color);
        if (d % 6 === 0 || d === 142) {
          m.box(f, x, -1, 0, 0.13, y + 1, 0.15, '#ffefce');
          m.box(f, x - side * 1.2, -1.1, 0, 2.7, 0.54, 0.57, color);
        }
      }
    }
  }

  function landscape(track, points) {
    const mesh = new Mesh(),
      starts = [];
    const { theme, width } = track;
    const sea = theme === 'coast' || theme === 'sunset';
    const terrain = {
      coast: '#82a649',
      forest: '#629644',
      desert: '#d6955f',
      alpine: '#eaf1fa',
      sunset: '#979849',
    }[theme];
    const stone =
      track.index === 7 ? '#a34b2e' : theme === 'desert' ? '#b66343' : theme === 'alpine' ? '#66788c' : '#778080';
    let seed = track.index + 45;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const frames = points.map(frame);
    const floor = frame({ x: 0, y: 0, z: 0, angle: 0, pitch: 0, bank: 0 });
    const deck = width + 1.65;
    mesh.data = new Stream(Float32Array);
    mesh.indices = new Stream(Uint32Array);
    const land = countryside(mesh, track, points, random, terrain, stone, sea, deck, floor);
    const railPaint = theme === 'sunset' ? '#ff9738' : '#2ee7e8';
    for (let i = 0; i < points.length - 1; i++) {
      starts.push(mesh.indices.length);
      const p = points[i],
        a = frames[i],
        b = frames[i + 1],
        s = i * 2;
      const strip = (l, r, h1, h2, color, kind = 0) => {
        mesh.quad(at(a, l, h1), at(a, r, h2), at(b, r, h2), at(b, l, h1), color, kind, [l, s, r, s + 2]);
      };
      structure(mesh, a, b, p, s, deck, land, track);
      if (!i) mesh.box(a, 0, -18, -20, deck * 2, 17.5, 40, '#676a70', 10);
      if (!i) mesh.box(a, 0, -0.55, -20, deck * 2, 0.54, 40, '#434756');
      strip(-width, width, 0, 0, '#505462', 1);
      strip(deck, -deck, -0.48, -0.48, '#343744');
      if (p.ramp && s < p.ramp.s) rampSection(mesh, a, b, p.ramp, s);
      if (p.pad) strip(p.pad.x - p.pad.width / 2, p.pad.x + p.pad.width / 2, 0.025, 0.025, '#15ecff', 13);
      if (s === 0 || s === track.length) strip(-width, width, 0.035, 0.035, '#ffffff', 14);
      for (const side of [-1, 1]) {
        const edge = side * deck,
          nextEdge = edge;
        strip(side * width, edge, 0, 0, Math.floor(i / 3) % 2 ? '#ff4638' : '#f5f4e3');
        mesh.quad(
          at(a, edge, -0.5),
          at(a, edge, 0.84),
          at(b, nextEdge, 0.84),
          at(b, nextEdge, -0.5),
          p.loop ? '#1b2943' : '#9da7a8',
          10,
        );
        mesh.quad(
          at(a, edge, 0.84),
          at(a, edge - side * 0.16, 0.84),
          at(b, nextEdge - side * 0.16, 0.84),
          at(b, nextEdge, 0.84),
          '#f4eddd',
        );
        const x1 = edge - side * 0.025,
          x2 = nextEdge - side * 0.025;
        mesh.quad(
          at(a, x1, 0.49),
          at(a, x1, 0.7),
          at(b, x2, 0.7),
          at(b, x2, 0.49),
          p.loop ? railPaint : '#273443',
          p.loop ? 6 : 0,
        );
        if (i % 5 === 0) mesh.box(a, edge, 0.66, 0, 0.21, 0.38, 0.23, '#fff3aa', 6);
        if (p.loop) continue;
        if (!p.bridge && i % 241 === 0 && i > 0 && side === (i % 2 ? 1 : -1)) {
          const q = at(a, side * 39);
          if (land.nearest(q[0], q[2]) > 26) {
            q[1] = Math.max(sea ? -4 : -Infinity, land.ground(q[0], q[2]));
            landmark(mesh, { ...floor, origin: q }, theme, side);
          }
        }
        if (i % 13 === 0 && side * p.curve < -0.002) {
          mesh.box(a, edge, 0.7, 0, 0.13, 1.35, 0.13, '#384957');
          mesh.box(a, edge, 1.5, 0, 1.95, 1.48, 0.16, '#ffce24');
          const arrow = (x, y) => at(a, edge - side * x, 2.23 + y, -0.09);
          for (const sign of [-1, 1])
            mesh.quad(
              arrow(-0.7, 0.6 * sign),
              arrow(-0.12, 0.6 * sign),
              arrow(0.71, 0),
              arrow(0.11, 0),
              '#101d2c',
            );
        }
      }
      // Ribbed avalanche galleries above selected mountain and canyon turns.
      const gallery = track.gallery;
      if (gallery && s >= gallery.start && s < gallery.end) {
        strip(-deck - 0.4, deck + 0.4, 7.4, 7.4, '#353b49', 10);
        for (const side of [-1, 1]) {
          const wall = side * (deck + 0.15);
          strip(wall, wall, 6.3, 7.4, '#313947', 10);
          strip(wall - side * 0.1, wall - side * 0.1, 6.5, 6.72, railPaint, 6);
          if (i % 4 === 0) {
            mesh.box(a, wall, 0, 0, 0.72, 7.45, 0.85, '#595f6d', 10);
            mesh.box(a, wall - side * 0.39, 1.8, 0, 0.12, 3.5, 0.24, railPaint, 6);
            mesh.box(a, 0, 7, 0, 2 * deck, 0.42, 0.85, '#263140');
            mesh.box(a, side * 3, 6.92, 0, 2, 0.1, 0.34, '#fff4ce', 6);
          }
        }
      }
      if (i % 9 === 0 && !p.loop) {
        for (const side of [-1, 1]) {
          const post = deck;
          if (s < 100 || Math.abs(s - track.length) < 90) {
            mesh.box(a, side * post, 0, 0, 0.09, 4, 0.09, '#d2d7d8');
            mesh.quad(
              at(a, side * post, 4),
              at(a, side * (post + 1.6), 3.8),
              at(a, side * (post + 1.6), 3.1),
              at(a, side * post, 3.3),
              '#ff502a',
            );
          }
        }
      }
      if (s === track.length) {
        for (const side of [-1, 1]) mesh.box(a, side * (deck - 0.35), 0, 0, 0.65, 7, 1, '#262f43');
        mesh.box(a, 0, 5.9, 0, deck * 2, 1.7, 0.6, '#ffcf26');
        mesh.quad(
          at(a, -deck, 6, -0.32),
          at(a, deck, 6, -0.32),
          at(a, deck, 7.5, -0.32),
          at(a, -deck, 7.5, -0.32),
          '#ffffff',
          14,
          [0, 0, deck * 2, 1.5],
        );
      }
      if (p.loop && i % 10 === 0) {
        for (const side of [-1, 1]) mesh.box(a, side * (deck + 0.2), -1.6, 0, 0.8, 3, 0.8, railPaint, 6);
        mesh.box(a, 0, -1.5, 0, 2 * deck, 1, 0.8, '#303953');
      }
    }
    starts.push(mesh.indices.length);
    mesh.data = mesh.data.view();
    mesh.indices = mesh.indices.view();
    return { mesh, starts, tiles: land.tiles };
  }

  function workshop() {
    const m = new Mesh();
    const f = frame({ x: 0, y: 0, z: 0, angle: 0, pitch: 0, bank: 0 });
    const box = (...args) => m.box(f, ...args);
    const ink = '#111b2b',
      steel = '#37455c',
      light = '#d0faff',
      gold = '#ffbc22',
      red = '#cb2933';
    box(0, -0.28, 0, 30, 0.24, 24, '#485262', 16);
    box(0, 6, 0, 30, 0.5, 24, ink);
    // Flush illuminated turntable
    for (let i = 0; i < 80; i++) {
      const xy = (j, r, h) => [r * Math.cos((j * Math.PI) / 40), h, r * Math.sin((j * Math.PI) / 40)];
      for (const [r, w, h, c, k] of [
        [3.56, 0.08, -0.025, ink, 0],
        [3.47, 0.06, -0.013, gold, 6],
        [3.4, 0.15, -0.009, steel, 5],
        [3.25, 0.05, 0, ink, 0],
        [3.2, 3.2, 0, '#445169', 16],
      ]) {
        m.quad(xy(i, r, h), xy(i + 1, r, h), xy(i + 1, r - w, h), xy(i, r - w, h), c, k);
      }
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 2.5;
      box(x, -0.2, -7.5, 2.49, 6.4, 0.32, steel);
      box(x, 0.11, -7.3, 2.48, 1.36, 0.17, ink);
      box(x, 1.46, -7.19, 2.5, 0.14, 0.1, gold, 6);
      box(x, 5.3, 0, 0.22, 0.55, 17, steel);
      box(x, 5.29, 0, 0.36, 0.12, 17, ink);
      for (const z of [-3.4, 1.4]) box(x, 5.18, z, 0.24, 0.12, 3.7, light, 6);
      for (let j = 0; j < 4; j++) box(x - 1.17 + j * 0.6, 4.16, -7.28, 0.56, 1.13, 0.12, '#789fc2', 6);
    }
    for (let j = 0; j < 17; j++) box(0, 0.02 + j * 0.226, -7.07, 6.4, 0.206, 0.23, j === 5 ? gold : '#28384c');
    for (const sign of [-1, 1]) {
      box(sign * 9, -0.2, 0, 0.32, 6.4, 17, steel);
      for (let j = 0; j < 6; j++) {
        box(sign * 8.77, 0.07, -7 + j * 2.7, 0.45, 5.6, 0.42, ink);
        box(sign * 8.51, 0.44, -7 + j * 2.7, 0.12, 4.54, 0.16, light, 6);
      }
      const x = sign * 3.55;
      box(x, 0, -6.98, 0.55, 5.7, 0.56, ink);
      box(x, 0.12, -6.61, 0.1, 5.06, 0.1, light, 6);
      box(x * 1.8, 0.05, -6.3, 4, 1.12, 1, red);
      box(x * 1.8, 1.17, -6.3, 4.1, 0.09, 1.07, '#999fa4');
      for (let j = 0; j < 6; j++) box(x * 1.8, 0.24 + j * 0.15, -5.78, 3.9, 0.032, 0.045, ink);
      for (let j = 0; j < 11; j++)
        box(x * 1.8 - 1.6 + j * 0.32, 1.79, -7.08, 0.085, 0.32 + j * 0.042, 0.12, '#bccada', 5);
      for (let j = 0; j < 5; j++) {
        m.trunk(f, sign * 5.6, j * 0.38, -3, 0.61, 0.61, 0.37, '#141925', 0, 16);
        m.trunk(f, sign * 5.6, j * 0.38 + 0.37, -3, 0.61, 0.32, 0.01, '#262b32', 0, 16);
      }
      box(sign * 4.1, -0.04, 0, 0.09, 0.006, 15, gold, 6);
      for (let j = 0; j < 20; j++) box(sign * 4.4, -0.039, -6 + j * 0.65, 0.38, 0.01, 0.26, gold, 6);
    }
    return m;
  }

  function vehicle(index) {
    const mesh = new Mesh(),
      color = Rally.cars[index].color;
    const f = frame({ x: 0, y: 0, z: 0, angle: 0, pitch: 0, bank: 0 });
    const box = (...args) => mesh.box(f, ...args);
    const black = '#131c28';
    box(0, 0.16, 0, 2.04, 0.27, 4.32, black, 0, 1.05);
    box(0, 0.35, 0, 2.17, 0.53, 4.45, color, 11, 0.95);
    box(0, 0.87, 0, 2.06, 0.16, 4.22, color, 11, 0.9);
    const roof = [1.47, 1.39, 1.53, 1.32, 1.28][index],
      cab = [-0.19, -0.09, 0.03, -0.28, 0.16][index],
      len = [1.81, 1.45, 2.21, 1.42, 1.33][index];
    const glass = '#132237';
    const corners = (y, w, z, l) => [
      [-w, y, z - l],
      [w, y, z - l],
      [w, y, z + l],
      [-w, y, z + l],
    ];
    const base = corners(1, 0.978, cab, 1.47),
      top = corners(roof, 0.715, cab - 0.09, len / 2);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      mesh.quad(base[i], base[j], top[j], top[i], glass, 4);
      const inner = (k, l) => move(k, sub(l, k), 0.047);
      mesh.quad(base[i], inner(base[i], base[j]), inner(top[i], top[j]), top[i], color, 11);
    }
    box(0, roof, cab - 0.09, 1.46, 0.065, len, color, 11, 0.93);
    box(0, 0.41, 2.211, 1.45, 0.29, 0.06, black);
    box(0, 0.15, 2.18, 2.18, 0.095, 0.26, black);
    for (let i = -5; i <= 5; i++) box(i * 0.105, 0.41, 2.25, 0.035, 0.275, 0.027, '#364353', 5);
    if (index >= 3) box(0, 1.03, 1.63, 0.89, 0.042, 0.47, black, 0, 0.74);
    box(0, 0.51, -2.2, 1.98, 0.27, 0.1, black);
    box(0, 0.39, -2.27, 0.55, 0.18, 0.04, '#ffcf57');
    box(0, 0.26, -2.22, 1.14, 0.08, 0.16, black);
    // Rear diffuser, engine vents and the high brake strip.
    for (let i = -3; i <= 3; i++) box(i * 0.15, 0.12, -2.2, 0.025, 0.16, 0.28, black);
    for (let i = 0; i < 4; i++) box(0, 1.038, -1.68 - i * 0.06, 1.08, 0.025, 0.034, black);
    box(0, 1.095, -1.445, 0.66, 0.045, 0.085, '#9c101a', 9);
    box(0, 0.68, -2.264, 0.17, 0.055, 0.02, '#d8e2e8', 5);
    for (const side of [-1, 1]) {
      box(side * 0.67, 0.56, -2.27, 0.58, 0.15, 0.045, '#fb211a', 9);
      box(side * 0.66, 0.62, -2.3, 0.55, 0.032, 0.025, '#ff9866', 6);
      for (const led of [0.52, 0.67, 0.82]) box(side * led, 0.56, -2.315, 0.029, 0.15, 0.024, black);
      box(side * 0.96, 0.84, -1.4, 0.12, 0.09, 1.25, color, 11);
      box(side * 0.94, 0.86, 0.95, 0.13, 0.08, 1.38, color, 11);
      box(side * 0.75, 0.71, 2.16, 0.43, 0.13, 0.07, '#fff7ce', 6);
      box(side * 0.72, 0.24, -2.24, 0.25, 0.12, 0.15, '#87969f', 5);
      box(side * 0.72, 0.255, -2.325, 0.21, 0.09, 0.02, black);
      box(side * 0.6, 1, -1.76, 0.083, 0.26, 0.19, black);
      box(side * 1.05, 1, 0.6, 0.31, 0.13, 0.19, color, 11);
      box(side * 1.06, 0.27, 0, 0.1, 0.14, 2.3, black);
      box(side * 0.75, 0.73, 2.203, 0.58, 0.052, 0.09, '#e3fbff', 6);
      box(side * 1.053, 0.81, 0.12, 0.035, 0.044, 0.27, '#485466', 5);
      if (index > 1) box(side * 0.98, 0.72, 2.1, 0.07, 0.12, 0.14, '#faf5ed', 6);
      if (index === 1 || index === 3) {
        box(side * 0.16, roof + 0.066, cab - 0.09, 0.14, 0.008, len * 0.93, '#ffefc1');
        box(side * 0.16, 1.031, 1.84, 0.14, 0.01, 0.52, '#ffefc1');
      }
      for (const z of [-1.41, 1.38]) {
        const wheel = { origin: [side * 0.86, 0.38, z], right: [0, 1, 0], up: [side, 0, 0], forward: [0, 0, 1] };
        mesh.trunk(wheel, 0, 0, 0, 0.38, 0.38, 0.26, '#10161f', 0, 16);
        mesh.trunk(wheel, 0, 0.26, 0, 0.38, 0.001, 0.012, '#191e24', 0, 16);
        mesh.trunk(wheel, 0, 0.275, 0, 0.26, 0.001, 0.012, '#86919a', 5, 12);
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          mesh.box(wheel, 0.15 * Math.cos(a), 0.29, 0.15 * Math.sin(a), 0.105, 0.01, 0.105, black);
        }
      }
    }
    box(0, 1.24, -1.76, index > 1 ? 2.3 : 2.06, 0.085, 0.33, index === 1 ? color : black, 11);
    box(0, 1.33, -1.76, 2.06, 0.018, 0.31, color, 11);
    // Different wheelbases, track widths and roof lines per chassis.
    for (let i = 0; i < mesh.data.length; i += 12) {
      mesh.data[i] *= [1, 0.99, 0.96, 1.04, 1.08][index];
      mesh.data[i + 2] *= [1, 1.025, 0.93, 1.04, 1.09][index];
    }
    return mesh;
  }
  return { workshop, landscape, coin, vehicle, sample, frame, at, move, unit, cross, sub };
})();
