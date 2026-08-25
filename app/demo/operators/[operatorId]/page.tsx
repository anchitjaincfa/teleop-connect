// app/demo/operators/[operatorId]/page.tsx
// Server component. This route is a sibling of `/demo/shifts/[shiftId]`, NOT
// nested under its layout, so — unlike the matches page — it must validate
// `operatorId` itself and call `notFound()` on a miss. It also owns static
// param generation for all three operator IDs (round 4, section 2, point 6).

import { notFound } from "next/navigation"
import { EvidenceTable } from "@/components/evidence/evidence-table"
import { TrainingSummary } from "@/components/training/training-summary"
import { getOperatorById, getScenario, listOperators } from "@/lib/data/repository"

export function generateStaticParams() {
  return listOperators().map((operator) => ({ operatorId: operator.id }))
}

export const dynamicParams = false

export default async function OperatorProfilePage({
  params,
}: {
  params: Promise<{ operatorId: string }>
}) {
  const { operatorId } = await params
  const operator = getOperatorById(operatorId)

  if (!operator) {
    notFound()
  }

  const scenario = getScenario()

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="tc-kicker text-ink-muted">Operator evidence profile</p>
        <h1 className="tc-page-title text-ink">{operator.name}</h1>
        <p className="tc-body text-ink-muted">{operator.homeBase}</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="tc-section-title text-ink">Qualification evidence</h2>
        <p className="tc-small text-ink-muted max-w-[70ch]">
          Every record names its issuer, verifier, method, scope, and expiry. This evidence shows whether the
          operator meets a specific shift&rsquo;s configured requirements — it is not a universal or legally
          recognized operating certification.
        </p>
        <EvidenceTable operator={operator} scenario={scenario} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="tc-section-title text-ink">Training</h2>
        <TrainingSummary operator={operator} scenario={scenario} />
      </section>
    </div>
  )
}
