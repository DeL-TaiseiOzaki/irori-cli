import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Errors.js
var Errors_exports = {};
__export(Errors_exports, {
  BaseError: () => BaseError,
  IncurError: () => IncurError,
  ParseError: () => ParseError,
  ValidationError: () => ValidationError
});
var BaseError = class extends Error {
  name = "Incur.BaseError";
  /** The short, human-readable error message (without details). */
  shortMessage;
  /** Details extracted from the cause's message, if any. */
  details;
  constructor(shortMessage, options = {}) {
    const details = options.cause instanceof Error ? options.cause.message : void 0;
    const message = details ? `${shortMessage}

Details: ${details}` : shortMessage;
    super(message, options.cause ? { cause: options.cause } : void 0);
    this.shortMessage = shortMessage;
    this.details = details;
  }
  /**
   * Traverses the cause chain.
   * Without a callback, returns the deepest cause.
   * With a callback, returns the first cause where `fn` returns `true`.
   */
  walk(fn) {
    return walk(this, fn);
  }
};
var IncurError = class extends BaseError {
  name = "Incur.IncurError";
  /** Machine-readable error code (e.g. `'NOT_AUTHENTICATED'`). */
  code;
  /** Suggested commands to run next, rendered like the `cta` of `c.error()`. */
  cta;
  /** Actionable hint for the user. */
  hint;
  /** Whether the operation can be retried. */
  retryable;
  /** Process exit code. When set, `serve()` uses this instead of `1`. */
  exitCode;
  constructor(options) {
    super(options.message, options.cause ? { cause: options.cause } : void 0);
    this.code = options.code;
    this.cta = options.cta;
    this.hint = options.hint;
    this.retryable = options.retryable ?? false;
    this.exitCode = options.exitCode;
  }
};
var ValidationError = class extends BaseError {
  name = "Incur.ValidationError";
  /** Per-field validation errors. */
  fieldErrors;
  constructor(options) {
    super(options.message, options.cause ? { cause: options.cause } : void 0);
    this.fieldErrors = options.fieldErrors ?? [];
  }
};
var ParseError = class extends BaseError {
  name = "Incur.ParseError";
  constructor(options) {
    super(options.message, options.cause ? { cause: options.cause } : void 0);
  }
};
function walk(error, fn) {
  if (fn) {
    let current2 = error?.cause;
    while (current2) {
      if (fn(current2))
        return current2;
      current2 = current2?.cause;
    }
    return void 0;
  }
  let current = error;
  while (current?.cause)
    current = current.cause;
  return current;
}

export {
  BaseError,
  IncurError,
  ValidationError,
  ParseError,
  Errors_exports
};
