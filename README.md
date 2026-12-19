# Flowboard

A compact task board for a small team, backed by a JSON file. The same `src/lib/tasks.ts` data module is used by the board's Server Actions and the authenticated REST API.

## Requirements

- Node.js 20.9 or newer
- npm

## Setup

```sh
npm install
```

Copy `.env.example` to `.env.local`, then set a long random `TASKS_API_TOKEN`. The board itself can be used without that token; the token protects the REST API and is required by the CLI. Start the app with:

```sh
npm run dev
```

Open [http://localhost:3000/board](http://localhost:3000/board). The initial board data is in `data/tasks.json`. If the file is missing, the store starts with an empty board. Set `TASKS_DATA_FILE` to use a different JSON file. The file store is intended for a single persistent Node.js instance with a writable disk; use shared or transactional storage if you scale the app across multiple instances.

## Environment variables

| Variable | Required | Purpose | Default |
| --- | --- | --- | --- |
| `TASKS_API_TOKEN` | For API and CLI | Bearer token accepted by `/api/tasks` | None; API requests are rejected |
| `TASKS_DATA_FILE` | No | JSON file used by the task store | `./data/tasks.json` |
| `TASKS_API_URL` | No | Base URL used by the CLI | `http://localhost:3000` |

## API reference

All endpoints require `Authorization: Bearer <TASKS_API_TOKEN>` and return JSON errors shaped as `{ "error": { "code": "...", "message": "...", "fields": { "title": ["..."] } } }`. The `fields` property appears for validation errors when field-level details are available.

| Method and path | Purpose | Success | Error statuses |
| --- | --- | --- | --- |
| `GET /api/tasks` | List tasks; accepts `status=todo\|doing\|done`, `cursor=<nextCursor>`, and `limit=1..50` (default 20) | `200` with `data` and `pagination` | `401`, `422` |
| `POST /api/tasks` | Create a task with JSON `{ "title": "...", "description": "...", "status": "todo" }`; status defaults to `todo` | `201` with `data` | `401`, `422` |
| `PATCH /api/tasks/[id]` | Update one or more of `title`, `description`, or `status` | `200` with `data` | `401`, `404`, `422` |
| `DELETE /api/tasks/[id]` | Remove a task | `204` with an empty body | `401`, `404`, `422` |

List responses have this shape:

```json
{
  "data": [{ "id": "...", "title": "...", "status": "todo", "createdAt": "...", "updatedAt": "..." }],
  "pagination": { "nextCursor": "...", "hasMore": true, "limit": 20 }
}
```

Pass `pagination.nextCursor` back as `cursor` to read the next page. A null cursor means there are no more results. An example request:

```sh
curl -H "Authorization: Bearer $TASKS_API_TOKEN" http://localhost:3000/api/tasks?status=todo\&limit=20
```

## CLI

The CLI uses `fetch` against the REST API, so it must be pointed at a running app and use the same API token:

```sh
npm run cli -- list
npm run cli -- list doing
npm run cli -- create "Draft the release notes" "Include the open issues"
```

## Caching and revalidation

The board reads tasks through `getCachedTasks`, a Next.js cached function tagged `tasks` with an hourly cache lifetime. Successful Server Actions call `updateTag("tasks")` after writing, so the person who changed a task sees the new board immediately. REST mutations use `revalidateTag("tasks", { expire: 0 })` because route handlers cannot call `updateTag`; this expires the same tagged entry before the board is rendered again. API list reads use the task store directly and always return current data.

## Checks

```sh
npm run lint
npm test
npm run build
```
