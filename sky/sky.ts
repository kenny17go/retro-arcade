import { read, save, sound, unlock } from "../shared.ts";
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!,
  panel = document.querySelector("section")!,
  play = document.querySelector("#play")!,
  hud = document.querySelector("span")!;
type P = { x: number; y: number };
type E = P & { flash?: number; hp: number; boss: boolean; age: number };
type Bullet = P & { dx: number; dy: number; red: boolean };
let bank = 0,
  escort = 0,
  kills = 0,
  items: (P & { repair: boolean })[] = [];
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
  "01　珊瑚海峽　／　突破六波編隊<br>單指拖曳或方向鍵移動，自動連射<br>避開紅彈，擊破四引擎旗艦<br>拾取 W 召喚僚機 12 秒，＋ 修復機體",
  "開始出擊",
);
play.addEventListener("click", () => {
  unlock();
  if (state !== "paused") {
    items = [];
    bank = escort = kills = 0;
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
// A visible browser may briefly lose focus while swiping or using browser chrome.
window.onblur = () => keys.clear();
window.addEventListener("pagehide", pause);
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
window.onkeydown = (e) => {
  keys.add(e.key);
  if (!e.repeat && (e.key === "Escape" || e.code === "KeyP")) pause();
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
  bank = Math.max(-1, Math.min(1, ((e.clientX - px) * s) / 5));
  x += (e.clientX - px) * s;
  y += (e.clientY - py) * s;
  px = e.clientX;
  py = e.clientY;
  clamp();
};
canvas.onlostpointercapture = (e) => {
  if (e.pointerId === finger) finger = -1;
};
canvas.onpointercancel = canvas.onlostpointercapture;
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
  if (finger === -1) bank += (key("Right") - key("Left") - bank) * 0.25;
  else bank *= 0.88;
  x += 4 * (key("Right") - key("Left"));
  y += 4 * (key("Down") - key("Up"));
  clamp();
  guard--;
  if (frame % 300 === 0 && wave < 6) {
    wave++;
    for (let i = 0; i < 5; i++)
      enemies.push({
        x: 52 + i * 64,
        y:
          -30 -
          [
            Math.abs(2 - i) * 38,
            i * 34,
            (4 - i) * 34,
            (i % 2) * 88,
            (2 - Math.abs(2 - i)) * 46,
            Math.abs(2 - i) * 45,
          ][wave - 1],
        hp: wave > 3 ? 3 : 2,
        boss: false,
        age: 0,
      });
  } else if (frame === 1800) {
    wave = 7;
    enemies.push({ x: 180, y: -70, boss: true, hp: 100, age: 0 });
  }
  frame++;
  if (escort > 0) escort--;
  items = items.filter((p) => {
    p.y += 1.65;
    p.x += Math.max(-1.6, Math.min(1.6, (x - p.x) / 60));
    if (Math.hypot(p.x - x, p.y - y) < 32) {
      if (p.repair) hp = Math.min(4, hp + 1);
      else escort = 720;
      sound(2, 40);
      score += 50;
      return false;
    }
    return p.y < 656;
  });
  if (escort && frame % 12 === 0)
    for (const dx of [-31, 31])
      shots.push({ x: x + dx, y: y + 8, dx: 0, dy: -8, red: false });
  if (frame % 24 === 0) sound(0, 7);
  if (frame % 8 === 0)
    for (const dx of [-8, 8])
      shots.push({ x: x + dx, y: y - 18, dx: 0, dy: -8, red: false });
  for (const e of enemies) {
    e.age++;
    e.flash = Math.max(0, (e.flash || 0) - 1);
    if (e.boss) {
      e.y = Math.min(115, e.y + 1.7);
      e.x = 180 + 108 * Math.sin(e.age / 68);
    } else {
      e.y += 1.65 + wave * 0.13;
      e.x += Math.sin(e.age / 27) * (wave % 2 === 0 ? -0.73 : 0.73);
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
        e.flash = 4;
        if (!e.hp) {
          if (!e.boss && ++kills % 3 === 0)
            items.push({ x: e.x, y: e.y, repair: kills % 6 === 0 });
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
function plane(
  px: number,
  py: number,
  enemy: boolean,
  size = 1,
  flash = false,
) {
  const heavy = size > 2,
    paint = flash ? "#fff" : heavy ? "#b5a88b" : enemy ? "#df4e39" : "#41cbe0",
    trim = enemy ? "#ffcb6a" : "#f5f4da";
  c.save();
  c.translate(Math.round(px), Math.round(py));
  c.scale(size * (enemy ? 1 : 1 - Math.abs(bank) * 0.13), enemy ? -size : size);
  r(-17, -10, 39, 10, "#00224055");
  r(1, -20, 8, 35, "#00224055");
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    r(2, -7, 17, 11, "#122839");
    r(3, -6, 16, 8, paint);
    r(5, -6, 13, 2, trim);
    r(17, -4, 4, 6, paint);
    r(12, -6, 3, 9, trim);
    r(13, -4, 2, 4, "#9e3427");
    r(2, 10, 8, 5, "#172d3b");
    r(2, 10, 7, 3, paint);
    r(7, 11, 3, 3, trim);
    if (heavy) {
      for (const offset of [8, 15]) {
        r(offset - 2, -11, 4, 16, "#414954");
        r(offset - 1, -10, 2, 12, trim);
        r(offset - 4, -12, 8, 1, frame % 4 < 2 ? "#faf6e2" : "#ffcc6699");
      }
    }
    c.restore();
  }
  r(-4, -15, 8, 25, "#183349");
  r(-3, -14, 6, 24, paint);
  r(-2, 7, 4, 11, trim);
  r(-4, -14, 8, 4, trim);
  r(-2, -8, 5, 10, "#132738");
  r(-1, -7, 3, 6, "#69aabd");
  r(-1, -7, 2, 3, "white");
  r(-1, 8, 2, 10, paint);
  if (!heavy) {
    const blade = [10, 6, 2, 7][frame % 4];
    r(-10, -17, 20, 2, "#ebffff55");
    r(-blade, -17, blade * 2, 2, "#d9eeee");
    r(-2, -19, 4, 4, "#ffbf47");
  }
  if (!enemy && frame % 8 < 2)
    for (const dx of [-8, 8]) r(dx - 2, -13, 4, 7, "#fff596");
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
    plane(e.x, e.y, true, e.boss ? 2.5 : 0.9, !!e.flash);
    if (e.boss) {
      r(30, 58, 300, 6, "#122234");
      r(30, 58, 3 * e.hp, 6, "#ff685e");
    }
  }
  for (const p of items) {
    r(p.x - 13, p.y - 13, 26, 26, p.repair ? "#77ffb0" : "#ffce60");
    r(p.x - 11, p.y - 11, 22, 22, "#092242");
    c.fillStyle = "#fff";
    c.font = "bold 17px monospace";
    c.fillText(p.repair ? "+" : "W", p.x - 5, p.y + 6);
  }
  if (escort) {
    for (const dx of [-31, 31]) plane(x + dx, y + 21, false, 0.62);
    r(0, 636, (360 * escort) / 720, 4, "#ffcb6b");
  }
  if (guard > 0) {
    c.strokeStyle = "#8cf8ff";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 24, 0, Math.PI * 2);
    c.stroke();
  }
  if (guard <= 0 || frame % 8 < 5) plane(x, y, false);
  if (guard > 90) r(0, 0, 360, 640, "#ff47262b");
  for (const b of shots) {
    if (!b.red) r(b.x - 2, b.y, 4, 22, "#7ffbff77");
    r(b.x - 4, b.y - 4, 8, b.red ? 8 : 14, b.red ? "#ff3349" : "#67ffff");
    r(b.x - 2, b.y - 2, 4, b.red ? 4 : 10, "#fffad8");
  }
  for (const s of sparks) {
    if (s.t > 8) {
      r(s.x - 9, s.y - 8, 18, 16, "#ff592d");
      r(s.x - 6, s.y - 5, 12, 10, "#fff599");
    }
    for (let j = 0; j < 9; j++)
      r(
        s.x + Math.cos(j * 2.4) * s.t,
        s.y + Math.sin(j * 2.4) * s.t,
        5,
        5,
        j % 2 ? "#ffe577" : "#ff803d",
      );
  }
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
