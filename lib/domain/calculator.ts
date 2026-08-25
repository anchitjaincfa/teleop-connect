// lib/domain/calculator.ts
// Pure addressable-hours calculator. Output is an explicit scenario estimate
// with the formula/units exposed, never a savings figure, ROI, or quote.
// Safe for server and client import.

import type { CalculatorDefaults, CurrencyCode } from "./types"

export type CalculatorInput = Omit<CalculatorDefaults, "monthsPerYear"> & {
  monthsPerYear: 12
}

export type CalculatorResult = {
  potentiallyAddressableHoursPerMonth: number
  illustrativeValuePerMonthMinor: number
  illustrativeValuePerYearMinor: number
  currency: CurrencyCode
}

export function calculateAddressableHours(input: CalculatorInput): CalculatorResult {
  const rawHoursPerMonth =
    input.idleHoursPerMonth *
    (input.staffingAttributablePercent / 100) *
    (input.operationallyCoverablePercent / 100)

  const potentiallyAddressableHoursPerMonth = Math.round(rawHoursPerMonth * 10) / 10

  const illustrativeValuePerMonthMinor = Math.round(
    potentiallyAddressableHoursPerMonth * input.illustrativeValuePerHourMinor,
  )

  const illustrativeValuePerYearMinor = Math.round(
    illustrativeValuePerMonthMinor * input.monthsPerYear,
  )

  return {
    potentiallyAddressableHoursPerMonth,
    illustrativeValuePerMonthMinor,
    illustrativeValuePerYearMinor,
    currency: input.currency,
  }
}
