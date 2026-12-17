import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);

// node_modules/incur/dist/internal/cta.js
function formatCtaBlock(name, block) {
  if (!block || block.commands.length === 0)
    return void 0;
  return {
    description: block.description ?? (block.commands.length === 1 ? "Suggested command:" : "Suggested commands:"),
    commands: block.commands.map((c) => formatCta(name, c))
  };
}
function renderCtaText(block) {
  const lines = [block.description];
  for (const c of block.commands)
    lines.push(`  ${c.command}${c.description ? ` - ${c.description}` : ""}`);
  return lines.join("\n");
}
function formatCta(name, cta) {
  if (typeof cta === "string")
    return formatCta(name, { command: cta });
  const [program] = name.split(" ");
  const prefix = cta.command === program || cta.command.startsWith(`${program} `) ? "" : `${name} `;
  let cmd = `${prefix}${cta.command}`;
  if (cta.args)
    for (const [key, value] of Object.entries(cta.args))
      cmd += value === true ? ` <${key}>` : ` ${value}`;
  if (cta.options)
    for (const [key, value] of Object.entries(cta.options))
      cmd += value === true ? ` --${key} <${key}>` : ` --${key} ${value}`;
  return { command: cmd, ...cta.description ? { description: cta.description } : void 0 };
}

export {
  formatCtaBlock,
  renderCtaText
};
