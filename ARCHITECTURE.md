# Pocket Blocks architecture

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

- **model.ts** defines the hardware profile, button names, opcode catalogue, field options and ranges. Each sprite uses eight row bytes, most significant bit on the left. Art has two to eight entries. Stable IDs Pilot and Star preserve the first two slots, followed by Sprite3 through Sprite8. Optional names supply display labels. A stack's optional actor ID defaults to Pilot. Each sprite has its own workspace. Project-wide variables and lists can be declared before use and existing names are also discovered by walking saved stacks. Stack x and y are Blockly workspace coordinates. Runtime coordinates are floating-point top-left pixels with positive y down. decode validates a v1 cartridge, strips metadata and limits documents to 512 nodes at depth 12. The UI and loopback helper cap input at 2 MiB. starter returns a fresh example or blank project.
- **blocks.ts** exposes mount(host,onEdit), read(workspace), load(workspace,stacks) and center(workspace). An event starts a script. Unconnected commands and reporters are saved for later use. Blockly and decode use the same socket rules. Number and text reporters feed arithmetic, variables can also be used as conditions, and statements cannot be used as values. Imported projects are validated before loading, including the latest local save.
- **engine.ts** provides new Machine(game) and step(heldButtons). The constructor runs start. Each tick resumes waiting scripts, runs matching frame and input handlers, applies velocity, records edge crossings and clamps positions. Collision handlers use a snapshot of visible, size-adjusted bounding boxes. An exit event can fire independently or yield to a simultaneous collision. Legacy hit and miss events migrate to explicit Pilot/Star and Star/bottom selectors with catch priority. The simulator limits concurrent jobs to 64, clones to 16, call depth to eight and statement execution to a per-frame budget. Lists hold up to 128 items. Values are numbers, strings or Booleans. Numeric operations use bounded float32 values. No project text is evaluated as code.
- **render.ts** draws one machine state and its bitmaps to a two-colour canvas. **simulator.ts** exposes preview(game,run?) and pause(). It samples keyboard and pointer state, latches short taps, and accumulates real time in fixed 1/30 s steps. A stall contributes at most 200 ms. Frame telemetry measures simulation ticks. Audio is an optional short oscillator cue, with one cue per tick. The browser is a functional simulator, not a cycle-accurate emulator.
- **storage.ts** exposes save(project) and projects(). The former resolves after a transaction commits. The latter lists projects most recently updated first. Project adds id, name and updated to Game. Only source and art persist. Undo history, game progress, zoom and panel sizes reset on reload. **art.ts** binds setArt(bitmaps,onEdit) and undoArt(redo) to the active project. **main.ts** coordinates projects and edits. **ui.ts** contains shared DOM and icon helpers.

## Hardware boundary

The target is an RP2040 with 264 KiB SRAM, 2 MiB flash, seven inputs, a piezo and USB-C. The packed graphics lower bound is 128 × 64 / 8 + 2 × 8 = 1,040 bytes for two sprites. Each extra sprite adds eight bytes. It excludes the program, display buffers beyond the first, stacks, firmware and USB. A browser canvas uses a different layout. A colour profile will require new encodings and renderer tests.

## Native firmware path

The same validated Game feeds Machine and makeCompiler. Nested instruction arrays add a bounded repeat, an if/else statement, number and Boolean inputs. Existing v1 projects import without migration. Older editors reject unfamiliar operations. Incomplete conditions evaluate to false. The board accepts up to 16 numeric variables and nonrecursive numeric and condition custom blocks. The compiler checks expanded work, emits numbered methods and omits user-defined names. Simulator-only blocks are rejected for board export. Every compiler instance keeps only the current event stacks keyed by instruction content, owner, variable order and procedure signatures, so canvas coordinates do not affect generated statements. Project names never become source.

See [XIAO.md](XIAO.md) for the build and reset model. This is full firmware replacement. It does not install a bytecode interpreter or an atomic game slot. The generated sketch uses fixed game state and ordinary C++ control flow. The hosted checks compile a host replay against Machine, compile five ARM examples, test browser interactions and exercise a mocked upload. Actual board I/O still requires testing.

## Phase 1 decisions

One unexpanded pass through 512 statements fits well inside the simulator's 1,500 statement slice. This is a document policy to bound Blockly DOM size and history, not a timing claim. Repeats and calls may span slices. The compiler counts expanded operations separately. A two MiB file envelope allows JSON overhead and escaped text for the bounded node and name counts. Oversize edits stay visible until fixed or undone. The last valid snapshot remains available for save and export.

history.ts replaces only the selected actor's stack positions and bounds undo to 80 snapshots or two million UTF-16 code units plus one current snapshot. Names, art and scripts move together. IndexedDB only stores validated source, never runtime state or undo history.

Motion resolves before contacts. An event on a participating sprite fires once for each matching instance, including clones. An unrelated observer receives one pair notification. A contact snapshot survives mutations by earlier handlers. Removed clones never receive further events. An unfinished receiver is shared by overlapping broadcasts. A waiting caller joins it unless this would create a wait cycle.

## Phase 2 editor data

palette.ts filters the registry by level, native default, group and search. The visible toolbox has no authority over parsing or execution. Mode, filter, grid, 12 recent operations and favourites use browser preferences. They never enter shared project files. Script copy uses an internal clipboard scoped to the open project.

The optional v1 stack note is a plain-text script comment of at most 512 characters. The optional starts array stores one partial record per edited sprite ID. It can supply x, y, vx, vy, angle and visible. Files without these fields retain their original behaviour. Older editors can drop the optional fields when saving, so use this version for round trips.

stage.ts allows selection and pose edits in Ready. Dragging preserves the grab offset, clamps to the resized bounds and commits once on release. A cancelled gesture reverts the preview. The simulator and generated C++ apply overrides to original sprites after synchronous flag handlers and before the initial clamp. Code that resumes later or changes a value on the next frame still takes effect. Selecting Use script values removes all overrides for that sprite. Clones, runtime movement, board inputs and play progress stay out of the saved source.

## Cartridge v2 · Sprite assets

V1 is read without mutation. The first lifecycle, local declaration or sheet edit upgrades a copy to v2. Both use the same decoder, instruction schema, history and storage. V2 requires unique ids, one per art entry, and order, a permutation from back to front. One to eight sprites are allowed. The v1 default actor and old costume and coordinate selectors retain their legacy meanings. Empty slots can only be reused after all references are gone. Duplicate remaps sprite selectors recursively and leaves literal text untouched. Deleting a referenced sprite is blocked. The compiler maps stable IDs to dense board slots and includes this mapping in its cache key.

Optional locals declare names per actor. The runtime keeps a separate value map per sprite. A new clone copies the parent's initial values. Explicit local reporter and assignment operations disambiguate same-named global variables.

A sheet belongs to one sprite ID. It contains shared width and height from 1 to 32, an optional in-bounds collision rectangle and up to eight named clips. Each clip stores 1–32 uniquely identified frames with unsigned, MSB-first rows and 1–900 ticks per frame. Frame IDs are unique within each sprite. Intact asset IDs survive renames and reordering. The game-wide limit of 192 frames bounds raw bitmap data at 24 KiB and limits DOM and JSON size. PNG, JPEG or WebP imports up to 4 MiB are converted to monochrome at editor resolution. Imported source files are never executed or saved in the cartridge.

Animations advance once per simulation tick before new input handlers. Speed is 25–400 percent in integer increments. The accumulator uses hundredths of a tick. Non-looping clips retain the final frame and dispatch one completion event to their owner. Playback, elapsed time and frame position are per instance. Clones share immutable pixels. Script names and thumbnails use IDs rather than array positions. Numeric frame selectors are one-based. Collision boxes are axis-aligned and scale with the sprite. Tiles extend to the chosen edge.

## Phase 4 · Motion and contact order

physics.ts holds optional motion state per actor. Geometry and the renderer share the same sprite sampler, including tiling, costume size, mirroring and rotation effects. The new API is simulator-only. Existing projects keep legacy velocity and contact behaviour unless they opt in. Manual mode runs script position changes without integrating velocity. Automatic mode applies gravity, acceleration, horizontal friction and a per-axis speed limit. The default cap is 16 pixels per tick, configurable up to 32.

1. Advance animation clocks, resume ready jobs, then dispatch input and frame scripts. Jump reads the support state from the previous tick or the initial placement.
2. Collect relative motion from change, D-pad, steps and move. In automatic mode sweep the combined motion and velocity using one to 32 substeps. Each substep moves X then Y by at most one pixel. Explicit placements, glides and coordinate assignments position the body directly.
3. Test both layer masks. Solid collision response uses axis-aligned hitboxes. One-way platforms stop a descending body crossing their top. A stopped body resting against a surface keeps its contact. Body order is deterministic and kinematic. There is no mass solver, rotation of collision rectangles or automatic platform carrying.
4. Capture edge exits, swept sensor contacts and resting pairs. Static sensors may use the exact rendered foreground pixels inside their rectangles. Capture enter, continuous hit and leave by comparing the current and previous matching sets per actor. Multiple matching clones count as a single active contact for that observer. Run handlers on snapshots, then clamp positions.

Layers range from 1 to 8. Mask bit 0 selects layer 1, bit 7 selects layer 8. Both objects must allow the other. A zero mask disables contacts. Masks and group membership are independent. Projectile launch clones the source sprite with isolated motion and local values, sharing immutable art. The existing 16-clone, 64-job and 1,500-statement budgets remain in force.

behaviours.ts inserts normal stacks in a single history operation. It serializes no native preset code. A projectile uses stacks on the shooter and the projectile template. The others only modify the selected sprite. The templates validate all inserted stacks together before editing the project.

## Simulation and teaching tools

Graphics owns two fixed drawing planes. The renderer composes backdrop, base map, back drawing, sprites, foreground map, front drawing, particles, transition and HUD. The camera affects map tiles, actors and world drawing. World drawing stamps into the current viewport. The physics sweep uses the same 8-pixel cell size. Scene changes are queued for a tick boundary. A scene ending cancels jobs and clones, then the next map starts with fresh scene storage. The original project remains untouched.

The interpreter gives action scripts cooperative ticks. Reporter functions execute in bounded private frames. Calls receive three evaluated values. Temporary names never enter the global map. The debug trace stores instruction references for the current frame. Blockly IDs stay outside portable files. A lesson observes a running machine. The editor can close the guide without changing the project.

The IndexedDB v2 database retains games and adds a versions store. Browser project identity, trash, template protection, folder and history are separate from the portable cartridge. Each save writes the game and the previous revision in one transaction. History retains at most five snapshots within a 2 MiB target, keeping at least the immediate previous valid revision. Restore makes a new project. Trash is local and recoverable. A portable export is still needed to move between computers.

## Optional tutor

The interface supplies the current selection to tutor.ts. Candidate edits are calculated and validated locally before asking for a hint. The browser model may select a candidate by number, with no access to executable tools or arbitrary block data. The editor displays the old and new literal and requires a separate Apply action. An unchanged snapshot and a second decode guard the commit. The existing History path handles undo. Guided work disables candidate creation. No account, credentials, cloud endpoint or automatic model installation is involved.
