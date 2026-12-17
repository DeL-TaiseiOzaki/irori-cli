import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Schema.js
var Schema_exports = {};
__export(Schema_exports, {
  toJsonSchema: () => toJsonSchema
});
function toJsonSchema(schema, options = {}) {
  const result = external_exports.toJSONSchema(schema, {
    io: options.io ?? "output",
    unrepresentable: "any",
    override: (ctx) => {
      const type = ctx.zodSchema._zod?.def?.type;
      if (type === "bigint" || type === "date")
        ctx.jsonSchema.type = "string";
    }
  });
  delete result.$schema;
  return result;
}

export {
  toJsonSchema,
  Schema_exports
};
