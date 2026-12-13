"use client";
export default function ErrorView({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="block">
      <h1>UniNav</h1>
      <p role="alert">
        Die Ansicht konnte nicht geladen werden. · This view could not load.
      </p>
      <button onClick={retry}>Erneut versuchen · Retry</button>
    </main>
  );
}
