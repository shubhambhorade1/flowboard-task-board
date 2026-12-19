import { Suspense } from "react";
import Link from "next/link";
import { getCachedTasks } from "@/lib/cached-tasks";
import { taskStatusSchema, type TaskStatus } from "@/lib/schemas";
import { CreateTaskForm } from "@/app/board/create-task-form";
import { TaskColumn } from "@/app/board/task-column";
import { TeamActivityPanel } from "@/app/board/team-activity-panel";

const columns: { status: TaskStatus; title: string; accent: string }[] = [
  { status: "todo", title: "To do", accent: "violet" },
  { status: "doing", title: "Doing", accent: "blue" },
  { status: "done", title: "Done", accent: "green" },
];

export default async function BoardPage() {
  const tasks = await getCachedTasks();
  const taskCount = tasks.length;
  const completedCount = tasks.filter((task) => task.status === "done").length;
  const openCount = taskCount - completedCount;

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/board" aria-label="Flowboard home">
          <span className="brand-mark" aria-hidden="true">f</span>
          <span>flowboard</span>
        </Link>
        <div className="topbar-right">
          <span className="workspace-pill"><span className="workspace-dot" /> Product team</span>
          <span className="avatar" aria-label="Team lead">JL</span>
        </div>
      </header>

      <section className="board-intro">
        <div>
          <p className="eyebrow">SMALL TEAM · SHARED WORKSPACE</p>
          <h1>Team board<span className="title-period">.</span></h1>
          <p className="intro-copy">A clear view of what needs doing and what comes next.</p>
        </div>
        <div className="board-stats" aria-label="Board overview">
          <div className="stat-chip"><span className="stat-number">{openCount}</span><span>open tasks</span></div>
          <span className="stat-divider" />
          <div className="stat-chip"><span className="stat-number stat-complete">{completedCount}</span><span>completed</span></div>
        </div>
      </section>

      <CreateTaskForm />

      <section className="board-grid" aria-label="Task board">
        {columns.map((column) => {
          const status = taskStatusSchema.parse(column.status);
          return (
            <TaskColumn
              key={column.status}
              status={status}
              title={column.title}
              accent={column.accent}
              tasks={tasks.filter((task) => task.status === column.status)}
            />
          );
        })}
      </section>

      <section className="activity-section" aria-labelledby="activity-title">
        <div className="activity-heading">
          <div>
            <p className="eyebrow">KEEPING IN SYNC</p>
            <h2 id="activity-title">Team activity</h2>
          </div>
          <span className="live-indicator"><span /> Updated just now</span>
        </div>
        <Suspense fallback={<ActivitySkeleton />}>
          <TeamActivityPanel />
        </Suspense>
      </section>

      <footer className="page-footer">
        <span>Small steps, shipped together.</span>
        <span className="footer-shortcut"><kbd>⌘</kbd><kbd>K</kbd> Quick find</span>
      </footer>
    </main>
  );
}

function ActivitySkeleton() {
  return (
    <div className="activity-list" aria-label="Loading team activity" aria-busy="true">
      <div className="activity-row skeleton-row"><span className="skeleton-dot" /><span className="skeleton-copy" /><span className="skeleton-time" /></div>
      <div className="activity-row skeleton-row"><span className="skeleton-dot" /><span className="skeleton-copy" /><span className="skeleton-time" /></div>
    </div>
  );
}
