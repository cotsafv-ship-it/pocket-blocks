import {specs} from "../src/model.ts";

// Use the real palette schema, including empty nested slots and default fields.
export const catalogue=Object.entries(specs).map(([op,[,,slots,,native]])=>{
  const args=slots.map(s=>Array.isArray(s)?s[0]:typeof s==="object"?s.value:
    s==="{}"?[]:s==="?"||s==="~"?null:typeof s==="string"&&s.startsWith("@")?s.slice(1):s);
  return {op,block:[op,...args],native};
});
