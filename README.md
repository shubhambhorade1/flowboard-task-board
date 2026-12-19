# Flowboard

A compact task board for a small team, backed by a JSON file. The same `src/lib/tasks.ts` data module is used by the board's Server Actions and the authenticated REST API.

## What is implemented

- `/board` page rendered as a Server Component, with a streamed Team activity panel (`Suspense`)
- Server Actions with Zod validation: create, rename, move and delete a task
- Optimistic status changes with `useOptimistic`
- Cached task reads tagged `tasks`
- REST API with bearer token auth, filtering and cursor pagination
- CLI script that calls the REST API
- Tests for the data module, schemas and API handlers

## Requirements

- Node.js 20.9 or newer
- npm

## Setup

```sh
npm install
```

Copy `.env.example` to `.env.local`, then set a long random `TASKS_API_TOKEN`. The board itself can be used without that token. The token protects the REST API and is required by the CLI. Start the app with:

```sh
npm run dev
```

Open [http://localhost:3000/board](http://localhost:3000/board). The initial board data is in `data/tasks.json`. If the file is missing, the store starts with an empty board. Set `TASKS_DATA_FILE` to use a different JSON file.

## Environment variables

| Variable | Required | Purpose | Default |
| --- | --- | --- | --- |
| `TASKS_API_TOKEN` | For API and CLI | Bearer token accepted by `/api/tasks` | None; API requests are rejected |
| `TASKS_DATA_FILE` | No | JSON file used by the task store | `./data/tasks.json` |
| `TASKS_API_URL` | No | Base URL used by the CLI | `http://localhost:3000` |

## API reference

All endpoints require `Authorization: Bearer <TASKS_API_TOKEN>` and return JSON errors shaped as `{ "error": { "code": "...", "message": "...", "fields": { "title": ["..."] } } }`. The `fields` property appears for validation errors when field-level details are available.

Error codes: `unauthorized` (401), `invalid_request` (422), `not_found` (404), `internal_error` (500).

| Method and path | Purpose | Success | Error statuses |
| --- | --- | --- | --- |
| `GET /api/tasks` | List tasks; accepts `status=todo\|doing\|done`, `cursor=<nextCursor>`, and `limit=1..50` (default 20; values above 50 are capped at 50) | `200` with `data` and `pagination` | `401`, `422`, `500` |
| `POST /api/tasks` | Create a task with JSON `{ "title": "...", "description": "...", "status": "todo" }`; status defaults to `todo` | `201` with `data` | `401`, `422`, `500` |
| `PATCH /api/tasks/[id]` | Update one or more of `title`, `description`, or `status` | `200` with `data` | `401`, `404`, `422`, `500` |
| `DELETE /api/tasks/[id]` | Remove a task | `204` with an empty body | `401`, `404`, `422`, `500` |

List responses have this shape:

```json
{
  "data": [{ "id": "...", "title": "...", "status": "todo", "createdAt": "...", "updatedAt": "..." }],
  "pagination": { "nextCursor": "...", "hasMore": true, "limit": 20 }
}
```

Pass `pagination.nextCursor` back as `cursor` to read the next page. A null cursor means there are no more results. Example requests:

```sh
curl -H "Authorization: Bearer $TASKS_API_TOKEN" "http://localhost:3000/api/tasks?status=todo&limit=20"

curl -X POST -H "Authorization: Bearer $TASKS_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Write the demo script"}' http://localhost:3000/api/tasks
```

## CLI

The CLI uses `fetch` against the REST API, so the app must be running first. It reads `TASKS_API_TOKEN` and `TASKS_API_URL` from `.env.local` and prints JSON.

```sh
npm run cli -- list
npm run cli -- list doing
npm run cli -- create "Draft the release notes" "Include the open issues"
```

## Caching and revalidation

The board reads tasks through `getCachedTasks`, a Next.js cached function tagged `tasks` with an hourly cache lifetime. Successful Server Actions call `updateTag("tasks")` after writing, so the person who changed a task sees the new board immediately. REST mutations use `revalidateTag("tasks", { expire: 0 })` because route handlers cannot call `updateTag`; this expires the same tagged entry before the board is rendered again. API list reads use the task store directly and always return current data.

## Tests

```sh
npm test
```

Tests cover the task data module (create, read, update, delete, filtering, cursors), the Zod schemas, and the REST API handlers (auth, validation, pagination, patch, delete). Server Actions and the board page are not covered by automated tests.

## Known limitations

- The board and its Server Actions have no login. Only the REST API and the CLI use the bearer token.
- The board is cached for up to an hour. If you edit `data/tasks.json` by hand, the board may not show the change right away. Changes made through the board or the API show immediately.
- The names in the Team activity panel are sample names. Tasks have no assignee field.
- The Team activity panel has a short artificial delay (1.2 seconds) to demonstrate streaming with `Suspense`.
- The file store is intended for a single persistent Node.js instance with a writable disk. Use shared or transactional storage if you scale the app across multiple instances, or deploy to serverless hosting.

## Checks

```sh
npm run lint
npm test
npm run build
```
