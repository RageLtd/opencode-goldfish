/**
 * Quick test to verify plugin can be imported and called
 */

import goldfishPlugin from "./dist/index.js";

console.log("Plugin imported:", typeof goldfishPlugin);
console.log("Plugin is function:", typeof goldfishPlugin === "function");

// Mock context
const mockContext = {
  project: {
    id: "test",
    name: "test-project",
    path: "/Users/nathandevuono/projects/opencode-goldfish",
  },
  client: {
    session: {
      async messages() {
        return [];
      },
      async prompt() {},
    },
  },
  $: {} as any,
  directory: "/Users/nathandevuono/projects/opencode-goldfish",
  worktree: "/Users/nathandevuono/projects/opencode-goldfish",
};

// Try calling it
console.log("Calling plugin...");
const result = await goldfishPlugin(mockContext);
console.log("Plugin returned hooks:", Object.keys(result));
console.log("✅ Plugin loaded successfully!");
