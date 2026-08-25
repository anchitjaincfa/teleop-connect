// components/evidence/evidence-table.tsx
// Full evidence table for one operator: name, scope, issuer, verification
// method/status, valid-through date, and computed current/expired state.
// Current-vs-expired is decided against the scenario's frozen `scenarioAsOf`
// — never `Date.now()` / `new Date()` with no args — so the demo stays
// deterministic. Horizontally scrollable on narrow screens via the shared
// `Table` wrapper; no column is ever dropped (round 3, "Evidence table"
// recipe).

import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Operator, RequirementScope, Scenario } from "@/lib/domain/types"

function formatScope(scope: RequirementScope): string {
  const parts = [
    scope.manufacturer && scope.model
      ? `${scope.manufacturer} ${scope.model}`
      : scope.equipmentClass.replace(/_/g, " "),
    scope.remotePlatform,
    scope.taskCode ? scope.taskCode.replace(/_/g, " ") : null,
  ].filter((part): part is string => Boolean(part))
  return parts.join(" · ")
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(iso))
}

function formatVerificationMethod(method: "document_review" | "internal_engineering_review"): string {
  return method === "document_review" ? "Document review" : "Internal engineering review"
}

export function EvidenceTable({
  operator,
  scenario,
}: {
  operator: Operator
  scenario: Scenario
}) {
  const scenarioAsOfMs = Date.parse(scenario.scenarioAsOf)
  const evidence = scenario.qualificationEvidence
    .filter((e) => e.operatorId === operator.id)
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

  return (
    <Table>
      <TableCaption>
        Externally issued qualification evidence, evaluated as of {formatDate(scenario.scenarioAsOf)} — the fixed
        sample scenario time, not today&rsquo;s date. &ldquo;Verified&rdquo; describes document or internal
        engineering review of the listed record; it is not a claim of present competence or site/operating
        authorization.
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Evidence</TableHead>
          <TableHead>Scope</TableHead>
          <TableHead>Issuer</TableHead>
          <TableHead>Verification</TableHead>
          <TableHead>Valid through</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {evidence.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="tc-small text-ink-muted">
              No qualification evidence on file for this operator.
            </TableCell>
          </TableRow>
        ) : (
          evidence.map((item) => {
            const isCurrent = Date.parse(item.expiresAt) >= scenarioAsOfMs
            return (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-medium text-ink">{item.title}</span>
                  <br />
                  <span className="font-mono text-xs text-ink-muted">{item.documentNumber}</span>
                </TableCell>
                <TableCell className="tc-small text-ink-muted">{formatScope(item.scope)}</TableCell>
                <TableCell className="tc-small text-ink-muted">{item.issuerName}</TableCell>
                <TableCell className="tc-small text-ink-muted">
                  {formatVerificationMethod(item.verification.method)}
                  <br />
                  {item.verification.verifierName} · {formatDate(item.verification.verifiedAt)}
                </TableCell>
                <TableCell className="tc-tabular-nums text-ink">{formatDate(item.expiresAt)}</TableCell>
                <TableCell>
                  <Badge variant={isCurrent ? "success" : "danger"}>{isCurrent ? "Current" : "Expired"}</Badge>
                </TableCell>
              </TableRow>
            )
          })
        )}
      </TableBody>
    </Table>
  )
}
