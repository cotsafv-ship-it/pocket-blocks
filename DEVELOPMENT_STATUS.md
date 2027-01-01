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

## Phase 2 · Review handoff

[Run 52600408594](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52600408594) passed a clean install, 47 tests, strict TypeScript, Vite, standalone HTML, both desktop Chrome runs, host C++ replays, five RP2040 builds and the local UF2 helper. The independent movement builds worked with mouse and emulated touch. Stage.png is a screenshot from that run. The 167 catalogue round trips include one import-only comparison. The XIAO compiler accepts 90 native defaults. All measurements and limitations are in HARDWARE.md.

This handoff adds the first toolbox level for every operation to the generated matrix. The 47 tests passed locally after regeneration. Check CI again before merge. No device was flashed. Physical controls, display timing, physical touchscreens, screen reader support and classroom use remain unverified.

Review PR 4 first, then PR 5. The latter targets feature/engine-reliability. Preserve its commits when merging or rebase the second PR onto main. Continue with the first sprite lifecycle and reference migration PR from ROADMAP.md after the editor review. No optional tutor work has begun.

## Phase 3 · Sprite lifecycle

The baseline was PR 5 at b3461e2, with 47 passing tests. V1 imports stay compatible. Sprite lifecycle edits introduce v2 identities and separate front-to-back order. Duplicate, reorder and protected deletion, thumbnails, sprite-local variables and clone isolation now have targeted tests. The local suite passed 50 tests, including host C++ replays. No hardware was flashed.

Next implement per-sprite variable artwork, frame timing, custom collision boxes and browser checks. Review this branch on top of feature/beginner-studio.

## Phase 3 · Art and animation

54 tests passed locally. Added 1–32 px rectangular art, drawing tools, local bitmap import, bounded named frames and animations, synchronized preview timing, animation actions and reporters, completion events, scaled hitboxes and v2 import checks. The earlier lifecycle commit passed both Chrome runs and all five ARM fixtures in run 52602770282. Added a real editor test for the new workflow. Extended sheets, custom boxes and animation blocks are explicitly simulator-only. Verify browser results and screenshots before review.

## Phase 3 · Review handoff

[Run 52603835469](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52603835469) passed 54 tests, strict build, five ARM checks and desktop Chrome in both delivery modes. It verified sprite creation and duplication, protected history, drawing, hitbox, animation, local declarations, reload, export and import. The reviewed screenshot is in docs/SpriteStudio.png.

This revision adds a playable example, a 55th local test, actual PNG import and animated scoring in Chrome, and a sparse v2 board fixture. Await the PR checks for the final revision. No physical board tests. Continue with Phase 4 in a separate branch on top of #6. Preserve legacy motion and keep simulator-only physics explicit.

## Phase 4 · Motion and contacts

PR 6 at 67dfe35 passed [CI](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52604442058) including 55 tests, Chrome, PNG import, Night Bloom, 177 catalogue round trips and five ARM builds. This branch builds on that commit.

Added simulator-only physics, layers and masks, shared rendered pixel sampling, per-instance movement, ground and wall response, group sensors, launch, follow and entry/exit events. Sixty local tests passed. A one-pixel wall regression caught a resting reporter discrepancy and now passes. Next add editable behaviours, validate two original games and verify Chrome and hardware rejection. No physical board testing.

## Phase 4 · Playable validation

[Run 52605153627](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52605153627) passed 60 tests and both browser and board jobs. Added eight optional script templates, a scrolling jumping challenge and a paddle game. Fixed placement for artwork shorter than eight pixels and swept relative block movement. Startup surfaces now support immediate jumps. All 65 local tests passed, including victory and defeat from button replays. New browser interactions cover adding a behaviour, undo/redo, both cartridges and replay. Check CI before final review.

## Phase 4 review and handoff

[PR 8](https://github.com/cotsafv-ship-it/pocket-blocks/pull/8) reviews the 13 commits between main at `9649b53` and the sprite studio at `3b8699d`, including the Phase 4 merge. It targets the sprite studio branch so the earlier changes remain in their own reviews. Check the current PR bases before continuing.

- [The regression run](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52681481190) kept the original 65 tests green and reproduced ten failures on the unchanged application.
- [The first fix run](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52681709686) passed all 75 tests. Fixed library costume identity, costume reporters, scaled random placement, clone picking, contact snapshots, stage exits and resting contact precision.
- [The follow-up run](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52681969610) passed 78 tests without skips, both Chrome delivery modes, all 201 catalogue round trips, five ARM builds and the helper checks. Added nearest-wall resolution, moving-platform coverage with gravity, zero-speed edge handling and protection for rejected edits before opening Sprites.
- The final geometry change aligns pixel sensing for fractional anchors with rendered columns. See the [PR checks](https://github.com/cotsafv-ship-it/pocket-blocks/pull/8/checks) for the complete 79-test revision. [AGENTS.md](AGENTS.md) contains the workflow, constraints and follow-up instructions.

Next write the Phase 5 clipping and layer fixtures before expanding drawing support. Hardware behavior, frame-time margins and classroom trials still need measurement. No physical device was flashed.

## Phase 4 · Review handoff

[Run 52605886046](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52605886046) passed desktop and offline browser tests, 201 block round trips, native checks and five ARM builds. See docs/Physics.png. An additional local regression covers blank enlarged clones, which now skip unnecessary pixel scans. 66 tests pass locally. Moving solids do not carry riders, solid resolution uses boxes, and physical testing remains open. Continue with a separate graphics PR.

With the classroom changes from PR 8 integrated, 80 local tests pass without skips. The review follow-up targets the current sprite branch and keeps the fractional-anchor and nearest-wall fixes. Any feature branch can now serve as a PR base for the two existing checks.

## Phase 5 · Drawing

84 local tests passed, zero skips. The new screen fixtures cover both planes and the resolution limits. Pulse Check is editable through New. This revision uses the sprite and classroom fixes with the blank bitmap guard. CI covers both browser packages, native defaults and ARM fixtures. Drawing is flagged as simulator only. Next add worlds, scenes and camera controls.

## Phase 6 · Worlds

Phase 5 passed [both checks](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52711547446). 88 local tests now pass, including both endings of Keylight. Optional validated maps on v2 projects leave v1 untouched. See TESTING.md and the PR for browser checks. This feature requires the simulator. Next extend procedures and scoped variables.

## Phase 7 · Programming

[Phase 6 checks](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52712442522) passed both Chrome packages, board builds and 88 tests. 93 local tests now pass. A missed drone originally failed to end play when touching the player. The cartridge now uses the unconditional exit event and a replay covers it. Reporter procedures are bounded and simulator-only. Next focus on debugging.

## Phase 8 · Debugging

[Phase 7 checks](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52713013397) passed both browser sessions and the board job. 94 tests passed locally including 1,536 movement comparisons. Trace, breakpoint and watch controls are browser-only. Next add offline lesson activities.

## Phase 9 · Learn

[Phase 8 checks](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52713440111) passed. 96 tests pass locally, including maze connectivity and play. Progress links to local project copies. Lesson 16 does not infer a physical upload from a simulated LED. Next add a bounded visual sound sequencer.

## Phase 10 · Sound studio

98 tests passed locally. A new pitch fixture caught a reversed clamp on 440 Hz playback, now corrected. The browser suite checks creation and undo. Phase 9 checks are tracked in [run 52713938258](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52713938258). Next extend the hardware workflow.

## Phase 11 · Device tools

[Phase 10 checks](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52714249699) passed. 101 local tests passed with a compiled mock-store regression. The board job now includes Board Check and Save Check. Await the ARM result and measure real hardware before deployment. No firmware was uploaded. Next implement offline project recovery.

## Phase 12 · Projects

103 local tests passed. v1 IndexedDB storage upgrades to v2 with an additional history store. Templates are protected from autosave and recovery opens copies. The browser release gate covers upgrade, folders, deletion and template reuse. Check [Phase 11](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52714873129) for board metrics. No physical upload was attempted. Only consider the optional tutor after the core checks pass.

## Phase 12 · Core release checkpoint

[Run 52715248504](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52715248504) passed all 103 tests, the standalone and bundled browser sessions, native replays, seven ARM builds and helper checks. Chrome exercised folders, version history, trash, recovery, template remix and a v1 IndexedDB migration. See Projects.png in the artifact. The new 104th local test also replays 3,600 samples per example against a freshly imported copy. Studio regressions are green through Phase 12. Proceed with the isolated optional tutor and keep all existing workflows available offline. Physical and classroom trials remain open.

## Phase 13 · Optional tutor

Core studio checks were green through Phase 12 before implementation. 107 local tests passed. Tools → Tutor includes offline hints, optional local model guidance and undoable single-number previews. No requests to an external model or browser credentials. A simulated provider covers the integration. Real model availability, classroom trials, hardware upload, display timing and flash endurance remain unverified. Inspect the PR head checks and retain the offline fallback.

## Combined review · Scrolling-world regression

[The tutor head](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52716062928) passed 107 tests, standalone and bundled Chrome, the helper and seven ARM builds. A separate audit reproduced three world failures. The edge reporter compared a world-space actor to the screen dimensions, and restoring an off-screen checkpoint forgot the previous camera. All 110 local tests now pass. A new public import and button replay checks camera recovery in both browser modes.

The combined branch is feature/camera-recovery. See ROADMAP.md for the review order, README.md for games and XIAO.md for bench work. No physical tests or real on-device model evaluation have been performed.

## Byteblox classroom release

Merge releases into `main` from any working directory. The Sync Byteblox workflow fast-forwards `feature/local-tutor` for Netlify. See [AGENTS.md](AGENTS.md) for production verification and recovery.

New classroom projects store the optional whole flag. They use whole-number inputs, quotient and remainder, bounded integer arithmetic, and an integer C++ runtime. Existing cartridges without this flag retain their numeric semantics. The editor hides pointer operations from new scripts. Starter opens on Events, expands Operators and groups game actions under Variables. See tests/whole.test.mjs for replay coverage. Physical timing and device memory use need hardware verification.

## Language corpus

The versioned [AI guide](ai/README.md) describes the registry and source-derived JSON. The initial 20 examples include edits, integer motion regressions and playable outcomes. Netlify publishes checked static data under /ai/. Hardware labels test C++ eligibility only. No external model or backend is involved.
