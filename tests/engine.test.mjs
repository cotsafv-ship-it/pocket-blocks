import { test } from "node:test";
import assert from "node:assert/strict";
import { Machine } from "../src/engine.ts";
import { starter, decode, profile } from "../src/model.ts";
const game = (...chains) => ({
  ...starter(false),
  stacks: chains.map((code) => ({ x: 0, y: 0, code })),
});
const step = (m, n = 1, ...buttons) => {
  for (let i = 0; i < n; i++) m.step(new Set(buttons));
};
test("starter cartridges survive JSON serialization", () => {
  for (const demo of [true, false]) {
    const g = starter(demo);
    assert.deepEqual(decode(JSON.parse(JSON.stringify(g))), g);
  }
});
test("rejects invented commands, stacked events, bad fields and excess work", () => {
  for (const code of [
    [["eval", "alert(1)"]],
    [["tick"], ["start"]],
    [["place", "Star", 128, 50]],
    [["press", "Foo"]],
    [["tick"], ["score", 1, 1]],
    Array(profile.maxBlocks + 1).fill(["score", 1]),
  ]) {
    assert.throws(() => decode(game(code)));
  }
  assert.throws(() => decode({ ...starter(true), art: [[], []] }));
  assert.throws(() => decode({ ...starter(true), version: 2 }));
});
test("directional movement, held actions, edges and timers", () => {
  const m = new Machine(
    game(
      [["tick"], ["steer", "D-pad", 2]],
      [
        ["press", "B"],
        ["score", 4],
      ],
      [
        ["every", 3],
        ["score", 1],
      ],
      [
        ["held", "A"],
        ["score", 2],
      ],
      [["life", -1]],
    ),
  );
  step(m, 3, "Up", "Right", "A", "B");
  assert.deepEqual([m.pilot.x, m.pilot.y, m.score, m.lives], [66, 22, 11, 3]);
  step(m, 100, "Right", "Up");
  assert.equal(m.pilot.x, 120);
  assert.equal(m.pilot.y, 0);
  step(m, 100, "Down", "Left");
  assert.equal(m.pilot.x, 0);
  assert.equal(m.pilot.y, 56);
});
test("catch, score and seeded respawn are repeatable", () => {
  const play = () => {
    const m = new Machine(starter(true));
    step(m, 9, "Left");
    step(m, 27);
    return m;
  };
  const m = play();
  assert.equal(m.score, 1);
  assert.equal(m.lives, 3);
  assert.deepEqual(m, play());
});
test("three missed stars end the game and freeze all state", () => {
  const m = new Machine(starter(true));
  for (let i = 0; i < 200 && !m.over; i++) {
    m.pilot.x = m.star.x < 60 ? 120 : 0;
    step(m);
  }
  assert.equal(m.lives, 0);
  assert.equal(m.over, true);
  const f = m.frame;
  step(m, 5);
  assert.equal(m.frame, f);
});
