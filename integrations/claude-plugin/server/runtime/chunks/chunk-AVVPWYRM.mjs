import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  importCli
} from "./chunk-7KRHJWMR.mjs";
import {
  collectSkillCommands,
  toCommands,
  toRootDefinition
} from "./chunk-JTMPXX5F.mjs";
import {
  split
} from "./chunk-NBEOCBA6.mjs";
import {
  load
} from "./chunk-EFFJ54LX.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Skillgen.js
var Skillgen_exports = {};
__export(Skillgen_exports, {
  generate: () => generate
});
import fs from "node:fs/promises";
import path from "node:path";
async function generate(input, output, depth = 1) {
  const cli = await importCli(input);
  const commands = toCommands.get(cli);
  if (!commands)
    throw new Error("No commands registered on this CLI instance");
  const groups = /* @__PURE__ */ new Map();
  if (cli.description)
    groups.set(cli.name, cli.description);
  const entries = collectSkillCommands(commands, [], groups, toRootDefinition.get(cli));
  await load();
  const files = split(cli.name, entries, depth, groups);
  if (depth > 0)
    await fs.rm(output, { recursive: true, force: true });
  const written = [];
  for (const file of files) {
    const filePath = file.dir ? path.join(output, file.dir, "SKILL.md") : path.join(output, "SKILL.md");
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, `${file.content}
`);
    written.push(filePath);
  }
  return written;
}

export {
  generate,
  Skillgen_exports
};
