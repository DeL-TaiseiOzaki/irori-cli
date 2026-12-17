import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  require_public_api
} from "../chunks/chunk-36HXWIW6.mjs";
import {
  require_line_counter
} from "../chunks/chunk-QKTKJQCS.mjs";
import {
  require_parser
} from "../chunks/chunk-NBHNP77F.mjs";
import {
  require_lexer
} from "../chunks/chunk-P3BQJ6Y2.mjs";
import {
  require_cst
} from "../chunks/chunk-VIZXBN6Q.mjs";
import "../chunks/chunk-UXFSLRR6.mjs";
import "../chunks/chunk-INNIXVUO.mjs";
import "../chunks/chunk-GM6RBEPI.mjs";
import {
  require_composer
} from "../chunks/chunk-VZGDOZUK.mjs";
import {
  require_errors
} from "../chunks/chunk-TFP4KNLY.mjs";
import "../chunks/chunk-5OEB2NWU.mjs";
import {
  require_Document
} from "../chunks/chunk-HP223LTG.mjs";
import "../chunks/chunk-NXSJQBJB.mjs";
import {
  require_Schema
} from "../chunks/chunk-EXHZD4OP.mjs";
import "../chunks/chunk-OBVHEIPI.mjs";
import "../chunks/chunk-BUNHZTAB.mjs";
import "../chunks/chunk-KU2I4CQH.mjs";
import "../chunks/chunk-H5CIIK4L.mjs";
import "../chunks/chunk-JIYXLYFW.mjs";
import "../chunks/chunk-IAH4UTTV.mjs";
import "../chunks/chunk-YE756AGF.mjs";
import "../chunks/chunk-DOXUDYVV.mjs";
import "../chunks/chunk-EEGI7M7V.mjs";
import "../chunks/chunk-IGKSML5L.mjs";
import "../chunks/chunk-ZL5QTT6N.mjs";
import "../chunks/chunk-IQLZ4V3F.mjs";
import "../chunks/chunk-TWI63JDI.mjs";
import "../chunks/chunk-B3KD2W4B.mjs";
import "../chunks/chunk-C7GI3YYT.mjs";
import "../chunks/chunk-Q64ZXEQ6.mjs";
import "../chunks/chunk-B4XO2GEK.mjs";
import "../chunks/chunk-ONLODP7A.mjs";
import "../chunks/chunk-RG7T76KV.mjs";
import "../chunks/chunk-I6LYA3NX.mjs";
import "../chunks/chunk-EAI335QN.mjs";
import "../chunks/chunk-QBO7BVQ3.mjs";
import "../chunks/chunk-M2HBM6QF.mjs";
import "../chunks/chunk-DC3Z7UX5.mjs";
import "../chunks/chunk-2MUY6WOJ.mjs";
import "../chunks/chunk-HZPF5VZN.mjs";
import "../chunks/chunk-QMNDCSHO.mjs";
import "../chunks/chunk-ZAMMANB7.mjs";
import "../chunks/chunk-RT3NUXVR.mjs";
import "../chunks/chunk-SQ7NPBVF.mjs";
import "../chunks/chunk-OR7SKFQV.mjs";
import "../chunks/chunk-2ZDDB7SO.mjs";
import {
  require_YAMLMap
} from "../chunks/chunk-PV7ZIHQL.mjs";
import {
  require_Pair
} from "../chunks/chunk-ZHLCTZ5M.mjs";
import "../chunks/chunk-4TS6Q6AS.mjs";
import "../chunks/chunk-7R5OTYUM.mjs";
import "../chunks/chunk-63FDEEUV.mjs";
import "../chunks/chunk-2SSAHESS.mjs";
import {
  require_YAMLSeq
} from "../chunks/chunk-VZV2HATL.mjs";
import "../chunks/chunk-744NSEDX.mjs";
import "../chunks/chunk-HTU6MZMQ.mjs";
import "../chunks/chunk-LUGP4L5C.mjs";
import "../chunks/chunk-FRWLVXZT.mjs";
import "../chunks/chunk-UDTGYWA2.mjs";
import "../chunks/chunk-LV7LWN4M.mjs";
import "../chunks/chunk-V33O6AQ6.mjs";
import "../chunks/chunk-UJYUG24K.mjs";
import "../chunks/chunk-6DYAWKK7.mjs";
import {
  require_Alias
} from "../chunks/chunk-NA36YM4G.mjs";
import "../chunks/chunk-7KA7PCTE.mjs";
import {
  require_visit
} from "../chunks/chunk-XIOT7CHT.mjs";
import {
  require_Scalar
} from "../chunks/chunk-RNEXXCKD.mjs";
import "../chunks/chunk-2FLJTSIQ.mjs";
import "../chunks/chunk-IAAXAS6V.mjs";
import "../chunks/chunk-DZ7L3HWV.mjs";
import {
  require_identity
} from "../chunks/chunk-KR3DNQRS.mjs";
import "../chunks/chunk-AZT6ENVN.mjs";
import {
  __commonJS
} from "../chunks/chunk-MROLDOL3.mjs";

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});
export default require_dist();
