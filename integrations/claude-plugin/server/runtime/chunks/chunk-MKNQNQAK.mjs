import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);

// src/errors.ts
var CliError = class extends Error {
  constructor(code, message, serverCode) {
    super(message);
    this.code = code;
    this.serverCode = serverCode;
    this.name = "CliError";
  }
  code;
  serverCode;
};
var exitCodes = {
  COMMAND: 1,
  USAGE: 2,
  CONNECTION: 3,
  PROTOCOL: 4,
  CANCELLED: 130
};

export {
  CliError,
  exitCodes
};
