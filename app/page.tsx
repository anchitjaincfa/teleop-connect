import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function LandingPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="h-[3px] w-16 bg-brand" aria-hidden="true" />

      <section className="flex flex-col gap-4">
        <p className="tc-kicker text-brand">Interactive product concept</p>
        <h1 className="tc-display text-ink">
          Coordinate readiness, operator evidence, and coverage packets for
          remote equipment shifts.
        </h1>
        <p className="tc-body max-w-[640px] text-ink-muted">
          Teleop Connect is an interactive product concept, not a live
          managed service. It uses invented scenario data — an invented
          quarry, invented shifts, and invented operators — to walk through
          how a coverage-coordination workflow could work for
          teleoperation-enabled equipment.
        </p>
        <div>
          <Link href="/demo">
            <Button variant="primary" size="default">
              Explore the interactive demo
            </Button>
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="tc-section-title text-ink">How the sample workflow works</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 shadow-panel sm:p-5">
            <p className="tc-kicker text-ink-muted">1</p>
            <h3 className="tc-card-title text-ink">Assess readiness</h3>
            <p className="tc-small text-ink-muted">
              Check the operational facts a sample shift needs — a named
              on-site handoff owner, an escalation contact, and a current
              machine capability record — before any coverage request can be
              created.
            </p>
          </div>
          <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 shadow-panel sm:p-5">
            <p className="tc-kicker text-ink-muted">2</p>
            <h3 className="tc-card-title text-ink">Find operators who meet configured requirements</h3>
            <p className="tc-small text-ink-muted">
              Compare sample operators against the shift&rsquo;s configured
              evidence and availability rules. Only operators who currently
              meet those rules are shown as eligible.
            </p>
          </div>
          <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 shadow-panel sm:p-5">
            <p className="tc-kicker text-ink-muted">3</p>
            <h3 className="tc-card-title text-ink">Prepare a review packet</h3>
            <p className="tc-small text-ink-muted">
              Assemble a packet ready for review — a snapshot of the
              readiness result, selected operator, and evidence used — for a
              coordinator to review and acknowledge.
            </p>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface-subtle p-4 sm:p-5">
        <h2 className="tc-card-title text-ink">What this concept does not do</h2>
        <ul className="tc-small flex flex-col gap-1.5 text-ink-muted">
          <li>· It does not control any machine and issues no operating commands.</li>
          <li>· There is no live telemetry, camera feed, or connection to real equipment.</li>
          <li>· It represents only teleoperation-enabled equipment configurations, not every machine or task.</li>
          <li>
            · Every result remains subject to the customer&rsquo;s, OEM&rsquo;s, site&rsquo;s, insurer&rsquo;s, and
            applicable regulatory requirements, none of which this concept can satisfy on its own.
          </li>
        </ul>
      </section>
    </main>
  )
}
