# Development status

Base main 9649b53 includes PRs 1–3. No open issues surfaced in the GitHub audit. All 29 baseline tests passed.

## Phase 1 · Contacts and scheduling

Six reproduced failures now pass. Collision events snapshot original sprites and clones, run once per participant, and respect simultaneous contact even if an earlier script moves or deletes a sprite. Resized bounds, tiled sensors, in-flight message waits, cancelled prompts and coordinate evaluation have regression coverage. 37 local tests passed including host C++ replays. No physical board tests.

Next milestone covers document budgets, native diagnostics and project integrity. Continue with a separate editor PR after the reliability gates.

## Phase 1 · Project integrity and native budgets

41 local tests passed. Browser validation accepts 512 nodes with a 12-level expression bound and the compiler independently enforces expanded work. History snapshots preserve dispatch order, art and declarations across sprite switches. Added warnings, shared upload and import size cap, precise unsupported input locations and deterministic C++ operand ordering.

Next check the full document browser test, ARM build, matrix and documentation. Browser and board verification for this milestone is pending. No physical hardware was used.

## Phase 1 · Release checks and matrix

[CI run 52597958510](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52597958510) passed clean installation, 41 tests, strict build, both Chrome runs, full-document recovery, four ARM builds and loopback UF2 validation. Firefly Pass uses 80,128 bytes of firmware payload and 14,588 bytes of static RAM. No board was flashed. Physical timing and classroom tests remain open.

The matrix drift test and expanded native replay now pass locally (42 tests). CI repeats on this commit. See ROADMAP.md for deferred scope. Start Phase 2 in a separate PR based on feature/engine-reliability. Keep the same baseline games and browser checks.

## Phase 2 · Toolbox and workspace

45 tests pass locally, including toolbox coverage, preferences, filtering and comments. Starter offers 35 operations. Search, XIAO filter, favourites, recent blocks, script tools and snap preferences use the existing registry and do not rewrite scripts on mode changes. New browser checks and strict package build pending CI.

Next implement direct stage editing and test the tool actions in Chromium. This branch stacks on PR #4.

## Phase 2 · Direct placement

Added pointer selection and dragging in Ready, a starting pose inspector, script-value reset, fullscreen and matching generated C++ startup. Validated optional fields preserve the v1 default. Local 46-test suite including the updated host replay passed. Fixed a Blockly SVG typing error detected by the first strict build. Added Chrome interaction tests for touch, drag, history, filters, comments and script tools. Browser verification and ARM build pending on this revision.

## Phase 2 · Editor verification

[Run 52599792329](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52599792329) passed 46 tests, the strict build, bundled and standalone Chrome checks including touch selection, drag, pose, reset and script tools, four ARM examples and loopback checks. The Firefly Pass build used 80,128 bytes of flash payload and 14,588 bytes of static RAM.

This revision adds a fifth ARM fixture using pose edits, input guidance, block contrast, teacher-friendly errors, an independent touch build from blank and comment persistence checks. Moved game-specific hints into example project data. 47 local tests passed. Verify CI and review screenshots before handoff. Physical device and classroom checks remain open.
