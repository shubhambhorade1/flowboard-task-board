export default function BoardLoading() {
  return (
    <main className="app-shell">
      <div className="topbar loading-topbar"><span className="skeleton-copy" /></div>
      <div className="board-skeleton-heading"><span className="skeleton-copy" /><span className="skeleton-copy" /></div>
      <div className="board-grid loading-grid" aria-label="Loading board" aria-busy="true">
        {[0, 1, 2].map((column) => (
          <section className="board-column" key={column}>
            <div className="column-heading"><span className="skeleton-copy" /></div>
            <div className="task-stack">
              <div className="task-card skeleton-card"><span className="skeleton-copy" /><span className="skeleton-copy" /></div>
              <div className="task-card skeleton-card"><span className="skeleton-copy" /><span className="skeleton-copy" /></div>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
