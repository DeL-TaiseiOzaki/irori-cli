import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  connectionDirectory,
  readConnectionData,
  readConnectionFile
} from "./chunk-IJ4W6LT4.mjs";
import {
  CliError
} from "./chunk-MKNQNQAK.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";

// src/desktop.ts
import http from "node:http";
var text = external_exports.string();
var externalInfo = external_exports.object({
  connection: external_exports.object({
    id: text,
    label: text,
    workspaceId: text,
    agent: text,
    access: external_exports.enum(["default", "full-access"]),
    allowJobs: external_exports.boolean(),
    fileAccess: external_exports.enum(["none", "read", "read-write"]).optional()
  }),
  workspace: external_exports.object({ id: text, name: text }),
  vaults: external_exports.array(external_exports.object({ scopeId: text, name: text })),
  capabilities: external_exports.array(text).optional()
});
var jobStates = [
  "accepted",
  "starting",
  "running",
  "awaiting_user",
  "cancel_requested",
  "succeeded",
  "failed",
  "cancelled",
  "interrupted"
];
var externalJob = external_exports.object({
  id: text,
  connectionId: text,
  connectionLabel: text,
  scopeId: text,
  task: text,
  requestKey: text,
  createdAt: text,
  updatedAt: text,
  state: external_exports.enum(jobStates),
  conversationId: text.optional(),
  runId: text.optional(),
  result: text.optional(),
  error: text.optional(),
  attention: external_exports.enum(["permission", "question"]).optional()
});
var infoReply = external_exports.object({
  version: external_exports.literal(1),
  info: externalInfo
});
var jobReply = external_exports.object({ version: external_exports.literal(1), job: externalJob });
var descriptor = external_exports.object({
  version: external_exports.literal(2),
  kind: external_exports.literal("desktop"),
  id: text,
  label: text,
  address: text,
  token: external_exports.string().min(24).max(512).regex(/^[A-Za-z0-9._~+/-]+=*$/),
  createdAt: text,
  active: external_exports.boolean()
});
function desktopAddress(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new CliError(
      "CONNECTION",
      "The desktop connection address is invalid."
    );
  }
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port || url.username || url.password || url.pathname !== "/" || url.search || url.hash)
    throw new CliError(
      "CONNECTION",
      "A desktop connection must use its local 127.0.0.1 endpoint."
    );
  return url;
}
async function load(options) {
  const value = options.connectionFile ? await readConnectionFile(options.connectionFile) : await readConnectionData(
    connectionDirectory(process.env),
    options.connection
  );
  const parsed = descriptor.safeParse(value);
  if (!parsed.success)
    throw new CliError(
      "CONNECTION",
      "Use a desktop connection created in irori Settings \u2192 External tools. A saved agent-run bridge is not a desktop connection."
    );
  desktopAddress(parsed.data.address);
  if (!parsed.data.active)
    throw new CliError(
      "CONNECTION",
      "irori is not running. Start the desktop; its saved connection will be refreshed."
    );
  return parsed.data;
}
async function request(options, method, route, schema, input, preserveErrorCode = false) {
  if (options.signal?.aborted)
    throw new CliError(
      "CANCELLED",
      "Cancelled. Accepted jobs continue in irori."
    );
  const connection = await load(options);
  const url = new URL(route, desktopAddress(connection.address));
  const body = input === void 0 ? void 0 : JSON.stringify(input);
  const response = await new Promise((resolve, reject) => {
    let settled = false;
    let timer;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
      error ? reject(error) : resolve(value);
    };
    const req = http.request(
      url,
      {
        method,
        agent: false,
        headers: {
          authorization: `Bearer ${connection.token}`,
          ...body === void 0 ? {} : {
            "content-type": "application/json",
            "content-length": Buffer.byteLength(body)
          }
        }
      },
      (res) => {
        const chunks = [];
        let bytes = 0;
        res.on("data", (chunk) => {
          bytes += chunk.length;
          if (bytes > 2 * 1024 * 1024) {
            finish(
              new CliError(
                "PROTOCOL",
                "The desktop reply is too large. A submitted job may have been accepted."
              )
            );
            req.destroy();
          } else chunks.push(chunk);
        });
        res.on("end", () => {
          if (settled) return;
          let data;
          try {
            data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          } catch {
            finish(
              new CliError(
                "PROTOCOL",
                "The desktop returned invalid JSON. A submitted job may have been accepted."
              )
            );
            return;
          }
          if (res.statusCode !== 200 && res.statusCode !== 202) {
            const failure = external_exports.object({
              version: external_exports.literal(1),
              error: external_exports.object({ code: text, message: text })
            }).safeParse(data);
            const message = failure.success ? failure.data.error.message.replaceAll(
              connection.token,
              "[redacted]"
            ) : `The desktop refused the request (HTTP ${res.statusCode ?? "unknown"}).`;
            finish(
              new CliError(
                res.statusCode === 401 || res.statusCode === 403 ? "CONNECTION" : "COMMAND",
                message,
                preserveErrorCode && failure.success && /^[A-Z][A-Z0-9_]{0,63}$/.test(failure.data.error.code) ? failure.data.error.code : void 0
              )
            );
          } else finish(void 0, data);
        });
        res.on(
          "error",
          () => finish(
            new CliError(
              "CONNECTION",
              "The desktop connection ended before a reply. A submitted job may have been accepted."
            )
          )
        );
      }
    );
    const abort = () => {
      finish(
        new CliError(
          "CANCELLED",
          "Cancelled. Accepted jobs continue in irori."
        )
      );
      req.destroy();
    };
    req.on(
      "error",
      () => finish(
        new CliError(
          "CONNECTION",
          "irori is not reachable. Keep the desktop open; a submitted job may already exist."
        )
      )
    );
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) {
      abort();
      return;
    }
    if (options.timeout > 0)
      timer = setTimeout(() => {
        finish(
          new CliError(
            "CONNECTION",
            "Timed out waiting for irori. Check the job using its request key before submitting another intent."
          )
        );
        req.destroy();
      }, options.timeout * 1e3);
    req.end(body);
  });
  const parsed = schema.safeParse(response);
  if (!parsed.success)
    throw new CliError(
      "PROTOCOL",
      "The desktop returned an invalid versioned reply."
    );
  return JSON.parse(
    JSON.stringify(parsed.data).replaceAll(connection.token, "[redacted]")
  );
}
var desktopInfo = (options) => request(options, "GET", "/v1/info", infoReply);
async function startJob(options, vault, task, requestKey) {
  if (!task.trim() || task.length > 3e4 || task.includes("\0") || !requestKey.trim() || requestKey.length > 160 || requestKey.includes("\0"))
    throw new CliError(
      "USAGE",
      "Supply a nonempty task up to 30000 characters and a request key up to 160 characters."
    );
  const started = Date.now();
  const { info } = await desktopInfo(options);
  const exact = info.vaults.filter((entry) => entry.scopeId === vault);
  const matches = exact.length ? exact : info.vaults.filter((entry) => entry.name === vault);
  if (matches.length !== 1)
    throw new CliError(
      "USAGE",
      matches.length ? "That vault name is ambiguous. Use its granted vault ID." : "That vault is not available to this connection. Use info to see its granted vaults."
    );
  const remaining = options.timeout > 0 ? options.timeout - (Date.now() - started) / 1e3 : 0;
  if (options.timeout > 0 && remaining <= 0)
    throw new CliError(
      "CONNECTION",
      "Timed out checking the connection before submitting the job."
    );
  return request(
    { ...options, timeout: remaining },
    "POST",
    "/v1/jobs",
    jobReply,
    { scopeId: matches[0].scopeId, task, requestKey }
  );
}
function jobPath(id) {
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(id))
    throw new CliError("USAGE", "The job ID is invalid.");
  return `/v1/jobs/${encodeURIComponent(id)}`;
}
var getJob = (options, id) => request(options, "GET", jobPath(id), jobReply);
var cancelJob = (options, id) => request(options, "POST", `${jobPath(id)}/cancel`, jobReply);
async function waitJob(options, id, interval) {
  const deadline = options.timeout > 0 ? Date.now() + options.timeout * 1e3 : Infinity;
  while (true) {
    const remaining = deadline - Date.now();
    if (remaining <= 0)
      throw new CliError(
        "CONNECTION",
        "Timed out waiting for the job. The accepted job continues in irori."
      );
    const reply = await getJob(
      {
        ...options,
        timeout: Number.isFinite(remaining) ? remaining / 1e3 : 0
      },
      id
    );
    if ([
      "succeeded",
      "failed",
      "cancelled",
      "interrupted",
      "awaiting_user"
    ].includes(reply.job.state))
      return reply;
    await new Promise((resolve, reject) => {
      const finish = () => {
        options.signal?.removeEventListener("abort", abort);
        resolve();
      };
      const timer = setTimeout(
        finish,
        Math.min(interval * 1e3, Math.max(1, deadline - Date.now()))
      );
      const abort = () => {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", abort);
        reject(
          new CliError(
            "CANCELLED",
            "Cancelled. Accepted jobs continue in irori."
          )
        );
      };
      options.signal?.addEventListener("abort", abort, { once: true });
      if (options.signal?.aborted) abort();
    });
  }
}

export {
  externalInfo,
  jobStates,
  externalJob,
  infoReply,
  jobReply,
  request,
  desktopInfo,
  startJob,
  getJob,
  cancelJob,
  waitJob
};
