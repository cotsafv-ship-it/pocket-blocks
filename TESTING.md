# Verification guide

Use Node 22.18 or newer and desktop Chrome. On a clean checkout run the following commands.

```sh
npm install --no-audit --no-fund
npm test
npm run build
npm run test:browser
node tests/browser.mjs bundle
```

The first browser run opens the standalone HTML. The second serves bundled resources through a local Playwright route and uses simulated USB. The browser suite drags blocks, edits shadows, draws art, saves, reopens, exports, imports, checks every catalogue entry and exercises full-document recovery. A host C++ compiler is needed for the native replays. Review skipped tests explicitly.

Run `node tests/support.mjs > BLOCK_SUPPORT.md` after registry changes. The drift check compares the committed file to the registry.

Use the setup in XIAO.md and run `node hardware/build.mjs` and `node tests/helper.mjs` for ARM and loopback checks. These do not flash a device. Inspect measured ELF and UF2 figures in the job output. See HARDWARE.md for physical release gates.

## Regression fixtures

- tests/reliability.test.mjs covers both operand orders, simultaneous contacts, clone cancellation, tile and resize bounds, concurrent waits, coordinate evaluation, resource separation, history and diagnostics.
- tests/replay.test.mjs compares four games for 960 ticks. tests/firefly.test.mjs compares 1,860 frames and tests 50 additional seeded input schedules.
- tests/scratch.test.mjs checks migration from v1 event forms, clone inheritance, scopes, list indices and custom call limits.
- tests/browser.mjs requires real input. A successful round trip alone does not prove every interactive combination or physical timing.

## Editor gates

- tests/toolbox.test.mjs checks level membership, searches, corrupt preferences, native eligibility, bounded annotations, pose validation, restarts, generated C++ and numeric input guidance.
- The Chrome fixture uses a disposable profile. It taps two sprites, drags the first, changes speed, reloads, clears the overrides, undoes and redoes, and toggles fullscreen. It checks comments after a file export, favourites, recent operations, copy and paste, and toolbox filtering.
- A second movement build dispatches Chromium touch input to the flyout and workspace. It tests the virtual pad, tidy, reset zoom and project export. Touch emulation does not establish behaviour on a particular tablet.
- The workflow saves Starter.png and Stage.png alongside the offline build. Use them to review the stage and toolbox at a 1610 × 1050 viewport. The normal interaction viewport is 1366 × 820.
- The host replay exercises sparse pose metadata. The fifth ARM build compiles the generated pose function and a bouncing sprite. No USB device is needed for the suite.

## Sprite gates

tests/sprites.test.mjs covers migration, sparse IDs, protected references, deep copies, deletion, local state and undo. tests/animation.test.mjs checks timing, completion, 32-bit rows, draw tools, rectilinear collision bounds, bad assets, ID continuity and a complete button-only Night Bloom run. The browser constructs an animation, edits a collision rectangle, imports an image, tests the lifecycle, reloads and checks the saved v2 file. The workflow includes SpriteStudio.png. Physical display and tablet results remain unverified.

## Physics and sprite regression checks

Run `node --test tests/physics.test.mjs tests/reliability.test.mjs tests/sprites.test.mjs` for focused coverage. The small cartridges in these files exercise the following cases.

- Teleport with velocity pointing back onto the screen. Check the edge name, position and next velocity. Test stop, bounce and wrap with both moving and stationary axes.
- Place two fractional walls within a one-pixel step and swap their order. Only the nearer wall should receive a hit. A fractional ceiling should still register after the coordinate is stored as float32.
- Move a platform away with and without gravity. A swept hit may still be observed, but the actor must lose support before the next jump.
- Move a third actor or delete a clone in the first contact handler. Later handlers must see the same contacts and group membership. After dispatch, inspect live positions.
- Duplicate and remove the Star actor while wearing the built-in Star costume. A separate Star art reference must still block deletion. Compare costume reporters on named frames and clones.
- Scale an eight-pixel sprite to 50% and position its anchor at x = −1.5. Its last painted column must trigger pixel contact at x = 4 and leave x = 0 clear.
- Click a clone directly over its source on the same layer. During play the last painted actor receives the click. During placement the original remains editable.

In both Chrome runs, verify the single-actor Star costume after editing and exporting. At 513 nodes, opening Sprites must leave the invalid workspace in view. Undo, save and reload the valid 512-node project. Keep the existing Rooftop and Prism game replays as end-to-end checks.

## Physics gates

tests/physics.test.mjs covers one-pixel walls at 32 pixels per tick, relative moves, sensor crossing, grounded support on startup, one-way platforms, ceiling hits, jump gating, acceleration, friction, manual movement, screen wrap, rebound, masks, pixel sampling, clone cleanup and following. All eight behaviours expand into ordinary projects with history checks. Button-only replays win and lose both games and verify the initial state on restart.

The Chrome runs exercise a Flying template, undo and redo, the Physics palette, Rooftop Relay jump and restart, a Prism Rally paddle return, and exports. The same catalogue tests check every new operation is simulator-only. Hardware regression gates cover previously supported projects.

For additional stress testing, try eight tiled actors with many clones on the slowest classroom device. Fast moving targets and simultaneous animated transforms still need playtesting. A script teleport can cross solids intentionally.

## Phase 5 · Drawing and Pulse Check

The graphics fixtures compare edge pixels, transformed clones, layers, transparency, HUD, 64 particles and reaction timing. Browser tests open Drawing, round-trip Pulse Check, read a canvas pixel and tap A after GO.

## Phase 6 · Worlds and Keylight

Run tests/worlds.test.mjs for invalid maps, sparse ownership, one-pixel substeps, camera bounds, save and restore, cancellation, pause and both Keylight endings. Browser coverage includes authoring, Undo, Redo, export and a Keylight pickup.

## Phase 7 · Programming

tests/functions.test.mjs covers nested operators, protected deletion, recursive calls, loops, early exit and winning and losing button replays. The browser tests check name changes, undo, cartridges and scoring.

## Phase 8 · Visual debugging

tests/debug.test.mjs compares expanded movement with 1,536 simultaneous direction inputs. Chrome steps a frame, shows the overlays, expands a real block and undoes the change.

## Phase 9 · Learn

Tests check all lesson targets, 20 connected maze generations and a complete button-only escape. Chrome covers example creation, hint, search, movement, goal detection and resume.

## Phase 10 · Sound studio

Audio tests check 440 Hz, non-blocking playback, fractional beat timing, cancellation, rest length and completion. Browser checks cover cells, preview, undo and export. Verify audio quality separately on speakers.

## Phase 11 · Board checks and saves

tests/saves.test.mjs compiles the generated persistence logic against a host store, checks corruption, occupied storage, commit throttling and reboot. The board pipeline builds seven UF2 files. Follow XIAO.md separately for physical tests.

## Phase 12 · Local project library

tests/versions.test.mjs checks damaged revisions, retention, old records and metadata isolation. The browser suite tests a v1 IndexedDB upgrade, search, renaming, folders, a template remix, Trash and restore. Export important work before clearing browser data.

## Cross-project replay

The cartridge sweep plays 3,600 input samples for each example file and Star Catcher, twice, including periodic resets. It exercises undo, reimport, deterministic positions and scoring, resource bounds and native eligibility. A sample after game over can be a stopped frame. These are separate from the goal-specific winning and losing replays.

[Board verification run](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52714873129) linked Board Check at 79,872 bytes of payload and 14,412 static RAM. Save Check used 79,360 and 14,728 respectively. This does not measure the runtime heap, stack, flash endurance or display frequency.

## Phase 13 · Optional tutor

Tests cover bounds, hint-only guided work, untrusted output, absent models, data minimisation and destroyed sessions. Chrome applies an offline preview and undoes it. The bundled browser run uses a simulated provider for the optional AI path. A real installed model needs a separate check.

The post-integration tests in tests/worlds.test.mjs reproduced three failures before the fix. A sprite crossing the old screen boundary, a spawn beyond x = 128 in the second scene and a restored camera gave incorrect edge or position results. Verify all three, then use the Chromium camera fixture to save with A and inspect the restored screen coordinate with B.
