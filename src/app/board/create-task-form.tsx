"use client";

import { useActionState } from "react";
import { createTaskAction } from "@/app/board/actions";
import { initialTaskActionState } from "@/lib/schemas";

export function CreateTaskForm() {
  const [state, formAction, pending] = useActionState(createTaskAction, initialTaskActionState);
  const titleError = state.fieldErrors?.title?.[0];
  const descriptionError = state.fieldErrors?.description?.[0];

  return (
    <form action={formAction} className="create-task-form">
      <span className="create-icon" aria-hidden="true">＋</span>
      <label className="sr-only" htmlFor="new-task-title">New task title</label>
      <input
        id="new-task-title"
        name="title"
        type="text"
        placeholder="Add a task to the board…"
        maxLength={120}
        aria-invalid={Boolean(titleError)}
        aria-describedby={titleError ? "new-task-title-error" : undefined}
      />
      <label className="sr-only" htmlFor="new-task-description">Task details (optional)</label>
      <input
        className="create-description"
        id="new-task-description"
        name="description"
        type="text"
        placeholder="Add a note…"
        maxLength={500}
        aria-invalid={Boolean(descriptionError)}
        aria-describedby={descriptionError ? "new-task-description-error" : undefined}
      />
      <input type="hidden" name="status" value="todo" />
      <button className="create-button" type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add task"}<span aria-hidden="true">↗</span>
      </button>
      {(titleError || descriptionError || state.message) && (
        <div className="create-feedback" role={state.status === "error" ? "alert" : "status"}>
          {titleError && <span id="new-task-title-error">{titleError}</span>}
          {descriptionError && <span id="new-task-description-error">{descriptionError}</span>}
          {!titleError && !descriptionError && state.message}
        </div>
      )}
    </form>
  );
}
