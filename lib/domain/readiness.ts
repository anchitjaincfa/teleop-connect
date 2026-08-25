// lib/domain/readiness.ts
// Pure readiness rules: hard operational gates evaluated against a shift and
// the current mutable demo state. Safe for server and client import.

import type { DemoState } from "./state"
import type {
  ReadinessStatus,
  Scenario,
  Shift,
  ShiftId,
  SitePersonId,
} from "./types"

export type ReadinessRuleCode =
  | "SHIFT_PLANNED"
  | "MACHINE_CAPABILITY_CURRENT"
  | "HANDOFF_OWNER_ASSIGNED"
  | "ESCALATION_CONTACT_PRESENT"

export type ReadinessFindingCode =
  | "SHIFT_NOT_PLANNED"
  | "MACHINE_CAPABILITY_MISSING"
  | "MACHINE_CAPABILITY_EXPIRED"
  | "HANDOFF_OWNER_MISSING"
  | "ESCALATION_CONTACT_MISSING"

export type EffectiveShift = Shift & {
  effectiveHandoffOwnerId: SitePersonId | null
  shiftOverrideRevision: number | null
}

export type ReadinessFinding = {
  code: ReadinessFindingCode
  severity: "blocker"
  title: string
  explanation: string
  remediation: string
  referenceIds: string[]
}

export type ReadinessAssessment = {
  shiftId: ShiftId
  evaluatedAt: string
  rulesVersion: Scenario["rulesVersion"]
  status: ReadinessStatus
  passedRuleCodes: ReadinessRuleCode[]
  findings: ReadinessFinding[]
}

function findShift(scenario: Scenario, shiftId: ShiftId): Shift {
  const shift = scenario.shifts.find((s) => s.id === shiftId)
  if (!shift) {
    throw new Error(`readiness: unknown shift id "${shiftId}"`)
  }
  return shift
}

export function getEffectiveShift(
  scenario: Scenario,
  state: DemoState,
  shiftId: ShiftId,
): EffectiveShift {
  const shift = findShift(scenario, shiftId)
  const override = state.shiftOverrides[shiftId]
  return {
    ...shift,
    effectiveHandoffOwnerId: override
      ? override.handoffOwnerId
      : shift.handoffOwnerId,
    shiftOverrideRevision: override ? override.revision : null,
  }
}

export function deriveReadiness(
  scenario: Scenario,
  state: DemoState,
  shiftId: ShiftId,
): ReadinessAssessment {
  const effectiveShift = getEffectiveShift(scenario, state, shiftId)
  const findings: ReadinessFinding[] = []
  const passedRuleCodes: ReadinessRuleCode[] = []

  // Rule 1: SHIFT_PLANNED
  if (effectiveShift.lifecycle !== "planned") {
    findings.push({
      code: "SHIFT_NOT_PLANNED",
      severity: "blocker",
      title: "Shift is not planned",
      explanation: `${effectiveShift.title} is not in a planned lifecycle state.`,
      remediation: "Return to a planned sample shift.",
      referenceIds: [effectiveShift.id],
    })
  } else {
    passedRuleCodes.push("SHIFT_PLANNED")
  }

  // Rule 2: MACHINE_CAPABILITY_CURRENT
  const machine = scenario.machines.find((m) => m.id === effectiveShift.machineId)
  const capability = machine
    ? scenario.machineCapabilityEvidence.find(
        (e) => e.id === machine.capabilityEvidenceId,
      )
    : undefined

  if (!machine || !capability) {
    findings.push({
      code: "MACHINE_CAPABILITY_MISSING",
      severity: "blocker",
      title: "Machine capability record missing",
      explanation: `No machine capability record is on file for ${effectiveShift.title}.`,
      remediation:
        "Add a current task- and configuration-scoped capability record before continuing.",
      referenceIds: [effectiveShift.machineId, effectiveShift.id],
    })
  } else {
    const isScopeCurrent =
      capability.taskCode === effectiveShift.taskCode &&
      capability.configurationCode === machine.configurationCode &&
      Date.parse(capability.validThrough) >= Date.parse(effectiveShift.endsAt)

    if (!isScopeCurrent) {
      findings.push({
        code: "MACHINE_CAPABILITY_EXPIRED",
        severity: "blocker",
        title: "Machine capability record is not current through the shift",
        explanation: `The capability record for ${machine.name} does not remain valid through the end of ${effectiveShift.title}.`,
        remediation: "Review and replace the machine capability record before continuing.",
        referenceIds: [machine.id, capability.id, effectiveShift.id],
      })
    } else {
      passedRuleCodes.push("MACHINE_CAPABILITY_CURRENT")
    }
  }

  // Rule 3: HANDOFF_OWNER_ASSIGNED
  const owner = effectiveShift.effectiveHandoffOwnerId
    ? scenario.sitePeople.find((p) => p.id === effectiveShift.effectiveHandoffOwnerId)
    : undefined

  if (!owner || owner.siteId !== effectiveShift.siteId) {
    findings.push({
      code: "HANDOFF_OWNER_MISSING",
      severity: "blocker",
      title: "On-site handoff owner not assigned",
      explanation: "This shift has no named person responsible for the site handoff.",
      remediation: "Assign Maya Ortiz, the sample site operations lead.",
      referenceIds: [effectiveShift.id, effectiveShift.siteId],
    })
  } else {
    passedRuleCodes.push("HANDOFF_OWNER_ASSIGNED")
  }

  // Rule 4: ESCALATION_CONTACT_PRESENT
  const escalationContact = scenario.sitePeople.find(
    (p) => p.id === effectiveShift.escalationContactId,
  )
  if (!escalationContact || escalationContact.siteId !== effectiveShift.siteId) {
    findings.push({
      code: "ESCALATION_CONTACT_MISSING",
      severity: "blocker",
      title: "Site escalation contact missing",
      explanation: `${effectiveShift.title} has no valid site escalation contact on file.`,
      remediation: "Add a current escalation contact from this site before continuing.",
      referenceIds: [effectiveShift.id, effectiveShift.siteId],
    })
  } else {
    passedRuleCodes.push("ESCALATION_CONTACT_PRESENT")
  }

  return {
    shiftId,
    evaluatedAt: scenario.scenarioAsOf,
    rulesVersion: scenario.rulesVersion,
    status: findings.length === 0 ? "ready_for_request" : "blocked",
    passedRuleCodes,
    findings,
  }
}
