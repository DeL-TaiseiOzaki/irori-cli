import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  ParseError
} from "./chunk-LIE3NN44.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Filter.js
var Filter_exports = {};
__export(Filter_exports, {
  apply: () => apply,
  parse: () => parse
});
function parse(expression) {
  const paths = [];
  const tokens = [];
  let current = "";
  let depth = 0;
  for (let i = 0; i < expression.length; i++) {
    const ch = expression[i];
    if (ch === "[")
      depth++;
    else if (ch === "]")
      depth--;
    if (ch === "," && depth === 0) {
      tokens.push(current);
      current = "";
    } else
      current += ch;
  }
  if (current)
    tokens.push(current);
  for (const token of tokens) {
    const path = [];
    let remaining = token;
    while (remaining.length > 0) {
      const bracketIdx = remaining.indexOf("[");
      if (bracketIdx === -1) {
        for (const part of remaining.split("."))
          if (part)
            path.push({ key: part });
        break;
      }
      const before = remaining.slice(0, bracketIdx);
      for (const part of before.split("."))
        if (part)
          path.push({ key: part });
      const closeBracket = remaining.indexOf("]", bracketIdx);
      if (closeBracket === -1)
        throw new ParseError({ message: `Unclosed bracket in filter expression: "${token}"` });
      const inner = remaining.slice(bracketIdx + 1, closeBracket);
      const [startStr, endStr] = inner.split(",");
      path.push({ start: Number(startStr), end: Number(endStr) });
      remaining = remaining.slice(closeBracket + 1);
      if (remaining.startsWith("."))
        remaining = remaining.slice(1);
    }
    paths.push(path);
  }
  return paths;
}
function apply(data, paths) {
  if (paths.length === 0)
    return data;
  if (paths.length === 1 && paths[0].length === 1 && "key" in paths[0][0]) {
    const key = paths[0][0].key;
    if (Array.isArray(data))
      return data.map((item) => apply(item, paths));
    if (typeof data === "object" && data !== null) {
      const val = data[key];
      if (typeof val !== "object" || val === null)
        return val;
      return { [key]: val };
    }
    return void 0;
  }
  if (Array.isArray(data))
    return data.map((item) => apply(item, paths));
  const result = {};
  for (const path of paths)
    merge(result, data, path, 0);
  return result;
}
function merge(target, data, segments, index) {
  if (index >= segments.length || typeof data !== "object" || data === null)
    return;
  const segment = segments[index];
  if ("key" in segment) {
    const val = data[segment.key];
    if (val === void 0)
      return;
    if (index + 1 >= segments.length) {
      target[segment.key] = val;
      return;
    }
    const next = segments[index + 1];
    if ("start" in next) {
      if (!Array.isArray(val))
        return;
      const sliced = val.slice(next.start, next.end);
      if (index + 2 >= segments.length) {
        target[segment.key] = sliced;
        return;
      }
      target[segment.key] = sliced.map((item) => {
        const sub = {};
        merge(sub, item, segments, index + 2);
        return sub;
      });
      return;
    }
    if (typeof val !== "object" || val === null)
      return;
    if (!target[segment.key] || typeof target[segment.key] !== "object")
      target[segment.key] = {};
    merge(target[segment.key], val, segments, index + 1);
    return;
  }
}

export {
  parse,
  apply,
  Filter_exports
};
