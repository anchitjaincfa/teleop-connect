"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useDemo } from "@/components/demo/demo-provider"
import { ResetDemo } from "@/components/demo/reset-demo"
import { SampleLabel } from "@/components/demo/sample-label"
import { deriveReadiness } from "@/lib/domain/readiness"
import type { ShiftId } from "@/lib/domain/types"

const NAV_FOCUS_CLASSES =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"

/**
 * Persistent demo-wide chrome: a link back to the landing page, a link to
 * the demo overview, the "Sample scenario" disclosure, and the reset
 * control. No hamburger menu — six routes do not need one.
 */
export function DemoShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/"
              className={`tc-card-title rounded-sm text-ink hover:text-brand ${NAV_FOCUS_CLASSES}`}
            >
              Teleop Connect
            </Link>
            <Link
              href="/demo"
              className={`tc-small rounded-sm text-ink-muted hover:text-brand ${NAV_FOCUS_CLASSES}`}
            >
              Overview
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SampleLabel text="Sample scenario · Invented data · Saved in this browser" />
            <ResetDemo />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {children}
      </main>
    </div>
  )
}

type ShiftStepKey = "readiness" | "matches" | "dispatch"

const SHIFT_STEPS: Array<{ key: ShiftStepKey; step: 1 | 2 | 3; label: string }> = [
  { key: "readiness", step: 1, label: "Readiness" },
  { key: "matches", step: 2, label: "Matches" },
  { key: "dispatch", step: 3, label: "Review packet" },
]

/**
 * Shared 3-step shift workflow navigation. This is navigation only — a step
 * is never marked complete merely because its route was visited. Completion
 * is derived from the shift's actual readiness / coverage-request / packet
 * status; "current" reflects the route being viewed.
 */
export function ShiftStepNav({ shiftId }: { shiftId: ShiftId }) {
  const pathname = usePathname()
  const { scenario, state } = useDemo()

  const readiness = deriveReadiness(scenario, state, shiftId)
  const readinessComplete = readiness.status === "ready_for_request"

  const coverageRequest = state.coverageRequests[shiftId]
  const matchesComplete = Boolean(coverageRequest?.selectedOperatorId)

  const packet = state.dispatchPackets[shiftId]
  const packetComplete = Boolean(packet && packet.status !== "superseded")

  const completedByKey: Record<ShiftStepKey, boolean> = {
    readiness: readinessComplete,
    matches: matchesComplete,
    dispatch: packetComplete,
  }

  return (
    <nav aria-label="Shift workflow" className="flex items-center gap-6 border-b border-line">
      {SHIFT_STEPS.map((item) => {
        const href = `/demo/shifts/${shiftId}/${item.key}`
        const isCurrent = pathname === href
        const isCompleted = completedByKey[item.key]

        const stateClassName = isCurrent
          ? "border-brand text-brand"
          : isCompleted
            ? "border-transparent text-ink"
            : "border-transparent text-ink-muted"

        return (
          <Link
            key={item.key}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={`tc-small border-b-2 pb-2 font-semibold ${stateClassName} ${NAV_FOCUS_CLASSES}`}
          >
            {item.step} {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
