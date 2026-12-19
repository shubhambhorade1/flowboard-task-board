import { describe, expect, it } from "vitest";
import { createTaskSchema, taskStatusSchema, updateTaskSchema } from "@/lib/schemas";

describe("task schemas", () => {
  it("trims new task text and defaults its status", () => {
    expect(createTaskSchema.parse({ title: "  Write a plan  " })).toEqual({
      title: "Write a plan",
      description: undefined,
      status: "todo",
    });
  });

  it("reports empty and overlong titles", () => {
    expect(createTaskSchema.safeParse({ title: "   " }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: "x".repeat(121) }).success).toBe(false);
  });

  it("accepts partial updates but rejects an empty update", () => {
    expect(updateTaskSchema.parse({ status: "doing" })).toEqual({ status: "doing" });
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
    expect(updateTaskSchema.safeParse({ status: "blocked" }).success).toBe(false);
  });

  it("limits descriptions and accepts only the board statuses", () => {
    expect(createTaskSchema.safeParse({ title: "Task", description: "x".repeat(501) }).success).toBe(false);
    expect(taskStatusSchema.safeParse("done").success).toBe(true);
    expect(taskStatusSchema.safeParse("blocked").success).toBe(false);
  });
});
