// Bundle the static release into a file that also works from a USB stick.
import { readFileSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync("dist/" + p, "utf8");
const license = readFileSync("THIRD-PARTY.txt", "utf8");
writeFileSync("dist/THIRD-PARTY.txt", license);
let script = "";
const html = read("index.html")
  .replace(/<script [^>]*src="\/?([^"]+)"[^>]*><\/script>/g, (_, src) => {
    script += read(src).replace(/<\/script/gi, "<\\/script");
    return "";
  })
  .replace(
    /<link rel="stylesheet"[^>]*href="\/?([^"]+)"[^>]*>/g,
    (_, href) => "<style>" + read(href) + "</style>",
  );
if (!script) throw Error("Missing application script");
writeFileSync(
  "dist/PocketBlocks.html",
  html
    .replace(
      "</head>",
      () => '<template id="licenses">' + license + "</template></head>",
    )
    .replace(
      "</body>",
      () => '<script type="module">' + script + "</script></body>",
    ),
);
