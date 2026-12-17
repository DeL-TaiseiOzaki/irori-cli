/** Preserve old host argv unchanged while routing typed/discovery commands to incur. */
export function useIncur(argv: string[]): boolean {
  if (!argv.length) return true;
  let discovery = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]!;
    if (arg === '--') return false;
    if (
      [
        '--connection',
        '--connection-file',
        '--connectionFile',
        '--timeout',
        '--cwd',
        '--format',
        '--filter-output',
        '--token-limit',
        '--token-offset',
      ].includes(arg)
    ) {
      index++;
      continue;
    }
    if (
      [
        '--mcp',
        '--llms',
        '--llms-full',
        '--schema',
        '--version',
        '--help',
        '-h',
      ].includes(arg)
    ) {
      discovery = true;
      continue;
    }
    if (arg.startsWith('-')) continue;
    return [
      'info',
      'vaults',
      'files',
      'jobs',
      'mcp',
      'skills',
      'completions',
    ].includes(arg);
  }
  return discovery;
}
