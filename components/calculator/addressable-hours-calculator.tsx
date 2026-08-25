"use client"

import { useMemo, useState } from "react"
import { calculateAddressableHours } from "@/lib/domain/calculator"
import type { CalculatorDefaults } from "@/lib/domain/types"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { SampleLabel } from "@/components/demo/sample-label"

const EXCLUSIONS = [
  "Weather",
  "Materials",
  "Maintenance",
  "Site access",
  "Task sequencing",
  "Safety",
  "Retrofit",
  "Connectivity",
  "Supervision",
  "Training",
  "Insurance",
  "Overtime",
  "Taxes",
  "Fees",
]

function formatMoney(minor: number, currency: string): string {
  return (minor / 100).toLocaleString("en-US", {
    style: "currency",
    currency,
  })
}

export function AddressableHoursCalculator({
  defaults,
}: {
  defaults: CalculatorDefaults
}) {
  const [scheduledHoursPerMonth, setScheduledHoursPerMonth] = useState(
    defaults.scheduledHoursPerMonth,
  )
  const [idleHoursPerMonth, setIdleHoursPerMonth] = useState(defaults.idleHoursPerMonth)
  const [staffingAttributablePercent, setStaffingAttributablePercent] = useState(
    defaults.staffingAttributablePercent,
  )
  const [operationallyCoverablePercent, setOperationallyCoverablePercent] = useState(
    defaults.operationallyCoverablePercent,
  )
  const [valuePerHourDollars, setValuePerHourDollars] = useState(
    defaults.illustrativeValuePerHourMinor / 100,
  )

  const result = useMemo(
    () =>
      calculateAddressableHours({
        scheduledHoursPerMonth,
        idleHoursPerMonth,
        staffingAttributablePercent,
        operationallyCoverablePercent,
        illustrativeValuePerHourMinor: Math.round(valuePerHourDollars * 100),
        currency: defaults.currency,
        monthsPerYear: 12,
      }),
    [
      scheduledHoursPerMonth,
      idleHoursPerMonth,
      staffingAttributablePercent,
      operationallyCoverablePercent,
      valuePerHourDollars,
      defaults.currency,
    ],
  )

  const inputClassName =
    "h-10 rounded-md border border-line-strong bg-surface px-3 tc-body text-ink tc-tabular-nums"

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Addressable-hours calculator</CardTitle>
          <SampleLabel text="Scenario estimate" />
        </div>
        <CardDescription>
          A sample sensitivity model for one site&rsquo;s idle machine time.
          Edit any input to see how the estimate changes. It is not measured
          production, savings, or a quote.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 tc-small text-ink-muted">
            Scheduled hours / month (context only)
            <input
              type="number"
              min={0}
              step={1}
              value={scheduledHoursPerMonth}
              onChange={(e) => setScheduledHoursPerMonth(Number(e.target.value))}
              className={inputClassName}
            />
          </label>
          <label className="flex flex-col gap-1 tc-small text-ink-muted">
            Idle hours / month
            <input
              type="number"
              min={0}
              step={1}
              value={idleHoursPerMonth}
              onChange={(e) => setIdleHoursPerMonth(Number(e.target.value))}
              className={inputClassName}
            />
          </label>
          <label className="flex flex-col gap-1 tc-small text-ink-muted">
            Share attributable to staffing (%)
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={staffingAttributablePercent}
              onChange={(e) => setStaffingAttributablePercent(Number(e.target.value))}
              className={inputClassName}
            />
          </label>
          <label className="flex flex-col gap-1 tc-small text-ink-muted">
            Operationally coverable (%)
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={operationallyCoverablePercent}
              onChange={(e) => setOperationallyCoverablePercent(Number(e.target.value))}
              className={inputClassName}
            />
          </label>
          <label className="flex flex-col gap-1 tc-small text-ink-muted sm:col-span-2">
            Illustrative value per hour ({defaults.currency})
            <input
              type="number"
              min={0}
              step={0.01}
              value={valuePerHourDollars}
              onChange={(e) => setValuePerHourDollars(Number(e.target.value))}
              className={`${inputClassName} w-full max-w-[200px]`}
            />
          </label>
        </div>

        <p className="tc-small font-mono text-ink-muted">
          idle hours × staffing-attributable % × coverable % = potentially
          addressable hours/month
        </p>

        <div className="grid grid-cols-1 gap-6 border-t border-line pt-5 sm:grid-cols-[minmax(0,1fr)_260px]">
          <div className="flex flex-col gap-4">
            <div>
              <p className="tc-kicker text-ink-muted">
                Potentially addressable hours / month
              </p>
              <p className="tc-metric text-ink">
                {result.potentiallyAddressableHoursPerMonth.toFixed(1)} h
              </p>
            </div>
            <div>
              <p className="tc-small text-ink-muted">
                Illustrative value sensitivity — not savings, ROI, or a quote
              </p>
              <p className="tc-body tc-tabular-nums text-ink">
                {formatMoney(result.illustrativeValuePerMonthMinor, result.currency)} / month
                {" · "}
                {formatMoney(result.illustrativeValuePerYearMinor, result.currency)} / year
              </p>
            </div>
          </div>

          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="tc-kicker text-ink-muted">Not included</p>
            <ul className="tc-small mt-2 flex flex-col gap-1 text-ink-muted">
              {EXCLUSIONS.map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
