# Auto-Docs Desktop — Implementation Plan

## Phase 0 — Foundations (done)
- Electron + React + TS scaffold (electron-vite)
- SQLite (better-sqlite3) local store
- Settings (API key, base URL, model) via electron-store-equivalent table

## Phase 1 — Ingestion (done)
- Directory walker with noise filtering (node_modules, .git, dist, tests, binaries)
- Language auto-detection by extension
- Secret scrubbing (API keys, tokens, emails, internal URLs) before storage
- Git clone for URL source; file upload source

## Phase 2 — Analysis (done)
- JS/TS AST parsing via Babel (functions, classes, interfaces, types, exports)
- Python heuristic parsing
- Dependency ecosystem: package manifests ingested as files and surfaced to LLM
- Chunking + local vector store (SQLite + cosine similarity) with OpenAI or hashed fallback embeddings

## Phase 3 — Generation (done)
- Multi-agent pipeline: code-understanding, writer, fact-checker
- RAG retrieval per doc type
- Iterative prompts with audience/tone system instructions
- Multi-pass generation + validation
- Intelligent template suppression (API section only if exported symbols exist)

## Phase 4 — Document types (done)
- README, Architecture (with Mermaid), API Reference, Runbook, Security
- Inline code-level detail derived from AST symbols

## Phase 5 — QA (done)
- Fact-checker agent cross-references documented symbols against AST ground truth
- Citation anchoring requested in prompts (file:line)
- Coverage matrix (exported symbols vs. generated docs)
- Human-in-the-loop review queue for low-confidence / flagged sections

## Phase 6 — Delivery (done)
- Export: Markdown, HTML, DOCX, PDF, llms.txt
- Git tag sync for doc versions
- Local LLM support via configurable base URL (Ollama/LM Studio compatible)

## Future
- Additional language parsers (Go, Rust, Java, C#) via tree-sitter
- Bi-directional Git sync and SemVer tagging automation
- Orphaned page detection
- Confidence scoring improvements
- Desktop packaging (electron-builder) for Windows/macOS/Linux