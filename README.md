# Auto-Docs Desktop

A multi-agent desktop application that generates factual, cited documentation from a source repository.

## Run

```bash
npm install
npm run build
npm run dev   # or: npx electron dist-electron/main/index.js
```

## Configure

Open Settings and provide an OpenAI-compatible API key and model. For fully local operation, point Base URL to a local LLM (e.g. Ollama at `http://localhost:11434/v1`).

## Features

See `docs/SPEC.md` and `docs/PLAN.md`.

Built with [Cloudroom](https://cloudroom.dev)