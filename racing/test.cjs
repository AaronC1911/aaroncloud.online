const assert = require('node:assert/strict');
// Run with node racing/test.cjs. No browser or third-party dependencies.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const R = vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'model.js'), 'utf8') + ';Rally');
for (const t of R.tracks) {
  const points = R.course(t);
  for (const r of t.ramps) {
    const side = Math.sign(r.x);
    function approach(start, x, v, steer) {
      const s = { ...R.start(), s: r.s - start, offset: r.x + side * x, speed: 50, lateral: v * side };
      let peak = 0;
      for (let i = 0; i < 240; i++) {
        R.step(
          s,
          t,
          points,
          R.cars[0],
          { gas: true, brake: false, left: steer * side < 0 && s.s < r.s, right: steer * side > 0 && s.s < r.s },
          1 / 60,
        );
        peak = Math.max(peak, s.jump);
        if (start === 14 && s.s < r.s + 2) assert.ok((r.x - s.offset) * side >= r.width / 2 + 1.1);
        if (s.s > r.s + 110) break;
      }
      assert.equal(s.jump, 0);
      return peak;
    }
    const straight = approach(24, 0, 0, 0),
      angled = approach(24, 1, -11, 0),
      glance = approach(14, -4, 16, 1);
    assert.ok(straight > angled * 1.7);
    assert.equal(glance, 0);
  }

  // Non-adjacent decks must have lateral or vertical clearance.
  for (let i = 0; i < points.length; i += 2) {
    for (let j = i + 30; j < points.length; j += 2) {
      const a = points[i],
        b = points[j];
      if (Math.abs(a.y - b.y) < 11)
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 20, t.name + ' crossing ' + i + ' / ' + j);
    }
  }
  // Steer and brake at 5 Hz as a reproducible check of the time targets.
  function run(car) {
    const s = R.start();
    let steer = 0,
      brake = false;
    for (let i = 0; i < 15000 && s.s < t.length; i++) {
      if (i % 12 === 0) {
        const target = Math.floor((s.s + 10) / 2);
        const bend = points[target].curve;
        const v = 1.15 * bend * s.speed ** 2 - 4 * s.offset - 3.1 * s.lateral;
        steer = Math.abs(v) > 2.6 ? Math.sign(v) : 0;
        let safe = 100;
        for (let j = 0; j < 130; j += 10) {
          const turn = Math.abs(points[Math.floor((s.s + j) / 2)].curve);
          if (turn) safe = Math.min(safe, Math.sqrt(R.cornerSpeed(1 / turn, car) ** 2 + 18 * j));
        }
        brake = s.speed > safe + 1;
      }
      R.step(s, t, points, car, { left: steer < 0, right: steer > 0, gas: true, brake }, 1 / 60);
    }
    assert.equal(s.s, t.length, t.name);
    assert.ok(s.time < t.target, t.name + ' missed target');
    return s.time.toFixed(1);
  }
  console.log(t.name, run(R.cars[0]), 's /', t.target, 's');
}
