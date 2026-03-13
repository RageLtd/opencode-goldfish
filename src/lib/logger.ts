/**
 * File-based debug logger
 * Writes to ~/.goldfish/plugin-debug.log
 * Fire-and-forget - does not block execution
 */

import { appendFile } from "fs/promises";

const LOG_FILE = `${process.env.HOME}/.goldfish/plugin-debug.log`;

function timestamp(): string {
  return new Date().toISOString();
}

export function logDebug(message: string, data?: unknown): void {
  const logEntry = data
    ? `[${timestamp()}] ${message} ${JSON.stringify(data)}\n`
    : `[${timestamp()}] ${message}\n`;

  appendFile(LOG_FILE, logEntry).catch(() => {});
}

export function logError(message: string, error: unknown): void {
  const errorData: { message: string; stack?: string } =
    error instanceof Error
      ? { message: error.message, stack: error.stack }
      : { message: String(error) };

  const logEntry = `[${timestamp()}] ERROR: ${message} ${JSON.stringify(errorData)}\n`;

  appendFile(LOG_FILE, logEntry).catch(() => {});
}
