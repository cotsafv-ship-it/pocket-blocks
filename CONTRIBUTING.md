# Working together

Branch from main, keep each change to one tested behaviour and open a pull request. Include reproduction steps and a small cartridge for gameplay changes. Run the checks in README.md. Do not commit credentials, student data, node_modules or dist. Commit an npm lockfile after the first clean online install.

| Workstream | First independent task | Shared boundary |
| --- | --- | --- |
| Hardware | Prototype display refresh and seven-button sampling. Measure SRAM and frame time. | profile in src/model.ts |
| Engine and firmware | Turn the deterministic example into frame-by-frame replay fixtures. | Machine.step and tests/engine.test.mjs |
| Editor | Add animation frames with a v1 migration and a browser round-trip test. | src/art.ts and src/blocks.ts |
| AI and services | Design constrained edits to one stack at a time using local fixtures. | decode in src/model.ts |

Discuss schema changes first. Preserve old exports with a migration and an import test. Avoid editing the same integration files in parallel.

## Roadmap

1. **Current prototype** — Local projects, original Star Catcher game, fixed-step simulation, Blockly, pixel drawing, keyboard and touch controls, import/export and standalone build.
2. **Creative tools** — Test increasing sprite counts, expand physics and control blocks, add animations, maps and structured text with explicit conversion diagnostics. Build additional games to test genre flexibility. Add thumbnails and recoverable deletion.
3. **Optional AI** — Introduce stable script IDs before incremental patches. Start with labelled local fixtures. Validate proposed operations, quota and hardware budgets server-side and in the editor. Preview diffs and support undo. Keep provider keys server-side. Add content safeguards, rate and spending limits, usage reporting and bounded retry before model access.
4. **Hardware** — Measure board limits, agree a binary format and implement verified transfer. Exercise disconnects, power loss and incompatible firmware. Evaluate installable offline caching.
5. **Classroom release** — Observe students working independently, test keyboard and screen reader accessibility, audit privacy, profile lower-end hardware and validate deployment before a public launch.
