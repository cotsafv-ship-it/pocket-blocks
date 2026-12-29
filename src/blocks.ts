import * as B from "blockly/core";
import * as en from "blockly/msg/en";
import {
  specs,
  colors, sockets, output,
  event,
  profile,
  type Op,
  type Stack,
  type Instruction,
} from "./model.ts";

B.setLocale(en);
const ops = Object.keys(specs) as Op[];
const prefix = "pocket_";
B.common.defineBlocksWithJsonArray(
  ops.map((op) => {
    const { label, group, fields } = specs[op];
    const args: object[] = fields.map((field, index) => {
        const name = "v" + index;
        return "min" in field
          ? {
              type: "field_number",
              name,
              value: field.value,
              min: field.min,
              max: field.max,
              precision: 1,
            }
          : {
              type: "field_dropdown",
              name,
              options: field.map((value) => [value, value]),
            };
      });
    if (op === "compare") args.unshift({type:"input_value", name:"number", check:"Number"});
    if (op === "branch") args.push({type:"input_value", name:"test", check:"Boolean"});
    const body = (name: string) => [{type:"input_statement", name}];
    return {
      type: prefix + op,
      message0: label,
      args0: args,
      ...(op === "repeat" ? {message1:"%1", args1:body("body")} : {}),
      ...(op === "branch" ? {message1:"%1", args1:body("yes"),
        message2:"else", message3:"%1", args3:body("no")} : {}),
      colour: colors[group],
      inputsInline: true,
      ...(output(op) ? {output: output(op)} : {
        ...(event(op) ? {} : { previousStatement: null }),
        nextStatement: null,
      }),
      hat: event(op) ? "cap" : undefined,
    };
  }),
);
const groups = {
  Events: ["start", "tick"],
  Motion: ops.filter((k) => specs[k].group === "Motion"),
  Board: ["led"],
  Control: ["repeat","branch"],
  Sensing: ["pressed"],
  Operators: ["compare"],
  Variables: ["read","set","add"],
  "More events": ops.filter((k) => event(k) && k !== "start" && k !== "tick"),
  Looks: ["scene", "show"],
  Game: ["score", "life", "hud", "end"],
  Sound: ["tone"],
};
const toolbox = {
  kind: "flyoutToolbox",
  contents: Object.entries(groups).flatMap(([group, items]) => [
    { kind: "label", text: group, webClass: "section", gap: 14 },
    ...items.map((op) => ({ kind: "block", type: prefix + op, gap: 16 })),
  ]),
};
const theme = B.Theme.defineTheme("pocket", {
  name: "pocket",
  base: B.Themes.Zelos,
  fontStyle: { family: "Segoe UI, sans-serif", weight: "600", size: 16 },
  startHats: true,
  componentStyles: {
    workspaceBackgroundColour: "transparent",
    flyoutBackgroundColour: "#ffffff",
    flyoutOpacity: 1,
    scrollbarColour: "#949cb8",
    scrollbarOpacity: 0.45,
  },
});
function scale() {
  return innerWidth >= 1390 ? 0.73 : innerWidth >= 1250 ? 0.66 : 0.61;
}
export function mount(host: HTMLElement, onEdit: () => void) {
  const ws = B.inject(host, {
    toolbox,
    theme,
    renderer: "zelos",
    sounds: false,
    trashcan: false,
    comments: false,
    collapse: false,
    disable: false,
    maxBlocks: profile.maxBlocks,
    media: "./media/",
    zoom: {
      startScale: scale(),
      maxScale: 1.3,
      minScale: 0.38,
      scaleSpeed: 1.12,
      pinch: true,
      wheel: false,
    },
    move: { scrollbars: true, drag: true, wheel: true },
  });
  new ResizeObserver(() => B.svgResize(ws)).observe(host);
  ws.addChangeListener((e) => {
    if (
      !e.isUiEvent &&
      e.type !== B.Events.FINISHED_LOADING &&
      !ws.isDragging()
    )
      onEdit();
  });
  return ws;
}
/** Read only named fields. Unattached actions remain editable but never run. */
export function read(ws: B.WorkspaceSvg): Stack[] {
  function chain(top: B.Block | null): Instruction[] {
    const code: Instruction[] = [];
    for (let b: B.Block | null = top; b; b = b.getNextBlock()) {
      const op = b.type.slice(prefix.length) as Op;
      const args = specs[op].fields.map((_, index) =>
        b!.getFieldValue("v" + index),
      );
      const nested = sockets(op).map((name) => {
        const list = chain(b!.getInputTargetBlock(name));
        return name === "test" || name === "number" ? list[0] ?? null : list;
      });
      code.push([op, ...args, ...nested] as Instruction);
    }
    return code;
  }
  return ws.getTopBlocks(true).map((top) => {
    const { x, y } = top.getRelativeToSurfaceXY();
    return { x: Math.round(x), y: Math.round(y), code:chain(top) };
  });
}
export function load(ws: B.WorkspaceSvg, stacks: Stack[]) {
  B.Events.disable();
  try {
    ws.clear();
    function build(code: Instruction[]): B.serialization.blocks.State | undefined {
      let next: B.serialization.blocks.State | undefined;
      for (const [op, ...values] of code.slice().reverse()) {
        const inputs: Record<string, {block: B.serialization.blocks.State}> = {};
        const n = specs[op].fields.length;
        sockets(op).forEach((key, i) => {
          const value = values[n + i];
          if (!value) return;
          const block = build(key === "test" || key === "number"
            ? [value as Instruction] : value as Instruction[]);
          if (block) inputs[key] = {block};
        });
        next = {
          type: prefix + op, inputs,
          fields: Object.fromEntries(values.slice(0,n).map((v, i) => ["v" + i, v])),
          ...(next ? { next: { block: next } } : {}),
        };
      }
      return next;
    }
    for (const { x, y, code } of stacks) {
      const next = build(code);
      if (next) B.serialization.blocks.append({ ...next, x, y }, ws);
    }
    ws.clearUndo();
  } finally {
    B.Events.enable();
  }
  ws.setScale(scale());
  ws.getFlyout()?.scrollToStart();
  ws.scroll(0, 0);
}
export function center(ws: B.WorkspaceSvg) {
  ws.zoomToFit();
  ws.scrollCenter();
}
