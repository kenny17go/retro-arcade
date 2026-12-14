import { Game, pos, type Tank, type Point } from "./engine.ts";
export function poster(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const r = (x: number, y: number, w: number, h: number, f: string) => {
    c.fillStyle = f;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  let seed = 100;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  [
    "#252941",
    "#37334b",
    "#533951",
    "#824459",
    "#b75250",
    "#e56a48",
    "#ff9352",
    "#ffc06a",
  ].forEach((f, i) => r(0, i * 24, 400, 24, f));
  for (let i = 0; i < 85; i++)
    r(
      rng() * 400,
      rng() * 157,
      5 + Math.floor(rng() * 68),
      2 + Math.floor(rng() * 4),
      "#ffd59719",
    );
  for (let y = -47; y <= 47; y++) {
    const w = Math.floor(Math.sqrt(2210 - y * y));
    if (y < 10 || y % 7) r(318 - w, 104 + y, 2 * w, 1, "#ffe493");
  }
  for (let i = 0; i < 3; i++)
    for (let x = 0; x < 400; x += 3)
      r(
        x,
        158 +
          i * 23 -
          22 * Math.sin(x * 0.027 + i * 4) -
          16 * Math.cos(x * 0.039 + i) -
          rng() * 6,
        3,
        160,
        ["#a04b4e", "#593345", "#252438"][i],
      );
  for (let i = 0; i < 46; i++) {
    let x = rng() * 400,
      y = 190 + rng() * 25;
    for (let j = 0; j < 7; j++) r(x - j, y + 3 * j, j * 2 + 1, 5, "#232337");
  }
  r(0, 223, 400, 60, "#151c2b");
  for (let i = 0; i < 200; i++)
    r(
      rng() * 400,
      222 + rng() * 58,
      Math.floor(1 + rng() * 35),
      2,
      ["#2d2e3d", "#493342", "#101728"][i % 3],
    );
  const black = "#101728",
    mid = "#566877",
    lit = "#9cafa4",
    rim = "#ffb855";
  for (let j = 0; j < 5; j++) {
    r(113 + j * 5, 201 + j * 5, 228 - j * 10, 36, black);
  }
  for (let x = 151; x < 327; x += 30) {
    for (const [d, f] of [
      [14, "#384453"],
      [10, black],
      [6, mid],
      [3, black],
    ] as const) {
      r(x - d, 234 - d + 3, 2 * d, 2 * d - 6, f);
      r(x - d + 3, 234 - d, 2 * d - 6, 2 * d, f);
    }
  }
  r(117, 203, 222, 14, mid);
  r(123, 198, 209, 7, lit);
  r(135, 185, 177, 16, black);
  r(145, 186, 157, 11, mid);
  for (let i = 0; i < 6; i++) {
    r(140 + i * 31, 207, 26, 11, "#263444");
    r(142 + i * 31, 207, 21, 2, lit);
  }
  r(180, 145, 3, 35, black);
  r(191, 137, 2, 39, black);
  r(166, 165, 111, 22, black);
  r(178, 158, 84, 12, black);
  r(173, 168, 96, 14, mid);
  r(181, 160, 77, 8, lit);
  r(182, 160, 75, 3, rim);
  r(212, 151, 26, 8, black);
  r(252, 167, 26, 13, lit);
  r(268, 169, 101, 10, black);
  r(268, 169, 101, 4, lit);
  r(346, 165, 28, 17, black);
  r(350, 165, 21, 5, rim);
  r(192, 167, 7, 14, rim);
  r(204, 167, 5, 14, rim);
  r(299, 201, 24, 6, rim);
  r(308, 202, 13, 4, "#fff7ce");
  for (let i = 0; i < 48; i++)
    r(rng() * 400, 195 + rng() * 85, 2, 2, "#ff9d53");
}
export function renderer(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const r = (x: number, y: number, w: number, h: number, f: string) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  const stamp = (s: string, x: number, y: number, f: string) => {
    c.fillStyle = f;
    c.font = "bold 28px monospace";
    c.textAlign = "center";
    c.fillText(s, x, y + 10);
  };
  const particles: (Point & { life: number; type: number })[] = [];
  function fx(p: Point, type: number) {
    particles.push({ x: p.x, y: p.y, life: type === 0 ? 5 : 22, type });
  }
  function vehicle(u: Tank) {
    const f =
      u.id === 0
        ? "#ffbf39"
        : u.id === 1
          ? "#39dbed"
          : ["#ef6154", "#ff9161", "#bb89ef", "#f44883"][u.kind];
    c.save();
    c.translate(Math.round(u.x * 48) + 24, Math.round(u.y * 48) + 24);
    c.rotate((u.d * Math.PI) / 2);
    if (u.shield > 0) {
      c.strokeStyle = "#8ff7ff";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, 23, 0, 7);
      c.stroke();
    }
    r(-19, -17, 38, 38, "#0b1220");
    for (const x of [-18, 10])
      for (let j = -16; j < 18; j += 6) {
        r(x, j, 8, 4, "#596372");
        r(x, j, 7, 2, "#93a2aa");
      }
    r(-12, -17, 24, 33, f);
    r(-12, 10, 24, 6, "#0006");
    r(-9, -12, 18, 22, "#20222c");
    r(-5, -25, 10, 21, "#131b26");
    r(-3, -24, 6, 17, f);
    r(-8, -8, 16, 15, f);
    r(-7, -8, 13, 3, "#fff9");
    r(-4, -3, 8, 7, "#333947");
    r(-10, -16, 5, 3, "white");
    r(5, -16, 5, 3, "white");
    if (u.kind === 2 || u.star >= 2)
      for (let x of [-15, 11]) r(x, -14, 4, 24, f);
    c.restore();
  }
  function draw(m: number[], g?: Game) {
    for (let i = 0; i < 315; i++) {
      const x = (i % 21) * 48,
        y = Math.floor(i / 21) * 48,
        t = m[i];
      c.save();
      c.translate(x, y);
      r(
        0,
        0,
        48,
        48,
        [
          "#344340",
          "#303136",
          "#465164",
          "#165284",
          "#1b473c",
          "#80b7c3",
          "#192d42",
        ][t],
      );
      for (let k = 0; k < 7; k++)
        r((i * 13 + k * 31) % 42, (i * 7 + k * 13) % 44, 5, 3, "#0002");
      if (t === 1)
        for (let j = 0; j < 3; j++)
          for (let l = 0; l < 2; l++) {
            let a = l * 24,
              b = j * 16;
            r(a, b, 22, 14, j === 1 ? "#b56145" : "#994c3d");
            r(a, b, 22, 3, "#e18b59");
            r(a + 2, b + 4, 4, 6, "#ffffff18");
          }
      if (t === 2) {
        r(2, 2, 44, 44, "#929fad");
        r(3, 3, 42, 5, "#c1d0d9");
        r(6, 9, 36, 32, "#627182");
        for (let a of [9, 34]) for (let b of [12, 33]) r(a, b, 5, 5, "#263543");
      }
      if (t === 3 || t === 5)
        for (let j = 0; j < 4; j++)
          r(
            (j * 17 + i * 9 + Math.floor((g?.time || 0) / 9)) % 31,
            6 + j * 11,
            16,
            3,
            t === 3 ? "#4a9ebd" : "#def7fc",
          );
      if (t === 4)
        for (let a of [11, 34])
          for (let b of [2, 22])
            for (let j = 0; j < 4; j++)
              r(
                a - 4 - j * 2,
                b + j * 5,
                8 + j * 4,
                6,
                ["#a2c568", "#68a657", "#42834e", "#286142"][j],
              );
      if (t === 6) {
        r(2, 2, 44, 44, "#eea63e");
        r(5, 5, 38, 38, "#203444");
        stamp("◆", 24, 24, "#ffd767");
      }
      c.restore();
    }
    if (!g) return;
    for (const p of g.drops) {
      r(p.x * 48 + 4, p.y * 48 + 4, 40, 40, "#181b32");
      stamp(["★", "◇", "+"][p.type], p.x * 48 + 24, p.y * 48 + 24, "#ffda62");
    }
    g.units.forEach(vehicle);
    for (const s of g.shots) {
      let x = s.x * 48 + 24,
        y = s.y * 48 + 24;
      r(x - 6, y - 6, 12, 12, s.bad ? "#ff5243" : "#ffbb35");
      r(x - 3, y - 3, 6, 6, "white");
    }
    for (const p of particles) {
      if (p.life <= 0) continue;
      let z = 22 - p.life;
      for (let j = 0; j < 8; j++) {
        const a = p.type === 0 ? 6 : z * 1.5;
        r(
          p.x * 48 + 19 + Math.cos(j * 0.785) * a,
          p.y * 48 + 19 + Math.sin(j * 0.785) * a,
          9,
          9,
          p.type === 2
            ? "#74ffbe"
            : z < 8
              ? "#ffda73"
              : z < 14
                ? "#ff6736"
                : "#9eacb888",
        );
      }
      p.life--;
    }
    while (particles.length && particles[0].life <= 0) particles.shift();
  }
  return { draw, fx };
}
