// components/matches/operator-card.tsx
// Displays one eligible operator: name and availability window first,
// eligibility status second, ranked reasons as concise rows, and rate shown
// small/subordinate with its unit and exclusion note. No portrait, star
// rating, giant score, medal, or "top talent" treatment (round 3, "Operator
// card" recipe).

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import type { RankedOperatorMatch } from "@/lib/domain/matching"
import type { AvailabilityWindow, Scenario } from "@/lib/domain/types"

function formatLocalWindow(window: AvailabilityWindow, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  })
  return `${formatter.format(new Date(window.startsAt))} – ${formatter.format(new Date(window.endsAt))}`
}

function formatRate(minor: number, currency: string, unit: string): string {
  const amount = (minor / 100).toLocaleString("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
  return `${amount} / ${unit}`
}

export function OperatorCard({
  scenario,
  match,
}: {
  scenario: Scenario
  match: RankedOperatorMatch
}) {
  const operator = scenario.operators.find((o) => o.id === match.operatorId)
  const shift = scenario.shifts.find((s) => s.id === match.decision.shiftId)
  if (!operator || !shift) {
    return null
  }

  const passedReasons = match.decision.reasons.filter((r) => r.passed)
  const availabilityReason = passedReasons.find((r) => r.code === "AVAILABLE_FULL_SHIFT")
  const coveringWindow = availabilityReason
    ? operator.availability.find((w) => w.id === availabilityReason.availabilityWindowId)
    : undefined
  // Availability ("schedule fit") is summarized in the header line above, so
  // the detail rows below show only the evidence/training reasons.
  const detailReasons = passedReasons.filter((r) => r.code !== "AVAILABLE_FULL_SHIFT")

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Link
            href={`/demo/operators/${operator.id}`}
            className="tc-card-title text-ink hover:text-brand rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            {operator.name}
          </Link>
          <p className="tc-small text-ink-muted tc-tabular-nums">
            {coveringWindow
              ? `Available ${formatLocalWindow(coveringWindow, shift.timeZone)} local`
              : "Availability on file"}
          </p>
        </div>
        <Badge variant="success">Meets shift evidence rules</Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {detailReasons.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-line pt-3">
            {detailReasons.map((reason) => (
              <p key={reason.code} className="tc-small text-ink">
                <span className="font-mono text-xs text-ink-muted">{reason.code}</span> {reason.label}
              </p>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3">
          <p className="tc-small text-ink-muted">
            Relevant task experience{" "}
            <span className="tc-tabular-nums text-ink">
              {match.relevantMachineTaskHours.toLocaleString("en-US")} h
            </span>
          </p>
          <p className="tc-small text-ink-muted">
            Console familiarity{" "}
            <span className="tc-tabular-nums text-ink">{match.remotePlatformHours.toLocaleString("en-US")} h</span>
          </p>
        </div>

        <div className="border-t border-line pt-3">
          <p className="tc-small text-ink-muted">
            <span className="tc-tabular-nums text-ink">
              {formatRate(match.requestedRateMinor, operator.currency, operator.rateUnit)}
            </span>{" "}
            illustrative requested rate; excludes overtime, taxes, benefits, travel, and service fees.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
