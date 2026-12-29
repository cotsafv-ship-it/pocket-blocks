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

Use [ROADMAP.md](ROADMAP.md) for the phase order and [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for the current handoff. Update the release checks, generated [block matrix](BLOCK_SUPPORT.md) and education notes with each new feature. Keep the optional tutor behind the core stability milestone.
