import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);

// node_modules/incur/dist/internal/pm.js
import * as childProcess from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
function detectPackageManager() {
  const userAgent = process.env.npm_config_user_agent ?? "";
  const execPath = process.env.npm_execpath ?? "";
  const entry = (() => {
    if (!process.argv[1])
      return "";
    try {
      return fs.realpathSync(process.argv[1]);
    } catch {
      return process.argv[1];
    }
  })();
  if (userAgent.includes("pnpm"))
    return "pnpm";
  if (userAgent.includes("bun"))
    return "bun";
  if (userAgent.startsWith("npm/"))
    return "npm";
  if (execPath.includes("pnpm"))
    return "pnpm";
  if (execPath.includes("bun"))
    return "bun";
  if (execPath.includes("npm"))
    return "npm";
  if (entry.includes("/.pnpm/") || entry.includes("\\.pnpm\\"))
    return "pnpm";
  if (entry.includes("/.bun/") || entry.includes("\\bun\\"))
    return "bun";
  return "npm";
}
function detectRunner() {
  const packageManager = detectPackageManager();
  if (packageManager === "pnpm")
    return "pnpx";
  if (packageManager === "bun")
    return "bunx";
  return "npx";
}
function globalInstall(name) {
  const packageManager = detectPackageManager();
  if (packageManager === "pnpm")
    return { args: ["add", "--global", `${name}@latest`], command: "pnpm" };
  if (packageManager === "bun")
    return { args: ["add", "--global", `${name}@latest`], command: "bun" };
  return { args: ["install", "--global", `${name}@latest`], command: "npm" };
}
function exec(command, args) {
  const script = process.platform === "win32" ? which(command) : void 0;
  if (!script)
    return execFile2(command, args);
  if (!/\.(?:bat|cmd)$/i.test(script))
    return execFile2(script, args);
  if (args.some((arg) => /[\r\n]/.test(arg)))
    return Promise.reject(new Error(`spawn ${command} EINVAL`));
  const line = `""${script}"${args.map((arg) => ` ${quote(arg)}`).join("")}"`;
  return execFile2(process.env.ComSpec ?? "cmd.exe", ["/e:ON", "/v:OFF", "/d", "/c", line], true);
}
function execFile2(command, args, verbatim = false) {
  return new Promise((resolve, reject) => {
    childProcess.execFile(command, args, { windowsVerbatimArguments: verbatim }, (error, stdout, stderr) => {
      if (!error)
        return resolve(stdout);
      reject(new Error(stderr.trim() || stdout.trim() || error.message));
    });
  });
}
function which(command) {
  const extensions = (process.env.PATHEXT ?? ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean);
  for (const directory of (process.env.PATH ?? "").split(";")) {
    if (!directory)
      continue;
    for (const extension of extensions) {
      const file = path.join(directory.replaceAll('"', ""), command + extension);
      if (fs.statSync(file, { throwIfNoEntry: false })?.isFile())
        return file;
    }
  }
  return void 0;
}
function quote(arg) {
  const body = arg.replace(/(\\*)"/g, '$1$1""').replaceAll("%", "%%cd:~,%");
  if (arg && !arg.endsWith("\\") && !/[^\w#$*+\-./:?@\\\u00a0-\uffff]/.test(arg))
    return body;
  return `"${body.replace(/(\\*)$/, "$1$1")}"`;
}

export {
  detectPackageManager,
  detectRunner,
  globalInstall,
  exec
};
