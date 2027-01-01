# Pocket Blocks

Make a tiny monochrome game in a browser. Draw up to eight characters, snap together Blockly instructions and play with a virtual handheld. Start with a blank project or remix the editable games **Firefly Pass** and **Star Catcher**.

## Find a game or lesson

**Learn** offers 16 short activities. The first activity includes a repair challenge. Choose **New** for a fresh editable copy, **Projects** to return to saved games or make a reusable lesson, and **Export** to keep a portable file. The diagram button beside Sprites opens Worlds. Open Tools for the sound grid, explanations, breakpoints and data names.

| Try | Controls | Concept | XIAO compiler |
|---|---|---|---|
| Star Catcher | Arrows, A and B | Collect and score | Handheld |
| [Firefly Pass](examples/firefly.pocket) | Tap A to lift | Gravity and increasing speed | Handheld |
| [Prism Rally](examples/prism.pocket) | A serves, arrows return | Bounce | Simulator |
| [Ribbon Run](examples/trail.pocket) | Turn with arrows | Growing list | Simulator |
| [Beacon Guard](examples/beacon.pocket) | Hold A and steer | Clones and functions | Simulator |
| [Rooftop Relay](examples/rooftop.pocket) | A jumps | Gravity and platforms | Simulator |
| [Night Bloom](examples/bloom.pocket) | Move, then A on a bud | Animation events | Simulator |
| [Pulse Check](examples/pulse.pocket) | A after GO | Reaction timing | Simulator |
| [Lantern Maze](examples/maze.pocket) | Arrows, B to regenerate | Procedural generation | Simulator |
| [Keylight](examples/keylight.pocket) | A starts, arrows navigate | Dungeon, title, two rooms and both endings | Simulator |

Run restarts every example. Handheld compatibility means compilation, without physical verification. For hardware testing see [Board Check](examples/boardcheck.pocket), [Save Check](examples/savecheck.pocket) and the [setup guide](XIAO.md).

## Choose your toolbox

Open [Byteblox](https://byteblox.netlify.app) to use the hosted editor. See [AGENTS.md](AGENTS.md) for production and merge destinations.

**Starter** opens on Events. Pick Movement for the D-pad, Variables for score, lives and end game, and Operators for maths and logic. New classroom projects use whole numbers. For example, 7 ÷ 2 gives 3 and 7 mod 2 gives 1. Division drops the fractional part towards zero. Dividing by zero gives 0. Older cartridges retain their original number rules. Use **Standard** for more motion, variables, lists and messages. Choose **Advanced** for custom blocks, clones and board controls. Existing scripts keep working when a category is hidden. **XIAO only** filters by native block support. The compiler still checks the inputs and the whole program.

- Press **/** to find a block. Click a category to leave search. Select a block on the canvas and click **☆** to keep it in **Favourites**.
- Use **Tools** to copy or duplicate a script, comment on it, tidy stacks, snap to the grid or reset zoom. Click the script to read its comment. Loose stacks with dashed outlines need an event before they run.
- Press **Stop** and drag a visible sprite on the handheld. **Starting pose** changes position, direction, speed or visibility after the flag blocks run. **Use script values** clears those changes. **Undo** also works across sprite switches.
- See the [block matrix](BLOCK_SUPPORT.md), [workshop guide](EDUCATION.md) and [roadmap](ROADMAP.md).

## Physics

Choose Standard → Physics. Try Sprites → Add a behaviour as editable blocks to create a jumping character or a bouncing ball. Select Automatic motion before using gravity. Choose Advanced for clones. All eight presets expand into ordinary scripts and can be undone in one step.

- [Rooftop Relay](examples/rooftop.pocket) uses A or Z to jump. Clear five patches of thorns. Try landing on the moving bridge.
- [Prism Rally](examples/prism.pocket) uses A or Z to serve and Left or Right to move. Return eight shots before losing three lives.

Play these simulator projects from New. Press Menu after a round to retry. Both are editable.

![Physics blocks and Rooftop Relay](docs/Physics.png)

## Sprite studio

Open **New → Night Bloom**. Use the D-pad to move the moth to a bud. Press A or Z to bloom. Collect five flowers, then press Menu to replay. This [editable cartridge](examples/bloom.pocket) demonstrates multiple animations, custom boxes and completion events. It runs in the simulator.

Select **Sprites** to edit any frame, draw the hitbox or duplicate a character. Choose **Standard** or **Advanced** to use the animation blocks and sprite-local variables. One tick is 1/30 second. Start with a six-tick frame. See the [classroom exercise](EDUCATION.md) for a first animation.

![Editing costumes and the collision rectangle](docs/SpriteStudio.png)

## Firefly Pass

Choose **New → Firefly Pass → Run**. Tap **Z** or the handheld **A** button to lift Pip. Aim for the middle of the gap. Let Pip dip just below the centre before tapping again. One tap gives one lift. When a gate scrolls off the left side, you earn a point and the next gate speeds up. **Menu** or **Run** restarts after a crash.

![Eight seconds of Firefly Pass in the Pocket Blocks simulator](examples/firefly.gif)

All 44 blocks are on Pip's canvas. Use **Fit** to locate the stacks and zoom in to edit. [Open the cartridge](examples/firefly.pocket) or use **Projects → Import** in a studio build that includes the tile block.

### Build it in stages

Choose **Advanced** to see every block used in this game.

1. **Fly.** In a blank project, place Pip at (24, 28). Make variables `flying` and `fall speed`. Under **when A pressed** set them to 1 and −2 respectively. Under **every frame**, put an **if** with the orange `flying` reporter as its condition. Inside it, change `fall speed` by 0.1875 and change y by `fall speed`. Negative y moves up. Test this part before adding obstacles.
2. **Draw a gate.** Rename the second sprite Canopy and add a third called Reeds. Remove Reeds' automatic placement stack and return to Pip. Under the flag, use **Looks → tile** to extend Canopy to the top and Reeds to the bottom. The whole repeated strip counts for collisions.
3. **Move the gap.** Under **My Blocks**, make `new gap`. Use **put** to position both sprites at x = 120. Use **input − 8** for Canopy's y and **input + 28** for Reeds' y. Call `new gap` with 18 under the flag. Inside the flying condition, move both sprites by x = −1.5 and y = 0 every frame.
4. **Score and repeat.** When Canopy exits left, change score by 1 and call `new gap` with **pick random 10 to 26**. Select **score only** in the score and lives block under the flag. The example also uses a shared `scroll` variable to increase the speed and two sound cues.
5. **End a run.** Snap **end game** under each of three events. Use Pip touching Canopy, Pip touching Reeds and Pip exiting any edge.

For an easier first lesson, set the starting `scroll` to −1 and replace the random input with 18 so the gap stays centred. To make a harder course, change **input + 28** to **input + 24**. Leave room for the 8-pixel sprite.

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

Use **Advanced** to follow all four steps.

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

The simulator targets the proposed 128 × 64 one-bit display and 30 ticks per second. The graphics figure counts just the packed framebuffer and sprite bytes. Timing and total RAM use on RP2040 remain unverified. For hardware builds the linked program and UF2 are checked separately. Physical transfer and display timing still require bench testing. See [architecture and cartridge contract](ARCHITECTURE.md) and [team roadmap](ROADMAP.md).

## Optional tutor

Choose a block on the canvas and open **Tools → Tutor**. Start with the explanation and prediction question. For supported commands with a fixed numeric input, preview an experiment and explicitly apply one change. Undo restores the previous script. Guided lessons show hints only.

The optional AI button asks the browser for a model that is already available through the [Prompt API](https://developer.chrome.com/docs/ai/prompt-api). Pocket Blocks does not start a model download or send a network request. The model sees a fixed topic, block metadata, a general warning category and approved numeric options. The editor never interprets model text as code. When no model is available, the local tips and editing tools still work.

## Byteblox language

See the [cartridge guide](ai/README.md), [machine-readable specification](ai/language.json), [compact prompt](ai/SYSTEM_PROMPT.md) and [searchable examples](ai/index.json). Run `npm run generate:language`, `npm run validate:examples` and `npm run check:language` when changing language behaviour.
