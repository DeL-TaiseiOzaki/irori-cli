export type ErrorCode =
  'COMMAND' | 'USAGE' | 'CONNECTION' | 'PROTOCOL' | 'CANCELLED';

export class CliError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly serverCode?: string,
  ) {
    super(message);
    this.name = 'CliError';
  }
}

export const exitCodes: Record<ErrorCode, number> = {
  COMMAND: 1,
  USAGE: 2,
  CONNECTION: 3,
  PROTOCOL: 4,
  CANCELLED: 130,
};
