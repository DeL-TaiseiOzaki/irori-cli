import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);

// node_modules/incur/dist/internal/dereference.js
function dereference(root) {
  const cache = /* @__PURE__ */ new Map();
  return walk(root, root, cache);
}
function walk(node, root, cache) {
  if (Array.isArray(node))
    return node.map((item) => walk(item, root, cache));
  if (typeof node !== "object" || node === null)
    return node;
  const obj = node;
  if (typeof obj.$ref === "string" && obj.$ref.startsWith("#")) {
    const ref = obj.$ref;
    if (cache.has(ref))
      return cache.get(ref);
    const resolved = resolvePointer(root, ref);
    if (typeof resolved !== "object" || resolved === null || Array.isArray(resolved)) {
      const dereferenced2 = walk(resolved, root, cache);
      cache.set(ref, dereferenced2);
      return dereferenced2;
    }
    const placeholder = {};
    cache.set(ref, placeholder);
    const dereferenced = walk(resolved, root, cache);
    if (typeof dereferenced !== "object" || dereferenced === null || Array.isArray(dereferenced)) {
      cache.set(ref, dereferenced);
      return dereferenced;
    }
    Object.assign(placeholder, dereferenced);
    return placeholder;
  }
  const result = {};
  for (const key of Object.keys(obj))
    result[key] = walk(obj[key], root, cache);
  return result;
}
function resolvePointer(root, pointer) {
  const fragment = pointer.slice(1);
  if (fragment === "" || fragment === "/")
    return root;
  const parts = fragment.slice(1).split("/").map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current = root;
  for (const part of parts) {
    if (typeof current !== "object" || current === null)
      throw new Error(`Cannot resolve $ref "${pointer}": path segment "${part}" not found`);
    current = current[part];
    if (current === void 0)
      throw new Error(`Cannot resolve $ref "${pointer}": "${part}" not found`);
  }
  return current;
}

export {
  dereference
};
