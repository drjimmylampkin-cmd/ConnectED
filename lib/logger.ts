/**
 * Structured logger — Pino-compatible interface.
 *
 * In production, replace with the real Pino package:
 *   npm install pino pino-pretty
 *   import pino from 'pino';
 *   export const logger = pino({ ... });
 *
 * Until then this shim emits newline-delimited JSON to stdout, which is
 * compatible with log aggregators (Datadog, Loki, CloudWatch).
 */

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

const LEVEL_NUM: Record<LogLevel, number> = {
  trace: 10, debug: 20, info: 30, warn: 40, error: 50, fatal: 60,
};

const MIN_LEVEL: LogLevel =
  (process.env.LOG_LEVEL as LogLevel | undefined) ??
  (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

function log(level: LogLevel, msg: string, data?: Record<string, unknown>): void {
  if (LEVEL_NUM[level] < LEVEL_NUM[MIN_LEVEL]) return;

  const entry = {
    time:  Date.now(),
    level: LEVEL_NUM[level],
    msg,
    ...data,
  };

  const line = JSON.stringify(entry);
  if (level === 'error' || level === 'fatal') {
    process.stderr.write(line + '\n');
  } else {
    process.stdout.write(line + '\n');
  }
}

export const logger = {
  trace: (msg: string, data?: Record<string, unknown>) => log('trace', msg, data),
  debug: (msg: string, data?: Record<string, unknown>) => log('debug', msg, data),
  info:  (msg: string, data?: Record<string, unknown>) => log('info',  msg, data),
  warn:  (msg: string, data?: Record<string, unknown>) => log('warn',  msg, data),
  error: (msg: string, data?: Record<string, unknown>) => log('error', msg, data),
  fatal: (msg: string, data?: Record<string, unknown>) => log('fatal', msg, data),

  child: (bindings: Record<string, unknown>) => ({
    trace: (msg: string, data?: Record<string, unknown>) => log('trace', msg, { ...bindings, ...data }),
    debug: (msg: string, data?: Record<string, unknown>) => log('debug', msg, { ...bindings, ...data }),
    info:  (msg: string, data?: Record<string, unknown>) => log('info',  msg, { ...bindings, ...data }),
    warn:  (msg: string, data?: Record<string, unknown>) => log('warn',  msg, { ...bindings, ...data }),
    error: (msg: string, data?: Record<string, unknown>) => log('error', msg, { ...bindings, ...data }),
    fatal: (msg: string, data?: Record<string, unknown>) => log('fatal', msg, { ...bindings, ...data }),
  }),
};
