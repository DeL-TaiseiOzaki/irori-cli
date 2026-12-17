import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  require_map
} from "./chunk-TWI63JDI.mjs";
import {
  require_null
} from "./chunk-B3KD2W4B.mjs";
import {
  require_seq
} from "./chunk-C7GI3YYT.mjs";
import {
  require_string
} from "./chunk-Q64ZXEQ6.mjs";
import {
  require_bool
} from "./chunk-B4XO2GEK.mjs";
import {
  require_float
} from "./chunk-ONLODP7A.mjs";
import {
  require_int
} from "./chunk-RG7T76KV.mjs";
import {
  __commonJS
} from "./chunk-MROLDOL3.mjs";

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

export {
  require_schema
};
