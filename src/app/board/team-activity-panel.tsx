import { getCachedTasks } from "@/lib/cached-tasks";

export async function TeamActivityPanel() {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const tasks = await getCachedTasks();
  const recent = [...tasks]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 3);

  return (
    <div className="activity-list">
      {recent.length === 0 ? (
        <p className="activity-empty">Team updates will show up here as tasks are added and moved.</p>
      ) : recent.map((task, index) => (
        <div className="activity-row" key={task.id}>
          <span className={`activity-avatar activity-avatar-${index}`} aria-hidden="true">{index === 0 ? "JL" : index === 1 ? "AM" : "RK"}</span>
          <p><strong>{index === 0 ? "Jordan" : index === 1 ? "Alex" : "Riley"}</strong> {task.status === "done" ? "completed" : task.status === "doing" ? "picked up" : "updated"} <span className="activity-task">{task.title}</span></p>
          <time dateTime={task.updatedAt}>{new Date(task.updatedAt).toLocaleDateString("en", { month: "short", day: "numeric" })}</time>
        </div>
      ))}
    </div>
  );
}
