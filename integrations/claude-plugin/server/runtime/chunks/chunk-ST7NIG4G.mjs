import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  CliError
} from "./chunk-MKNQNQAK.mjs";

// src/protocol.ts
import http from "node:http";
var limits = {
  arguments: 20,
  argument: 4096,
  task: 3e4,
  replyBytes: 16 * 1024 * 1024
};
function bridgeAddress(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new CliError("CONNECTION", "The bridge address is invalid.");
  }
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port || url.username || url.password || url.search || url.hash || !/^\/[a-f0-9]{48}$/.test(url.pathname)) {
    throw new CliError(
      "CONNECTION",
      "Expected an irori bridge on 127.0.0.1 with its run token."
    );
  }
  return url;
}
function validateArguments(argv, cwd) {
  if (!argv.length || argv.length > limits.arguments || !cwd || cwd.length > limits.argument || cwd.includes("\0") || argv.some(
    (arg, index) => arg.includes("\0") || arg.length > (argv[0] === "call" && index === 2 ? limits.task : limits.argument)
  )) {
    throw new CliError(
      "USAGE",
      "The command exceeds irori's argument limits or contains an invalid path."
    );
  }
}
async function sendCommand(address, argv, cwd, options) {
  const url = bridgeAddress(address);
  validateArguments(argv, cwd);
  if (options.signal?.aborted) throw new CliError("CANCELLED", "Cancelled.");
  const body = JSON.stringify({ argv, cwd });
  return new Promise((resolve, reject) => {
    let timer;
    let settled = false;
    const finish = (error, report) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
      error ? reject(error) : resolve(report);
    };
    const request = http.request(
      url,
      {
        method: "POST",
        agent: false,
        headers: {
          "content-type": "application/json",
          "content-length": Buffer.byteLength(body)
        }
      },
      (response) => {
        const chunks = [];
        let size = 0;
        response.on("data", (chunk) => {
          size += chunk.length;
          if (size > limits.replyBytes) {
            finish(
              new CliError(
                "PROTOCOL",
                "The bridge reply is too large. The operation may have completed."
              )
            );
            response.destroy();
            request.destroy();
          } else chunks.push(chunk);
        });
        response.on("end", () => {
          if (settled) return;
          if (response.statusCode !== 200) {
            finish(
              new CliError(
                "CONNECTION",
                "The bridge refused the connection. Save a fresh connection from an active irori run."
              )
            );
            return;
          }
          let reply;
          try {
            reply = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          } catch {
            finish(
              new CliError(
                "PROTOCOL",
                "The bridge returned invalid JSON. The operation may have completed."
              )
            );
            return;
          }
          if (reply && typeof reply === "object" && "ok" in reply) {
            if (reply.ok === true && "report" in reply && typeof reply.report === "string") {
              finish(void 0, reply.report);
              return;
            }
            if (reply.ok === false && "error" in reply && typeof reply.error === "string") {
              finish(new CliError("COMMAND", reply.error));
              return;
            }
          }
          finish(
            new CliError(
              "PROTOCOL",
              "The bridge returned an invalid reply. The operation may have completed."
            )
          );
        });
        response.on(
          "error",
          () => finish(
            new CliError(
              "CONNECTION",
              "The connection ended before a reply. The operation may have completed."
            )
          )
        );
      }
    );
    const abort = () => {
      finish(
        new CliError(
          "CANCELLED",
          "Cancelled. A command already accepted by irori may still complete."
        )
      );
      request.destroy();
    };
    request.on(
      "error",
      () => finish(
        new CliError(
          "CONNECTION",
          "irori is not reachable. The run may have ended; a sent operation may have completed."
        )
      )
    );
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.timeoutMs > 0)
      timer = setTimeout(() => {
        finish(
          new CliError(
            "CONNECTION",
            "Timed out waiting for irori. The operation may still complete; inspect irori before retrying."
          )
        );
        request.destroy();
      }, options.timeoutMs);
    request.end(body);
  });
}

export {
  limits,
  bridgeAddress,
  validateArguments,
  sendCommand
};
