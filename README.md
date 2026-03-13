# opencode-goldfish

Persistent agent memory for OpenCode. Captures, processes, and retrieves coding session context using local LLMs.

## Features

- **Session Memory**: Tracks conversations, tool usage, and decisions across sessions
- **Knowledge Graph**: Connects related observations and discoveries
- **Codebase Maps**: Understands project structure via static analysis
- **Local LLM**: Processes observations using llama.cpp (no API calls)
- **Full-Text Search**: FTS5-powered semantic search across all memories
- **Context Injection**: Automatically surfaces relevant past context

## Installation

### Local Development Install

For local testing and development:

```bash
# Add to opencode.json with absolute path
{
  "plugin": ["/Users/nathandevuono/projects/opencode-goldfish"]
}
```

### GitHub Source Install

For production use:

```bash
# Add to opencode.json
{
  "plugin": ["https://github.com/your-org/opencode-goldfish"]
}
```

OpenCode will clone and build the plugin on first run.

On first session start, the plugin will automatically download:
- goldfish binary (~50MB)
- llama-server binary (~700MB)
- GGUF models (~500MB)

All assets are stored in `~/.goldfish/`.

## Usage

Once installed, goldfish runs automatically:

1. **Session Start** - Injects relevant past context
2. **Tool Execution** - Captures observations in background
3. **Session Idle** - Processes observations via local LLM
4. **Session End** - Generates summary and updates knowledge graph

### CLI Commands

The goldfish binary provides additional commands:

```bash
# Search past observations
~/.goldfish/bin/goldfish search "authentication logic"

# View recent timeline
~/.goldfish/bin/goldfish timeline --limit 20

# Show architectural decisions
~/.goldfish/bin/goldfish decisions

# Find observations by file
~/.goldfish/bin/goldfish find src/auth.ts

# View knowledge graph
~/.goldfish/bin/goldfish graph:show <observation-id>

# Scan codebase
~/.goldfish/bin/goldfish map:scan
```

## How It Works

```
OpenCode Events
  ↓
Plugin Event Handlers
  ↓
HTTP → Worker Service (background)
  ↓
Local LLM (llama.cpp)
  ↓
Structured Observations → SQLite + FTS5
  ↓
Context Retrieval & Scoring
  ↓
Injected to OpenCode Session
```

**Event Mapping:**
- `session.created` → Initialize tracking
- `session.idle` → Process observations
- `tool.execute.after` → Capture tool usage
- `session.compacted` → Generate summary
- `tool.execute.before` (Glob) → Suggest codebase map

## Configuration

Create `.opencode/goldfish.json` in your project:

```json
{
  "enabled": true,
  "contextLimit": 10,
  "minRelevanceScore": 0.5,
  "observationTypes": ["decision", "bugfix", "feature", "discovery"],
  "autoInject": true
}
```

## Privacy

All processing happens locally:
- LLM inference via llama.cpp (no API calls)
- Data stored in `~/.goldfish/` SQLite database
- No telemetry or external requests

## Platform Support

- macOS (ARM64, x64)
- Linux (x64, ARM64)
- Windows (x64)

## License

Unlicense (public domain)

## Credits

Based on [Goldfish](https://github.com/RageLtd/Goldfish) by RageLtd, adapted for OpenCode.
