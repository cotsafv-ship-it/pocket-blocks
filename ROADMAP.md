# Pocket Blocks development roadmap

Baseline main 9649b53 includes the offline studio, v1 cartridges, XIAO code generation, stable sprite slots, named inputs and four compiled example projects. The pre-change suite passed 29 tests. The repository had no open issues surfaced by the audit. See [development status](DEVELOPMENT_STATUS.md) for the live handoff and [block support](BLOCK_SUPPORT.md) for the operation inventory.

| Phase | Review scope | Exit check |
|---|---|---|
| 1 · Reliability | Clone contacts, event ordering, waiting, bounds, undo, validation, native limits, diagnostics | Reproduce the failures first, then replay old games and recover a full document in Chrome |
| 2 · Beginner editor | Progressive palettes, search, board filter, accessible editing, direct placement, feedback | Build movement from blank with mouse and touch, change modes and reload |
| 3 · Sprites | Stable lifecycle, local data, variable art sizes, drawing tools, frames, animations and hitboxes | Rename and remove actors safely, replay a costume change and undo a destructive edit |
| 4 · Physics | Bounded motion, swept collisions, platforms, groups and reusable behaviours | Paddle game and platformer cannot tunnel through thin obstacles |
| 5 · Graphics | Layered clipped drawing, fonts, sprites, effects and HUD | Compare pixel fixtures to a bounded framebuffer |
| 6 · Worlds | Tile painting, world coordinates, camera, scenes and checkpoints | Dungeon and multilevel cartridge with state transitions |
| 7 · Programming | Scoped data, parameters, returns, iteration and bounded scheduling | Growing trail and shooter cover lists, nested calls and messages |
| 8 · Debugger | Step, watches, overlays, traces and faithful explanations | Trace a jump, compare any expansion against original input replays |
| 9 · Learn | 16 interactive offline lessons, teacher materials and progress | Behaviour checks accept different correct solutions, including a procedural maze |
| 10 · Audio | Original effects, note grid, rests, scheduling, completion and preview | Replay a sequence against measured device limits |
| 11 · Hardware | Device test cartridge, measured performance, safe saves and verified profiles | Bench-test wiring, recovery, memory and wear policy before enabling extensions |
| 12 · Projects | Thumbnails, search, folders, trash, recovery, templates and gallery | Recover deleted versions offline and import older files |
| 13 · Optional tutor | Only after core stability. Guided hints, reviewed validated changes, no browser secrets | With tutor disconnected every lesson and local editing operation still works |

Each phase gets its own PRs. A completed feature must have editor access, persistence, safe undo where applicable, validation, tests, documentation and an explicit device status. New project fields must be optional with a tested default, or versioned with migration. Keep the board at a 30 tick target until measured.

## Review checkpoints

- [PR 4](https://github.com/cotsafv-ship-it/pocket-blocks/pull/4) covers Phase 1. The release checks passed for the first 42 tests, desktop Chrome, the standalone file, native replays and four ARM examples.
- [PR 5](https://github.com/cotsafv-ship-it/pocket-blocks/pull/5) stacks Phase 2 on Phase 1. The studio now has three filtered palettes, direct placement, script tools and clearer diagnostics. The 47-test suite and the fifth ARM fixture passed. Chromium built a movement game from blank with both mouse and emulated touch.
- [PR 6](https://github.com/cotsafv-ship-it/pocket-blocks/pull/6) covers Phase 3. The visual editor, bounded v2 assets, animation scheduler and sprite-local state are available in the simulator. Extended assets have explicit device diagnostics.
- [PR 7](https://github.com/cotsafv-ship-it/pocket-blocks/pull/7) covers Phase 4. Automatic and manual motion, collision transitions, sensors and eight editable behaviours work in the simulator. Rooftop Relay and Prism Rally have winning and losing input replays.
- Next add drawing and graphics with bounded storage and test pixel output. Bench tests and classroom trials remain open.

## Remaining audit findings

- Variables support sprite and project scopes. Lists remain project-wide. Custom blocks use a single argument and return to the caller on completion. Multi-input and reporter functions require an explicit scope design.
- Solid response uses rectangles. Pixel overlap is opt-in. Moving surfaces do not carry riders. The runtime limits job concurrency, so heavy projects can miss events after a warning.
- The v1 slots Pilot and Star remain as compatibility IDs. V2 uses independent IDs and explicit layer order.
- Default opcode tests and browser round trips leave combinations untested. Expand semantic tests with each phase. A browser result never substitutes for bench tests.
