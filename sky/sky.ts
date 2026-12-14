import { read, save, sound, unlock } from "../shared.ts";
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!,
  panel = document.querySelector("section")!,
  play = document.querySelector("#play")!,
  hud = document.querySelector("span")!;
type P = { x: number; y: number };
type E = P & { hp: number; boss: boolean; age: number };
type Bullet = P & { dx: number; dy: number; red: boolean };
let x = 180,
  y = 520,
  hp = 4,
  score = 0,
  best = read("azure.best", 0),
  frame = 0,
  guard = 0,
  state = "menu",
  wave = 0;
let enemies: E[] = [],
  shots: Bullet[] = [],
  sparks: (P & { t: number })[] = [];
const keys = new Set<string>();
function overlay(name: string, msg: string, label: string) {
  panel.hidden = false;
  document.querySelector("h1")!.textContent = name;
  document.querySelector("p")!.innerHTML = msg + "<br>最高分 " + best;
  play.textContent = label;
  keys.clear();
  finger = -1;
}
let finger = -1,
  px = 0,
  py = 0;
overlay(
  "蒼潮飛行隊",
  "01　珊瑚海峽　／　突破六波編隊<br>單指拖曳或方向鍵移動，自動連射<br>避開紅色光彈，擊破最後的浮空堡壘",
  "開始出擊",
);
play.addEventListener("click", () => {
  unlock();
  if (state !== "paused") {
    frame = score = guard = wave = 0;
    x = 180;
    y = 520;
    hp = 4;
    enemies = [];
    shots = [];
    sparks = [];
  }
  state = "run";
  panel.hidden = true;
});
function pause() {
  if (state === "run") {
    state = "paused";
    overlay("暫停", "第 " + wave + " 波　分數 " + score, "繼續飛行");
  }
}
document.querySelector("#pause")!.addEventListener("click", pause);
window.onblur = pause;
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
window.onkeydown = (e) => {
  keys.add(e.key);
  if (e.key === "Escape" || e.key === "p") pause();
};
window.onkeyup = (e) => keys.delete(e.key);
canvas.onpointerdown = (e) => {
  if (finger !== -1) return;
  finger = e.pointerId;
  px = e.clientX;
  py = e.clientY;
  canvas.setPointerCapture(finger);
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== finger) return;
  const s = 360 / canvas.getBoundingClientRect().width;
  x += (e.clientX - px) * s;
  y += (e.clientY - py) * s;
  px = e.clientX;
  py = e.clientY;
  clamp();
};
canvas.onlostpointercapture = () => (finger = -1);
function clamp() {
  x = Math.min(343, Math.max(17, x));
  y = Math.min(610, Math.max(160, y));
}
function end(win: boolean) {
  state = "end";
  best = Math.max(score, best);
  save("azure.best", best);
  sound(win ? 3 : 6, 60);
  overlay(
    win ? "海峽突破" : "任務失敗",
    "得分 " + score + "　／　剩餘機體 " + hp,
    "重新挑戰",
  );
}
function hit() {
  if (guard > 0) return;
  hp--;
  guard = 100;
  sound(5, 45);
  sparks.push({ x, y, t: 24 });
}
function step() {
  const key = (a: string) => +keys.has("Arrow" + a);
  x += 4 * (key("Right") - key("Left"));
  y += 4 * (key("Down") - key("Up"));
  clamp();
  guard--;
  if (frame % 300 === 0 && wave < 6) {
    wave++;
    for (let i = 0; i < 5; i++)
      enemies.push({
        x: 52 + i * 64,
        y: -30 - Math.abs(2 - i) * 38,
        hp: wave > 3 ? 3 : 2,
        boss: false,
        age: 0,
      });
  } else if (frame === 1800) {
    wave = 7;
    enemies.push({ x: 180, y: -70, boss: true, hp: 100, age: 0 });
  }
  frame++;
  if (frame % 8 === 0)
    for (const dx of [-8, 8])
      shots.push({ x: x + dx, y: y - 18, dx: 0, dy: -8, red: false });
  for (const e of enemies) {
    e.age++;
    if (e.boss) {
      e.y = Math.min(115, e.y + 1.7);
      e.x = 180 + 108 * Math.sin(e.age / 68);
    } else {
      e.y += 1.65 + wave * 0.13;
      e.x += Math.sin(e.age / 27) * 0.82;
    }
    if (
      e.y > 62 &&
      e.y < 490 &&
      e.age % (e.boss ? (e.hp < 50 ? 41 : 62) : 119) === 0
    ) {
      const angle = Math.atan2(y - e.y, x - e.x);
      for (const d of e.boss ? [-0.6, -0.3, 0, 0.3, 0.6] : [0])
        shots.push({
          x: e.x,
          y: e.y,
          dx: Math.cos(angle + d) * 2.55,
          dy: Math.sin(angle + d) * 2.55,
          red: true,
        });
    }
    if (Math.hypot(e.x - x, e.y - y) < (e.boss ? 42 : 22)) hit();
  }
  shots = shots.filter((b) => {
    b.x += b.dx;
    b.y += b.dy;
    if (b.red) {
      if (Math.hypot(x - b.x, y - b.y) < 10) {
        hit();
        return false;
      }
    } else {
      const e = enemies.find(
        (a) =>
          a.hp > 0 &&
          Math.abs(a.x - b.x) < (a.boss ? 47 : 16) &&
          Math.abs(a.y - b.y) < (a.boss ? 31 : 16),
      );
      if (e) {
        e.hp--;
        if (!e.hp) {
          score += e.boss ? 2000 : 100;
          sound(6, 25);
        }
        sparks.push({ x: b.x, y: b.y, t: e.hp ? 6 : 21 });
        return false;
      }
    }
    return b.x >= 0 && b.x <= 360 && b.y >= 0 && b.y <= 640;
  });
  enemies = enemies.filter((e) => e.hp > 0 && e.y < 680);
  sparks = sparks.filter((s) => --s.t > 0);
  if (hp <= 0) end(false);
  else if (wave === 7 && !enemies.length) end(true);
}
function r(x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function jet(x: number, y: number, enemy: boolean, size = 1) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(size, enemy ? -size : size);
  const f = enemy ? "#ff7158" : "#65e7fc";
  r(-3, 14, 6, 6 + (frame % 6), "#ffa834");
  r(-1, 14, 2, 7, "#fff8bc");
  for (let i = 0; i < 5; i++)
    r(-5 - i * 3, -8 + i * 3, 10 + i * 6, 5, i === 4 ? "#263650" : f);
  for (let a of [-1, 1]) {
    r(a * 12 - 2, 0, 4, 8, "#ffe595");
    r(a * 6 - 2, 10, 4, 6, f);
  }
  r(-4, -15, 8, 30, "#dbeffd");
  r(-2, -20, 4, 8, f);
  r(-3, -7, 6, 11, "#113456");
  r(-2, -6, 3, 6, "#39afda");
  r(-8, 12, 16, 3, f);
  c.restore();
}
function draw() {
  r(0, 0, 360, 640, "#085477");
  for (let i = 0; i < 160; i++)
    r(
      (i * 173) % 360,
      (i * 91 + frame * 2) % 640,
      3 + (i % 14),
      2,
      i % 2 ? "#167799" : "#12638a",
    );
  for (let i = 0; i < 5; i++) {
    const a = i % 2 ? 345 : 12,
      b = ((frame * 1.35 + i * 180) % 900) - 120;
    for (let j = -12; j <= 12; j++) {
      const w = 66 - j * j * 0.4 + 9 * Math.sin(j + i);
      for (const [v, f] of [
        "#17a4ad",
        "#7ad3c1",
        "#f7cf89",
        "#448966",
        "#276352",
      ].entries())
        if (w > v * 9) r(a - w + v * 9, b + j * 6, 2 * (w - v * 9), 6, f);
    }
  }
  for (const e of enemies) {
    jet(e.x, e.y, true, e.boss ? 2.8 : 1);
    if (e.boss) {
      r(30, 58, 300, 6, "#122234");
      r(30, 58, 3 * e.hp, 6, "#ff685e");
    }
  }
  if (guard <= 0 || frame % 8 < 5) jet(x, y, false);
  for (const b of shots) {
    r(b.x - 4, b.y - 4, 8, b.red ? 8 : 14, b.red ? "#ff3349" : "#67ffff");
    r(b.x - 2, b.y - 2, 4, b.red ? 4 : 10, "#fffad8");
  }
  for (const s of sparks)
    for (let j = 0; j < 9; j++)
      r(
        s.x + Math.cos(j * 2.4) * s.t,
        s.y + Math.sin(j * 2.4) * s.t,
        5,
        5,
        j % 2 ? "#ffe577" : "#ff803d",
      );
  hud.textContent =
    "♥ " +
    hp +
    "　" +
    (wave === 7 ? "BOSS" : "WAVE " + wave + "/6") +
    "　" +
    String(score).padStart(6, "0");
}
let last = 0,
  acc = 0;
function loop(t: number) {
  acc += Math.min(t - last, 80);
  last = t;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (state === "run") step();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
