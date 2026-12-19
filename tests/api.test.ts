import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
}));

import { DELETE, PATCH } from "@/app/api/tasks/[id]/route";
import { GET, POST } from "@/app/api/tasks/route";

const token = "test-token";
let temporaryDirectory = "";
let previousDataFile: string | undefined;

function request(url: string, init: RequestInit = {}) {
  return new Request(url, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  });
}

function routeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(async () => {
  temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "flowboard-api-tests-"));
  previousDataFile = process.env.TASKS_DATA_FILE;
  process.env.TASKS_DATA_FILE = path.join(temporaryDirectory, "tasks.json");
  process.env.TASKS_API_TOKEN = token;
});

afterEach(async () => {
  if (previousDataFile === undefined) delete process.env.TASKS_DATA_FILE;
  else process.env.TASKS_DATA_FILE = previousDataFile;
  delete process.env.TASKS_API_TOKEN;
  await rm(temporaryDirectory, { recursive: true, force: true });
});

describe("task API handlers", () => {
  it("requires a bearer token", async () => {
    const response = await GET(new Request("http://localhost/api/tasks"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: { code: "unauthorized", message: "A valid bearer token is required." },
    });
  });

  it("creates tasks, validates input, and paginates filtered results", async () => {
    const invalid = await POST(request("http://localhost/api/tasks", { method: "POST", body: "{}" }));
    expect(invalid.status).toBe(422);
    expect((await invalid.json()).error.fields.title).toBeDefined();

    for (const title of ["One", "Two", "Three"]) {
      const response = await POST(request("http://localhost/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title, status: "todo" }),
      }));
      expect(response.status).toBe(201);
    }
    await POST(request("http://localhost/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title: "Doing", status: "doing" }),
    }));

    const firstPage = await GET(request("http://localhost/api/tasks?status=todo&limit=2"));
    const firstBody = await firstPage.json();
    expect(firstPage.status).toBe(200);
    expect(firstBody.data).toHaveLength(2);
    expect(firstBody.pagination.hasMore).toBe(true);

    const secondPage = await GET(request(`http://localhost/api/tasks?status=todo&limit=2&cursor=${encodeURIComponent(firstBody.pagination.nextCursor)}`));
    const secondBody = await secondPage.json();
    expect(secondBody.data).toHaveLength(1);
    expect(secondBody.pagination.hasMore).toBe(false);

    const invalidFilter = await GET(request("http://localhost/api/tasks?status=blocked"));
    expect(invalidFilter.status).toBe(422);
  });

  it("patches, reports missing records, and deletes tasks", async () => {
    const createdResponse = await POST(request("http://localhost/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title: "Move me" }),
    }));
    const { data: task } = await createdResponse.json();

    const patched = await PATCH(request(`http://localhost/api/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "doing", title: "In progress" }),
    }), routeContext(task.id));
    expect(patched.status).toBe(200);
    expect((await patched.json()).data.status).toBe("doing");

    const missing = await PATCH(request("http://localhost/api/tasks/missing", {
      method: "PATCH",
      body: JSON.stringify({ title: "No task" }),
    }), routeContext("missing"));
    expect(missing.status).toBe(404);

    const deleted = await DELETE(request(`http://localhost/api/tasks/${task.id}`, { method: "DELETE" }), routeContext(task.id));
    expect(deleted.status).toBe(204);
    expect(await deleted.text()).toBe("");
  });
});
