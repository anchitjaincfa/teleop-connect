"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-[1200px] items-center justify-center px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="w-full max-w-md rounded-lg border border-line bg-surface shadow-panel">
        <div className="flex gap-4 rounded-lg border-l-4 border-l-danger p-5 sm:p-6">
          <div className="flex flex-col gap-3">
            <p className="tc-kicker text-danger">Sample scenario error</p>
            <h1 className="tc-card-title text-ink">
              Something went wrong loading this sample scenario
            </h1>
            <p className="tc-body text-ink-muted">
              This is a demonstration workflow, and a step in it did not load
              correctly. No live operation or dispatch was affected. You can
              try loading it again.
            </p>
            {error.digest ? (
              <p className="tc-small font-mono text-ink-muted">
                Reference: {error.digest}
              </p>
            ) : null}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex h-11 items-center justify-center rounded-md bg-brand px-5 tc-body font-medium text-on-brand transition-colors duration-150 hover:bg-brand-hover"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}