import {copyFileSync,cpSync,mkdirSync} from "node:fs";
mkdirSync("dist/ai",{recursive:true});
for(const name of ["language.json","index.json","README.md","SYSTEM_PROMPT.md"])
  copyFileSync("ai/"+name,"dist/ai/"+name);
cpSync("ai/examples","dist/ai/examples",{recursive:true});
