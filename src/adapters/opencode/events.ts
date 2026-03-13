/**
 * OpenCode Event → Goldfish Hook Adapter
 *
 * Maps OpenCode lifecycle events to goldfish worker operations.
 * Uses the official @opencode-ai/plugin Hooks interface.
 */

import type { PluginInput, Hooks } from "@opencode-ai/plugin";
import type { Event, Session } from "@opencode-ai/sdk";
import type { GoldfishConfig } from "../../types/config.js";
import type { WorkerClient } from "./worker-client.js";
import { logDebug, logError } from "../../lib/logger.js";

interface SessionState {
  id: string;
  project: string;
  startedAt: number;
  toolCount: number;
}

export function createEventHandlers(
  context: PluginInput,
  config: GoldfishConfig,
  worker: WorkerClient
): Hooks {
  const sessionStore = new Map<string, SessionState>();

  return {
    /**
     * Generic event handler - receives all OpenCode events including session lifecycle
     */
    event: async ({ event }: { event: Event }) => {
      if (!config.enabled) return;

      logDebug("Event received", { type: event.type });

      switch (event.type) {
        case "session.created": {
          const session = event.properties.info as Session;
          logDebug("session.created", { sessionID: session.id });

          logDebug("Session created", { sessionID: session.id });

          sessionStore.set(session.id, {
            id: session.id,
            project: context.directory,
            startedAt: Date.now(),
            toolCount: 0,
          });

          logDebug("Session stored", { sessionID: session.id });

          // Inject past context if auto-inject is enabled
          if (config.autoInject) {
            logDebug("Fetching context for injection");

            const contextResult = await worker.getContext({
              prompt: "session start",
              project: context.directory,
              limit: config.contextLimit,
              sessionId: session.id,
            });

            if (contextResult.ok && contextResult.value.formatted) {
              logDebug("Context fetched, injecting", {
                observationCount: contextResult.value.observations.length,
              });

              await context.client.session.prompt({
                path: { id: session.id },
                body: {
                  noReply: true,
                  parts: [
                    {
                      type: "text",
                      text: `## Goldfish Memory\n\n${contextResult.value.formatted}`,
                    },
                  ],
                },
              });
              logDebug("Context injected", {
                observationCount: contextResult.value.observations.length,
              });
            } else if (!contextResult.ok) {
              logError("Failed to fetch context", contextResult.error);
            }
          }
          break;
        }

        case "session.updated": {
          const session = event.properties.info as Session;
          
          // Register session if not already tracked (e.g., resumed sessions)
          if (!sessionStore.has(session.id)) {
            logDebug("session.updated - registering untracked session", { sessionID: session.id });
            
            sessionStore.set(session.id, {
              id: session.id,
              project: context.directory,
              startedAt: Date.now(),
              toolCount: 0,
            });
            
            logDebug("Session registered via update", { sessionID: session.id });
          }
          break;
        }

        case "session.idle": {
          const sessionID = event.properties.sessionID as string;
          logDebug("session.idle", { sessionID });

          const state = sessionStore.get(sessionID);
          if (!state) {
            logDebug("Session not found in store", { sessionID });
            return;
          }

          // Queue summary generation
          const messagesResult = await context.client.session.messages({
            path: { id: sessionID },
          });

          if (messagesResult.data && messagesResult.data.length >= 2) {
            const messages = messagesResult.data;
            const userMessages = messages.filter(
              (m) => m.info.role === "user"
            );
            const assistantMessages = messages.filter(
              (m) => m.info.role === "assistant"
            );

            const lastUser = userMessages[userMessages.length - 1];
            const lastAssistant = assistantMessages[assistantMessages.length - 1];

            if (lastUser && lastAssistant) {
              await worker.queueSummary({
                claudeSessionId: sessionID,
                lastUserMessage: extractText(lastUser.parts),
                lastAssistantMessage: extractText(lastAssistant.parts),
              });
            }
          }
          break;
        }

        case "session.deleted": {
          const session = event.properties.info as Session;
          logDebug("session.deleted", { sessionID: session.id });

          const state = sessionStore.get(session.id);
          if (!state) return;

          await worker.completeSession({
            claudeSessionId: session.id,
            reason: "deleted",
          });

          sessionStore.delete(session.id);
          logDebug("Session completed", { sessionID: session.id });
          break;
        }
      }
    },

    /**
     * tool.execute.after - Capture tool executions
     */
    "tool.execute.after": async (
      input: { tool: string; sessionID: string; callID: string; args: unknown },
      output: { title: string; output: string; metadata: unknown }
    ) => {
      logDebug("tool.execute.after", {
        sessionID: input.sessionID,
        tool: input.tool,
      });

      if (!config.enabled) return;

      const state = sessionStore.get(input.sessionID);
      if (!state) {
        logDebug("Session not found for tool execution", {
          sessionID: input.sessionID,
        });
        return;
      }

      state.toolCount++;

      // Queue observation (fire-and-forget)
      const queueResult = await worker.queueObservation({
        claudeSessionId: input.sessionID,
        toolName: input.tool,
        toolInput: input.args,
        toolResponse: output.output,
        cwd: context.directory,
      });

      if (queueResult.ok) {
        logDebug("Observation queued", { tool: input.tool });
      } else {
        logError("Failed to queue observation", queueResult.error);
      }
    },

    /**
     * experimental.session.compacting - Handle session summarization
     */
    "experimental.session.compacting": async (
      input: { sessionID: string },
      output: { context: string[]; prompt?: string }
    ) => {
      if (!config.enabled) return;

      const contextResult = await worker.getContext({
        prompt: "session compaction",
        project: context.directory,
        limit: 5,
        sessionId: input.sessionID,
      });

      if (contextResult.ok && contextResult.value.formatted) {
        output.context.push(
          `## Goldfish Memory\n${contextResult.value.formatted}`
        );
      }
    },
  };
}

function extractText(parts: Array<{ type: string; text?: string }>): string {
  return parts
    .filter((p) => p.type === "text" && p.text)
    .map((p) => p.text as string)
    .join("\n");
}
