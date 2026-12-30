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
- [PR 7](https://github.com/cotsafv-ship-it/pocket-blocks/pull/7) brought Phase 4 into the sprite studio branch. It includes opt-in physics, collision filtering, platforms, projectiles and the Rooftop and Prism examples.
- [PR 8](https://github.com/cotsafv-ship-it/pocket-blocks/pull/8) covers sprite identity, collision snapshots, movement bounds and editor recovery. PR 9 adds the empty-bitmap regression. Phase 5 adds clipped pixel fixtures.

## Remaining audit findings

- Variables support project, scene, sprite and call scopes. Lists are project-wide. Numeric and Boolean reporters accept three inputs. Native command definitions still have at most one parameter.
- Picking uses rectangles. Optional pixel tests and swept automatic movement are available in the simulator. Solid response uses rectangles and sequential body updates. Heavy projects can miss events after the active-job warning.
- The v1 slots Pilot and Star remain as compatibility IDs. V2 uses independent IDs and explicit layer order.
- Default opcode tests and browser round trips leave combinations untested. Expand semantic tests with each phase. A browser result never substitutes for bench tests.

## Phase 5 · Drawing and Pulse Check

Drawing adds clipped lines, shapes, stamps, text, bars, two persistent planes and timed effects. Pulse Check uses these blocks for a reaction game. Drawing requires the simulator. Each plane uses 8,192 bytes. World drawing uses the camera origin, initially zero. The limited alphabet replaces unsupported characters with a question mark. No physical tests.

## Phase 6 · Worlds and Keylight

The grid icon opens Worlds. Paint, fill, copy, resize, edit tiles, place actors and undo. Two layers per scene share one tile palette. Camera, scene variables, checkpoints and tile physics work in the simulator. Simulator only. Up to eight 64 × 64 maps and 16 eight-pixel tile designs. Checkpoints keep one copy of tiles, scene numbers and variables, and original actor poses during this run. Clones, playback state and pending scripts are not restored.

## Phase 7 · Programming

My Blocks adds numeric and Boolean functions with A, B and C, temporary values and early returns. Tools → Manage names rewrites references, protects used names and supports undo. Added constants, for, while, list iteration, break and continue. Three-input functions and the new control blocks run in the simulator. Synchronous reporters have a separate 1,500-operation allowance per tick and a call depth of eight. Loops in action scripts can yield. Existing simple numeric commands retain their native checks.

## Phase 8 · Visual debugging

Step one frame, run at half or quarter speed, watch the last clicked expression, view sprite and list state, show boxes, velocity and a grid, trace recent events and pause after a selected action. Tools can expand fixed-speed D-pad commands. Debugging runs in the browser. The 32-event log, breakpoint and current watch are temporary. Only fixed-speed D-pad motion expands. A calculated speed may consume randomness and is explained without expansion.

## Phase 9 · Learn

Sixteen offline lessons include editable examples, runtime goals, hints, challenges, block lookup, local progress, restart and resume. Two repair activities and a prediction question are included. Lantern Maze uses a north-west carving algorithm. Lessons run locally. The final goal verifies the virtual LED, with manual guidance for a supervised hardware upload. No device is flashed and no account is needed. The checks are introductory, with one main behaviour per lesson.

## Phase 10 · Sound studio

Tools → Sound studio adds a 12-row note editor with preview, tempo, 1–16 half-beat steps, rests and looping. A sequence is an editable command. Click it and reopen Sound studio to update it. The grid, notes and beat scheduling are simulator-only. Existing native tone and frequency commands use one buzzer voice. Volume is not calibrated on a physical board.

## Phase 11 · Board checks and saves

Board Check and Save Check exercise the device profile. Advanced adds one restricted input and eight save slots. The compiler reports work, pin and flash usage warnings. Serial prints step and display timing. D9 input only, with a variant assertion. No generic pin writes. See XIAO.md for timing scope and EEPROM limits. The simulator uses project-specific keys. Hardware shares all eight slots. No physical board or write endurance tests.

## Phase 12 · Local project library

Projects includes costume thumbnails, search, folders, rename, duplication, reusable templates, recoverable Trash and up to five earlier versions. A v2 IndexedDB upgrade adds history without rewriting v1 cartridges. Templates, folder names, progress, version history and trash stay in the browser. Portable files carry the game and instructions only. A browser storage quota failure aborts the write transaction and retains the previous committed copy.

## Phase 13 · Optional tutor

Tools → Tutor gives fixed offline hints and optional on-device AI help. Proposals adjust a single numeric literal on eight supported commands with preview, validation and Undo. Guided lessons allow hints only. The tutor only changes project data after explicit confirmation. It cannot compile, flash, select ports or alter device profiles. Core features remain available with no AI.

## Integrated review

All thirteen phases have review branches. PRs 4–6 contain the foundation, with 7 and 8 merged into the sprite branch. Continue from PRs 9–18 in order. Each PR targets the preceding feature branch. The camera follow-up includes the combined implementation. Keep the full chain when reviewing. A merge into the first parent does not publish later branches.

The next release gate is a supervised bench and classroom trial. Check actual OLED latency, save endurance and power interruption, controls, battery environment, serial recovery, student touch interaction and the quality of hints on a device with a local model. Native coverage should grow through measured, replayed subsets. Start with the games teachers need on the handheld.
