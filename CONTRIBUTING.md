# Contributing to opencode-goldfish

## Development Setup

### Prerequisites

- Bun >= 1.0.0 (or Node >= 18.0.0)
- Git
- OpenCode installed

### Clone and Install

```bash
git clone https://github.com/your-org/opencode-goldfish
cd opencode-goldfish
bun install
```

### Download Binaries

```bash
bash scripts/ensure-binary.sh
```

This downloads:
- goldfish binary (~50MB)
- llama-server binary (~700MB)
- GGUF models (~500MB)

All stored in `~/.goldfish/`.

### Build

```bash
bun run build
```

Outputs to `dist/`.

## Development Workflow

### 1. Start Worker (for testing)

```bash
~/.goldfish/bin/goldfish worker
```

Leave running in a separate terminal.

### 2. Configure OpenCode for Local Development

Add absolute path to your test project's `opencode.json`:

```json
{
  "plugin": ["/Users/nathandevuono/projects/opencode-goldfish"]
}
```

Create `.opencode/goldfish.json`:

```json
{
  "enabled": true,
  "contextLimit": 5,
  "autoInject": true
}
```

### 3. Test in OpenCode

```bash
opencode
```

Watch for `[goldfish]` log messages in the OpenCode console.

## Code Style

We use Biome for formatting and linting:

```bash
# Format code
bunx @biomejs/biome format --write .

# Lint
bunx @biomejs/biome lint .

# Check (format + lint)
bunx @biomejs/biome check --write .
```

## Code Conventions

### No try/catch

Use the Result pattern instead:

```typescript
// ❌ Don't do this
try {
  const data = await fetchData();
} catch (error) {
  console.error(error);
}

// ✅ Do this
const result = await fetchData();
if (!result.ok) {
  console.error(result.error.message);
  return;
}
const data = result.value;
```

### Functional Style

- Pure functions over classes
- Immutable data (readonly arrays/objects)
- Composition over inheritance
- Explicit error handling

### Type Safety

- No `any` types
- Prefer interfaces over types for objects
- Use strict TypeScript settings

## Testing

### Unit Tests

```bash
bun test
```

### Integration Tests

1. Start worker: `~/.goldfish/bin/goldfish worker`
2. Run test suite: `bun test tests/integration/`

### Manual Testing

1. Link plugin to test project
2. Start OpenCode session
3. Execute tools (Read, Write, Edit, etc.)
4. Check observations: `~/.goldfish/bin/goldfish search "your query"`
5. Verify context injection in new session

## Debugging

### Enable Debug Logs

```json
{
  "worker": {
    "debug": true
  }
}
```

### Check Worker Health

```bash
~/.goldfish/bin/goldfish health
```

### Inspect Database

```bash
sqlite3 ~/.goldfish/goldfish.db
> SELECT * FROM observations ORDER BY created_at_epoch DESC LIMIT 10;
```

### View Worker Logs

```bash
tail -f ~/.goldfish/worker.log
```

## Project Structure

```
src/
├── index.ts                    # Plugin entry (exports default)
├── types/
│   ├── plugin.ts              # OpenCode SDK types
│   ├── config.ts              # Configuration types
│   └── result.ts              # Result<T,E> pattern
└── adapters/
    └── opencode/
        ├── events.ts          # Event handlers (main logic)
        ├── worker-client.ts   # HTTP client
        └── worker-manager.ts  # Process manager
```

## Pull Request Guidelines

1. **One feature per PR**
2. **Add tests** for new functionality
3. **Update docs** if behavior changes
4. **Run Biome** before committing
5. **Follow Result pattern** - no try/catch
6. **Write clear commit messages**:
   - `feat: add XYZ feature`
   - `fix: resolve ABC bug`
   - `docs: update README`
   - `refactor: simplify event handlers`

## Common Tasks

### Add New Event Handler

1. Add event type to `src/types/plugin.ts`
2. Add handler to `src/adapters/opencode/events.ts`
3. Update tests
4. Update `ARCHITECTURE.md` event mapping

### Add Worker API Endpoint

1. Add method to `WorkerClient` in `worker-client.ts`
2. Update `worker-manager.ts` if needed
3. Call from event handler in `events.ts`

### Update Configuration Schema

1. Update types in `src/types/config.ts`
2. Update `DEFAULT_CONFIG`
3. Update README example
4. Handle migration in `loadConfig()`

## Release Process

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Create git tag: `git tag -a v0.2.0 -m "Release v0.2.0"`
4. Push tag: `git push origin v0.2.0`

Users install directly from GitHub, no npm publishing required.

## Architecture Decisions

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed design documentation.

## Questions?

- Open an issue on GitHub
- Check the [goldfish](https://github.com/RageLtd/Goldfish) upstream project

## License

Unlicense (public domain) - see [LICENSE](./LICENSE)
