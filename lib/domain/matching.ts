// lib/domain/matching.ts
// Pure operator-matching rules: hard eligibility gates first (deterministic
// pass/fail with stable reason codes), then deterministic ranking of only the
// eligible operators. No opaque or probabilistic scoring. Eligibility does
// not depend on mutable DemoState. Safe for server and client import.

import type {
  AvailabilityWindow,
  Operator,
  OperatorId,
  QualificationEvidence,
  QualificationRequirement,
  RequirementScope,
  Scenario,
  Shift,
  ShiftId,
  TrainingCompletion,
  TrainingModule,
} from "./types"

export type EligibilityReasonCode =
  | "AVAILABLE_FULL_SHIFT"
  | "AVAILABILITY_NOT_FULL_SHIFT"
  | "REQUIRED_EVIDENCE_CURRENT"
  | "REQUIRED_EVIDENCE_MISSING"
  | "REQUIRED_EVIDENCE_EXPIRED"
  | "REQUIRED_TRAINING_COMPLETE"
  | "REQUIRED_TRAINING_NOT_COMPLETE"

export type EligibilityReason = {
  code: EligibilityReasonCode
  passed: boolean
  label: string
  requirementId: QualificationRequirement["id"] | null
  evidenceId: QualificationEvidence["id"] | null
  trainingModuleId: TrainingModule["id"] | null
  trainingCompletionId: TrainingCompletion["id"] | null
  availabilityWindowId: AvailabilityWindow["id"] | null
}

export type EligibilityDecision = {
  shiftId: ShiftId
  operatorId: OperatorId
  evaluatedAt: string
  eligible: boolean
  reasons: EligibilityReason[]
}

export type RankedOperatorMatch = {
  rank: number
  operatorId: OperatorId
  decision: EligibilityDecision
  relevantMachineTaskHours: number
  remotePlatformHours: number
  requestedRateMinor: number
}

export type MatchResult = {
  shiftId: ShiftId
  eligible: RankedOperatorMatch[]
  ineligible: EligibilityDecision[]
  noMatchNextAction: string | null
}

function findShift(scenario: Scenario, shiftId: ShiftId): Shift {
  const shift = scenario.shifts.find((s) => s.id === shiftId)
  if (!shift) {
    throw new Error(`matching: unknown shift id "${shiftId}"`)
  }
  return shift
}

function findOperator(scenario: Scenario, operatorId: OperatorId): Operator {
  const operator = scenario.operators.find((o) => o.id === operatorId)
  if (!operator) {
    throw new Error(`matching: unknown operator id "${operatorId}"`)
  }
  return operator
}

function scopeEquals(a: RequirementScope, b: RequirementScope): boolean {
  return (
    a.equipmentClass === b.equipmentClass &&
    a.manufacturer === b.manufacturer &&
    a.model === b.model &&
    a.remotePlatform === b.remotePlatform &&
    a.taskCode === b.taskCode
  )
}

export function evaluateOperatorEligibility(
  scenario: Scenario,
  shiftId: ShiftId,
  operatorId: OperatorId,
): EligibilityDecision {
  const shift = findShift(scenario, shiftId)
  const operator = findOperator(scenario, operatorId)
  const scenarioAsOfMs = Date.parse(scenario.scenarioAsOf)
  const shiftStartMs = Date.parse(shift.startsAt)
  const shiftEndMs = Date.parse(shift.endsAt)
  const reasons: EligibilityReason[] = []

  // Availability
  const coveringWindows = operator.availability
    .filter(
      (w) => Date.parse(w.startsAt) <= shiftStartMs && Date.parse(w.endsAt) >= shiftEndMs,
    )
    .sort((a, b) => {
      const startDiff = Date.parse(a.startsAt) - Date.parse(b.startsAt)
      if (startDiff !== 0) return startDiff
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    })

  if (coveringWindows.length > 0) {
    reasons.push({
      code: "AVAILABLE_FULL_SHIFT",
      passed: true,
      label: "Available for the full shift",
      requirementId: null,
      evidenceId: null,
      trainingModuleId: null,
      trainingCompletionId: null,
      availabilityWindowId: coveringWindows[0].id,
    })
  } else {
    reasons.push({
      code: "AVAILABILITY_NOT_FULL_SHIFT",
      passed: false,
      label: "Availability does not cover the full shift",
      requirementId: null,
      evidenceId: null,
      trainingModuleId: null,
      trainingCompletionId: null,
      availabilityWindowId: null,
    })
  }

  // Qualification requirements, in shift array order
  for (const requirementId of shift.qualificationRequirementIds) {
    const requirement = scenario.qualificationRequirements.find(
      (r) => r.id === requirementId,
    )
    if (!requirement) {
      throw new Error(`matching: unknown qualification requirement "${requirementId}"`)
    }

    const scopedCandidates = scenario.qualificationEvidence.filter(
      (e) =>
        e.operatorId === operatorId &&
        e.evidenceCode === requirement.evidenceCode &&
        scopeEquals(e.scope, requirement.scope) &&
        e.verification.status === "verified" &&
        Date.parse(e.issuedAt) <= scenarioAsOfMs &&
        Date.parse(e.verification.verifiedAt) <= scenarioAsOfMs,
    )

    const currentCandidates = scopedCandidates
      .filter((e) => Date.parse(e.expiresAt) >= shiftEndMs)
      .sort((a, b) => {
        const expiryDiff = Date.parse(b.expiresAt) - Date.parse(a.expiresAt)
        if (expiryDiff !== 0) return expiryDiff
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
      })

    if (currentCandidates.length > 0) {
      reasons.push({
        code: "REQUIRED_EVIDENCE_CURRENT",
        passed: true,
        label: `Current evidence · ${requirement.label}`,
        requirementId,
        evidenceId: currentCandidates[0].id,
        trainingModuleId: null,
        trainingCompletionId: null,
        availabilityWindowId: null,
      })
      continue
    }

    const expiredCandidates = scopedCandidates
      .slice()
      .sort((a, b) => {
        const expiryDiff = Date.parse(b.expiresAt) - Date.parse(a.expiresAt)
        if (expiryDiff !== 0) return expiryDiff
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
      })

    if (expiredCandidates.length > 0) {
      reasons.push({
        code: "REQUIRED_EVIDENCE_EXPIRED",
        passed: false,
        label: `Expired evidence · ${requirement.label}`,
        requirementId,
        evidenceId: expiredCandidates[0].id,
        trainingModuleId: null,
        trainingCompletionId: null,
        availabilityWindowId: null,
      })
    } else {
      reasons.push({
        code: "REQUIRED_EVIDENCE_MISSING",
        passed: false,
        label: `Missing evidence · ${requirement.label}`,
        requirementId,
        evidenceId: null,
        trainingModuleId: null,
        trainingCompletionId: null,
        availabilityWindowId: null,
      })
    }
  }

  // Required training modules, in shift array order
  for (const moduleId of shift.requiredTrainingModuleIds) {
    const trainingModule = scenario.trainingModules.find((m) => m.id === moduleId)
    if (!trainingModule) {
      throw new Error(`matching: unknown training module "${moduleId}"`)
    }

    const completions = scenario.trainingCompletions
      .filter(
        (c) =>
          c.operatorId === operatorId &&
          c.moduleId === moduleId &&
          c.moduleRevision === trainingModule.revision &&
          c.status === "passed" &&
          c.scorePercent >= trainingModule.passingScorePercent &&
          Date.parse(c.completedAt) <= scenarioAsOfMs,
      )
      .sort((a, b) => {
        const completedDiff = Date.parse(b.completedAt) - Date.parse(a.completedAt)
        if (completedDiff !== 0) return completedDiff
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
      })

    if (completions.length > 0) {
      reasons.push({
        code: "REQUIRED_TRAINING_COMPLETE",
        passed: true,
        label: `Training complete · ${trainingModule.title}`,
        requirementId: null,
        evidenceId: null,
        trainingModuleId: moduleId,
        trainingCompletionId: completions[0].id,
        availabilityWindowId: null,
      })
    } else {
      reasons.push({
        code: "REQUIRED_TRAINING_NOT_COMPLETE",
        passed: false,
        label: `Training incomplete · ${trainingModule.title}`,
        requirementId: null,
        evidenceId: null,
        trainingModuleId: moduleId,
        trainingCompletionId: null,
        availabilityWindowId: null,
      })
    }
  }

  return {
    shiftId,
    operatorId,
    evaluatedAt: scenario.scenarioAsOf,
    eligible: reasons.every((r) => r.passed),
    reasons,
  }
}

function sumExperienceHours(
  operator: Operator,
  predicate: (row: Operator["experience"][number]) => boolean,
): number {
  return operator.experience
    .filter(predicate)
    .reduce((total, row) => total + row.hours, 0)
}

export function getMatchResult(scenario: Scenario, shiftId: ShiftId): MatchResult {
  const shift = findShift(scenario, shiftId)
  const machine = scenario.machines.find((m) => m.id === shift.machineId)
  if (!machine) {
    throw new Error(`matching: unknown machine id "${shift.machineId}"`)
  }

  const decisions = scenario.operators.map((operator) =>
    evaluateOperatorEligibility(scenario, shiftId, operator.id),
  )

  const ineligible = decisions.filter((d) => !d.eligible)

  const eligibleRows = decisions
    .filter((d) => d.eligible)
    .map((decision) => {
      const operator = findOperator(scenario, decision.operatorId)
      const relevantMachineTaskHours = sumExperienceHours(
        operator,
        (row) =>
          row.equipmentClass === machine.equipmentClass &&
          row.model === machine.model &&
          row.remotePlatform === machine.remotePlatform &&
          row.taskCode === shift.taskCode,
      )
      const remotePlatformHours = sumExperienceHours(
        operator,
        (row) =>
          row.equipmentClass === "remote_console" &&
          row.remotePlatform === machine.remotePlatform,
      )
      return {
        decision,
        operatorId: decision.operatorId,
        relevantMachineTaskHours,
        remotePlatformHours,
        requestedRateMinor: operator.requestedRateMinor,
      }
    })

  eligibleRows.sort((a, b) => {
    if (a.relevantMachineTaskHours !== b.relevantMachineTaskHours) {
      return b.relevantMachineTaskHours - a.relevantMachineTaskHours
    }
    if (a.remotePlatformHours !== b.remotePlatformHours) {
      return b.remotePlatformHours - a.remotePlatformHours
    }
    if (a.requestedRateMinor !== b.requestedRateMinor) {
      return a.requestedRateMinor - b.requestedRateMinor
    }
    return a.operatorId < b.operatorId ? -1 : a.operatorId > b.operatorId ? 1 : 0
  })

  const eligible: RankedOperatorMatch[] = eligibleRows.map((row, index) => ({
    rank: index + 1,
    operatorId: row.operatorId,
    decision: row.decision,
    relevantMachineTaskHours: row.relevantMachineTaskHours,
    remotePlatformHours: row.remotePlatformHours,
    requestedRateMinor: row.requestedRateMinor,
  }))

  return {
    shiftId,
    eligible,
    ineligible,
    noMatchNextAction: eligible.length === 0 ? shift.noMatchNextAction : null,
  }
}
