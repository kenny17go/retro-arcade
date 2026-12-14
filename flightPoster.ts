export function flightPoster(c: CanvasRenderingContext2D, cover = false) {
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
  plane(cover ? 112 : 82, cover ? 218 : 187, 0.33);
  plane(368, 117, 0.27);
  plane(cover ? 310 : 254, cover ? 185 : 157, cover ? 0.93 : 1.13);
}
