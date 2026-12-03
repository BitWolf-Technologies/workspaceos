"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="fatal">
      <h1>Something interrupted your workspace</h1>
      <p>Retry to reload your current view.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
