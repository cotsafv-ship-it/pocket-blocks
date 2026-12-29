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
