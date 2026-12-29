# Development status

Base main 9649b53 includes PRs 1–3. No open issues surfaced in the GitHub audit. All 29 baseline tests passed.

## Phase 1 · Contacts and scheduling

Six reproduced failures now pass. Collision events snapshot original sprites and clones, run once per participant, and respect simultaneous contact even if an earlier script moves or deletes a sprite. Resized bounds, tiled sensors, in-flight message waits, cancelled prompts and coordinate evaluation have regression coverage. 37 local tests passed including host C++ replays. No physical board tests.

Next milestone covers document budgets, native diagnostics and project integrity. Continue with a separate editor PR after the reliability gates.
