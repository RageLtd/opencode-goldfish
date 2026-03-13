/**
 * opencode-goldfish
 * 
 * Persistent agent memory for OpenCode.
 * Captures, processes, and retrieves coding session context using local LLMs.
 */

import type { Plugin, PluginInput, Hooks } from "@opencode-ai/plugin";
import { loadConfig } from "./types/config.js";
import { createWorkerClient } from "./adapters/opencode/worker-client.js";
import { createWorkerManager } from "./adapters/opencode/worker-manager.js";
import { createEventHandlers } from "./adapters/opencode/events.js";

export const goldfishPlugin: Plugin = async (context: PluginInput): Promise<Hooks> => {
  const log = async (message: string, extra?: Record<string, unknown>): Promise<void> => {
    await context.client.app.log({
      body: {
        service: "goldfish",
        level: "info",
        message,
        extra,
      },
    });
  };

  await log("=== PLUGIN LOADING ===");
  await log("Plugin function called", { directory: context.directory });

  // Load configuration
  const config = await loadConfig(context.directory);
  await log("Config loaded", config as unknown as Record<string, unknown>);

  if (!config.enabled) {
    await log("Plugin disabled via configuration");
    return {};
  }

  await log("Initializing plugin...");

  // Set GOLDFISH_PORT environment variable for all goldfish CLI commands
  const workerPort = config.worker?.port || 3858;
  process.env.GOLDFISH_PORT = String(workerPort);
  await log("Set GOLDFISH_PORT environment variable", { GOLDFISH_PORT: workerPort });

  // Create worker client
  const workerTimeout = config.worker?.timeout || 10000;
  const worker = createWorkerClient(workerPort, workerTimeout);
  await log("Worker client created", { workerPort, workerTimeout });

  // Ensure worker is running
  const manager = createWorkerManager(worker);
  const ensureResult = await manager.ensureRunning();

  if (!ensureResult.ok) {
    await log("Failed to start worker", { error: ensureResult.error.message });
    return {};
  }

  await log("Worker is running and healthy");
  await log("Plugin initialized successfully");

  // Return event handlers
  const handlers = createEventHandlers(context, config, worker);
  await log("Event handlers created", { handlerCount: Object.keys(handlers).length });
  
  return handlers;
};

// Export as default for OpenCode plugin loading
export default goldfishPlugin;
