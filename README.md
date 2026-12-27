# Custodian

Desktop app to index, search and organize local files with AI assistance.

Custodian is a personal project built with **Go** and **Wails**, with a **React + TypeScript** frontend. It runs locally, scans folders you choose, and helps you find and reorganize files without uploading your folder structure to a web service.

## What it does

- **Index folders** — scan a local folder and build a searchable index of its files.
- **Search** — find files by name and content-related metadata from the desktop UI.
- **Organize with AI assistance** — generate an organization summary and move or copy files into a destination folder, using a DeepSeek API key configured in the app settings.
- **Local settings** — preferences and the API key are managed from the Settings screen and persisted locally.

## Tech stack

| Layer | Technology |
| --- | --- |
| Desktop shell | [Wails v2](https://wails.io/) |
| Backend | Go 1.24 |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Tests | Go tests, Vitest, Testing Library |

## Architecture

```text
.
├── main.go                  # Wails entry point and IPC bindings
├── app.go                   # App lifecycle, settings and feature wiring
├── backend/
│   ├── custodian/           # Indexing, search, parsing and organizer logic
│   └── settings/            # Local settings persistence
├── frontend/                # React + TypeScript UI, embedded into the binary
└── tests/                   # Additional test assets
```

The Go backend exposes its features to the frontend through Wails bindings. The frontend is built with Vite and embedded into the desktop binary, so the final app ships as a single executable.

## Getting started

### Prerequisites

- Go 1.24+
- Node.js and npm
- [Wails CLI v2](https://wails.io/docs/gettingstarted/installation)

### Run in development mode

```bash
wails dev
```

### Build the desktop app

```bash
wails build
```

### Run the tests

```bash
go test ./...
cd frontend && npm install && npm test
```

## Configuration

Open the **Settings** screen in the app and add your DeepSeek API key to enable the AI-assisted organization features. The key is stored locally by the app; never commit it to the repository.

## Status

Personal project under active development. Interfaces and file-organization rules may change as the app evolves.
