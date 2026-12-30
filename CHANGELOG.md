# Changes

## Phase 4 · Physics

- Added automatic, legacy and manual motion, ground and wall response, one-way surfaces, collision layers, masks, optional pixel sensors, groups and projectiles.
- Added 24 operations, eight editable behaviour templates, Rooftop Relay and Prism Rally.
- Shared pixel sampling between drawing and collision. Extended placement for custom small sprites. Preserved existing hardware programs.

## Phase 3 · Sprite studio

- Separate stable sprite IDs from draw order. Added duplicate, protected deletion, layer changes, visual selection and local variables.
- Added 1–32 pixel artwork, painting and selection tools, monochrome image import, animation and costume timelines, preview and custom hitboxes.
- Added ten operations, the editable Night Bloom example, a v2 migration, import bounds, hardware diagnostics, browser and engine tests.

## Phase 2 · Beginner editor

- Starter, Standard and Advanced views, independent XIAO filter, search, favourites and recent operations.
- Category icons, contextual help, connection and loose-stack feedback, script comments, internal clipboard, duplicate, tidy, snap and zoom reset.
- Fullscreen simulator and Ready-mode selection and dragging with a starting pose form, undo and generated startup code.
- Compatibility checks and expandable build diagnostics. Example hints travel with their cartridge.

## Phase 1 · Reliability

- Clone-aware snapshot contacts, cancellation, per-instance exits, size-aware screen limits and edge sensing.
- In-flight receiver joins, bounded runtime warnings and ordered numerical inputs.
- Independent simulator and board limits, project-wide undo history and actionable hardware locations.
- Regression fixtures, a generated compatibility matrix and documented release checks.

## Baseline

PRs 1–3 added the XIAO toolchain, nested expressions, sprite-specific workspaces and the Firefly Pass game.

## Phase 5 · Drawing and Pulse Check

Drawing adds clipped lines, shapes, stamps, text, bars, two persistent planes and timed effects. Pulse Check uses these blocks for a reaction game.

## Phase 6 · Worlds and Keylight

The grid icon opens Worlds. Paint, fill, copy, resize, edit tiles, place actors and undo. Two layers per scene share one tile palette. Camera, scene variables, checkpoints and tile physics work in the simulator.

## Phase 7 · Programming

My Blocks adds numeric and Boolean functions with A, B and C, temporary values and early returns. Tools → Manage names rewrites references, protects used names and supports undo. Added constants, for, while, list iteration, break and continue.

## Phase 8 · Visual debugging

Step one frame, run at half or quarter speed, watch the last clicked expression, view sprite and list state, show boxes, velocity and a grid, trace recent events and pause after a selected action. Tools can expand fixed-speed D-pad commands.

## Phase 9 · Learn

Sixteen offline lessons include editable examples, runtime goals, hints, challenges, block lookup, local progress, restart and resume. Two repair activities and a prediction question are included. Lantern Maze uses a north-west carving algorithm.

## Phase 10 · Sound studio

Tools → Sound studio adds a 12-row note editor with preview, tempo, 1–16 half-beat steps, rests and looping. A sequence is an editable command. Click it and reopen Sound studio to update it.

## Phase 11 · Board checks and saves

Board Check and Save Check exercise the device profile. Advanced adds one restricted input and eight save slots. The compiler reports work, pin and flash usage warnings. Serial prints step and display timing.

## Phase 12 · Local project library

Projects includes costume thumbnails, search, folders, rename, duplication, reusable templates, recoverable Trash and up to five earlier versions. A v2 IndexedDB upgrade adds history without rewriting v1 cartridges.

## Phase 13 · Optional tutor

Tools → Tutor gives fixed offline hints and optional on-device AI help. Proposals adjust a single numeric literal on eight supported commands with preview, validation and Undo. Guided lessons allow hints only.

## Scrolling world fixes

Touching edge now reports the world boundary. Checkpoints preserve the camera position, original follow target and smoothing. Removing a tracked clone releases the camera. An eight-pixel sprite at x = 160 on a 192-pixel map appears at screen x = 96 when the camera reaches its right limit.
