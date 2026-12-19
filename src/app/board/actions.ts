"use server";

import { updateTag } from "next/cache";
import {
  createTaskSchema,
  initialTaskActionState,
  taskIdSchema,
  updateTaskSchema,
  type TaskActionState,
} from "@/lib/schemas";
import { createTask, removeTask, updateTask } from "@/lib/tasks";

function formString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === "string" ? value : undefined;
}

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return issues.reduce<NonNullable<TaskActionState["fieldErrors"]>>((errors, issue) => {
    const field = issue.path[0];
    if (field === "title" || field === "description" || field === "status" || field === "id") {
      errors[field] = [...(errors[field] ?? []), issue.message];
    }
    return errors;
  }, {});
}

function failure(message: string, errors?: TaskActionState["fieldErrors"]): TaskActionState {
  return { status: "error", message, ...(errors ? { fieldErrors: errors } : {}) };
}

export async function createTaskAction(
  _previousState: TaskActionState = initialTaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  void _previousState;
  const parsed = createTaskSchema.safeParse({
    title: formString(formData, "title"),
    description: formString(formData, "description"),
    status: formString(formData, "status") || "todo",
  });

  if (!parsed.success) {
    return failure("Check the highlighted fields and try again.", fieldErrors(parsed.error.issues));
  }

  try {
    await createTask(parsed.data);
    updateTag("tasks");
    return { status: "success", message: "Task added to the board." };
  } catch {
    return failure("The task could not be saved. Try again.");
  }
}

export async function renameTaskAction(
  _previousState: TaskActionState = initialTaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  void _previousState;
  const id = taskIdSchema.safeParse(formString(formData, "id"));
  const title = createTaskSchema.shape.title.safeParse(formString(formData, "title"));
  if (!id.success || !title.success) {
    const issues = [
      ...(!id.success ? id.error.issues : []),
      ...(!title.success ? title.error.issues : []),
    ];
    return failure("Check the highlighted fields and try again.", fieldErrors(issues));
  }

  try {
    const task = await updateTask(id.data, { title: title.data });
    if (!task) return failure("That task no longer exists.");
    updateTag("tasks");
    return { status: "success", message: "Task renamed." };
  } catch {
    return failure("The task could not be renamed. Try again.");
  }
}

export async function moveTaskAction(
  _previousState: TaskActionState = initialTaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  void _previousState;
  const id = taskIdSchema.safeParse(formString(formData, "id"));
  const update = updateTaskSchema.safeParse({ status: formString(formData, "status") });
  if (!id.success || !update.success) {
    const issues = [
      ...(!id.success ? id.error.issues : []),
      ...(!update.success ? update.error.issues : []),
    ];
    return failure("Choose a valid status and try again.", fieldErrors(issues));
  }

  try {
    const task = await updateTask(id.data, update.data);
    if (!task) return failure("That task no longer exists.");
    updateTag("tasks");
    return { status: "success", message: "Task moved." };
  } catch {
    return failure("The task could not be moved. Try again.");
  }
}

export async function deleteTaskAction(
  _previousState: TaskActionState = initialTaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  void _previousState;
  const id = taskIdSchema.safeParse(formString(formData, "id"));
  if (!id.success) {
    return failure("A valid task ID is required.", fieldErrors(id.error.issues));
  }

  try {
    const removed = await removeTask(id.data);
    if (!removed) return failure("That task no longer exists.");
    updateTag("tasks");
    return { status: "success", message: "Task deleted." };
  } catch {
    return failure("The task could not be deleted. Try again.");
  }
}
