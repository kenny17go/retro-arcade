import assert from "node:assert/strict";
import { Game, valid, map, B, tank, Ticker } from "./engine.ts";
const blank = () => {
  let m = Array(315).fill(0);
  m[B] = 6;
  return m;
};
const init = () => {
  let g = new Game(1, 1, 0, blank());
  g.spawn = 1e5;
  return g;
};
let g = init();
const run = (g, n, d = -1, fire = false) => {
  for (let i = 0; i < n; i++) g.step([{ d, fire }]);
};
run(g, 12, 0);
assert(g.units[0].y < 13);
for (const t of [1, 2, 3]) {
  g = init();
  g.m[259] = t;
  run(g, 12, 0);
  assert(g.units[0].y > 12.88);
  run(g, 9, 0, true);
  assert.equal(g.m[259], t === 1 ? 0 : t);
}
g = init();
g.m[280] = 5;
run(g, 1, 1);
run(g, 8);
assert(g.units[0].x > 7.4);
g = init();
g.drops.push({ ...g.units[0], type: 0 });
g.step();
assert.equal(g.units[0].star, 1);
g = init();
g.units.push(tank(217, -1));
g.units[1].hp = 1;
g.units[1].cd = 999;
run(g, 20, 0, true);
assert.equal(g.kills, 1);
console.log(
  "Movement, ice, projectile, collision, brick, steel, water, upgrade, kill OK",
);
let set = new Set();
for (let i = 1; i <= 50; i++) {
  const m = map(i);
  assert(valid(m));
  set.add(JSON.stringify(m));
  g = new Game(i);
  g.left = 0;
  g.units.push(tank(259, -1));
  g.units[1].cd = 99;
  run(g, 7, 0, true);
  assert.equal(g.result, "win");
  g = new Game(i);
  g.base = 1;
  g.shots.push({ x: 10, y: 13.45, d: 2, bad: true, power: 1 });
  g.step();
  assert.equal(g.result, "lose");
}
assert.equal(set.size, 50);
for (let i = 51; i < 1051; i++) assert(valid(map(i)));
console.log(
  "50 unique maps, paths, last kill & base defeat OK; 1000 procedural maps OK",
);
g = new Game(1, 1, 2, blank());
g.spawn = 999;
g.units.push(tank(139, -1));
run(g, 30);
assert(g.units[1].y < 13);
assert(g.shots.some((s) => s.bad));
assert(g.shots.some((s) => !s.bad));
let calls = 0;
const tick = new Ticker(180, () => calls++);
for (let i = 0; i < 200; i++) tick.update();
assert.equal(calls, 1);
console.log("Enemy and ally AI + transition timer OK");
