import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createTaskSchema, updateTaskSchema } from "@/lib/schemas";
import { createTask, getTask, listTasks, removeTask, updateTask } from "@/lib/tasks";

let temporaryDirectory = "";
let previousDataFile: string | undefined;

beforeEach(async () => {
  temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "flowboard-tests-"));
  previousDataFile = process.env.TASKS_DATA_FILE;
  process.env.TASKS_DATA_FILE = path.join(temporaryDirectory, "tasks.json");
});

afterEach(async () => {
  if (previousDataFile === undefined) delete process.env.TASKS_DATA_FILE;
  else process.env.TASKS_DATA_FILE = previousDataFile;
  await rm(temporaryDirectory, { recursive: true, force: true });
});

describe("tasks data module", () => {
  it("creates, reads, updates, and removes a task", async () => {
    const input = createTaskSchema.parse({ title: "Ship the board", status: "todo" });
    const created = await createTask(input);
    expect(await getTask(created.id)).toEqual(created);
    expect(await listTasks()).toEqual([created]);

    const updated = await updateTask(created.id, updateTaskSchema.parse({ title: "Board shipped", status: "done" }));
    expect(updated?.title).toBe("Board shipped");
    expect(updated?.status).toBe("done");
    expect(await updateTask("missing", { status: "doing" })).toBeNull();
    expect(await removeTask(created.id)).toBe(true);
    expect(await removeTask(created.id)).toBe(false);
    expect(await getTask(created.id)).toBeNull();
  });

  it("filters and paginates with stable cursors", async () => {
    const first = await createTask(createTaskSchema.parse({ title: "First", status: "todo" }));
    await createTask(createTaskSchema.parse({ title: "Second", status: "doing" }));
    const third = await createTask(createTaskSchema.parse({ title: "Third", status: "todo" }));

    const todoPage = await listTasks({ status: "todo", limit: 1 });
    expect(todoPage.items).toHaveLength(1);
    expect(todoPage.hasMore).toBe(true);
    const nextPage = await listTasks({ status: "todo", limit: 1, cursor: todoPage.nextCursor ?? undefined });
    expect(nextPage.items).toHaveLength(1);
    expect(new Set([todoPage.items[0].id, nextPage.items[0].id])).toEqual(new Set([first.id, third.id]));
    expect(nextPage.hasMore).toBe(false);
  });

  it("rejects malformed cursors", async () => {
    await expect(listTasks({ cursor: "bad-cursor" })).rejects.toThrow("cursor is invalid");
  });
});
