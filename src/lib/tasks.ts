import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  type CreateTaskInput,
  type Task,
  type TaskStatus,
  type UpdateTaskInput,
  taskSchema,
} from "@/lib/schemas";

export type TaskListOptions = {
  status?: TaskStatus;
  limit?: number;
  cursor?: string;
};

export type TaskPage = {
  items: Task[];
  nextCursor: string | null;
  hasMore: boolean;
};

type CursorValue = { createdAt: string; id: string };

export class InvalidTaskCursorError extends Error {
  constructor() {
    super("The cursor is invalid.");
    this.name = "InvalidTaskCursorError";
  }
}

let writeQueue: Promise<void> = Promise.resolve();

function dataFilePath(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.TASKS_DATA_FILE ?? path.join(process.cwd(), "data", "tasks.json"));
}

async function readAllTasks(): Promise<Task[]> {
  const filePath = dataFilePath();
  try {
    const contents = await readFile(/*turbopackIgnore: true*/ filePath, "utf8");
    const parsed: unknown = JSON.parse(contents);
    if (!Array.isArray(parsed)) throw new Error("The task data file must contain an array.");
    return parsed.map((value) => taskSchema.parse(value));
  } catch (error) {
    if (isFileMissing(error)) return [];
    throw error;
  }
}

function isFileMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

async function writeAllTasks(tasks: Task[]): Promise<void> {
  const filePath = dataFilePath();
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp-${process.pid}-${randomUUID()}`;
  await writeFile(temporaryPath, `${JSON.stringify(tasks, null, 2)}\n`, "utf8");
  await rename(temporaryPath, filePath);
}

async function withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const previous = writeQueue;
  let release = (): void => undefined;
  writeQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    return await operation();
  } finally {
    release();
  }
}

function compareTasks(left: Task, right: Task): number {
  return right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id);
}

export function encodeTaskCursor(task: Pick<Task, "id" | "createdAt">): string {
  return Buffer.from(JSON.stringify({ id: task.id, createdAt: task.createdAt }), "utf8").toString("base64url");
}

export function decodeTaskCursor(cursor: string): CursorValue {
  try {
    const value: unknown = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (
      typeof value !== "object" ||
      value === null ||
      !("id" in value) ||
      typeof value.id !== "string" ||
      !("createdAt" in value) ||
      typeof value.createdAt !== "string" ||
      Number.isNaN(Date.parse(value.createdAt))
    ) {
      throw new Error("Malformed cursor value");
    }
    return { id: value.id, createdAt: value.createdAt };
  } catch {
    throw new InvalidTaskCursorError();
  }
}

export async function listTasks(): Promise<Task[]>;
export async function listTasks(options: TaskListOptions): Promise<TaskPage>;
export async function listTasks(options?: TaskListOptions): Promise<Task[] | TaskPage> {
  const allTasks = (await readAllTasks()).sort(compareTasks);
  if (!options) return allTasks;

  const pageLimit = Math.max(1, Math.min(51, Math.trunc(options.limit ?? 20)));
  let matching = options.status
    ? allTasks.filter((task) => task.status === options.status)
    : allTasks;

  if (options.cursor) {
    const cursor = decodeTaskCursor(options.cursor);
    matching = matching.filter(
      (task) =>
        task.createdAt < cursor.createdAt ||
        (task.createdAt === cursor.createdAt && task.id < cursor.id),
    );
  }

  const items = matching.slice(0, pageLimit);
  const hasMore = matching.length > pageLimit;
  const lastItem = items.at(-1);
  return {
    items,
    nextCursor: hasMore && lastItem ? encodeTaskCursor(lastItem) : null,
    hasMore,
  };
}

export async function getTask(id: string): Promise<Task | null> {
  const tasks = await readAllTasks();
  return tasks.find((task) => task.id === id) ?? null;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  return withWriteLock(async () => {
    const now = new Date().toISOString();
    const task: Task = {
      id: randomUUID(),
      title: input.title,
      ...(input.description ? { description: input.description } : {}),
      status: input.status,
      createdAt: now,
      updatedAt: now,
    };
    const tasks = await readAllTasks();
    await writeAllTasks([task, ...tasks]);
    return task;
  });
}

export async function updateTask(id: string, input: UpdateTaskInput): Promise<Task | null> {
  return withWriteLock(async () => {
    const tasks = await readAllTasks();
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) return null;

    const updated: Task = {
      ...tasks[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    const nextTasks = [...tasks];
    nextTasks[index] = updated;
    await writeAllTasks(nextTasks);
    return updated;
  });
}

export async function removeTask(id: string): Promise<boolean> {
  return withWriteLock(async () => {
    const tasks = await readAllTasks();
    const remaining = tasks.filter((task) => task.id !== id);
    if (remaining.length === tasks.length) return false;
    await writeAllTasks(remaining);
    return true;
  });
}
