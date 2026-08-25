import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Presentational "finding row" component (round 3, "signal rail" + "finding
 * row" recipes). A 4px left rail carries the semantic color; the rest of the
 * surface stays white. Never flood the whole card with a saturated color.
 */
export type ReadinessGateStatus = "success" | "danger" | "warning" | "brand" | "neutral"

const RAIL_CLASS: Record<ReadinessGateStatus, string> = {
  success: "border-l-success",
  danger: "border-l-danger",
  warning: "border-l-warning",
  brand: "border-l-brand",
  neutral: "border-l-neutral",
}

const STATUS_LABEL_CLASS: Record<ReadinessGateStatus, string> = {
  success: "text-success",
  danger: "text-danger",
  warning: "text-warning",
  brand: "text-brand",
  neutral: "text-ink-muted",
}

type ReadinessGateProps = {
  status: ReadinessGateStatus
  statusLabel: string
  title: string
  reason: string
  referenceIds?: string[]
  children?: ReactNode
}

export function ReadinessGate({
  status,
  statusLabel,
  title,
  reason,
  referenceIds,
  children,
}: ReadinessGateProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border border-line border-l-4 bg-surface p-4 shadow-panel sm:p-5",
        RAIL_CLASS[status],
      )}
    >
      <div className="flex flex-col gap-1">
        <p className={cn("tc-kicker", STATUS_LABEL_CLASS[status])}>{statusLabel}</p>
        <h3 className="tc-card-title text-ink">{title}</h3>
        <p className="tc-body text-ink-muted">{reason}</p>
        {referenceIds && referenceIds.length > 0 && (
          <p className="tc-small font-mono text-ink-muted">{referenceIds.join(" · ")}</p>
        )}
      </div>
      {children && <div className="pt-1">{children}</div>}
    </div>
  )
}
