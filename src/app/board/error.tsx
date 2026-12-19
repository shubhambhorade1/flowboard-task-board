"use client";

export default function BoardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="app-shell error-state">
      <span className="error-mark" aria-hidden="true">!</span>
      <p className="eyebrow">BOARD UNAVAILABLE</p>
      <h1>We hit a snag<span className="title-period">.</span></h1>
      <p>The board could not load just now. Give it another try.</p>
      <button type="button" className="create-button" onClick={reset}>Try again <span aria-hidden="true">↗</span></button>
    </main>
  );
}
