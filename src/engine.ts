import {
  profile,
  type Button,
  type Game,
  type Instruction,
  event,
} from "./model.ts";
const { width, height } = profile;
const body = (visible: boolean) => ({ x: 60, y: 28, vx: 0, vy: 0, visible });
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));
/** Deterministic integer simulation. A tick receives the complete held button set. */
export class Machine {
  pilot = body(true);
  star = body(false);
  score = 0;
  lives = 3;
  over = false;
  hud = false;
  scene = "Plain";
  frame = 0;
  sound = "";
  private seed = 17;
  private previous = new Set<Button>();
  private handlers: Instruction[][];
  constructor(game: Game) {
    this.handlers = game.stacks
      .map((s) => s.code)
      .filter((c) => event(c[0][0]));
    this.dispatch("start");
    this.bounds();
  }
  private roll(n: number) {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return (this.seed >>> 8) % n;
  }
  private bounds() {
    for (const obj of [this.pilot, this.star]) {
      obj.x = clamp(obj.x, width - 8);
      obj.y = clamp(obj.y, height - 8);
    }
  }
  private dispatch(
    phase: "start" | "step" | "hit" | "miss",
    keys = new Set<Button>(),
  ) {
    for (const handler of this.handlers) {
      const head = handler[0];
      if (this.over) return;
      const match =
        phase !== "step"
          ? head[0] === phase
          : head[0] === "tick" ||
            (head[0] === "every" && this.frame % head[1] === 0) ||
            (head[0] === "held" && keys.has(head[1])) ||
            (head[0] === "press" &&
              keys.has(head[1]) &&
              !this.previous.has(head[1]));
      if (!match) continue;
      for (let index = 1; index < handler.length; index++) {
        const instruction = handler[index];
        this.execute(instruction, keys);
        if (this.over) return;
      }
    }
  }
  private execute(i: Instruction, keys: Set<Button>) {
    const target = (name: string) => (name === "Star" ? this.star : this.pilot);
    const delta = (a: Button, b: Button) =>
      Number(keys.has(a)) - Number(keys.has(b));
    switch (i[0]) {
      case "place":
        Object.assign(target(i[1]), { x: i[2], y: i[3], visible: true });
        break;
      case "move":
        target(i[1]).x += i[2];
        target(i[1]).y += i[3];
        break;
      case "drift":
        target(i[1]).vx = i[2];
        target(i[1]).vy = i[3];
        break;
      case "scatter":
        Object.assign(target(i[1]), {
          visible: true,
          x: this.roll(width - 7),
          y: i[2] === "top" ? (this.hud ? 10 : 0) : this.roll(height - 7),
        });
        break;
      case "steer":
        if (i[1] !== "↑ ↓") this.pilot.x += delta("Right", "Left") * i[2];
        if (i[1] !== "← →") this.pilot.y += delta("Down", "Up") * i[2];
        break;
      case "scene":
        this.scene = i[1];
        break;
      case "show":
        target(i[2]).visible = i[1] === "show";
        break;
      case "hud":
        this.hud = i[1] === "on";
        break;
      case "tone":
        this.sound = i[1];
        break;
      case "score":
        this.score = clamp(this.score + i[1], 999);
        break;
      case "life":
        this.lives = clamp(this.lives + i[1], 9);
        this.over = this.lives === 0;
        break;
      case "end":
        this.over = true;
    }
  }
  step(keys: Set<Button>) {
    if (this.over) return;
    this.frame++;
    this.sound = "";
    this.dispatch("step", keys);
    this.previous = new Set(keys);
    if (this.over) return;
    const p = this.pilot,
      s = this.star;
    for (const b of [p, s]) {
      b.x += b.vx;
      b.y += b.vy;
    }
    const missed = s.visible && s.y > height - 8;
    this.bounds();
    if (
      p.visible &&
      s.visible &&
      Math.abs(p.x - s.x) < 8 &&
      Math.abs(p.y - s.y) < 8
    )
      this.dispatch("hit", keys);
    else if (missed) this.dispatch("miss", keys);
    this.bounds();
  }
}
