# Changelog

All notable changes to this project will be documented in this file.

## [0.0.8] - 2026-09-28

### Fixed
- **Local image rendering**: Relative and workspace images now load correctly in both Preview and Full Render. Paths are resolved relative to the Markdown file and converted via `webview.asWebviewUri`. `localResourceRoots` includes the document directory and all workspace folders.
- **GFM support**: Enabled GitHub Flavored Markdown (`gfm: true`) so task lists, tables, strikethrough, and autolinks render correctly.
- **marked v12 renderer API**: Switched `renderer.code` and added `renderer.image` to the token-based signature for compatibility with marked ≥ 12.
- **Scroll jump on live update**: Scroll position is preserved across debounced HTML updates via a small nonce-protected script + `sessionStorage`.
- **Parse errors**: Markdown parse failures no longer crash the panel; an error message is shown instead.

### Added
- **Dark theme & high-contrast**: Full light / dark / high-contrast styling for the markdown body and syntax highlighting (GitHub Dark palette when VS Code is in dark mode).
- **More languages**: CSS, SCSS, Dockerfile, PowerShell, Ruby, PHP, Swift, Kotlin, INI/TOML, plus additional aliases (`html`, `c`, `docker`, `ps1`, etc.).
- **Image security**: Only relative/local paths are rewritten; remote `https:` and `data:` URLs pass through unchanged. CSP still restricts image sources.

### Changed
- `enableScripts: true` (required for scroll restoration only). Scripts are nonce-protected; no user content is executed.
- Panel `localResourceRoots` are refreshed when switching the tracked Markdown file.
- Document URI is passed through the entire render/update pipeline so images resolve correctly on live edits.

## [0.0.7] - 2024-10-06

### Changed
- Full render viewer now opens in the **active editor column** (`ViewColumn.Active`, `preserveFocus: false`) to render the Markdown *in-place* (replaces the source editor), while lightweight preview stays side-by-side (`ViewColumn.Beside`, `preserveFocus: true`).
- **Removed header + "Open Original" button** entirely from full render. Both modes now use *identical* clean `<div class="markdown-body">` content, simplified CSP (no scripts/nonce), `enableScripts: false`, and shared CSS. Full render panel title remains "Full Render - filename".
- Cleaned up `getWebviewContent()`, removed `getNonce()`, `onDidReceiveMessage`, header-related JS/CSS, and outdated comments. Updated changelog and CSS top comment.

### Fixed
- Critical typo in Highlight.js Java language import (was `'ja5va'` in import path).
- Previous header styling (now fully removed per request to match previewer exactly).

## [0.0.5] - 2024-10-04

### Added
- **Separate Full Render Viewer** (`mdreader.fullRender` command with `$(preview)` icon): dedicated `fullRenderPanel` / `fullRenderedDocUri` state, `enableScripts: true`, in-content sticky `.preview-header` toolbar with "📄 Open Original MD File" button (using `postMessage({command: 'openOriginal'})` + nonce-protected inline script + `onDidReceiveMessage`).
- **Lightweight Preview** (`mdreader.preview`): simplified CSP, `enableScripts: false`, no toolbar or script, focused on `.markdown-body` only.
- Both modes feature:
  - HLJS core + explicit registration for javascript, typescript, python, java, csharp, cpp, go, rust, sql, bash, json, yaml, xml, markdown (+ common aliases).
  - Custom `marked.Renderer.code()` using `hljs.highlight(..., {ignoreIllegals:true})` or `highlightAuto()`.
  - Synchronous `marked.parse()`, 150ms debounced live updates on `onDidChangeTextDocument`/`onDidSaveTextDocument` (now supports both panels).
  - `retainContextWhenHidden: true`, `preserveFocus: true`, GitHub-style rendering via `preview.css` + `highlight.css`.
- Editor title bar icons and context menu entries for **both** commands (navigation@1 for preview, @2 for full render).
- Full-render specific CSS (`.full-render` rules for wider layout, adjusted header margins/padding, mobile media query).
- Updated CSP logic in `getWebviewContent(isFullRender)`, restored `getNonce()`, removed `openOriginal` command registration from preview path (reverted webview/title menu approach for in-content button per user request).
- Enhanced documentation, updated `package.json` (description, activationEvents, commands, menus), `SAMPLE.md` examples.

### Changed
- Preview no longer includes internal toolbar (now exclusive to full render viewer).
- Update scheduling and dispose logic extended to support independent full render panel.
- Panel titles ("MD Reader Preview" vs dynamic "Full Render - filename"), body classes, message handlers isolated to full render.
- Description reflects dual modes.
- Unified rendering style: full render viewer now matches previewer's centered GitHub-style layout (max-width: 980px, consistent padding/margins); removed `.full-render` CSS overrides and body class.
- Changed full render command icon from `$(preview)` to `$(book)` for better distinction in editor title bar.

### Fixed
- Focus preservation, duplicate state handling, CSP for preview (no script-src), timeout clearing for both panels.
- URI selection in openOriginal handler now prefers the correct panel's document (fullRenderedDocUri).
- Dynamic panel title update when reusing full render panel for a different Markdown file.
- Added `preserveFocus: true` when opening original document from toolbar.

## [0.0.4] - 2024 (Initial)

- Basic real-time Markdown preview using `marked` library.
- GitHub-inspired styling in `media/preview.css`.
- Command `mdreader.preview`, side-by-side webview.
- Live updates on document change/save (debounced).

## [Unreleased]
- Potential additions: theme switching (light/dark), more customization, table of contents, Mermaid diagrams, etc.

See the [README](README.md) for usage and screenshots.

---

*MD Reader by Anand Shah*