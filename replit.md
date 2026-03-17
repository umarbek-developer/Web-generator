# Workspace

## Overview

AI-powered website generator. Users upload any file (PDF, text, CSV, image, etc.) and AI analyzes the content to generate a complete structured website with live editing controls.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (gpt-5.2)
- **Frontend**: React + Vite + Tailwind CSS

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── site-generator/     # React + Vite frontend (AI Website Generator)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   ├── integrations-openai-ai-server/  # OpenAI server-side SDK
│   └── integrations-openai-ai-react/   # OpenAI React hooks
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Key Features

- File upload (drag & drop) - accepts PDF, text, CSV, JSON, images
- AI analysis via GPT-5.2 with SSE streaming
- Generated website with sections: hero, about, features, contact, gallery, testimonials, faq, footer
- Live preview editor with controls: color, font, layout, dark mode
- Section visibility toggles and drag-to-reorder
- Per-section AI regeneration
- AI chat assistant for refinement
- Sites saved to PostgreSQL, full CRUD

## Database Schema

- `sites` - generated websites with sections (JSONB) and controls (JSONB)
- `conversations` - AI chat conversations
- `messages` - AI chat messages

## API Routes

- `GET/POST /api/sites` - list and create sites
- `GET/PUT/DELETE /api/sites/:id` - manage individual sites
- `POST /api/sites/analyze` - SSE: AI analyzes uploaded file and generates website structure
- `POST /api/sites/:id/regenerate` - SSE: regenerate a section with AI
- `GET/POST /api/openai/conversations` - manage conversations
- `POST /api/openai/conversations/:id/messages` - SSE: chat with AI about a site

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all lib packages as project references.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes in `src/routes/` use `@workspace/api-zod` for validation, `@workspace/db` for persistence, and `@workspace/integrations-openai-ai-server` for AI.

### `artifacts/site-generator` (`@workspace/site-generator`)

React + Vite frontend at `/`. Key pages: Home (upload), Editor (site editor), SitesList.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM. Run `pnpm --filter @workspace/db run push` for migrations.

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec + Orval config. Run `pnpm --filter @workspace/api-spec run codegen` after spec changes.

### `lib/integrations-openai-ai-server` (`@workspace/integrations-openai-ai-server`)

Server-side OpenAI SDK client. Uses `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY` env vars.
