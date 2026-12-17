import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);

// node_modules/incur/dist/internal/json.js
function stringify(value, space) {
  return JSON.stringify(value, (_key, value2) => {
    if (typeof value2 === "bigint")
      return value2.toString();
    return value2;
  }, space);
}
function normalize(value) {
  return JSON.parse(stringify(value));
}

export {
  stringify,
  normalize
};
