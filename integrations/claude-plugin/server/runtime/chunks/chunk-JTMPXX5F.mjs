import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  estimateTokenCount,
  sliceByTokens
} from "./chunk-VV3HS2SK.mjs";
import {
  install as install2,
  remove
} from "./chunk-COGIL6PG.mjs";
import {
  dereference
} from "./chunk-T66IOMC5.mjs";
import {
  consumeManifest,
  discover,
  loadManifest
} from "./chunk-LQ5RNASK.mjs";
import {
  discovery,
  generate,
  hash,
  index,
  split
} from "./chunk-NBEOCBA6.mjs";
import {
  detectPackageSpecifier,
  isPackageName,
  register as register2
} from "./chunk-K4IO5YHH.mjs";
import {
  complete,
  format,
  register
} from "./chunk-42L6CJIZ.mjs";
import {
  buildRequest,
  isStreamingResponse,
  parseArgv,
  parseError,
  parseResponse,
  parseStreamingResponse
} from "./chunk-T5VN6M3O.mjs";
import {
  apply,
  parse
} from "./chunk-Q7S76TBD.mjs";
import {
  format as format2
} from "./chunk-KKBDJ6P2.mjs";
import {
  load,
  loadSync
} from "./chunk-EFFJ54LX.mjs";
import {
  formatCommand,
  formatRoot,
  globalFlags
} from "./chunk-5UGQ6BEQ.mjs";
import {
  createServer,
  serve
} from "./chunk-MZMT55A7.mjs";
import {
  formatCtaBlock
} from "./chunk-ZBUYWZV6.mjs";
import {
  stringify
} from "./chunk-SWQISAKM.mjs";
import {
  builtinCommands,
  execute,
  failure,
  findBuiltin,
  findBuiltinSubcommand,
  fromError,
  shells,
  varDefaults
} from "./chunk-I7UIWQ2Z.mjs";
import {
  parseEnv,
  parseGlobals
} from "./chunk-DTQHEZHZ.mjs";
import {
  toJsonSchema
} from "./chunk-EAJBB46B.mjs";
import {
  isPlainObject,
  isRecord,
  suggest,
  toKebab
} from "./chunk-BQBKTT7P.mjs";
import {
  ParseError,
  ValidationError
} from "./chunk-LIE3NN44.mjs";
import {
  handleArgv,
  target,
  version
} from "./chunk-HQQZR3QL.mjs";
import {
  check,
  checkFlag,
  install,
  refresh
} from "./chunk-BT6PMI3V.mjs";
import {
  detectRunner
} from "./chunk-CRAYQOIU.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Openapi.js
var Openapi_exports = {};
__export(Openapi_exports, {
  coerceIfNeeded: () => coerceIfNeeded,
  fromCli: () => fromCli,
  generateCommands: () => generateCommands2,
  resolve: () => resolve3,
  toZod: () => toZod
});

// node_modules/incur/dist/Cli.js
var Cli_exports = {};
__export(Cli_exports, {
  collectSkillCommands: () => collectSkillCommands,
  command: () => command,
  create: () => create,
  formatExamples: () => formatExamples,
  parseSkillFrontmatter: () => parseSkillFrontmatter,
  toCommands: () => toCommands,
  toConfigEnabled: () => toConfigEnabled,
  toGlobals: () => toGlobals,
  toLazy: () => toLazy,
  toPending: () => toPending,
  toRootDefinition: () => toRootDefinition,
  toRootOptions: () => toRootOptions
});
import * as fs2 from "node:fs/promises";
import * as os2 from "node:os";
import * as path2 from "node:path";
import { PassThrough } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";

// node_modules/incur/dist/McpSource.js
var protocolVersion = "2025-06-18";
async function resolve(source, options = {}) {
  const session = sourceSession(source);
  await request(session, "initialize", {
    protocolVersion,
    capabilities: {},
    clientInfo: { name: "incur", version: options.version ?? "1.0.0" }
  });
  session.initialized = true;
  await request(session, "notifications/initialized");
  const result = await request(session, "tools/list");
  const listed = result.tools ?? [];
  if (isProgressiveCatalog(listed))
    return { discovery: "progressive", tools: await discoverTools(session), session };
  return { tools: listed, session };
}
function generateCommands(resolved) {
  const commands = /* @__PURE__ */ new Map();
  for (const tool of resolved.tools) {
    const options = tool.inputSchema ? inputOptions(tool.inputSchema) : void 0;
    const output = outputSchema(tool.outputSchema);
    commands.set(tool.name, {
      description: tool.description,
      ...tool.annotations ? { mcp: { annotations: tool.annotations } } : void 0,
      ...options ? { options } : void 0,
      ...output ? { output } : void 0,
      async run(context) {
        const parameters = { name: tool.name, arguments: { ...context.args, ...context.options } };
        const result = await request(resolved.session, "tools/call", resolved.discovery === "progressive" ? {
          name: tool.annotations?.readOnlyHint === true ? "call_read_tool" : "call_write_tool",
          arguments: parameters
        } : parameters);
        if (result.isError)
          return context.error({ code: "MCP_TOOL_ERROR", message: resultText(result) });
        return resultValue(result);
      }
    });
  }
  return commands;
}
function isProgressiveCatalog(tools) {
  if (tools.length !== 4)
    return false;
  const names = new Set(tools.map((tool) => tool.name));
  return names.has("search_tools") && names.has("get_tool_details") && names.has("call_read_tool") && names.has("call_write_tool");
}
async function discoverTools(session) {
  const tools = [];
  let offset = 0;
  while (offset !== void 0) {
    const search = await callRemoteTool(session, "search_tools", {
      query: "",
      limit: 20,
      offset
    });
    for (const match of search.tools ?? []) {
      if (!match.name)
        continue;
      const tool = await callRemoteTool(session, "get_tool_details", {
        name: match.name
      });
      if (tool.name)
        tools.push(tool);
    }
    if (search.nextOffset !== void 0 && search.nextOffset <= offset)
      throw new Error("MCP tool catalog returned a non-advancing offset");
    offset = search.nextOffset;
  }
  return tools;
}
async function callRemoteTool(session, name, arguments_) {
  const result = await request(session, "tools/call", { name, arguments: arguments_ });
  if (result.isError)
    throw new Error(resultText(result) || `MCP tool failed: ${name}`);
  return resultValue(result);
}
function sourceSession(source) {
  if (typeof source === "string" || source instanceof URL)
    return { url: new URL(source), fetch: globalThis.fetch.bind(globalThis) };
  return {
    url: new URL(source.url),
    fetch: source.fetch ?? globalThis.fetch.bind(globalThis),
    ...source.headers ? { headers: source.headers } : void 0
  };
}
async function request(session, method, params) {
  const notification = method.startsWith("notifications/");
  const id = notification ? void 0 : crypto.randomUUID();
  const headers = new Headers(session.headers);
  headers.set("content-type", "application/json");
  headers.set("accept", "application/json, text/event-stream");
  if (session.id)
    headers.set("mcp-session-id", session.id);
  if (session.initialized)
    headers.set("MCP-Protocol-Version", protocolVersion);
  const body = JSON.stringify({ jsonrpc: "2.0", ...id ? { id } : void 0, method, params });
  const response = await session.fetch(new Request(session.url, { method: "POST", headers, body }));
  const sessionId = response.headers.get("mcp-session-id");
  if (sessionId)
    session.id = sessionId;
  if (!response.ok)
    throw new Error(`MCP HTTP ${response.status}`);
  if (notification && response.status === 202)
    return {};
  const text = await response.text();
  if (!text)
    return {};
  const contentType = response.headers.get("content-type") ?? "";
  const message = contentType.includes("text/event-stream") ? parseSse(text, id) : JSON.parse(text);
  if (message.error)
    throw new Error(message.error.message ?? "MCP request failed");
  return message.result ?? {};
}
function parseSse(text, id) {
  for (const event of text.split(/\r?\n\r?\n/)) {
    const data = event.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
    if (!data)
      continue;
    const message = JSON.parse(data);
    if (id === void 0 || message.id === id)
      return message;
  }
  throw new Error("MCP SSE response did not include the matching JSON-RPC message");
}
function inputOptions(schema) {
  const properties = schema.properties ?? {};
  const required = new Set(schema.required ?? []);
  const shape = {};
  for (const [key, property] of Object.entries(properties)) {
    let zodType = toZod(property);
    if (!required.has(key))
      zodType = zodType.optional();
    if (typeof property.description === "string")
      zodType = zodType.describe(property.description);
    shape[key] = coerceIfNeeded(zodType);
  }
  return Object.keys(shape).length > 0 ? external_exports.object(shape) : void 0;
}
function outputSchema(schema) {
  if (!schema || schema.type !== "object")
    return void 0;
  try {
    return external_exports.fromJSONSchema(schema);
  } catch {
    return void 0;
  }
}
function resultText(result) {
  const content = Array.isArray(result.content) ? result.content : [];
  return content.map((item) => item.type === "text" ? item.text : "").filter(Boolean).join("\n");
}
function resultValue(result) {
  if (result.structuredContent !== void 0)
    return result.structuredContent;
  const content = Array.isArray(result.content) ? result.content : [];
  const textItems = content.filter((item) => item.type === "text").map((item) => item.text);
  if (textItems.length === 1) {
    try {
      return JSON.parse(textItems[0]);
    } catch {
      return textItems[0];
    }
  }
  return textItems;
}

// node_modules/incur/dist/SyncSkills.js
var SyncSkills_exports = {};
__export(SyncSkills_exports, {
  hasInstalledSkills: () => hasInstalledSkills,
  list: () => list,
  readHash: () => readHash,
  sync: () => sync
});
import { createHash } from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
async function sync(name, commands, options = {}) {
  const { cwd, depth = 1, description, global = true } = options;
  const root = options.root ?? cwd ?? resolvePackageRoot();
  await load();
  const groups = /* @__PURE__ */ new Map();
  if (description)
    groups.set(name, description);
  const entries = collectSkillCommands(commands, [], groups, options.rootCommand);
  const files = split(name, entries, depth, groups, options.command);
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `incur-skills-${name}-`));
  try {
    const skills = [];
    for (const file of files) {
      const filePath = file.dir ? path.join(tmpDir, file.dir, "SKILL.md") : path.join(tmpDir, "SKILL.md");
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, `${file.content}
`);
      const meta = parseSkillFrontmatter(file.content);
      skills.push({ name: meta.name ?? (file.dir || name), description: meta.description });
    }
    if (options.include) {
      for (const pattern of options.include) {
        const globPattern = pattern === "_root" ? "SKILL.md" : path.join(pattern, "SKILL.md");
        for await (const match of fs.glob(globPattern, { cwd: root })) {
          try {
            const content = await fs.readFile(path.resolve(root, match), "utf8");
            const meta = parseSkillFrontmatter(content);
            const skillName = pattern === "_root" ? meta.name ?? name : path.basename(path.dirname(match));
            const dest = path.join(tmpDir, skillName, "SKILL.md");
            await fs.mkdir(path.dirname(dest), { recursive: true });
            await fs.writeFile(dest, content);
            if (!skills.some((s) => s.name === skillName))
              skills.push({ name: skillName, description: meta.description, external: true });
          } catch {
          }
        }
      }
    }
    const { paths, agents } = install2(tmpDir, { global, cwd });
    const project = global ? void 0 : cwd ?? process.cwd();
    const currentNames = new Set(paths.map((p) => path.basename(p)));
    const prev = readMeta(name, project);
    if (prev?.skills) {
      for (const old of prev.skills) {
        if (currentNames.has(old))
          continue;
        remove(old, { global, cwd });
      }
    }
    const hashEntries = collectSkillCommands(commands, [], /* @__PURE__ */ new Map(), options.rootCommand);
    writeMeta(name, project, hash(hashEntries), [...currentNames], [...paths, ...agents.map((agent) => agent.path)]);
    return { skills: skills.sort((a, b) => a.name.localeCompare(b.name)), paths, agents };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}
async function list(name, commands, options = {}) {
  const { cwd, depth = 1, description } = options;
  const root = options.root ?? cwd ?? resolvePackageRoot();
  await load();
  const groups = /* @__PURE__ */ new Map();
  if (description)
    groups.set(name, description);
  const entries = collectSkillCommands(commands, [], groups, options.rootCommand);
  const files = split(name, entries, depth, groups, options.command);
  const skills = [];
  const installed = readInstalledSkills(name, { cwd });
  for (const file of files) {
    const meta = parseSkillFrontmatter(file.content);
    const skillName = meta.name ?? (file.dir || name);
    skills.push({
      name: skillName,
      description: meta.description,
      installed: installed.has(skillName)
    });
  }
  if (options.include) {
    for (const pattern of options.include) {
      const globPattern = pattern === "_root" ? "SKILL.md" : path.join(pattern, "SKILL.md");
      for await (const match of fs.glob(globPattern, { cwd: root })) {
        try {
          const content = await fs.readFile(path.resolve(root, match), "utf8");
          const meta = parseSkillFrontmatter(content);
          const skillName = pattern === "_root" ? meta.name ?? name : path.basename(path.dirname(match));
          if (!skills.some((s) => s.name === skillName)) {
            skills.push({
              name: skillName,
              description: meta.description,
              installed: installed.has(skillName)
            });
          }
        } catch {
        }
      }
    }
  }
  return skills.sort((a, b) => a.name.localeCompare(b.name));
}
function hasInstalledSkills(name, options = {}) {
  return readScopeSkills(name, options).size > 0;
}
function resolvePackageRoot() {
  const bin = process.argv[1];
  if (!bin)
    return process.cwd();
  let dir = path.dirname((() => {
    try {
      return fsSync.realpathSync(bin);
    } catch {
      return process.execPath;
    }
  })());
  const root = path.parse(dir).root;
  while (dir !== root) {
    try {
      fsSync.accessSync(path.join(dir, "package.json"));
      return dir;
    } catch {
    }
    dir = path.dirname(dir);
  }
  return process.cwd();
}
function hashPath(name, project) {
  const dir = path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share"), "incur");
  if (project === void 0)
    return path.join(dir, `${name}.json`);
  const key = createHash("sha256").update(path.resolve(project)).digest("hex").slice(0, 16);
  return path.join(dir, "projects", key, `${name}.json`);
}
function writeMeta(name, project, hash2, skills, paths) {
  const file = hashPath(name, project);
  const dir = path.dirname(file);
  if (!fsSync.existsSync(dir))
    fsSync.mkdirSync(dir, { recursive: true });
  fsSync.writeFileSync(file, JSON.stringify({ hash: hash2, skills, paths, at: (/* @__PURE__ */ new Date()).toISOString() }) + "\n");
}
function readMeta(name, project) {
  try {
    return JSON.parse(fsSync.readFileSync(hashPath(name, project), "utf-8"));
  } catch {
    return void 0;
  }
}
function readInstalledSkills(name, options = {}) {
  return /* @__PURE__ */ new Set([
    ...readScopeSkills(name, options),
    ...readScopeSkills(name, { ...options, global: false })
  ]);
}
function readScopeSkills(name, options = {}) {
  const { global = true } = options;
  const cwd = options.cwd ?? process.cwd();
  const meta = readMeta(name, global ? void 0 : cwd);
  if (!meta?.skills?.length)
    return /* @__PURE__ */ new Set();
  if (meta.paths?.length) {
    const installed2 = meta.paths.filter((skillPath) => isInstalledSkillPath(skillPath)).map((skillPath) => path.basename(skillPath));
    return new Set(installed2);
  }
  const bases = [path.join(os.homedir(), ".agents", "skills"), path.join(cwd, ".agents", "skills")];
  const installed = meta.skills.filter((skill) => bases.some((base) => isInstalledSkillPath(path.join(base, skill))));
  return new Set(installed);
}
function isInstalledSkillPath(skillPath) {
  return fsSync.existsSync(path.join(skillPath, "SKILL.md"));
}
function readHash(name, options = {}) {
  const { global = true } = options;
  return readMeta(name, global ? void 0 : options.cwd ?? process.cwd())?.hash;
}

// node_modules/incur/dist/Cli.js
var destructiveCommandHint = "Confirm with the user before executing this destructive command.";
var fileCommandSymbol = /* @__PURE__ */ Symbol.for("incur.fileCommand");
function command(definition) {
  const result = { ...definition };
  Object.defineProperty(result, fileCommandSymbol, { value: true });
  return result;
}
function create(nameOrDefinition, definition) {
  const name = typeof nameOrDefinition === "string" ? nameOrDefinition : nameOrDefinition.name;
  const def = typeof nameOrDefinition === "string" ? definition ?? {} : nameOrDefinition;
  const version2 = def.version ?? version;
  const rootDef = "run" in def ? def : void 0;
  const rootFetchSource = "fetch" in def && def.fetch !== void 0 ? def.fetch : void 0;
  const rootFetch = rootFetchSource === void 0 ? void 0 : resolveFetch(rootFetchSource);
  const rootFetchBaseUrl = rootFetchSource === void 0 ? void 0 : fetchBaseUrl(rootFetchSource);
  const commands = /* @__PURE__ */ new Map();
  const middlewares = [];
  const features = {
    apps: [],
    prompts: [],
    resources: [],
    resourceTemplates: []
  };
  const pending = [];
  const lazy = /* @__PURE__ */ new Map();
  const loadAll = () => Promise.all([...pending, ...[...lazy.values()].map((load2) => load2())]).then(() => {
  });
  const mcpHandler = createMcpHttpHandler(def.mcp?.name ?? name, version2 ?? "0.0.0", {
    cache: def.mcp?.cache,
    instructions: def.mcp?.instructions,
    ...features,
    stateless: def.mcp?.stateless,
    title: def.mcp?.title,
    tools: def.mcp?.tools
  });
  if (def.openapi && rootFetch) {
    pending.push((async () => {
      const spec = await resolve3(def.openapi, { baseUrl: rootFetchBaseUrl });
      const generated = await generateCommands2(spec, rootFetch, {
        config: def.openapiConfig
      });
      for (const [name2, command2] of generated)
        commands.set(name2, command2);
    })());
  }
  const cli = {
    name,
    description: def.description,
    env: def.env,
    vars: def.vars,
    command(nameOrCli, def2) {
      if (typeof nameOrCli === "string") {
        if (isMcpSourceDefinition(def2)) {
          const entry2 = {
            _group: true,
            description: def2.description,
            commands: /* @__PURE__ */ new Map(),
            ...def2.outputPolicy ? { outputPolicy: def2.outputPolicy } : void 0
          };
          commands.set(nameOrCli, entry2);
          let loading;
          lazy.set(nameOrCli, () => {
            loading ??= (async () => {
              const resolved = await resolve(def2.mcp);
              for (const [key, command2] of generateCommands(resolved))
                entry2.commands.set(key, command2);
              assertNoGlobalOptionConflicts(nameOrCli, entry2, toGlobals.get(cli));
            })();
            return loading;
          });
          return cli;
        }
        if (def2 && "fetch" in def2 && isFetchSource(def2.fetch)) {
          const fetch2 = resolveFetch(def2.fetch);
          if (def2.openapi) {
            pending.push((async () => {
              const spec = await resolve3(def2.openapi, {
                baseUrl: fetchBaseUrl(def2.fetch)
              });
              const generated = await generateCommands2(spec, fetch2, {
                basePath: def2.basePath,
                config: def2.openapiConfig
              });
              const entry2 = {
                _group: true,
                description: def2.description,
                commands: generated,
                ...def2.outputPolicy ? { outputPolicy: def2.outputPolicy } : void 0,
                ...def2.mcp === false ? { mcp: false } : void 0
              };
              assertNoGlobalOptionConflicts(nameOrCli, entry2, toGlobals.get(cli));
              commands.set(nameOrCli, entry2);
            })());
            return cli;
          }
          commands.set(nameOrCli, {
            _fetch: true,
            basePath: def2.basePath,
            description: def2.description,
            fetch: fetch2,
            ...def2.outputPolicy ? { outputPolicy: def2.outputPolicy } : void 0
          });
          return cli;
        }
        assertNoGlobalOptionConflicts(nameOrCli, def2, toGlobals.get(cli));
        commands.set(nameOrCli, def2);
        if (def2.aliases)
          for (const a of def2.aliases)
            commands.set(a, { _alias: true, target: nameOrCli });
        return cli;
      }
      const mountedRootDef = toRootDefinition.get(nameOrCli);
      const sub = nameOrCli;
      const subCommands = toCommands.get(sub);
      const subOutputPolicy = toOutputPolicy.get(sub);
      const subMcpDisabled = toMcpDisabled.get(sub);
      const subMiddlewares = toMiddlewares.get(sub);
      features.apps.push(...toApps.get(sub));
      const subPending = [
        ...toPending.get(sub) ?? [],
        ...[...toLazy.get(sub)?.values() ?? []].map((load2) => load2())
      ];
      const entry = mountedRootDef && subCommands.size === 0 ? mountedRootDef : {
        _group: true,
        description: sub.description,
        commands: subCommands,
        ...mountedRootDef ? { root: mountedRootDef } : void 0,
        ...subOutputPolicy ? { outputPolicy: subOutputPolicy } : void 0,
        ...subMcpDisabled ? { mcp: false } : void 0,
        ...subMiddlewares?.length ? { middlewares: subMiddlewares } : void 0
      };
      if (subPending?.length)
        pending.push(Promise.all(subPending).then(() => {
          assertNoGlobalOptionConflicts(sub.name, entry, toGlobals.get(cli));
        }));
      else
        assertNoGlobalOptionConflicts(sub.name, entry, toGlobals.get(cli));
      commands.set(sub.name, entry);
      if (mountedRootDef) {
        const rootAliases = toRootAliases.get(nameOrCli);
        if (rootAliases)
          for (const alias of rootAliases)
            commands.set(alias, { _alias: true, target: nameOrCli.name });
      }
      return cli;
    },
    async fetch(req) {
      await loadAll();
      const globalsDesc = toGlobals.get(cli);
      return fetchImpl(name, commands, req, {
        command: def.sync === false ? void 0 : def.sync?.command,
        description: def.description,
        envSchema: def.env,
        globals: globalsDesc,
        mcpHandler,
        middlewares,
        name,
        rootCommand: rootDef,
        vars: def.vars,
        version: version2
      });
    },
    fs(directory) {
      const manifest = consumeManifest();
      pending.push((async () => {
        const routes = manifest ? await loadManifest(manifest) : await loadFsCommandRoutes(await resolveFsCommandsRoot(directory));
        for (const route of routes) {
          if (!isFileCommand(route.command))
            throw new Error(`Expected the default export from '${route.file}' to be created with \`Cli.command()\`.`);
          mountFsCommand(commands, route.segments, route.command, route.file, toGlobals.get(cli));
        }
      })());
      return cli;
    },
    app(name2, definition2) {
      features.apps.push({ name: name2, ...definition2 });
      return cli;
    },
    prompt(name2, definition2) {
      features.prompts.push({ name: name2, ...definition2 });
      return cli;
    },
    resource(name2, definition2) {
      features.resources.push({ name: name2, ...definition2 });
      return cli;
    },
    resourceTemplate(name2, definition2) {
      features.resourceTemplates.push({ name: name2, ...definition2 });
      return cli;
    },
    async serve(argv = process.argv.slice(2), serveOptions = {}) {
      if (await handleArgv(argv))
        return;
      if (pending.length > 0)
        await Promise.all(pending);
      const globalsDesc = toGlobals.get(cli);
      return serveImpl(name, commands, argv, {
        ...serveOptions,
        load: (command2) => command2 === void 0 ? loadAll() : lazy.get(command2)?.(),
        aliases: def.aliases,
        banner: def.banner,
        config: def.config,
        description: def.description,
        envSchema: def.env,
        format: def.format,
        features,
        globals: globalsDesc,
        mcp: def.mcp,
        middlewares,
        outputPolicy: def.outputPolicy,
        package: def.package,
        rootCommand: rootDef,
        rootFetch,
        sync: def.sync,
        update: def.update,
        vars: def.vars,
        version: version2
      });
    },
    use(handler) {
      middlewares.push(handler);
      return cli;
    }
  };
  if (rootDef)
    toRootDefinition.set(cli, rootDef);
  if (rootDef && def.aliases)
    toRootAliases.set(cli, def.aliases);
  if (def.options)
    toRootOptions.set(cli, def.options);
  if (def.config !== void 0)
    toConfigEnabled.set(cli, true);
  if (def.mcp === false)
    toMcpDisabled.set(cli, true);
  if (def.outputPolicy)
    toOutputPolicy.set(cli, def.outputPolicy);
  if (def.globals) {
    toGlobals.set(cli, { schema: def.globals, alias: def.globalAlias });
    const builtinNames = [
      "fullOutput",
      "format",
      "json",
      "llms",
      "llmsFull",
      "mcp",
      "help",
      "incurBinaryApply",
      "incurUpdateCheck",
      ...def.update === false ? [] : ["update"],
      "version",
      "schema",
      "filterOutput",
      "tokenLimit",
      "tokenOffset",
      "tokenCount",
      ...def.config?.flag ? [def.config.flag, `no${def.config.flag[0].toUpperCase()}${def.config.flag.slice(1)}`] : []
    ];
    const globalKeys = Object.keys(def.globals.shape);
    for (const key of globalKeys) {
      if (builtinNames.includes(key))
        throw new Error(`Global option '${key}' conflicts with a built-in flag. Choose a different name.`);
    }
    const reservedShorts = /* @__PURE__ */ new Set(["h"]);
    if (def.globalAlias) {
      for (const [name2, short] of Object.entries(def.globalAlias)) {
        if (reservedShorts.has(short))
          throw new Error(`Global alias '-${short}' for '${name2}' conflicts with a built-in short flag. Choose a different alias.`);
      }
    }
  }
  toMiddlewares.set(cli, middlewares);
  toApps.set(cli, features.apps);
  toCommands.set(cli, commands);
  toPending.set(cli, pending);
  toLazy.set(cli, lazy);
  return cli;
}
async function serveImpl(name, commands, argv, options = {}) {
  const stdout = options.stdout ?? ((s) => process.stdout.write(s));
  const exit = options.exit ?? ((code) => process.exit(code));
  const tty = process.stdout.isTTY === true;
  let human = tty;
  const configEnabled = options.config !== void 0;
  const configFlag = options.config?.flag;
  const displayName = resolveDisplayName(name, options.aliases);
  const skillsEnabled = options.sync !== false;
  const updateEnabled = options.update !== false;
  const sync2 = options.sync === false ? void 0 : options.sync;
  const builtins = skillsEnabled ? builtinCommands : builtinCommands.filter((command3) => command3.name !== "skills");
  function writeln(s) {
    stdout(s.endsWith("\n") ? s : `${s}
`);
  }
  async function writeBanner() {
    if (!options.banner || help)
      return;
    const banner = typeof options.banner === "function" ? { render: options.banner, mode: "all" } : options.banner;
    const mode = banner.mode ?? "all";
    if (mode !== "all" && mode !== (human ? "human" : "agent"))
      return;
    try {
      const text = await banner.render();
      if (text)
        writeln(text);
    } catch {
    }
  }
  const completeShell = process.env.COMPLETE;
  if (completeShell) {
    const sepIdx = argv.indexOf("--");
    const words = sepIdx !== -1 ? argv.slice(sepIdx + 1) : argv;
    if (words.length === 0) {
      const names = [name, ...options.aliases ?? []];
      stdout(names.map((n) => register(completeShell, n)).join("\n"));
    } else {
      const index2 = Number(process.env._COMPLETE_INDEX ?? words.length - 1);
      const before = (() => {
        try {
          const { rest: rest2 } = extractBuiltinFlags(words.slice(0, index2), { configFlag });
          if (words[index2 - 1] === "--version")
            rest2.push("--version");
          if (!options.globals)
            return rest2;
          const { alias, schema: schema2 } = options.globals;
          return parseGlobals(rest2, schema2, alias, { validate: false }).rest;
        } catch {
          return void 0;
        }
      })();
      for (const word of before ?? words.slice(0, index2))
        await options.load?.(word);
      const candidates = complete(commands, options.rootCommand, before ? [...before, ...words.slice(index2)] : words, before?.length ?? index2, options.globals ? { schema: options.globals.schema, alias: options.globals.alias } : void 0);
      const current = words[index2] ?? "";
      const nonFlags = before?.filter((w) => !w.startsWith("-"));
      if (nonFlags && nonFlags.length <= 1) {
        for (const b of builtins) {
          if (b.name.startsWith(current) && !candidates.some((c) => c.value === b.name))
            candidates.push({
              value: b.name,
              description: b.description,
              ...b.subcommands ? { noSpace: true } : void 0
            });
        }
      } else if (nonFlags?.length === 2) {
        const parent = nonFlags[nonFlags.length - 1];
        const builtin = commands.has(parent) ? void 0 : findBuiltin(parent);
        if (builtin?.subcommands && builtins.includes(builtin) && !current.startsWith("-")) {
          candidates.length = 0;
          for (const sub of builtin.subcommands)
            for (const value of [sub.name, ...sub.aliases ?? []])
              if (value.startsWith(current))
                candidates.push({ value, description: sub.description });
        }
      }
      if (nonFlags && current.startsWith("-")) {
        for (const { flag, desc } of globalFlags(nonFlags.length <= 1, configFlag, !updateEnabled))
          for (const value of flag.split(", ").map((f) => f.split(" ")[0]))
            if (value.startsWith(current) && !candidates.some((c) => c.value === value))
              candidates.push({ value, description: desc });
      }
      const out = format(completeShell, candidates);
      if (out)
        stdout(out);
    }
    return;
  }
  let builtinFlags;
  try {
    builtinFlags = extractBuiltinFlags(argv, { configFlag, update: updateEnabled });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (human)
      writeln(formatHumanError({ code: "UNKNOWN", message }));
    else
      writeln(format2({ code: "UNKNOWN", message }, "toon"));
    exit(1);
    return;
  }
  const { fullOutput, format: formatFlag, formatExplicit, filterPaths, tokenLimit, tokenOffset, tokenCount, llms, llmsFull, mcp: mcpFlag, help, update, updateCheck, version: version2, schema, configPath, configDisabled, rest } = builtinFlags;
  human = tty && !formatExplicit;
  const updateOptions = {
    ...typeof options.update === "object" ? options.update : void 0,
    binary: target !== void 0,
    version: options.version
  };
  if (formatFlag === "yaml")
    await load();
  let globals = {};
  function parseGlobalOptions(validate, command3) {
    if (!options.globals)
      return rest;
    try {
      const result2 = parseGlobals(rest, options.globals.schema, options.globals.alias, {
        command: command3,
        validate
      });
      if (validate)
        globals = result2.parsed;
      return result2.rest;
    } catch (error) {
      reportError(error);
      return void 0;
    }
  }
  function reportError(error) {
    const output = {
      code: error instanceof ValidationError ? "VALIDATION_ERROR" : "UNKNOWN",
      message: error instanceof Error ? error.message : String(error),
      ...error instanceof ValidationError ? { fieldErrors: error.fieldErrors } : void 0
    };
    if (human)
      writeln(formatHumanError(output));
    else
      writeln(format2(output, formatFlag));
    exit(1);
  }
  const filtered = parseGlobalOptions(false, {});
  if (!filtered)
    return;
  if (options.load) {
    const first = filtered[0];
    const all = mcpFlag || (llms || llmsFull) && first === void 0 || first === name || first !== void 0 && findBuiltin(first) !== void 0;
    if (all)
      await options.load();
    else if (first !== void 0)
      await options.load(first);
  }
  if (updateCheck) {
    if (options.update !== false)
      try {
        await refresh(name, updateOptions);
      } catch {
      }
    return;
  }
  if (update && !help) {
    try {
      const result2 = await install(name, updateOptions);
      if (human) {
        const lines = [
          result2.deferred ? `\u2713 Update staged for ${result2.name}` : `\u2713 Updated ${result2.name}`
        ];
        if (result2.command)
          lines.push(`  ${result2.command}`);
        if (result2.deferred)
          lines.push("  Installation will finish after this process exits.");
        writeln(lines.join("\n"));
      } else
        writeln(format2(result2, formatFlag));
    } catch (error) {
      const output = {
        code: "UPDATE_FAILED",
        message: error instanceof Error ? error.message : String(error)
      };
      if (human)
        writeln(formatHumanError(output));
      else
        writeln(format2(output, formatFlag));
      exit(1);
    }
    return;
  }
  if (mcpFlag) {
    try {
      const serverGlobals = options.globals ? parseGlobals(rest, options.globals.schema, options.globals.alias, {
        command: {},
        validate: "passed"
      }).parsed : void 0;
      const config = configEnabled ? await loadConfig(name, {
        configDisabled,
        configPath,
        files: options.config?.files,
        loader: options.config?.loader
      }) : void 0;
      await serve(options.mcp?.name ?? name, options.version ?? "0.0.0", commands, {
        defaults: {
          globals: serverGlobals,
          ...config ? { options: (path4) => extractCommandSection(config, name, path4.join(" ")) } : void 0
        },
        middlewares: options.middlewares,
        env: options.envSchema,
        globals: options.globals?.schema,
        vars: options.vars,
        version: options.version,
        ...options.mcp?.cache ? { cache: options.mcp.cache } : void 0,
        ...options.mcp?.instructions ? { instructions: options.mcp.instructions } : void 0,
        ...options.features,
        ...options.mcp?.title ? { title: options.mcp.title } : void 0,
        ...options.mcp?.tools ? { tools: options.mcp.tools } : void 0
      });
    } catch (error) {
      reportError(error);
    }
    return;
  }
  let skillsCta;
  if (skillsEnabled && !llms && !llmsFull && !schema && !help && !update && !updateCheck && !version2) {
    const isSkillsAdd = builtinIdx(filtered, name, commands, "skills") !== -1;
    const isMcpAdd = builtinIdx(filtered, name, commands, "mcp") !== -1;
    if (!isSkillsAdd && !isMcpAdd) {
      const project = { global: false };
      const scope = hasInstalledSkills(name, project) ? project : {};
      const stored = readHash(name, scope);
      if (stored && hasInstalledSkills(name, scope)) {
        await options.load?.();
        const groups = /* @__PURE__ */ new Map();
        const entries = collectSkillCommands(commands, [], groups, options.rootCommand);
        if (hash(entries) !== stored) {
          const flag = scope === project ? " --no-global" : "";
          const command3 = (process.env.npm_config_user_agent || process.env.npm_execpath) && (options.package !== void 0 || isPackageName(name)) ? `${detectRunner()} ${detectPackageSpecifier(name, options.package, options.version)} skills add${flag}` : `${displayName} skills add${flag}`;
          skillsCta = {
            description: "Skills are out of date:",
            commands: [{ command: command3, description: "sync outdated skills" }]
          };
        }
      }
    }
  }
  if (llms || llmsFull) {
    let scopedCommands = commands;
    const prefix = [];
    let scopedDescription = options.description;
    let scopedRoot = options.rootCommand;
    for (const token of filtered) {
      const rawEntry = scopedCommands.get(token);
      if (!rawEntry)
        break;
      const entry = resolveAlias(scopedCommands, rawEntry);
      if (isGroup(entry)) {
        scopedCommands = entry.commands;
        scopedDescription = entry.description;
        scopedRoot = entry.root;
        prefix.push(token);
      } else {
        scopedCommands = /* @__PURE__ */ new Map([[token, entry]]);
        scopedRoot = void 0;
        break;
      }
    }
    if (prefix.length === 0)
      scopedRoot = options.rootCommand;
    const shown = sync2?.command ?? name;
    const collectPrefix = prefix.length > 0 ? [] : prefix;
    if (llmsFull) {
      if (!formatExplicit || formatFlag === "md") {
        const groups = /* @__PURE__ */ new Map();
        const cmds = collectSkillCommands(scopedCommands, collectPrefix, groups, scopedRoot);
        const scopedName = prefix.length > 0 ? `${shown} ${prefix.join(" ")}` : shown;
        writeln(generate(scopedName, cmds, groups));
        return;
      }
      writeln(format2(buildManifest(scopedCommands, prefix, options.globals?.schema, scopedRoot), formatFlag));
      return;
    }
    if (!formatExplicit || formatFlag === "md") {
      const groups = /* @__PURE__ */ new Map();
      const cmds = collectSkillCommands(scopedCommands, collectPrefix, groups, scopedRoot);
      const scopedName = prefix.length > 0 ? `${shown} ${prefix.join(" ")}` : shown;
      writeln(index(scopedName, cmds, scopedDescription));
      return;
    }
    writeln(format2(buildIndexManifest(scopedCommands, prefix, options.globals?.schema, scopedRoot), formatFlag));
    return;
  }
  const completionsIdx = builtinIdx(filtered, name, commands, "completions");
  if (completionsIdx !== -1) {
    const shell = filtered[completionsIdx + 1];
    if (help || !shell) {
      const b = findBuiltin("completions");
      writeln(formatCommand(`${name} completions`, {
        args: b.args,
        description: b.description,
        hideGlobalOptions: true,
        hint: b.hint?.(name)
      }));
      return;
    }
    if (!shells.includes(shell)) {
      writeln(formatHumanError({
        code: "INVALID_SHELL",
        message: `Unknown shell '${shell}'. Supported: ${shells.join(", ")}`
      }));
      exit(1);
      return;
    }
    const names = [name, ...options.aliases ?? []];
    writeln(names.map((n) => register(shell, n)).join("\n"));
    return;
  }
  const skillsIdx = skillsEnabled ? builtinIdx(filtered, name, commands, "skills") : -1;
  if (skillsIdx !== -1) {
    const builtin = findBuiltin("skills");
    const skillsSub = filtered[skillsIdx + 1];
    const sub = skillsSub ? findBuiltinSubcommand(builtin, skillsSub) : void 0;
    if (skillsSub && !sub) {
      const candidates = builtin.subcommands?.flatMap((sub2) => [sub2.name, ...sub2.aliases ?? []]) ?? [];
      const suggestion = suggest(skillsSub, candidates);
      const didYouMean = suggestion ? ` Did you mean '${suggestion}'?` : "";
      const message = `'${skillsSub}' is not a command for '${name} skills'.${didYouMean}`;
      const ctaCommands = [];
      if (suggestion) {
        const corrected = argv.map((t) => t === skillsSub ? suggestion : t);
        ctaCommands.push({ command: `${name} ${corrected.join(" ")}` });
      }
      ctaCommands.push({
        command: `${name} skills --help`,
        description: "see all available commands"
      });
      const cta = {
        description: ctaCommands.length === 1 ? "Suggested command:" : "Suggested commands:",
        commands: ctaCommands
      };
      if (human) {
        writeln(formatHumanError({ code: "COMMAND_NOT_FOUND", message }));
        writeln(formatHumanCta(cta));
      } else
        writeln(format2({ code: "COMMAND_NOT_FOUND", message, cta }, "toon"));
      exit(1);
      return;
    }
    if (!skillsSub) {
      writeln(formatBuiltinHelp(name, builtin));
      return;
    }
    if (sub?.name === "list") {
      if (help) {
        writeln(formatBuiltinSubcommandHelp(name, builtin, "list"));
        return;
      }
      try {
        const result2 = await list(name, commands, {
          command: sync2?.command,
          depth: sync2?.depth ?? 1,
          description: options.description,
          include: sync2?.include,
          root: sync2?.cwd,
          rootCommand: options.rootCommand
        });
        if (result2.length === 0) {
          writeln("No skills found.");
          return;
        }
        const lines = [];
        const maxLen = Math.max(...result2.map((s) => s.name.length));
        for (const s of result2) {
          const icon = s.installed ? "\u2713" : "\u2717";
          const padding = s.description ? `${" ".repeat(maxLen - s.name.length)}  ${s.description}` : "";
          lines.push(`  ${icon} ${s.name}${padding}`);
        }
        const installedCount = result2.filter((s) => s.installed).length;
        lines.push("");
        lines.push(`${result2.length} skill${result2.length === 1 ? "" : "s"} (${installedCount} installed)`);
        writeln(lines.join("\n"));
      } catch (err) {
        writeln(format2({
          code: "LIST_SKILLS_FAILED",
          message: err instanceof Error ? err.message : String(err)
        }, formatExplicit ? formatFlag : "toon"));
        exit(1);
      }
      return;
    }
    if (help) {
      writeln(formatBuiltinSubcommandHelp(name, builtin, "add"));
      return;
    }
    const rest2 = filtered.slice(skillsIdx + 2);
    const depthArg = rest2.indexOf("--depth");
    const depthEq = rest2.find((t) => t.startsWith("--depth="));
    const depth2 = depthArg !== -1 ? Number(rest2[depthArg + 1]) : depthEq ? Number(depthEq.split("=")[1]) : sync2?.depth ?? 1;
    const global = rest2.includes("--no-global") ? false : void 0;
    try {
      if (!formatExplicit)
        stdout("Syncing...");
      const result2 = await sync(name, commands, {
        command: sync2?.command,
        depth: depth2,
        description: options.description,
        global,
        include: sync2?.include,
        root: sync2?.cwd,
        rootCommand: options.rootCommand
      });
      const lines = [];
      const skillLabel = (s) => s.name;
      const maxLen = Math.max(...result2.skills.map((s) => skillLabel(s).length));
      for (const s of result2.skills) {
        const label = skillLabel(s);
        const padding = s.description ? `${" ".repeat(maxLen - label.length)}  ${s.description}` : "";
        lines.push(`  \u2713 ${label}${padding}`);
      }
      lines.push("");
      lines.push(`${result2.skills.length} skill${result2.skills.length === 1 ? "" : "s"} synced`);
      const body = sync2?.body;
      if (body) {
        lines.push("");
        lines.push(body);
      }
      const suggestions = sync2?.suggestions;
      if (suggestions && suggestions.length > 0) {
        lines.push("");
        lines.push(`Your agent can now use ${name}. Try asking:`);
        for (const s of suggestions)
          lines.push(`  "${s}"`);
      }
      lines.push("");
      lines.push(`Run \`${name} --help\` to see the full command reference.`);
      if (!formatExplicit) {
        stdout("\r\x1B[K");
        writeln(lines.join("\n"));
      }
      if (fullOutput || formatExplicit) {
        const output = { skills: result2.paths };
        if (body)
          output.body = body;
        if (fullOutput && result2.agents.length > 0)
          output.agents = result2.agents;
        writeln(format2(output, formatExplicit ? formatFlag : "toon"));
      }
    } catch (err) {
      writeln(format2({ code: "SYNC_SKILLS_FAILED", message: err instanceof Error ? err.message : String(err) }, formatExplicit ? formatFlag : "toon"));
      exit(1);
    }
    return;
  }
  const mcpIdx = builtinIdx(filtered, name, commands, "mcp");
  if (mcpIdx !== -1) {
    const builtin = findBuiltin("mcp");
    const mcpSub = filtered[mcpIdx + 1];
    const sub = mcpSub ? findBuiltinSubcommand(builtin, mcpSub) : void 0;
    if (mcpSub && !sub) {
      const candidates = builtin.subcommands?.flatMap((sub2) => [sub2.name, ...sub2.aliases ?? []]) ?? [];
      const suggestion = suggest(mcpSub, candidates);
      const didYouMean = suggestion ? ` Did you mean '${suggestion}'?` : "";
      const message = `'${mcpSub}' is not a command for '${name} mcp'.${didYouMean}`;
      const ctaCommands = [];
      if (suggestion) {
        const corrected = argv.map((t) => t === mcpSub ? suggestion : t);
        ctaCommands.push({ command: `${name} ${corrected.join(" ")}` });
      }
      ctaCommands.push({ command: `${name} mcp --help`, description: "see all available commands" });
      const cta = {
        description: ctaCommands.length === 1 ? "Suggested command:" : "Suggested commands:",
        commands: ctaCommands
      };
      if (human) {
        writeln(formatHumanError({ code: "COMMAND_NOT_FOUND", message }));
        writeln(formatHumanCta(cta));
      } else
        writeln(format2({ code: "COMMAND_NOT_FOUND", message, cta }, "toon"));
      exit(1);
      return;
    }
    if (!mcpSub) {
      writeln(formatBuiltinHelp(name, builtin));
      return;
    }
    if (help) {
      writeln(formatBuiltinSubcommandHelp(name, builtin, sub.name));
      return;
    }
    if (sub.name === "doctor") {
      const result2 = await runMcpDoctor(name, commands, options);
      writeln(format2(result2, formatExplicit ? formatFlag : "toon"));
      if (!result2.ok)
        exit(1);
      return;
    }
    const rest2 = filtered.slice(mcpIdx + 2);
    const global = rest2.includes("--no-global") ? false : true;
    let command3 = options.mcp?.command;
    const agents = [...options.mcp?.agents ?? []];
    for (let i = 0; i < rest2.length; i++) {
      const token = rest2[i];
      const eq = token.indexOf("=");
      const flag = eq === -1 ? token : token.slice(0, eq);
      if (flag !== "--command" && flag !== "-c" && flag !== "--agent")
        continue;
      const value = eq === -1 ? rest2[++i] : token.slice(eq + 1);
      if (value === void 0 || !value.trim() || value.startsWith("-") && value.length > 1) {
        const error = { code: "UNKNOWN", message: `Missing value for flag: ${flag}` };
        if (human)
          writeln(formatHumanError(error));
        else
          writeln(format2(error, formatExplicit ? formatFlag : "toon"));
        exit(1);
        return;
      }
      if (flag === "--agent")
        agents.push(value);
      else
        command3 = value;
    }
    try {
      const mcpName = options.mcp?.name ?? name;
      if (!formatExplicit)
        stdout("Registering MCP server...");
      const result2 = await register2(mcpName, {
        ...mcpName === name ? void 0 : { cli: name },
        command: command3,
        global,
        agents,
        ...options.package !== void 0 ? { package: options.package, version: options.version } : void 0
      });
      if (!formatExplicit) {
        stdout("\r\x1B[K");
        const lines = [];
        lines.push(`\u2713 Registered ${mcpName} as MCP server`);
        if (result2.agents.length > 0)
          lines.push(`  Agents: ${result2.agents.join(", ")}`);
        lines.push("");
        lines.push(`Agents can now use ${mcpName} tools.`);
        const suggestions = sync2?.suggestions;
        if (suggestions && suggestions.length > 0) {
          lines.push("");
          lines.push("Try asking:");
          for (const s of suggestions)
            lines.push(`  "${s}"`);
        }
        writeln(lines.join("\n"));
      }
      if (fullOutput || formatExplicit)
        writeln(format2({ name: mcpName, command: result2.command, agents: result2.agents }, formatExplicit ? formatFlag : "toon"));
    } catch (err) {
      writeln(format2({ code: "MCP_ADD_FAILED", message: err instanceof Error ? err.message : String(err) }, formatExplicit ? formatFlag : "toon"));
      exit(1);
    }
    return;
  }
  if (version2 && !help && options.version) {
    writeln(options.version);
    return;
  }
  const hideBuiltins = builtinCommands.filter((b) => commands.has(b.name)).map((b) => b.name);
  if (filtered.length === 0) {
    if (options.rootCommand && human && options.rootCommand.args && hasRequiredArgs(options.rootCommand.args)) {
      const cmd = options.rootCommand;
      await writeBanner();
      writeln(formatCommand(name, {
        alias: cmd.alias,
        aliases: options.aliases,
        configFlag,
        description: cmd.description ?? options.description,
        globals: options.globals,
        version: options.version,
        args: cmd.args,
        env: cmd.env,
        envSource: options.env,
        hint: cmd.hint,
        options: cmd.options,
        examples: formatExamples(cmd.examples),
        usage: cmd.usage,
        commands: commands.size > 0 ? collectHelpCommands(commands) : void 0,
        hideBuiltins,
        hideSkills: !skillsEnabled,
        hideUpdate: !updateEnabled,
        root: true
      }));
      return;
    }
    if (options.rootCommand || options.rootFetch) {
    } else {
      await writeBanner();
      writeln(formatRoot(name, {
        aliases: options.aliases,
        configFlag,
        description: options.description,
        globals: options.globals,
        version: options.version,
        commands: collectHelpCommands(commands),
        hideBuiltins,
        hideSkills: !skillsEnabled,
        hideUpdate: !updateEnabled,
        root: true
      }));
      return;
    }
  }
  const resolved = filtered.length === 0 && options.rootCommand ? { command: options.rootCommand, path: name, rest: [] } : filtered.length === 0 && options.rootFetch ? {
    fetchGateway: {
      _fetch: true,
      fetch: options.rootFetch,
      description: options.description
    },
    middlewares: [],
    path: name,
    rest: []
  } : resolveCommand(commands, filtered);
  if (help && "fetchGateway" in resolved) {
    const commandName = resolved.path === name ? name : `${name} ${resolved.path}`;
    if (resolved.path === name && commands.size > 0)
      writeln(formatRoot(name, {
        aliases: options.aliases,
        configFlag,
        description: options.description,
        version: options.version,
        commands: collectHelpCommands(commands),
        hideBuiltins,
        hideSkills: !skillsEnabled,
        hideUpdate: !updateEnabled,
        root: true
      }));
    else
      writeln(formatFetchHelp(commandName, resolved.fetchGateway.description));
    return;
  }
  if (help) {
    if ("help" in resolved || "error" in resolved) {
      const helpName = "help" in resolved ? `${name} ${resolved.path}` : name;
      const helpDesc = "help" in resolved ? resolved.description : options.description;
      const helpCmds = "help" in resolved ? resolved.commands : commands;
      const isRoot = helpName === name;
      if (isRoot && options.rootCommand && helpCmds.size > 0) {
        const cmd = options.rootCommand;
        writeln(formatCommand(name, {
          alias: cmd.alias,
          aliases: options.aliases,
          configFlag,
          description: cmd.description ?? options.description,
          globals: options.globals,
          version: options.version,
          args: cmd.args,
          env: cmd.env,
          envSource: options.env,
          hint: cmd.hint,
          options: cmd.options,
          examples: formatExamples(cmd.examples),
          usage: cmd.usage,
          commands: collectHelpCommands(helpCmds),
          hideBuiltins,
          hideSkills: !skillsEnabled,
          hideUpdate: !updateEnabled,
          root: true
        }));
      } else {
        writeln(formatRoot(helpName, {
          aliases: isRoot ? options.aliases : void 0,
          configFlag,
          description: helpDesc,
          globals: options.globals,
          version: isRoot ? options.version : void 0,
          commands: collectHelpCommands(helpCmds),
          hideBuiltins,
          hideSkills: !skillsEnabled,
          hideUpdate: !updateEnabled,
          root: isRoot
        }));
      }
    } else if ("command" in resolved) {
      const cmd = resolved.command;
      const isRootCmd = resolved.path === name;
      const commandName = isRootCmd ? name : `${name} ${resolved.path}`;
      const helpSubcommands = "commands" in resolved && resolved.commands && resolved.commands.size > 0 ? collectHelpCommands(resolved.commands) : isRootCmd && options.rootCommand && commands.size > 0 ? collectHelpCommands(commands) : void 0;
      writeln(formatCommand(commandName, {
        alias: cmd.alias,
        aliases: isRootCmd ? options.aliases : cmd.aliases,
        configFlag,
        description: cmd.description,
        globals: options.globals,
        version: isRootCmd ? options.version : void 0,
        args: cmd.args,
        env: cmd.env,
        envSource: options.env,
        hint: cmd.hint,
        options: cmd.options,
        examples: formatExamples(cmd.examples),
        usage: cmd.usage,
        commands: helpSubcommands,
        hideBuiltins,
        hideSkills: !skillsEnabled,
        hideUpdate: !updateEnabled,
        root: isRootCmd
      }));
    }
    return;
  }
  if (schema) {
    if ("help" in resolved) {
      writeln(formatRoot(`${name} ${resolved.path}`, {
        configFlag,
        description: resolved.description,
        globals: options.globals,
        commands: collectHelpCommands(resolved.commands)
      }));
      return;
    }
    if ("error" in resolved) {
      const parent = resolved.path ? `${name} ${resolved.path}` : name;
      const suggestion = suggest(resolved.error, resolved.commands.keys());
      const didYouMean = suggestion ? ` Did you mean '${suggestion}'?` : "";
      writeln(`Error: '${resolved.error}' is not a command for '${parent}'.${didYouMean}`);
      exit(1);
      return;
    }
    if ("fetchGateway" in resolved) {
      writeln("--schema is not supported for fetch commands.");
      exit(1);
      return;
    }
    const cmd = resolved.command;
    const format4 = formatExplicit ? formatFlag : "toon";
    const result2 = {};
    if (cmd.args)
      result2.args = toJsonSchema(cmd.args);
    if (cmd.env)
      result2.env = toJsonSchema(cmd.env);
    if (cmd.options)
      result2.options = toJsonSchema(cmd.options);
    if (cmd.output)
      result2.output = toJsonSchema(cmd.output);
    if (options.globals?.schema)
      result2.globals = toJsonSchema(options.globals.schema);
    writeln(format2(result2, format4));
    return;
  }
  if ("help" in resolved) {
    writeln(formatRoot(`${name} ${resolved.path}`, {
      configFlag,
      description: resolved.description,
      globals: options.globals,
      commands: collectHelpCommands(resolved.commands)
    }));
    return;
  }
  let updateCta;
  if (human && options.update !== false) {
    const update2 = check(name, updateOptions);
    if (update2)
      updateCta = {
        description: `Update available for ${update2.name}:`,
        commands: [
          {
            command: `${displayName} --update`,
            description: `upgrade from ${update2.current} to ${update2.latest}`
          }
        ]
      };
  }
  const noticeCta = mergeFormattedCtas(skillsCta, updateCta);
  const start = performance.now();
  const resolvedFormat = "command" in resolved && resolved.command.format;
  const format3 = formatExplicit ? formatFlag : resolvedFormat || options.format || "toon";
  if (format3 === "yaml")
    await load();
  const rootFallbackBlocked = "error" in resolved && !resolved.path && !resolved.error.startsWith("/") && (() => {
    const candidates = [...resolved.commands.keys()];
    for (const b of builtins)
      candidates.push(b.name);
    return suggest(resolved.error, candidates) !== void 0;
  })();
  const effective = "error" in resolved && options.rootFetch && !resolved.path && !rootFallbackBlocked ? {
    fetchGateway: {
      _fetch: true,
      fetch: options.rootFetch,
      description: options.description
    },
    middlewares: [],
    path: name,
    rest: filtered
  } : "error" in resolved && options.rootCommand && !resolved.path && !rootFallbackBlocked ? { command: options.rootCommand, path: name, rest: filtered } : resolved;
  const effectiveOutputPolicy = "outputPolicy" in resolved && resolved.outputPolicy || options.outputPolicy;
  const renderOutput = !(human && !formatExplicit && effectiveOutputPolicy === "agent-only");
  const render = "command" in effective && !filterPaths ? effective.command.render : void 0;
  function truncate(s) {
    if (tokenLimit == null && tokenOffset == null)
      return { text: s, truncated: false };
    const total = estimateTokenCount(s);
    const offset = tokenOffset ?? 0;
    const end = tokenLimit != null ? offset + tokenLimit : total;
    if (offset === 0 && end >= total)
      return { text: s, truncated: false };
    const sliced = sliceByTokens(s, offset, end);
    const start2 = Math.min(offset, total);
    const actualEnd = Math.min(end, total);
    const nextOffset = actualEnd < total ? actualEnd : void 0;
    return {
      text: `${sliced}
[truncated: showing tokens ${start2}\u2013${actualEnd} of ${total}]`,
      truncated: true,
      nextOffset
    };
  }
  function write(output, custom = true) {
    if (filterPaths && output.ok && output.data != null)
      output = { ...output, data: apply(output.data, filterPaths) };
    if (noticeCta) {
      const existing = output.meta.cta;
      output = {
        ...output,
        meta: {
          ...output.meta,
          cta: existing ? {
            description: existing.description,
            commands: [...existing.commands, ...noticeCta.commands]
          } : noticeCta
        }
      };
    }
    if (tokenCount) {
      const base2 = output.ok ? output.data : output.error;
      const formatted2 = base2 != null ? format2(base2, format3) : "";
      return writeln(String(estimateTokenCount(formatted2)));
    }
    const cta = output.meta.cta;
    if (human && !fullOutput) {
      if (output.ok && output.data != null && renderOutput) {
        const t = truncate((custom ? render?.(output.data) : void 0) ?? format2(output.data, format3));
        writeln(t.text);
      } else if (!output.ok)
        writeln(formatHumanError(output.error));
      if (cta)
        writeln(formatHumanCta(cta));
      return;
    }
    if (fullOutput) {
      if (tokenLimit != null || tokenOffset != null) {
        const dataFormatted = output.ok && output.data != null ? format2(output.data, format3) : !output.ok ? format2(output.error, format3) : "";
        const t = truncate(dataFormatted);
        if (t.truncated) {
          const envelope = output.ok ? { ok: true, data: t.text } : { ok: false, error: t.text };
          const meta = { ...output.meta };
          if (t.nextOffset != null)
            meta.nextOffset = t.nextOffset;
          envelope.meta = meta;
          return writeln(format2(envelope, format3));
        }
      }
      return writeln(format2(output, format3));
    }
    const base = output.ok ? output.data : output.error;
    const formatted = format2(base, format3);
    if (!cta) {
      if (formatted)
        writeln(truncate(formatted).text);
      return;
    }
    const payload = isPlainObject(base) ? { ...base, cta } : { data: base, cta };
    writeln(truncate(format2(payload, format3)).text);
  }
  function writeFailure(failure2, command3) {
    const cta = formatCtaBlock(displayName, failure2.cta);
    write({
      ok: false,
      error: failure2.error,
      meta: {
        command: command3,
        duration: `${Math.round(performance.now() - start)}ms`,
        ...cta ? { cta } : void 0
      }
    });
    exit(failure2.exitCode ?? 1);
  }
  if ("error" in effective) {
    const helpCmd = effective.path ? `${name} ${effective.path} --help` : `${name} --help`;
    const parent = effective.path ? `${name} ${effective.path}` : name;
    const candidates = "commands" in effective ? [...effective.commands.keys()] : [];
    if (!effective.path)
      for (const b of builtins)
        candidates.push(b.name);
    const suggestion = suggest(effective.error, candidates);
    const didYouMean = suggestion ? ` Did you mean '${suggestion}'?` : "";
    const message = `'${effective.error}' is not a command for '${parent}'.${didYouMean}`;
    const ctaCommands = [];
    if (suggestion) {
      const corrected = argv.map((t) => t === effective.error ? suggestion : t);
      ctaCommands.push({ command: `${name} ${corrected.join(" ")}` });
    }
    ctaCommands.push({ command: helpCmd, description: "see all available commands" });
    const cta = {
      description: ctaCommands.length === 1 ? "Suggested command:" : "Suggested commands:",
      commands: ctaCommands
    };
    if (human && !fullOutput) {
      writeln(formatHumanError({ code: "COMMAND_NOT_FOUND", message }));
      const mergedCta = noticeCta ? { ...cta, commands: [...cta.commands, ...noticeCta.commands] } : cta;
      writeln(formatHumanCta(mergedCta));
      exit(1);
      return;
    }
    write({
      ok: false,
      error: { code: "COMMAND_NOT_FOUND", message },
      meta: {
        command: effective.error,
        cta,
        duration: `${Math.round(performance.now() - start)}ms`
      }
    });
    exit(1);
    return;
  }
  const depth = filtered.length - effective.rest.length;
  if ("fetchGateway" in effective) {
    const parsed2 = parseGlobalOptions(true);
    if (!parsed2)
      return;
    const fetchRest = parsed2.slice(depth);
    const { fetchGateway, path: path4 } = effective;
    const fetchMiddleware = [
      ...options.middlewares ?? [],
      ...effective.middlewares ?? []
    ];
    const runFetch = async () => {
      const input = parseArgv(fetchRest);
      if (fetchGateway.basePath)
        input.path = fetchGateway.basePath + input.path;
      const request2 = buildRequest(input);
      const response = await fetchGateway.fetch(request2);
      if (isStreamingResponse(response)) {
        const generator = parseStreamingResponse(response);
        await handleStreaming(generator, {
          name,
          path: path4,
          start,
          format: format3,
          formatExplicit,
          human,
          renderOutput,
          fullOutput,
          truncate,
          write,
          writeln,
          exit
        });
        return;
      }
      const output = await parseResponse(response);
      if (output.ok) {
        write({
          ok: true,
          data: output.data,
          meta: {
            command: path4,
            duration: `${Math.round(performance.now() - start)}ms`
          }
        });
      } else {
        write({
          ok: false,
          error: parseError(output),
          meta: {
            command: path4,
            duration: `${Math.round(performance.now() - start)}ms`
          }
        });
        exit(1);
      }
    };
    try {
      const cliEnv = options.envSchema ? parseEnv(options.envSchema, options.env ?? process.env) : {};
      if (fetchMiddleware.length > 0) {
        const varsMap = varDefaults(options.vars);
        const errorFn = (opts) => ({ [sentinel]: "error", ...opts });
        const mwCtx = {
          agent: !human,
          command: path4,
          displayName,
          env: cliEnv,
          error: errorFn,
          format: format3,
          formatExplicit,
          globals,
          name,
          set(key, value) {
            varsMap[key] = value;
          },
          var: varsMap,
          version: options.version
        };
        const handleMwSentinel = (result2) => {
          if (!isSentinel(result2) || result2[sentinel] !== "error")
            return;
          writeFailure(failure(result2), path4);
        };
        const composed = fetchMiddleware.reduceRight((next, mw) => async () => {
          handleMwSentinel(await mw(mwCtx, next));
        }, runFetch);
        await composed();
      } else {
        await runFetch();
      }
    } catch (error) {
      writeFailure(fromError(error), path4);
    }
    return;
  }
  const { command: command2, path: path3 } = effective;
  const parsed = parseGlobalOptions(true, {
    alias: command2.alias,
    options: command2.options
  });
  if (!parsed)
    return;
  const commandRest = parsed.slice(depth);
  const allMiddleware = [
    ...options.middlewares ?? [],
    ..."middlewares" in resolved ? resolved.middlewares ?? [] : [],
    ...command2.middleware ?? []
  ];
  if (human)
    emitDeprecationWarnings(commandRest, command2.options, command2.alias);
  let defaults;
  if (configEnabled) {
    try {
      defaults = await loadCommandOptionDefaults(name, path3, {
        configDisabled,
        configPath,
        files: options.config?.files,
        loader: options.config?.loader
      });
    } catch (error) {
      writeFailure(fromError(error), path3);
      return;
    }
  }
  const result = await execute(command2, {
    agent: !human,
    argv: commandRest,
    defaults,
    displayName,
    env: options.envSchema,
    envSource: options.env,
    format: format3,
    formatExplicit,
    globals,
    inputOptions: {},
    middlewares: allMiddleware,
    name,
    path: path3,
    vars: options.vars,
    version: options.version
  });
  const duration = `${Math.round(performance.now() - start)}ms`;
  if ("stream" in result) {
    await handleStreaming(result.stream, {
      name: displayName,
      path: path3,
      start,
      format: format3,
      formatExplicit,
      human,
      renderOutput,
      fullOutput,
      truncate,
      write: (output) => write(output, false),
      writeln,
      exit
    });
    return;
  }
  if (result.ok) {
    const cta = formatCtaBlock(displayName, result.cta);
    write({
      ok: true,
      data: result.data,
      meta: {
        command: path3,
        duration,
        ...cta ? { cta } : void 0
      }
    });
  } else {
    if (human && !formatExplicit && result.error.fieldErrors) {
      writeln(formatHumanValidationError(displayName, path3, command2, new ValidationError({
        message: result.error.message,
        fieldErrors: result.error.fieldErrors
      }), options.env, configFlag));
      exit(1);
      return;
    }
    writeFailure(result, path3);
  }
}
function createMcpHttpHandler(name, version2, options = {}) {
  let session;
  let modern;
  function factory(mcp, commands, mcpOptions) {
    return () => createServer(mcp, name, version2, commands, {
      apps: options.apps,
      env: mcpOptions?.env,
      globals: mcpOptions?.globals,
      cache: options.cache,
      instructions: options.instructions,
      middlewares: mcpOptions?.middlewares,
      prompts: options.prompts,
      request: (extra) => extra?.http?.req,
      resources: options.resources,
      resourceTemplates: options.resourceTemplates,
      title: options.title,
      tools: options.tools,
      vars: mcpOptions?.vars
    });
  }
  async function createServer2(commands, mcpOptions, stateless) {
    const mcp = await import("../modules/module-006.mjs");
    const server = factory(mcp, commands, mcpOptions)();
    const transport = new mcp.WebStandardStreamableHTTPServerTransport(stateless ? { enableJsonResponse: true } : {
      sessionIdGenerator: () => crypto.randomUUID(),
      enableJsonResponse: true
    });
    await server.connect(transport);
    return { server, transport };
  }
  return async (req, commands, mcpOptions) => {
    const stateless = options.stateless ?? true;
    if (stateless && req.method !== "POST")
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    const abortReason = () => req.signal.reason ?? new DOMException("This operation was aborted", "AbortError");
    if (req.signal.aborted)
      throw abortReason();
    let stopDetecting;
    const modernRequest = await Promise.race([
      isModernMcpRequest(req),
      new Promise((_resolve, reject) => {
        const abort2 = () => reject(abortReason());
        req.signal.addEventListener("abort", abort2, { once: true });
        stopDetecting = () => req.signal.removeEventListener("abort", abort2);
      })
    ]).finally(() => stopDetecting());
    if (modernRequest) {
      const mcp = await import("../modules/module-006.mjs");
      modern ??= mcp.createMcpHandler(factory(mcp, commands, mcpOptions), { legacy: "reject" });
      return modern.fetch(req);
    }
    if (!stateless) {
      session ??= createServer2(commands, mcpOptions, false).catch((error) => {
        session = void 0;
        throw error;
      });
      return (await session).transport.handleRequest(req);
    }
    if (req.signal.aborted)
      throw abortReason();
    const { server, transport } = await createServer2(commands, mcpOptions, true);
    let closing;
    const close = () => closing ??= server.close();
    let rejectAbort;
    const aborted = new Promise((_resolve, reject) => {
      rejectAbort = reject;
    });
    let didAbort = false;
    const abort = () => {
      if (didAbort)
        return;
      didAbort = true;
      rejectAbort(abortReason());
      void close();
    };
    req.signal.addEventListener("abort", abort, { once: true });
    if (req.signal.aborted)
      abort();
    try {
      if (req.signal.aborted)
        return await aborted;
      return await Promise.race([transport.handleRequest(req), aborted]);
    } finally {
      req.signal.removeEventListener("abort", abort);
      await close();
    }
  };
}
async function isModernMcpRequest(req) {
  let body;
  try {
    body = JSON.parse(await req.clone().text());
  } catch {
    return false;
  }
  const header = req.headers.get("mcp-protocol-version");
  if (header && header >= "2026-07-28")
    return true;
  return (Array.isArray(body) ? body : [body]).some((message) => {
    const meta = message?.params?._meta;
    return typeof meta === "object" && meta !== null && "io.modelcontextprotocol/protocolVersion" in meta;
  });
}
function isOpenapiRoute(segments) {
  if (segments.length === 1)
    return segments[0] === "openapi.json" || segments[0] === "openapi.yml" || segments[0] === "openapi.yaml";
  return segments[0] === ".well-known" && segments[1] === "openapi.json" && segments.length === 2;
}
function generatedOpenapi(name, commands, options) {
  const openapiCli = { name, description: options.description };
  toCommands.set(openapiCli, commands);
  if (options.rootCommand)
    toRootDefinition.set(openapiCli, options.rootCommand);
  if (options.globals)
    toGlobals.set(openapiCli, options.globals);
  return fromCli(openapiCli, {
    title: name,
    ...options.version ? { version: options.version } : void 0,
    ...options.description ? { description: options.description } : void 0
  });
}
async function fetchImpl(name, commands, req, options = {}) {
  const start = performance.now();
  const url = new URL(req.url);
  const segments = url.pathname.split("/").filter(Boolean);
  if (req.method === "GET" && isOpenapiRoute(segments)) {
    const spec = generatedOpenapi(name, commands, options);
    const yaml = segments[0] === "openapi.yml" || segments[0] === "openapi.yaml";
    return new Response(yaml ? (await load()).stringify(spec) : JSON.stringify(spec), {
      status: 200,
      headers: {
        "content-type": yaml ? "application/yaml" : "application/json",
        "cache-control": "public, max-age=300"
      }
    });
  }
  if (segments[0] === "mcp" && segments.length === 1 && options.mcpHandler)
    return options.mcpHandler(req, commands, {
      middlewares: options.middlewares,
      env: options.envSchema,
      globals: options.globals?.schema,
      vars: options.vars
    });
  if (segments[0] === ".well-known" && (segments[1] === "agent-skills" || segments[1] === "skills") && segments.length >= 3 && req.method === "GET") {
    await load();
    const groups = /* @__PURE__ */ new Map();
    const cmds = collectSkillCommands(commands, [], groups, options.rootCommand);
    const files = split(name, cmds, 1, groups, options.command);
    if (segments[2] === "index.json" && segments.length === 3) {
      const skills = files.map((f) => {
        const fmMatch = f.content.match(/^---\n([\s\S]*?)\n---/);
        const meta = fmMatch ? loadSync().parse(fmMatch[1]) : {};
        return { name: f.dir || name, description: meta.description ?? "", content: f.content };
      });
      const index2 = await (async () => {
        if (segments[1] === "agent-skills")
          return discovery({ origin: url.origin, skills });
        return {
          skills: skills.map(({ name: name2, description }) => ({
            name: name2,
            description,
            files: ["SKILL.md"]
          }))
        };
      })();
      return new Response(JSON.stringify(index2), {
        status: 200,
        headers: { "content-type": "application/json", "cache-control": "public, max-age=300" }
      });
    }
    if (segments.length === 4 && segments[3] === "SKILL.md") {
      const file = files.find((f) => (f.dir || name) === segments[2]);
      if (file)
        return new Response(file.content, {
          status: 200,
          headers: { "content-type": "text/markdown", "cache-control": "public, max-age=300" }
        });
      return new Response("Not Found", { status: 404 });
    }
    return new Response("Not Found", { status: 404 });
  }
  let inputOptions2 = {};
  if (req.method === "GET")
    for (const [key, value] of url.searchParams)
      inputOptions2[key] = value;
  else {
    try {
      const contentType = req.headers.get("content-type") ?? "";
      if (contentType.includes("application/json"))
        inputOptions2 = await req.json();
    } catch {
    }
  }
  function jsonResponse(body, status) {
    return new Response(stringify(body), {
      status,
      headers: { "content-type": "application/json" }
    });
  }
  if (segments.length === 0) {
    if (options.rootCommand)
      return executeCommand(name, options.rootCommand, [], inputOptions2, req, start, options);
    return jsonResponse({
      ok: false,
      error: { code: "COMMAND_NOT_FOUND", message: "No root command defined." },
      meta: { command: "/", duration: `${Math.round(performance.now() - start)}ms` }
    }, 404);
  }
  const resolved = resolveCommand(commands, segments);
  if ("error" in resolved) {
    const parent = resolved.path ? `${name} ${resolved.path}` : name;
    const suggestion = suggest(resolved.error, resolved.commands.keys());
    const didYouMean = suggestion ? ` Did you mean '${suggestion}'?` : "";
    return jsonResponse({
      ok: false,
      error: {
        code: "COMMAND_NOT_FOUND",
        message: `'${resolved.error}' is not a command for '${parent}'.${didYouMean}`
      },
      meta: { command: resolved.error, duration: `${Math.round(performance.now() - start)}ms` }
    }, 404);
  }
  if ("help" in resolved)
    return jsonResponse({
      ok: false,
      error: {
        code: "COMMAND_NOT_FOUND",
        message: `'${resolved.path}' is a command group. Specify a subcommand.`
      },
      meta: { command: resolved.path, duration: `${Math.round(performance.now() - start)}ms` }
    }, 404);
  if ("fetchGateway" in resolved)
    return resolved.fetchGateway.fetch(req);
  const { command: command2, path: path3, rest } = resolved;
  const groupMiddlewares = "middlewares" in resolved ? resolved.middlewares : [];
  return executeCommand(path3, command2, rest, inputOptions2, req, start, {
    ...options,
    groupMiddlewares
  });
}
async function executeCommand(path3, command2, rest, inputOptions2, request2, start, options) {
  function jsonResponse(body, status) {
    return new Response(stringify(body), {
      status,
      headers: { "content-type": "application/json" }
    });
  }
  const allMiddleware = [
    ...options.middlewares ?? [],
    ...options.groupMiddlewares ?? [],
    ...command2.middleware ?? []
  ];
  let globals = {};
  let commandInputOptions = inputOptions2;
  if (options.globals) {
    const globalKeys = new Set(Object.keys(options.globals.schema.shape));
    const rawGlobals = {};
    commandInputOptions = {};
    for (const [key, value] of Object.entries(inputOptions2)) {
      if (globalKeys.has(key))
        rawGlobals[key] = value;
      else
        commandInputOptions[key] = value;
    }
    try {
      globals = options.globals.schema.parse(rawGlobals);
    } catch (error) {
      const issues = error?.issues ?? error?.error?.issues ?? [];
      const message = issues.map((i) => i.message).join("; ") || "Validation failed";
      return jsonResponse({
        ok: false,
        error: { code: "VALIDATION_ERROR", message },
        meta: { command: path3, duration: `${Math.round(performance.now() - start)}ms` }
      }, 400);
    }
  }
  const result = await execute(command2, {
    agent: true,
    argv: rest,
    env: options.envSchema,
    format: "json",
    formatExplicit: true,
    globals,
    inputOptions: commandInputOptions,
    middlewares: allMiddleware,
    name: options.name ?? path3,
    parseMode: "split",
    path: path3,
    request: request2,
    vars: options.vars,
    version: options.version
  });
  const duration = `${Math.round(performance.now() - start)}ms`;
  if ("stream" in result) {
    const iterator = result.stream;
    const encoder = new TextEncoder();
    const meta = (cta2) => ({
      command: path3,
      duration: `${Math.round(performance.now() - start)}ms`,
      ...cta2 ? { cta: cta2 } : void 0
    });
    const errorRecord = (failure2) => ({
      type: "error",
      ok: false,
      error: failure2.error,
      meta: meta(formatCtaBlock(options.name ?? path3, failure2.cta))
    });
    const stream = new ReadableStream({
      async cancel() {
        await iterator.return(void 0);
      },
      async pull(controller) {
        try {
          const { value, done } = await iterator.next();
          if (done) {
            if (isSentinel(value) && value[sentinel] === "error") {
              const record = errorRecord(failure(value));
              controller.enqueue(encoder.encode(stringify(record) + "\n"));
              controller.close();
              return;
            }
            const cta2 = isSentinel(value) && value[sentinel] === "ok" ? formatCtaBlock(options.name ?? path3, value.cta) : void 0;
            controller.enqueue(encoder.encode(stringify({
              type: "done",
              ok: true,
              meta: meta(cta2)
            }) + "\n"));
            controller.close();
            return;
          }
          if (isSentinel(value) && value[sentinel] === "error") {
            const record = errorRecord(failure(value));
            controller.enqueue(encoder.encode(stringify(record) + "\n"));
            await iterator.return(void 0);
            controller.close();
            return;
          }
          controller.enqueue(encoder.encode(stringify({ type: "chunk", data: value }) + "\n"));
        } catch (error) {
          const record = errorRecord(fromError(error));
          controller.enqueue(encoder.encode(stringify(record) + "\n"));
          controller.close();
        }
      }
    });
    return new Response(stream, {
      status: 200,
      headers: { "content-type": "application/x-ndjson" }
    });
  }
  if (!result.ok) {
    const cta2 = formatCtaBlock(options.name ?? path3, result.cta);
    return jsonResponse({
      ok: false,
      error: result.error,
      meta: {
        command: path3,
        duration,
        ...cta2 ? { cta: cta2 } : void 0
      }
    }, result.error.code === "VALIDATION_ERROR" ? 400 : 500);
  }
  const cta = formatCtaBlock(options.name ?? path3, result.cta);
  return jsonResponse({
    ok: true,
    data: result.data,
    meta: {
      command: path3,
      duration,
      ...cta ? { cta } : void 0
    }
  }, 200);
}
function formatHumanValidationError(cli, path3, command2, error, envSource, configFlag) {
  const lines = [];
  for (const fe of error.fieldErrors) {
    const line = (() => {
      const target2 = formatValidationTarget(command2, fe.path);
      if (fe.missing)
        return `Error: missing required ${target2.kind} ${target2.label}`;
      if (target2.kind === "environment variable")
        return `Error: invalid value for environment variable ${target2.label}: ${fe.message}`;
      return `Error: invalid value for ${target2.label}: ${fe.message}`;
    })();
    lines.push(line);
  }
  lines.push("See below for usage.");
  lines.push("");
  lines.push(formatCommand(path3 === cli ? cli : `${cli} ${path3}`, {
    alias: command2.alias,
    configFlag,
    description: command2.description,
    args: command2.args,
    env: command2.env,
    envSource,
    hint: command2.hint,
    options: command2.options,
    examples: formatExamples(command2.examples),
    usage: command2.usage
  }));
  return lines.join("\n");
}
function formatValidationTarget(command2, path3) {
  const [head, ...tail] = path3.split(".");
  if (!head)
    return { kind: "argument", label: "input" };
  if (command2.options?.shape[head]) {
    const suffix = tail.length > 0 ? `.${tail.join(".")}` : "";
    return { kind: "option", label: `--${toKebab(head)}${suffix}` };
  }
  if (command2.env?.shape[head]) {
    const suffix = tail.length > 0 ? `.${tail.join(".")}` : "";
    return { kind: "environment variable", label: `${head}${suffix}` };
  }
  return { kind: "argument", label: `<${path3}>` };
}
function resolveCommand(commands, tokens) {
  const [first, ...rest] = tokens;
  if (!first || !commands.has(first))
    return { error: first ?? "(none)", path: "", commands, rest };
  let entry = resolveAlias(commands, commands.get(first));
  const path3 = [first];
  let remaining = rest;
  let inheritedOutputPolicy;
  const collectedMiddlewares = [];
  if (isFetchGateway(entry)) {
    const outputPolicy2 = entry.outputPolicy ?? inheritedOutputPolicy;
    return {
      fetchGateway: entry,
      middlewares: collectedMiddlewares,
      path: path3.join(" "),
      rest: remaining,
      ...outputPolicy2 ? { outputPolicy: outputPolicy2 } : void 0
    };
  }
  while (isGroup(entry)) {
    if (entry.outputPolicy)
      inheritedOutputPolicy = entry.outputPolicy;
    if (entry.middlewares)
      collectedMiddlewares.push(...entry.middlewares);
    const next = remaining[0];
    if (!next && entry.root) {
      const outputPolicy2 = entry.root.outputPolicy ?? inheritedOutputPolicy;
      return {
        command: entry.root,
        commands: entry.commands,
        middlewares: collectedMiddlewares,
        path: path3.join(" "),
        rest: remaining,
        ...outputPolicy2 ? { outputPolicy: outputPolicy2 } : void 0
      };
    }
    if (!next)
      return {
        help: true,
        path: path3.join(" "),
        description: entry.description,
        commands: entry.commands
      };
    const rawChild = entry.commands.get(next);
    if (!rawChild) {
      if (entry.root && !suggest(next, entry.commands.keys())) {
        const outputPolicy2 = entry.root.outputPolicy ?? inheritedOutputPolicy;
        return {
          command: entry.root,
          commands: entry.commands,
          middlewares: collectedMiddlewares,
          path: path3.join(" "),
          rest: remaining,
          ...outputPolicy2 ? { outputPolicy: outputPolicy2 } : void 0
        };
      }
      return {
        error: next,
        path: path3.join(" "),
        commands: entry.commands,
        rest: remaining.slice(1)
      };
    }
    let child = resolveAlias(entry.commands, rawChild);
    path3.push(next);
    remaining = remaining.slice(1);
    entry = child;
    if (isFetchGateway(entry)) {
      const outputPolicy2 = entry.outputPolicy ?? inheritedOutputPolicy;
      return {
        fetchGateway: entry,
        middlewares: collectedMiddlewares,
        path: path3.join(" "),
        rest: remaining,
        ...outputPolicy2 ? { outputPolicy: outputPolicy2 } : void 0
      };
    }
  }
  const outputPolicy = entry.outputPolicy ?? inheritedOutputPolicy;
  return {
    command: entry,
    middlewares: collectedMiddlewares,
    path: path3.join(" "),
    rest: remaining,
    ...outputPolicy ? { outputPolicy } : void 0
  };
}
var validFormats = /* @__PURE__ */ new Set(["toon", "json", "yaml", "md", "jsonl"]);
function extractBuiltinFlags(argv, options = {}) {
  let fullOutput = false;
  let llms = false;
  let llmsFull = false;
  let mcp = false;
  let help = false;
  let update = false;
  let updateCheck = false;
  let version2 = false;
  let schema = false;
  let format3 = "toon";
  let formatExplicit = false;
  let configPath;
  let configDisabled = false;
  let filterPaths;
  let tokenLimit;
  let tokenOffset;
  let tokenCount = false;
  const rest = [];
  const cfgFlag = options.configFlag ? `--${options.configFlag}` : void 0;
  const cfgFlagEq = options.configFlag ? `--${options.configFlag}=` : void 0;
  const noCfgFlag = options.configFlag ? `--no-${options.configFlag}` : void 0;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--full-output")
      fullOutput = true;
    else if (token === "--llms")
      llms = true;
    else if (token === "--llms-full")
      llmsFull = true;
    else if (token === "--mcp")
      mcp = true;
    else if (token === "--help" || token === "-h")
      help = true;
    else if (token === "--update" && options.update !== false)
      update = true;
    else if (token === checkFlag)
      updateCheck = true;
    else if (token === "--version" && (argv[i + 1] === void 0 || argv[i + 1].startsWith("-")))
      version2 = true;
    else if (token === "--schema")
      schema = true;
    else if (token === "--json") {
      format3 = "json";
      formatExplicit = true;
    } else if (token === "--format" && argv[i + 1]) {
      if (!validFormats.has(argv[i + 1]))
        throw new ParseError({
          message: `Invalid format: "${argv[i + 1]}". Expected one of: ${[...validFormats].join(", ")}`
        });
      format3 = argv[i + 1];
      formatExplicit = true;
      i++;
    } else if (cfgFlag && token === cfgFlag) {
      const value = argv[i + 1];
      if (value === void 0)
        throw new ParseError({ message: `Missing value for flag: ${cfgFlag}` });
      configPath = value;
      configDisabled = false;
      i++;
    } else if (cfgFlagEq && token.startsWith(cfgFlagEq)) {
      const value = token.slice(cfgFlagEq.length);
      if (value.length === 0)
        throw new ParseError({ message: `Missing value for flag: ${cfgFlag}` });
      configPath = value;
      configDisabled = false;
    } else if (noCfgFlag && token === noCfgFlag) {
      configPath = void 0;
      configDisabled = true;
    } else if (token === "--filter-output" && argv[i + 1]) {
      filterPaths = parse(argv[i + 1]);
      i++;
    } else if (token === "--token-limit" && argv[i + 1]) {
      const n = Number(argv[i + 1]);
      if (!Number.isFinite(n) || n < 0 || argv[i + 1].trim() === "")
        throw new ParseError({ message: `Invalid value for --token-limit: "${argv[i + 1]}"` });
      tokenLimit = n;
      i++;
    } else if (token === "--token-offset" && argv[i + 1]) {
      const n = Number(argv[i + 1]);
      if (!Number.isFinite(n) || n < 0 || argv[i + 1].trim() === "")
        throw new ParseError({ message: `Invalid value for --token-offset: "${argv[i + 1]}"` });
      tokenOffset = n;
      i++;
    } else if (token === "--token-count")
      tokenCount = true;
    else
      rest.push(token);
  }
  return {
    fullOutput,
    format: format3,
    formatExplicit,
    configPath,
    configDisabled,
    filterPaths,
    tokenLimit,
    tokenOffset,
    tokenCount,
    llms,
    llmsFull,
    mcp,
    help,
    update,
    updateCheck,
    version: version2,
    schema,
    rest
  };
}
async function loadCommandOptionDefaults(cli, path3, options = {}) {
  const parsed = await loadConfig(cli, options);
  return parsed && extractCommandSection(parsed, cli, path3);
}
async function loadConfig(cli, options = {}) {
  if (options.configDisabled)
    return void 0;
  const { loader } = options;
  let targetPath;
  if (options.configPath) {
    targetPath = resolveConfigPath(options.configPath);
  } else {
    const searchPaths = options.files ?? [`${cli}.json`];
    targetPath = await findFirstExisting(searchPaths);
  }
  if (loader) {
    const result = await loader(targetPath);
    if (result === void 0)
      return void 0;
    if (!isRecord(result))
      throw new ParseError({ message: "Config loader must return a plain object or undefined" });
    return result;
  }
  if (!targetPath)
    return void 0;
  return readJsonConfig(targetPath, !!options.configPath);
}
function resolveConfigPath(filePath) {
  if (filePath.startsWith("~/") || filePath === "~") {
    return path2.join(os2.homedir(), filePath.slice(1));
  }
  return path2.resolve(process.cwd(), filePath);
}
async function findFirstExisting(paths) {
  for (const p of paths) {
    const resolved = resolveConfigPath(p);
    try {
      await fs2.access(resolved, fs2.constants.R_OK);
      return resolved;
    } catch {
    }
  }
  return void 0;
}
async function readJsonConfig(targetPath, explicit) {
  let raw;
  try {
    raw = await fs2.readFile(targetPath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      if (explicit)
        throw new ParseError({ message: `Config file not found: ${targetPath}` });
      return void 0;
    }
    throw error;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new ParseError({
      message: `Invalid JSON config file: ${targetPath}`,
      cause: error instanceof Error ? error : void 0
    });
  }
  if (!isRecord(parsed))
    throw new ParseError({
      message: `Invalid config file: expected a top-level object in ${targetPath}`
    });
  return parsed;
}
function extractCommandSection(parsed, cli, path3) {
  const segments = path3 === cli ? [] : path3.split(" ");
  let node = parsed;
  for (const seg of segments) {
    if (!isRecord(node))
      return void 0;
    const commands = node.commands;
    if (!isRecord(commands))
      return void 0;
    node = commands[seg];
    if (node === void 0)
      return void 0;
  }
  if (!isRecord(node))
    throw new ParseError({
      message: `Invalid config section for '${path3}': expected an object`
    });
  const options = node.options;
  if (options === void 0)
    return void 0;
  if (!isRecord(options))
    throw new ParseError({
      message: `Invalid config 'options' for '${path3}': expected an object`
    });
  return Object.keys(options).length > 0 ? options : void 0;
}
function collectHelpCommands(commands) {
  const result = [];
  for (const [name, entry] of commands) {
    if (isAlias(entry))
      continue;
    result.push({ name, description: entry.description });
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}
function builtinIdx(filtered, cliName, commands, builtin) {
  const matches = (token) => token !== void 0 && !commands.has(token) && findBuiltin(token)?.name === builtin;
  if (matches(filtered[0]))
    return 0;
  if (filtered[0] === cliName && matches(filtered[1]))
    return 1;
  return -1;
}
function formatBuiltinHelp(cli, builtin) {
  return formatRoot(`${cli} ${builtin.name}`, {
    aliases: builtin.aliases,
    description: builtin.description,
    commands: builtin.subcommands?.map((s) => ({ name: s.name, description: s.description }))
  });
}
function formatBuiltinSubcommandHelp(cli, builtin, subName) {
  const sub = findBuiltinSubcommand(builtin, subName);
  return formatCommand(`${cli} ${builtin.name} ${subName}`, {
    alias: sub?.alias,
    aliases: sub?.aliases,
    description: sub?.description,
    hideGlobalOptions: true,
    options: sub?.options
  });
}
async function runMcpDoctor(name, commands, options) {
  const warnings = [];
  const errors = [];
  const input = new PassThrough();
  const output = new PassThrough();
  const chunks = [];
  output.on("data", (chunk) => chunks.push(chunk.toString()));
  let serveError;
  const done = serve(options.mcp?.name ?? name, options.version ?? "0.0.0", commands, {
    input,
    output,
    middlewares: options.middlewares,
    env: options.envSchema,
    globals: options.globals?.schema,
    vars: options.vars,
    version: options.version,
    ...options.mcp?.instructions ? { instructions: options.mcp.instructions } : void 0,
    ...options.features,
    ...options.mcp?.title ? { title: options.mcp.title } : void 0,
    tools: { ...options.mcp?.tools, discovery: "direct" }
  }).catch((error) => {
    serveError = error;
  });
  let serveFinished = false;
  void done.finally(() => {
    serveFinished = true;
  });
  input.write(`${stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "incur-doctor", version: "1.0.0" }
    }
  })}
`);
  input.write(`${stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} })}
`);
  await waitForMcpDoctorResponses(chunks, () => serveFinished);
  input.end();
  await done;
  if (serveError)
    return {
      ok: false,
      toolCount: 0,
      tools: [],
      warnings,
      errors: [{ code: "MCP_SERVER_FAILED", message: errorMessage(serveError) }]
    };
  let responses2;
  try {
    responses2 = parseMcpDoctorResponses(chunks);
  } catch (error) {
    return {
      ok: false,
      toolCount: 0,
      tools: [],
      warnings,
      errors: [{ code: "MCP_RESPONSE_PARSE_FAILED", message: errorMessage(error) }]
    };
  }
  const initialize = responses2.find((response) => response.id === 1);
  if (!initialize)
    errors.push({ code: "MCP_INITIALIZE_MISSING", message: "Missing initialize response." });
  else if (initialize.error)
    errors.push({ code: "MCP_INITIALIZE_FAILED", message: mcpErrorMessage(initialize.error) });
  const toolsList = responses2.find((response) => response.id === 2);
  let tools = [];
  if (!toolsList)
    errors.push({ code: "MCP_TOOLS_LIST_MISSING", message: "Missing tools/list response." });
  else if (toolsList.error)
    errors.push({ code: "MCP_TOOLS_LIST_FAILED", message: mcpErrorMessage(toolsList.error) });
  else if (!isRecord(toolsList.result) || !Array.isArray(toolsList.result.tools))
    errors.push({
      code: "MCP_TOOLS_LIST_INVALID",
      message: "tools/list did not return a tools array."
    });
  else
    tools = toolsList.result.tools.filter(isRecord).map((tool) => ({
      name: typeof tool.name === "string" ? tool.name : "",
      ...typeof tool.description === "string" ? { description: tool.description } : void 0
    })).filter((tool) => tool.name);
  if (errors.length === 0 && tools.length === 0)
    warnings.push("No MCP tools exposed.");
  return {
    ok: errors.length === 0,
    toolCount: tools.length,
    tools,
    warnings,
    errors
  };
}
async function waitForMcpDoctorResponses(chunks, finished) {
  const started = Date.now();
  while (!finished() && (chunks.join("").match(/\n/g)?.length ?? 0) < 2) {
    if (Date.now() - started >= 1e3)
      return;
    await new Promise((resolve4) => setTimeout(resolve4, 5));
  }
}
function parseMcpDoctorResponses(chunks) {
  const responses2 = [];
  for (const line of chunks.join("").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed)
      continue;
    const parsed = JSON.parse(trimmed);
    if (!isRecord(parsed))
      throw new Error("Expected JSON-RPC response object.");
    responses2.push(parsed);
  }
  return responses2;
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function mcpErrorMessage(error) {
  if (isRecord(error) && typeof error.message === "string")
    return error.message;
  return stringify(error);
}
function formatFetchHelp(name, description) {
  const lines = [];
  if (description)
    lines.push(`${name} \u2014 ${description}`);
  else
    lines.push(name);
  lines.push("");
  lines.push(`Usage: ${name} <path> [options]`);
  lines.push("");
  lines.push("Path segments are joined into the request URL path.");
  lines.push("");
  lines.push("Options:");
  lines.push("  -X, --method <METHOD>     HTTP method (default: GET, POST if body present)");
  lines.push('  -H, --header "Key: Val"   Set a request header (repeatable)');
  lines.push("  -d, --data <json>          Request body (implies POST)");
  lines.push("      --body <json>          Request body (implies POST)");
  lines.push("  --<key> <value>            Query string parameter");
  return lines.join("\n");
}
async function resolveFsCommandsRoot(directory) {
  if (directory)
    return { directory: fileURLToPath(directory) };
  const entry = process.argv[1];
  if (!entry)
    throw new Error("Could not infer the filesystem command directory without an executed entrypoint. Pass a directory URL to `fs()`.");
  const resolved = path2.resolve(entry);
  try {
    const real = await fs2.realpath(resolved);
    return { directory: path2.dirname(real), exclude: real };
  } catch (error) {
    if (error.code !== "ENOENT")
      throw error;
    return { directory: path2.dirname(resolved), exclude: resolved };
  }
}
async function loadFsCommandRoutes(root) {
  const routes = await discover(root.directory, { exclude: root.exclude });
  return Promise.all(routes.map(async (route) => ({
    ...route,
    command: (await import(pathToFileURL(route.file).href)).default
  })));
}
function isFileCommand(value) {
  return typeof value === "object" && value !== null && value[fileCommandSymbol] === true;
}
function mountFsCommand(commands, segments, command2, source, globals) {
  let scope = commands;
  for (const [index2, segment] of segments.entries()) {
    const final = index2 === segments.length - 1;
    const existing = scope.get(segment);
    if (final) {
      if (!existing)
        scope.set(segment, command2);
      else if (isGroup(existing) && !existing.root) {
        existing.root = command2;
        existing.description ??= command2.description;
      } else
        throw fsCommandCollision(segments, source);
      assertNoGlobalOptionConflicts(segments.join(" "), command2, globals);
      for (const alias of command2.aliases ?? []) {
        if (scope.has(alias))
          throw fsCommandCollision([...segments.slice(0, -1), alias], source);
        scope.set(alias, { _alias: true, target: segment });
      }
      return;
    }
    if (!existing) {
      const group2 = { _group: true, commands: /* @__PURE__ */ new Map() };
      scope.set(segment, group2);
      scope = group2.commands;
      continue;
    }
    if (isAlias(existing) || isFetchGateway(existing))
      throw fsCommandCollision(segments, source);
    if (isGroup(existing)) {
      scope = existing.commands;
      continue;
    }
    const group = {
      _group: true,
      commands: /* @__PURE__ */ new Map(),
      description: existing.description,
      root: existing
    };
    scope.set(segment, group);
    scope = group.commands;
  }
}
function fsCommandCollision(segments, source) {
  return new Error(`Filesystem command '${segments.join(" ")}' from '${source}' conflicts with an existing command or alias.`);
}
function isFetchSource(value) {
  if (typeof value === "function")
    return true;
  if (typeof value !== "object" || value === null)
    return false;
  const source = value;
  return typeof source.fetch === "function" && source.url instanceof URL;
}
function isMcpSourceDefinition(value) {
  if (typeof value !== "object" || value === null || !("mcp" in value))
    return false;
  const source = value.mcp;
  if (typeof source === "string" || source instanceof URL)
    return true;
  return typeof source === "object" && source !== null && "url" in source;
}
function resolveFetch(source) {
  if (typeof source === "function")
    return source;
  return source.fetch;
}
function fetchBaseUrl(source) {
  return typeof source === "function" ? void 0 : source.url;
}
function isGroup(entry) {
  return "_group" in entry;
}
function isFetchGateway(entry) {
  return "_fetch" in entry;
}
function isAlias(entry) {
  return "_alias" in entry;
}
function resolveAlias(commands, entry) {
  if (isAlias(entry))
    return commands.get(entry.target);
  return entry;
}
function assertNoGlobalOptionConflicts(path3, entry, globals) {
  if (!globals || isFetchGateway(entry) || isAlias(entry))
    return;
  if (isGroup(entry)) {
    if (entry.root)
      assertNoGlobalOptionConflicts(path3, entry.root, globals);
    for (const [name, child] of entry.commands)
      assertNoGlobalOptionConflicts(`${path3} ${name}`, child, globals);
    return;
  }
  if (entry.options) {
    const globalKeys = Object.keys(globals.schema.shape);
    const optionKeys = Object.keys(entry.options.shape);
    for (const key of optionKeys) {
      if (globalKeys.includes(key))
        throw new Error(`Command '${path3}' option '${key}' conflicts with a global option. Choose a different name.`);
    }
  }
  if (globals.alias && entry.alias) {
    const globalAliasValues = new Set(Object.values(globals.alias));
    for (const [name, short] of Object.entries(entry.alias)) {
      if (short && globalAliasValues.has(short))
        throw new Error(`Command '${path3}' alias '-${short}' for '${name}' conflicts with a global alias. Choose a different alias.`);
    }
  }
}
var toApps = /* @__PURE__ */ new WeakMap();
var toCommands = /* @__PURE__ */ new WeakMap();
var toPending = /* @__PURE__ */ new WeakMap();
var toLazy = /* @__PURE__ */ new WeakMap();
var toMiddlewares = /* @__PURE__ */ new WeakMap();
var toRootDefinition = /* @__PURE__ */ new WeakMap();
var toRootOptions = /* @__PURE__ */ new WeakMap();
var toConfigEnabled = /* @__PURE__ */ new WeakMap();
var toOutputPolicy = /* @__PURE__ */ new WeakMap();
var toMcpDisabled = /* @__PURE__ */ new WeakMap();
var toGlobals = /* @__PURE__ */ new WeakMap();
var toRootAliases = /* @__PURE__ */ new WeakMap();
var sentinel = /* @__PURE__ */ Symbol.for("incur.sentinel");
function formatHumanError(error) {
  const prefix = error.code === "UNKNOWN" || error.code === "COMMAND_NOT_FOUND" ? "Error" : `Error (${error.code})`;
  let out = `${prefix}: ${error.message}`;
  if (error.fieldErrors)
    for (const fe of error.fieldErrors)
      out += `
  ${fe.path}: ${fe.message}`;
  if (error.hint)
    out += `
Hint: ${error.hint}`;
  return out;
}
function formatHumanCta(cta) {
  const lines = ["", cta.description];
  const maxLen = Math.max(...cta.commands.map((c) => c.command.length));
  for (const c of cta.commands) {
    const desc = c.description ? `  ${"".padEnd(maxLen - c.command.length)}# ${c.description}` : "";
    lines.push(`  ${c.command}${desc}`);
  }
  return lines.join("\n");
}
function mergeFormattedCtas(...blocks) {
  const defined = blocks.filter((block) => block !== void 0);
  if (defined.length === 0)
    return void 0;
  return {
    description: defined[0].description,
    commands: defined.flatMap((block) => block.commands)
  };
}
function hasRequiredArgs(args) {
  return Object.values(args.shape).some((field) => field._zod.optout !== "optional");
}
function isSentinel(value) {
  return typeof value === "object" && value !== null && sentinel in value;
}
async function handleStreaming(generator, ctx) {
  const useJsonl = ctx.format === "jsonl";
  const incremental = useJsonl || !ctx.formatExplicit && ctx.format === "toon";
  const fail = (failure2) => {
    const cta = formatCtaBlock(ctx.name, failure2.cta);
    if (useJsonl)
      ctx.writeln(JSON.stringify({
        type: "error",
        ok: false,
        error: failure2.error,
        ...cta ? { meta: { cta } } : void 0
      }));
    else if (incremental) {
      ctx.writeln(formatHumanError(failure2.error));
      if (cta)
        ctx.writeln(formatHumanCta(cta));
    } else
      ctx.write({
        ok: false,
        error: failure2.error,
        meta: {
          command: ctx.path,
          duration: `${Math.round(performance.now() - ctx.start)}ms`,
          ...cta ? { cta } : void 0
        }
      });
    ctx.exit(failure2.exitCode ?? 1);
  };
  if (incremental) {
    try {
      let returnValue;
      while (true) {
        const { value, done } = await generator.next();
        if (done) {
          returnValue = value;
          break;
        }
        if (isSentinel(value) && value[sentinel] === "error")
          return fail(failure(value));
        if (useJsonl)
          ctx.writeln(stringify({ type: "chunk", data: value }));
        else if (ctx.renderOutput)
          ctx.writeln(ctx.truncate(format2(value, ctx.format)).text);
      }
      if (isSentinel(returnValue) && returnValue[sentinel] === "error")
        return fail(failure(returnValue));
      const cta = isSentinel(returnValue) && returnValue[sentinel] === "ok" ? formatCtaBlock(ctx.name, returnValue.cta) : void 0;
      if (useJsonl)
        ctx.writeln(JSON.stringify({
          type: "done",
          ok: true,
          meta: {
            command: ctx.path,
            duration: `${Math.round(performance.now() - ctx.start)}ms`,
            ...cta ? { cta } : void 0
          }
        }));
      else if (cta)
        ctx.writeln(formatHumanCta(cta));
    } catch (error) {
      fail(fromError(error));
    }
  } else {
    const chunks = [];
    try {
      let returnValue;
      while (true) {
        const { value, done } = await generator.next();
        if (done) {
          returnValue = value;
          break;
        }
        if (isSentinel(value) && value[sentinel] === "error")
          return fail(failure(value));
        chunks.push(value);
      }
      if (isSentinel(returnValue) && returnValue[sentinel] === "error")
        return fail(failure(returnValue));
      const cta = isSentinel(returnValue) && returnValue[sentinel] === "ok" ? formatCtaBlock(ctx.name, returnValue.cta) : void 0;
      ctx.write({
        ok: true,
        data: chunks,
        meta: {
          command: ctx.path,
          duration: `${Math.round(performance.now() - ctx.start)}ms`,
          ...cta ? { cta } : void 0
        }
      });
    } catch (error) {
      fail(fromError(error));
    }
  }
}
function buildIndexManifest(commands, prefix = [], globalsSchema, root) {
  const entries = collectIndexCommands(commands, prefix);
  if (root && prefix.length > 0)
    entries.push({
      name: prefix.join(" "),
      ...root.description ? { description: root.description } : void 0
    });
  return {
    version: "incur.v1",
    commands: entries.sort((a, b) => a.name.localeCompare(b.name)),
    ...globalsSchema ? { globals: toJsonSchema(globalsSchema) } : void 0
  };
}
function collectIndexCommands(commands, prefix) {
  const result = [];
  for (const [name, entry] of commands) {
    if (isAlias(entry))
      continue;
    const path3 = [...prefix, name];
    if (isGroup(entry)) {
      if (entry.root) {
        const cmd = { name: path3.join(" ") };
        if (entry.root.description)
          cmd.description = entry.root.description;
        result.push(cmd);
      }
      result.push(...collectIndexCommands(entry.commands, path3));
    } else {
      const cmd = { name: path3.join(" ") };
      if (isFetchGateway(entry)) {
        if (entry.description)
          cmd.description = entry.description;
      } else if (entry.description)
        cmd.description = entry.description;
      result.push(cmd);
    }
  }
  return result;
}
function buildManifest(commands, prefix = [], globalsSchema, root) {
  const entries = collectCommands(commands, prefix);
  if (root && prefix.length > 0)
    entries.push(commandManifestEntry(prefix, root));
  return {
    version: "incur.v1",
    commands: entries.sort((a, b) => a.name.localeCompare(b.name)),
    ...globalsSchema ? { globals: toJsonSchema(globalsSchema) } : void 0
  };
}
function collectCommands(commands, prefix) {
  const result = [];
  for (const [name, entry] of commands) {
    if (isAlias(entry))
      continue;
    const path3 = [...prefix, name];
    if (isFetchGateway(entry)) {
      const cmd = { name: path3.join(" ") };
      if (entry.description)
        cmd.description = entry.description;
      result.push(cmd);
    } else if (isGroup(entry)) {
      if (entry.root)
        result.push(commandManifestEntry(path3, entry.root));
      result.push(...collectCommands(entry.commands, path3));
    } else {
      result.push(commandManifestEntry(path3, entry));
    }
  }
  return result;
}
function commandManifestEntry(path3, entry) {
  const cmd = { name: path3.join(" ") };
  if (entry.description)
    cmd.description = entry.description;
  const inputSchema = buildInputSchema(entry.args, entry.env, entry.options);
  const outputSchema2 = entry.output ? toJsonSchema(entry.output) : void 0;
  if (inputSchema || outputSchema2) {
    cmd.schema = {};
    if (inputSchema?.args)
      cmd.schema.args = inputSchema.args;
    if (inputSchema?.env)
      cmd.schema.env = inputSchema.env;
    if (inputSchema?.options)
      cmd.schema.options = inputSchema.options;
    if (outputSchema2)
      cmd.schema.output = outputSchema2;
  }
  const examples = formatExamples(entry.examples);
  if (examples) {
    const cmdName = path3.join(" ");
    cmd.examples = examples.map((example) => ({
      ...example,
      command: example.command ? `${cmdName} ${example.command}` : cmdName
    }));
  }
  return cmd;
}
function collectSkillCommands(commands, prefix, groups, rootCommand) {
  const result = [];
  if (rootCommand) {
    const cmd = {};
    if (rootCommand.description)
      cmd.description = rootCommand.description;
    if (rootCommand.args)
      cmd.args = rootCommand.args;
    if (rootCommand.env)
      cmd.env = rootCommand.env;
    if (rootCommand.hint)
      cmd.hint = rootCommand.hint;
    if (isDestructive(rootCommand))
      cmd.hint = appendDestructiveHint(cmd.hint);
    if (rootCommand.options)
      cmd.options = rootCommand.options;
    if (rootCommand.output)
      cmd.output = rootCommand.output;
    const examples = formatExamples(rootCommand.examples);
    if (examples)
      cmd.examples = examples;
    result.push(cmd);
  }
  for (const [name, entry] of commands) {
    if (isAlias(entry))
      continue;
    const path3 = [...prefix, name];
    if (isFetchGateway(entry)) {
      const cmd = { name: path3.join(" ") };
      if (entry.description)
        cmd.description = entry.description;
      cmd.hint = "Fetch gateway. Pass path segments and curl-style flags (-X, -H, -d, --key value).";
      result.push(cmd);
    } else if (isGroup(entry)) {
      if (entry.description)
        groups.set(path3.join(" "), entry.description);
      if (entry.root)
        result.push(skillCommandEntry(path3, entry.root));
      result.push(...collectSkillCommands(entry.commands, path3, groups));
    } else {
      result.push(skillCommandEntry(path3, entry));
    }
  }
  return result.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
}
function skillCommandEntry(path3, entry) {
  const cmd = { name: path3.join(" ") };
  if (entry.description)
    cmd.description = entry.description;
  if (entry.args)
    cmd.args = entry.args;
  if (entry.env)
    cmd.env = entry.env;
  if (entry.hint)
    cmd.hint = entry.hint;
  if (isDestructive(entry))
    cmd.hint = appendDestructiveHint(cmd.hint);
  if (entry.options)
    cmd.options = entry.options;
  if (entry.output)
    cmd.output = entry.output;
  const examples = formatExamples(entry.examples);
  if (examples) {
    const name = path3.join(" ");
    cmd.examples = examples.map((example) => ({
      ...example,
      command: example.command ? `${name} ${example.command}` : name
    }));
  }
  return cmd;
}
function isDestructive(command2) {
  return command2.destructive === true || command2.mcp !== false && command2.mcp?.annotations?.destructiveHint === true;
}
function appendDestructiveHint(hint) {
  if (!hint)
    return destructiveCommandHint;
  if (hint.includes(destructiveCommandHint))
    return hint;
  return `${hint} ${destructiveCommandHint}`;
}
function formatExamples(examples) {
  if (!examples || examples.length === 0)
    return void 0;
  return examples.map((ex) => {
    const parts = [];
    if (ex.args)
      for (const value of Object.values(ex.args))
        parts.push(String(value));
    if (ex.options)
      for (const [key, value] of Object.entries(ex.options))
        parts.push(`--${key} ${value}`);
    const result = { command: parts.join(" ") };
    if (ex.description)
      result.description = ex.description;
    return result;
  });
}
function parseSkillFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match)
    return {};
  const meta = loadSync().parse(match[1]);
  if (!meta || typeof meta !== "object")
    return {};
  return meta;
}
function buildInputSchema(args, env, options) {
  if (!args && !env && !options)
    return void 0;
  const result = {};
  if (args)
    result.args = toJsonSchema(args);
  if (env)
    result.env = toJsonSchema(env);
  if (options)
    result.options = toJsonSchema(options);
  return result;
}
function emitDeprecationWarnings(argv, optionsSchema, alias) {
  if (!optionsSchema)
    return;
  const shape = optionsSchema.shape;
  const deprecatedFlags = /* @__PURE__ */ new Set();
  const deprecatedShorts = /* @__PURE__ */ new Map();
  for (const key of Object.keys(shape)) {
    const meta = shape[key]?.meta?.();
    if (meta?.deprecated) {
      const kebab = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      deprecatedFlags.add(kebab);
      if (alias?.[key])
        deprecatedShorts.set(alias[key], kebab);
    }
  }
  if (deprecatedFlags.size === 0)
    return;
  for (const token of argv) {
    if (token.startsWith("--")) {
      const stripped = token.split("=")[0].slice(2);
      const raw = !deprecatedFlags.has(stripped) && stripped.startsWith("no-") ? stripped.slice(3) : stripped;
      if (deprecatedFlags.has(raw))
        process.stderr.write(`Warning: --${raw} is deprecated
`);
    } else if (token.startsWith("-") && token.length >= 2) {
      for (const ch of token.slice(1))
        if (deprecatedShorts.has(ch))
          process.stderr.write(`Warning: --${deprecatedShorts.get(ch)} is deprecated
`);
    }
  }
}
function resolveDisplayName(name, aliases) {
  const bin = process.argv[1];
  if (!bin)
    return name;
  const basename2 = path2.basename(bin);
  if (basename2 === name)
    return name;
  if (aliases?.includes(basename2))
    return basename2;
  return name;
}

// node_modules/incur/dist/Openapi.js
function fromCli(cli, options = {}) {
  const commands = toCommands.get(cli);
  if (!commands)
    throw new Error("No commands registered on this CLI instance");
  const paths = {};
  const globals = toGlobals.get(cli)?.schema;
  const root = toRootDefinition.get(cli);
  if (root)
    addCommand(paths, [], root, globals);
  for (const [name, entry] of commands)
    addEntry(paths, splitCommandName(name), entry, globals);
  return {
    openapi: "3.2.0",
    info: {
      title: options.title ?? cli.name,
      version: options.version ?? "0.0.0",
      ...options.description ?? cli.description ? { description: options.description ?? cli.description } : void 0
    },
    ...options.servers ? { servers: options.servers } : void 0,
    paths
  };
}
function addEntry(paths, segments, entry, globals) {
  if ("_alias" in entry)
    return;
  if ("_fetch" in entry)
    return;
  if ("_group" in entry) {
    if (entry.root)
      addCommand(paths, segments, entry.root, globals);
    for (const [name, child] of entry.commands)
      addEntry(paths, [...segments, ...splitCommandName(name)], child, globals);
    return;
  }
  addCommand(paths, segments, entry, globals);
}
function splitCommandName(name) {
  return name.split(/\s+/).filter(Boolean);
}
function addCommand(paths, segments, command2, globals) {
  const options = globals ? external_exports.object({ ...command2.options?.shape, ...globals.shape }) : command2.options;
  const argsSchema = command2.args ? toJsonSchema(command2.args) : void 0;
  const optionsSchema = options ? toJsonSchema(options) : void 0;
  const outputSchema2 = command2.output ? toJsonSchema(command2.output) : void 0;
  const args = objectProperties(argsSchema);
  const requiredArgs = new Set(requiredProperties(argsSchema));
  const method = inferMethod(segments);
  const pathVariants = createPathVariants(segments, args, requiredArgs);
  for (const variant of pathVariants) {
    const parameters = [];
    for (const name of variant.args) {
      const schema = args[name] ?? { type: "string" };
      parameters.push({ name, in: "path", required: true, schema });
    }
    if (method === "get" || method === "delete")
      for (const [name, schema] of Object.entries(objectProperties(optionsSchema)))
        parameters.push({
          name,
          in: "query",
          ...requiredProperties(optionsSchema).includes(name) ? { required: true } : void 0,
          schema
        });
    const operation = {
      operationId: operationId(segments, method, variant.args),
      ...command2.description ? { summary: command2.description } : void 0,
      ...parameters.length ? { parameters } : void 0,
      ...requestBody(method, optionsSchema),
      responses: responses(outputSchema2)
    };
    const item = paths[variant.path] ?? {};
    item[method] = operation;
    paths[variant.path] = item;
  }
}
function createPathVariants(segments, args, requiredArgs) {
  const names = Object.keys(args);
  const requiredCount = names.findIndex((name) => !requiredArgs.has(name));
  const baseCount = requiredCount === -1 ? names.length : requiredCount;
  const variants = [];
  for (let count = baseCount; count <= names.length; count++) {
    const included = names.slice(0, count);
    const suffix = included.map((name) => `{${name}}`);
    variants.push({
      args: included,
      path: `/${[...segments, ...suffix].map(encodePathSegment).join("/")}`
    });
  }
  if (variants.length === 0)
    variants.push({ args: [], path: `/${segments.map(encodePathSegment).join("/")}` });
  return variants;
}
function inferMethod(segments) {
  const text = segments.map(splitCamelCase).join(" ").toLowerCase();
  if (/\b(delete|remove|rm|destroy|clear)\b/.test(text))
    return "delete";
  if (/\b(update|edit|modify|set|enable|disable|rename|patch)\b/.test(text))
    return "patch";
  if (/\b(get|list|show|read|search|find|status|describe|info|health|check)\b/.test(text))
    return "get";
  return "post";
}
function splitCamelCase(value) {
  return value.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
}
function requestBody(method, schema) {
  if (!schema || method === "get" || method === "delete")
    return {};
  return {
    requestBody: {
      required: requiredProperties(schema).length > 0,
      content: { "application/json": { schema } }
    }
  };
}
function responses(schema) {
  return {
    "200": {
      description: "Command completed successfully.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["ok", "data", "meta"],
            properties: {
              ok: { const: true },
              data: schema ?? {},
              meta: metaSchema()
            }
          }
        }
      }
    },
    "400": errorResponse("Validation error."),
    "500": errorResponse("Command failed.")
  };
}
function errorResponse(description) {
  return {
    description,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["ok", "error", "meta"],
          properties: {
            ok: { const: false },
            error: {
              type: "object",
              required: ["code", "message"],
              properties: {
                code: { type: "string" },
                message: { type: "string" },
                hint: { type: "string" },
                retryable: { type: "boolean" }
              }
            },
            meta: metaSchema()
          }
        }
      }
    }
  };
}
function metaSchema() {
  return {
    type: "object",
    required: ["command", "duration"],
    properties: {
      command: { type: "string" },
      duration: { type: "string" }
    }
  };
}
function objectProperties(schema) {
  return schema?.properties ?? {};
}
function requiredProperties(schema) {
  return schema?.required ?? [];
}
function operationId(segments, method, args) {
  const raw = [...segments, ...args.length ? [args.join(" ")] : []].join(" ");
  const pascal = raw.replace(/(?:^|[\s_-]+)(\w)/g, (_, char) => char.toUpperCase());
  return `${method}${pascal}`;
}
function encodePathSegment(segment) {
  if (segment.startsWith("{") && segment.endsWith("}"))
    return segment;
  return encodeURIComponent(segment);
}
async function resolve3(source, options = {}) {
  if (typeof source !== "string" && !(source instanceof URL))
    return source;
  const response = await fetch(resolveUrl(source, options.baseUrl));
  if (!response.ok)
    throw new Error(`Failed to fetch OpenAPI spec from ${source}: ${response.status}`);
  return await response.json();
}
function resolveUrl(source, baseUrl) {
  if (source instanceof URL)
    return source;
  try {
    return new URL(source);
  } catch {
    if (baseUrl === void 0)
      throw new Error(`Relative OpenAPI spec URL requires a fetch URL base: ${source}`);
    const base = new URL(baseUrl);
    if (!base.pathname.endsWith("/"))
      base.pathname = `${base.pathname}/`;
    return new URL(source, base);
  }
}
async function generateCommands2(spec, fetch2, options = {}) {
  const resolved = dereference(spec);
  const commands = /* @__PURE__ */ new Map();
  const paths = resolved.paths ?? {};
  const { config } = options;
  const included = openapiOperations(paths).filter(({ method, operation, path: path3 }) => config?.include?.({ method, operation, path: path3 }) ?? true);
  const operations = config?.versions === "latest" ? latestVersions(included) : included;
  const namespaceInfo = getNamespaceInfo(operations);
  if (config?.compact)
    compactOperations(operations);
  for (const { method, operation: op, path: path3, route } of operations) {
    const segments = commandSegments({
      method,
      mode: config?.mode ?? "operation",
      namespaceInfo,
      operation: op,
      path: path3,
      route
    });
    const httpMethod = method.toUpperCase();
    const pathParams = (op.parameters ?? []).filter((p) => p.in === "path");
    const queryParams = (op.parameters ?? []).filter((p) => p.in === "query");
    const headerParams = headerOptions([
      ...(op.parameters ?? []).filter((p) => p.in === "header"),
      ...config?.security === false ? [] : securityHeaderParams(resolved, op)
    ]);
    const body = bodyFields(op.requestBody?.content?.["application/json"]?.schema);
    const bodyProps = body.properties;
    const bodyRequired = new Set(body.required);
    const usedOptionNames = /* @__PURE__ */ new Set([...queryParams.map((p) => p.name), ...Object.keys(bodyProps)]);
    for (const p of headerParams) {
      p.optionName = resolveHeaderOptionName(p.optionName, usedOptionNames);
      usedOptionNames.add(p.optionName);
    }
    let schemas;
    const getSchemas = () => {
      if (schemas)
        return schemas;
      let argsSchema;
      if (pathParams.length > 0) {
        const shape = {};
        for (const p of pathParams) {
          let zodType = p.schema ? toZod(p.schema) : external_exports.string();
          if (p.description)
            zodType = zodType.describe(p.description);
          shape[p.name] = coerceIfNeeded(zodType);
        }
        argsSchema = external_exports.object(shape);
      }
      const optShape = {};
      for (const p of queryParams) {
        let zodType = p.schema ? toZod(p.schema) : external_exports.string();
        if (!p.required)
          zodType = zodType.optional();
        if (p.description)
          zodType = zodType.describe(p.description);
        optShape[p.name] = coerceIfNeeded(zodType);
      }
      for (const [key, schema] of Object.entries(bodyProps)) {
        let zodType = toZod(schema);
        if (!bodyRequired.has(key))
          zodType = zodType.optional();
        optShape[key] = zodType;
      }
      for (const p of headerParams) {
        let zodType = p.schema ? toZod(p.schema) : external_exports.string();
        if (!p.required)
          zodType = zodType.optional();
        zodType = zodType.describe(p.description ?? `${p.name} header`);
        optShape[p.optionName] = coerceIfNeeded(zodType);
      }
      const optionsSchema = Object.keys(optShape).length > 0 ? external_exports.object(optShape) : void 0;
      schemas = { args: argsSchema, options: optionsSchema };
      return schemas;
    };
    setCommand(commands, segments, {
      description: op.summary ?? op.description,
      mcp: {
        annotations: mcpAnnotations(method),
        // Help keeps the short summary; MCP tools surface the full prose.
        ...op.summary && op.description && op.summary !== op.description ? { description: `${op.summary}

${op.description}` } : void 0
      },
      get args() {
        return getSchemas().args;
      },
      get options() {
        return getSchemas().options;
      },
      run: createHandler({
        basePath: options.basePath,
        fetch: fetch2,
        forwardHeaders: config?.forwardHeaders,
        httpMethod,
        path: path3,
        headerParams,
        pathParams,
        queryParams,
        bodyProps
      })
    });
  }
  if (config?.groups)
    describeGroups(commands, config.groups);
  return commands;
}
function describeGroups(commands, groups) {
  for (const [path3, description] of Object.entries(groups)) {
    let entries = commands;
    let group;
    for (const name of path3.trim().split(/\s+/)) {
      const entry = entries.get(name);
      group = entry && "_group" in entry ? entry : void 0;
      if (!group)
        break;
      entries = group.commands;
    }
    if (group)
      group.description = description;
  }
}
function mcpAnnotations(method) {
  const readOnly = ["get", "head", "options", "trace"].includes(method);
  return {
    destructiveHint: !readOnly,
    idempotentHint: readOnly || method === "delete" || method === "put",
    openWorldHint: true,
    readOnlyHint: readOnly
  };
}
var openapiMethods = /* @__PURE__ */ new Set([
  "delete",
  "get",
  "head",
  "options",
  "patch",
  "post",
  "put",
  "trace"
]);
function openapiOperations(paths) {
  const operations = [];
  for (const [path3, methods] of Object.entries(paths))
    for (const [method, operation] of Object.entries(methods))
      if (openapiMethods.has(method))
        operations.push({ method, operation, path: path3, route: path3 });
  return operations;
}
var versionPattern = /^\/v(\d+)(?=\/|$)/;
function latestVersions(operations) {
  const latest = /* @__PURE__ */ new Map();
  for (const entry of operations) {
    const match = versionPattern.exec(entry.path);
    const version2 = match ? Number(match[1]) : 0;
    const route = match ? entry.path.slice(match[0].length) || "/" : entry.path;
    const key = `${entry.method} ${route.replace(/\{[^}]+\}/g, "{}")}`;
    const existing = latest.get(key);
    if (!existing || version2 > existing.version)
      latest.set(key, { entry: { ...entry, route }, version: version2 });
  }
  return [...latest.values()].map(({ entry }) => entry);
}
function securityHeaderParams(spec, operation) {
  const schemes = spec.components?.securitySchemes ?? {};
  const requirements = operation.security ?? spec.security ?? [];
  const headers = [];
  for (const requirement of requirements)
    for (const name of Object.keys(requirement)) {
      const scheme = schemes[name];
      const parameter = securityHeaderParam(name, scheme);
      if (parameter)
        headers.push(parameter);
    }
  return headers;
}
function securityHeaderParam(name, scheme) {
  if (!scheme)
    return void 0;
  if (scheme.type === "apiKey" && scheme.in === "header" && scheme.name)
    return {
      description: scheme.description ?? `${scheme.name} header`,
      in: "header",
      name: scheme.name,
      required: false,
      schema: { type: "string" }
    };
  if (scheme.type === "http" && authorizationSchemes.has(scheme.scheme?.toLowerCase() ?? ""))
    return {
      description: scheme.description ?? `${name} authorization header`,
      in: "header",
      name: "authorization",
      required: false,
      schema: { type: "string" }
    };
  return void 0;
}
var authorizationSchemes = /* @__PURE__ */ new Set(["basic", "bearer"]);
var compactPatternLimit = 100;
var dateTimeFormats = /* @__PURE__ */ new Set(["date", "date-time", "duration", "time"]);
function compactOperations(operations) {
  for (const { operation } of operations) {
    for (const parameter of operation.parameters ?? [])
      if (parameter.schema)
        parameter.schema = compactSchema(parameter.schema);
    const body = operation.requestBody?.content?.["application/json"];
    if (body?.schema)
      body.schema = compactSchema(body.schema);
  }
}
function compactSchema(schema, seen = /* @__PURE__ */ new Map()) {
  const cached = seen.get(schema);
  if (cached)
    return cached;
  const out = { ...schema };
  seen.set(schema, out);
  delete out.example;
  delete out.examples;
  if (typeof out.pattern === "string" && out.pattern.length > compactPatternLimit)
    delete out.pattern;
  if (typeof out.format === "string" && dateTimeFormats.has(out.format))
    delete out.format;
  for (const key of ["allOf", "anyOf", "oneOf", "prefixItems"]) {
    if (!Array.isArray(out[key]))
      continue;
    const entries = out[key].map((entry) => compactSchema(entry, seen)).filter((entry) => Object.keys(entry).length > 0);
    if (entries.length > 0)
      out[key] = entries;
    else
      delete out[key];
  }
  for (const key of ["additionalProperties", "contains", "items", "not", "propertyNames"]) {
    const value = out[key];
    if (isSchemaObject(value))
      out[key] = compactSchema(value, seen);
  }
  for (const key of ["$defs", "patternProperties", "properties"]) {
    const value = out[key];
    if (!isSchemaObject(value))
      continue;
    const map = {};
    for (const [name, entry] of Object.entries(value))
      map[name] = isSchemaObject(entry) ? compactSchema(entry, seen) : entry;
    out[key] = map;
  }
  return out;
}
function isSchemaObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function bodyFields(schema, walk = {
  path: /* @__PURE__ */ new Set(),
  done: /* @__PURE__ */ new Map(),
  cuts: 0
}) {
  if (!isSchemaObject(schema))
    return { properties: {}, required: [] };
  if (walk.path.has(schema)) {
    walk.cuts++;
    return { properties: {}, required: [] };
  }
  const cached = walk.done.get(schema);
  if (cached)
    return cached;
  const cuts = walk.cuts;
  walk.path.add(schema);
  const members = [
    { properties: objectProperties(schema), required: requiredProperties(schema) },
    ...Array.isArray(schema.allOf) ? schema.allOf.map((member) => bodyFields(member, walk)) : []
  ];
  for (const key of ["anyOf", "oneOf"]) {
    if (!Array.isArray(schema[key]))
      continue;
    const variants = schema[key].filter(isObjectVariant).map((variant) => withoutDefaults(bodyFields(variant, walk)));
    if (variants.length === 0)
      continue;
    members.push({
      properties: mergeProperties(variants),
      required: variants[0].required.filter((name) => variants.every((variant) => variant.required.includes(name)))
    });
  }
  walk.path.delete(schema);
  const fields = {
    properties: mergeProperties(members),
    required: [...new Set(members.flatMap((member) => member.required))]
  };
  if (walk.cuts === cuts)
    walk.done.set(schema, fields);
  return fields;
}
function withoutDefaults({ properties, required }) {
  return {
    properties: Object.fromEntries(Object.entries(properties).map(([name, field]) => {
      if (!isSchemaObject(field) || !Object.hasOwn(field, "default"))
        return [name, field];
      const { default: _, ...rest } = field;
      return [name, rest];
    })),
    required
  };
}
function isObjectVariant(schema) {
  if (schema === true)
    return true;
  if (!isSchemaObject(schema))
    return false;
  const { type } = schema;
  return type === void 0 || type === "object" || Array.isArray(type) && type.includes("object");
}
function mergeProperties(fields) {
  const properties = {};
  for (const name of new Set(fields.flatMap((field) => Object.keys(field.properties)))) {
    const schemas = fields.flatMap((field) => Object.hasOwn(field.properties, name) ? [field.properties[name]] : []);
    const [first] = schemas;
    const types = schemas.map(schemaType);
    const [type] = types;
    const defaults = schemas.flatMap((schema) => isSchemaObject(schema) && Object.hasOwn(schema, "default") ? [schema.default] : []);
    const [value] = defaults;
    const kept = defaults.length > 0 && defaults.every((other) => sameSchema(other, value)) ? { default: value } : {};
    properties[name] = (() => {
      if (schemas.every((schema) => sameSchema(schema, first)))
        return first;
      if (type !== void 0 && types.every((other) => sameSchema(other, type)))
        return { type, ...kept };
      return {};
    })();
  }
  return properties;
}
function schemaType(schema) {
  if (!isSchemaObject(schema))
    return void 0;
  if (schema.type !== void 0)
    return schema.type;
  const { const: value } = schema;
  if (typeof value === "boolean" || typeof value === "string" || typeof value === "number")
    return typeof value;
  return void 0;
}
function sameSchema(a, b) {
  if (a === b)
    return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}
function headerOptions(parameters) {
  const seen = /* @__PURE__ */ new Set();
  const headers = [];
  for (const parameter of parameters) {
    const normalized = parameter.name.toLowerCase();
    if (seen.has(normalized))
      continue;
    seen.add(normalized);
    headers.push({ ...parameter, optionName: normalized });
  }
  return headers;
}
function resolveHeaderOptionName(optionName, used) {
  if (!used.has(optionName))
    return optionName;
  const prefix = `header-${optionName}`;
  if (!used.has(prefix))
    return prefix;
  for (let index2 = 2; ; index2++) {
    const candidate = `${prefix}-${index2}`;
    if (!used.has(candidate))
      return candidate;
  }
}
function getNamespaceInfo(operations) {
  const pathOperations = /* @__PURE__ */ new Map();
  const parentPaths = /* @__PURE__ */ new Set();
  for (const { route } of operations) {
    pathOperations.set(route, (pathOperations.get(route) ?? 0) + 1);
    const segments = namespaceNames(route);
    for (let i = 1; i < segments.length; i++)
      parentPaths.add(`/${segments.slice(0, i).join("/")}`);
  }
  return { parentPaths, pathOperations };
}
function commandSegments(options) {
  const { method, mode, namespaceInfo, operation, path: path3, route } = options;
  if (mode === "operation")
    return [{ name: operation.operationId ?? `${method}_${path3.replace(/[/{}]/g, "_")}` }];
  const segments = namespaceSegments(route, operation);
  const needsMethod = segments.length === 0 || namespaceInfo.parentPaths.has(namespacePath(route)) || (namespaceInfo.pathOperations.get(route) ?? 0) > 1;
  const describedSegments = describeNamespaceLeaf(segments, operation.summary ?? operation.description);
  return [
    ...describedSegments.length > 0 ? describedSegments : [{ name: "root" }],
    ...needsMethod ? [{ name: method }] : []
  ];
}
function namespaceSegments(path3, operation) {
  return path3.split("/").map((segment) => namespaceSegment(segment, operation)).filter(isCommandSegment);
}
function namespaceNames(path3) {
  return namespaceSegments(path3).map((segment) => segment.name);
}
function namespacePath(path3) {
  return `/${namespaceNames(path3).join("/")}`;
}
function namespaceSegment(segment, operation) {
  if (!segment)
    return void 0;
  const name = segment.startsWith("{") && segment.endsWith("}") ? segment.slice(1, -1) : segment;
  const description = operation?.parameters?.find((parameter) => parameter.in === "path" && parameter.name === name)?.description;
  return {
    ...description ? { description } : void 0,
    name: name.replace(/[^\w.-]+/g, "-")
  };
}
function isCommandSegment(segment) {
  return segment !== void 0;
}
function describeNamespaceLeaf(segments, description) {
  if (!description || segments.length === 0)
    return segments;
  return segments.map((segment, index2) => index2 === segments.length - 1 && !segment.description ? { ...segment, description } : segment);
}
function setCommand(commands, segments, command2) {
  const [head, ...tail] = segments;
  if (!head)
    return;
  if (tail.length === 0) {
    commands.set(head.name, command2);
    return;
  }
  const group = getGroup(commands, head);
  setCommand(group.commands, tail, command2);
}
function getGroup(commands, segment) {
  const existing = commands.get(segment.name);
  if (existing && "_group" in existing) {
    if (!existing.description && segment.description)
      existing.description = segment.description;
    return existing;
  }
  const group = {
    _group: true,
    commands: /* @__PURE__ */ new Map(),
    ...segment.description ? { description: segment.description } : void 0
  };
  commands.set(segment.name, group);
  return group;
}
function createHandler(config) {
  return async (context) => {
    const { args = {}, options = {} } = context;
    let urlPath = (config.basePath ?? "") + config.path;
    for (const p of config.pathParams) {
      const value = args[p.name];
      if (value !== void 0)
        urlPath = urlPath.replace(`{${p.name}}`, String(value));
    }
    const query = new URLSearchParams();
    for (const p of config.queryParams) {
      const value = options[p.name];
      if (value !== void 0)
        query.set(p.name, String(value));
    }
    let body;
    const bodyKeys = Object.keys(config.bodyProps);
    if (bodyKeys.length > 0) {
      const bodyObj = {};
      for (const key of bodyKeys)
        if (options[key] !== void 0)
          bodyObj[key] = options[key];
      if (Object.keys(bodyObj).length > 0)
        body = JSON.stringify(bodyObj);
    }
    const input = {
      path: urlPath,
      method: config.httpMethod,
      headers: new Headers(),
      body,
      query
    };
    for (const p of config.headerParams) {
      const value = options[p.optionName];
      if (value !== void 0)
        input.headers.set(p.name, String(value));
    }
    for (const name of config.forwardHeaders ?? []) {
      const value = context.request?.headers.get(name);
      if (!input.headers.has(name) && value !== null && value !== void 0)
        input.headers.set(name, value);
    }
    if (body && !input.headers.has("content-type"))
      input.headers.set("content-type", "application/json");
    const request2 = buildRequest(input);
    const response = await config.fetch(request2);
    const output = await parseResponse(response);
    if (!output.ok)
      return context.error(parseError(output));
    return output.data;
  };
}
function toZod(schema) {
  return external_exports.fromJSONSchema(schema);
}
function coerceIfNeeded(schema) {
  const isOptional = schema instanceof external_exports.ZodOptional;
  const inner = isOptional ? schema.unwrap() : schema;
  const coerced = (() => {
    if (inner instanceof external_exports.ZodNumber)
      return isOptional ? external_exports.coerce.number().optional() : external_exports.coerce.number();
    if (inner instanceof external_exports.ZodBoolean)
      return isOptional ? external_exports.coerce.boolean().optional() : external_exports.coerce.boolean();
    if (inner instanceof external_exports.ZodUnion) {
      const options = inner._zod?.def?.options;
      if (options?.some((o) => o instanceof external_exports.ZodNumber))
        return isOptional ? external_exports.coerce.number().optional() : external_exports.coerce.number();
      if (options?.some((o) => o instanceof external_exports.ZodBoolean))
        return isOptional ? external_exports.coerce.boolean().optional() : external_exports.coerce.boolean();
    }
    return void 0;
  })();
  if (!coerced)
    return schema;
  const desc = schema.description ?? inner.description;
  return desc ? coerced.describe(desc) : coerced;
}

export {
  fromCli,
  resolve3 as resolve,
  generateCommands2 as generateCommands,
  toZod,
  coerceIfNeeded,
  Openapi_exports,
  resolve as resolve2,
  generateCommands as generateCommands2,
  sync,
  list,
  hasInstalledSkills,
  readHash,
  SyncSkills_exports,
  command,
  create,
  toCommands,
  toPending,
  toLazy,
  toRootDefinition,
  toRootOptions,
  toConfigEnabled,
  toGlobals,
  collectSkillCommands,
  formatExamples,
  parseSkillFrontmatter,
  Cli_exports
};
