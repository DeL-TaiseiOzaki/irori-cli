import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  require_omap
} from "./chunk-KU2I4CQH.mjs";
import {
  require_pairs
} from "./chunk-H5CIIK4L.mjs";
import {
  require_set
} from "./chunk-JIYXLYFW.mjs";
import {
  require_timestamp
} from "./chunk-IAH4UTTV.mjs";
import {
  require_binary
} from "./chunk-EEGI7M7V.mjs";
import {
  require_bool
} from "./chunk-IGKSML5L.mjs";
import {
  require_float
} from "./chunk-ZL5QTT6N.mjs";
import {
  require_int
} from "./chunk-IQLZ4V3F.mjs";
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
  require_merge
} from "./chunk-63FDEEUV.mjs";
import {
  __commonJS
} from "./chunk-MROLDOL3.mjs";

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

export {
  require_schema
};
