import Ticker, {
  advance,
  choose,
  isEntityCollision as hit,
  randomInt,
} from "./port.ts";
export const W = 21,
  H = 15,
  B = 304,
  starts = [1, 10, 19, 280, 286],
  D = [-21, 1, 21, -1];
export type Point = { x: number; y: number };
export const pos = (i: number) => ({ x: i % W, y: Math.floor(i / W) });
const idx = (x: number, y: number) => Math.round(y) * W + Math.round(x);
const rect = (p: Point, r = 0.39) => [p.x - r, p.y - r, r * 2, r * 2];
export function valid(m: number[]) {
  if (m.length !== 315 || m[B] !== 6 || starts.some((i) => m[i])) return false;
  const seen = new Set([280]);
  for (const i of seen)
    for (const d of D) {
      let j = i + d;
      if (
        j >= 0 &&
        j < 315 &&
        Math.abs((j % W) - (i % W)) <= 1 &&
        ![2, 3, 6].includes(m[j])
      )
        seen.add(j);
    }
  return (
    starts.every((i) => seen.has(i)) && [283, 303, 305].some((i) => seen.has(i))
  );
}
export function map(n: number) {
  let seed = n * 789221 + 17;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const m = Array(315).fill(0);
  for (let k = 0; k < 41 + (n % 9); k++) {
    let x = Math.floor(rand() * 20),
      y = 1 + Math.floor(rand() * 11),
      t = [1, 1, 1, 2, 3, 4, 4, 5][Math.floor(rand() * 8)];
    for (let j = 0; j < 2 + rand() * 2; j++) m[y * W + Math.min(20, x + j)] = t;
  }
  for (let y = 0; y < 13; y++) for (const x of [1, 7, 13, 19]) m[y * W + x] = 0;
  for (const i of [282, 283, 284, 303, 305]) m[i] = 1;
  m[B] = 6;
  return m;
}
export function tank(i: number, id: number, kind = 0) {
  return {
    ...pos(i),
    id,
    kind,
    d: id < 0 ? 2 : 0,
    hp: id < 0 ? [1, 1, 3, 2][kind] : 3,
    cd: 0,
    burst: false,
    boss: 0,
    maxHp: 0,
    intro: 0,
    cycle: 0,
    elite: false,
    flash: 0,
    recoil: 0,
    tread: 0,
    shield: id < 0 ? 0 : 130,
    star: 0,
    ice: 0,
    think: 0,
  };
}
export type Tank = ReturnType<typeof tank>;
export type Input = { d: number; fire: boolean };
type Shot = Point & { d: number; bad: boolean; power: number };
export const sectors = [
  "松林防線",
  "赤砂峽谷",
  "極光冰原",
  "霓虹港灣",
  "火山要塞",
];
export const sector = (level: number) => Math.floor((level - 1) / 10) % 5;
export const missions = [
  "抵銷 3 次",
  "達成 3 連擊",
  "基地無傷",
  "擊破 3 精英",
  "全隊無傷",
];
export const bosses = [
  "松林鐵衛",
  "赤砂疾風",
  "冰原堡壘",
  "港灣雷鳴",
  "熔岩霸主",
];
export const traits = [
  "交替二連發",
  "週期衝刺",
  "每五秒護盾一秒",
  "四向齊射",
  "半血後加速連射",
];
export class Game {
  bossDown = false;
  get leader() {
    return this.units.find((u) => u.boss > 0);
  }

  frozen = 0;
  rapid = 0;
  eliteKills = 0;
  get challenge() {
    return this.mode !== 4 && this.level % 10 === 0;
  }
  get objective() {
    if (!this.challenge) return "";
    return missions[sector(this.level)];
  }
  get accomplished() {
    return (
      this.challenge &&
      [
        this.blocks >= 3,
        this.bestCombo >= 3,
        this.base === 5 - this.diff,
        this.eliteKills >= 3,
        this.hits === 0,
      ][sector(this.level)]
    );
  }
  get reward() {
    return this.result === "win" && this.accomplished ? 500 : 0;
  }
  get progress() {
    if (!this.challenge) return "";
    return [
      Math.min(3, this.blocks) + "/3 抵銷",
      Math.min(3, this.bestCombo) + "/3 連擊",
      this.accomplished ? "基地無傷" : "基地受損",
      Math.min(3, this.eliteKills) + "/3 精英",
      this.accomplished ? "全隊無傷" : "隊員受傷",
    ][sector(this.level)];
  }

  m: number[];
  level: number;
  diff: number;
  mode: number;
  units: Tank[] = [];
  shots: Shot[] = [];
  drops: (Point & { type: number })[] = [];
  score = 0;
  time = 0;
  left: number;
  base = 4;
  result = "";
  spawn = 0;
  kills = 0;
  hits = 0;
  blocks = 0;
  combo = 0;
  bestCombo = 0;
  until = 0;
  get medals() {
    if (this.result !== "win") return 0;
    return this.base !== 5 - this.diff ? 1 : this.hits ? 2 : 3;
  }
  // Resolve opposing shots at half-frame intervals, retaining one-to-one impacts.
  intercept() {
    const gone = new Set<Shot>();
    for (const a of this.shots) {
      if (gone.has(a)) continue;
      const b = this.shots.find(
        (v) =>
          v.bad !== a.bad &&
          !gone.has(v) &&
          Math.abs(v.x - a.x) < 0.29 &&
          Math.abs(v.y - a.y) < 0.29,
      );
      if (!b) continue;
      gone.add(a);
      gone.add(b);
      this.blocks++;
      this.fx({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 4);
    }
    if (gone.size) this.shots = this.shots.filter((s) => !gone.has(s));
  }
  fx = (p: Point, type: number) => {};
  constructor(level = 1, diff = 1, mode = 0, m = map(level)) {
    this.level = level;
    this.diff = diff;
    this.mode = mode;
    this.m = m.slice();
    this.left =
      5 + Math.floor(level / 4) + diff + (mode === 1 || mode === 2 ? 3 : 0);
    this.units.push(tank(280, 0));
    if (mode === 1 || mode === 2) this.units.push(tank(286, 1));
    this.base = 5 - diff;
  }
  free(p: Point, u?: Tank) {
    if (p.x < -0.1 || p.x > 20.1 || p.y < -0.1 || p.y > 14.1) return false;
    for (let x = Math.floor(p.x); x <= Math.ceil(p.x); x++)
      for (let y = Math.floor(p.y); y <= Math.ceil(p.y); y++) {
        if (
          x >= 0 &&
          x < W &&
          y >= 0 &&
          y < H &&
          [1, 2, 3, 6].includes(this.m[idx(x, y)]) &&
          hit(rect(p), rect({ x, y }, 0.5))
        )
          return false;
      }
    return !this.units.some((v) => u !== v && hit(rect(v), rect(p)));
  }
  bot(u: Tank) {
    const bad = u.id < 0;
    const targets: Point[] = this.units.filter((v) => v.id < 0 !== bad);
    const dist = (p: Point) => Math.abs(p.x - u.x) + Math.abs(p.y - u.y);
    targets.sort((a, b) => dist(a) - dist(b));
    if (bad) targets.push(pos(B));
    const aligned = targets.find(
      (v) =>
        Math.min(Math.abs(v.x - u.x), Math.abs(v.y - u.y)) < 0.39 &&
        dist(v) < 9,
    );
    const goal = aligned || (bad ? pos(B) : targets[0] || pos(199));
    let a = goal.x - u.x,
      b = goal.y - u.y;
    const aim = Math.abs(a) > Math.abs(b) ? (a > 0 ? 1 : 3) : b > 0 ? 2 : 0;
    if (aligned || --u.think <= 0) {
      u.think = 45;
      u.d = aligned ? aim : choose(aim, bad ? 0.31 + this.diff * 0.09 : 0.78);
    }
    return {
      d: u.d,
      fire: bad || !!aligned || this.m[idx(u.x, u.y) + D[u.d]] === 1,
    };
  }
  step(input: Input[] = []) {
    if (this.result) return;
    this.time++;
    this.frozen = Math.max(0, this.frozen - 1);
    this.rapid = Math.max(0, this.rapid - 1);
    const enemies = this.units.filter((v) => v.id < 0).length;
    if (
      this.left &&
      --this.spawn <= 0 &&
      enemies < 2 + this.diff + Math.min(4, Math.floor(this.level / 14))
    ) {
      const i = starts
        .slice(0, 3)
        .filter((i) => this.free(pos(i)))
        .sort(() => Math.random() - 0.5)[0];
      if (i !== undefined) {
        const zone = sector(this.level);
        const elite =
          this.mode !== 4 &&
          (this.challenge
            ? [2, 5, ...(zone >= 3 ? [8] : [])].includes(this.left)
            : this.level >= 5 && this.left === 3);
        const enemy = tank(
          i,
          -1,
          elite
            ? [0, 1, 2, 0, 3][zone]
            : randomInt(
                0,
                Math.min(3, Math.floor((this.level + 3) / 5) + this.diff),
              ),
        );
        if (elite) {
          enemy.elite = true;
          enemy.hp = zone === 2 ? 5 : zone === 4 ? 4 : 3;
        }
        if (this.challenge && this.left === 1) {
          enemy.boss = zone + 1;
          enemy.kind = [0, 1, 2, 0, 3][zone];
          enemy.maxHp = enemy.hp = 5 + zone + this.diff;
          enemy.intro = enemy.shield = 75;
          enemy.cd = 20;
          this.fx(enemy, 3);
        }
        this.units.push(enemy);
        this.left--;
        this.spawn = Math.max(54, 215 - this.diff * 29 - this.level * 2);
      }
    }
    for (const u of this.units) {
      const bad = u.id < 0,
        auto = bad || (u.id === 1 && this.mode === 2),
        old = u.d;
      if (u.intro > 0) {
        u.intro--;
        u.shield = u.intro;
        continue;
      }
      if (bad && this.frozen > 0) {
        u.flash = 0;
        u.recoil = 0;
        continue;
      }
      if (u.boss) {
        u.cycle++;
        if (u.boss === 3 && u.cycle % 300 === 240) u.shield = 61;
      }
      const cmd = auto ? this.bot(u) : input[u.id] || { d: -1, fire: false };
      u.shield--;
      u.flash = Math.max(0, u.flash - 1);
      u.recoil = Math.max(0, u.recoil - 1);
      u.cd--;
      if (cmd.d >= 0 && this.m[idx(u.x, u.y)] === 5) u.ice = 15;
      if (cmd.d >= 0 || u.ice-- > 0) {
        if (cmd.d >= 0) u.d = cmd.d;
        let speed = 0.0504 * (bad ? [1, 1.4, 0.7, 1.15][u.kind] : 1);
        if (u.boss === 2 && u.cycle % 150 >= 120) speed *= 1.7;
        if (u.boss === 5 && u.hp * 2 <= u.maxHp) speed *= 1.4;
        // Try straight motion first when a grid snap is blocked.
        let p = advance(u.x, u.y, u.d, speed, old % 2 !== u.d % 2);
        if (!auto && !this.free(p, u)) {
          const straight = advance(u.x, u.y, u.d, speed, false);
          if (this.free(straight, u)) p = straight;
          else {
            const aligned = advance(u.x, u.y, u.d, speed, true);
            if (this.free(aligned, u)) p = aligned;
          }
        }
        if (this.free(p, u)) {
          Object.assign(u, p);
          u.tread = (u.tread + speed * 42) % 6;
        } else if (
          auto &&
          this.m[idx(u.x, u.y) + D[u.d]] !== 1 &&
          this.m[idx(u.x, u.y) + D[u.d]] !== 6
        ) {
          u.think = 15;
          u.d = (u.d + randomInt(1, 3)) % 4;
        }
      }
      if (cmd.fire && u.cd <= 0) {
        this.shots.push({
          x: u.x,
          y: u.y,
          d: u.d,
          bad,
          power: bad ? (u.kind === 3 ? 2 : 1) : u.star >= 2 ? 2 : 1,
        });
        u.cd = bad
          ? Math.max(38, 119 - this.diff * 15 - this.level) + randomInt(0, 34)
          : 19 - u.star * 3;
        if (u.boss) {
          u.cd = 85 - this.diff * 7;
          if (u.boss === 1) {
            u.burst = !u.burst;
            if (u.burst) u.cd = 18;
          }
          if (u.boss === 4)
            for (let d = 0; d < 4; d++)
              if (d !== u.d)
                this.shots.push({ x: u.x, y: u.y, d, bad: true, power: 1 });
          if (u.boss === 5 && u.hp * 2 <= u.maxHp) u.cd = 34;
        }
        if (u.elite) u.cd = Math.max(32, Math.floor(u.cd * 0.72));
        if (!bad && this.rapid) u.cd = Math.ceil(u.cd * 0.55);
        u.recoil = 6;
        this.fx(advance(u.x, u.y, u.d, 0.55, false), 0);
      }
      if (!bad)
        this.drops = this.drops.filter((p) => {
          if (!hit(rect(u), rect(p, 0.32))) return true;
          if (!p.type) u.star = Math.min(3, u.star + 1);
          if (p.type === 1) u.shield = 480;
          if (p.type === 2) u.hp = Math.min(5, u.hp + 1);
          if (p.type === 3) this.frozen = 240;
          if (p.type === 4) this.rapid = 420;
          this.fx(p, 2);
          this.score += 50;
          return false;
        });
    }
    for (let sub = 0; sub < 2; sub++) {
      this.shots = this.shots.filter((s) => {
        Object.assign(s, advance(s.x, s.y, s.d, s.bad ? 0.063 : 0.105, false));
        if (s.x < -0.5 || s.y < -0.5 || s.x >= 20.5 || s.y >= 14.5)
          return false;
        const i = idx(s.x, s.y),
          t = this.m[i];
        if (t === 1 || t === 2 || t === 6) {
          if (t === 1) this.m[i] = 0;
          if (t === 6 && s.bad) this.base -= s.power;
          this.fx(s, t === 6 && s.bad ? 5 : 1);
          return false;
        }
        return true;
      });
      this.intercept();
      this.shots = this.shots.filter((s) => {
        const u = this.units.find(
          (v) =>
            v.id < 0 !== s.bad &&
            hit(rect(v, v.boss ? 0.56 : 0.39), rect(s, 0.09)),
        );
        if (!u) return true;
        if (u.shield <= 0) {
          u.hp -= s.power;
          u.flash = 9;
          if (s.bad) {
            this.hits++;
            this.combo = 0;
          }
          this.fx(u, u.hp <= 0 ? 6 : s.bad ? 5 : 7);
          if (u.hp <= 0) {
            this.units.splice(this.units.indexOf(u), 1);
            if (s.bad === false) {
              if (u.boss) {
                this.bossDown = true;
                this.score += 1000;
              }
              if (u.elite) {
                this.eliteKills++;
                this.score += 150;
              }
              this.combo = this.time <= this.until ? this.combo + 1 : 1;
              this.until = this.time + 360;
              this.bestCombo = Math.max(this.combo, this.bestCombo);
              this.score +=
                100 + u.kind * 50 + Math.min(4, this.combo - 1) * 50;
              if (++this.kills % 2 === 0)
                this.drops.push({
                  x: u.x,
                  y: u.y,
                  type: [
                    0,
                    this.level % 2 ? 3 : 4,
                    1,
                    2,
                    this.level % 2 ? 4 : 3,
                  ][(this.kills / 2 - 1) % 5],
                });
            }
          } else if (s.bad) u.shield = 48;
        } else this.fx(s, 8);
        return false;
      });
    }
    if (this.base <= 0 || !this.units.some((v) => v.id >= 0))
      this.result = "lose";
    else if (!this.left && !this.units.some((v) => v.id < 0)) {
      this.result = "win";
      this.score += this.reward;
    }
  }
}
export { Ticker };
