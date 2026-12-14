import { read, save, sound, unlock } from "../shared.ts";
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!,
  panel = document.querySelector("section")!,
  play = document.querySelector("#play")!,
  hud = document.querySelector("span")!;
type P = { x: number; y: number };
type E = P & {
  ship?: number;
  scout?: boolean;
  flash?: number;
  hp: number;
  boss: boolean;
  age: number;
};
type Bullet = P & { dx: number; dy: number; red: boolean };
let bank = 0,
  escort = 0,
  kills = 0,
  items: (P & { label: string })[] = [];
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
const wing = document.querySelector<HTMLButtonElement>("#wing")!,
  roll = document.querySelector<HTMLButtonElement>("#roll")!;
const hand = document.querySelector<HTMLButtonElement>("#hand")!;
let leftPilot = read("azure.leftPilot", false);
function handLabel() {
  roll.classList.toggle("right", leftPilot);
  hand.textContent =
    (leftPilot ? "左手操控 · 右下迴旋" : "右手操控 · 左下迴旋") + "　⇄";
}
handLabel();
hand.onclick = () => {
  leftPilot = !leftPilot;
  save("azure.leftPilot", leftPilot);
  handLabel();
};
let spread = read("azure.wide", false),
  power = 1,
  spin = 0,
  cool = 0;
let wrecks: (P & { t: number; ship: boolean })[] = [];
function wingLabel() {
  wing.textContent = "僚機：" + (spread ? "扇形掩護" : "平行護航") + "　⇄";
}
wingLabel();
wing.onclick = () => {
  spread = !spread;
  save("azure.wide", spread);
  wingLabel();
};
function evade() {
  if (state !== "run" || cool) return;
  spin = 66;
  cool = 600;
  guard = Math.max(guard, 66);
  shots = shots.filter((b) => !b.red);
  sound(2, 40);
}
// A secondary touch during steering does not produce a click.
roll.onpointerdown = (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  evade();
};
roll.onclick = (e) => {
  if (e.detail === 0) evade();
};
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
  "01　珊瑚海峽　／　突破六波編隊<br>單指拖曳或方向鍵移動，自動連射<br>避開紅彈，擊破四引擎旗艦<br>P 升級　W 雙僚機 12 秒　＋ 修復<br>迴旋清除紅彈 · 點按鈕或按空白鍵",
  "開始出擊",
);
play.addEventListener("click", () => {
  unlock();
  if (state !== "paused") {
    power = 1;
    spin = cool = 0;
    wrecks = [];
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
  if (state === "run" && e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) evade();
    return;
  }
  keys.add(e.key);
  if (!e.repeat && (e.key === "Escape" || e.code === "KeyP")) pause();
};
window.onkeyup = (e) => keys.delete(e.key);
canvas.onpointerdown = (e) => {
  if (finger !== -1) {
    if (e.pointerType === "touch") evade();
    return;
  }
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
  if (spin) spin--;
  if (cool) cool--;
  wrecks = wrecks.filter((w) => {
    w.y += 1.7;
    return --w.t > 0;
  });
  if ([300, 900, 1350].includes(frame)) {
    const carrier = frame === 1350;
    for (const sx of carrier ? [180] : [89, 271])
      enemies.push({
        x: sx,
        y: -62,
        hp: carrier ? 16 : 6,
        ship: carrier ? 2 : 1,
        boss: false,
        age: 0,
      });
  }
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
        scout: wave >= 2 && i % 2 === 1,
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
      if (p.label === "+") hp = Math.min(4, hp + 1);
      else if (p.label === "P") power = Math.min(3, power + 1);
      else escort = 720;
      sound(2, 40);
      score += 50;
      return false;
    }
    return p.y < 656;
  });
  if (escort && frame % 12 === 0)
    for (const dx of [-31, 31])
      shots.push({
        x: x + dx,
        y: y + 8,
        dx: spread ? Math.sign(dx) * 1.7 : 0,
        dy: -8,
        red: false,
      });
  if (power >= 2 && frame % 8 === 0)
    shots.push({ x, y: y - 20, dx: 0, dy: -9, red: false });
  if (power === 3 && frame % 12 === 0)
    for (const d of [-1, 1])
      shots.push({ x: x + 14 * d, y: y - 8, dx: d * 1.1, dy: -8, red: false });
  if (frame % 24 === 0) sound(0, 7);
  if (frame % 8 === 0)
    for (const dx of [-8, 8])
      shots.push({ x: x + dx, y: y - 18, dx: 0, dy: -8, red: false });
  for (const e of enemies) {
    e.age++;
    e.flash = Math.max(0, (e.flash || 0) - 1);
    if (e.ship) {
      e.y += 1.36;
    } else if (e.boss) {
      e.y = Math.min(115, e.y + 1.7);
      e.x = 180 + 108 * Math.sin(e.age / 68);
    } else {
      e.y += (e.scout ? 2.1 : 1.65) + wave * 0.13;
      e.x += Math.sin(e.age / 27) * (wave % 2 === 0 ? -0.73 : 0.73);
    }
    if (
      e.y > 62 &&
      e.y < 490 &&
      e.age % (e.ship ? 155 : e.boss ? (e.hp < 50 ? 41 : 62) : 119) === 0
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
    if (!e.ship && Math.hypot(e.x - x, e.y - y) < (e.boss ? 42 : 22)) hit();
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
          Math.abs(a.x - b.x) <
            (a.ship ? (a.ship === 2 ? 21 : 12) : a.boss ? 47 : 16) &&
          Math.abs(a.y - b.y) <
            (a.ship ? (a.ship === 2 ? 48 : 27) : a.boss ? 31 : 16),
      );
      if (e) {
        e.hp--;
        e.flash = 4;
        if (!e.hp) {
          wrecks.push({ x: e.x, y: e.y, t: 26, ship: !!e.ship });
          if (e.ship)
            items.push({ x: e.x, y: e.y, label: e.ship === 2 ? "+" : "P" });
          else if (!e.boss && ++kills % 3 === 0)
            items.push({
              x: e.x,
              y: e.y,
              label: ["P", "W", "+"][Math.floor(kills / 3 - 1) % 3],
            });
          score += e.ship ? 300 * e.ship : e.boss ? 2000 : 100;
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
  scout = false,
) {
  const heavy = size > 2,
    paint = flash
      ? "#fff"
      : heavy
        ? "#b5a88b"
        : enemy
          ? scout
            ? "#ea9b31"
            : "#df4e39"
          : size < 1 && spread
            ? "#b9ff65"
            : "#41cbe0",
    trim = enemy ? "#ffcb6a" : "#f5f4da";
  c.save();
  c.translate(Math.round(px), Math.round(py));
  c.scale(size * (enemy ? 1 : 1 - Math.abs(bank) * 0.13), enemy ? -size : size);
  if (scout) c.scale(0.77, 1.08);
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
    for (let j = 0; j < 12; j++) {
      let tx = a + Math.sin(j * 8 + i) * 19,
        ty = b + Math.cos(j * 3) * 37;
      r(tx - 1, ty, 3, 8, "#193f37");
      r(tx - 5, ty - 1, 11, 3, "#66a948");
      r(tx - 2, ty - 4, 5, 9, "#92ba53");
    }
  }
  for (const e of enemies)
    if (e.ship) {
      const big = e.ship === 2,
        w = big ? 21 : 11,
        h = big ? 48 : 27;
      c.save();
      c.translate(Math.round(e.x), Math.round(e.y));
      for (let i = 0; i < 9; i++)
        for (const d of [-1, 1])
          r(d * (w + i) - 2, -h - i * 4 + (frame % 4), 4, 5, "#b6f4ff78");
      r(-w - 2, -h, w * 2 + 4, h * 2, "#182837");
      r(-w, -h + 2, w * 2, 2 * h - 5, e.flash ? "#fff" : "#657e85");
      if (big) {
        r(-14, -45, 24, 88, "#364a57");
        for (let j = -40; j < 40; j += 10) r(-4, j, 2, 6, "#ffda82");
        for (let j of [-29, 22]) {
          r(-12, j, 20, 2, "#e4d8aa");
          r(-3, j - 5, 2, 12, "#e4d8aa");
        }
      }
      const a = big ? 10 : -6;
      r(a, -12, 12, 24, "#233847");
      r(a + 1, -9, 9, 16, "#b9c8c4");
      r(a + 3, -5, 5, 7, "#304560");
      r(-w, h - 4, 2 * w, 3, "#f88852");
      c.restore();
    }
  for (const w of wrecks) {
    c.save();
    c.translate(w.x, w.y);
    c.rotate((26 - w.t) * 0.14);
    if (!w.ship && w.t > 9) plane(0, 0, true, w.t / 34);
    for (let j = 0; j < 10; j++) {
      const radius = 30 - w.t;
      r(
        Math.sin(j * 2.4) * radius - 4,
        Math.cos(j * 2.4) * radius - 4,
        9,
        9,
        w.t < 9 ? "#384654aa" : j % 2 ? "#ff7842" : "#ffdc67",
      );
    }
    c.restore();
  }
  for (const e of enemies) {
    if (e.ship) continue;
    plane(e.x, e.y, true, e.boss ? 2.5 : 0.9, !!e.flash, !!e.scout);
    if (e.boss) {
      r(30, 58, 300, 6, "#122234");
      r(30, 58, 3 * e.hp, 6, "#ff685e");
    }
  }
  for (const p of items) {
    r(
      p.x - 13,
      p.y - 13,
      26,
      26,
      p.label === "+" ? "#77ffb0" : p.label === "P" ? "#ff97e8" : "#ffce60",
    );
    r(p.x - 11, p.y - 11, 22, 22, "#092242");
    c.fillStyle = "#fff";
    c.font = "bold 17px monospace";
    c.fillText(p.label, p.x - 5, p.y + 6);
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
  if (spin) {
    c.save();
    c.translate(x, y);
    c.scale(Math.cos((spin * Math.PI) / 33), 1);
    plane(0, 0, false);
    c.restore();
    c.strokeStyle = "#fff6a4";
    c.beginPath();
    c.arc(x, y, 30 + (66 - spin) * 3, 0, 7);
    c.stroke();
  } else if (guard <= 0 || frame % 8 < 5) plane(x, y, false);
  if (guard > 90 && !spin) r(0, 0, 360, 640, "#ff47262b");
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
  roll.disabled = cool > 0;
  roll.textContent = spin
    ? "旋轉中"
    : cool
      ? "↻ " + Math.ceil(cool / 60) + "s"
      : "迴旋";
  hud.textContent =
    "♥ " +
    hp +
    " P" +
    power +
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
