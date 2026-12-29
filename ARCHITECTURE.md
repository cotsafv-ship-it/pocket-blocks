# Phase 1 engineering decisions

## Why this implementation

The browser shell uses strict TypeScript, Vite and DOM components. Blockly owns its SVG subtree and Canvas owns the frame. React was unavailable in the offline dependency cache. A later React shell can mount these same subsystems without moving game state into React. The main thread runs a small bounded program. A worker would currently add message ordering and startup costs. Profile frame times on school laptops before moving simulation to a worker.

A versioned, declarative instruction list is easier to inspect, validate and reconstruct in blocks than JavaScript. It also avoids a second compiler during the prototype. JSON is an interchange format. Reserve binary opcode assignments until the team measures real memory, storage and timing on a board. A future compiler can discard editor positions, lower action names to bytes, encode fields as bounded operands and use offsets for event dispatch. Never run student or model text as JavaScript.

## Cartridge v1

The exported JSON contains an optional name plus a Game. This example moves the Pilot with the D-pad.

```json
{
  "name": "First flight",
  "version": 1,
  "profile": "mono128",
  "art": [[24,24,60,60,126,219,153,36],[24,24,255,126,60,126,102,66]],
  "stacks": [{"x":42,"y":40,"code":[["tick"],["steer","D-pad",2]]}]
}
```

- **model.ts** defines the hardware profile, button names, opcode catalogue, field options and ranges. Each sprite uses eight row bytes, most significant bit on the left. Art order is Pilot then Star. Stack x and y are Blockly workspace coordinates. Runtime coordinates are integer top-left pixels with positive y down. decode validates a v1 cartridge, strips metadata and limits the total to 96 instructions. The UI caps imported files at 100,000 bytes. starter returns a fresh example or blank project.
- **blocks.ts** exposes mount(host,onEdit), read(workspace), load(workspace,stacks) and center(workspace). Each flat stack starts with an event or remains an inert loose group of actions. Blocks and fields are rebuilt from the catalogue. Editor positions determine the saved stack order. Multiple matching scripts run in stored order. There are no nested expressions, user loops, comments or text conversions yet. Adding these needs explicit round-trip and execution-budget tests.
- **engine.ts** provides new Machine(game) and step(heldButtons). The constructor runs start. Each tick increments the frame, dispatches tick, every, press and held handlers in stack order, applies velocity and clamps both actors. A visible pair overlapping in their 8 × 8 bounding boxes triggers hit every touching frame. A visible Star crossing below y=56 triggers miss unless caught. Handlers should move the Star away after either event. Life starts at three. Zero lives or end freezes the game. Score is limited to 0–999. Random placement uses a fixed seed of 17. There is no recursion, dynamic source execution or unbounded jump.
- **render.ts** draws one machine state and its bitmaps to a two-colour canvas. **simulator.ts** exposes preview(game,run?) and pause(). It samples keyboard and pointer state, latches short taps, and accumulates real time in fixed 1/30 s steps. A stall contributes at most 200 ms. Frame telemetry measures simulation ticks. Audio is an optional short oscillator cue, with one cue per tick. The browser is a functional simulator, not a cycle-accurate emulator.
- **storage.ts** exposes save(project) and projects(). The former resolves after a transaction commits. The latter lists projects most recently updated first. Project adds id, name and updated to Game. Only source and art persist. Undo history, game progress, zoom and panel sizes reset on reload. **art.ts** binds setArt(bitmaps,onEdit) and undoArt(redo) to the active project. **main.ts** coordinates projects and edits. **ui.ts** contains shared DOM and icon helpers.

## Hardware boundary

The target is an RP2040 with 264 KiB SRAM, 2 MiB flash, seven inputs, a piezo and USB-C. The packed graphics lower bound is 128 × 64 / 8 + 2 × 8 = 1,040 bytes. It excludes the program, display buffers beyond the first, stacks, firmware and USB. A browser canvas uses a different layout. A colour profile will require new encodings and renderer tests.

## Native firmware path

The same validated Game feeds Machine and makeCompiler. Nested instruction arrays add a bounded repeat, an if/else statement, number and Boolean inputs. Existing v1 projects import without migration. Older editors reject unfamiliar operations. Incomplete conditions evaluate to false. The single counter saturates at ±999. Every compiler instance keeps only the current event stacks keyed by instruction content, so canvas coordinates do not affect generated statements. Project names never become source.

See [XIAO.md](XIAO.md) for the build and reset model. This is full firmware replacement. It does not install a bytecode interpreter or an atomic game slot. The generated sketch uses fixed game state and ordinary C++ control flow. The hosted checks compile a host replay against Machine, compile both ARM examples, test browser interactions and exercise a mocked upload. Actual board I/O still requires testing.
