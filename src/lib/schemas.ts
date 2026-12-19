import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "doing", "done"]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  status: taskStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Task = z.infer<typeof taskSchema>;

export const taskIdSchema = z.string().trim().min(1, "Task ID is required.").max(120);

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Add a task title.").max(120, "Use 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(500, "Use 500 characters or fewer.")
    .optional()
    .transform((value) => value || undefined),
  status: taskStatusSchema.default("todo"),
}).strict();
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Add a task title.").max(120, "Use 120 characters or fewer."),
    description: z
      .string()
      .trim()
      .max(500, "Use 500 characters or fewer.")
      .transform((value) => value || undefined),
    status: taskStatusSchema,
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  });
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export type TaskActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<"title" | "description" | "status" | "id", string[]>>;
};

export const initialTaskActionState: TaskActionState = { status: "idle" };
