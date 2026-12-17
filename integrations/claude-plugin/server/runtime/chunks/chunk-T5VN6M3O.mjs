import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  isRecord
} from "./chunk-BQBKTT7P.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Fetch.js
var Fetch_exports = {};
__export(Fetch_exports, {
  buildRequest: () => buildRequest,
  fromRequest: () => fromRequest,
  isStreamingResponse: () => isStreamingResponse,
  parseArgv: () => parseArgv,
  parseError: () => parseError,
  parseResponse: () => parseResponse,
  parseStreamingResponse: () => parseStreamingResponse
});
var reservedFlags = /* @__PURE__ */ new Set(["method", "body", "data", "header"]);
var reservedShort = { X: "method", d: "data", H: "header" };
function fromRequest(url, options = {}) {
  const base = new URL(url);
  const { headers: defaultHeaders, ...init } = options;
  return {
    url: base,
    fetch(request) {
      const incoming = new URL(request.url);
      const target = new URL(base);
      target.pathname = joinPath(base.pathname, incoming.pathname);
      target.search = incoming.search;
      const headers = new Headers(defaultHeaders);
      request.headers.forEach((value, key) => headers.set(key, value));
      return fetch(new Request(new Request(target, request), { ...init, headers }));
    }
  };
}
function joinPath(basePath, path) {
  const prefix = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${prefix}${suffix}` || "/";
}
function parseArgv(argv) {
  const segments = [];
  const headers = new Headers();
  const query = new URLSearchParams();
  let method;
  let body;
  let i = 0;
  while (i < argv.length) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        const key = token.slice(2, eqIdx);
        const value = token.slice(eqIdx + 1);
        if (reservedFlags.has(key))
          handleReserved(key, value);
        else
          query.set(key, value);
        i++;
      } else {
        const key = token.slice(2);
        const value = argv[i + 1];
        if (value === void 0)
          throw new Error(`Missing value for --${key}`);
        if (reservedFlags.has(key))
          handleReserved(key, value);
        else
          query.set(key, value);
        i += 2;
      }
    } else if (token.startsWith("-") && token.length === 2) {
      const short = token[1];
      const mapped = reservedShort[short];
      if (mapped) {
        const value = argv[i + 1];
        if (value === void 0)
          throw new Error(`Missing value for -${short}`);
        handleReserved(mapped, value);
        i += 2;
      } else {
        i++;
      }
    } else {
      segments.push(token);
      i++;
    }
  }
  function handleReserved(key, value) {
    if (key === "method")
      method = value.toUpperCase();
    else if (key === "body" || key === "data")
      body = value;
    else if (key === "header") {
      const colonIdx = value.indexOf(":");
      if (colonIdx !== -1) {
        const name = value.slice(0, colonIdx).trim();
        const val = value.slice(colonIdx + 1).trim();
        headers.set(name, val);
      }
    }
  }
  return {
    // Collapse slashes so a path token like `/users` cannot become a protocol-relative `//users`.
    path: `/${segments.join("/")}`.replace(/\/{2,}/g, "/"),
    method: method ?? (body !== void 0 ? "POST" : "GET"),
    headers,
    body,
    query
  };
}
function buildRequest(input) {
  const url = new URL(input.path, "http://localhost");
  input.query.forEach((value, key) => url.searchParams.set(key, value));
  const init = {
    method: input.method,
    headers: input.headers
  };
  if (input.body !== void 0) {
    init.body = input.body;
    if (!input.headers.has("content-type"))
      input.headers.set("content-type", "application/json");
  }
  return new Request(url.toString(), init);
}
function isStreamingResponse(response) {
  return response.body !== null && response.headers.get("content-type") === "application/x-ndjson";
}
async function* parseStreamingResponse(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done)
      break;
    buffer += decoder.decode(value, { stream: true });
    let newlineIdx;
    while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newlineIdx).trim();
      buffer = buffer.slice(newlineIdx + 1);
      if (line.length === 0)
        continue;
      try {
        yield JSON.parse(line);
      } catch {
        yield line;
      }
    }
  }
  const remaining = buffer.trim();
  if (remaining.length > 0) {
    try {
      yield JSON.parse(remaining);
    } catch {
      yield remaining;
    }
  }
}
async function parseResponse(response) {
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return {
    ok: response.ok,
    status: response.status,
    data,
    headers: response.headers
  };
}
function parseError(output) {
  const { data, status } = output;
  const error = isRecord(data) && isRecord(data.error) ? data.error : void 0;
  const code = typeof error?.code === "string" && error.code ? error.code : `HTTP_${status}`;
  const message = (() => {
    if (isRecord(data) && "message" in data)
      return String(data.message);
    if (error && "message" in error)
      return String(error.message);
    if (typeof data === "string")
      return data;
    return `HTTP ${status}`;
  })();
  return { code, message };
}

export {
  fromRequest,
  parseArgv,
  buildRequest,
  isStreamingResponse,
  parseStreamingResponse,
  parseResponse,
  parseError,
  Fetch_exports
};
