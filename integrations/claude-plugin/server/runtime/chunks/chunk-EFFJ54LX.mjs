import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);

// node_modules/incur/dist/internal/yaml.js
import { createRequire } from "node:module";
var cached;
async function load() {
  cached ??= await import("../modules/module-067.mjs");
  return cached;
}
function loadSync() {
  cached ??= createRequire(import.meta.url)("yaml");
  return cached;
}

export {
  load,
  loadSync
};
