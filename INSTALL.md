# Installation Guide

## Quick Install

### Local Development Install

For testing during development:

```bash
# Build the plugin first
cd /Users/nathandevuono/projects/opencode-goldfish
bun install
bun run build

# Add absolute path to opencode.json in your project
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

OpenCode will clone and build the plugin automatically.

On first session start, the plugin will automatically download required binaries (~1.2GB total):
- goldfish binary (~50MB)
- llama-server binary (~700MB)  
- GGUF models (~500MB)

All assets are stored in `~/.goldfish/`.

## Manual Installation

If you want to pre-install the binaries:

```bash
# Clone the repo
git clone https://github.com/your-org/opencode-goldfish
cd opencode-goldfish

# Install dependencies
bun install

# Download binaries
bash scripts/ensure-binary.sh

# Build plugin
bun run build
```

## Verify Installation

```bash
# Check goldfish binary
~/.goldfish/bin/goldfish version

# Check worker health
~/.goldfish/bin/goldfish worker &
~/.goldfish/bin/goldfish health
```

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

## Troubleshooting

### Binary Download Fails

If the install script fails:

1. Check internet connection
2. Verify GitHub releases are accessible: https://github.com/RageLtd/Goldfish/releases
3. Check disk space in `~/.goldfish/` (need ~1.5GB)

### Worker Won't Start

```bash
# Check if port 3857 is already in use
lsof -i :3857

# Try starting worker manually
~/.goldfish/bin/goldfish worker

# Check worker logs
tail -f ~/.goldfish/worker.log
```

### macOS Gatekeeper Issues

If macOS blocks the binary:

```bash
# Re-sign binary
codesign --force --sign - ~/.goldfish/bin/goldfish
codesign --force --sign - ~/.goldfish/bin/llama-server

# Or allow via System Preferences → Security & Privacy
```

### Context Not Appearing

1. Check worker is running: `~/.goldfish/bin/goldfish health`
2. Verify database exists: `ls ~/.goldfish/goldfish.db`
3. Check plugin is enabled in `.opencode/goldfish.json`
4. Look for errors in OpenCode console

## Uninstallation

```bash
# Remove from opencode.json
# Delete plugin from OpenCode cache (location varies by OpenCode version)

# Remove binaries and data (optional)
rm -rf ~/.goldfish
```

## Platform Support

- **macOS**: ARM64 (Apple Silicon), x64 (Intel)
- **Linux**: x64, ARM64
- **Windows**: x64 (experimental)

Requires:
- Bun >= 1.0.0 or Node >= 18.0.0
- OpenCode installed and configured
