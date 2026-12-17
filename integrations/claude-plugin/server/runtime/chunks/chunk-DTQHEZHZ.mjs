import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  isRecord,
  toKebab
} from "./chunk-BQBKTT7P.mjs";
import {
  ParseError,
  ValidationError
} from "./chunk-LIE3NN44.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Parser.js
var Parser_exports = {};
__export(Parser_exports, {
  defaultEnvSource: () => defaultEnvSource,
  parse: () => parse,
  parseDefaults: () => parseDefaults,
  parseEnv: () => parseEnv,
  parseGlobals: () => parseGlobals,
  zodParse: () => zodParse
});
function parse(argv, options = {}) {
  const { args: argsSchema, options: optionsSchema, alias, defaults } = options;
  const optionNames = createOptionNames(optionsSchema, alias);
  let positionals = [];
  const rawArgvOptions = {};
  const candidates = [];
  const lastBoolean = /* @__PURE__ */ new Map();
  function setBoolean(name, flagIndex, value) {
    rawArgvOptions[name] = value;
    lastBoolean.set(name, flagIndex);
  }
  function setBooleanCandidate(name, flagIndex) {
    setBoolean(name, flagIndex, true);
    const next = argv[flagIndex + 1];
    if (next !== "true" && next !== "false")
      return false;
    candidates.push({ index: positionals.length, name, value: next === "true", flagIndex });
    positionals.push(next);
    return true;
  }
  let i = 0;
  while (i < argv.length) {
    const token = argv[i];
    if (token === "--") {
      positionals.push(...argv.slice(i + 1));
      break;
    } else if (token.startsWith("--no-") && token.length > 5) {
      const name = normalizeOptionName(token.slice(5), optionNames);
      if (!name)
        throw new ParseError({ message: `Unknown flag: ${token}` });
      setBoolean(name, i, false);
      i++;
    } else if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        const raw = token.slice(2, eqIdx);
        const name = normalizeOptionName(raw, optionNames);
        if (!name)
          throw new ParseError({ message: `Unknown flag: --${raw}` });
        setOption(rawArgvOptions, name, token.slice(eqIdx + 1), optionsSchema);
        if (isBooleanOption(name, optionsSchema))
          lastBoolean.set(name, i);
        i++;
      } else {
        const name = normalizeOptionName(token.slice(2), optionNames);
        if (!name)
          throw new ParseError({ message: `Unknown flag: ${token}` });
        if (isCountOption(name, optionsSchema)) {
          rawArgvOptions[name] = (rawArgvOptions[name] ?? 0) + 1;
          i++;
        } else if (isBooleanOption(name, optionsSchema)) {
          i += setBooleanCandidate(name, i) ? 2 : 1;
        } else {
          const value = argv[i + 1];
          if (value === void 0)
            throw new ParseError({ message: `Missing value for flag: ${token}` });
          setOption(rawArgvOptions, name, value, optionsSchema);
          i += 2;
        }
      }
    } else if (token.startsWith("-") && !token.startsWith("--") && token.length >= 2) {
      const chars = token.slice(1);
      for (let j = 0; j < chars.length; j++) {
        const short = chars[j];
        const name = optionNames.aliasToName.get(short);
        if (!name)
          throw new ParseError({ message: `Unknown flag: -${short}` });
        const isLast = j === chars.length - 1;
        if (!isLast) {
          if (isCountOption(name, optionsSchema)) {
            rawArgvOptions[name] = (rawArgvOptions[name] ?? 0) + 1;
          } else if (isBooleanOption(name, optionsSchema)) {
            setBoolean(name, i, true);
          } else {
            throw new ParseError({
              message: `Non-boolean flag -${short} must be last in a stacked alias`
            });
          }
        } else if (isCountOption(name, optionsSchema)) {
          rawArgvOptions[name] = (rawArgvOptions[name] ?? 0) + 1;
        } else if (isBooleanOption(name, optionsSchema)) {
          if (setBooleanCandidate(name, i))
            i++;
        } else {
          const value = argv[i + 1];
          if (value === void 0)
            throw new ParseError({ message: `Missing value for flag: -${short}` });
          setOption(rawArgvOptions, name, value, optionsSchema);
          i++;
        }
      }
      i++;
    } else {
      positionals.push(token);
      i++;
    }
  }
  const keys = argsSchema ? Object.keys(argsSchema.shape) : [];
  const variadic = keys.length > 0 && isArrayField(keys.at(-1), argsSchema);
  if (!variadic) {
    const consumed = /* @__PURE__ */ new Set();
    for (const candidate of candidates) {
      if (positionals.length - consumed.size <= keys.length)
        break;
      consumed.add(candidate.index);
      if (lastBoolean.get(candidate.name) === candidate.flagIndex)
        rawArgvOptions[candidate.name] = candidate.value;
    }
    positionals = positionals.filter((_, index) => !consumed.has(index));
  }
  const rawArgs = {};
  for (let j = 0; j < keys.length; j++) {
    const key = keys[j];
    if (isArrayField(key, argsSchema)) {
      if (j !== keys.length - 1)
        throw new Error(`Variadic arg "${key}" must be the last key in the args schema`);
      const rest = positionals.slice(j);
      if (rest.length > 0)
        rawArgs[key] = rest;
    } else if (positionals[j] !== void 0) {
      rawArgs[key] = positionals[j];
    }
  }
  if (!variadic && positionals.length > keys.length)
    throw new ParseError({ message: `Unexpected argument: ${positionals[keys.length]}` });
  const args = argsSchema ? zodParse(argsSchema, rawArgs) : {};
  const rawDefaults = normalizeOptionDefaults(defaults, optionsSchema, optionNames);
  if (optionsSchema) {
    for (const [name, value] of Object.entries(rawArgvOptions)) {
      rawArgvOptions[name] = coerce(value, name, optionsSchema);
    }
  }
  const mergedOptions = { ...rawDefaults, ...rawArgvOptions };
  const parsedOptions = optionsSchema ? zodParse(optionsSchema, mergedOptions) : {};
  return { args, options: parsedOptions };
}
function createOptionNames(schema, alias) {
  const aliasToName = /* @__PURE__ */ new Map();
  if (alias)
    for (const [name, short] of Object.entries(alias))
      aliasToName.set(short, name);
  const knownOptions = new Set(schema ? Object.keys(schema.shape) : []);
  const kebabToCamel = /* @__PURE__ */ new Map();
  for (const name of knownOptions) {
    const kebab = toKebab(name);
    if (kebab !== name)
      kebabToCamel.set(kebab, name);
  }
  return { aliasToName, kebabToCamel, knownOptions };
}
function normalizeOptionName(raw, options) {
  const name = options.kebabToCamel.get(raw) ?? raw;
  return options.knownOptions.has(name) ? name : void 0;
}
function parseDefaults(defaults, schema) {
  const normalized = normalizeOptionDefaults(defaults, schema, createOptionNames(schema, void 0));
  if (!schema)
    return normalized;
  return zodParse(pick(schema, Object.keys(normalized)), normalized);
}
function pick(schema, keys) {
  return external_exports.object(Object.fromEntries(keys.map((key) => [key, schema.shape[key]])));
}
function normalizeOptionDefaults(defaults, schema, optionNames) {
  if (defaults === void 0)
    return {};
  if (!isRecord(defaults))
    throw new ParseError({
      message: "Invalid config section: expected an object of option defaults"
    });
  if (!schema) {
    const [first] = Object.keys(defaults);
    if (first)
      throw new ParseError({ message: `Unknown config option: ${first}` });
    return {};
  }
  const normalized = {};
  for (const [rawName, value] of Object.entries(defaults)) {
    const name = normalizeOptionName(rawName, optionNames);
    if (!name)
      throw new ParseError({ message: `Unknown config option: ${rawName}` });
    normalized[name] = value;
  }
  return normalized;
}
function unwrap(schema) {
  const def = schema.def;
  if (def.innerType)
    return unwrap(def.innerType);
  if (def.type === "union") {
    const options = def.options.filter((option) => option.def.type !== "null" && option.def.type !== "undefined");
    if (options.length === 1)
      return unwrap(options[0]);
  }
  return schema;
}
function isBooleanOption(name, schema) {
  if (!schema)
    return false;
  const field = schema.shape[name];
  if (!field)
    return false;
  return unwrap(field).constructor.name === "ZodBoolean";
}
function isCountOption(name, schema) {
  if (!schema)
    return false;
  const field = schema.shape[name];
  if (!field)
    return false;
  return typeof field.meta === "function" && field.meta()?.count === true;
}
function isArrayField(name, schema) {
  if (!schema)
    return false;
  const field = schema.shape[name];
  if (!field)
    return false;
  return unwrap(field).constructor.name === "ZodArray";
}
function setOption(raw, name, value, schema) {
  if (isArrayField(name, schema)) {
    const existing = raw[name];
    if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      raw[name] = [value];
    }
  } else {
    raw[name] = value;
  }
}
function zodParse(schema, data) {
  try {
    return schema.parse(data);
  } catch (err) {
    const issues = err?.issues ?? err?.error?.issues ?? [];
    const fieldErrors = issues.map((issue) => ({
      code: issue.code,
      missing: !hasPath(data, issue.path ?? []),
      path: (issue.path ?? []).join("."),
      expected: issue.expected ?? "",
      received: issue.received ?? "",
      message: issue.message ?? ""
    }));
    throw new ValidationError({
      message: issues.map((i) => i.message).join("; ") || "Validation failed",
      fieldErrors,
      cause: err instanceof Error ? err : void 0
    });
  }
}
function hasPath(data, path) {
  if (path.length === 0)
    return true;
  let current = data;
  for (const part of path) {
    if (!isRecord(current) && !Array.isArray(current))
      return false;
    if (!(part in current))
      return false;
    current = current[part];
  }
  return true;
}
function parseEnv(schema, source = defaultEnvSource()) {
  const raw = {};
  for (const [key, field] of Object.entries(schema.shape)) {
    const value = source[key];
    if (value !== void 0)
      raw[key] = coerceEnv(value, field);
  }
  return zodParse(schema, raw);
}
function coerceEnv(value, field) {
  const inner = unwrap(field);
  const typeName = inner.constructor.name;
  if (inner.def.type === "number")
    return Number(value);
  if (typeName === "ZodBoolean")
    return value === "true" || value === "1";
  return value;
}
function coerce(value, name, schema) {
  const field = schema.shape[name];
  if (!field)
    return value;
  const inner = unwrap(field);
  const typeName = inner.constructor.name;
  if (inner.def.type === "number" && typeof value === "string") {
    return Number(value);
  }
  if (typeName === "ZodBoolean" && typeof value === "string") {
    return value === "true";
  }
  return value;
}
function parseGlobals(argv, schema, alias, options = {}) {
  const { command } = options;
  const optionNames = createOptionNames(schema, alias);
  const commandNames = command ? createOptionNames(command.options, command.alias) : void 0;
  const rest = [];
  const rawOptions = {};
  let i = 0;
  while (i < argv.length) {
    const token = argv[i];
    if (token === "--" || commandNames && isUnknownFlag(token, optionNames, commandNames)) {
      for (let j = i; j < argv.length; j++)
        rest.push(argv[j]);
      break;
    }
    if (token.startsWith("--no-") && token.length > 5) {
      const name = normalizeOptionName(token.slice(5), optionNames);
      if (!name) {
        rest.push(token);
      } else {
        rawOptions[name] = false;
      }
      i++;
    } else if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        const raw = token.slice(2, eqIdx);
        const name = normalizeOptionName(raw, optionNames);
        if (!name) {
          rest.push(token);
        } else {
          setOption(rawOptions, name, token.slice(eqIdx + 1), schema);
        }
        i++;
      } else {
        const name = normalizeOptionName(token.slice(2), optionNames);
        if (!name) {
          rest.push(token);
          i++;
          const commandName = commandNames && normalizeOptionName(token.slice(2), commandNames);
          if (commandName && takesValue(commandName, command.options) && i < argv.length) {
            rest.push(argv[i]);
            i++;
          }
        } else if (isCountOption(name, schema)) {
          rawOptions[name] = (rawOptions[name] ?? 0) + 1;
          i++;
        } else if (isBooleanOption(name, schema)) {
          rawOptions[name] = true;
          i++;
        } else {
          const value = argv[i + 1];
          if (value === void 0)
            throw new ParseError({ message: `Missing value for flag: ${token}` });
          setOption(rawOptions, name, value, schema);
          i += 2;
        }
      }
    } else if (token.startsWith("-") && !token.startsWith("--") && token.length >= 2) {
      const chars = token.slice(1);
      let allKnown = true;
      for (let j = 0; j < chars.length; j++) {
        if (!optionNames.aliasToName.has(chars[j]) && !commandNames?.aliasToName.has(chars[j])) {
          allKnown = false;
          break;
        }
      }
      if (!allKnown) {
        rest.push(token);
        i++;
      } else {
        let commandChars = "";
        let commandValue;
        for (let j = 0; j < chars.length; j++) {
          const short = chars[j];
          const name = optionNames.aliasToName.get(short);
          const isLast = j === chars.length - 1;
          if (!name) {
            commandChars += short;
            if (!takesValue(commandNames.aliasToName.get(short), command.options))
              continue;
            if (!isLast)
              throw new ParseError({
                message: `Non-boolean flag -${short} must be last in a stacked alias`
              });
            commandValue = argv[i + 1];
            if (commandValue !== void 0)
              i++;
          } else if (!isLast) {
            if (isCountOption(name, schema)) {
              rawOptions[name] = (rawOptions[name] ?? 0) + 1;
            } else if (isBooleanOption(name, schema)) {
              rawOptions[name] = true;
            } else {
              throw new ParseError({
                message: `Non-boolean flag -${short} must be last in a stacked alias`
              });
            }
          } else if (isCountOption(name, schema)) {
            rawOptions[name] = (rawOptions[name] ?? 0) + 1;
          } else if (isBooleanOption(name, schema)) {
            rawOptions[name] = true;
          } else {
            const value = argv[i + 1];
            if (value === void 0)
              throw new ParseError({ message: `Missing value for flag: -${short}` });
            setOption(rawOptions, name, value, schema);
            i++;
          }
        }
        if (commandChars)
          rest.push(`-${commandChars}`);
        if (commandValue !== void 0)
          rest.push(commandValue);
        i++;
      }
    } else {
      rest.push(token);
      i++;
    }
  }
  if (options.validate === false)
    return { parsed: rawOptions, rest };
  for (const [name, value] of Object.entries(rawOptions))
    rawOptions[name] = coerce(value, name, schema);
  const target = options.validate === "passed" ? pick(schema, Object.keys(rawOptions)) : schema;
  const parsed = zodParse(target, rawOptions);
  return { parsed, rest };
}
function isUnknownFlag(token, globals, command) {
  if (token.startsWith("--")) {
    if (token.startsWith("--no-") || token.includes("="))
      return false;
    const raw = token.slice(2);
    return !normalizeOptionName(raw, globals) && !normalizeOptionName(raw, command);
  }
  if (!token.startsWith("-") || token.length < 2)
    return false;
  for (const short of token.slice(1))
    if (!globals.aliasToName.has(short) && !command.aliasToName.has(short))
      return true;
  return false;
}
function takesValue(name, schema) {
  return !isCountOption(name, schema) && !isBooleanOption(name, schema);
}
function defaultEnvSource() {
  if (typeof globalThis !== "undefined") {
    const g = globalThis;
    if (g.process?.env)
      return g.process.env;
    if (g.Deno?.env)
      return new Proxy({}, { get: (_, key) => g.Deno.env.get(key) });
  }
  return {};
}

export {
  parse,
  parseDefaults,
  zodParse,
  parseEnv,
  parseGlobals,
  defaultEnvSource,
  Parser_exports
};
