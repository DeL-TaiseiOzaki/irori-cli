import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  DEFAULT_MAX_SUBSCRIPTIONS,
  StdioListenRouter
} from "../chunks/chunk-2MKY4N5X.mjs";
import {
  McpServer,
  installModernOnlyHandlers,
  serverIdentityOf
} from "../chunks/chunk-L5BYRAGH.mjs";
import {
  default as default2
} from "../chunks/chunk-AMA47LM6.mjs";
import {
  ProtocolErrorCode,
  ReadBuffer,
  SUPPORTED_MODERN_PROTOCOL_VERSIONS,
  UnsupportedProtocolVersionError,
  carriesValidModernEnvelopeClaim,
  envelopeClaimVersion,
  hasEnvelopeClaim,
  isJSONRPCErrorResponse,
  isJSONRPCNotification,
  isJSONRPCRequest,
  isJSONRPCResultResponse,
  modernOnlyStrictRejection,
  requestMetaOf,
  serializeMessage,
  setNegotiatedProtocolVersion,
  validateEnvelopeMeta
} from "../chunks/chunk-NG26MNO5.mjs";
import "../chunks/chunk-346PS5DN.mjs";
import "../chunks/chunk-NPEENEK3.mjs";
import "../chunks/chunk-NEK57LPC.mjs";
import "../chunks/chunk-FDWJYGHZ.mjs";
import "../chunks/chunk-ZKEMBEZ6.mjs";
import "../chunks/chunk-ELJSZFXH.mjs";
import "../chunks/chunk-JC6HOKBZ.mjs";
import "../chunks/chunk-J4VG7PYO.mjs";
import "../chunks/chunk-G2KDDH2F.mjs";
import "../chunks/chunk-ZQD3M7AQ.mjs";
import "../chunks/chunk-32XG6YOB.mjs";
import "../chunks/chunk-7TBWDVSJ.mjs";
import "../chunks/chunk-P526X5UY.mjs";
import "../chunks/chunk-FPQJIRB4.mjs";
import "../chunks/chunk-QBTP4YS3.mjs";
import "../chunks/chunk-ADHHPTS2.mjs";
import "../chunks/chunk-5KDVYIQD.mjs";
import "../chunks/chunk-SMY23I25.mjs";
import "../chunks/chunk-VPBTNKWI.mjs";
import "../chunks/chunk-GFVDRD5E.mjs";
import "../chunks/chunk-RPSBA3JA.mjs";
import "../chunks/chunk-6JBXUPUG.mjs";
import "../chunks/chunk-552YTTOA.mjs";
import "../chunks/chunk-HIO2I6UG.mjs";
import "../chunks/chunk-JZ3TCIAL.mjs";
import "../chunks/chunk-HGKBCJW7.mjs";
import "../chunks/chunk-5BFVEKEG.mjs";
import "../chunks/chunk-M35AU67L.mjs";
import "../chunks/chunk-FRT7SHYN.mjs";
import "../chunks/chunk-3QPTVNBC.mjs";
import "../chunks/chunk-PZOF5BXH.mjs";
import "../chunks/chunk-STOHEPKV.mjs";
import "../chunks/chunk-2YKBJCF4.mjs";
import "../chunks/chunk-NB7JECQR.mjs";
import "../chunks/chunk-I5H5WSRN.mjs";
import "../chunks/chunk-KGXR7VUA.mjs";
import "../chunks/chunk-EZBH4EYT.mjs";
import "../chunks/chunk-KRWWV7ZG.mjs";
import "../chunks/chunk-PI43N77V.mjs";
import "../chunks/chunk-6WOOJLFA.mjs";
import "../chunks/chunk-O44BPRYR.mjs";
import "../chunks/chunk-GKDERQJV.mjs";
import "../chunks/chunk-PDRRKVOO.mjs";
import "../chunks/chunk-WPY6L3SH.mjs";
import "../chunks/chunk-VGU5BUHF.mjs";
import "../chunks/chunk-EP5XAC6L.mjs";
import "../chunks/chunk-EKGVYEZI.mjs";
import "../chunks/chunk-LIST4ZU6.mjs";
import "../chunks/chunk-5LADUDUK.mjs";
import "../chunks/chunk-DKHCNQYF.mjs";
import "../chunks/chunk-3VXSXXDO.mjs";
import "../chunks/chunk-DTBP2DYY.mjs";
import "../chunks/chunk-2T2SHGPF.mjs";
import "../chunks/chunk-MSP53B6X.mjs";
import "../chunks/chunk-WN3VJRSV.mjs";
import "../chunks/chunk-EEN4N5A5.mjs";
import "../chunks/chunk-IBE5YCPV.mjs";
import "../chunks/chunk-TMLIPYU3.mjs";
import "../chunks/chunk-X5NXX47P.mjs";
import "../chunks/chunk-LS3VGYAT.mjs";
import "../chunks/chunk-2DDVI24K.mjs";
import "../chunks/chunk-MIIET635.mjs";
import "../chunks/chunk-ABQMQUR3.mjs";
import "../chunks/chunk-5JZNZDCR.mjs";
import "../chunks/chunk-BLSYQW7J.mjs";
import "../chunks/chunk-OO7Q3C6T.mjs";
import "../chunks/chunk-K4SL3W6Z.mjs";
import "../chunks/chunk-3O53IGC2.mjs";
import "../chunks/chunk-WSOQQHYX.mjs";
import "../chunks/chunk-45CG3SBX.mjs";
import "../chunks/chunk-XEIPYSGD.mjs";
import "../chunks/chunk-VGOJZP7H.mjs";
import "../chunks/chunk-MMFAK4D5.mjs";
import "../chunks/chunk-CKLMTPIC.mjs";
import "../chunks/chunk-4DL6WTHA.mjs";
import "../chunks/chunk-4CWDQUS3.mjs";
import "../chunks/chunk-FE5JI2SP.mjs";
import "../chunks/chunk-3UE4HJAL.mjs";
import "../chunks/chunk-FGNGUPGS.mjs";
import "../chunks/chunk-56IDNXQD.mjs";
import "../chunks/chunk-GSNN64IQ.mjs";
import "../chunks/chunk-6MOHUS57.mjs";
import "../chunks/chunk-ZDDN2PRN.mjs";
import "../chunks/chunk-LQQ23PW2.mjs";
import "../chunks/chunk-BC47QCCV.mjs";
import "../chunks/chunk-PCTZTWX3.mjs";
import "../chunks/chunk-JVWBCJQ4.mjs";
import "../chunks/chunk-TIXDVQON.mjs";
import "../chunks/chunk-3RQ5BNQX.mjs";
import "../chunks/chunk-WTL4UFRE.mjs";
import "../chunks/chunk-24JAADP6.mjs";
import "../chunks/chunk-62UWJK3J.mjs";
import "../chunks/chunk-L3RMBWCG.mjs";
import "../chunks/chunk-2LYW7FNI.mjs";
import "../chunks/chunk-ECZY56AE.mjs";
import "../chunks/chunk-QJZ3H3LR.mjs";
import "../chunks/chunk-FB2O27EF.mjs";
import "../chunks/chunk-XQCLNEYH.mjs";
import "../chunks/chunk-3TSTINR5.mjs";
import "../chunks/chunk-AW5JZRRY.mjs";
import "../chunks/chunk-6XMGBWXI.mjs";
import "../chunks/chunk-ZFL4LBI2.mjs";
import "../chunks/chunk-MROLDOL3.mjs";

// node_modules/@modelcontextprotocol/server/dist/stdio.mjs
var swallowsErrorsAfterClose = /* @__PURE__ */ Symbol("swallowsErrorsAfterClose");
var StdioServerTransport = class {
  _readBuffer;
  _started = false;
  _closed = false;
  constructor(_stdin = default2.stdin, _stdout = default2.stdout, options) {
    this._stdin = _stdin;
    this._stdout = _stdout;
    this._readBuffer = new ReadBuffer({ maxBufferSize: options?.maxBufferSize });
  }
  onclose;
  onerror;
  onmessage;
  _ondata = (chunk) => {
    try {
      this._readBuffer.append(chunk);
      this.processReadBuffer();
    } catch (error) {
      this.onerror?.(error);
      this.close().catch(() => {
      });
    }
  };
  _onerror = (error) => {
    this.onerror?.(error);
  };
  _onstdouterror = (error) => {
    if (this._closed) return;
    this.onerror?.(error);
    this.close().catch(() => {
    });
  };
  _onstdinclose = () => {
    this.close().catch(() => {
    });
  };
  /**
  * Starts listening for messages on `stdin`.
  */
  async start() {
    if (this._started) throw new Error("StdioServerTransport already started! If using Server class, note that connect() calls start() automatically.");
    this._started = true;
    for (const listener of this._stdout.listeners("error")) if (listener[swallowsErrorsAfterClose]) this._stdout.off("error", listener);
    if (this._stdin.readableEnded || this._stdin.destroyed) setImmediate(this._onstdinclose);
    this._stdin.on("data", this._ondata);
    this._stdin.on("error", this._onerror);
    this._stdin.on("end", this._onstdinclose);
    this._stdin.on("close", this._onstdinclose);
    this._stdout.on("error", this._onstdouterror);
  }
  processReadBuffer() {
    while (true) try {
      const message = this._readBuffer.readMessage();
      if (message === null) break;
      this.onmessage?.(message);
    } catch (error) {
      this.onerror?.(error);
    }
  }
  async close() {
    if (this._closed) return;
    this._closed = true;
    this._stdin.off("data", this._ondata);
    this._stdin.off("error", this._onerror);
    this._stdin.off("end", this._onstdinclose);
    this._stdin.off("close", this._onstdinclose);
    this._onstdouterror[swallowsErrorsAfterClose] = true;
    if (this._stdin.listenerCount("data") === 0) this._stdin.pause();
    this._readBuffer.clear();
    this.onclose?.();
  }
  send(message) {
    if (this._closed) return Promise.reject(/* @__PURE__ */ new Error("StdioServerTransport is closed"));
    return new Promise((resolve, reject) => {
      const json = serializeMessage(message);
      let settled = false;
      const onError = (error) => {
        if (settled) return;
        settled = true;
        this._stdout.off("error", onError);
        this._stdout.off("drain", onDrain);
        reject(error);
      };
      const onDrain = () => {
        if (settled) return;
        settled = true;
        this._stdout.off("error", onError);
        this._stdout.off("drain", onDrain);
        resolve();
      };
      this._stdout.once("error", onError);
      if (this._stdout.write(json)) {
        if (settled) return;
        settled = true;
        this._stdout.off("error", onError);
        resolve();
      } else if (!settled) this._stdout.once("drain", onDrain);
    });
  }
};
var DISCARD_ANSWER_TIMEOUT_MS = 3e3;
var StdioConnectionChannel = class {
  onclose;
  onerror;
  onmessage;
  _closed = false;
  /** Request ids the entry delivered to the instance that the instance has not yet answered. */
  _pendingRequests = /* @__PURE__ */ new Set();
  _drainWaiters = [];
  constructor(_wire, _onInstanceClose, _outboundIntercept) {
    this._wire = _wire;
    this._onInstanceClose = _onInstanceClose;
    this._outboundIntercept = _outboundIntercept;
  }
  async start() {
  }
  async send(message, options) {
    if (isJSONRPCResultResponse(message) || isJSONRPCErrorResponse(message)) {
      const { id } = message;
      if (id !== void 0) this._settle(id);
    }
    if (this._closed) return;
    if (this._outboundIntercept?.(message) === "handled") return;
    return this._wire.send(message, options);
  }
  setProtocolVersion = (version) => {
    this._wire.setProtocolVersion?.(version);
  };
  /** Forwards one inbound message to the connected instance. */
  deliver(message, extra) {
    if (this._closed) return;
    if (isJSONRPCRequest(message)) this._pendingRequests.add(message.id);
    else if (isJSONRPCNotification(message) && message.method === "notifications/cancelled") {
      const cancelledId = message.params?.requestId;
      if (cancelledId !== void 0) this._settle(cancelledId);
    }
    this.onmessage?.(message, extra);
  }
  /**
  * Resolves once every request delivered to the instance has been answered
  * through {@linkcode send}, settled by a delivered cancellation, or the
  * channel has been closed and nothing further can be answered. The wait is
  * bounded by `timeoutMs` as a backstop so no edge can hold the caller
  * indefinitely; resolves `false` only when the bound elapsed with requests
  * still unanswered. Used by the probe-discard path so a probe request the
  * entry accepted is never silently dropped.
  */
  async whenRequestsAnswered(timeoutMs) {
    if (this._closed || this._pendingRequests.size === 0) return true;
    return await new Promise((resolve) => {
      const waiter = () => {
        clearTimeout(timer);
        resolve(true);
      };
      const timer = setTimeout(() => {
        this._drainWaiters = this._drainWaiters.filter((pending) => pending !== waiter);
        resolve(false);
      }, timeoutMs);
      this._drainWaiters.push(waiter);
    });
  }
  async close() {
    if (this._closed) return;
    this._closed = true;
    this._pendingRequests.clear();
    this._releaseDrainWaiters();
    try {
      this._onInstanceClose();
    } finally {
      this.onclose?.();
    }
  }
  _settle(id) {
    this._pendingRequests.delete(id);
    if (this._pendingRequests.size === 0) this._releaseDrainWaiters();
  }
  _releaseDrainWaiters() {
    const waiters = this._drainWaiters;
    this._drainWaiters = [];
    for (const waiter of waiters) waiter();
  }
};
function classifyOpeningMessage(message) {
  const params = message.params;
  if (message.method === "initialize" && !carriesValidModernEnvelopeClaim(params)) {
    const requestedVersion = params !== null && typeof params === "object" && typeof params.protocolVersion === "string" ? params.protocolVersion : void 0;
    return {
      kind: "legacy",
      reason: "initialize",
      ...requestedVersion !== void 0 && { requestedVersion }
    };
  }
  if (!hasEnvelopeClaim(params)) return {
    kind: "legacy",
    reason: "no-claim"
  };
  const meta = requestMetaOf(params);
  const firstIssue = (meta === void 0 ? [] : validateEnvelopeMeta(meta))[0];
  if (firstIssue !== void 0) return {
    kind: "invalid-envelope",
    issue: firstIssue
  };
  const claimedVersion = envelopeClaimVersion(params);
  if (claimedVersion === void 0 || !SUPPORTED_MODERN_PROTOCOL_VERSIONS.includes(claimedVersion)) return {
    kind: "unsupported-revision",
    requested: claimedVersion ?? "unknown"
  };
  return {
    kind: "modern",
    revision: claimedVersion,
    classification: {
      era: "modern",
      revision: claimedVersion
    }
  };
}
function serveStdio(factory, options = {}) {
  const legacyMode = options.legacy ?? "serve";
  const wire = options.transport ?? new StdioServerTransport();
  let state = { phase: "opening" };
  let discarding;
  let closing = false;
  const isTornDown = () => closing || state.phase === "closed";
  const reportError = (error) => {
    try {
      options.onerror?.(error);
    } catch {
    }
  };
  const writeErrorResponse = (id, code, message, data) => wire.send({
    jsonrpc: "2.0",
    id,
    error: {
      code,
      message,
      ...data !== void 0 && { data }
    }
  }).catch((error) => reportError(toError(error)));
  const listenRouter = new StdioListenRouter(options.maxSubscriptions ?? DEFAULT_MAX_SUBSCRIPTIONS);
  const modernOutboundIntercept = (message) => {
    if (!isJSONRPCNotification(message)) return void 0;
    const routed = listenRouter.routeOutbound(message);
    if (routed === "passthrough") return void 0;
    for (const stamped of routed) wire.send({
      jsonrpc: "2.0",
      ...stamped
    }).catch((error) => reportError(toError(error)));
    return "handled";
  };
  const tryServeListen = async (message) => {
    if (isJSONRPCRequest(message) && message.method === "subscriptions/listen") {
      const meta = requestMetaOf(message.params);
      const issue = hasEnvelopeClaim(message.params) ? (meta === void 0 ? [] : validateEnvelopeMeta(meta))[0] : {
        key: "_meta",
        problem: "the per-request envelope is required on protocol revision 2026-07-28"
      };
      const claimedVersion = envelopeClaimVersion(message.params);
      let reply;
      if (issue !== void 0) reply = {
        jsonrpc: "2.0",
        id: message.id,
        error: {
          code: -32602,
          message: `Invalid _meta envelope: ${issue.key}: ${issue.problem}`
        }
      };
      else if (claimedVersion === void 0 || !SUPPORTED_MODERN_PROTOCOL_VERSIONS.includes(claimedVersion)) {
        const error = new UnsupportedProtocolVersionError({
          supported: [...SUPPORTED_MODERN_PROTOCOL_VERSIONS],
          requested: claimedVersion ?? "unknown"
        });
        reply = {
          jsonrpc: "2.0",
          id: message.id,
          error: {
            code: error.code,
            message: error.message,
            data: error.data
          }
        };
      } else reply = listenRouter.serve(message);
      await wire.send("error" in reply ? reply : {
        jsonrpc: "2.0",
        method: reply.method,
        params: reply.params
      }).catch((error) => reportError(toError(error)));
      return true;
    }
    if (isJSONRPCNotification(message) && message.method === "notifications/cancelled") {
      const cancelledId = message.params?.requestId;
      if (cancelledId !== void 0 && listenRouter.cancel(cancelledId)) return true;
    }
    return false;
  };
  const answerLegacyRejection = (request, reason, requestedVersion) => {
    const rejection = modernOnlyStrictRejection({
      kind: "legacy",
      reason,
      ...requestedVersion !== void 0 && { requestedVersion }
    }, SUPPORTED_MODERN_PROTOCOL_VERSIONS);
    if (rejection === void 0) return Promise.resolve();
    reportError(/* @__PURE__ */ new Error(`Rejected 2025-era request on a modern-only stdio connection (${rejection.cell}): ${rejection.message}`));
    return writeErrorResponse(request.id, rejection.code, rejection.message, rejection.data);
  };
  const onInstanceClosed = (channel) => {
    if (closing || channel === discarding) return;
    closeAll();
  };
  const connectInstance = async (era, revision) => {
    const product = await factory({ era });
    const server = product instanceof McpServer ? product.server : product;
    if (era === "modern") {
      setNegotiatedProtocolVersion(server, revision);
      installModernOnlyHandlers(server, SUPPORTED_MODERN_PROTOCOL_VERSIONS);
      listenRouter.setServerCapabilities(server.getCapabilities(), serverIdentityOf(server));
    }
    const channel = new StdioConnectionChannel(wire, () => onInstanceClosed(channel), era === "modern" ? modernOutboundIntercept : void 0);
    await product.connect(channel);
    return {
      product,
      channel
    };
  };
  const disposeLateInstance = (instance) => instance.product.close().catch((error) => reportError(toError(error)));
  const discardProbeInstance = async (instance) => {
    discarding = instance.channel;
    try {
      if (!await instance.channel.whenRequestsAnswered(DISCARD_ANSWER_TIMEOUT_MS)) reportError(/* @__PURE__ */ new Error(`Discarded the probe instance with requests still unanswered after ${DISCARD_ANSWER_TIMEOUT_MS}ms; continuing with the fallback`));
      await instance.product.close();
    } catch (error) {
      reportError(toError(error));
    } finally {
      discarding = void 0;
    }
  };
  const processMessage = async (message) => {
    if (state.phase === "closed") return;
    if (state.phase === "pinned") {
      if (state.era === "modern" && isJSONRPCRequest(message) && message.method === "initialize" && !carriesValidModernEnvelopeClaim(message.params)) {
        await answerLegacyRejection(message, "initialize", message.params !== null && typeof message.params === "object" && typeof message.params.protocolVersion === "string" ? message.params.protocolVersion : void 0);
        return;
      }
      if (state.era === "modern" && await tryServeListen(message)) return;
      if (isTornDown()) return;
      state.instance.channel.deliver(message);
      return;
    }
    if (!isJSONRPCRequest(message) && !isJSONRPCNotification(message)) {
      reportError(/* @__PURE__ */ new Error("Discarded a JSON-RPC response received before the connection negotiated an era"));
      return;
    }
    const opening = classifyOpeningMessage(message);
    switch (opening.kind) {
      case "invalid-envelope": {
        const detail = `Invalid _meta envelope for protocol revision 2026-07-28: ${opening.issue.key}: ${opening.issue.problem}`;
        if (isJSONRPCRequest(message)) await writeErrorResponse(message.id, ProtocolErrorCode.InvalidParams, detail, { envelope: opening.issue });
        else reportError(/* @__PURE__ */ new Error(`Discarded a notification with a malformed envelope: ${detail}`));
        return;
      }
      case "unsupported-revision":
        if (isJSONRPCRequest(message)) {
          const error = new UnsupportedProtocolVersionError({
            supported: [...SUPPORTED_MODERN_PROTOCOL_VERSIONS],
            requested: opening.requested
          });
          reportError(error);
          await writeErrorResponse(message.id, error.code, error.message, error.data);
        } else reportError(/* @__PURE__ */ new Error(`Discarded a notification claiming unsupported protocol revision ${opening.requested}`));
        return;
      case "modern":
        if (isJSONRPCRequest(message) && message.method === "server/discover") {
          if (state.phase === "probe") {
            state.instance.channel.deliver(message, { classification: opening.classification });
            return;
          }
          const instance = await connectInstance("modern", opening.revision);
          if (isTornDown()) {
            await disposeLateInstance(instance);
            return;
          }
          state = {
            phase: "probe",
            instance
          };
          instance.channel.deliver(message, { classification: opening.classification });
          return;
        }
        if (state.phase === "probe") {
          if (isJSONRPCNotification(message)) {
            state.instance.channel.deliver(message, { classification: opening.classification });
            return;
          }
          state = {
            phase: "pinned",
            era: "modern",
            instance: state.instance
          };
        } else {
          const instance = await connectInstance("modern", opening.revision);
          if (isTornDown()) {
            await disposeLateInstance(instance);
            return;
          }
          state = {
            phase: "pinned",
            era: "modern",
            instance
          };
        }
        if (await tryServeListen(message)) return;
        if (isTornDown()) return;
        state.instance.channel.deliver(message, { classification: opening.classification });
        return;
      case "legacy": {
        if (legacyMode === "reject") {
          if (isJSONRPCRequest(message)) await answerLegacyRejection(message, opening.reason, opening.requestedVersion);
          return;
        }
        if (state.phase === "probe") {
          await discardProbeInstance(state.instance);
          if (isTornDown()) return;
          state = { phase: "opening" };
        }
        const instance = await connectInstance("legacy");
        if (isTornDown()) {
          await disposeLateInstance(instance);
          return;
        }
        state = {
          phase: "pinned",
          era: "legacy",
          instance
        };
        state.instance.channel.deliver(message);
        return;
      }
    }
  };
  const queue = [];
  let pumping = false;
  const pump = async () => {
    if (pumping) return;
    pumping = true;
    try {
      while (queue.length > 0) {
        const message = queue.shift();
        try {
          await processMessage(message);
        } catch (error) {
          if (isJSONRPCRequest(message)) await writeErrorResponse(message.id, ProtocolErrorCode.InternalError, "Internal server error");
          reportError(toError(error));
        }
      }
    } finally {
      pumping = false;
    }
  };
  const closeAll = async () => {
    if (closing || state.phase === "closed") return;
    closing = true;
    const current = state;
    state = { phase: "closed" };
    for (const result of listenRouter.teardownAll()) await wire.send(result).catch((error) => reportError(toError(error)));
    if (current.phase === "probe" || current.phase === "pinned") await current.instance.product.close().catch((error) => reportError(toError(error)));
    await wire.close().catch((error) => reportError(toError(error)));
  };
  wire.onmessage = (message) => {
    queue.push(message);
    pump();
  };
  wire.onerror = (error) => {
    reportError(error);
    if (state.phase === "probe" || state.phase === "pinned") state.instance.channel.onerror?.(error);
  };
  wire.onclose = () => {
    if (closing || state.phase === "closed") return;
    closing = true;
    const current = state;
    state = { phase: "closed" };
    if (current.phase === "probe" || current.phase === "pinned") current.instance.product.close().catch((error) => reportError(toError(error)));
  };
  const started = wire.start().catch((error) => {
    reportError(toError(error));
    throw error;
  });
  started.catch(() => {
  });
  return { close: async () => {
    await started.catch(() => {
    });
    await closeAll();
  } };
}
function toError(value) {
  return value instanceof Error ? value : new Error(String(value));
}
export {
  StdioServerTransport,
  serveStdio
};
