# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MCP (Model Context Protocol) server that bridges Cursor AI IDE with Figma. Three components communicate in a pipeline:

```
Cursor AI ←(stdio)→ MCP Server ←(WebSocket)→ WebSocket Relay ←(WebSocket)→ Figma Plugin
```

## Build & Development Commands

```bash
bun install              # Install dependencies
bun run build            # Build MCP server (tsup → dist/)
bun run dev              # Build in watch mode
bun socket               # Start WebSocket relay server (port 3055)
bun run start            # Run built MCP server
bun setup                # Full setup (install + write .cursor/mcp.json + .mcp.json)
```

There is no test suite or linter configured.

## Architecture

### MCP Server (`src/talk_to_figma_mcp/server.ts`)
The main server implementing the MCP protocol via `@modelcontextprotocol/sdk`. Exposes 50+ tools (create shapes, modify text, manage layouts, export images, etc.) and several AI prompts (design strategies). Communicates with Cursor over stdio and with the WebSocket relay via `ws`. Each request gets a UUID, is tracked in a `pendingRequests` Map with timeout/promise callbacks, and resolves when the plugin responds.

### WebSocket Relay (`src/socket.ts`)
Lightweight Bun WebSocket server on port 3055 (configurable via `PORT` env). Routes messages between MCP server and Figma plugin using channel-based isolation. Clients call `join` to enter a channel; messages broadcast only within the same channel.

### Figma Plugin (`src/cursor_mcp_plugin/`)
Runs inside Figma. `code.js` is the plugin main thread handling 30+ commands via a dispatcher. `ui.html` is the plugin UI for WebSocket connection management. `manifest.json` declares permissions (dynamic-page access, localhost network). The plugin is **not built/bundled** — `code.js` is written directly as the runtime artifact.

## Key Patterns

- **Colors**: Figma uses RGBA 0-1 range. The MCP tools accept 0-1 floats and the filter converts to hex for display.
- **Logging**: All logs go to stderr. Stdout is reserved for MCP protocol messages.
- **Timeouts**: 30s default per command. Progress updates from the plugin reset the inactivity timer.
- **Chunking**: Large operations (scanning 100+ nodes) are chunked with progress updates to prevent Figma UI freezing.
- **Reconnection**: WebSocket auto-reconnects after 2 seconds on disconnect.
- **Zod validation**: All tool parameters are validated with Zod schemas.

## Image Capture Hard Limits (CRITICAL — read before any screenshot/export call)

The host enforces a **2000px max dimension per image** and a **per-session multi-image cap**. Violating either ends the session with: `An image ... exceeds the dimension limit for many-image requests (2000px). Start a new session with fewer images.`

This is a recurring, session-killing failure on this repo because typical Figma artifacts (sections, multi-page rows, exploded-view illustrations) routinely exceed 2000px on at least one axis.

### Tools that return images (treat with care)
- `mcp__TalkToFigma__get_screenshot`
- `mcp__TalkToFigma__export_node_as_image`
- `mcp__TalkToFigma__read_my_design` (when it includes rendered previews)

### Mandatory pre-flight before any image-returning call

1. **Get dimensions first.** Call `get_node_info` (or `get_document_info` for ancestors) and read `absoluteBoundingBox.width / height`. Do NOT capture blind.
2. **Reject the node if either dimension > 2000px at scale 1.** Pick a smaller descendant (a single A4 page, a single component) instead of the section/row/whole-canvas.
3. **Compute and pass an explicit `scale`** so that `max(width, height) * scale ≤ 1800` (use 1800 as a safety margin under the 2000 limit). Never rely on the default scale for nodes ≥ ~1500px.
4. **One image per turn by default.** If you need to compare multiple pages, capture them across separate turns or batch metadata-only calls and capture only the single page you actually need to *see*.
5. **Prefer metadata over pixels.** For coordinates, text, fills, hierarchy, naming, list ordering — use `get_node_info`, `get_nodes_info`, `scan_text_nodes`, `scan_nodes_by_types`. These return structured JSON and never trip the image limit.

### Known oversize artifacts in this codebase / linked Figma files
- `생산팀 416 Assembly` section: **5071×2963px** — never screenshot whole; capture a single 592×842 page or use metadata.
- Any horizontal row of A4 pages (5 × 683px ≈ 3,400px wide) — exceeds limit on width.
- Exploded-view illustrations imported from Fusion exports — frequently > 2000px on the long axis; export at `scale ≤ 0.5` if visual confirmation is needed.

### When the user asks "보여줘 / 스크린샷 / 확인해줘"
Do NOT immediately call `get_screenshot` on the parent they named. Resolve the node, check its size, and either:
- capture a **child page** that fits, or
- describe via metadata (text + coordinates from `scan_text_nodes`), or
- export with computed `scale` to stay under 1800px.

Mention in your reply which path you chose and why — this is the trail that prevents the next session from repeating the mistake.

## Setup

1. Run `bun setup` — installs dependencies and writes MCP config for both Cursor (`.cursor/mcp.json`) and Claude Code (`.mcp.json`)
2. `bun socket` in one terminal (WebSocket relay)
3. In Figma: Plugins → Development → Link existing plugin → select `src/cursor_mcp_plugin/manifest.json`
4. Run plugin in Figma, join a channel, then use tools from Cursor or Claude Code

The MCP config written by `bun setup` uses the published package:

```json
{
  "mcpServers": {
    "TalkToFigma": {
      "command": "bunx",
      "args": ["cursor-talk-to-figma-mcp@latest"]
    }
  }
}
```

You can also add it manually for Claude Code via the CLI:

```bash
claude mcp add TalkToFigma -- bunx cursor-talk-to-figma-mcp@latest
```
