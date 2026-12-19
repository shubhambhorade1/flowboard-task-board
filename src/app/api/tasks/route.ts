import { revalidateTag } from "next/cache";
import { createTaskSchema, taskStatusSchema } from "@/lib/schemas";
import { apiError, isAuthorized, readJson, zodFieldErrors } from "@/lib/api";
import { createTask, decodeTaskCursor, InvalidTaskCursorError, listTasks, encodeTaskCursor } from "@/lib/tasks";

export async function GET(request: Request): Promise<Response> {
  if (!isAuthorized(request)) return apiError(401, "unauthorized", "A valid bearer token is required.");

  const url = new URL(request.url);
  const rawStatus = url.searchParams.get("status");
  const rawLimit = url.searchParams.get("limit");
  const cursor = url.searchParams.get("cursor");
  const status = rawStatus === null ? undefined : taskStatusSchema.safeParse(rawStatus);
  if (status && !status.success) {
    return apiError(422, "invalid_request", "The status filter is invalid.", { status: ["Use todo, doing, or done."] });
  }

  const parsedLimit = rawLimit === null ? 20 : Number(rawLimit);
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
    return apiError(422, "invalid_request", "The limit must be a positive integer.", { limit: ["Use a positive integer."] });
  }
  const limit = Math.min(parsedLimit, 50);

  if (cursor !== null) {
    try {
      if (!cursor) throw new InvalidTaskCursorError();
      decodeTaskCursor(cursor);
    } catch {
      return apiError(422, "invalid_request", "The cursor is invalid.", { cursor: ["Provide a cursor returned by the API."] });
    }
  }

  try {
    const page = await listTasks({
      ...(status?.success ? { status: status.data } : {}),
      ...(cursor !== null ? { cursor } : {}),
      limit: limit + 1,
    });
    const items = page.items.slice(0, limit);
    const hasMore = page.items.length > limit || page.hasMore;
    const lastItem = items.at(-1);
    return Response.json({
      data: items,
      pagination: {
        nextCursor: hasMore && lastItem ? encodeTaskCursor(lastItem) : null,
        hasMore,
        limit,
      },
    });
  } catch {
    return apiError(500, "internal_error", "Tasks could not be loaded.");
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isAuthorized(request)) return apiError(401, "unauthorized", "A valid bearer token is required.");

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return apiError(422, "invalid_request", "The request body must be valid JSON.");
  }

  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(422, "invalid_request", "The task data is invalid.", zodFieldErrors(parsed.error));
  }

  try {
    const task = await createTask(parsed.data);
    revalidateTag("tasks", { expire: 0 });
    return Response.json({ data: task }, { status: 201 });
  } catch {
    return apiError(500, "internal_error", "The task could not be created.");
  }
}
