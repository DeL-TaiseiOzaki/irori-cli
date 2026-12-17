import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  builtinCommands
} from "./chunk-I7UIWQ2Z.mjs";
import {
  defaultEnvSource
} from "./chunk-DTQHEZHZ.mjs";
import {
  toKebab
} from "./chunk-BQBKTT7P.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Help.js
var Help_exports = {};
__export(Help_exports, {
  formatCommand: () => formatCommand,
  formatRoot: () => formatRoot,
  globalFlags: () => globalFlags
});
function formatRoot(name, options = {}) {
  const { aliases, configFlag, description, globals, hideBuiltins, hideSkills = false, hideUpdate = false, version, commands = [], root = false } = options;
  const lines = [];
  const title = version ? `${name}@${version}` : name;
  lines.push(description ? `${title} \u2014 ${description}` : title);
  lines.push("");
  lines.push(`Usage: ${name} <command>`);
  if (aliases?.length)
    lines.push(`Aliases: ${aliases.join(", ")}`);
  if (commands.length > 0) {
    lines.push("");
    lines.push("Commands:");
    const maxLen = Math.max(...commands.map((c) => c.name.length));
    for (const cmd of commands) {
      if (cmd.description) {
        const padding = " ".repeat(maxLen - cmd.name.length);
        lines.push(`  ${cmd.name}${padding}  ${cmd.description}`);
      } else
        lines.push(`  ${cmd.name}`);
    }
  }
  lines.push(...globalOptionsLines(root, configFlag, globals, hideBuiltins, hideSkills, hideUpdate));
  return lines.join("\n");
}
function formatCommand(name, options = {}) {
  const { alias, aliases, configFlag, description, globals, hideBuiltins, hideSkills = false, hideUpdate = false, version, args, env, envSource, hint, root = false, options: opts, examples } = options;
  const lines = [];
  const title = version ? `${name}@${version}` : name;
  lines.push(description ? `${title} \u2014 ${description}` : title);
  lines.push("");
  const { usage } = options;
  if (usage && usage.length > 0) {
    const usageLines = usage.map((u) => {
      const parts = [];
      if (u.prefix)
        parts.push(u.prefix);
      parts.push(name);
      if (u.args)
        for (const key of Object.keys(u.args))
          parts.push(`<${key}>`);
      if (u.options)
        for (const key of Object.keys(u.options))
          parts.push(`--${key} <${key}>`);
      if (u.suffix)
        parts.push(u.suffix);
      return parts.join(" ");
    });
    const pad = " ".repeat("Usage: ".length);
    lines.push(`Usage: ${usageLines[0]}`);
    for (const line of usageLines.slice(1))
      lines.push(`${pad}${line}`);
  } else {
    const synopsis = buildSynopsis(name, args);
    const commandSuffix = options.commands && options.commands.length > 0 ? " | <command>" : "";
    lines.push(`Usage: ${synopsis}${opts ? " [options]" : ""}${commandSuffix}`);
  }
  if (aliases?.length)
    lines.push(`Aliases: ${aliases.join(", ")}`);
  if (args) {
    const entries = argsEntries(args);
    if (entries.length > 0) {
      lines.push("");
      lines.push("Arguments:");
      const maxLen = Math.max(...entries.map((e) => e.name.length));
      for (const entry of entries)
        lines.push(`  ${entry.name}${" ".repeat(maxLen - entry.name.length)}  ${entry.description}`);
    }
  }
  if (opts) {
    const entries = optionEntries(opts, alias);
    if (entries.length > 0) {
      lines.push("");
      lines.push("Options:");
      const maxLen = Math.max(...entries.map((e) => e.flag.length));
      for (const entry of entries) {
        const padding = " ".repeat(maxLen - entry.flag.length);
        const prefix = entry.deprecated ? "[deprecated] " : "";
        const desc = entry.defaultValue !== void 0 ? `${prefix}${entry.description} (default: ${entry.defaultValue})` : `${prefix}${entry.description}`;
        lines.push(`  ${entry.flag}${padding}  ${desc}`);
      }
    }
  }
  if (examples && examples.length > 0) {
    lines.push("");
    lines.push("Examples:");
    const maxLen = Math.max(...examples.map((e) => (e.command ? `${name} ${e.command}` : name).length));
    for (const ex of examples) {
      const cmd = ex.command ? `${name} ${ex.command}` : name;
      if (ex.description)
        lines.push(`  ${cmd}${" ".repeat(maxLen - cmd.length)}  # ${ex.description}`);
      else
        lines.push(`  ${cmd}`);
    }
  }
  if (hint) {
    lines.push("");
    lines.push(hint);
  }
  const { commands } = options;
  if (commands && commands.length > 0) {
    lines.push("");
    lines.push("Commands:");
    const maxLen = Math.max(...commands.map((c) => c.name.length));
    for (const cmd of commands) {
      if (cmd.description) {
        const padding = " ".repeat(maxLen - cmd.name.length);
        lines.push(`  ${cmd.name}${padding}  ${cmd.description}`);
      } else
        lines.push(`  ${cmd.name}`);
    }
  }
  if (!options.hideGlobalOptions)
    lines.push(...globalOptionsLines(root, configFlag, globals, hideBuiltins, hideSkills, hideUpdate));
  if (env) {
    const entries = envEntries(env);
    if (entries.length > 0) {
      lines.push("");
      lines.push("Environment Variables:");
      const maxLen = Math.max(...entries.map((e) => e.name.length));
      for (const entry of entries) {
        const padding = " ".repeat(maxLen - entry.name.length);
        const parts = [entry.description];
        const source = envSource ?? defaultEnvSource();
        if (entry.name in source)
          parts.push(`set: ${redact(source[entry.name])}`);
        if (entry.defaultValue !== void 0)
          parts.push(`default: ${entry.defaultValue}`);
        const desc = parts.length > 1 ? `${parts[0]} (${parts.slice(1).join(", ")})` : parts[0];
        lines.push(`  ${entry.name}${padding}  ${desc}`);
      }
    }
  }
  return lines.join("\n");
}
function buildSynopsis(name, args) {
  if (!args)
    return name;
  const parts = [name];
  for (const [key, schema] of Object.entries(args.shape)) {
    const type = resolveTypeName(schema);
    const label = (type.includes("|") ? type : key) + (type === "array" ? "..." : "");
    parts.push(schema._zod.optout === "optional" ? `[${label}]` : `<${label}>`);
  }
  return parts.join(" ");
}
function argsEntries(schema) {
  const entries = [];
  for (const [key, field] of Object.entries(schema.shape))
    entries.push({ name: key, description: field.description ?? "" });
  return entries;
}
function envEntries(schema) {
  const entries = [];
  for (const [key, field] of Object.entries(schema.shape)) {
    const defaultValue = extractDefault(field);
    entries.push({ name: key, description: field.description ?? "", defaultValue });
  }
  return entries;
}
function optionEntries(schema, alias) {
  const entries = [];
  for (const [key, field] of Object.entries(schema.shape)) {
    const type = resolveTypeName(field);
    const short = alias?.[key];
    const kebab = toKebab(key);
    const valueHint = type === "boolean" ? "" : ` <${type}>`;
    const flag = short ? `--${kebab}, -${short}${valueHint}` : `--${kebab}${valueHint}`;
    let defaultValue = extractDefault(field);
    if (type === "boolean" && defaultValue === false)
      defaultValue = void 0;
    const deprecated = extractDeprecated(field);
    entries.push({ flag, description: field.description ?? "", defaultValue, deprecated });
  }
  return entries;
}
function resolveTypeName(schema) {
  if (isCountSchema(schema))
    return "count";
  const unwrapped = unwrap(schema);
  if (unwrapped instanceof external_exports.ZodString)
    return "string";
  if (unwrapped instanceof external_exports.ZodNumber)
    return "number";
  if (unwrapped instanceof external_exports.ZodBoolean)
    return "boolean";
  if (unwrapped instanceof external_exports.ZodArray)
    return "array";
  if (unwrapped instanceof external_exports.ZodEnum) {
    const values = Object.values(unwrapped._zod.def.entries);
    return values.join("|");
  }
  if (unwrapped instanceof external_exports.ZodUnion) {
    const options = unwrapped._zod?.def?.options;
    if (options?.every((o) => o instanceof external_exports.ZodLiteral)) {
      const values = options.map((o) => String(o._zod.def.values[0]));
      return values.join("|");
    }
  }
  return "value";
}
function isCountSchema(schema) {
  const s = schema;
  return typeof s?.meta === "function" && s.meta()?.count === true;
}
function unwrap(schema) {
  if (schema instanceof external_exports.ZodOptional)
    return unwrap(schema.unwrap());
  if (schema instanceof external_exports.ZodDefault)
    return unwrap(schema.removeDefault());
  if (schema instanceof external_exports.ZodNullable)
    return unwrap(schema.unwrap());
  if (schema instanceof external_exports.ZodUnion) {
    const options = schema.options.filter((option) => !(option instanceof external_exports.ZodNull) && !(option instanceof external_exports.ZodUndefined));
    if (options.length === 1)
      return unwrap(options[0]);
  }
  return schema;
}
function extractDefault(schema) {
  if (schema instanceof external_exports.ZodDefault) {
    const raw = schema._def.defaultValue;
    const value = typeof raw === "function" ? raw() : raw;
    if (Array.isArray(value) && value.length === 0)
      return void 0;
    return value;
  }
  if (schema instanceof external_exports.ZodOptional)
    return extractDefault(schema.unwrap());
  return void 0;
}
function extractDeprecated(schema) {
  const meta = schema?.meta?.();
  return meta?.deprecated === true ? true : void 0;
}
function globalOptionsLines(root = false, configFlag, globals, hideBuiltins = [], hideSkills = false, hideUpdate = false) {
  const lines = [];
  if (root) {
    const builtins = builtinCommands.filter((b) => !hideBuiltins.includes(b.name) && (!hideSkills || b.name !== "skills")).flatMap((b) => {
      if (!b.subcommands)
        return [{ name: b.name, desc: b.description }];
      if (b.subcommands.length === 1)
        return [
          { name: `${b.name} ${b.subcommands[0].name}`, desc: b.subcommands[0].description }
        ];
      const names = b.subcommands.map((s) => s.name).join(", ");
      return [{ name: b.name, desc: `${b.description} (${names})` }];
    });
    const maxCmd = Math.max(...builtins.map((b) => b.name.length));
    if (builtins.length > 0)
      lines.push("", "Integrations:", ...builtins.map((b) => `  ${b.name}${" ".repeat(maxCmd - b.name.length)}  ${b.desc}`));
  }
  if (globals) {
    const entries = optionEntries(globals.schema, globals.alias);
    if (entries.length > 0) {
      const maxLen2 = Math.max(...entries.map((e) => e.flag.length));
      lines.push("", "Custom Global Options:", ...entries.map((entry) => {
        const padding = " ".repeat(maxLen2 - entry.flag.length);
        const prefix = entry.deprecated ? "[deprecated] " : "";
        const desc = entry.defaultValue !== void 0 ? `${prefix}${entry.description} (default: ${entry.defaultValue})` : `${prefix}${entry.description}`;
        return `  ${entry.flag}${padding}  ${desc}`;
      }));
    }
  }
  const flags = globalFlags(root, configFlag, hideUpdate);
  const maxLen = Math.max(...flags.map((f) => f.flag.length));
  lines.push("", "Global Options:", ...flags.map((f) => `  ${f.flag}${" ".repeat(maxLen - f.flag.length)}  ${f.desc}`));
  return lines;
}
function globalFlags(root, configFlag, hideUpdate = false) {
  return [
    ...configFlag ? [{ flag: `--${configFlag} <path>`, desc: "Load JSON option defaults from a file" }] : [],
    {
      flag: "--filter-output <keys>",
      desc: "Filter output by key paths (e.g. foo,bar.baz,a[0,3])"
    },
    { flag: "--format <toon|json|yaml|md|jsonl>", desc: "Output format" },
    { flag: "--help", desc: "Show help" },
    { flag: "--json", desc: "Shorthand for --format json" },
    { flag: "--llms, --llms-full", desc: "Print LLM-readable manifest" },
    ...root ? [{ flag: "--mcp", desc: "Start as MCP stdio server" }] : [],
    ...configFlag ? [{ flag: `--no-${configFlag}`, desc: "Disable JSON option defaults for this run" }] : [],
    { flag: "--schema", desc: "Show JSON Schema for command" },
    { flag: "--token-count", desc: "Print token count of output (instead of output)" },
    { flag: "--token-limit <n>", desc: "Limit output to n tokens" },
    { flag: "--token-offset <n>", desc: "Skip first n tokens of output" },
    { flag: "--full-output", desc: "Show full output envelope" },
    ...root && !hideUpdate ? [{ flag: "--update", desc: "Update to latest version" }] : [],
    ...root ? [{ flag: "--version", desc: "Show version" }] : []
  ].sort((a, b) => a.flag.localeCompare(b.flag));
}
function redact(value) {
  if (value.length <= 4)
    return "****";
  return `****${value.slice(-4)}`;
}

export {
  formatRoot,
  formatCommand,
  globalFlags,
  Help_exports
};
