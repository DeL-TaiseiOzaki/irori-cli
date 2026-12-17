import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  formatCtaBlock,
  renderCtaText
} from "./chunk-ZBUYWZV6.mjs";
import {
  normalize,
  stringify
} from "./chunk-SWQISAKM.mjs";
import {
  elicitation,
  execute,
  failure,
  fromError,
  isError,
  isOk
} from "./chunk-I7UIWQ2Z.mjs";
import {
  parseDefaults,
  zodParse
} from "./chunk-DTQHEZHZ.mjs";
import {
  toJsonSchema
} from "./chunk-EAJBB46B.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Mcp.js
var Mcp_exports = {};
__export(Mcp_exports, {
  callTool: () => callTool,
  collectTools: () => collectTools,
  createServer: () => createServer,
  filterTools: () => filterTools,
  registerTools: () => registerTools,
  serve: () => serve
});
async function serve(name, version, commands, options = {}) {
  const [mcp, { serveStdio, StdioServerTransport }] = await Promise.all([
    import("../modules/module-006.mjs"),
    import("../modules/module-010.mjs")
  ]);
  const { apps, prompts, resources, resourceTemplates } = options;
  const tools = collectTools(commands, [], [], options.tools, options.globals, options.defaults?.options);
  for (const tool of tools)
    appUri(apps, tool);
  for (const app of apps ?? [])
    appResource(app);
  for (const template of resourceTemplates ?? [])
    templatePattern(template.uriTemplate);
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  serveStdio(() => createServer(mcp, name, version, commands, {
    apps,
    defaults: options.defaults,
    env: options.env,
    globals: options.globals,
    cache: options.cache,
    instructions: options.instructions,
    middlewares: options.middlewares,
    prompts,
    resources,
    resourceTemplates,
    title: options.title,
    tools: options.tools,
    vars: options.vars
  }), { transport: new StdioServerTransport(input, output) });
}
function createServer(mcp, name, version, commands, options = {}) {
  const { fromJsonSchema, McpServer } = mcp;
  const server = new McpServer({ name, ...options.title ? { title: options.title } : void 0, version }, {
    // Registers `tools/list` up front so a CLI without tools answers with an empty list.
    capabilities: { tools: {} },
    ...options.instructions ? { instructions: options.instructions } : void 0,
    ...options.cache ? { cacheHints: cacheHints(options.cache) } : void 0
  });
  registerTools(server, commands, {
    apps: options.apps,
    defaults: options.defaults,
    env: options.env,
    fromJsonSchema,
    globals: options.globals,
    middlewares: options.middlewares,
    name,
    request: options.request,
    sendNotification: (notification) => server.server.notification(notification),
    tools: options.tools,
    vars: options.vars,
    version
  });
  registerFeatures(mcp, server, options);
  return server;
}
function cacheHints({ ttlMs, cacheScope }) {
  const hint = {
    ...ttlMs !== void 0 ? { ttlMs } : void 0,
    ...cacheScope ? { cacheScope } : void 0
  };
  return {
    "tools/list": hint,
    "prompts/list": hint,
    "resources/list": hint,
    "resources/templates/list": hint,
    "server/discover": hint
  };
}
var appMimeType = "text/html;profile=mcp-app";
function registerFeatures(mcp, server, { prompts = [], resourceTemplates = [], ...features }) {
  const resources = [...features.resources ?? [], ...(features.apps ?? []).map(appResource)];
  const { ProtocolError, ResourceNotFoundError } = mcp;
  const invalid = (message, data) => new ProtocolError(-32602, message, data);
  const templates = resourceTemplates.map((template) => ({
    template,
    pattern: templatePattern(template.uriTemplate)
  }));
  const low = server.server;
  const icons = (value) => value.icons ? { icons: value.icons } : void 0;
  if (resources.length > 0 || templates.length > 0) {
    low.registerCapabilities({ resources: { listChanged: true } });
    low.setRequestHandler("resources/list", () => ({
      resources: resources.map((resource) => ({
        uri: resource.uri,
        name: resource.name,
        ...describe(resource),
        ...resource.mimeType ? { mimeType: resource.mimeType } : void 0,
        ...icons(resource)
      }))
    }));
    low.setRequestHandler("resources/templates/list", () => ({
      resourceTemplates: resourceTemplates.map((template) => ({
        uriTemplate: template.uriTemplate,
        name: template.name,
        ...describe(template),
        ...template.mimeType ? { mimeType: template.mimeType } : void 0,
        ...icons(template)
      }))
    }));
    low.setRequestHandler("resources/read", async (request) => {
      const { uri } = request.params;
      const resource = resources.find((resource2) => resource2.uri === uri);
      if (resource)
        return { contents: contents(await resource.read(), uri, resource.mimeType) };
      for (const { template, pattern } of templates) {
        const variables = matchTemplate(pattern, uri);
        if (!variables)
          continue;
        return { contents: contents(await template.read(uri, variables), uri, template.mimeType) };
      }
      throw new ResourceNotFoundError(uri);
    });
  }
  if (prompts.length > 0) {
    low.registerCapabilities({ prompts: { listChanged: true } });
    low.setRequestHandler("prompts/list", () => ({
      prompts: prompts.map((prompt) => ({
        name: prompt.name,
        ...describe(prompt),
        ...prompt.args ? { arguments: promptArguments(prompt.args) } : void 0,
        ...icons(prompt)
      }))
    }));
    low.setRequestHandler("prompts/get", async (request) => {
      const { name, arguments: raw = {} } = request.params;
      const prompt = prompts.find((prompt2) => prompt2.name === name);
      if (!prompt)
        throw invalid(`Prompt ${name} not found`);
      let args = raw;
      if (prompt.args) {
        const parsed = prompt.args.safeParse(raw);
        if (!parsed.success)
          throw invalid(`Invalid arguments for prompt ${name}: ${issues(parsed.error.issues)}`);
        args = parsed.data;
      }
      const rendered = await prompt.get(args);
      return {
        ...prompt.description ? { description: prompt.description } : void 0,
        messages: typeof rendered === "string" ? [{ role: "user", content: { type: "text", text: rendered } }] : rendered
      };
    });
  }
  if (prompts.length > 0 || templates.length > 0) {
    low.registerCapabilities({ completions: {} });
    low.setRequestHandler("completion/complete", async (request) => {
      const { ref, argument, context } = request.params;
      const completer = (() => {
        if (ref.type === "ref/prompt") {
          const prompt = prompts.find((prompt2) => prompt2.name === ref.name);
          if (!prompt)
            throw invalid(`Prompt ${ref.name} not found`);
          return own(prompt.complete, argument.name);
        }
        const template = resourceTemplates.find((template2) => template2.uriTemplate === ref.uri);
        if (template)
          return own(template.complete, argument.name);
        if (resources.some((resource) => resource.uri === ref.uri))
          return void 0;
        throw invalid(`Resource template ${ref.uri} not found`);
      })();
      const values = completer ? await completer(argument.value, { arguments: context?.arguments ?? {} }) : [];
      return {
        completion: {
          values: values.slice(0, 100),
          ...completer ? { total: values.length } : void 0,
          hasMore: values.length > 100
        }
      };
    });
  }
}
function describe(value) {
  return {
    ...value.title ? { title: value.title } : void 0,
    ...value.description ? { description: value.description } : void 0
  };
}
function own(complete, name) {
  return complete && Object.hasOwn(complete, name) ? complete[name] : void 0;
}
function contents(result, uri, mimeType) {
  const list = typeof result === "string" ? [{ text: result }] : Array.isArray(result) ? result : [result];
  return list.map((item) => {
    const { uri: own2, mimeType: type, ...body } = item;
    return {
      uri: own2 ?? uri,
      ...type ?? mimeType ? { mimeType: type ?? mimeType } : void 0,
      ...body
    };
  });
}
function appResource({ html, csp, prefersBorder, ...app }) {
  if (!app.uri.startsWith("ui://"))
    throw new Error(`MCP app "${app.name}" needs a ui:// URI, got "${app.uri}".`);
  const keys = ["connectDomains", "resourceDomains", "frameDomains", "baseUriDomains"];
  const ui = {
    ...csp ? { csp: Object.fromEntries(keys.filter((key) => csp[key]).map((key) => [key, csp[key]])) } : void 0,
    ...prefersBorder !== void 0 ? { prefersBorder } : void 0
  };
  const meta = Object.keys(ui).length > 0 ? { _meta: { ui } } : void 0;
  return { ...app, mimeType: appMimeType, read: () => ({ text: html, ...meta }) };
}
function promptArguments(args) {
  return Object.entries(args.shape).map(([name, schema]) => ({
    name,
    ...schema.description ? { description: schema.description } : void 0,
    required: !schema.safeParse(void 0).success
  }));
}
function issues(list) {
  return list.map((issue) => issue.path.length > 0 ? `${issue.path.map(String).join(".")}: ${issue.message}` : issue.message).join(", ");
}
function templatePattern(template) {
  if (!/^(?:[^{}]|\{\w+\})*$/.test(template))
    throw new Error(`Unsupported URI template: ${template}`);
  const parts = template.split(/\{(\w+)\}/);
  return {
    literals: parts.filter((_, i) => i % 2 === 0),
    names: parts.filter((_, i) => i % 2 === 1)
  };
}
function matchTemplate({ literals, names }, uri) {
  const values = [];
  const failed = /* @__PURE__ */ new Set();
  const from = (index, start) => {
    if (index === names.length)
      return start === uri.length;
    const key = index * (uri.length + 1) + start;
    if (failed.has(key))
      return false;
    let end = start;
    while (end < uri.length && uri[end] !== "/" && uri[end] !== ",")
      end++;
    const literal = literals[index + 1];
    for (let stop = end; stop > start; stop--) {
      if (!uri.startsWith(literal, stop))
        continue;
      values[index] = uri.slice(start, stop);
      if (from(index + 1, stop + literal.length))
        return true;
    }
    failed.add(key);
    return false;
  };
  if (!uri.startsWith(literals[0]) || !from(0, literals[0].length))
    return void 0;
  return Object.fromEntries(names.map((name, i) => [name, values[i]]));
}
async function callTool(tool, params, options = {}) {
  const mcpReq = options.extra?.mcpReq;
  const elicitation2 = elicitation(mcpReq?.envelope ? {
    capabilities: mcpReq.envelope["io.modelcontextprotocol/clientCapabilities"],
    inputResponses: mcpReq.inputResponses,
    requestState: mcpReq.requestState?.()
  } : void 0);
  const result = await runTool(tool, params, { ...options, elicit: elicitation2.elicit });
  return elicitation2.pending() ?? result;
}
async function runTool(tool, params, options = {}) {
  const allMiddleware = [
    ...options.middlewares ?? [],
    ...tool.middlewares ?? [],
    ...tool.command.middleware ?? []
  ];
  let globals = {};
  let inputOptions = params;
  if (options.globals) {
    const argKeys = new Set(Object.keys(tool.command.args?.shape ?? {}));
    const globalKeys = new Set(Object.keys(options.globals.shape));
    const rawGlobals = {};
    inputOptions = {};
    for (const [key, value] of Object.entries(params)) {
      if (globalKeys.has(key))
        rawGlobals[key] = value;
      if (!globalKeys.has(key) || argKeys.has(key))
        inputOptions[key] = value;
    }
    try {
      globals = options.parsed ? rawGlobals : zodParse(options.globals, rawGlobals);
    } catch (error) {
      const { fieldErrors, message } = error;
      const text2 = JSON.stringify({ code: "VALIDATION_ERROR", message, fieldErrors });
      return { content: [{ type: "text", text: text2 }], isError: true };
    }
  }
  const result = await execute(tool.command, {
    agent: true,
    argv: [],
    env: options.env,
    format: "json",
    formatExplicit: true,
    globals,
    inputOptions,
    middlewares: allMiddleware,
    name: options.name ?? tool.name,
    parseMode: "flat",
    path: tool.name,
    elicit: options.elicit,
    request: options.request,
    vars: options.vars,
    version: options.version
  });
  if ("stream" in result) {
    const chunks = [];
    const progressToken = options.extra?.mcpReq?._meta?.progressToken;
    let i = 0;
    let returned;
    try {
      while (true) {
        const { done, value } = await result.stream.next();
        if (done) {
          returned = value;
          break;
        }
        if (isError(value)) {
          await result.stream.return(void 0);
          return toolFailure(failure(value), options.name ?? tool.name);
        }
        chunks.push(value);
        if (progressToken !== void 0 && options.sendNotification)
          await options.sendNotification({
            method: "notifications/progress",
            params: { progressToken, progress: ++i, message: stringify(value) }
          });
      }
    } catch (err) {
      return toolFailure(fromError(err), options.name ?? tool.name);
    }
    if (isError(returned))
      return toolFailure(failure(returned), options.name ?? tool.name);
    const cta2 = isOk(returned) ? formatCtaBlock(options.name ?? tool.name, returned.cta) : void 0;
    const text2 = stringify(chunks);
    return {
      content: [{ type: "text", text: cta2 ? `${text2}

${renderCtaText(cta2)}` : text2 }],
      ...cta2 ? { _meta: { cta: cta2 } } : void 0
    };
  }
  if (!result.ok)
    return toolFailure(result, options.name ?? tool.name);
  const data = result.data ?? null;
  const jsonData = normalize(data);
  const cta = formatCtaBlock(options.name ?? tool.name, result.cta);
  const text = stringify(jsonData);
  return {
    // Append rendered suggestions to the text so models see them (most clients drop _meta).
    content: [{ type: "text", text: cta ? `${text}

${renderCtaText(cta)}` : text }],
    ...data !== null && tool.outputSchema ? { structuredContent: jsonData } : void 0,
    ...cta ? { _meta: { cta } } : void 0
  };
}
function toolFailure(failure2, name) {
  const { error, exitCode } = failure2;
  const cta = formatCtaBlock(name, failure2.cta);
  let text = error.fieldErrors ? JSON.stringify(error) : error.message ?? "Command failed";
  if (error.hint)
    text += `
Hint: ${error.hint}`;
  if (cta)
    text += `

${renderCtaText(cta)}`;
  return {
    content: [{ type: "text", text }],
    _meta: {
      ...cta ? { cta } : void 0,
      error: {
        code: error.code,
        ...exitCode !== void 0 ? { exitCode } : void 0,
        ...error.retryable !== void 0 ? { retryable: error.retryable } : void 0
      }
    },
    isError: true
  };
}
function registerTools(server, commands, options) {
  const globals = withDefaults(options.globals, options.defaults?.globals);
  const resolved = { ...options, globals };
  const tools = collectTools(commands, [], [], options.tools, globals, options.defaults?.options);
  for (const tool of tools)
    appUri(options.apps, tool);
  if (tools.length === 0)
    return;
  if ((options.tools?.discovery ?? "progressive") === "direct") {
    for (const tool of tools)
      registerDirectTool(server, tool, resolved);
    return;
  }
  registerDiscoveryTools(server, tools, resolved);
}
function appUri(apps, tool) {
  if (!tool.app)
    return void 0;
  const app = apps?.find((app2) => app2.name === tool.app);
  if (!app)
    throw new Error(`Tool "${tool.name}" links to unknown MCP app "${tool.app}".`);
  return app.uri;
}
function registerDirectTool(server, tool, options) {
  const mergedShape = {
    ...tool.command.args?.shape,
    ...tool.command.options?.shape,
    ...options.globals?.shape
  };
  for (const [key, header] of Object.entries(tool.headers ?? {}))
    mergedShape[key] = mergedShape[key].meta({ "x-mcp-header": header });
  const hasInput = Object.keys(mergedShape).length > 0;
  server.registerTool(tool.name, {
    ...tool.title ? { title: tool.title } : void 0,
    ...tool.icons ? { icons: tool.icons } : void 0,
    ...tool.description ? { description: tool.description } : void 0,
    ...hasInput ? { inputSchema: external_exports.object(mergedShape) } : void 0,
    ...tool.outputSchema ? { outputSchema: options.fromJsonSchema(tool.outputSchema) } : void 0,
    ...tool.annotations ? { annotations: tool.annotations } : void 0,
    ...tool.instructions || tool.app ? {
      _meta: {
        ...tool.instructions ? { instructions: tool.instructions } : void 0,
        ...tool.app ? { ui: { resourceUri: appUri(options.apps, tool) } } : void 0
      }
    } : void 0
  }, async (...callArgs) => {
    const params = hasInput ? callArgs[0] : {};
    const extra = hasInput ? callArgs[1] : callArgs[0];
    return callTool(tool, params, { ...callOptions(options, extra), parsed: true });
  });
}
function registerDiscoveryTools(server, tools, options) {
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  server.registerTool("search_tools", {
    description: "Search or page through available tools by capability. Returns names and descriptions without loading their schemas. Inspect a result before calling it.",
    inputSchema: external_exports.object({
      limit: external_exports.number().int().min(1).max(20).default(5).describe("Maximum matches."),
      offset: external_exports.number().int().min(0).default(0).describe("Matches to skip."),
      query: external_exports.string().default("").describe("Capability to find. Empty lists all tools.")
    }),
    annotations: catalogAnnotations
  }, async (params) => {
    const matches = searchTools(tools, params.query);
    const page = matches.slice(params.offset, params.offset + params.limit);
    return toolResult({
      tools: page.map((tool) => ({
        name: tool.name,
        ...tool.description ? { description: tool.description } : void 0,
        ...tool.annotations ? { annotations: tool.annotations } : void 0
      })),
      ...params.offset + page.length < matches.length ? { nextOffset: params.offset + page.length } : void 0
    });
  });
  server.registerTool("get_tool_details", {
    description: "Inspect one tool returned by search_tools. Returns its complete input schema and metadata.",
    inputSchema: external_exports.object({ name: external_exports.string().min(1).describe("Exact tool name.") }),
    annotations: catalogAnnotations
  }, async (params) => {
    const tool = byName.get(params.name);
    if (!tool)
      return toolError(`Unknown tool: ${params.name}`);
    return toolResult({
      name: tool.name,
      ...tool.title ? { title: tool.title } : void 0,
      ...tool.description ? { description: tool.description } : void 0,
      inputSchema: tool.inputSchema,
      ...tool.outputSchema ? { outputSchema: tool.outputSchema } : void 0,
      ...tool.annotations ? { annotations: tool.annotations } : void 0,
      ...tool.icons ? { icons: tool.icons } : void 0,
      ...tool.instructions ? { instructions: tool.instructions } : void 0
    });
  });
  server.registerTool("call_read_tool", {
    description: "Execute a tool marked read-only after inspecting its schema with get_tool_details.",
    inputSchema: callSchema,
    annotations: readAnnotations
  }, async (params, extra) => {
    const tool = byName.get(params.name);
    if (!tool)
      return toolError(`Unknown tool: ${params.name}`);
    if (tool.annotations?.readOnlyHint !== true)
      return toolError(`Tool is not read-only: ${params.name}`);
    return callTool(tool, params.arguments, callOptions(options, extra));
  });
  server.registerTool("call_write_tool", {
    description: "Execute a writable or unclassified tool after inspecting its schema with get_tool_details.",
    inputSchema: callSchema,
    annotations: writeAnnotations
  }, async (params, extra) => {
    const tool = byName.get(params.name);
    if (!tool)
      return toolError(`Unknown tool: ${params.name}`);
    if (tool.annotations?.readOnlyHint === true)
      return toolError(`Tool is read-only: ${params.name}`);
    return callTool(tool, params.arguments, callOptions(options, extra));
  });
}
var callSchema = external_exports.object({
  name: external_exports.string().min(1).describe("Exact tool name."),
  arguments: external_exports.record(external_exports.string(), external_exports.unknown()).default({}).describe("Arguments from its schema.")
});
var catalogAnnotations = {
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
  readOnlyHint: true
};
var readAnnotations = {
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
  readOnlyHint: true
};
var writeAnnotations = {
  destructiveHint: true,
  idempotentHint: false,
  openWorldHint: true,
  readOnlyHint: false
};
function callOptions(options, extra) {
  return {
    env: options.env,
    extra,
    globals: options.globals,
    middlewares: options.middlewares,
    name: options.name,
    request: options.request?.(extra),
    ...options.sendNotification ? { sendNotification: options.sendNotification } : void 0,
    vars: options.vars,
    version: options.version
  };
}
function searchTools(tools, query) {
  const normalized = normalizeSearch(query);
  const terms = normalized.split(" ").filter(Boolean);
  return tools.map((tool) => ({ tool, score: toolScore(tool, normalized, terms) })).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name)).map(({ tool }) => tool);
}
function toolScore(tool, query, terms) {
  const name = normalizeSearch(tool.name);
  const description = normalizeSearch(tool.description ?? "");
  if (name === query)
    return 1e3;
  let score = name.startsWith(query) ? 100 : name.includes(query) ? 50 : 0;
  for (const term of terms) {
    if (name.split(" ").includes(term))
      score += 20;
    else if (name.includes(term))
      score += 10;
    if (description.includes(term))
      score += 2;
  }
  return score;
}
function normalizeSearch(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function toolResult(value) {
  return { content: [{ type: "text", text: stringify(value) }] };
}
function toolError(message) {
  return { ...toolResult({ error: message }), isError: true };
}
function collectTools(commands, prefix, parentMiddlewares = [], filter, globals, config) {
  const tools = filterTools(collectToolEntries(commands, prefix, parentMiddlewares, globals, config), filter);
  assertUniqueToolNames(tools);
  return tools.sort((a, b) => a.name.localeCompare(b.name));
}
function collectToolEntries(commands, prefix, parentMiddlewares = [], globals, config) {
  const result = [];
  for (const [name, entry] of commands) {
    if ("_alias" in entry)
      continue;
    if (entry.mcp === false)
      continue;
    const path = [...prefix, name];
    if ("_group" in entry && entry._group) {
      const groupMw = [
        ...parentMiddlewares,
        ...entry.middlewares ?? []
      ];
      if (entry.root && entry.root.mcp !== false)
        result.push(toToolEntry(entry.root, path, groupMw, globals, config));
      result.push(...collectToolEntries(entry.commands, path, groupMw, globals, config));
    } else
      result.push(toToolEntry(entry, path, parentMiddlewares, globals, config));
  }
  return result;
}
function toToolEntry(entry, path, middlewares, globals, config) {
  const mcp = entry.mcp === false ? void 0 : entry.mcp;
  const outputSchema = entry.output ? mcpOutputSchema(entry.output) : void 0;
  const values = config ? parseDefaults(config(path), entry.options) : void 0;
  const options = withDefaults(entry.options, values);
  const command = options === entry.options ? entry : { ...entry, options };
  const name = mcp?.name ?? path.join("_");
  const inputSchema = buildToolSchema(entry.args, options, globals);
  if (mcp?.headers)
    assertHeaders(name, mcp.headers, inputSchema);
  return {
    name,
    description: mcp?.description ?? entry.description,
    inputSchema,
    ...outputSchema ? { outputSchema } : void 0,
    ...mcp?.annotations ? { annotations: mcp.annotations } : void 0,
    ...mcp?.title ? { title: mcp.title } : void 0,
    ...mcp?.icons ? { icons: mcp.icons } : void 0,
    ...mcp?.headers ? { headers: mcp.headers } : void 0,
    ...mcp?.instructions ? { instructions: mcp.instructions } : void 0,
    ...mcp?.app ? { app: mcp.app } : void 0,
    command,
    ...middlewares.length > 0 ? { middlewares } : void 0
  };
}
function withDefaults(schema, values) {
  if (!schema || !values || Object.keys(values).length === 0)
    return schema;
  const shape = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, schema.shape[key].default(value)]));
  return schema.safeExtend(shape);
}
function assertHeaders(name, headers, inputSchema) {
  const properties = inputSchema.properties;
  const seen = /* @__PURE__ */ new Map();
  for (const [key, header] of Object.entries(headers)) {
    const fail = (reason) => {
      throw new Error(`Invalid MCP header on tool ${name}: ${reason}`);
    };
    const type = properties[key]?.type;
    if (type === void 0)
      fail(`${key} is not an input`);
    if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(header))
      fail(`'${header}' is not a valid HTTP header name`);
    if (type !== "string" && type !== "integer" && type !== "boolean")
      fail(`${key} must be a string, integer, or boolean`);
    const prior = seen.get(header.toLowerCase());
    if (prior !== void 0)
      fail(`'${header}' duplicates '${prior}'`);
    seen.set(header.toLowerCase(), header);
  }
}
function filterTools(tools, filter) {
  if (!filter)
    return tools;
  const includes = filter.include?.map(patternToRegExp);
  const excludes = filter.exclude?.map(patternToRegExp) ?? [];
  return tools.filter((tool) => {
    if (excludes.some((pattern) => pattern.test(tool.name)))
      return false;
    if (!includes || includes.length === 0)
      return true;
    return includes.some((pattern) => pattern.test(tool.name));
  });
}
function patternToRegExp(pattern) {
  const escaped = pattern.replace(/[|\\{}()[\]^$+?.]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${escaped}$`);
}
function assertUniqueToolNames(tools) {
  const seen = /* @__PURE__ */ new Set();
  for (const tool of tools) {
    if (seen.has(tool.name))
      throw new Error(`Duplicate MCP tool name: ${tool.name}`);
    seen.add(tool.name);
  }
}
function mcpOutputSchema(output) {
  const schema = toJsonSchema(output);
  if (schema.type === "object")
    return schema;
  return void 0;
}
function buildToolSchema(args, options, globals) {
  const properties = {};
  const required = [];
  for (const schema of [args, options, globals]) {
    if (!schema)
      continue;
    const json = toJsonSchema(schema);
    Object.assign(properties, json.properties ?? {});
    required.push(...json.required ?? []);
  }
  if (required.length > 0)
    return { type: "object", properties, required };
  return { type: "object", properties };
}

export {
  serve,
  createServer,
  callTool,
  registerTools,
  collectTools,
  filterTools,
  Mcp_exports
};
