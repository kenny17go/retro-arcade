import { Game, sector, pos, type Tank, type Point } from "./engine.ts";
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
    particles.push({
      x: p.x,
      y: p.y,
      life: type === 0 ? 5 : type === 6 ? 32 : type === 4 ? 11 : 22,
      type,
    });
  }
  const ground = ["#344340", "#75503c", "#506e83", "#252941", "#4a3439"];
  const foliage = [
    ["#a2c568", "#68a657", "#42834e", "#286142"],
    ["#f2c963", "#b19a40", "#8a7633", "#605422"],
    ["#e4fcff", "#a3d9dc", "#56949b", "#286274"],
    ["#81ead9", "#39a998", "#236565", "#153f53"],
    ["#ffba52", "#dc7330", "#a33d2b", "#6e3036"],
  ];
  const rivers = ["#145b91", "#145b91", "#145b91", "#145b91", "#145b91"];
  const wave = ["#78d4ff", "#78d4ff", "#78d4ff", "#78d4ff", "#78d4ff"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function vehicle(u: Tank, frozen: boolean) {
    const f = u.boss
      ? ["#8fea96", "#ff9946", "#a7ecff", "#c69aff", "#ff443c"][u.boss - 1]
      : u.id === 0
        ? "#ffbf39"
        : u.id === 1
          ? "#39dbed"
          : ["#ef6154", "#ff9161", "#bb89ef", "#f44883"][u.kind];
    c.save();
    c.translate(Math.round(u.x * 48) + 24, Math.round(u.y * 48) + 24);
    c.rotate((u.d * Math.PI) / 2);
    if (u.boss) {
      if (u.intro) {
        const size = 32 + (u.intro % 25);
        c.strokeStyle = f;
        c.lineWidth = 3;
        c.strokeRect(-size, -size, size * 2, size * 2);
      }
      c.scale(1.28, 1.28);
      for (const side of [-1, 1]) {
        r(side * 21 - 5, -20, 10, 40, "#101426");
        r(side * 21 - 3, -18, 6, 36, f);
        for (let n = 0; n < u.boss; n++)
          r(side * 21 - 3, 13 - n * 6, 6, 3, "#351c38");
        if (u.boss === 1 || u.boss === 5) r(side * 10 - 3, -28, 6, 21, f);
        if (u.boss === 4) r(side * 23 - 7, -4, 14, 8, f);
        if (u.boss === 2) r(side * 20 - 3, 18, 6, 8, "#ffc65d");
      }
    }
    if (u.shield > 0) {
      c.fillStyle = "#29cdff38";
      c.beginPath();
      c.arc(0, 0, 27, 0, 7);
      c.fill();
      c.setLineDash([10, 4]);
      c.lineDashOffset = -u.shield;
      c.strokeStyle = "#8ff7ff";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 26, 0, 7);
      c.stroke();
    }
    c.scale(u.boss ? 1.15 : 1.32, u.boss ? 1.15 : 1.32);
    r(-19, -17, 38, 38, "#0b1220");
    for (const x of [-18, 10])
      for (let j = -17 + Math.floor(u.tread); j < 18; j += 6) {
        r(x, j, 8, 4, "#596372");
        r(x, j, 7, 2, "#93a2aa");
      }
    r(-12, -17, 24, 33, f);
    r(-12, 10, 24, 6, "#0006");
    r(-11, -14, 2, 22, "#ffffff40");
    r(9, -14, 2, 22, "#0005");
    r(-9, -12, 18, 22, "#20222c");
    r(-5, -25 + u.recoil, 10, 21, "#131b26");
    r(-3, -24 + u.recoil, 6, 17, f);
    r(-8, -8, 16, 15, f);
    r(-7, -8, 13, 3, "#fff9");
    r(-4, -3, 8, 7, "#333947");
    r(-10, -16, 5, 3, "white");
    r(5, -16, 5, 3, "white");
    if (u.kind === 2 || u.star >= 2)
      for (let x of [-15, 11]) r(x, -14, 4, 24, f);
    if (u.flash > 0) r(-18, -17, 36, 36, u.id < 0 ? "#ffffffcd" : "#ff3128cb");
    c.restore();
    if (u.elite) {
      const x = u.x * 48 + 24,
        y = u.y * 48 + 24;
      for (const i of [-1, 1]) {
        r(x + i * 21 - 2, y - 19, 4, 36, "#ffcc3e");
        r(x + i * 17 - 4, y - 19, 8, 4, "#fff5a0");
      }
      r(x - 6, y - 6, 12, 12, "#48212d");
      r(x - 3, y - 3, 6, 6, "#ffe667");
      for (let j = 0; j < u.hp; j++)
        r(x - u.hp * 4 + j * 8, y + 16, 7, 5, "#ffdf69");
    }
    if (u.boss) {
      const x = Math.max(32, Math.min(976, u.x * 48 + 24)),
        y = u.y * 48 + 24;
      const by = y < 45 ? y + 33 : y - 42;
      r(x - 32, by, 64, 9, "#11131e");
      r(x - 30, by + 2, (60 * u.hp) / u.maxHp, 5, "#ff5252");
    }
    if (frozen) {
      r(u.x * 48 + 2, u.y * 48 + 2, 44, 44, "#88eeff88");
      stamp("❄", u.x * 48 + 24, u.y * 48 + 24, "#ffffff");
    }
    if (!u.boss && !u.elite && u.id < 0 && u.kind >= 2) {
      for (let j = 0; j < (u.kind === 2 ? 3 : 2); j++)
        r(
          u.x * 48 + 9 + j * 11,
          u.y * 48 + 41,
          9,
          5,
          j < u.hp ? "#fff3ad" : "#332a39",
        );
    }
  }
  function draw(m: number[], g?: Game) {
    const zone = sector(g?.level || 1);
    const tick = reduced.matches ? 0 : g?.time || 0;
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
          ground[zone],
          "#303136",
          "#465164",
          rivers[zone],
          "#1b473c",
          "#d5edf3",
          "#192d42",
        ][t],
      );
      for (let k = 0; k < 7; k++)
        r((i * 13 + k * 31) % 42, (i * 7 + k * 13) % 44, 5, 3, "#0002");
      if (t === 0 && zone === 1 && i % 3 === 0)
        for (let k = 0; k < 4; k++)
          r(4 + k * 6, 12 + k * 4, 15, 2, "#ecc6932e");
      if (t === 0 && zone === 2 && i % 3 === 1) {
        r(0, 0, 48, 4, "#bce6ff30");
        r(0, 4, 24, 3, "#bce6ff22");
      }
      if (t === 0 && zone === 3) {
        r(0, 0, 48, 2, "#191f32");
        r(0, 0, 2, 48, "#191f32");
        if (i % 4 === 2) r(4, 3, 17, 2, "#46edff60");
      }
      if (t === 0 && zone === 4 && i % 4 === 1)
        for (let j = 0; j < 6; j++)
          r(7 + j * 5, 20 + (j % 3) * 4, 6, 3, "#fa673444");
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
      if (t === 3) {
        r(0, 0, 48, 3, "#8ec5df");
        r(0, 45, 48, 3, "#8ec5df");
        r(0, 3, 3, 42, "#438eb8");
        r(45, 3, 3, 42, "#438eb8");
      }
      if (t === 3)
        for (let j = 0; j < 4; j++)
          r(
            (j * 17 + i * 9 + Math.floor((g?.time || 0) / 9)) % 31,
            6 + j * 11,
            16,
            3,
            wave[zone],
          );
      if (t === 5) {
        r(0, 0, 48, 2, "#f8ffff");
        for (let j = 0; j < 6; j++) {
          r(5 + j * 5, 29 - j * 4, 8, 3, "#ffffff");
          r(18 + j * 4, 43 - j * 4, 5, 2, "#a1cbd9");
        }
        r(10, 9, 2, 10, "#83b8cc");
        r(6, 13, 10, 2, "#83b8cc");
      }
      if (t === 4)
        for (let a of [11, 34])
          for (let b of [2, 22])
            for (let j = 0; j < 4; j++)
              r(a - 4 - j * 2, b + j * 5, 8 + j * 4, 6, foliage[zone][j]);
      if (t === 6) {
        r(2, 2, 44, 44, "#eea63e");
        r(5, 5, 38, 38, "#203444");
        stamp("◆", 24, 24, "#ffd767");
      }
      c.restore();
    }
    if (!g) return;
    if (zone > 0)
      for (let j = 0; j < 36; j++) {
        const x = (j * 193 + tick * (zone === 1 ? 2 : 0.23)) % 1008;
        const y = (j * 71 + tick * [0, 0.1, 0.58, 3, 719.4][zone]) % 720;
        r(
          x,
          y,
          zone === 1 ? 12 : 3,
          zone === 3 ? 14 : 3,
          ["", "#ffd78e45", "#eefaffaa", "#80b4ff44", "#ff913bb5"][zone],
        );
      }
    for (const p of g.drops) {
      r(p.x * 48 + 4, p.y * 48 + 4, 40, 40, "#181b32");
      const ink = ["#ffda62", "#63cfff", "#7df899", "#afeaff", "#ff975d"][
        p.type
      ];
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.strokeRect(p.x * 48 + 5, p.y * 48 + 5, 38, 38);
      stamp(
        ["★", "◇", "+", "❄", "»"][p.type],
        p.x * 48 + 24,
        p.y * 48 + 24 + Math.sin(tick / 10) * 2,
        ink,
      );
    }
    g.units.forEach((u) => vehicle(u, u.id < 0 && g.frozen > 0));
    for (const s of g.shots) {
      let x = s.x * 48 + 24,
        y = s.y * 48 + 24;
      r(x - 10, y - 10, 20, 20, s.bad ? "#ff4a4a40" : "#ffcc3240");
      r(x - 7, y - 7, 14, 14, s.bad ? "#ff5243" : "#ffbb35");
      r(x - 3, y - 3, 6, 6, "white");
    }
    for (const p of particles) {
      if (p.life <= 0) continue;
      const k = p.type,
        x = p.x * 48 + 24,
        y = p.y * 48 + 24;
      const z = (k === 0 ? 5 : k === 6 ? 32 : k === 4 ? 11 : 22) - p.life--;
      c.save();
      if (k === 5 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        c.fillStyle = "rgba(255,40,20," + (0.16 * p.life) / 22 + ")";
        c.fillRect(0, 0, 1008, 720);
      }
      if (k === 6 || k === 0) {
        const radius = k === 6 ? Math.min(31, 11 + z * 3) : 9 - z;
        if (z < 13)
          for (let j = 0; j < 3; j++) {
            const size = radius * (1 - j * 0.27);
            r(
              x - size,
              y - size * 0.65,
              2 * size,
              size * 1.3,
              ["#e94b22", "#ffb92e", "#fff6cd"][j],
            );
            r(
              x - size * 0.65,
              y - size,
              size * 1.3,
              2 * size,
              ["#e94b22", "#ffb92e", "#fff6cd"][j],
            );
          }
      }
      c.globalAlpha = Math.min(1, p.life / 8);
      for (let j = 0; j < (k === 6 ? 16 : 8); j++) {
        const a = j * 2.4,
          dist =
            (4 + z * (k === 6 ? 2.2 : k === 4 ? 2.6 : 1.35)) *
            (1 - (j % 3) * 0.12);
        const smoke = k === 6 && z > 12,
          size = smoke ? 14 : k === 4 ? 5 : 7;
        r(
          x + Math.cos(a) * dist - size / 2,
          y + Math.sin(a) * dist - size / 2 - (smoke ? z * 0.65 : 0),
          size,
          size,
          smoke
            ? "#99a6af8a"
            : k === 8
              ? "#69dfff"
              : k === 4
                ? j % 2
                  ? "#fff"
                  : "#6be7ff"
                : k === 2
                  ? "#74ffbe"
                  : z < 6
                    ? "#fff4af"
                    : z < 13
                      ? "#ff8235"
                      : "#967667",
        );
      }
      c.restore();
    }
    while (particles.length && particles[0].life <= 0) particles.shift();
    if (g.combo > 1 && g.time <= g.until && !g.result) {
      r(416, 10, 176, 40, "#0a1425df");
      stamp("連擊 ×" + g.combo, 504, 29, "#ffd769");
      r(416, 49, (176 * (g.until - g.time)) / 360, 4, "#ff9747");
    }
  }
  return {
    draw,
    fx,
    clear: () => {
      particles.length = 0;
    },
  };
}
