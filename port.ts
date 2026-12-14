// hec9527 MIT 2022, see public/MIT.txt
type IEntityRect = number[];
export function isEntityCollision(
  rect1: IEntityRect,
  rect2: IEntityRect,
): boolean {
  const [x1, y1, w1, h1] = rect1;
  const [x2, y2, w2, h2] = rect2;

  const dx = x1 - x2;
  const dy = y1 - y2;

  return -w1 < dx && dx < w2 && -h1 < dy && dy < h2;
}

/** 获取指定范围类的随机数 [min, max] */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
export default class Ticker {
  private finished = false;
  private tick = 0;
  private tickOut: number;
  private callback?: () => void;

  constructor(tickOut: number, callback?: () => void) {
    this.tickOut = tickOut;
    this.callback = callback;
  }

  public update(): void {
    if (this.finished) return;

    if (++this.tick >= this.tickOut) {
      this.callback?.();
      this.finished = true;
    }
  }

  public isFinished(): boolean {
    return this.finished;
  }
}
// EntityMoveable.turnDirection and getNextFrameRect adapted to cell centres.
export function advance(
  x: number,
  y: number,
  d: number,
  speed: number,
  turn: boolean,
) {
  if (turn) {
    if (d % 2) y = Math.round(y);
    else x = Math.round(x);
  }
  if (d === 0) y -= speed;
  if (d === 1) x += speed;
  if (d === 2) y += speed;
  if (d === 3) x -= speed;
  return { x, y };
}
// EnemyController.getRandomDirection
export function choose(prefer: number, bias = 0.3) {
  if (Math.random() < bias) return prefer;
  return Math.floor(Math.random() * 4);
}
