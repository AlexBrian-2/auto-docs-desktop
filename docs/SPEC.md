# Auto-Docs Desktop — Full Specification

## 1. Core Architecture & Minimum User Input
- Tier 1 input: repository URL, local directory, or file upload. No other required input.
- Language auto-detection selects parser per file extension.
- Tier 2/3 optional: project metadata, intended audience (developers/end-users/operators), existing design docs, style guide/tone.
- Entry-point confirmation: user can mark directories as public API vs. internal (stored in project meta).
- Desktop-first: Electron app; all data stored locally in SQLite under userData.

## 2. Ingestion & Codebase Analysis
- Multi-format ingestion: source code, YAML/JSON configs, DB schemas, OpenAPI/GraphQL, Terraform/Docker.
- Noise filtering excludes vendored deps, test fixtures, build artifacts, binaries, files >512KB.
- Static analysis: AST extraction (JS/TS via Babel; Python heuristic; extensible), control-flow/dependency inferred by LLM over chunks.
- Dependency ecosystem: package manifests ingested and summarized by LLM.
- Semantic understanding: LLM infers business logic, edge cases, non-obvious relationships.
- Secret scrubbing before any text reaches LLM or vector store.

## 3. LLM Engine & Generation Pipeline
- RAG: code chunks embedded into local SQLite vector store; semantic search grounds generation.
- Embeddings: OpenAI-compatible endpoint or hashed bag-of-words fallback.
- Multi-agent orchestration: code-understanding, writer (per doc type), fact-checker.
- Prompt hierarchy: system instructions (audience/tone) + task templates + chain-of-thought.
- Multi-pass: first pass generates docs; second validation pass checks terminology, cross-refs, AST alignment.

## 4. Document Types & Templates
- Code-level: docstrings, API endpoints, parameter tables with constraints, return specs.
- Project-level: README, architecture overview, dependency maps, how-to guides.
- Operational/compliance: deployment guides, runbooks from error handling, security docs (auth flows, data handling).
- Visual: Mermaid diagrams for data flows, class hierarchies, sequence architectures.
- Intelligent templates: sections suppressed when not applicable (e.g., no API reference if no exports).

## 5. Quality Assurance & Validation
- Factual consistency: every param name, return type, exception cross-referenced vs. AST ground truth via fact-checker agent.
- Citation anchoring: claims include (file:line) citations.
- Completeness auditing: coverage matrix of public symbols vs. documented; orphaned pages tracked.
- Human-in-the-loop: low-confidence sections routed to review queue with approve/reject/edit.

## 6. Security, Desktop Ops & Output
- Local privacy: configurable base URL supports local LLMs (Ollama/LM Studio); proprietary code need not leave machine.
- Secret detection & scrubbing: regex-based redaction of keys, tokens, emails, internal URLs.
- Multi-format export: Markdown, HTML, PDF, DOCX, llms.txt.
- Version control sync: Git tag documentation versions alongside code releases.