# Writing a Byteblox game

A cartridge is a JSON object. The same instruction tree drives the Blockly editor, the simulator and the device compiler. The generated [language specification](language.json) describes every instruction. The [system prompt](SYSTEM_PROMPT.md) gives a model the minimum conventions. The [example index](index.json) lets you choose relevant demonstrations without sending the whole library.

## Start with one example

Open [D-pad movement](examples/dpad.json). Save just its `expectedProject` object as `move.pocket` in UTF-8 and import it through Files. Press Run. Holding Right for three ticks takes Pilot from x=60 to x=66. The [dash edit](examples/dash.json) supplies that same game as `initialProject` and returns a complete replacement. Compare the two stack lists to see the added press handler. A model should return only the project object. The surrounding example metadata belongs to the test harness.

### Project fields

| Field | Meaning |
| --- | --- |
| version, profile, whole | Use `1`, `"mono128"`, `true` for new simple games. Omitting whole preserves legacy float behaviour. False is invalid. |
| art | One 8-row array per actor. Integers 0–255 encode monochrome rows. Version 1 needs 2–8 actors, version 2 needs 1–8. |
| stacks | Array of scripts. Use one stack for each independent event or definition. Keep order stable. |
| names, hint | Optional display names parallel to art, up to 24 characters each. Optional hint up to 160 characters. |
| variables, lists | Optional arrays of up to 512 distinct nonblank names, each at most 48 characters. Initialise values in start scripts. |
| starts | Optional pose overrides after start handlers. One object per actor with actor and any of x, y, vx, vy, angle, visible. Use integer coordinates, velocities from −8 to 8, angles from −180 to 180 and a Boolean visibility. |
| ids, order | Required for version 2 only. Use unique IDs from spriteIds in the specification. ids aligns with art. order permutes those IDs back to front. |
| locals, sheets, maps | Version 2 extensions described below. |

Version 1 assigns Pilot, Star, Sprite3 through Sprite8 by array position. A display name can change. Reference the ID in a block. Keep names distinct after trimming and case folding. If Pilot is absent in version 2, set actor explicitly on every stack. The editor accepts an optional top-level name on import. Its database id and updated timestamp are unnecessary. Keep imported JSON within 2 MiB.

## Construct scripts

```json
{
  "x":32,"y":160,"actor":"Pilot",
  "code":[
    ["press","A"],
    ["repeat",3,[["changex",2]]],
    ["branch",["gt",["x"],90],[["led","green"]],[["led","red"]]]
  ]
}
```

The stack's x and y position blocks on the editor canvas, within ±100000. Set game positions with place. The optional note holds up to 512 characters. Every code array is nonempty. Event hats and definitions go first. A loose reporter or disconnected statement can survive editing but will not start running. The example harness rejects loose scripts.

Each instruction is an array beginning with the exact, case-sensitive opcode. Argument 1 occupies array index 1, even when a translated label shows %2 first. Always supply all arguments, including defaults. Read `opcodes[op]` in language.json.

| Property | How to use it |
| --- | --- |
| category, label, level | Toolbox group, positional label and earliest unfiltered mode. A null level marks a hidden operation. |
| classroom | Generate only true entries for a new integer project. Use values for enum fields. importValues includes old options for reading existing cartridges. |
| kind, output, flexible | Events head stacks. Statements perform actions. Reporters produce Number, String or Boolean. Flexible reporters also fit inputs accepting Flexible. |
| args | Ordered inputs. Each includes its array index, field type and default. If a socket lists reporters, replace its literal with one reporter array of a compatible output. |
| native, constraints | Initial board eligibility and additional conditions. Run the complete project through the compiler. |

- **integer** takes a bounded whole number. Some sockets also accept a short string literal under alsoLiteral. The numbers shown for bounded slots apply to literal values. An expression has its own runtime rules. For place, a small custom sheet can extend the maximum as indicated by sheetMax.
- **string** takes text of up to 256 characters or a reporter. **name** takes a nonblank direct string up to 48 characters. Use the pattern or referenced clip or frame ID where indicated.
- **enum** takes one exact string, including case, spaces and arrows. Check requiresActor against the project's IDs. The built-in Star costume differs from Star art.
- **reporter** takes a nested value expression. Null represents an empty editor socket. Supply a real expression when generating a program, such as `["pressed","A"]`. Boolean constants use `["truth","true"]`.
- **statements** takes an array of instruction arrays. Use [] for an empty body. For if/else use branch with the condition followed by two separate bodies. Do not put events in a body.

Count each hat, statement and nested reporter toward 512 blocks. Top-level depth starts at zero. Each nested expression or body instruction adds one level, up to 12. Text is data. Never evaluate it as JavaScript or C++.

## Design for play

The default stage is 128×64. An 8×8 sprite fits at x=0–120 and y=0–56. Pilot begins visible and Star starts hidden. Place shows a sprite. The origin is top left. Heading 0 points up and 90 points right. Use steer for the D-pad, press for an edge, held for continuous input and every for a periodic event in frames. An A tap needs a released frame before the next press. The simulator runs start at construction, applies starts, then accepts a new set of held buttons per tick. Tick handlers execute before movement and contact dispatch. Event order matters if scripts write the same value.

Whole-number arithmetic clamps to ±1,000,000,000. Division truncates toward zero. Division or mod by zero yields zero. Mod uses the divisor's sign. Use abs, sqrt or sign in math. Random integer endpoints are inclusive. Preserve the order of random draws. Counter, lives and score are built in. Use assign, increment and variable for named data. Score is clamped to 0–999. Losing the last of three starting lives ends play. Lists hold up to 128 items and ordinary item positions start at one.

Use repeat for 1–16 bounded iterations. An every interval is 1–900 frames. Wait uses seconds. Forever, until and whileTrue yield between iterations. Avoid spawning a new forever loop on every tick. The simulator budgets 1500 statements per tick, 64 active jobs and 16 clones. Warnings are test failures for curated examples. Define commands on the calling sprite. Pair define with call, defineSimple with callSimple and defineBool with callBool. Use argument inside a numeric command. Three-input functions use function3 with result3 or test3 and a matching return path.

Use [Star Hunt](examples/star-hunt.json) for collection. Move the target on hit to avoid scoring every frame. In [Catch](examples/catch.json), drift moves the star and miss uses unless touching to avoid penalising a simultaneous catch. A miss requires crossing a boundary. Placing a sprite exactly at the last legal pixel does not trigger it. The physics engine also records swept contacts. Use automatic physics for follow, gravity and platforms. The [pursuit regression](examples/pursuit.json) checks that a diagonal chase reaches its target and stops. Keep start instructions separate from actions that run every frame.

## Advanced projects

Use [Local charge](examples/local-charge.json) as a v2 starting point. Locals are an array of {actor,names} groups with up to 64 names each. Keep names private to their owner. Use setLocal, changeLocal and local on that sprite.

A sheet has actor, width, height and clips. Dimensions are 1–32. Optional box uses x,y,w,h inside the image. Optional initial selects a clip ID. Each of 1–8 clips has id, name, speed (25–400 percent), loop and 1–32 frames. Each frame has id, name, ticks (1–900) and rows of the sheet's height and bit width. Keep frame IDs unique per sheet. Start IDs with a letter and use letters, digits, underscores or hyphens up to 40 characters. Keep the project within 192 custom frames. Animate and wearFrame reference IDs. See [assets.ts](../src/assets.ts).

Maps contain tiles and levels. Supply 1–16 tiles with name, kind and eight byte rows. Use one of solid, platform, hazard, collectible, trigger, custom or decorative. Supply 1–8 levels with distinct IDs from 1–8, name, w, h, layers and spawns. Dimensions are 1–64 cells. Two row-major layers each hold w × h integers. Zero is empty and positive values select tiles from 1. Spawns use actor and zero-based cell x,y. A level has at most one spawn per actor. See [maps.ts](../src/maps.ts) and [Lantern Maze](../examples/maze.pocket).

## Board eligibility

Filter on native first, including nested inputs and inactive scripts. Exclude custom sheets and maps. Use numeric comparisons and numeric assignments and calls. Use pitch for the mono buzzer. D9 needs an extra button. Save slots store 0–65535, shared between device games. Start with simulator-only testing for saves. The compiler checks definitions, limits named numeric variables to 16, limits expanded work to 384 operations and bounds call depth at 8. A repeat with an expression counts at its maximum. Avoid recursive calls. See [XIAO.md](../XIAO.md) for equipment and [HARDWARE.md](../HARDWARE.md) for physical checks.

An example marked xiao passed source generation for the handheld profile. This does not measure flash usage, compile ARM firmware or verify hardware. The game object budget is 2 KiB, static RAM limit 192 KiB and UF2 payload limit 1536 KiB. Simulator examples use a feature rejected by nativeInfo. Inspect the diagnostic before adapting a project. Keep unsupported behaviour explicit.

## Retrieve and validate

1. Read index.json. Filter on languageVersion, hardware, difficulty and task. Match query words against search, giving extra weight to matching tags, requiredOpcodes and categories. Resolve path relative to the index. Load the closest one or two examples.
2. Supply SYSTEM_PROMPT.md, just the relevant spec entries and those examples to the model. For an edit, also provide the student's existing game. Ask for the full updated JSON. Keep the student's original until the replacement passes validation.
3. From the repository root on Node 22.18+, use the actual validator, simulator and, when requested, compiler.

```js
import {readFileSync} from "node:fs";
import {decode} from "./src/model.ts";
import {Machine} from "./src/engine.ts";
import {makeCompiler} from "./src/compiler.ts";

const sample = JSON.parse(readFileSync("ai/examples/dpad.json","utf8"));
const game = decode(sample.expectedProject);
const sim = new Machine(game);
for(let i=0;i<3;i++) sim.step(new Set(["Right"]));
if(sim.pilot.x!==66) throw Error("Unexpected position");
const firmwareSource = makeCompiler()(game,true).sketch;
```

## Maintaining the corpus

Copy a nearby example into examples/ with a unique lowercase kebab-case id matching its filename. Include request, description, difficulty (beginner, intermediate or advanced), sorted unique categories, searchable tags, sorted requiredOpcodes including nested expressions, initialProject (null for creation), expectedProject, expectedBehaviour, hardware and languageVersion. Write the expected outcomes independently. Each replay segment holds buttons for ticks more frames, then checks every key in expect. Zero ticks checks startup. Use an empty button array to release. Observation keys are defined by snapshot in validate.mjs. Extend it for new capabilities. Include failure paths and boundary cases.

Run `npm run generate:language` to regenerate language.json and index.json. Run `npm run validate:examples` for validator, simulator and native eligibility checks. Run `npm run check:language` for the same checks plus byte-level drift detection. The initial coverage exceptions in legacy-coverage.json are for operations predating the corpus. Never add exceptions for new opcodes. See [AGENTS.md](../AGENTS.md) for the review policy. Netlify publishes the public guide, prompt, specification, index and examples under /ai/ after validation. Source links in this guide refer to the GitHub repository.
