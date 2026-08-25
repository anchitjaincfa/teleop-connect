"use client"

import Link from "next/link"
import { useState } from "react"
import { useDemo } from "@/components/demo/demo-provider"
import { DispatchPacketView } from "@/components/dispatch/dispatch-packet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getEligibleOperators, getOperatorById } from "@/lib/data/repository"
import { deriveReadiness } from "@/lib/domain/readiness"
import { COMMAND_ERROR_MESSAGES } from "@/lib/domain/state"
import type { DemoCommand, DispatchPacket as DispatchPacketRecord } from "@/lib/domain/state"
import type { OperatorId, ShiftId } from "@/lib/domain/types"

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

const SUPERSEDED_REASON_LABEL: Record<string, string> = {
  handoff_owner_changed: "the on-site handoff owner changed",
  selected_operator_changed: "the selected operator changed",
}

/**
 * Orchestrates the sample coverage-request -> operator-selection ->
 * packet-preparation -> acknowledgement flow for one shift. Handles direct
 * deep-link access at every stage: with no request it explains the
 * prerequisite and points at readiness; with no packet it offers selection
 * and preparation; with a superseded packet it explains why and offers a new
 * one. It never trusts route access alone — readiness and eligibility are
 * re-derived from current state, and `execute()` re-verifies both again
 * before any command actually mutates state.
 */
export function DispatchWorkflow({ shiftId }: { shiftId: ShiftId }) {
  const { scenario, state, hydrated, execute } = useDemo()
  const [error, setError] = useState<string | null>(null)

  const shift = scenario.shifts.find((s) => s.id === shiftId)

  if (!shift) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sample shift not found</CardTitle>
          <CardDescription>
            This sample shift does not exist.{" "}
            <Link href="/demo" className="text-brand hover:underline">
              Return to the overview
            </Link>
            .
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const readiness = deriveReadiness(scenario, state, shiftId)
  const request = state.coverageRequests[shiftId]
  const packet = state.dispatchPackets[shiftId]
  const currentPacket = packet && packet.status !== "superseded" ? packet : null
  const coordinatorAcknowledgement = currentPacket
    ? (state.acknowledgements.find(
        (a) => a.packetId === currentPacket.id && a.role === "coordinator",
      ) ?? null)
    : null
  const shiftEvents = state.decisionEvents.filter((e) => e.shiftId === shiftId)

  function runCommand(command: DemoCommand) {
    setError(null)
    const result = execute(command)
    if (!result.ok) {
      setError(COMMAND_ERROR_MESSAGES[result.code])
    }
    return result
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="tc-kicker text-ink-muted">Step 3 of 3</p>
        <h1 className="tc-page-title text-ink">Review packet</h1>
        <p className="tc-body text-ink-muted">
          {shift.title} · {formatLocalWindow(shift.startsAt, shift.endsAt, shift.timeZone)}
        </p>
      </header>

      {!hydrated && <p className="tc-small text-ink-muted">Loading saved scenario…</p>}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {!request && (
        <Card>
          <CardHeader>
            <CardTitle>Create a sample coverage request</CardTitle>
            <CardDescription>
              A coverage request is the first step toward a review packet for this shift.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {readiness.status === "ready_for_request" ? (
              <div className="flex items-center gap-2">
                <Badge variant="success">Ready for request</Badge>
                <p className="tc-small text-ink-muted">Readiness checks complete.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="tc-small text-ink">
                  This shift is not yet ready for a coverage request.
                </p>
                <ul className="flex flex-col gap-1">
                  {readiness.findings.map((finding) => (
                    <li key={finding.code} className="tc-small text-danger">
                      {finding.title}
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/demo/shifts/${shiftId}/readiness`}
                  className="tc-small text-brand hover:underline"
                >
                  Resolve readiness first
                </Link>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button
              type="button"
              disabled={!hydrated || readiness.status !== "ready_for_request"}
              onClick={() => runCommand({ type: "create_coverage_request", shiftId })}
            >
              Create sample coverage request
            </Button>
          </CardFooter>
        </Card>
      )}

      {request && (
        <>
          <p className="tc-small text-ink-muted">
            Saved in this browser; not submitted to an operator or service.
          </p>

          {!currentPacket && (
            <OperatorSelection
              shiftId={shiftId}
              selectedOperatorId={request.selectedOperatorId}
              noMatchNextAction={shift.noMatchNextAction}
              hydrated={hydrated}
              onSelect={(operatorId) =>
                runCommand({ type: "select_operator", shiftId, operatorId })
              }
            />
          )}

          {request.selectedOperatorId && !currentPacket && (
            <PreparePacket
              operatorName={getOperatorById(request.selectedOperatorId)?.name ?? "Selected operator"}
              supersededPacket={packet && packet.status === "superseded" ? packet : null}
              hydrated={hydrated}
              onPrepare={() => runCommand({ type: "prepare_packet", shiftId })}
            />
          )}

          {currentPacket && (
            <DispatchPacketView
              packet={currentPacket}
              scenario={scenario}
              acknowledgement={coordinatorAcknowledgement}
              decisionEvents={shiftEvents}
              hydrated={hydrated}
              onAcknowledge={() =>
                runCommand({ type: "acknowledge_packet", shiftId, role: "coordinator" })
              }
            />
          )}
        </>
      )}
    </div>
  )
}

function OperatorSelection({
  shiftId,
  selectedOperatorId,
  noMatchNextAction,
  hydrated,
  onSelect,
}: {
  shiftId: ShiftId
  selectedOperatorId: OperatorId | null
  noMatchNextAction: string
  hydrated: boolean
  onSelect: (operatorId: OperatorId) => void
}) {
  const matches = getEligibleOperators(shiftId)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Select an operator for this coverage request</CardTitle>
        <CardDescription>
          Meets this shift&apos;s configured evidence and availability rules as of the
          sample evaluation time. Site, employer, and operating authorization remain
          outside this concept.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col">
        {matches.length === 0 ? (
          <div className="flex flex-col gap-2 border-t border-line py-4 first:border-t-0">
            <p className="tc-small text-ink">
              No sample operator currently meets this shift&apos;s evidence rules.
            </p>
            <p className="tc-small text-ink-muted">{noMatchNextAction}</p>
          </div>
        ) : (
          matches.map((match) => {
            const operator = getOperatorById(match.operatorId)
            if (!operator) return null
            const isSelected = selectedOperatorId === match.operatorId
            return (
              <div
                key={match.operatorId}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4 first:border-t-0"
              >
                <div className="flex flex-col gap-1">
                  <p className="tc-card-title text-ink">
                    {operator.name}{" "}
                    <span className="tc-small font-normal text-ink-muted">
                      · Rank {match.rank}
                    </span>
                  </p>
                  <p className="tc-small text-ink-muted">
                    {match.relevantMachineTaskHours.toLocaleString()} h relevant task
                    experience ·{" "}
                    {formatRate(match.requestedRateMinor, operator.currency)}/
                    {operator.rateUnit} illustrative requested rate
                  </p>
                  {isSelected && <Badge variant="brand">Selected</Badge>}
                </div>
                <Button
                  type="button"
                  variant={isSelected ? "secondary" : "primary"}
                  size="small"
                  disabled={!hydrated || isSelected}
                  onClick={() => onSelect(match.operatorId)}
                >
                  {isSelected ? "Selected" : "Select for coverage request"}
                </Button>
              </div>
            )
          })
        )}
      </CardContent>
      <CardFooter>
        <Link
          href={`/demo/shifts/${shiftId}/matches`}
          className="tc-small text-brand hover:underline"
        >
          Compare full match details
        </Link>
      </CardFooter>
    </Card>
  )
}

function PreparePacket({
  operatorName,
  supersededPacket,
  hydrated,
  onPrepare,
}: {
  operatorName: string
  supersededPacket: DispatchPacketRecord | null
  hydrated: boolean
  onPrepare: () => void
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Prepare the review packet</CardTitle>
        <CardDescription>Selected operator: {operatorName}</CardDescription>
      </CardHeader>
      {supersededPacket && (
        <CardContent>
          <div className="border-l-4 border-danger bg-danger-soft px-3 py-2">
            <p className="tc-small text-ink">
              A previous packet ({supersededPacket.id}) was superseded because{" "}
              {SUPERSEDED_REASON_LABEL[supersededPacket.supersededReason ?? ""] ??
                "an input changed"}
              . Prepare a new packet to reflect the current inputs.
            </p>
          </div>
        </CardContent>
      )}
      <CardFooter>
        <Button type="button" disabled={!hydrated} onClick={onPrepare}>
          {supersededPacket ? "Prepare a new packet" : "Prepare packet"}
        </Button>
      </CardFooter>
    </Card>
  )
}
