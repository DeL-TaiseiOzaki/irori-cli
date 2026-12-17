import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  parse,
  parseEnv,
  zodParse
} from "./chunk-DTQHEZHZ.mjs";
import {
  toJsonSchema
} from "./chunk-EAJBB46B.mjs";
import {
  IncurError,
  ValidationError
} from "./chunk-LIE3NN44.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";

// node_modules/incur/dist/internal/command.js
var sentinel = /* @__PURE__ */ Symbol.for("incur.sentinel");
async function execute(command, options) {
  const { argv, inputOptions, agent, format, formatExplicit, name, path, version, envSource = process.env, env: envSchema, globals = {}, vars: varsSchema, middlewares = [], request, elicit = elicitation().elicit } = options;
  const displayName = options.displayName ?? name;
  const parseMode = options.parseMode ?? "argv";
  const varsMap = varDefaults(varsSchema);
  let result;
  let streamConsumed;
  let resolveStreamConsumed;
  let resolveResultReady;
  const resultReady = new Promise((r) => {
    resolveResultReady = r;
  });
  const runCommand = async () => {
    let args;
    let parsedOptions;
    if (parseMode === "argv") {
      const parsed = parse(argv, {
        alias: command.alias,
        args: command.args,
        defaults: options.defaults,
        options: command.options
      });
      args = parsed.args;
      parsedOptions = parsed.options;
    } else if (parseMode === "split") {
      const parsed = parse(argv, { args: command.args });
      args = parsed.args;
      parsedOptions = command.options ? zodParse(command.options, inputOptions) : {};
    } else {
      const split = splitParams(inputOptions, command);
      args = command.args ? zodParse(command.args, split.args) : {};
      parsedOptions = command.options ? zodParse(command.options, split.options) : {};
    }
    const commandEnv = command.env ? parseEnv(command.env, envSource) : {};
    const okFn = (data, meta = {}) => ({ [sentinel]: "ok", data, cta: meta.cta });
    const errorFn = (opts) => ({ [sentinel]: "error", ...opts });
    const raw = command.run({
      agent,
      args,
      displayName,
      elicit,
      env: commandEnv,
      error: errorFn,
      format,
      formatExplicit,
      globals,
      name,
      ok: okFn,
      options: parsedOptions,
      request,
      var: varsMap,
      version
    });
    if (isAsyncGenerator(raw)) {
      if (middlewares.length > 0) {
        streamConsumed = new Promise((r) => {
          resolveStreamConsumed = r;
        });
        async function* wrapped() {
          try {
            return yield* raw;
          } finally {
            resolveStreamConsumed();
          }
        }
        result = { stream: wrapped() };
        resolveResultReady();
        await streamConsumed;
      } else {
        result = { stream: raw };
      }
      return;
    }
    const awaited = await raw;
    if (isSentinel(awaited)) {
      if (awaited[sentinel] === "ok") {
        const ok = awaited;
        result = { ok: true, data: ok.data, ...ok.cta ? { cta: ok.cta } : void 0 };
      } else
        result = failure(awaited);
      return;
    }
    result = { ok: true, data: awaited };
  };
  try {
    const cliEnv = envSchema ? parseEnv(envSchema, envSource) : {};
    if (middlewares.length > 0) {
      const errorFn = (opts) => {
        result = failure(opts);
        return void 0;
      };
      const mwCtx = {
        agent,
        command: path,
        displayName,
        env: cliEnv,
        error: errorFn,
        format,
        formatExplicit,
        globals,
        name,
        request,
        set(key, value) {
          varsMap[key] = value;
        },
        var: varsMap,
        version
      };
      const composed = middlewares.reduceRight((next, mw) => async () => {
        await mw(mwCtx, next);
      }, runCommand);
      const chainPromise = composed();
      await Promise.race([chainPromise, resultReady]);
      if (streamConsumed)
        return result;
      await chainPromise;
    } else {
      await runCommand();
    }
  } catch (error) {
    return fromError(error);
  }
  return result ?? { ok: true, data: void 0 };
}
function varDefaults(schema) {
  const vars = {};
  for (const [key, field] of Object.entries(schema?.shape ?? {})) {
    const parsed = field.safeParse(void 0);
    if (parsed.success && parsed.data !== void 0)
      vars[key] = parsed.data;
  }
  return vars;
}
function failure(options) {
  const { code, cta, exitCode, hint, message, retryable } = options;
  return {
    ok: false,
    error: {
      code,
      message,
      ...hint !== void 0 ? { hint } : void 0,
      ...retryable !== void 0 ? { retryable } : void 0
    },
    ...cta ? { cta } : void 0,
    ...exitCode !== void 0 ? { exitCode } : void 0
  };
}
function fromError(error) {
  if (error instanceof ValidationError)
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: error.message, fieldErrors: error.fieldErrors }
    };
  if (error instanceof IncurError)
    return failure(error);
  return failure({
    code: "UNKNOWN",
    message: error instanceof Error ? error.message : String(error)
  });
}
function elicitation(input) {
  const capabilities = input?.capabilities;
  const declared = isRecord(capabilities?.elicitation) ? capabilities.elicitation : void 0;
  const supports = (mode) => declared !== void 0 && (mode in declared || mode === "form" && !("url" in declared) && !("form" in declared));
  const responses = {
    ...stateResponses(input?.requestState),
    ...input?.inputResponses
  };
  let index = 0;
  let pending;
  const ask = (mode, params, read) => {
    const key = `elicit-${index++}`;
    if (!supports(mode))
      throw new IncurError({
        code: "ELICITATION_UNSUPPORTED",
        message: `Elicitation requires an MCP client that supports ${mode} elicitation.`
      });
    const response = responses[key];
    const action = isRecord(response) ? response.action : void 0;
    const value = action === "accept" || action === "decline" || action === "cancel" ? read(response) : void 0;
    if (value !== void 0)
      return Promise.resolve(value);
    if (!pending) {
      const answered = {};
      for (let i = 0; i < index - 1; i++)
        if (`elicit-${i}` in responses)
          answered[`elicit-${i}`] = responses[`elicit-${i}`];
      pending = {
        resultType: "input_required",
        inputRequests: { [key]: { method: "elicitation/create", params: { mode, ...params } } },
        ...Object.keys(answered).length > 0 ? { requestState: JSON.stringify(answered) } : void 0
      };
    }
    throw new IncurError({ code: "INPUT_REQUIRED", message: "Waiting for the user to respond." });
  };
  const elicit = (options) => {
    const { message, schema } = options;
    const properties = {};
    const json = toJsonSchema(schema, { io: "input" });
    Object.assign(properties, json.properties ?? {});
    const required = json.required ?? [];
    const requestedSchema = {
      type: "object",
      properties,
      ...required.length > 0 ? { required } : void 0
    };
    return ask("form", { message, requestedSchema }, (response) => {
      if (response.action !== "accept")
        return { action: response.action };
      if (!isRecord(response.content))
        return void 0;
      try {
        return { action: "accept", content: zodParse(schema, response.content) };
      } catch {
        return void 0;
      }
    });
  };
  elicit.url = (options) => ask("url", { message: options.message, url: options.url }, (response) => ({
    action: response.action
  }));
  return { elicit, pending: () => pending };
}
function stateResponses(state) {
  if (typeof state !== "string")
    return {};
  try {
    const parsed = JSON.parse(state);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function splitParams(params, command) {
  const argKeys = new Set(command.args ? Object.keys(command.args.shape) : []);
  const a = {};
  const o = {};
  for (const [key, value] of Object.entries(params))
    if (argKeys.has(key))
      a[key] = value;
    else
      o[key] = value;
  return { args: a, options: o };
}
function isSentinel(value) {
  return typeof value === "object" && value !== null && sentinel in value;
}
function isError(value) {
  return isSentinel(value) && value[sentinel] === "error";
}
function isOk(value) {
  return isSentinel(value) && value[sentinel] === "ok";
}
function isAsyncGenerator(value) {
  return typeof value === "object" && value !== null && Symbol.asyncIterator in value && typeof value.next === "function";
}
function subcommand(def) {
  return def;
}
var shells = ["bash", "fish", "nushell", "zsh"];
var builtinCommands = [
  {
    name: "completions",
    description: "Generate shell completion script",
    args: external_exports.object({
      shell: external_exports.enum(shells).describe("Shell to generate completions for")
    }),
    hint(name) {
      const rows = [
        ["bash", `eval "$(${name} completions bash)"`, "# add to ~/.bashrc"],
        ["fish", `${name} completions fish | source`, "# add to ~/.config/fish/config.fish"],
        ["nushell", `see \`${name} completions nushell\``, "# add to config.nu"],
        ["zsh", `eval "$(${name} completions zsh)"`, "# add to ~/.zshrc"]
      ];
      const shellW = Math.max(...rows.map((r) => r[0].length));
      const cmdW = Math.max(...rows.map((r) => r[1].length));
      return "Setup:\n" + rows.map(([s, cmd, comment]) => `  ${s.padEnd(shellW)}  ${cmd.padEnd(cmdW)}  ${comment}`).join("\n");
    }
  },
  {
    name: "mcp",
    description: "Register as MCP server",
    subcommands: [
      subcommand({
        name: "add",
        description: "Register as MCP server",
        alias: { command: "c" },
        options: external_exports.object({
          agent: external_exports.string().optional().describe("Target a specific agent (e.g. claude-code, cursor)"),
          command: external_exports.string().optional().describe('Override the command agents will run (e.g. "pnpm my-cli --mcp")'),
          noGlobal: external_exports.boolean().optional().describe("Install to project instead of globally")
        })
      }),
      subcommand({
        name: "doctor",
        description: "Validate MCP server startup and tool listing"
      })
    ]
  },
  {
    name: "skills",
    aliases: ["skill"],
    description: "Sync skill files to agents",
    subcommands: [
      subcommand({
        name: "add",
        description: "Sync skill files to agents",
        options: external_exports.object({
          depth: external_exports.number().optional().describe("Grouping depth for skill files (default: 1)"),
          noGlobal: external_exports.boolean().optional().describe("Install to project instead of globally")
        })
      }),
      subcommand({
        name: "list",
        aliases: ["ls"],
        description: "List skills"
      })
    ]
  }
];
function findBuiltin(token) {
  return builtinCommands.find((b) => b.name === token || b.aliases?.includes(token));
}
function findBuiltinSubcommand(builtin, token) {
  return builtin.subcommands?.find((sub) => sub.name === token || sub.aliases?.includes(token));
}
function isBuiltin(token) {
  return builtinCommands.some((b) => b.name === token || b.aliases?.includes(token));
}

export {
  execute,
  varDefaults,
  failure,
  fromError,
  elicitation,
  isError,
  isOk,
  shells,
  builtinCommands,
  findBuiltin,
  findBuiltinSubcommand,
  isBuiltin
};
