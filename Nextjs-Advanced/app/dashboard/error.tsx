"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <section className="empty">
      <h2 role="alert">Could not load this view</h2>
      <button onClick={reset}>Retry</button>
    </section>
  );
}
