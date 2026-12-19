// src/lib/logger.ts — Structured logging with Sentry integration
// Provides consistent logging across the application with proper context

import * as Sentry from '@sentry/nextjs';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface LogContext {
  userId?: string;
  organizationId?: string;
  requestId?: string;
  endpoint?: string;
  method?: string;
  ip?: string;
  userAgent?: string;
  [key: string]: unknown;
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  context?: LogContext;
  error?: Error;
  timestamp: string;
}

class Logger {
  private static instance: Logger;
  private isDevelopment = process.env.NODE_ENV === 'development';

  private constructor() {}

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private formatEntry(level: LogLevel, message: string, context?: LogContext, error?: Error): LogEntry {
    return {
      level,
      message,
      context: context ? { ...context, environment: process.env.NODE_ENV } : { environment: process.env.NODE_ENV },
      error: error ? { name: error.name, message: error.message, stack: error.stack } : undefined,
      timestamp: new Date().toISOString(),
    };
  }

  private write(entry: LogEntry): void {
    const logLine = JSON.stringify(entry);

    // Console output with color coding in development
    if (this.isDevelopment) {
      const colors = {
        debug: '\x1b[36m', // cyan
        info: '\x1b[32m',  // green
        warn: '\x1b[33m',  // yellow
        error: '\x1b[31m', // red
        fatal: '\x1b[35m', // magenta
      };
      const reset = '\x1b[0m';
      const color = colors[entry.level] || '';
      console.log(`${color}[${entry.level.toUpperCase()}]${reset} ${entry.message}`, entry.context ? entry.context : '');
      if (entry.error) console.error(entry.error);
    } else {
      // Production: structured JSON to stdout (collected by logging infrastructure)
      console.log(logLine);
    }
  }

  private sendToSentry(entry: LogEntry): void {
    if (entry.level === 'error' || entry.level === 'fatal') {
      Sentry.captureException(entry.error || new Error(entry.message), {
        extra: entry.context,
        level: entry.level,
      });
    } else if (entry.level === 'warn') {
      Sentry.captureMessage(entry.message, 'warning');
    }
  }

  debug(message: string, context?: LogContext): void {
    const entry = this.formatEntry('debug', message, context);
    this.write(entry);
  }

  info(message: string, context?: LogContext): void {
    const entry = this.formatEntry('info', message, context);
    this.write(entry);
  }

  warn(message: string, context?: LogContext, error?: Error): void {
    const entry = this.formatEntry('warn', message, context, error);
    this.write(entry);
    this.sendToSentry(entry);
  }

  error(message: string, context?: LogContext, error?: Error): void {
    const entry = this.formatEntry('error', message, context, error);
    this.write(entry);
    this.sendToSentry(entry);
  }

  fatal(message: string, context?: LogContext, error?: Error): void {
    const entry = this.formatEntry('fatal', message, context, error);
    this.write(entry);
    this.sendToSentry(entry);
  }

  // Convenience methods for common patterns
  request(req: Request, context?: LogContext): void {
    const url = new URL(req.url);
    this.info('HTTP Request', {
      ...context,
      method: req.method,
      endpoint: url.pathname,
      query: Object.fromEntries(url.searchParams),
      ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || undefined,
      userAgent: req.headers.get('user-agent') || undefined,
    });
  }

  response(res: Response, context?: LogContext, durationMs?: number): void {
    this.info('HTTP Response', {
      ...context,
      status: res.status,
      durationMs,
    });
  }

  auth(event: 'login' | 'logout' | 'signup' | '2fa' | 'password-reset', userId: string, success: boolean, context?: LogContext): void {
    const level = success ? 'info' : 'warn';
    this[level](`Auth: ${event}`, {
      ...context,
      userId,
      event,
      success,
    });
  }

  db(operation: string, table: string, context?: LogContext, error?: Error): void {
    const level = error ? 'error' : 'debug';
    this[level](`DB: ${operation}`, {
      ...context,
      table,
      operation,
    }, error);
  }

  business(event: string, context?: LogContext): void {
    this.info(`Business: ${event}`, context);
  }
}

export const logger = Logger.getInstance();

// Convenience exports
export const debug = logger.debug.bind(logger);
export const info = logger.info.bind(logger);
export const warn = logger.warn.bind(logger);
export const error = logger.error.bind(logger);
export const fatal = logger.fatal.bind(logger);