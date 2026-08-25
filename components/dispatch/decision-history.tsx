import type { DecisionEvent } from "@/lib/domain/state"
import type { DecisionEventType } from "@/lib/domain/types"

/**
 * Plain ruled timeline of this shift's decision events — event label, actor
 * wording, sample timestamp (from the frozen scenario clock via
 * `recordedAt`, never wall time), and revision. No "immutable" language and
 * no shield/lock motif (round 3, "Decision history" recipe). Every event in
 * `events` was produced by an actual command the browser user issued, so
 * `event.actorLabel` — the frozen sample-coordinator persona used for every
 * command in this state contract — is never fabricated for something that
 * did not happen.
 */
const EVENT_LABEL: Record<DecisionEventType, string> = {
  handoff_owner_assigned: "Handoff owner assigned",
  coverage_request_created: "Coverage request created",
  operator_selected: "Operator selected",
  packet_prepared: "Packet prepared",
  packet_superseded: "Packet superseded",
  coordinator_acknowledged: "Coordinator acknowledged",
}

function formatSampleTimestamp(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(iso))
}

export function DecisionHistory({
  events,
  timeZone,
}: {
  events: DecisionEvent[]
  timeZone: string
}) {
  return (
    <div className="flex flex-col gap-2">
      <div>
        <h3 className="tc-card-title text-ink">Sample decision history</h3>
        <p className="tc-small text-ink-muted">
          Browser-local sample events; resettable and not an audit record.
        </p>
      </div>
      {events.length === 0 ? (
        <p className="tc-small text-ink-muted">No sample events recorded yet.</p>
      ) : (
        <ul className="flex flex-col">
          {events.map((event) => (
            <li key={event.id} className="border-t border-line py-3 first:border-t-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="tc-body font-medium text-ink">{EVENT_LABEL[event.type]}</p>
                <span className="tc-small font-mono text-ink-muted">
                  rev {event.stateRevision}
                </span>
              </div>
              <p className="tc-small text-ink-muted">{event.summary}</p>
              <p className="tc-small text-ink-muted">
                {event.actorLabel} · {formatSampleTimestamp(event.recordedAt, timeZone)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
