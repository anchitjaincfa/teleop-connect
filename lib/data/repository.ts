// lib/data/repository.ts
// A thin, read-only facade of typed selector functions over the frozen
// scenario fixture. Not a generic CRUD/ORM abstraction. Safe for server and
// client import.

import { getMatchResult } from "../domain/matching"
import type { RankedOperatorMatch } from "../domain/matching"
import type { Operator, Scenario, Shift } from "../domain/types"
import { scenario } from "./fixtures"

export function getScenario(): Scenario {
  return scenario
}

export function listShifts(): readonly Shift[] {
  return scenario.shifts
}

export function getShiftById(id: string): Shift | undefined {
  return scenario.shifts.find((shift) => shift.id === id)
}

export function listOperators(): readonly Operator[] {
  return scenario.operators
}

export function getOperatorById(id: string): Operator | undefined {
  return scenario.operators.find((operator) => operator.id === id)
}

export function getEligibleOperators(shiftId: string): readonly RankedOperatorMatch[] {
  const shift = getShiftById(shiftId)
  if (!shift) return []
  return getMatchResult(scenario, shift.id).eligible
}
