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
g.step();
assert(g.shots.some((s) => s.bad));
assert(g.shots.some((s) => !s.bad));
run(g, 30);
assert(g.units[1].y < 13);
assert.equal(g.blocks, 1);
assert(g.shots.some((s) => !s.bad));
let calls = 0;
const tick = new Ticker(180, () => calls++);
for (let i = 0; i < 200; i++) tick.update();
assert.equal(calls, 1);
console.log("Enemy and ally AI + transition timer OK");
const bullet = (x, y, bad = false, d = bad ? 3 : 1) => ({
  x,
  y,
  bad,
  d,
  power: 1,
});
g = init();
g.shots = [bullet(5, 5), bullet(5.3, 5, true)];
g.step();
assert.equal(g.blocks, 1);
assert.equal(g.shots.length, 0);
g.shots = [bullet(5, 5), bullet(5.3, 5, false, 3)];
g.step();
assert.equal(g.shots.length, 2);
g.shots = [bullet(5, 5), bullet(5.3, 5, true), bullet(5.3, 5, true)];
g.step();
assert.equal(g.shots.length, 1);
g = init();
let player = g.units[0];
function incoming() {
  g.shots = [bullet(7.2, 13, true)];
  g.step();
}
incoming();
assert.equal(player.hp, 3);
player.shield = 0;
incoming();
assert.equal(player.hp, 2);
assert.equal(player.shield, 48);
run(g, 46);
incoming();
assert.equal(player.hp, 2);
incoming();
assert.equal(player.hp, 1);
g = init();
function kill() {
  let v = tank(110, -1);
  v.cd = 99;
  g.units.push(v);
  g.shots = [bullet(4.8, 5)];
  g.step();
}
kill();
kill();
assert.equal(g.score, 250);
assert.equal(g.bestCombo, 2);
run(g, 361);
kill();
assert.equal(g.combo, 1);
g.left = 0;
g.step();
assert.equal(g.medals, 3);
g.hits++;
assert.equal(g.medals, 2);
g.base--;
assert.equal(g.medals, 1);
console.log(
  "Interception, friendly overlap, shield duration, combo expiry, medals OK",
);

for (let i = 1; i <= 50; i++) {
  const a = new Game(i, 0);
  assert.equal(a.challenge, i % 10 === 0);
  let elites = 0;
  while (a.left) {
    a.spawn = 0;
    a.step();
    elites += a.units.filter((v) => v.elite).length;
    a.units = a.units.filter((v) => v.id >= 0);
    a.shots = [];
  }
  assert.equal(elites, i < 5 ? 0 : i % 10 !== 0 ? 1 : i >= 40 ? 3 : 2);
  a.blocks = a.bestCombo = a.eliteKills = 3;
  a.step();
  assert.equal(a.score, i % 10 === 0 ? 500 : 0);
  a.step();
  assert.equal(a.score, i % 10 === 0 ? 500 : 0);
}
for (let i = 10; i <= 50; i += 10) {
  const a = new Game(i);
  a.left = 0;
  a.base--;
  a.hits = 1;
  a.step();
  assert.equal(a.result, "win");
  assert.equal(a.reward, 0);
}
g = init();
g.drops.push({ ...g.units[0], type: 3 }, { ...g.units[0], type: 4 });
g.units.push(tank(10, -1));
g.step();
assert.equal(g.frozen, 240);
assert.equal(g.rapid, 420);
const enemy = g.units[1];
run(g, 1, -1, true);
assert.equal(g.units[0].cd, 11);
run(g, 238);
assert.equal(enemy.y, 0);
assert.equal(g.shots.filter((s) => s.bad).length, 0);
g.step();
assert.equal(g.frozen, 0);
assert(g.shots.some((s) => s.bad));
g.units.pop();
g.shots = [];
run(g, 180);
assert.equal(g.rapid, 0);
console.log(
  "50 elite schedules, five bonus successes and failures, freeze and rapid OK",
);
for (let n = 1; n <= 5; n++) {
  const a = new Game(n * 10, 1, 0, blank());
  a.left = 1;
  a.step();
  const b = a.leader;
  assert.equal(b.boss, n);
  assert.equal(b.maxHp, 5 + n);
  run(a, 74);
  assert.equal(b.intro, 0);
  assert.equal(a.shots.length, 0);
  Object.assign(b, { x: 10, y: 5, d: 2, think: 100, cd: 0 });
  if (n === 2) b.cycle = 119;
  if (n === 3) b.cycle = 239;
  if (n === 5) b.hp = 3;
  a.step();
  if (n === 1) assert.equal(b.cd, 18);
  if (n === 2) assert(b.y > 5.08);
  if (n === 3) assert.equal(b.shield, 60);
  if (n === 4) assert.equal(a.shots.length, 4);
  if (n === 5) assert.equal(b.cd, 34);
  b.shield = 0;
  a.frozen = 100;
  while (b.hp > 0) {
    a.shots = [bullet(b.x - 0.3, b.y)];
    a.step();
  }
  assert(a.bossDown && a.score >= 1100 && a.result === "win");
}
console.log("All five boss introductions, abilities, bonus and victory OK");

// Compare unobstructed movement under identical commands at all difficulties.
for (let diff = 0; diff < 4; diff++) {
  for (let kind = 0; kind < 4; kind++) {
    const a = new Game(1, diff, 0, blank());
    a.spawn = 999;
    const enemy = tank(110, -1, kind);
    a.units.push(enemy);
    a.bot = () => ({d: 1, fire: false});
    const px = a.units[0].x, ex = enemy.x;
    a.step([{d: 1, fire: false}]);
    assert(Math.abs(a.units[0].x - px - 0.0504) < 1e-9);
    assert(Math.abs(enemy.x - ex - 0.0504 * [1,1.4,0.7,1.15][kind]) < 1e-9);
  }
}
console.log("V1.1 movement speed parity OK");
