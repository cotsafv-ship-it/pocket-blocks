# Hardware verification

Use [XIAO.md](XIAO.md) for setup, wiring, upload and recovery. This phase leaves the pin assignment, 30 tick target and explicit upload gesture unchanged. The bare-board target only exposes the RGB light. The display, buttons and piezo require the handheld.

## Budgets and measurements

- Compile-time policies are 16 named float slots, at most eight nested calls, 384 expanded operations and a 2 KiB ceiling on the game object. The 384 limit is a conservative work policy, not a measured deadline. The linker test separately caps static SRAM at 192 KiB and firmware payload at 1,536 KiB.
- The browser reports packed graphics bytes, not total RAM. Use the linked ELF and checked UF2 from the matching CI revision for static memory and payload. Dynamic stack, heap, display latency and power draw need bench measurement.
- On the prior merged Firefly Pass build, the ARM check reported 80,128 bytes of flash payload and 14,588 bytes of static RAM. This is a baseline only. See DEVELOPMENT_STATUS.md for the latest runs.
- The displayed C++ is available offline. Unsupported operations report sprite name, global stack number, one-based preorder position and a remedy. An unsupported or loose project cannot be uploaded. Use the simulator to keep working.

## Physical release gate

Verify the exact board revision and pin table in XIAO.md. With a backed-up test unit and explicit consent, test BOOT recovery, RGB, all seven switches, piezo volume, OLED orientation, repeated restarts and transfer failures. Measure frame and transfer times under load, including worst cases. Record board revision, wiring, firmware commit, instruments, sample size and results. No physical verification has been performed in this work.

## Editor compatibility

The XIAO filter uses native support from the shared catalogue. Some choices depend on the value type or dropdown setting. The complete project check still runs before sketch export and upload. The bare-board profile has no handheld display or input hardware.

StartingPose exercises the six startup fields using the same generated code as the studio. The position, speed, heading and visibility values become typed assignments on the existing sprite bodies. Script comments, artwork names, palette preferences and drag state are omitted from the firmware.

The [Phase 2 ARM job](https://github.com/cotsafv-ship-it/pocket-blocks/actions/runs/52600408594) used Arduino-Pico 6.5.0. These figures are checked build outputs in bytes.

| Fixture | Flash payload | Static RAM |
|---|---:|---:|
| Blink | 72,704 | 13,332 |
| SoundLab | 79,616 | 14,396 |
| StarCatcher | 79,616 | 14,396 |
| FireflyPass | 80,128 | 14,588 |
| StartingPose | 78,336 | 14,396 |

## Sprite studio

V2 IDs and sprite order compile with the existing 8×8 images. Sparse IDs are resolved at compile time. The fifth ARM fixture exercises sparse indices and explicit order. No new pins or timing settings are used. Extended sheets, animation, custom collision rectangles and local variable operations currently require the simulator. Sketch export and upload explain the incompatibility. Keep one 8×8 frame can flatten an edited sheet with confirmation and undo. Remove or change referring animation blocks before flattening.

## Motion modes

The Physics category, new first-contact and separation events, and motion templates require the simulator. The XIAO filter hides the new operations. The compiler rejects incompatible files with actor, stack and block details. Previously supported D-pad, velocity, bounce, positional movement, rectangle contacts and edge events retain their native paths. The five ARM examples exercise these existing capabilities. They do not measure the performance of automatic physics.

## Phase 5 · Drawing and Pulse Check

Drawing requires the simulator. Each plane uses 8,192 bytes. World drawing uses the camera origin, initially zero. The limited alphabet replaces unsupported characters with a question mark. No physical tests.

## Phase 6 · Worlds and Keylight

Simulator only. Up to eight 64 × 64 maps and 16 eight-pixel tile designs. Checkpoints keep one copy of tiles, scene numbers and variables, and original actor poses during this run. Clones, playback state and pending scripts are not restored.

## Phase 7 · Programming

Three-input functions and the new control blocks run in the simulator. Synchronous reporters have a separate 1,500-operation allowance per tick and a call depth of eight. Loops in action scripts can yield. Existing simple numeric commands retain their native checks.

## Phase 8 · Visual debugging

Debugging runs in the browser. The 32-event log, breakpoint and current watch are temporary. Only fixed-speed D-pad motion expands. A calculated speed may consume randomness and is explained without expansion.

## Phase 9 · Learn

Lessons run locally. The final goal verifies the virtual LED, with manual guidance for a supervised hardware upload. No device is flashed and no account is needed. The checks are introductory, with one main behaviour per lesson.

## Phase 10 · Sound studio

The grid, notes and beat scheduling are simulator-only. Existing native tone and frequency commands use one buzzer voice. Volume is not calibrated on a physical board.

## Phase 11 · Board checks and saves

D9 input only, with a variant assertion. No generic pin writes. See XIAO.md for timing scope and EEPROM limits. The simulator uses project-specific keys. Hardware shares all eight slots. No physical board or write endurance tests.

## Phase 12 · Local project library

Templates, folder names, progress, version history and trash stay in the browser. Portable files carry the game and instructions only. A browser storage quota failure aborts the write transaction and retains the previous committed copy.

## Phase 13 · Optional tutor

The tutor only changes project data after explicit confirmation. It cannot compile, flash, select ports or alter device profiles. Core features remain available with no AI.
