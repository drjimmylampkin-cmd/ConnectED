/**
 * Structured logger.
 *
 * - Development: pretty-printed to the console with colour
 * - Production:  newline-delimited JSON (compatible with Datadog, CloudWatch,
 *                Google Cloud Logging, etc.)
 *
 * Usage:
 *   import { logger } from '@/lib/logger';
 *   logger.info('User logged in', { userId, schoolId });
 *   logger.error('DB query failed', { error, query });
 *
 * Child loggers:
 *   const log = logger.child({ module: 'auth' });
 *   log.warn('Token expired', { jti });
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogContext {
  [key: string]: unknown;
  requestId?: string;
  userId?: string;
  schoolId?: string;
  module?: string;
}

// ─���─ Formatting ───────────────────────────────────────────────────────────────

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info:  1,
  warn:  2,
  error: 3,
};

// Minimum level to emit; raise to 'info' in production
const MIN_LEVEL: LogLevel =
  process.env.LOG_LEVEL as LogLevel ??
  (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

const IS_JSON = process.env.NODE_ENV === 'production' || process.env.LOG_FORMAT === 'json';

// ANSI colour codes for pretty dev output
const COLOURS: Record<LogLevel, string> = {
  debug: '\x1b[36m', // cyan
  info:  '\x1b[32m', // green
  warn:  '\x1b[33m', // yellow
  error: '\x1b[31m', // red
};
const RESET = '\x1b[0m';

function formatPretty(level: LogLevel, message: string, ctx: LogContext): string {
  const ts   = new Date().toISOString().slice(11, 23); // HH:mm:ss.mmm
  const col  = COLOURS[level];
  const mod  = ctx.module ? `[${ctx.module}] ` : '';
  const rest = { ...ctx };
  delete rest.module;
  const extra = Object.keys(rest).length ? ' ' + JSON.stringify(rest) : '';
  return `${col}${level.toUpperCase().padEnd(5)}${RESET} ${ts} ${mod}${message}${extra}`;
}

function formatJson(level: LogLevel, message: string, ctx: LogContext): string {
  return JSON.stringify({
    level,
    message,
    timestamp: new Date().toISOString(),
    ...ctx,
  });
}

// ─── Logger class ─────────────────────────────────────────────────────────────

class Logger {
  private readonly ctx: LogContext;

  constructor(ctx: LogContext = {}) {
    this.ctx = ctx;
  }

  private emit(level: LogLevel, message: string, extra: LogContext = {}): void {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[MIN_LEVEL]) return;

    const merged: LogContext = { ...this.ctx, ...extra };
    const line = IS_JSON
      ? formatJson(level, message, merged)
      : formatPretty(level, message, merged);

    if (level === 'error') {
      console.error(line);
    } else if (level === 'warn') {
      console.warn(line);
    } else {
      console.log(line);
    }
  }

  debug(message: string, ctx?: LogContext): void { this.emit('debug', message, ctx); }
  info (message: string, ctx?: LogContext): void { this.emit('info',  message, ctx); }
  warn (message: string, ctx?: LogContext): void { this.emit('warn',  message, ctx); }
  error(message: string, ctx?: LogContext): void { this.emit('error', message, ctx); }

  /** Create a child logger with pre-set context fields */
  child(ctx: LogContext): Logger {
    return new Logger({ ...this.ctx, ...ctx });
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

export const logger = new Logger();

// ─── Request logger helper ────────────────────────────────────────────────────

/**
 * Create a per-request logger that automatically includes the request ID,
 * method, and path in every log line.
 *
 * Usage in Route Handlers:
 *   const log = requestLogger(request);
 *   log.info('Processing submission');
 */
export function requestLogger(
  request: { method: string; url: string; headers: { get(name: string): string | null } },
): Logger {
  const url = new URL(request.url);
  return logger.child({
    requestId: request.headers.get('x-request-id') ?? crypto.randomUUID(),
    method:    request.method,
    path:      url.pathname,
  });
}
