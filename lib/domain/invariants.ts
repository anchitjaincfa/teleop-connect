// lib/domain/invariants.ts
// Build/prerender-time integrity assertion for the frozen scenario. Throws a
// descriptive error on any duplicate ID, broken reference, or impossible
// seed state (e.g. the truth table in codex-round4.md section 3.10 not
// actually holding given the rule engine). Intended to be called from a
// server component so a broken seed fails the Vercel build loudly.

import { calculateAddressableHours } from "./calculator"
import { getMatchResult } from "./matching"
import { deriveReadiness } from "./readiness"
import { executeDemoCommand, initialDemoState } from "./state"
import type { Scenario } from "./types"
import { scenarioExpectations } from "../data/fixtures"

function fail(message: string): never {
  throw new Error(`assertScenarioIntegrity: ${message}`)
}

function assertUnique(ids: string[], label: string): void {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) fail(`duplicate ${label} id "${id}"`)
    seen.add(id)
  }
}

function assertIso(value: string, label: string): void {
  if (Number.isNaN(Date.parse(value))) fail(`invalid ISO timestamp for ${label}: "${value}"`)
}

export function assertScenarioIntegrity(scenario: Scenario): void {
  // ---------------------------------------------------------------------
  // 1. Duplicate IDs within every entity collection.
  // ---------------------------------------------------------------------
  assertUnique(scenario.companies.map((c) => c.id), "company")
  assertUnique(scenario.sites.map((s) => s.id), "site")
  assertUnique(scenario.sitePeople.map((p) => p.id), "site person")
  assertUnique(scenario.machines.map((m) => m.id), "machine")
  assertUnique(
    scenario.machineCapabilityEvidence.map((e) => e.id),
    "machine capability evidence",
  )
  assertUnique(
    scenario.qualificationRequirements.map((r) => r.id),
    "qualification requirement",
  )
  assertUnique(scenario.shifts.map((s) => s.id), "shift")
  assertUnique(scenario.operators.map((o) => o.id), "operator")
  assertUnique(
    scenario.operators.flatMap((o) => o.availability.map((w) => w.id)),
    "availability window",
  )
  assertUnique(
    scenario.qualificationEvidence.map((e) => e.id),
    "qualification evidence",
  )
  assertUnique(scenario.trainingModules.map((m) => m.id), "training module")
  assertUnique(scenario.trainingCompletions.map((c) => c.id), "training completion")
  assertUnique(scenario.checklistItems.map((c) => c.id), "checklist item")
  assertUnique(scenario.stopWorkRules.map((r) => r.id), "stop-work rule")

  // ---------------------------------------------------------------------
  // 2. Broken references.
  // ---------------------------------------------------------------------
  const companyIds = new Set(scenario.companies.map((c) => c.id))
  const siteIds = new Set(scenario.sites.map((s) => s.id))
  const sitePersonIds = new Set(scenario.sitePeople.map((p) => p.id))
  const machineIds = new Set(scenario.machines.map((m) => m.id))
  const machineCapabilityIds = new Set(scenario.machineCapabilityEvidence.map((e) => e.id))
  const requirementIds = new Set(scenario.qualificationRequirements.map((r) => r.id))
  const operatorIds = new Set(scenario.operators.map((o) => o.id))
  const trainingModuleIds = new Set(scenario.trainingModules.map((m) => m.id))
  const checklistItemIds = new Set(scenario.checklistItems.map((c) => c.id))
  const stopWorkRuleIds = new Set(scenario.stopWorkRules.map((r) => r.id))

  for (const site of scenario.sites) {
    if (!companyIds.has(site.companyId)) {
      fail(`site "${site.id}" references unknown company "${site.companyId}"`)
    }
  }
  for (const person of scenario.sitePeople) {
    if (!siteIds.has(person.siteId)) {
      fail(`site person "${person.id}" references unknown site "${person.siteId}"`)
    }
  }
  for (const machine of scenario.machines) {
    if (!companyIds.has(machine.companyId)) {
      fail(`machine "${machine.id}" references unknown company "${machine.companyId}"`)
    }
    if (!siteIds.has(machine.siteId)) {
      fail(`machine "${machine.id}" references unknown site "${machine.siteId}"`)
    }
    if (!machineCapabilityIds.has(machine.capabilityEvidenceId)) {
      fail(
        `machine "${machine.id}" references unknown capability evidence "${machine.capabilityEvidenceId}"`,
      )
    }
  }
  for (const evidence of scenario.machineCapabilityEvidence) {
    if (!machineIds.has(evidence.machineId)) {
      fail(
        `machine capability evidence "${evidence.id}" references unknown machine "${evidence.machineId}"`,
      )
    }
    assertIso(evidence.issuedAt, `machine capability evidence "${evidence.id}".issuedAt`)
    assertIso(evidence.validThrough, `machine capability evidence "${evidence.id}".validThrough`)
    if (Date.parse(evidence.issuedAt) > Date.parse(evidence.validThrough)) {
      fail(`machine capability evidence "${evidence.id}" issuedAt is after validThrough`)
    }
  }
  for (const shift of scenario.shifts) {
    if (!companyIds.has(shift.companyId)) {
      fail(`shift "${shift.id}" references unknown company "${shift.companyId}"`)
    }
    if (!siteIds.has(shift.siteId)) {
      fail(`shift "${shift.id}" references unknown site "${shift.siteId}"`)
    }
    if (!machineIds.has(shift.machineId)) {
      fail(`shift "${shift.id}" references unknown machine "${shift.machineId}"`)
    }
    if (shift.handoffOwnerId !== null && !sitePersonIds.has(shift.handoffOwnerId)) {
      fail(`shift "${shift.id}" references unknown handoff owner "${shift.handoffOwnerId}"`)
    }
    if (!sitePersonIds.has(shift.escalationContactId)) {
      fail(
        `shift "${shift.id}" references unknown escalation contact "${shift.escalationContactId}"`,
      )
    }
    for (const reqId of shift.qualificationRequirementIds) {
      if (!requirementIds.has(reqId)) {
        fail(`shift "${shift.id}" references unknown qualification requirement "${reqId}"`)
      }
    }
    for (const moduleId of shift.requiredTrainingModuleIds) {
      if (!trainingModuleIds.has(moduleId)) {
        fail(`shift "${shift.id}" references unknown training module "${moduleId}"`)
      }
    }
    for (const itemId of shift.checklistItemIds) {
      if (!checklistItemIds.has(itemId)) {
        fail(`shift "${shift.id}" references unknown checklist item "${itemId}"`)
      }
    }
    for (const ruleId of shift.stopWorkRuleIds) {
      if (!stopWorkRuleIds.has(ruleId)) {
        fail(`shift "${shift.id}" references unknown stop-work rule "${ruleId}"`)
      }
    }
    assertIso(shift.startsAt, `shift "${shift.id}".startsAt`)
    assertIso(shift.endsAt, `shift "${shift.id}".endsAt`)
    if (Date.parse(shift.startsAt) >= Date.parse(shift.endsAt)) {
      fail(`shift "${shift.id}" startsAt is not before endsAt`)
    }
  }
  for (const operator of scenario.operators) {
    if (!companyIds.has(operator.supplierCompanyId)) {
      fail(
        `operator "${operator.id}" references unknown supplier company "${operator.supplierCompanyId}"`,
      )
    }
    if (!Number.isInteger(operator.requestedRateMinor) || operator.requestedRateMinor < 0) {
      fail(`operator "${operator.id}" has a non-integer or negative requestedRateMinor`)
    }
    for (const window of operator.availability) {
      assertIso(window.startsAt, `operator "${operator.id}" availability "${window.id}".startsAt`)
      assertIso(window.endsAt, `operator "${operator.id}" availability "${window.id}".endsAt`)
      if (Date.parse(window.startsAt) >= Date.parse(window.endsAt)) {
        fail(`operator "${operator.id}" availability "${window.id}" startsAt is not before endsAt`)
      }
    }
  }
  for (const evidence of scenario.qualificationEvidence) {
    if (!operatorIds.has(evidence.operatorId)) {
      fail(`qualification evidence "${evidence.id}" references unknown operator "${evidence.operatorId}"`)
    }
    assertIso(evidence.issuedAt, `qualification evidence "${evidence.id}".issuedAt`)
    assertIso(evidence.expiresAt, `qualification evidence "${evidence.id}".expiresAt`)
    assertIso(
      evidence.verification.verifiedAt,
      `qualification evidence "${evidence.id}".verification.verifiedAt`,
    )
    if (Date.parse(evidence.issuedAt) > Date.parse(evidence.expiresAt)) {
      fail(`qualification evidence "${evidence.id}" issuedAt is after expiresAt`)
    }
  }
  for (const completion of scenario.trainingCompletions) {
    if (!operatorIds.has(completion.operatorId)) {
      fail(`training completion "${completion.id}" references unknown operator "${completion.operatorId}"`)
    }
    const trainingModule = scenario.trainingModules.find((m) => m.id === completion.moduleId)
    if (!trainingModule) {
      fail(`training completion "${completion.id}" references unknown module "${completion.moduleId}"`)
    }
    if (trainingModule.revision !== completion.moduleRevision) {
      fail(
        `training completion "${completion.id}" moduleRevision does not match module "${completion.moduleId}"`,
      )
    }
    assertIso(completion.completedAt, `training completion "${completion.id}".completedAt`)
  }

  // ---------------------------------------------------------------------
  // 3. Calculator defaults sanity (money units, percentage ranges).
  // ---------------------------------------------------------------------
  const defaults = scenario.calculatorDefaults
  if (defaults.scheduledHoursPerMonth < 0) fail("calculatorDefaults.scheduledHoursPerMonth is negative")
  if (defaults.idleHoursPerMonth < 0) fail("calculatorDefaults.idleHoursPerMonth is negative")
  if (defaults.staffingAttributablePercent < 0 || defaults.staffingAttributablePercent > 100) {
    fail("calculatorDefaults.staffingAttributablePercent out of 0-100 range")
  }
  if (defaults.operationallyCoverablePercent < 0 || defaults.operationallyCoverablePercent > 100) {
    fail("calculatorDefaults.operationallyCoverablePercent out of 0-100 range")
  }
  if (!Number.isInteger(defaults.illustrativeValuePerHourMinor) || defaults.illustrativeValuePerHourMinor < 0) {
    fail("calculatorDefaults.illustrativeValuePerHourMinor must be a nonnegative integer")
  }

  // ---------------------------------------------------------------------
  // 4. Impossible seed state: execute the actual rule engine and canonical
  //    command sequence, and compare against the frozen truth table. This
  //    intentionally does not duplicate a hand-written packet fixture.
  // ---------------------------------------------------------------------
  for (const shift of scenario.shifts) {
    const assessment = deriveReadiness(scenario, initialDemoState, shift.id)
    const expectedStatus = scenarioExpectations.initialReadinessByShift[shift.id]
    if (assessment.status !== expectedStatus) {
      fail(
        `initial readiness for "${shift.id}" is "${assessment.status}", expected "${expectedStatus}"`,
      )
    }
    const expectedCodes = scenarioExpectations.initialFindingCodesByShift[shift.id]
    const actualCodes = assessment.findings.map((f) => f.code)
    if (JSON.stringify(actualCodes) !== JSON.stringify(expectedCodes)) {
      fail(
        `initial finding codes for "${shift.id}" are ${JSON.stringify(actualCodes)}, expected ${JSON.stringify(expectedCodes)}`,
      )
    }

    const match = getMatchResult(scenario, shift.id)
    const expectedEligible = scenarioExpectations.eligibleOperatorIdsByShift[shift.id]
    const actualEligible = match.eligible.map((m) => m.operatorId)
    if (JSON.stringify(actualEligible) !== JSON.stringify(expectedEligible)) {
      fail(
        `eligible operators for "${shift.id}" are ${JSON.stringify(actualEligible)}, expected ${JSON.stringify(expectedEligible)}`,
      )
    }
    const expectedIneligible = scenarioExpectations.ineligibleReasonCodesByShift[shift.id]
    for (const decision of match.ineligible) {
      const expectedReasonCodes = expectedIneligible[decision.operatorId]
      const actualReasonCodes = decision.reasons.filter((r) => !r.passed).map((r) => r.code)
      if (!expectedReasonCodes) {
        fail(`unexpected ineligible operator "${decision.operatorId}" for "${shift.id}"`)
      }
      if (JSON.stringify(actualReasonCodes) !== JSON.stringify(expectedReasonCodes)) {
        fail(
          `ineligible reason codes for "${decision.operatorId}" on "${shift.id}" are ${JSON.stringify(actualReasonCodes)}, expected ${JSON.stringify(expectedReasonCodes)}`,
        )
      }
    }
  }

  // Canonical golden-path command sequence against the remediable shift.
  const shiftId = scenarioExpectations.remediatedShiftId
  const ownerId = scenarioExpectations.remediationOwnerId

  const r1 = executeDemoCommand(scenario, initialDemoState, {
    type: "assign_handoff_owner",
    shiftId,
    ownerId,
  })
  if (!r1.ok || r1.state.revision !== 1) {
    fail("canonical assign_handoff_owner did not succeed at revision 1")
  }
  const remediated = deriveReadiness(scenario, r1.state, shiftId)
  if (remediated.status !== scenarioExpectations.remediatedReadiness) {
    fail(
      `remediated readiness for "${shiftId}" is "${remediated.status}", expected "${scenarioExpectations.remediatedReadiness}"`,
    )
  }

  const r2 = executeDemoCommand(scenario, r1.state, {
    type: "create_coverage_request",
    shiftId,
  })
  if (!r2.ok || r2.state.revision !== 2) {
    fail("canonical create_coverage_request did not succeed at revision 2")
  }
  const request = r2.state.coverageRequests[shiftId]
  if (!request || request.id !== `request_${shiftId}_r2`) {
    fail(`canonical coverage request id mismatch for "${shiftId}"`)
  }

  const selectedOperatorId = scenarioExpectations.eligibleOperatorIdsByShift[shiftId][0]
  const r3 = executeDemoCommand(scenario, r2.state, {
    type: "select_operator",
    shiftId,
    operatorId: selectedOperatorId,
  })
  if (!r3.ok || r3.state.revision !== 3) {
    fail("canonical select_operator did not succeed at revision 3")
  }

  const r4 = executeDemoCommand(scenario, r3.state, { type: "prepare_packet", shiftId })
  if (!r4.ok || r4.state.revision !== 4) {
    fail("canonical prepare_packet did not succeed at revision 4")
  }
  const packet = r4.state.dispatchPackets[shiftId]
  if (!packet || packet.id !== `packet_${shiftId}_r4`) {
    fail(`canonical dispatch packet id mismatch for "${shiftId}"`)
  }

  const r5 = executeDemoCommand(scenario, r4.state, {
    type: "acknowledge_packet",
    shiftId,
    role: "coordinator",
  })
  if (!r5.ok || r5.state.revision !== 5) {
    fail("canonical acknowledge_packet did not succeed at revision 5")
  }
  const ackId = `ack_${packet.id}_coordinator`
  const hasAck = r5.state.acknowledgements.some((a) => a.id === ackId)
  if (!hasAck) {
    fail(`canonical acknowledgement "${ackId}" was not recorded`)
  }

  // Calculator arithmetic must match the frozen expectation exactly.
  const calcResult = calculateAddressableHours(scenario.calculatorDefaults)
  if (JSON.stringify(calcResult) !== JSON.stringify(scenarioExpectations.calculatorResult)) {
    fail(
      `calculator result ${JSON.stringify(calcResult)} does not match expected ${JSON.stringify(scenarioExpectations.calculatorResult)}`,
    )
  }
}
