# Pocket Blocks

Make a tiny monochrome game in a browser. Draw up to eight characters, snap together Blockly instructions and play with a virtual handheld. The studio includes a blank project and **Star Catcher**, an editable game about piloting a ship through a star shower.

## XIAO RP2040

Start with **New → Blink**. Run it in the simulator, then open **XIAO · C++** to change the colours and see the event code. Use **Sketch** to export the complete Arduino program. The hardware panel offers two targets, the bare board with RGB and the optional 128 × 64 SSD1306 handheld.

See [XIAO classroom setup](XIAO.md) for the toolchain, the ready-to-run Actions download, safe first install, memory limits, and pin map. A hardware upload replaces firmware, including MicroPython. Back up board files first.

## Run the studio

Use Node 22.18+ and npm. From the repository root run

```sh
npm install
npm run dev
```

Open the local URL Vite prints. A laptop with Chrome or Edge is recommended. No account, subscription, device or API key is required.

- **Play** — Click Run. Move with the arrow keys or the virtual D-pad. Z and X press A and B, which dash left and right in Star Catcher. Catch a star for one point. Miss three and the game ends. Click Run again to restart. Use the speaker button to toggle audio.
- **Build** — Choose New → Blank project. Open Sprites and choose a character or draw one. In Blocks, drag the blue “move D-pad speed 2” under “every frame” until it snaps. Press Run and try moving. Click the number to change speed. Editing a running project restarts it.
- **Experiment** — Add a “when A pressed” event and connect “send Sprite 1 to anywhere”. Press Z to teleport. For a second actor use “put Sprite 2 at” under the starting event. Drag the canvas to pan, use the fit button to find distant stacks, and press Delete to remove a selected block.
- **Keep your work** — Rename the project in the header. Save and autosave write to IndexedDB. Reload to resume the last saved project, or use Projects to switch. New → Duplicate makes an independent copy. Use Export for a portable .pocket file. Projects → Import opens it as a new project.

Browser data belongs to the current origin and profile. Clearing site data, switching ports or moving an offline file may interrupt access. Export backups before a workshop ends. Avoid editing one project in multiple tabs.

## Variables and sprite scripts

1. Choose **Variables → Make a variable** and enter `speed`. Drag **set speed to** under the flag and set its value to 3.
2. Drag **change x by** under **every frame**. Place **+** in the number slot. Drag the orange **speed** reporter over the first number, then set the second number to 1. The sprite should move four pixels each frame.
3. Under **My Blocks**, make a block called `jump`. Attach **change y by** to its definition and use **input** for the amount. Put **run jump with** under a button event. Drag **speed** or a nested expression into its input. Reopen the category to see calls for your definitions.
4. Switch scripts with the sprite selector next to **Sprites**. In **Sprites**, rename the selected character or add another. Pick both participants on **when … touches …**. Use **when … exits …** to choose a sprite, an edge and whether a collision takes precedence.

Import [Tag](examples/tag.pocket) to see a cat pass a bot and collect a gem. Select Gem to see its collision handler. Old Star Catcher projects keep their original catch behaviour.

The simulator supports the core block categories in this editor. Its 128 × 64 stage uses top-left coordinates with positive y down. It uses Pocket Blocks cartridges, with no .sb3 importer. The microphone level and username are simulator controls. Extensions and online services are outside the cartridge format. Hover over a block for its hardware target. The XIAO panel identifies unsupported operations before export.

## Build and check

```sh
npm test
npm run build
npm run test:browser
node tests/browser.mjs bundle
```

The build checks strict TypeScript, creates a static site in dist and emits a standalone dist/PocketBlocks.html. Open the standalone file in Chrome for offline use. The browser tests require desktop Chrome installed locally and use an isolated headless profile. The second browser command serves built resources through a test route. Pass a development URL to tests/browser.mjs to target Vite. For a future Pages deployment use the build command above and dist as output.

## Scope

The simulator targets the proposed 128 × 64 one-bit display and 30 ticks per second. The graphics figure counts just the packed framebuffer and sprite bytes. Timing and total RAM use on RP2040 remain unverified. For hardware builds the linked program and UF2 are checked separately. Physical transfer and display timing still require bench testing. See [architecture and cartridge contract](ARCHITECTURE.md) and [team roadmap](CONTRIBUTING.md).
