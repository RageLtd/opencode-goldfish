/**
 * Minimal test plugin
 */
import type { Plugin } from "@opencode-ai/plugin";

export const TestPlugin: Plugin = async (context) => {
  await context.client.app.log({
    body: {
      service: "test-plugin",
      level: "info",
      message: "TEST PLUGIN LOADED SUCCESSFULLY!",
    },
  });

  return {};
};
