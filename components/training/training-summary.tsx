// components/training/training-summary.tsx
// The one thin training proof point: the operator's platform TrainingModule
// completion record(s), framed as distinct from externally issued
// qualification evidence. Completing a module is not a certification and
// does not by itself satisfy a shift's evidence requirements.

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { Operator, Scenario } from "@/lib/domain/types"

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(iso))
}

export function TrainingSummary({
  operator,
  scenario,
}: {
  operator: Operator
  scenario: Scenario
}) {
  const completions = scenario.trainingCompletions
    .filter((c) => c.operatorId === operator.id)
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform training completion</CardTitle>
        <CardDescription>
          Teleop Connect module completion, tracked separately from the externally issued qualification evidence
          above. Completing a module is not a certification and does not by itself satisfy a shift&rsquo;s evidence
          requirements.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {completions.length === 0 ? (
          <p className="tc-small text-ink-muted">No platform training completion on file for this operator.</p>
        ) : (
          completions.map((completion) => {
            const trainingModule = scenario.trainingModules.find((m) => m.id === completion.moduleId)
            if (!trainingModule) return null
            return (
              <div
                key={completion.id}
                className="flex flex-col gap-1 border-t border-line pt-3 first:border-t-0 first:pt-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="tc-body font-medium text-ink">{trainingModule.title}</span>
                  <Badge variant="success">Passed</Badge>
                </div>
                <p className="tc-small text-ink-muted">
                  {trainingModule.issuerName} · {trainingModule.durationMinutes} min · score{" "}
                  <span className="tc-tabular-nums text-ink">{completion.scorePercent}%</span> (passing{" "}
                  {trainingModule.passingScorePercent}%) · completed {formatDate(completion.completedAt)}
                </p>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
