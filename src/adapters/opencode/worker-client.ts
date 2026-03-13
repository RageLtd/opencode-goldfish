/**
 * HTTP Client for Goldfish Worker Service
 * 
 * Communicates with the local worker service running on localhost.
 * All errors are propagated - no silent failures.
 */

import type { Result } from "../../types/result.js";
import { ok, err, fromPromise } from "../../types/result.js";

export interface WorkerClient {
  health(): Promise<Result<boolean, Error>>;
  queueObservation(params: QueueObservationParams): Promise<Result<void, Error>>;
  queueSummary(params: QueueSummaryParams): Promise<Result<void, Error>>;
  getContext(params: GetContextParams): Promise<Result<ContextResponse, Error>>;
  completeSession(params: CompleteSessionParams): Promise<Result<void, Error>>;
}

export interface QueueObservationParams {
  claudeSessionId: string;
  toolName: string;
  toolInput: unknown;
  toolResponse: unknown;
  cwd: string;
}

export interface QueueSummaryParams {
  claudeSessionId: string;
  lastUserMessage: string;
  lastAssistantMessage: string;
  transcriptPath?: string;
}

export interface GetContextParams {
  prompt: string;
  project: string;
  limit?: number;
  sessionId?: string;
}

export interface CompleteSessionParams {
  claudeSessionId: string;
  reason: string;
}

export interface ContextResponse {
  formatted: string;
  observations: unknown[];
  summaries: unknown[];
}

const DEFAULT_PORT = 3858;
const DEFAULT_TIMEOUT = 10000;

export function createWorkerClient(port: number = DEFAULT_PORT, timeout: number = DEFAULT_TIMEOUT): WorkerClient {
  const baseUrl = `http://localhost:${port}`;

  async function request<T>(method: string, path: string, body?: unknown): Promise<Result<T, Error>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fromPromise(
      fetch(`${baseUrl}${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      return err(response.error);
    }

    if (!response.value.ok) {
      const text = await response.value.text();
      return err(new Error(`Worker request failed: ${response.value.status} ${text}`));
    }

    const data = await fromPromise(response.value.json() as Promise<T>);
    if (!data.ok) {
      return err(data.error);
    }

    return ok(data.value);
  }

  return {
    async health(): Promise<Result<boolean, Error>> {
      const result = await request<{ status: string }>("GET", "/health");
      if (!result.ok) {
        return err(result.error);
      }
      return ok(result.value.status === "ok");
    },

    async queueObservation(params: QueueObservationParams): Promise<Result<void, Error>> {
      const result = await request<void>("POST", "/observation", params);
      return result;
    },

    async queueSummary(params: QueueSummaryParams): Promise<Result<void, Error>> {
      const result = await request<void>("POST", "/summary", params);
      return result;
    },

    async getContext(params: GetContextParams): Promise<Result<ContextResponse, Error>> {
      const queryParams = new URLSearchParams({
        project: params.project,
        limit: String(params.limit || 10),
        format: "index",
      });
      if (params.sessionId) {
        queryParams.set("sessionId", params.sessionId);
      }

      const result = await request<ContextResponse>("GET", `/context?${queryParams}`);
      return result;
    },

    async completeSession(params: CompleteSessionParams): Promise<Result<void, Error>> {
      const result = await request<void>("POST", "/complete", params);
      return result;
    },
  };
}
