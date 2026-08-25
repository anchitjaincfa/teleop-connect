import type { ChecklistItem, StopWorkRule } from "@/lib/domain/types"

/**
 * Read-only ledger display of the shift's pre-flight/handoff checklist and
 * stop-work/escalation content, snapshotted onto a packet. Plain ruled rows —
 * no checkbox state, no interactivity. Teleop Connect displays this review
 * content; it does not itself verify a step or authorize operation.
 */
export function Checklist({
  checklistItems,
  stopWorkRules,
}: {
  checklistItems: ChecklistItem[]
  stopWorkRules: StopWorkRule[]
}) {
  const sortedChecklist = [...checklistItems].sort((a, b) => a.order - b.order)
  const sortedStopWork = [...stopWorkRules].sort((a, b) => a.order - b.order)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="tc-card-title text-ink">Pre-flight and handoff checklist</h3>
        <p className="tc-small text-ink-muted">
          Review content for this sample shift. Teleop Connect does not itself
          verify that these steps were completed.
        </p>
        <ul className="mt-2 flex flex-col">
          {sortedChecklist.map((item) => (
            <li
              key={item.id}
              className="flex items-baseline gap-3 border-t border-line py-2 first:border-t-0"
            >
              <span className="tc-small font-mono text-ink-muted">{item.order}</span>
              <span className="tc-body text-ink">{item.label}</span>
            </li>
          ))}
          {sortedChecklist.length === 0 && (
            <li className="border-t border-line py-2 first:border-t-0">
              <span className="tc-small text-ink-muted">
                No checklist items are configured for this sample shift.
              </span>
            </li>
          )}
        </ul>
      </div>

      <div>
        <h3 className="tc-card-title text-ink">Stop-work and escalation rules</h3>
        <p className="tc-small text-ink-muted">
          Teleop Connect does not itself authorize operation or prescribe the
          machine&apos;s safe-state mechanics.
        </p>
        <ul className="mt-2 flex flex-col">
          {sortedStopWork.map((rule) => (
            <li key={rule.id} className="border-t border-line py-2 first:border-t-0">
              <p className="tc-body font-medium text-ink">{rule.label}</p>
              <p className="tc-small text-ink-muted">{rule.instruction}</p>
            </li>
          ))}
          {sortedStopWork.length === 0 && (
            <li className="border-t border-line py-2 first:border-t-0">
              <span className="tc-small text-ink-muted">
                No stop-work rules are configured for this sample shift.
              </span>
            </li>
          )}
        </ul>
      </div>
    </div>
  )
}
