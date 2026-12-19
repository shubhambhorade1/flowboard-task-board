import type { ZodError } from "zod";

export type ApiErrorCode = "unauthorized" | "invalid_request" | "not_found" | "internal_error";

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  fields?: Record<string, string[]>,
): Response {
  return Response.json(
    { error: { code, message, ...(fields && Object.keys(fields).length > 0 ? { fields } : {}) } },
    { status },
  );
}

export function isAuthorized(request: Request): boolean {
  const expectedToken = process.env.TASKS_API_TOKEN;
  if (!expectedToken) return false;
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return false;
  return authorization.slice("Bearer ".length) === expectedToken;
}

export function zodFieldErrors(error: ZodError): Record<string, string[]> {
  return error.issues.reduce<Record<string, string[]>>((fields, issue) => {
    const field = issue.path[0];
    const key = typeof field === "string" || typeof field === "number" ? String(field) : "_root";
    fields[key] = [...(fields[key] ?? []), issue.message];
    return fields;
  }, {});
}

export async function readJson(request: Request): Promise<unknown> {
  return request.json();
}
