import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  loadSync
} from "./chunk-EFFJ54LX.mjs";
import {
  toJsonSchema
} from "./chunk-EAJBB46B.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Skill.js
var Skill_exports = {};
__export(Skill_exports, {
  discovery: () => discovery,
  generate: () => generate,
  hash: () => hash,
  index: () => index,
  split: () => split
});
import { createHash } from "node:crypto";
function index(name, commands, description) {
  const lines = [`# ${name}`];
  if (description)
    lines.push("", description);
  lines.push("");
  lines.push("| Command | Description |");
  lines.push("|---------|-------------|");
  for (const cmd of commands) {
    const signature = buildSignature(name, cmd);
    const desc = cmd.description ?? "";
    lines.push(`| \`${signature}\` | ${desc} |`);
  }
  lines.push("", `Run \`${name} --llms-full\` for full manifest. Run \`${name} <command> --schema\` for argument details.`);
  return lines.join("\n");
}
function buildSignature(cli, cmd) {
  const base = !cmd.name ? cli : `${cli} ${cmd.name}`;
  if (!cmd.args)
    return base;
  const shape = cmd.args.shape;
  const json = toJsonSchema(cmd.args);
  const required = new Set(json.required ?? []);
  const properties = json.properties;
  const argNames = Object.keys(shape).map((k) => {
    const label = properties?.[k]?.type === "array" ? `${k}...` : k;
    return required.has(k) ? `<${label}>` : `[${label}]`;
  });
  return `${base} ${argNames.join(" ")}`;
}
function generate(name, commands, groups = /* @__PURE__ */ new Map()) {
  const hasGroups = groups.size > 0;
  if (!hasGroups)
    return commands.map((cmd) => renderCommandBody(name, cmd)).join("\n\n");
  const sections = [`# ${name}`];
  let lastGroup;
  for (const cmd of commands) {
    const segment = !cmd.name ? "" : cmd.name.split(" ")[0];
    if (segment !== lastGroup) {
      lastGroup = segment;
      if (segment) {
        const desc = groups.get(segment);
        const heading = desc ? `## ${name} ${segment}

${desc}` : `## ${name} ${segment}`;
        sections.push(heading);
      }
    }
    sections.push(renderCommandBody(name, cmd, segment ? 3 : 2));
  }
  return sections.join("\n\n");
}
function split(name, commands, depth, groups = /* @__PURE__ */ new Map(), command = name) {
  if (depth === 0)
    return [{ dir: "", content: renderGroup(name, command, name, commands, groups, name) }];
  const buckets = /* @__PURE__ */ new Map();
  for (const cmd of commands) {
    if (!cmd.name) {
      const key2 = slugify(name);
      const bucket2 = buckets.get(key2) ?? [];
      bucket2.push(cmd);
      buckets.set(key2, bucket2);
      continue;
    }
    const segments = cmd.name.split(" ");
    const key = segments.slice(0, depth).join("-");
    const bucket = buckets.get(key) ?? [];
    bucket.push(cmd);
    buckets.set(key, bucket);
  }
  return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dir, cmds]) => {
    const first = cmds[0];
    const prefix = !first.name ? "" : first.name.split(" ").slice(0, depth).join(" ");
    const title = prefix ? `${name} ${prefix}` : name;
    return { dir, content: renderGroup(name, command, title, cmds, groups, prefix || void 0) };
  });
}
function renderGroup(cli, command, title, cmds, groups, prefix) {
  const groupDesc = prefix ? groups.get(prefix) : void 0;
  const fallbackDesc = cmds.length === 1 && cmds[0].description ? cmds[0].description : void 0;
  const desc = groupDesc ?? fallbackDesc;
  const shown = command + title.slice(cli.length);
  const description = desc ? `${desc.replace(/\.$/, "")}. Run \`${shown} --help\` for usage details.` : `Run \`${shown} --help\` for usage details.`;
  const fm = loadSync().stringify({
    name: slugify(title),
    description,
    // The binary the commands run, such as `bunx` for `bunx @scope/cli`.
    requires_bin: command === cli ? cli : command.split(" ")[0],
    command: shown
  }, { lineWidth: 0 }).trimEnd();
  const fmBlock = `---
${fm}
---`;
  const body = cmds.map((cmd) => renderCommandBody(command, cmd)).join("\n\n---\n\n");
  return `${fmBlock}

${body}`;
}
function renderCommandBody(cli, cmd, level = 1) {
  const fullName = !cmd.name ? cli : `${cli} ${cmd.name}`;
  const sections = [];
  const h = (n) => "#".repeat(n);
  let heading = `${h(level)} ${fullName}`;
  if (cmd.description)
    heading += `

${cmd.description}`;
  sections.push(heading);
  const sub = h(level + 1);
  if (cmd.args) {
    const shape = cmd.args.shape;
    const json = toJsonSchema(cmd.args);
    const required = new Set(json.required ?? []);
    const properties = json.properties;
    const rows = Object.entries(shape).map(([key, field]) => {
      const prop = properties?.[key];
      const type = resolveTypeName(prop);
      const req = required.has(key) ? "yes" : "no";
      const desc = field.description ?? "";
      return `| \`${key}\` | \`${type}\` | ${req} | ${desc} |`;
    });
    sections.push(`${sub} Arguments

| Name | Type | Required | Description |
|------|------|----------|-------------|
${rows.join("\n")}`);
  }
  if (cmd.env) {
    const shape = cmd.env.shape;
    const json = toJsonSchema(cmd.env);
    const required = new Set(json.required ?? []);
    const properties = json.properties;
    const rows = Object.entries(shape).map(([key, field]) => {
      const prop = properties?.[key];
      const type = resolveTypeName(prop);
      const def = prop?.default !== void 0 ? String(prop.default) : "";
      const req = required.has(key) ? "yes" : "no";
      const desc = field.description ?? "";
      return `| \`${key}\` | \`${type}\` | ${req} | ${def ? `\`${def}\`` : ""} | ${desc} |`;
    });
    sections.push(`${sub} Environment Variables

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
${rows.join("\n")}`);
  }
  if (cmd.options) {
    const shape = cmd.options.shape;
    const json = toJsonSchema(cmd.options);
    const properties = json.properties;
    const rows = Object.entries(shape).map(([key, field]) => {
      const prop = properties?.[key];
      const type = resolveTypeName(prop);
      const def = prop?.default !== void 0 ? String(prop.default) : "";
      const rawDesc = field.description ?? "";
      const desc = prop?.deprecated ? `**Deprecated.** ${rawDesc}` : rawDesc;
      return `| \`--${key}\` | \`${type}\` | ${def ? `\`${def}\`` : ""} | ${desc} |`;
    });
    sections.push(`${sub} Options

| Flag | Type | Default | Description |
|------|------|---------|-------------|
${rows.join("\n")}`);
  }
  if (cmd.output) {
    const outputSchema = toJsonSchema(cmd.output);
    const table = schemaToTable(outputSchema);
    if (table)
      sections.push(`${sub} Output

${table}`);
    else {
      const type = resolveTypeName(outputSchema);
      sections.push(`${sub} Output

Type: \`${type}\``);
    }
  }
  if (cmd.examples && cmd.examples.length > 0) {
    const lines = cmd.examples.map((ex) => {
      const comment = ex.description ? `# ${ex.description}
` : "";
      return `${comment}${cli} ${ex.command}`;
    });
    sections.push(`${sub} Examples

\`\`\`sh
${lines.join("\n\n")}
\`\`\``);
  }
  if (cmd.hint)
    sections.push(`> ${cmd.hint}`);
  return sections.join("\n\n");
}
function hash(commands) {
  const data = commands.map((cmd) => ({
    name: cmd.name,
    description: cmd.description,
    hint: cmd.hint,
    args: cmd.args ? toJsonSchema(cmd.args) : void 0,
    env: cmd.env ? toJsonSchema(cmd.env) : void 0,
    options: cmd.options ? toJsonSchema(cmd.options) : void 0,
    output: cmd.output ? toJsonSchema(cmd.output) : void 0
  }));
  return createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 16);
}
async function discovery(options) {
  const { origin, skills } = options;
  return {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: await Promise.all(skills.map(async (skill) => {
      const { name, description, content } = skill;
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      return {
        name,
        type: "skill-md",
        description,
        url: skill.url ?? `${origin}/.well-known/agent-skills/${name}/SKILL.md`,
        digest: `sha256:${hex}`
      };
    }))
  };
}
function schemaToTable(schema, prefix = "") {
  if (schema.type !== "object")
    return void 0;
  const properties = schema.properties;
  if (!properties || Object.keys(properties).length === 0)
    return void 0;
  const required = new Set(schema.required ?? []);
  const rows = [];
  for (const [key, prop] of Object.entries(properties)) {
    const name = prefix ? `${prefix}.${key}` : key;
    const type = resolveTypeName(prop);
    const req = required.has(key) ? "yes" : "no";
    const desc = prop.description ?? "";
    rows.push(`| \`${name}\` | \`${type}\` | ${req} | ${desc} |`);
    if (prop.type === "object" && prop.properties) {
      const nested = schemaToTable(prop, name);
      if (nested) {
        const lines = nested.split("\n");
        rows.push(...lines.slice(2));
      }
    }
    if (prop.type === "array" && prop.items) {
      const items = prop.items;
      if (items.type === "object" && items.properties) {
        const nested = schemaToTable(items, `${name}[]`);
        if (nested) {
          const lines = nested.split("\n");
          rows.push(...lines.slice(2));
        }
      }
    }
  }
  return `| Field | Type | Required | Description |
|-------|------|----------|-------------|
${rows.join("\n")}`;
}
function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-|-$/g, "");
}
function resolveTypeName(prop) {
  if (!prop)
    return "unknown";
  const type = prop.type;
  if (type)
    return type === "integer" ? "number" : type;
  return "unknown";
}

export {
  index,
  generate,
  split,
  hash,
  discovery,
  Skill_exports
};
