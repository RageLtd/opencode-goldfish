/**
 * Worker Process Manager
 * 
 * Ensures goldfish worker service is running and accessible.
 * Uses the goldfish binary installed in ~/.goldfish/bin/
 */

import type { Result } from "../../types/result.js";
import { ok, err } from "../../types/result.js";
import type { WorkerClient } from "./worker-client.js";
import { logDebug, logError } from "../../lib/logger.js";

const GOLDFISH_BIN = `${process.env.HOME}/.goldfish/bin/goldfish`;
const WORKER_STARTUP_TIMEOUT = 30000;
const HEALTH_CHECK_INTERVAL = 1000;

export interface WorkerManager {
  ensureRunning(): Promise<Result<void, Error>>;
  isHealthy(): Promise<Result<boolean, Error>>;
}

export function createWorkerManager(client: WorkerClient): WorkerManager {
  return {
    async ensureRunning(): Promise<Result<void, Error>> {
      // Check if worker is already running
      const health = await client.health();
      if (health.ok && health.value === true) {
        logDebug("Worker already running");
        return ok(undefined);
      }

      // Worker not running, start it
      logDebug("Starting worker service");

      const binExists = await Bun.file(GOLDFISH_BIN).exists();
      if (!binExists) {
        const error = new Error(
          `Goldfish binary not found at ${GOLDFISH_BIN}. Run the install script first.`
        );
        logError("Binary not found", error);
        return err(error);
      }

      logDebug("Spawning worker process", { bin: GOLDFISH_BIN });
      
      const proc = Bun.spawn([GOLDFISH_BIN, "worker"], {
        stdout: "pipe",
        stderr: "pipe",
        env: {
          ...process.env,
          GOLDFISH_PORT: String(3858),
        },
      });

      logDebug("Worker process spawned", { pid: proc.pid });

      // Collect stderr for debugging
      let stderrData = "";
      const stderrReader = proc.stderr.getReader();
      const readStderr = async (): Promise<void> => {
        const { value, done } = await stderrReader.read();
        if (!done && value) {
          stderrData += new TextDecoder().decode(value);
        }
      };
      readStderr();

      // Wait for worker to become healthy
      const startTime = Date.now();
      while (Date.now() - startTime < WORKER_STARTUP_TIMEOUT) {
        await new Promise(resolve => setTimeout(resolve, HEALTH_CHECK_INTERVAL));
        
        const healthCheck = await client.health();
        if (healthCheck.ok && healthCheck.value === true) {
          logDebug("Worker started successfully");
          return ok(undefined);
        }
      }

      logError("Worker startup timeout", new Error(stderrData || "No error output"));
      return err(new Error(`Worker service failed to start within timeout. Stderr: ${stderrData}`));
    },

    async isHealthy(): Promise<Result<boolean, Error>> {
      return await client.health();
    },
  };
}
