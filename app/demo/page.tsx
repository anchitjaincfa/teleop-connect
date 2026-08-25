"use client"

import Link from "next/link"
import { useDemo } from "@/components/demo/demo-provider"
import { listShifts } from "@/lib/data/repository"
import { deriveReadiness } from "@/lib/domain/readiness"
import type { ReadinessStatus, Shift } from "@/lib/domain/types"
import { AddressableHoursCalculator } from "@/components/calculator/addressable-hours-calculator"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge, type BadgeVariant } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SampleLabel } from "@/components/demo/sample-label"

const STATUS_BADGE: Record<ReadinessStatus, { variant: BadgeVariant; label: string }> = {
  not_started: { variant: "neutral", label: "Not started" },
  in_review: { variant: "brand", label: "In review" },
  blocked: { variant: "danger", label: "Blocked" },
  conditionally_ready: { variant: "warning", label: "Conditional" },
  ready_for_request: { variant: "success", label: "Ready for request" },
}

function formatShiftWindow(shift: Shift): string {
  const dateFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: shift.timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  })
  const startTimeFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: shift.timeZone,
    hour: "numeric",
    minute: "2-digit",
  })
  const endTimeFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: shift.timeZone,
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  })
  const start = new Date(shift.startsAt)
  const end = new Date(shift.endsAt)
  return `${dateFmt.format(start)} · ${startTimeFmt.format(start)}–${endTimeFmt.format(end)}`
}

export default function DemoOverviewPage() {
  const { scenario, state } = useDemo()
  const shifts = listShifts()

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="tc-kicker text-ink-muted">Interactive product concept</p>
        <h1 className="tc-page-title text-ink">Juniper Ridge coverage review</h1>
        <p className="tc-body max-w-[640px] text-ink-muted">
          Two sample shifts at one invented quarry site. Check readiness,
          compare which operators meet each shift&rsquo;s configured
          requirements, and prepare a packet ready for review.
        </p>
        <SampleLabel text="Sample scenario · Invented data · Saved in this browser" />
      </header>

      <AddressableHoursCalculator defaults={scenario.calculatorDefaults} />

      <section className="flex flex-col gap-4">
        <h2 className="tc-section-title text-ink">Sample shifts</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shifts.map((shift) => {
            const assessment = deriveReadiness(scenario, state, shift.id)
            const badge = STATUS_BADGE[assessment.status]
            return (
              <Card key={shift.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle>{shift.title}</CardTitle>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                  <CardDescription>{shift.taskDescription}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-1">
                  <p className="tc-small tc-tabular-nums text-ink-muted">
                    {formatShiftWindow(shift)}
                  </p>
                  <p className="tc-small text-ink-muted">
                    {assessment.findings.length === 0
                      ? "All readiness checks currently pass."
                      : `${assessment.findings.length} readiness ${
                          assessment.findings.length === 1 ? "finding" : "findings"
                        } to resolve.`}
                  </p>
                </CardContent>
                <CardFooter>
                  <Link href={`/demo/shifts/${shift.id}/readiness`}>
                    <Button variant="primary" size="small">
                      Check readiness
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      </section>
    </div>
  )
}
