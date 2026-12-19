import type { Task, TaskStatus } from "@/lib/schemas";
import { TaskCard } from "@/app/board/task-card";

type Props = {
  status: TaskStatus;
  title: string;
  accent: string;
  tasks: Task[];
};

export function TaskColumn({ status, title, accent, tasks }: Props) {
  return (
    <section className={`board-column column-${accent}`} aria-labelledby={`column-${status}`}>
      <div className="column-heading">
        <div className="column-title-wrap">
          <span className="column-marker" aria-hidden="true" />
          <h2 id={`column-${status}`}>{title}</h2>
          <span className="column-count">{tasks.length.toString().padStart(2, "0")}</span>
        </div>
        <span className="column-menu" aria-hidden="true">···</span>
      </div>
      <div className="task-stack">
        {tasks.map((task) => <TaskCard key={task.id} task={task} />)}
        {tasks.length === 0 && (
          <p className="empty-column">Nothing here yet. Add a task above or move one in.</p>
        )}
      </div>
    </section>
  );
}
