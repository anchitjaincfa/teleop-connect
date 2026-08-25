// components/matches/match-shortlist.tsx
// Server component: derives the eligible/excluded shortlist for a shift from
// the frozen scenario alone. Eligibility does not depend on mutable
// DemoState (round 4, section 1.3), so this component reads the scenario via
// `getScenario()` rather than `useDemo()` and needs no "use client" boundary.
//
// Ownership note (round 3, Phase 3): this component displays derived
// eligibility/ranking and links forward; it does not create or mutate a
// coverage request. Operator selection is issued by Agent F's dispatch
// workflow. Each eligible/excluded card links to the operator's full
// evidence profile, and a single page-level action continues to the review
// packet route where selection actually happens.

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { OperatorCard } from "@/components/matches/operator-card"
import { getScenario } from "@/lib/data/repository"
import { getMatchResult } from "@/lib/domain/matching"
import type { ShiftId } from "@/lib/domain/types"

export function MatchShortlist({ shiftId }: { shiftId: ShiftId }) {
  const scenario = getScenario()
  const shift = scenario.shifts.find((s) => s.id === shiftId)
  const result = getMatchResult(scenario, shiftId)

  if (!shift) {
    return null
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="tc-kicker text-ink-muted">Matches</p>
        <h1 className="tc-page-title text-ink">Eligible operator shortlist</h1>
        <p className="tc-body text-ink-muted max-w-[70ch]">
          Operators are ranked only after they meet this sample shift&rsquo;s configured evidence and availability
          rules. There is no combined score — every reason below traces to a visible rule or evidence record, and a
          hard rule failure always excludes an operator regardless of experience or rate.
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="tc-section-title text-ink">
          Eligible operators <span className="tc-small text-ink-muted">({result.eligible.length})</span>
        </h2>
        {result.eligible.length === 0 ? (
          <Card className="border-l-4 border-l-warning">
            <CardHeader>
              <CardTitle>No operator currently meets this shift&rsquo;s rules</CardTitle>
              <CardDescription>{result.noMatchNextAction}</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {result.eligible.map((match) => (
              <OperatorCard key={match.operatorId} scenario={scenario} match={match} />
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="tc-section-title text-ink">
          Excluded operators <span className="tc-small text-ink-muted">({result.ineligible.length})</span>
        </h2>
        <p className="tc-small text-ink-muted max-w-[70ch]">
          These operators do not meet a hard rule for this shift. Exclusion reasons such as expired evidence are
          non-waivable — nothing on this screen can override them.
        </p>
        {result.ineligible.length === 0 ? (
          <p className="tc-small text-ink-muted">No operator was excluded for this shift.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {result.ineligible.map((decision) => {
              const operator = scenario.operators.find((o) => o.id === decision.operatorId)
              if (!operator) return null
              const failedReasons = decision.reasons.filter((r) => !r.passed)
              return (
                <Card key={decision.operatorId} className="border-l-4 border-l-danger">
                  <CardHeader className="flex flex-row items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/demo/operators/${operator.id}`}
                        className="tc-card-title text-ink hover:text-brand rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                      >
                        {operator.name}
                      </Link>
                      <CardDescription>{operator.homeBase}</CardDescription>
                    </div>
                    <Badge variant="danger">Excluded</Badge>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    {failedReasons.map((reason) => (
                      <p key={reason.code} className="tc-small text-ink">
                        <span className="font-mono text-xs text-ink-muted">{reason.code}</span> {reason.label}
                      </p>
                    ))}
                    <Link
                      href={`/demo/operators/${operator.id}`}
                      className="tc-small text-brand hover:text-brand-hover hover:underline underline-offset-4 w-fit rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                    >
                      View full evidence profile →
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <div>
        <Link
          href={`/demo/shifts/${shiftId}/dispatch`}
          className="tc-small text-brand hover:text-brand-hover hover:underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          Continue to review packet →
        </Link>
      </div>
    </div>
  )
}
