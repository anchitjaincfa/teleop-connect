"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useDemo } from "@/components/demo/demo-provider"
import { getShiftById } from "@/lib/data/repository"
import { deriveReadiness, getEffectiveShift } from "@/lib/domain/readiness"
import type { ReadinessRuleCode } from "@/lib/domain/readiness"
import type { ReadinessStatus, SitePersonId } from "@/lib/domain/types"
import { Badge, type BadgeVariant } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ReadinessGate } from "@/components/readiness/readiness-gate"

const STATUS_BADGE: Record<ReadinessStatus, { variant: BadgeVariant; label: string }> = {
  not_started: { variant: "neutral", label: "Not started" },
  in_review: { variant: "brand", label: "In review" },
  blocked: { variant: "danger", label: "Blocked" },
  conditionally_ready: { variant: "warning", label: "Conditional" },
  ready_for_request: { variant: "success", label: "Ready for request" },
}

const RULE_TITLES: Record<ReadinessRuleCode, string> = {
  SHIFT_PLANNED: "Shift is planned",
  MACHINE_CAPABILITY_CURRENT: "Machine capability record is current",
  HANDOFF_OWNER_ASSIGNED: "On-site handoff owner assigned",
  ESCALATION_CONTACT_PRESENT: "Site escalation contact present",
}

export function ReadinessWorkflow({ shiftId }: { shiftId: string }) {
  const { scenario, state, hydrated, execute } = useDemo()
  const shift = getShiftById(shiftId)
  const [ownerSelection, setOwnerSelection] = useState("")
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)

  if (!shift) {
    return (
      <Card>
        <CardContent className="pt-4 sm:pt-5">
          <p className="tc-body text-ink">That sample shift does not exist.</p>
        </CardContent>
      </Card>
    )
  }

  const currentShiftId = shift.id
  const assessment = deriveReadiness(scenario, state, currentShiftId)
  const effectiveShift = getEffectiveShift(scenario, state, currentShiftId)
  const badge = STATUS_BADGE[assessment.status]
  const sitePeople = scenario.sitePeople.filter((p) => p.siteId === shift.siteId)
  const currentOwnerName = effectiveShift.effectiveHandoffOwnerId
    ? scenario.sitePeople.find((p) => p.id === effectiveShift.effectiveHandoffOwnerId)?.name ??
      null
    : null

  function handleAssign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ownerSelection) return
    const result = execute({
      type: "assign_handoff_owner",
      shiftId: currentShiftId,
      ownerId: ownerSelection as SitePersonId,
    })
    setFeedback(
      result.ok
        ? { ok: true, message: "Handoff owner assigned. Readiness recalculated." }
        : { ok: false, message: result.message },
    )
    if (result.ok) {
      setOwnerSelection("")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="tc-kicker text-ink-muted">Step 1 · Readiness</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="tc-page-title text-ink">{shift.title}</h1>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <p className="tc-body text-ink-muted">
          Checks the operational facts this sample shift needs before a
          coverage request can be created. Nothing here authorizes equipment
          operation.
        </p>
        <p className="tc-small text-ink-muted">
          On-site handoff owner: {currentOwnerName ?? "Not assigned"}
        </p>
      </header>

      <div className="flex flex-col gap-4">
        {assessment.findings.map((finding) => (
          <ReadinessGate
            key={finding.code}
            status="danger"
            statusLabel="Blocked"
            title={finding.title}
            reason={finding.explanation}
            referenceIds={finding.referenceIds}
          >
            {finding.code === "HANDOFF_OWNER_MISSING" ? (
              <form
                onSubmit={handleAssign}
                className="flex flex-col gap-3 sm:flex-row sm:items-end"
              >
                <label
                  className="flex flex-col gap-1 tc-small text-ink-muted"
                  htmlFor="handoff-owner-select"
                >
                  Assign on-site handoff owner
                  <select
                    id="handoff-owner-select"
                    className="h-10 min-w-[220px] rounded-md border border-line-strong bg-surface px-3 tc-body text-ink"
                    value={ownerSelection}
                    onChange={(e) => setOwnerSelection(e.target.value)}
                    disabled={!hydrated}
                  >
                    <option value="">Select a person…</option>
                    {sitePeople.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name} ·{" "}
                        {person.role === "site_operations_lead"
                          ? "Site operations lead"
                          : "Site escalation manager"}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  type="submit"
                  variant="primary"
                  size="small"
                  disabled={!hydrated || !ownerSelection}
                >
                  Assign owner
                </Button>
              </form>
            ) : (
              <p className="tc-small text-ink-muted">{finding.remediation}</p>
            )}
          </ReadinessGate>
        ))}

        {assessment.passedRuleCodes.map((code) => (
          <ReadinessGate
            key={code}
            status="success"
            statusLabel="Resolved"
            title={RULE_TITLES[code]}
            reason="This check currently passes for the sample shift."
          />
        ))}
      </div>

      {feedback && (
        <p className={`tc-small ${feedback.ok ? "text-success" : "text-danger"}`}>
          {feedback.message}
        </p>
      )}

      {assessment.status === "ready_for_request" && (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between sm:pt-5">
            <p className="tc-body text-ink">
              This sample shift is ready for a coverage request.
            </p>
            <Link href={`/demo/shifts/${shift.id}/matches`}>
              <Button variant="primary" size="default">
                Review matches
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
