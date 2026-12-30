import {matching,modes} from "../src/palette.ts";
import {catalogue} from "./catalogue.mjs";
import {spec} from "../src/model.ts";

export function supportMatrix(){
  const choices=modes.map(mode=>({mode,ops:new Set(matching(mode,false))}));
  const rows=catalogue.map(({op,native})=>{
    const [group,label]=spec(op);
    const caveats={
      soundFx:"Pitch only on board",effectBy:"Pitch only on board",
      assign:"Numeric values on board",variable:"16 numeric names on board",
      call:"Single numeric input on board",compare:"Legacy import",repeat:"1 to 16",
      clone:"16 live clones",hit:"One dispatch per participant per frame",
      miss:"Anchor leaves bounds",tile:"Solid rectangular strip",loud:"Simulated level",
      user:"Local nickname",colour:"Previous rendered frame",colours:"Previous rendered frame",
      tone:"One voice on device",beep:"100 to 8000 Hz",argument:"One input",
      ask:"Local text entry",set:"Bounded number",stop:"Stops scripts"
    };
    const note=caveats[op]??(group==="Lists"?"128 items":group==="My Blocks"?"Depth 8":
      !native?"Simulator only":"See budgets");
    return "| "+[op,group,label.replace(/%\d/g,"…"),choices.find(c=>c.ops.has(op))?.mode??"Load","Yes",
      native?"C++":"No","Default","Round trip","No",note].join(" | ")+" |";
  });
  return [
    "# Block support", "",
    "Generated from the editor registry with `node tests/support.mjs > BLOCK_SUPPORT.md`.",
    "The catalogue has "+rows.length+" entries including legacy import. "+catalogue.filter(c=>c.native).length+" have a native default.",
    "",
    "The editor column lists the first toolbox level that offers each block. Higher levels include the lower levels. Load means a legacy block can be opened and edited. "+choices.map(c=>c.mode+" "+c.ops.size).join(" · ")+".",
    "",
    "Default covers validation, simulation or reporter evaluation, and native acceptance or explicit rejection. Round trip covers Blockly import, an edit and export in Chrome. These labels describe test coverage. See DEVELOPMENT_STATUS.md for run results. They do not imply exhaustive gameplay testing.",
    "",
    "C++ means the default program has a host syntax test. Browser-only nested expressions, string assignments, pan, missing definitions, recursion and over-budget programs block firmware export. ARM builds exercise five examples. No physical device verification is recorded.",
    "",
    "## Budgets", "",
    "The editor supports 512 nodes per project, 12 levels, up to eight sprites and two MiB imports. The board accepts 384 expanded operations across all scripts including both branches and expanded procedure calls. Its variable bank holds 16 numbers. See HARDWARE.md and TESTING.md.",
    "",
    "| Opcode | Category | Block | Editor | Simulator | Board | Automated | Browser | Physical | Limit |",
    "|---|---|---|---|---|---|---|---|---|---|",...rows,""
  ].join("\n");
}
if(process.argv[1]?.endsWith("/support.mjs"))process.stdout.write(supportMatrix());
