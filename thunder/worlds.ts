type Context = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const box =
  (c: Context) =>
  (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
// One deterministic 960px strip per active biome. Repeat at the seam.
let strip: HTMLCanvasElement | undefined,
  biome = -1;
function paint(stage: number) {
  biome = stage;
  strip = document.createElement("canvas");
  strip.width = 360;
  strip.height = 960;
  const c = strip.getContext("2d")!,
    r = box(c);
  let seed = stage * 2027;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  r(
    0,
    0,
    360,
    960,
    ["#456987", "#936043", "#124b53", "#101734", "#403966"][stage - 5],
  );
  for (let i = 0; i < 700; i++)
    r(
      rand() * 360,
      rand() * 960,
      rand() * 20,
      2,
      i % 2 ? "#f6fcff0c" : "#03152a1a",
    );
  if (stage === 5 || stage === 6 || stage === 7) {
    const colors =
      stage === 5
        ? ["#284867", "#45658d", "#6992ab", "#90b4cb", "#c5dce3"]
        : stage === 6
          ? ["#5d3b34", "#764130", "#ae5d38", "#c67d45", "#e4a65a"]
          : ["#092d3c", "#154339", "#1a5845", "#317456", "#5b9861"];
    for (let y = 0; y < 960; y += 4) {
      const f = (y / 960) * tau;
      if (stage === 6) {
        const x = 181 + 65 * Math.sin(2 * f);
        r(x - 26, y, 52, 4, "#b17b51");
        r(x - 19, y, 36, 4, "#675049");
        r(x - 12, y, 21, 4, "#53454a");
        if (y % 32 === 0) r(x, y, 3, 11, "#d8ac76");
      }
      for (const d of [1, -1]) {
        const w =
          70 + 23 * Math.sin(3 * f + d) + 20 * Math.cos(7 * f + d) + rand() * 6;
        for (let i = 0; i < 5; i++) {
          const a = w - 12 * i + rand() * 6;
          if (a > 0) r(d === 1 ? 0 : 360 - a, y, a, 4, colors[i]);
        }
        if (stage === 7) r(d === 1 ? w : w * -1 + 351, y, 9, 4, "#5bc8c77d");
      }
    }
    for (let i = 0; i < 34; i++) {
      const x = i % 2 ? rand() * 55 : 305 + rand() * 55,
        y = rand() * 870 + 40;
      if (stage === 5) {
        for (let j = 0; j < 15; j++) {
          const w = 3 + j * 3;
          r(x - w, y + j * 4, w * 2, 4, "#264567");
          r(x - w, y + j * 4, w + 6, 4, j < 6 ? "#e2f3f5" : "#82a8be");
          r(x - j, y + j * 4, j * 2 + 1, 4, j < 4 ? "#c2d9e6" : "#507092");
        }
      } else if (stage === 6) {
        for (let j = 0; j < 6; j++) {
          const w = 23 - j * 3;
          r(x - w, y - j * 4, 2 * w, 11, colors[(j % 4) + 1]);
          r(x - w + 4, y - j * 4, 2 * w - 8, 3, "#eda859");
        }
      } else {
        for (let j = 0; j < 14; j++) {
          const a = x + rand() * 42 - 21,
            b = y + rand() * 50 - 25;
          r(a - 7, b, 14, 12, colors[0]);
          r(a - 11, b - 6, 22, 11, colors[2]);
          r(a - 7, b - 9, 14, 10, colors[3]);
          r(a - 4, b - 9, 6, 4, colors[4]);
        }
      }
    }
    if (stage === 7)
      for (const y of [220, 724]) {
        r(0, y + 11, 360, 18, "#02182877");
        r(0, y, 360, 17, "#453c37");
        for (let i = 0; i < 360; i += 9) r(i, y + 2, 7, 13, "#937653");
        for (const x of [59, 286]) r(x, y - 5, 14, 27, "#70554b");
      }
  } else if (stage === 8) {
    for (let y = 0; y < 960; y += 96) {
      r(0, y + 77, 360, 2, "#784878");
      for (let x = 0; x < 360; x += 60) {
        if (x === 180) continue;
        const h = 26 + Math.floor(rand() * 36),
          neon = ["#41b5ce", "#cf609a", "#edac65"][Math.floor(rand() * 3)];
        r(x + 8, y + 9, 47, h + 12, "#090f27");
        r(x + 4, y + 4, 46, h + 12, "#262544");
        r(x + 4, y + 4, 46, h, "#37355c");
        r(x + 4, y + 3, 44, 2, neon);
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 3; j++)
            if (rand() > 0.33) r(x + 8 + i * 6, y + h + 5 + j * 4, 3, 2, neon);
        r(x + 9, y + 10, 27, h - 13, "#242241");
        r(x + 12, y + 12, 19, 8, "#454366");
        if (rand() > 0.6) {
          r(x + 42, y + 8, 3, 18, neon);
          r(x + 39, y + 8, 2, 18, neon);
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      r(182 + i * 18, 0, 2, 960, "#364472");
      for (let y = 0; y < 960; y += 24) r(182 + i * 18, y, 2, 10, "#9184af");
    }
  } else {
    for (let i = 0; i < 95; i++) {
      const x = rand() * 360,
        y = rand() * 960;
      for (let j = 0; j < 5; j++)
        r(
          x - rand() * 48,
          y + j * 4,
          48 + rand() * 42,
          6,
          ["#d9afbf77", "#b58fb286", "#866fa9aa", "#665b8f99", "#64548677"][j],
        );
    }
    for (const d of [1, -1]) {
      c.save();
      if (d < 0) {
        c.translate(360, 0);
        c.scale(-1, 1);
      }
      r(0, 0, 46, 960, "#151c39");
      r(9, 0, 4, 960, "#a596c2");
      r(30, 0, 2, 960, "#ffab6d");
      for (let y = 0; y < 960; y += 120) {
        r(0, y + 3, 72, 74, "#212643");
        r(0, y + 3, 62, 66, "#4d5276");
        r(0, y + 3, 62, 4, "#9b97b7");
        for (let i = 0; i < 6; i++) r(5, y + 16 + 7 * i, 28, 4, "#202943");
        r(41, y + 15, 11, 42, "#25294b");
        r(44, y + 18, 5, 34, "#f2a06b");
        for (let j = 0; j < 4; j++) r(64, y + 10 + j * 17, 5, 10, "#91e4ed");
      }
      c.restore();
    }
  }
  r(0, 0, 360, 960, "#03112629");
}
export function landscape(c: Context, stage: number, frame: number) {
  if (!strip || biome !== stage) paint(stage);
  const y = Math.floor(frame * 1.25) % 960;
  c.drawImage(strip!, 0, y);
  c.drawImage(strip!, 0, y - 960);
  const r = box(c);
  if (stage === 8)
    for (let i = 0; i < 10; i++) {
      const x = i % 2 ? 190 : 208,
        y = (i * 137 + frame * (i % 2 ? 2.2 : 637.5)) % 640;
      r(x, y, 4, 13, "#aabaff");
      r(x, y + 10, 4, 8, "#ff94c588");
    }
  for (let i = 0; i < 70; i++) {
    const x =
        (i * 193 + frame * [0.39, 1.9, 0.22, 0.08, 0.18][stage - 5]) % 360,
      y = (i * 41 + frame * [2.1, 0.8, 1.7, 5, 2][stage - 5]) % 640;
    r(
      x,
      y,
      stage === 6 ? 9 : 2,
      stage === 8 ? 9 : 2,
      ["#e8f8ffbb", "#f4cf8577", "#94d99faa", "#8aa6ff66", "#ffd083aa"][
        stage - 5
      ],
    );
  }
}
export function light(c: Context, stage: number, frame: number) {
  const r = box(c);
  for (let i = 0; i < 7; i++) {
    const a = i * 59 + Math.sin(frame / 230 + i) * 21,
      b = ((i * 113 + frame * 0.72) % 800) - 80;
    for (let j = 0; j < 7; j++) {
      const w = 48 - Math.abs(j - 3) * 10;
      r(a - w, b + j * 5, w * 2, 5, "#03122a19");
      if (i % 3 === 0) r(a - w - 10, b + j * 5 - 9, w * 2, 5, "#ecfaff12");
    }
  }
  if (stage < 5)
    for (let i = 0; i < 21; i++) {
      const v = Math.sin(i + frame / 22);
      if (v > 0.55)
        r(
          (i * 137) % 360,
          (i * 83 + frame * 1.36) % 640,
          Math.round(9 * v),
          2,
          "#f2faff5c",
        );
    }
}
export function platform(
  c: Context,
  x: number,
  y: number,
  big: boolean,
  flash: boolean,
  t: number,
) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (!big) c.scale(0.57, 0.57);
  const r = box(c);
  r(-13, -48, 26, 96, "#0c1a31");
  r(-11, -44, 22, 86, flash ? "#fff" : "#7d89a8");
  for (const d of [-1, 1]) {
    r(d * 14 - 7, -32, 14, 64, "#14213a");
    r(d * 14 - 5, -28, 10, 51, "#7589a2");
    r(d * 14 - 3, -26, 6, 26, "#323958");
    r(d * 14 - 3, -34, 6, 7 + (t % 5), "#7ae1eb");
    r(d * 14 - 3, 17, 6, 5, "#ffd178");
  }
  r(-7, -24, 14, 61, "#253352");
  r(-4, -8, 8, 22, "#f2ad5b");
  r(-6, 27, 12, 5, "#acecf8");
  c.restore();
}
export function pattern(stage: number, t: number, hp: number, aim: number) {
  const fan = (n: number, center: number, step: number) =>
    Array.from({ length: n }, (_, i) => center + (i - (n - 1) / 2) * step);
  const mid = Math.PI / 2,
    swing = Math.sin(t / 69);
  switch (stage) {
    case 5:
      return [
        ...fan(3, mid - 0.43 + swing * 0.21, 0.16),
        ...fan(3, mid + 0.43 + swing * 0.21, 0.16),
      ];
    case 6:
      return fan(9, mid, 0.18).filter(
        (_, i) => Math.abs(i - (4 + Math.round(swing * 3))) > 1,
      );
    case 7:
      return fan(hp < 0.5 ? 5 : 3, aim + 0.31 * Math.sin(t / 39), 0.19);
    case 8:
      return fan(10, mid, 0.18).filter(
        (_, i) => i % 3 !== Math.floor(t / 70) % 3,
      );
    default:
      return hp > 0.66
        ? fan(7, mid + swing * 0.3, 0.23)
        : hp > 0.33
          ? fan(14, t * 0.017, tau / 14)
          : [...fan(5, aim, 0.2), mid - 0.97, mid + 0.97];
  }
}
export function airframe(
  c: Context,
  stage: number,
  x: number,
  y: number,
  t: number,
  hp: number,
  flash: boolean,
  tint: string,
) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const r = box(c),
    k = stage - 5,
    dark = "#0a142a",
    rim = flash ? "#fff" : tint,
    steel = "#516081",
    accent = "#ffe8ab";
  const flicker = Math.round(3 * Math.sin(t / 3));
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (let i = 0; i < 10; i++) {
      const offset = [
        -i * 2,
        Math.abs(i - 5) * 4 - 6,
        Math.round(Math.sin(t / 22 + i * 0.62) * 7),
        -Math.floor(i / 3) * 6,
        -4,
      ][k];
      const h = [22 - i, 14, 15, 24 - (i % 3) * 4, 29][k];
      r(i * 5, offset - 10, 6, h + 5, dark);
      r(i * 5, offset - 8, 5, h, steel);
      r(i * 5, offset - 5, 5, h - 6, rim);
      r(i * 5, offset + h - 10, 5, 2, accent);
    }
    for (const a of [[19, 38], [32, 43], [26], [18, 40], [16, 32, 44]][k]) {
      const b = k === 1 ? -6 : k === 3 ? -27 : -19;
      r(a - 5, b, 10, 34, dark);
      r(a - 3, b + 3, 6, 20, steel);
      r(a - 2, b + 5, 4, 10, rim);
      r(a - 3, b + 24, 6, 6, accent);
      r(
        a - 3,
        b - 5 - flicker,
        6,
        6 + flicker,
        hp < 0.5 ? "#ff7433" : "#a2faff",
      );
      if (k === 1 || k === 4) {
        r(a - 4, b + 29, 8, 9, dark);
        r(a - 2, b + 31, 4, 5, rim);
      }
    }
    if (k === 4) {
      r(22, -30, 4, 58, dark);
      r(23, -29, 2, 56, accent);
    }
    if (hp < 0.5)
      for (let i = 0; i < 6; i++) {
        const z = (t + i * 6) % 36;
        r(
          24 + Math.sin(z) * 3,
          -15 - z,
          7,
          8,
          z < 10 ? "#ff8129" : "#172339aa",
        );
      }
    c.restore();
  }
  r(-10, -30, 20, 56, dark);
  r(-7, -27, 14, 55, rim);
  r(-10, -8, 20, 22, dark);
  r(-6, -5, 12, 14, steel);
  r(-4, -2, 8, 8, accent);
  for (let i = 0; i < (k === 4 ? Math.ceil(hp * 3) : 1); i++)
    r(-4, -23 + i * 5, 8, 3, "#fff");
  r(-4, 21, 8, 10, dark);
  r(-2, 22, 4, 6, accent);
  c.restore();
}
