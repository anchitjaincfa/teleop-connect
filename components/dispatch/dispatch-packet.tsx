"use client"

import { Badge, type BadgeVariant } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checklist } from "@/components/dispatch/checklist"
import { DecisionHistory } from "@/components/dispatch/decision-history"
import type {
  Acknowledgement,
  DecisionEvent,
  DispatchPacket as DispatchPacketRecord,
} from "@/lib/domain/state"
import type { Scenario } from "@/lib/domain/types"

function formatDate(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone }).format(
    new Date(iso),
  )
}

function formatTimestamp(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(iso))
}

function formatLocalWindow(startsAt: string, endsAt: string, timeZone: string): string {
  const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone })
  const timeFmt = new Intl.DateTimeFormat("en-US", { timeStyle: "short", timeZone })
  const start = new Date(startsAt)
  const end = new Date(endsAt)
  return `${dateFmt.format(start)} · ${timeFmt.format(start)}–${timeFmt.format(end)}`
}

function formatRate(minor: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(minor / 100)
}

function statusLabel(status: DispatchPacketRecord["status"]): string {
  return status === "acknowledgement_pending" ? "Acknowledgements pending" : "Ready for review"
}

function statusVariant(status: DispatchPacketRecord["status"]): BadgeVariant {
  return status === "acknowledgement_pending" ? "warning" : "brand"
}

/**
 * Renders a non-superseded `DispatchPacket` for coordinator review. Title is
 * "Coverage packet for review" — never "Approved dispatch authorization".
 * Status reads "Ready for review" / "Acknowledgements pending" — never
 * "dispatch-ready", "approved", or "authorized". Only the coordinator
 * acknowledgement can ever be recorded; operator and site-owner rows always
 * show honest pending copy.
 */
export function DispatchPacketView({
  packet,
  scenario,
  acknowledgement,
  decisionEvents,
  hydrated,
  onAcknowledge,
}: {
  packet: DispatchPacketRecord
  scenario: Scenario
  acknowledgement: Acknowledgement | null
  decisionEvents: DecisionEvent[]
  hydrated: boolean
  onAcknowledge: () => void
}) {
  const snapshot = packet.snapshot
  const shift = scenario.shifts.find((s) => s.id === snapshot.shiftId)
  const site = scenario.sites.find((s) => s.id === snapshot.siteId)
  const machine = scenario.machines.find((m) => m.id === snapshot.machineId)
  const capability = scenario.machineCapabilityEvidence.find(
    (e) => e.id === snapshot.machineCapabilityEvidenceId,
  )
  const operator = scenario.operators.find((o) => o.id === snapshot.operatorId)
  const handoffOwner = scenario.sitePeople.find((p) => p.id === snapshot.handoffOwnerId)
  const escalationContact = scenario.sitePeople.find(
    (p) => p.id === snapshot.escalationContactId,
  )

  if (!shift || !site || !machine || !capability || !operator || !handoffOwner || !escalationContact) {
    return (
      <Card>
        <CardContent className="pt-4">
          <p className="tc-small text-danger">
            This sample packet references data that could not be found.
          </p>
        </CardContent>
      </Card>
    )
  }

  const checklistItems = scenario.checklistItems.filter((c) =>
    snapshot.checklistItemIds.includes(c.id),
  )
  const stopWorkRules = scenario.stopWorkRules.filter((r) =>
    snapshot.stopWorkRuleIds.includes(r.id),
  )

  const evidenceRows = snapshot.evidenceRefs.map((ref) => {
    const requirement = scenario.qualificationRequirements.find(
      (r) => r.id === ref.requirementId,
    )
    const evidence = scenario.qualificationEvidence.find((e) => e.id === ref.evidenceId)
    return { ref, requirement, evidence }
  })

  const trainingRows = snapshot.trainingRefs.map((ref) => {
    const trainingModule = scenario.trainingModules.find((m) => m.id === ref.moduleId)
    const completion = scenario.trainingCompletions.find((c) => c.id === ref.completionId)
    return { ref, trainingModule, completion }
  })

  const availabilityWindow = operator.availability.find((w) =>
    snapshot.availabilityWindowIds.includes(w.id),
  )

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>Coverage packet for review</CardTitle>
            <CardDescription>Readiness checks complete.</CardDescription>
          </div>
          <Badge variant={statusVariant(packet.status)}>{statusLabel(packet.status)}</Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          <p className="tc-small font-mono text-ink-muted">
            {packet.id} · revision {packet.revision} · {snapshot.rulesVersion}
          </p>
          <p className="tc-small text-ink-muted">
            Prepared {formatTimestamp(packet.preparedAt, snapshot.timeZone)}
          </p>
        </CardContent>
        <CardFooter data-print-hide>
          <Button type="button" variant="tertiary" size="small" onClick={() => window.print()}>
            Print packet
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shift scope</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col">
          <div className="border-t border-line py-2 first:border-t-0">
            <p className="tc-small text-ink-muted">Shift</p>
            <p className="tc-body text-ink">{shift.title}</p>
            <p className="tc-small text-ink-muted">
              {formatLocalWindow(snapshot.startsAt, snapshot.endsAt, snapshot.timeZone)}
            </p>
          </div>
          <div className="border-t border-line py-2">
            <p className="tc-small text-ink-muted">Task</p>
            <p className="tc-body text-ink">{shift.taskDescription}</p>
          </div>
          <div className="border-t border-line py-2">
            <p className="tc-small text-ink-muted">Site</p>
            <p className="tc-body text-ink">
              {site.name} · {site.locationLabel}
            </p>
          </div>
          <div className="border-t border-line py-2">
            <p className="tc-small text-ink-muted">Machine</p>
            <p className="tc-body text-ink">{machine.name}</p>
            <p className="tc-small text-ink-muted">
              Represented as remotely operable only for the listed machine configuration,
              task, and site assumptions · {capability.documentNumber}, current through{" "}
              {formatDate(capability.validThrough, snapshot.timeZone)}
            </p>
          </div>
          <div className="border-t border-line py-2">
            <p className="tc-small text-ink-muted">On-site handoff owner</p>
            <p className="tc-body text-ink">{handoffOwner.name}</p>
          </div>
          <div className="border-t border-line py-2">
            <p className="tc-small text-ink-muted">Escalation contact</p>
            <p className="tc-body text-ink">{escalationContact.name}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Selected operator</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div>
            <p className="tc-card-title text-ink">{operator.name}</p>
            <p className="tc-small text-ink-muted">
              {operator.homeBase} ·{" "}
              {formatRate(operator.requestedRateMinor, operator.currency)}/{operator.rateUnit}{" "}
              illustrative requested rate; excludes overtime, taxes, benefits, travel, and
              service fees
            </p>
          </div>
          {availabilityWindow && (
            <div className="border-t border-line py-2">
              <p className="tc-small text-ink-muted">Availability used for this shift</p>
              <p className="tc-body text-ink">
                {formatLocalWindow(
                  availabilityWindow.startsAt,
                  availabilityWindow.endsAt,
                  snapshot.timeZone,
                )}
              </p>
            </div>
          )}
          {evidenceRows.map(({ ref, requirement, evidence }) => (
            <div key={ref.evidenceId} className="border-t border-line py-2">
              <p className="tc-small text-ink-muted">{requirement?.label ?? ref.requirementId}</p>
              <p className="tc-body text-ink">{evidence?.title ?? ref.evidenceId}</p>
              {evidence && (
                <p className="tc-small text-ink-muted">
                  {evidence.issuerName} · {evidence.documentNumber} · valid through{" "}
                  {formatDate(evidence.expiresAt, snapshot.timeZone)} · snapshot revision{" "}
                  {ref.evidenceRevision}
                </p>
              )}
            </div>
          ))}
          {trainingRows.map(({ ref, trainingModule, completion }) => (
            <div key={ref.completionId} className="border-t border-line py-2">
              <p className="tc-small text-ink-muted">Training</p>
              <p className="tc-body text-ink">{trainingModule?.title ?? ref.moduleId}</p>
              {completion && (
                <p className="tc-small text-ink-muted">
                  Passed {completion.scorePercent}% on{" "}
                  {formatDate(completion.completedAt, snapshot.timeZone)} · snapshot revision{" "}
                  {ref.completionRevision}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Checklist and stop-work rules</CardTitle>
        </CardHeader>
        <CardContent>
          <Checklist checklistItems={checklistItems} stopWorkRules={stopWorkRules} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Acknowledgements</CardTitle>
          <CardDescription>
            Only the actual browser user&apos;s acknowledgement is ever recorded here.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col">
          <div className="border-t border-line py-3 first:border-t-0">
            <p className="tc-small text-ink-muted">Coordinator</p>
            {acknowledgement ? (
              <p className="tc-body text-ink">
                Coordinator acknowledged · {acknowledgement.actorLabel} ·{" "}
                {formatTimestamp(acknowledgement.acknowledgedAt, snapshot.timeZone)}
              </p>
            ) : (
              <div className="pt-1">
                <Button type="button" disabled={!hydrated} onClick={onAcknowledge}>
                  Acknowledge (coordinator)
                </Button>
              </div>
            )}
          </div>
          <div className="border-t border-line py-3">
            <p className="tc-small text-ink-muted">Operator</p>
            <p className="tc-body text-ink-muted">Not acknowledged in this sample</p>
          </div>
          <div className="border-t border-line py-3">
            <p className="tc-small text-ink-muted">Site owner</p>
            <p className="tc-body text-ink-muted">Pending</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <DecisionHistory events={decisionEvents} timeZone={snapshot.timeZone} />
        </CardContent>
      </Card>
    </div>
  )
}
