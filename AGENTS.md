# AGENTS.md

## Scope and project

These instructions apply throughout Pocket Blocks. Check for more specific instructions in the directory you change. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the latest entry in [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) before editing. Use [ROADMAP.md](ROADMAP.md) for the phase plan and [ARCHITECTURE.md](ARCHITECTURE.md) for the cartridge format.

Pocket Blocks is an offline-first Blockly editor for students. A validated `.pocket` project drives a browser simulator and, for a supported subset, generated C++ for the Seeed XIAO RP2040. Preserve existing student projects, short actionable diagnostics, and the ability to edit and play offline.

## Byteblox production and merge destinations

- This rule applies from every directory, clone, worktree and starting branch of [pocket-blocks](https://github.com/cotsafv-ship-it/pocket-blocks). **Target `main` for all releases.** When authorized to merge, merge the reviewed PR into `main`. A local commit stays local. Push feature work for a preview and include its PR link until it is merged. Never publish an unrelated branch to production.
- Every push to `main`, including direct pushes, PR merges and docs-only changes, triggers [Sync Byteblox](.github/workflows/byteblox.yml). It fast-forwards `feature/local-tutor`, the Netlify production branch, to the latest `main` SHA. Keep that branch exclusively as a mirror. Concurrent pushes can share one deployment of the newest tip. GitHub Pages runs separately.
- Before reporting a release, compare the remote `main` SHA with the published [Netlify deployment](https://app.netlify.com/projects/byteblox/deploys). Require production context, ready state and the same commit, then check [Byteblox](https://byteblox.netlify.app), Run, save and reload. Report the commit, PR and deploy links and any checks still pending.
- If Actions stalls, check branch heads. For an authorized release while Netlify still tracks `feature/local-tutor`, fetch both branches and fast-forward the mirror with `git push origin refs/remotes/origin/main:refs/heads/feature/local-tutor` or the non-forced GitHub ref API. If histories diverge, preserve both, reconcile via a reviewed PR to `main` and retry. Never force-push. If the mirror already matches, check the Netlify build log and retry a failed deployment after addressing the cause.
- If Netlify switches to publishing `main` directly, remove the mirror workflow and update this section. Keep build settings at the repository root with `npm run build` and publish `dist`.
- The site supports editing, simulation and C++ export. Firmware builds and USB upload still require the local helper. Keep API credentials out of the client bundle.

## Continuous language and example maintenance

For **every commit**, assess changes to the language, block registry and toolbox, engine semantics, compiler, hardware constraints and observable game behaviour. Record the impact in the PR. Contributors and agents follow the same rules.

- For relevant changes, update [the language guide](ai/README.md), registry annotations and relevant teaching material. Run `npm run generate:language` and commit [language.json](ai/language.json) and [index.json](ai/index.json) together with the code. Never hand-edit generated files. Keep [SYSTEM_PROMPT.md](ai/SYSTEM_PROMPT.md) short, with only representative patterns. Retrieve examples via the index.
- Add at least one meaningful validated example per new programming capability, including each new opcode. Exercise the change with observable replay assertions. Correct affected examples for changed behaviour. Add regression examples for significant bug fixes. Remove or replace obsolete and redundant cases without losing coverage. Styling, formatting and deployment alone do not need new examples.
- Store one JSON record per unique ID in `ai/examples/`. Include request, description, difficulty, categories, tags, requiredOpcodes, initialProject (null for creation), expectedProject (full result for edits), expectedBehaviour, hardware and languageVersion. Use the existing decoder, Machine and compiler. Never treat student strings as executable code. Keep examples self-contained and free of student data.
- Version changes to the specification contract in `ai/registry.mjs` and migrate all example version labels in the same PR. `ai/legacy-coverage.json` lists pre-existing coverage gaps, not a place to exempt new work. Only shrink this list as coverage increases or old blocks are retired.
- Run `npm run validate:examples`, `npm run check:language`, and the release checks below. Investigate drift, missing opcodes, stale metadata, hardware mismatches or failing replays. Do not weaken the checks. GitHub and Netlify validate the language before publishing. Verify preview files under `/ai/`. No external AI service is needed.

## Starting work

- Fetch the current branch tips and inspect open PRs, their bases and the actual diff. Use `main` for independent fixes. When work depends on an unmerged phase, branch from its latest tip, target that branch and explain the dependency. Recheck the base before pushing.
- Check the working tree for existing changes. Preserve other contributors' work. Keep patches focused and avoid repo-wide formatting. Follow the surrounding TypeScript style, explicit `.ts` imports and Node-compatible type syntax.
- Reproduce a bug with the smallest failing cartridge or editor interaction. Keep the regression in the same PR. Test the observable state, including what happens the following tick or after export and reload.
- Keep credentials, student data, `node_modules/`, `dist/`, device binaries and temporary screenshots out of commits.

## Setup and verification

Use Node.js 22.18+ with npm. Install a host C++ compiler providing `g++` for replay tests and a desktop Chrome installation for Playwright. The repo uses `playwright-core`. Set `CHROME_CHANNEL` to select another installed channel if needed.

```sh
npm install --no-audit --no-fund
npm run dev
```

Stop the development server when done. Run the release checks from the repository root. The browser tests consume the freshly built output.

```sh
npm test
npm run build
npm run test:browser
node tests/browser.mjs bundle
```

- For a fast runtime check use `node --test tests/physics.test.mjs tests/reliability.test.mjs tests/sprites.test.mjs`. Run the full suite before handoff. Check skipped tests, particularly native replays.
- The build runs strict TypeScript checks, Vite and the standalone HTML packer. The first Chrome run opens the offline HTML. The second uses the bundled site and a simulated USB flow. Exercise both for UI changes.
- For compiler and board changes follow [XIAO.md](XIAO.md) to install Arduino CLI and Arduino-Pico 6.5.0. Run `npm run build:board` and `node tests/helper.mjs` after the studio build. The latter starts its own helper, so keep port 8787 free. Use `npm run studio` for an interactive checkout.
- Check [TESTING.md](TESTING.md) and [the workflow](.github/workflows/xiao.yml) for fixtures, trigger branches and artifact paths. Inspect both `studio` and `board` on the latest PR head. Record the exact run, failures, skips and any untested hardware in the handoff.

## Where to make changes

| Area | Files and invariants |
| --- | --- |
| Cartridge and blocks | `src/model.ts` defines `specs`, `decode`, limits, types and native eligibility. Treat project data as untrusted. Keep fixed arity and validate before use. Never execute student text as code. |
| Toolbox | `src/blocks.ts` builds Blockly fields and reads stacks. `src/palette.ts` controls levels, filters and search. Hidden blocks must survive editing and export. Keep option values stable across renames. |
| Editing and storage | `src/main.ts`, `src/history.ts`, `src/storage.ts` manage workspace synchronization, project undo and IndexedDB. Preserve interleaved stack order. Synchronize before replacing the workspace. If validation fails, leave rejected edits visible and retain the last valid project. |
| Sprites | `src/sprites.ts`, `src/assets.ts`, `src/art.ts` and `src/stage.ts` manage stable IDs, sheets, poses and art. Use `idsOf`, `layers` and `spriteReference`. An actor's ID, display name, storage index and layer are distinct. The library costume `Star` and the reference `Star art` have different meanings. |
| Simulator | `src/engine.ts` schedules scripts, clones, input, sound cues and events. `src/simulator.ts` handles browser timing and audio. `src/render.ts` paints the scene in `Machine.drawOrder()`. Use the reverse order for picking. |
| Movement | `src/geometry.ts` owns scaled bounds, hitboxes and sampling. `src/physics.ts` handles swept movement, sensors and resting support. `src/behaviours.ts` expands presets into ordinary editable stacks. |
| Device | `src/compiler.ts` translates validated stacks. `src/runtime.ts` supplies C++. `src/board.ts` manages build revisions. `hardware/studio.mjs`, `build.mjs` and `check.mjs` handle loopback requests, ARM compilation and binary checks. |

## Runtime and compatibility rules

- Read v1 without mutating it. Use `editable` for v2 lifecycle changes. Preserve sparse IDs and back-to-front order. Test duplicates, removal of a referenced actor, undo, JSON round trips and the first edit after import. Discuss schema changes before changing the format.
- The stage is 128 × 64 at 30 ticks per second. Use `classroom()` for new student projects. Preserve `whole: true` in storage, history, exports and compiler cache keys. Use `wholeNumber` for integer results and `finite` for legacy float32 projects. Keep nested division truncated towards zero and preserve left-to-right evaluation and seeded random draws. Keep legacy movement and replay fixtures stable.
- A swept impact can trigger an event even after separation. Evaluate standing support after every actor has moved. During contact dispatch, hats and sprite/group touching reporters use the same snapshot. Outside dispatch they read live geometry. Keep clone deletion and job cancellation consistent.
- Check limits in source before changing them. The editor allows 512 nodes, 12 nesting levels, eight sprites and 192 custom frames. Import and helper requests are capped at 2 MiB. The simulator budgets 1,500 statements per tick, 64 active jobs and 16 clones.
- For a new block, add its schema, palette entry, simulator behavior, validation and tests. Implement and replay native code or mark it simulator-only with an actionable reason. Regenerate `BLOCK_SUPPORT.md` using `node tests/support.mjs > BLOCK_SUPPORT.md` in a UTF-8 shell. Review the diff and run the matrix drift test. Update teaching notes for changes students see.
- Check native compatibility for the whole project, including nested reporters. Maintain stable ID mapping and cache invalidation. Keep the helper artifact's source dependency list in sync with the workflow if imports change.

## Board safety

- Generate C++ on edits and invoke the ARM toolchain only for requested builds. Keep the board profile, project revision and checked build token together. Invalidate stale downloads and uploads. Preserve loopback origin checks and explicit upload confirmation.
- The native policy limits expanded work to 384 operations, named numeric variables to 16 and the game object to 2 KiB. Keep the checked static RAM cap at 192 KiB and UF2 payload cap at 1,536 KiB unless measurements justify a reviewed change. Preserve RP2040 family, address, section and page validation.
- Building fixtures and testing the loopback helper do not flash a board. A physical upload replaces firmware and can erase data. Use an explicitly authorized, backed-up test device and follow [HARDWARE.md](HARDWARE.md). Serial resets the board. The helper copies the validated UF2 to the boot drive. Confirm boot separately.

## Known limitations and next work

- The visible catalogue depends on toolbox level and the XIAO filter. The audited registry has 266 entries including a legacy form, with 93 native defaults. See [BLOCK_SUPPORT.md](BLOCK_SUPPORT.md) for individual constraints. Custom sheets, animation, sprite-local operations and opt-in physics currently require the simulator.
- Physics processes bodies sequentially. Solid and one-way surfaces are kinematic. Test opposing moving bodies and stationary sensors separately before claiming continuous collision coverage. Sprite selection uses rectangles. Overlapping transparent artwork can select the front rectangle.
- A busy project can reach the active-job limit and miss new handlers. Preserve the warning and add stress cartridges before changing scheduling. Lists are project-wide. Three-input reporter procedures have their own bounded synchronous evaluator.
- Physical USB recovery, runtime stack and heap headroom, worst-case frame time, OLED and piezo behavior, tablet input and classroom trials remain unverified. CI establishes build and simulated behavior only.
- Keep deterministic pixel fixtures for clipping at each edge, overlapping layers and clones, transformed artwork, and HUD ordering. Use a bounded framebuffer reference, test both browser builds and retain the existing game replays. Keep unsupported drawing operations behind native diagnostics until device tests justify enabling them.

## Before opening or updating a PR

Review the complete diff against the intended base. Include the reproduction, changed behavior, test commands and results, device impact and remaining gaps. Link the matching CI run in the PR. Add a short entry to `DEVELOPMENT_STATUS.md` for milestone work and keep these instructions current when workflows or constraints change.
