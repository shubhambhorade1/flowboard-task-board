export {};

const baseUrl = (process.env.TASKS_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const token = process.env.TASKS_API_TOKEN;
const [command = "list", ...args] = process.argv.slice(2);

type ApiResponse = {
  data?: unknown;
  pagination?: { nextCursor: string | null; hasMore: boolean };
  error?: { message?: string };
};

async function request(path: string, init: RequestInit = {}): Promise<ApiResponse> {
  if (!token) throw new Error("Set TASKS_API_TOKEN before running the CLI.");
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (response.status === 204) return {};
  const body = (await response.json()) as ApiResponse;
  if (!response.ok) throw new Error(body.error?.message ?? `API request failed (${response.status}).`);
  return body;
}

async function listTasks(status?: string): Promise<void> {
  const tasks: unknown[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: "50" });
    if (status) query.set("status", status);
    if (cursor) query.set("cursor", cursor);
    const result = await request(`/api/tasks?${query.toString()}`);
    if (Array.isArray(result.data)) tasks.push(...result.data);
    cursor = result.pagination?.nextCursor ?? null;
  } while (cursor);
  process.stdout.write(`${JSON.stringify(tasks, null, 2)}\n`);
}

async function createTask(title: string | undefined, description?: string): Promise<void> {
  if (!title?.trim()) throw new Error('Usage: npm run cli -- create "Task title" [description]');
  const result = await request("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ title, ...(description ? { description } : {}) }),
  });
  process.stdout.write(`${JSON.stringify(result.data, null, 2)}\n`);
}

try {
  if (command === "list") {
    await listTasks(args[0]);
  } else if (command === "create") {
    await createTask(args[0], args[1]);
  } else {
    throw new Error('Unknown command. Use "list [todo|doing|done]" or "create <title> [description]".');
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : "An unexpected error occurred."}\n`);
  process.exitCode = 1;
}
