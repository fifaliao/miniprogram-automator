# AGENTS.md

## Project

- **Path:** `E:\workspace\opencode\plugin\miniprogram-automator\`
- **What it is:** MCP server (stdio transport) wrapping WeChat's `miniprogram-automator` SDK for AI-driven mini-program testing via OpenCode.
- **Runtime:** Node.js >= 18, ESM (`"type": "module"`), TypeScript strict.
- **This directory IS its own git repo** within the parent workspace, but git root is here.

## Essential Commands

```bash
npm install          # install deps
npx tsc --noEmit     # typecheck only
npm run build        # tsc → produces dist/
npm run dev          # tsc --watch
npm start            # node dist/index.js
```

**Test env smoke check:**
```bash
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"test","version":"1.0"}}}' \
  | node dist/index.js
```

## Architecture

- **Entry:** `src/index.ts` — `McpServer` + `StdioServerTransport`.
- **Session:** `src/session.ts` holds a **singleton mutable state** at module scope. Only one active session at a time; `mp_launch`/`mp_connect` throw if already connected.
- **Tool modules:** `src/tools/connection.ts`, `navigation.ts`, `element.ts`, `data.ts`, `testing.ts` — each calls `server.registerTool(...)`.
- **Dependencies:** `@modelcontextprotocol/sdk`, `miniprogram-automator` (WeChat SDK), `zod` (v4, imported as `import { z } from 'zod'` — NOT `zod/v4` subpath).

## Gotchas

- **npm package name collision:** The project is named `miniprogram-automator` and imports `miniprogram-automator`. Node resolves the package's own source correctly via ESM; do not rename without updating `package.json` `bin` field.
- **WeChat DevTools is a host prerequisite:** Most `mp_*` tools fail without WeChat DevTools running with CLI/HTTP enabled in Security Settings and the right `--auto-port` WS endpoint. Document this requirement, don't treat it as a code bug.
- **`mp_screenshot` returns base64 inline:** Large string responses; agents should warn users about output size rather than blindly calling.
- **`mp_runTests` shells out to `npx jest` via `execSync`:** Blocking subprocess. The UniApp test project must have its own `node_modules` and Jest installed.
- **Empty catch blocks are intentional:** `element.ts` uses `try { info.text = await el.text(); } catch { info.text = null; }` to gracefully handle elements that don't support certain properties. Do not "fix" these without understanding the API.
- **No tests exist:** `tsconfig.json` excludes `test/` but the directory is absent. Do not assume test runners or fixtures exist.
- **`.opencode/` inside this project:** Local OpenCode role configuration. Treat it as project-specific, not a workspace-level file.

## What to Touch First

- Tool registration logic → `src/tools/*.ts`
- Session lifecycle → `src/session.ts`
- Type contracts → `src/types.ts`
- OpenCode integration config → `opencode.json.example`

## What Not to Touch Without Asking

- `docs/superpowers/plans/` — historical implementation plan, preserved for reference.
- `.opencode/` role definitions — project-local agent configuration.
- `package.json` bin entry — maps CLI to `dist/index.js`.
