import { profile, type Game } from "./model.ts";
import type { Machine } from "./engine.ts";
const digits = [
  "75557",
  "26227",
  "71747",
  "71717",
  "55711",
  "74717",
  "74757",
  "71111",
  "75757",
  "75717",
];
const letters: Record<string, string> = {
  G: "74657",
  A: "25755",
  M: "57755",
  E: "74647",
  O: "75557",
  V: "55552",
  R: "65655",
};
const sky = "#c2fadd",
  ink = "#182641";
/** Render using just two colours, whole pixels and the profile resolution. */
export function draw(
  ctx: CanvasRenderingContext2D,
  m: Machine,
  art: Game["art"],
) {
  const box = (x: number, y: number, w = 1, h = 1) => ctx.fillRect(x, y, w, h);
  const bits = (
    x: number,
    y: number,
    rows: readonly number[],
    width = 8,
    scale = 1,
  ) =>
    rows.forEach((row, j) => {
      for (let i = 0; i < width; i++)
        if (row & (1 << (width - 1 - i)))
          box(x + i * scale, y + j * scale, scale, scale);
    });
  const text = (x: number, y: number, s: string, size = 1) =>
    [...s].forEach((c, i) =>
      bits(
        x + i * 4 * size,
        y,
        [...(letters[c] ?? digits[+c] ?? "")].map(Number),
        3,
        size,
      ),
    );
  ctx.fillStyle = sky;
  box(0, 0, profile.width, profile.height);
  ctx.fillStyle = ink;
  if (m.scene === "Orbit") {
    for (let i = 0; i < 32; i++)
      box(
        (i * 47 + 11) % 127,
        11 + ((i * i * 7 + Math.floor(m.frame / 10)) % 51),
      );
    for (const [x, y] of [
      [16, 28],
      [82, 16],
      [114, 45],
      [49, 44],
      [75, 34],
    ])
      bits(x, y, [2, 7, 2], 3);
    bits(94, 20, [62, 193, 256, 512, 512, 1024, 1025, 515, 518, 268, 248], 11);
    for (let i = 0; i < 18; i++) box(90 + i, 29 - (i >> 1), 1, 2);
  }
  if (m.scene !== "Plain") {
    for (let x = 0; x < 128; x++) {
      const h = Math.max(
        0,
        17 - Math.abs(x - 7),
        10 - Math.abs(x - 22),
        14 - Math.abs(x - 119),
        7 - Math.abs(x - 106),
      );
      if (h) {
        box(x, 64 - h, 1, h);
        ctx.fillStyle = sky;
        if (x % 2 === 0) box(x, 66 - h);
        ctx.fillStyle = ink;
      }
    }
  }
  if (m.hud) {
    bits(2, 1, [16, 16, 124, 56, 56, 68]);
    text(11, 2, String(m.score).padStart(3, "0"));
    for (let i = 0; i < m.lives; i++)
      bits(120 - 8 * i, 2, [54, 127, 127, 62, 28, 8], 7);
  }
  if (m.star.visible) bits(m.star.x, m.star.y, art[1]);
  if (m.pilot.visible) bits(m.pilot.x, m.pilot.y, art[0]);
  if (m.over) {
    box(22, 21, 84, 22);
    ctx.fillStyle = sky;
    text(29, 27, "GAME OVER", 2);
  }
}
