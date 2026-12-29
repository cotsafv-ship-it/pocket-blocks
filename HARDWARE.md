# Hardware verification

Use [XIAO.md](XIAO.md) for setup, wiring, upload and recovery. This phase leaves the pin assignment, 30 tick target and explicit upload gesture unchanged. The bare-board target only exposes the RGB light. The display, buttons and piezo require the handheld.

## Budgets and measurements

- Compile-time policies are 16 named float slots, at most eight nested calls, 384 expanded operations and a 2 KiB ceiling on the game object. The 384 limit is a conservative work policy, not a measured deadline. The linker test separately caps static SRAM at 192 KiB and firmware payload at 1,536 KiB.
- The browser reports packed graphics bytes, not total RAM. Use the linked ELF and checked UF2 from the matching CI revision for static memory and payload. Dynamic stack, heap, display latency and power draw need bench measurement.
- On the prior merged Firefly Pass build, the ARM check reported 80,128 bytes of flash payload and 14,588 bytes of static RAM. This is a baseline only. See DEVELOPMENT_STATUS.md for the latest runs.
- The displayed C++ is available offline. Unsupported operations report sprite name, global stack number, one-based preorder position and a remedy. An unsupported or loose project cannot be uploaded. Use the simulator to keep working.

## Physical release gate

Verify the exact board revision and pin table in XIAO.md. With a backed-up test unit and explicit consent, test BOOT recovery, RGB, all seven switches, piezo volume, OLED orientation, repeated restarts and transfer failures. Measure frame and transfer times under load, including worst cases. Record board revision, wiring, firmware commit, instruments, sample size and results. No physical verification has been performed in this work.
