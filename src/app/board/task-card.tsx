"use client";

import { useActionState, useOptimistic } from "react";
import {
  deleteTaskAction,
  moveTaskAction,
  renameTaskAction,
} from "@/app/board/actions";
import {
  initialTaskActionState,
  taskStatusSchema,
  type Task,
  type TaskStatus,
} from "@/lib/schemas";

const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  doing: "Doing",
  done: "Done",
};

type Props = { task: Task };

export function TaskCard({ task }: Props) {
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(task.status);
  const [moveState, moveAction, moving] = useActionState(moveTaskAction, initialTaskActionState);
  const [renameState, renameAction, renaming] = useActionState(renameTaskAction, initialTaskActionState);
  const [deleteState, deleteAction, deleting] = useActionState(deleteTaskAction, initialTaskActionState);

  function submitMove(formData: FormData) {
    const nextStatus = taskStatusSchema.safeParse(formData.get("status"));
    if (nextStatus.success) setOptimisticStatus(nextStatus.data);
    moveAction(formData);
  }

  const updatedDate = new Date(task.updatedAt).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
  });

  return (
    <article className={`task-card${optimisticStatus === "done" ? " task-card-done" : ""}`}>
      <div className="task-card-topline">
        <span className={`task-label label-${optimisticStatus}`}>{statusLabels[optimisticStatus]}</span>
        <span className="task-date">{updatedDate}</span>
      </div>
      <h3 className="task-title">{task.title}</h3>
      {task.description && <p className="task-description">{task.description}</p>}

      <div className="task-card-actions">
        <form action={submitMove} className="move-form" aria-label={`Move ${task.title}`}>
          <input type="hidden" name="id" value={task.id} />
          <label className="sr-only" htmlFor={`status-${task.id}`}>Move task status</label>
          <select
            id={`status-${task.id}`}
            name="status"
            value={optimisticStatus}
            disabled={moving}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            aria-label={`Move ${task.title} from ${statusLabels[optimisticStatus]}`}
          >
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <span className="move-arrow" aria-hidden="true">↗</span>
        </form>
        <details className="card-more">
          <summary aria-label={`More options for ${task.title}`}>···</summary>
          <div className="card-menu">
            <form action={renameAction} className="rename-form">
              <input type="hidden" name="id" value={task.id} />
              <label htmlFor={`rename-${task.id}`}>Rename task</label>
              <input id={`rename-${task.id}`} name="title" defaultValue={task.title} maxLength={120} />
              <button type="submit" disabled={renaming}>{renaming ? "Saving…" : "Save name"}</button>
              {renameState.fieldErrors?.title?.[0] && <p className="field-error">{renameState.fieldErrors.title[0]}</p>}
              {renameState.message && <p className={renameState.status === "error" ? "field-error" : "success-message"}>{renameState.message}</p>}
            </form>
            <form action={deleteAction} className="delete-form">
              <input type="hidden" name="id" value={task.id} />
              <button className="delete-button" type="submit" disabled={deleting}>
                {deleting ? "Deleting…" : "Delete task"}
              </button>
              {deleteState.status === "error" && <p className="field-error">{deleteState.message}</p>}
            </form>
          </div>
        </details>
      </div>
      {moveState.fieldErrors?.status?.[0] && <p className="field-error move-error">{moveState.fieldErrors.status[0]}</p>}
      {moveState.status === "error" && !moveState.fieldErrors?.status && <p className="field-error move-error">{moveState.message}</p>}
      <span className="sr-only" aria-live="polite">{moving ? "Saving task status" : ""}</span>
    </article>
  );
}
