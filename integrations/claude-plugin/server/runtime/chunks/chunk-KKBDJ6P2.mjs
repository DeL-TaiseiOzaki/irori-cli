import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  loadSync
} from "./chunk-EFFJ54LX.mjs";
import {
  normalize,
  stringify
} from "./chunk-SWQISAKM.mjs";
import {
  encode
} from "./chunk-HFLNVGFM.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Formatter.js
var Formatter_exports = {};
__export(Formatter_exports, {
  format: () => format
});
function format(value, fmt = "toon") {
  if (value == null)
    return "";
  if (fmt === "json") {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        try {
          return JSON.stringify(JSON.parse(value), null, 2);
        } catch {
        }
      }
    }
    return stringify(value, 2);
  }
  if (fmt === "jsonl") {
    if (Array.isArray(value))
      return value.map((v) => stringify(v)).join("\n");
    return stringify(value);
  }
  const data = isScalar(value) ? value : normalize(value);
  if (fmt === "yaml")
    return loadSync().stringify(data);
  if (fmt === "md")
    return formatMarkdown(data);
  if (isScalar(data))
    return String(data);
  return encode(data);
}
function isScalar(value) {
  return value === null || value === void 0 || typeof value !== "object";
}
function isFlat(obj) {
  return Object.values(obj).every(isScalar);
}
function isArrayOfObjects(value) {
  return Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === "object" && v !== null && !Array.isArray(v));
}
function table(headers, rows) {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? "").length)));
  const pad = (s, i) => s.padEnd(widths[i]);
  const headerRow = `| ${headers.map(pad).join(" | ")} |`;
  const sep = `|${widths.map((w) => "-".repeat(w + 2)).join("|")}|`;
  const body = rows.map((r) => `| ${headers.map((_, i) => pad(r[i] ?? "", i)).join(" | ")} |`);
  return `${headerRow}
${sep}
${body.join("\n")}`;
}
function kvTable(obj) {
  const entries = Object.entries(obj);
  return table(["Key", "Value"], entries.map(([k, v]) => [k, String(v)]));
}
function columnarTable(items) {
  const keys = [...new Set(items.flatMap(Object.keys))];
  return table(keys, items.map((item) => keys.map((k) => {
    const value = item[k];
    if (isScalar(value))
      return String(value ?? "");
    return stringify(value).replaceAll("|", "\\|");
  })));
}
function arrayText(value) {
  return value.every(isScalar) ? String(value) : stringify(value);
}
function formatMarkdown(value, path = []) {
  if (isScalar(value)) {
    if (path.length === 0)
      return String(value);
    return `## ${path.join(".")}

${String(value)}`;
  }
  if (Array.isArray(value)) {
    if (isArrayOfObjects(value)) {
      const table2 = columnarTable(value);
      if (path.length === 0)
        return table2;
      return `## ${path.join(".")}

${table2}`;
    }
    return formatMarkdown(arrayText(value), path);
  }
  const obj = value;
  const entries = Object.entries(obj);
  if (path.length === 0 && isFlat(obj))
    return kvTable(obj);
  const needsHeadings = path.length > 0 || entries.length > 1 || entries.some(([, v]) => !isScalar(v));
  if (needsHeadings) {
    const sections = entries.map(([key, val]) => {
      const childPath = [...path, key];
      if (isScalar(val))
        return `## ${childPath.join(".")}

${String(val)}`;
      if (isArrayOfObjects(val))
        return `## ${childPath.join(".")}

${columnarTable(val)}`;
      if (typeof val === "object" && val !== null && !Array.isArray(val)) {
        const nested = val;
        if (isFlat(nested))
          return `## ${childPath.join(".")}

${kvTable(nested)}`;
        return formatMarkdown(nested, childPath);
      }
      return `## ${childPath.join(".")}

${arrayText(val)}`;
    });
    return sections.join("\n\n");
  }
  return kvTable(obj);
}

export {
  format,
  Formatter_exports
};
