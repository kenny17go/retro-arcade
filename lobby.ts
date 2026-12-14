import { poster } from "./art.ts";
poster(document.querySelector<HTMLCanvasElement>("#tank canvas")!);
const ctx = (q: string) =>
  document.querySelector<HTMLCanvasElement>(q)!.getContext("2d")!;
const logo = ctx("#logo");
const glyphs: Record<string, number[]> = {
  R: [30, 17, 17, 30, 20, 18, 17],
  E: [31, 16, 16, 30, 16, 16, 31],
  T: [31, 4, 4, 4, 4, 4, 4],
  O: [14, 17, 17, 17, 17, 17, 14],
  A: [14, 17, 17, 31, 17, 17, 17],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
};
let offset = 2;
for (const letter of "RETRO ARCADE") {
  if (letter === " ") {
    offset += 10;
    continue;
  }
  glyphs[letter].forEach((row, y) => {
    for (let i = 0; i < 5; i++)
      if (row & (16 >> i)) {
        logo.fillStyle = offset < 70 ? "#aa4932" : "#22689a";
        logo.fillRect(offset + i * 2, y * 2 + 1, 2, 2);
        logo.fillStyle =
          offset < 70
            ? y < 3
              ? "#fff2a9"
              : "#ffc453"
            : y < 3
              ? "#edffff"
              : "#6ee5ed";
        logo.fillRect(offset + i * 2, y * 2, 2, 2);
      }
  });
  offset += 13;
}
const c = ctx("#sky canvas");
function rect(x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
let seed = 135;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
[
  "#154b84",
  "#196aa0",
  "#238ac0",
  "#46abd2",
  "#81d9e7",
  "#b5f2ee",
  "#207797",
  "#175679",
].forEach((col, i) => rect(0, i * 35, 400, 35, col));
for (const [x, y] of [
  [10, 115],
  [120, 135],
  [343, 78],
  [275, 169],
  [35, 186],
]) {
  for (let j = 0; j < 36; j++) {
    const a = rand() * 135 - 68;
    rect(
      x + a,
      y + Math.floor((Math.abs(a) * 0.35 - rand() * 26) / 4) * 4,
      10 + rand() * 43,
      10,
      "#ecffffcb",
    );
  }
}
for (let i = 0; i < 190; i++)
  rect(
    rand() * 400,
    209 + rand() * 71,
    rand() * 28 + 2,
    2,
    i % 3 ? "#6fe0ed59" : "#123f6977",
  );
for (const [x, y] of [
  [0, 218],
  [360, 228],
  [80, 268],
]) {
  for (let i = -12; i <= 12; i++) {
    const w = 56 - i * i * 0.31 + rand() * 8;
    rect(x - w, y + i * 2, w * 2, 3, "#79dec9");
    rect(x - w + 8, y + i * 2, w * 2 - 16, 3, "#21636a");
  }
}
function plane(x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const ink = "#0a2645",
    blue = "#3298bb",
    light = "#b4f9f5",
    gold = "#ffc654";
  const r = (x: number, y: number, w: number, h: number, col: string) =>
    rect(x * 3, y * 3, w * 3, h * 3, col);
  for (let i = 0; i < 13; i++) {
    r(-13 - i, -2 - i, 12, 2, ink);
    r(-12 - i, -2 - i, 10, 2, i === 8 ? gold : blue);
    r(-38 - i, 8 - i, 9, 2, ink);
    r(-37 - i, 8 - i, 7, 1, light);
  }
  for (let i = 0; i < 14; i++) {
    r(-43 + i * 4, 8 - i, 8, 7 + Math.floor(i * 0.56), ink);
    r(-42 + i * 4, 9 - i, 7, 4 + Math.floor(i * 0.56), blue);
    r(-42 + i * 4, 9 - i, 6, 2, light);
  }
  r(-9, -6, 13, 6, ink);
  r(-6, -9, 9, 5, ink);
  r(-5, -8, 7, 5, "#57d4e0");
  r(-4, -8, 4, 2, "#fff");
  r(9, -6, 8, 13, ink);
  r(10, -5, 5, 10, gold);
  r(10, -5, 5, 3, "#fff6b9");
  for (let j = -5; j <= 5; j++) {
    r(17 + j, -1 + j * 3, 2, 4, "#ffffffa0");
  }
  r(15, -3, 6, 5, ink);
  r(16, -2, 5, 3, gold);
  for (let j = 0; j < 15; j++) {
    r(-8 - j * 2, 5 + j, 14, 3, ink);
    r(-7 - j * 2, 5 + j, 11, 2, j === 10 || j === 11 ? gold : light);
    r(1 - j * 2, 5 + j, 3, 2, blue);
  }
  r(-27, 8, 4, 4, gold);
  c.restore();
}
plane(82, 187, 0.33);
plane(368, 117, 0.27);
plane(254, 157, 1.13);
async function prepare() {
  const el = document.querySelector("#offline")!;
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
    el.textContent = "線上模式";
    return;
  }
  try {
    await Promise.all(
      ["./sw.js", "./sky/sw.js"].map(async (path) => {
        const reg = await navigator.serviceWorker.register(path, {
          updateViaCache: "none",
        });
        const worker = reg.installing || reg.waiting || reg.active;
        if (!worker) throw Error();
        if (worker.state !== "activated")
          await new Promise<void>((ok, fail) => {
            const check = () => {
              if (worker.state === "activated") ok();
              if (worker.state === "redundant") fail();
            };
            worker.addEventListener("statechange", check);
            check();
          });
        const key =
          (path.includes("sky/") ? "azure:" : "tank-release-") + reg.scope;
        const files = path.includes("sky/") ? ["./"] : ["./", "tank.html"];
        const stored = await Promise.all(
          (await caches.keys())
            .filter((k) => k.startsWith(key))
            .map(async (k) => {
              const cache = await caches.open(k);
              return (
                await Promise.all(
                  files.map((f) => cache.match(new URL(f, reg.scope))),
                )
              ).every(Boolean);
            }),
        );
        if (!stored.some(Boolean)) throw Error();
      }),
    );
    el.textContent = "● 兩款遊戲皆可離線";
    el.className = "ready";
  } catch {
    el.textContent = "請連線完成離線準備";
  }
}
void prepare();
