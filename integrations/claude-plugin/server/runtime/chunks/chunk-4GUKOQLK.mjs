import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  importCli
} from "./chunk-7KRHJWMR.mjs";
import {
  toCommands
} from "./chunk-JTMPXX5F.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Typegen.js
var Typegen_exports = {};
__export(Typegen_exports, {
  fromCli: () => fromCli,
  generate: () => generate
});
import fs from "node:fs/promises";
async function generate(input, output) {
  const cli = await importCli(input);
  await fs.writeFile(output, fromCli(cli));
}
function fromCli(cli) {
  const commands = toCommands.get(cli);
  if (!commands)
    throw new Error("No commands registered on this CLI instance");
  const entries = collectEntries(commands, []);
  const lines = ["declare module 'incur' {", "  interface Register {", "    commands: {"];
  for (const { name, args, options } of entries)
    lines.push(`      '${name}': { args: ${schemaToType(args)}; options: ${schemaToType(options)} }`);
  lines.push("    }", "  }", "}", "");
  return lines.join("\n");
}
function collectEntries(commands, prefix) {
  const result = [];
  for (const [name, entry] of commands) {
    const path = [...prefix, name];
    if ("_group" in entry && entry._group) {
      if (entry.root)
        result.push({ name: path.join(" "), args: entry.root.args, options: entry.root.options });
      result.push(...collectEntries(entry.commands, path));
    } else
      result.push({ name: path.join(" "), args: entry.args, options: entry.options });
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}
function schemaToType(schema) {
  if (!schema)
    return "{}";
  const json = external_exports.toJSONSchema(schema);
  const defs = json.$defs ?? {};
  const properties = json.properties;
  if (!properties || Object.keys(properties).length === 0)
    return "{}";
  const required = new Set(json.required ?? []);
  const entries = Object.entries(properties).map(([key, value]) => `${key}${required.has(key) ? "" : "?"}: ${resolveType(value, defs)}`);
  return `{ ${entries.join("; ")} }`;
}
function resolveType(schema, defs) {
  if (schema.$ref) {
    const ref = schema.$ref.replace("#/$defs/", "");
    const resolved = defs[ref];
    if (resolved)
      return resolveType(resolved, defs);
    return "unknown";
  }
  if ("const" in schema)
    return JSON.stringify(schema.const);
  if (schema.enum)
    return schema.enum.map((v) => JSON.stringify(v)).join(" | ");
  if (schema.anyOf)
    return schema.anyOf.map((s) => resolveType(s, defs)).join(" | ");
  const type = schema.type;
  if (Array.isArray(type))
    return type.map((t) => t === "null" ? "null" : resolveType({ ...schema, type: t }, defs)).join(" | ");
  switch (type) {
    case "string":
      return "string";
    case "number":
    case "integer":
      return "number";
    case "boolean":
      return "boolean";
    case "null":
      return "null";
    case "array": {
      const items = schema.items;
      const itemType = items ? resolveType(items, defs) : "unknown";
      return itemType.includes(" | ") ? `(${itemType})[]` : `${itemType}[]`;
    }
    case "object": {
      const properties = schema.properties;
      if (!properties || Object.keys(properties).length === 0)
        return "{}";
      const required = new Set(schema.required ?? []);
      const entries = Object.entries(properties).map(([key, value]) => `${key}${required.has(key) ? "" : "?"}: ${resolveType(value, defs)}`);
      return `{ ${entries.join("; ")} }`;
    }
    default:
      return "unknown";
  }
}

export {
  generate,
  fromCli,
  Typegen_exports
};
