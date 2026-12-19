import { revalidateTag } from "next/cache";
import { taskIdSchema, updateTaskSchema } from "@/lib/schemas";
import { apiError, isAuthorized, readJson, zodFieldErrors } from "@/lib/api";
import { removeTask, updateTask } from "@/lib/tasks";

type RouteContext = { params: Promise<{ id: string }> };

async function validatedId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  const parsed = taskIdSchema.safeParse(id);
  return parsed.success ? parsed.data : null;
}

export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  if (!isAuthorized(request)) return apiError(401, "unauthorized", "A valid bearer token is required.");
  const id = await validatedId(context);
  if (!id) return apiError(422, "invalid_request", "The task ID is invalid.", { id: ["Provide a valid task ID."] });

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return apiError(422, "invalid_request", "The request body must be valid JSON.");
  }

  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(422, "invalid_request", "The update data is invalid.", zodFieldErrors(parsed.error));
  }

  try {
    const task = await updateTask(id, parsed.data);
    if (!task) return apiError(404, "not_found", "Task not found.");
    revalidateTag("tasks", { expire: 0 });
    return Response.json({ data: task }, { status: 200 });
  } catch {
    return apiError(500, "internal_error", "The task could not be updated.");
  }
}

export async function DELETE(request: Request, context: RouteContext): Promise<Response> {
  if (!isAuthorized(request)) return apiError(401, "unauthorized", "A valid bearer token is required.");
  const id = await validatedId(context);
  if (!id) return apiError(422, "invalid_request", "The task ID is invalid.", { id: ["Provide a valid task ID."] });

  try {
    const removed = await removeTask(id);
    if (!removed) return apiError(404, "not_found", "Task not found.");
    revalidateTag("tasks", { expire: 0 });
    return new Response(null, { status: 204 });
  } catch {
    return apiError(500, "internal_error", "The task could not be deleted.");
  }
}
