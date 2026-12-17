// This launcher is intentionally small enough to inspect before dependencies load.
const version = /^(\d+)\.(\d+)\.(\d+)$/.exec(process.versions.node);
const major = Number(version?.[1]);
const minor = Number(version?.[2]);
if (!(version && (major >= 26 || (major === 24 && minor >= 15)))) {
  process.stderr.write(
    'irori requires Node.js ^24.15.0 || >=26.0.0 on this computer. Select a compatible local runtime and restart the connector.\n',
  );
  process.exitCode = 2;
} else {
  try {
    const { start } = await import('./runtime/index.mjs');
    await start();
  } catch {
    process.stderr.write(
      'Cannot start the irori plugin runtime. Reinstall the complete plugin and check its local Node runtime.\n',
    );
    process.exitCode = 1;
  }
}
