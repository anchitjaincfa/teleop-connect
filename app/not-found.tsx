import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-[1200px] items-center justify-center px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="w-full max-w-md rounded-lg border border-line bg-surface p-5 shadow-panel sm:p-6">
        <p className="tc-kicker text-ink-muted">Not found</p>
        <h1 className="tc-page-title mt-2 text-ink">
          This page isn&apos;t part of the sample scenario
        </h1>
        <p className="tc-body mt-3 text-ink-muted">
          The page you&apos;re looking for doesn&apos;t exist in this
          concept, or the link may be out of date.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-md bg-brand px-5 tc-body font-medium text-on-brand transition-colors duration-150 hover:bg-brand-hover"
          >
            Go to overview
          </Link>
          <Link
            href="/demo"
            className="inline-flex h-11 items-center justify-center rounded-md border border-line-strong bg-surface px-5 tc-body font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-surface-subtle"
          >
            Go to demo
          </Link>
        </div>
      </div>
    </div>
  );
}