/** Phase 1 cartridge format. Every operation has fixed arity and bounded fields. */
export const profile = {
  id: "mono128",
  width: 128,
  height: 64,
  hz: 30,
  ram: 264 * 1024,
  flash: 2 * 1024 * 1024,
  maxBlocks: 96,
} as const;
export const buttons = [
  "Left",
  "Right",
  "Up",
  "Down",
  "A",
  "B",
  "Menu",
] as const;
export type Button = (typeof buttons)[number];
export const colors = {
  Events: "#ed8c16",
  Motion: "#4276ed",
  Looks: "#9253da",
  Game: "#039c80",
  Sound: "#d64988",
};
type Field = readonly string[] | { min: number; max: number; value: number };
type Spec = {
  group: keyof typeof colors;
  label: string;
  fields: readonly Field[];
};
const num = (value: number, min = -128, max = 128) => ({ min, max, value });
const targets = ["Pilot", "Star"] as const;
export const specs = {
  start: { group: "Events", label: "when game starts", fields: [] },
  tick: { group: "Events", label: "every frame", fields: [] },
  held: { group: "Events", label: "while %1 held", fields: [buttons] },
  press: { group: "Events", label: "when %1 pressed", fields: [buttons] },
  hit: { group: "Events", label: "when Pilot touches Star", fields: [] },
  miss: { group: "Events", label: "when Star falls out", fields: [] },
  every: {
    group: "Events",
    label: "every %1 frames",
    fields: [num(30, 1, 900)],
  },
  steer: {
    group: "Motion",
    label: "move Pilot %1 speed %2",
    fields: [["D-pad", "← →", "↑ ↓"], num(2, 1, 8)],
  },
  place: {
    group: "Motion",
    label: "put %1 at x %2 y %3",
    fields: [targets, num(60, 0, 120), num(28, 0, 56)],
  },
  move: {
    group: "Motion",
    label: "move %1 by x %2 y %3",
    fields: [targets, num(1), num(0)],
  },
  drift: {
    group: "Motion",
    label: "velocity of %1 x %2 y %3",
    fields: [targets, num(0, -8, 8), num(1, -8, 8)],
  },
  scatter: {
    group: "Motion",
    label: "send %1 to %2",
    fields: [targets, ["anywhere", "top"]],
  },
  scene: {
    group: "Looks",
    label: "background %1",
    fields: [["Orbit", "Plain", "Hills"]],
  },
  show: { group: "Looks", label: "%1 %2", fields: [["show", "hide"], targets] },
  score: { group: "Game", label: "change score by %1", fields: [num(1)] },
  life: {
    group: "Game",
    label: "change lives by %1",
    fields: [num(-1, -9, 9)],
  },
  hud: { group: "Game", label: "score and lives %1", fields: [["on", "off"]] },
  end: { group: "Game", label: "end game", fields: [] },
  tone: {
    group: "Sound",
    label: "play %1",
    fields: [["chirp", "bloop", "ping"]],
  },
} as const satisfies Record<string, Spec>;
export type Op = keyof typeof specs;
type Value<T> = T extends readonly string[] ? T[number] : number;
type Params<T> = { -readonly [K in keyof T]: Value<T[K]> };
export type Instruction = {
  [K in Op]: [K, ...Params<(typeof specs)[K]["fields"]>];
}[Op];
export type Stack = { x: number; y: number; code: Instruction[] };
export type Game = {
  version: 1;
  profile: "mono128";
  art: [number[], number[]];
  stacks: Stack[];
};
export type Project = Game & { id: string; name: string; updated: number };
export const event = (op: Op) => specs[op].group === "Events";
export const artLibrary = {
  Ship: [24, 24, 60, 60, 126, 219, 153, 36],
  Star: [24, 24, 255, 126, 60, 126, 102, 66],
  Cat: [129, 195, 255, 255, 165, 255, 102, 60],
  Bot: [24, 126, 255, 165, 255, 126, 90, 195],
  Gem: [60, 126, 219, 255, 126, 60, 24, 0],
  Bug: [66, 36, 126, 219, 255, 90, 165, 66],
};
export function starter(demo: boolean): Game {
  const stacks: Stack[] = demo
    ? [
        {
          x: 42,
          y: 40,
          code: [
            ["start"],
            ["scene", "Orbit"],
            ["place", "Pilot", 60, 54],
            ["place", "Star", 34, 12],
            ["drift", "Star", 0, 1],
            ["hud", "on"],
          ],
        },
        { x: 42, y: 434, code: [["tick"], ["steer", "← →", 3]] },
        {
          x: 42,
          y: 603,
          code: [
            ["hit"],
            ["score", 1],
            ["scatter", "Star", "top"],
            ["tone", "ping"],
          ],
        },
        {
          x: 454,
          y: 40,
          code: [["miss"], ["life", -1], ["scatter", "Star", "top"]],
        },
        {
          x: 454,
          y: 300,
          code: [
            ["press", "A"],
            ["move", "Pilot", -10, 0],
          ],
        },
        {
          x: 454,
          y: 478,
          code: [
            ["press", "B"],
            ["move", "Pilot", 10, 0],
          ],
        },
      ]
    : [
        { x: 42, y: 40, code: [["start"], ["place", "Pilot", 60, 28]] },
        { x: 42, y: 210, code: [["tick"]] },
      ];
  return {
    version: 1,
    profile: "mono128",
    art: [[...artLibrary.Ship], [...artLibrary.Star]],
    stacks,
  };
}
function valid(instruction: unknown): instruction is Instruction {
  if (
    !Array.isArray(instruction) ||
    typeof instruction[0] !== "string" ||
    !Object.hasOwn(specs, instruction[0])
  )
    return false;
  const args: readonly Field[] = specs[instruction[0] as Op].fields;
  return (
    instruction.length === args.length + 1 &&
    args.every((f, i) => {
      const v = instruction[i + 1];
      return "min" in f
        ? Number.isInteger(v) && v >= f.min && v <= f.max
        : f.includes(v);
    })
  );
}
/** Reject unknown opcodes and strip all non-cartridge fields at the trust boundary. */
export function decode(input: unknown): Game {
  const fail = (): never => {
    throw Error("Invalid or unsupported Pocket Blocks project");
  };
  if (!input || typeof input !== "object") return fail();
  const { profile: id, version, art, stacks } = input as Partial<Game>;
  if (
    id !== profile.id ||
    version !== 1 ||
    !Array.isArray(art) ||
    art.length !== 2 ||
    !art.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 8 &&
        row.every((n) => Number.isInteger(n) && n >= 0 && n <= 255),
    ) ||
    !Array.isArray(stacks)
  )
    return fail();
  let count = 0;
  return {
    profile: id,
    version,
    art,
    stacks: stacks.map((stack) => {
      if (!stack) return fail();
      const { x, y, code } = stack;
      if (
        ![x, y].every((v) => Number.isFinite(v) && Math.abs(v) <= 100000) ||
        !Array.isArray(code) ||
        !code.length ||
        (count += code.length) > profile.maxBlocks ||
        !code.every((line, i) => valid(line) && (i === 0 || !event(line[0])))
      )
        return fail();
      return { x, y, code };
    }),
  };
}
