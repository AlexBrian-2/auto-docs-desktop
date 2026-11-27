# Auto-Docs — Verification Report

All checks run on the built Electron app (dark theme, shadcn/ui + Tailwind).

## Automated checks
- `npm run typecheck` — passed (0 errors).
- `npm run build` — passed (main + preload + renderer).
- App launch under Xvfb (`--no-sandbox`) — no crash; window renders.

## End-to-end feature verification (screenshots in `docs/screenshots/`)
1. **Dashboard** (`01-dashboard.png`) — project listing, empty state, new project CTA.
2. **New Project** (`02-new-project.png`) — local/git/files source selection, validation.
3. **Settings** (`03-settings.png`) — API key, base URL (local LLM), model, embedding model, temperature; persisted.
4. **Project view — Documents** (`04-project-docs.png`) — created project, ingested 2 files / 3 symbols, generated README/Architecture/API/Runbook, doc editor with Save + export buttons (md/html/docx/pdf/llms.txt).
5. **Coverage** (`05-coverage.png`) — exported-symbol coverage matrix + uncovered list + Git tag action.
6. **Review queue** (`06-review.png`) — human-in-the-loop approve/reject.
7. **Files** (`07-files.png`) — ingested file list with language detection.

## Pipeline verified
- Ingestion: walked directory, filtered noise, detected TypeScript, scrubbed secrets.
- AST parsing: extracted `add` (function) and `Calculator` (class) with export flags.
- RAG: chunked + embedded (mock OpenAI-compatible endpoint) + cosine retrieval.
- Multi-agent generation: code-understanding → writer (per type) → fact-checker; intelligent template suppression (API section only when exports exist).
- Exports: Markdown/HTML/DOCX/PDF/llms.txt produced (PDF validated as `%PDF-`).
- Local LLM path: configurable base URL exercised via mock endpoint.

## Notes
- Native `better-sqlite3` removed in favor of a pure-JS JSON store for cross-platform install (no Visual Studio required on Windows).
- Dark theme is the default (`<html class="dark">`).