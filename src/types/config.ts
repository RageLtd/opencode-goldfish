/**
 * Goldfish Configuration Types
 */

export interface GoldfishConfig {
  /** Enable/disable goldfish memory system */
  enabled: boolean;

  /** Maximum number of context items to inject per session */
  contextLimit: number;

  /** Minimum relevance score (0-1) for context injection */
  minRelevanceScore: number;

  /** Observation types to capture */
  observationTypes: ObservationType[];

  /** Auto-inject context at session start */
  autoInject: boolean;

  /** Worker service configuration */
  worker?: WorkerConfig;

  /** Database configuration */
  database?: DatabaseConfig;
}

export type ObservationType = "decision" | "bugfix" | "feature" | "refactor" | "discovery" | "change";

export interface WorkerConfig {
  /** Worker HTTP port */
  port?: number;

  /** Worker timeout in milliseconds */
  timeout?: number;

  /** Auto-start worker on plugin load */
  autoStart?: boolean;
}

export interface DatabaseConfig {
  /** Database file path */
  path?: string;
}

export const DEFAULT_CONFIG: GoldfishConfig = {
  enabled: true,
  contextLimit: 10,
  minRelevanceScore: 0.5,
  observationTypes: ["decision", "bugfix", "feature", "discovery"],
  autoInject: true,
  worker: {
    autoStart: true,
  },
};

/**
 * Load config from .opencode/goldfish.json or use defaults
 */
export async function loadConfig(projectRoot: string): Promise<GoldfishConfig> {
  const configPath = `${projectRoot}/.opencode/goldfish.json`;
  const file = Bun.file(configPath);
  const exists = await file.exists();
  
  if (!exists || file.size === 0) {
    return DEFAULT_CONFIG;
  }
  
  const userConfig = await file.json() as Partial<GoldfishConfig>;
  return { ...DEFAULT_CONFIG, ...userConfig };
}
