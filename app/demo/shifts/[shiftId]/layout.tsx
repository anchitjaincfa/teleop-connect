import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { ShiftStepNav } from "@/components/demo/demo-shell"
import { getShiftById, listShifts } from "@/lib/data/repository"

export function generateStaticParams() {
  return listShifts().map((shift) => ({ shiftId: shift.id }))
}

export const dynamicParams = false

export default async function ShiftLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ shiftId: string }>
}) {
  const { shiftId } = await params
  const shift = getShiftById(shiftId)

  if (!shift) {
    notFound()
  }

  return (
    <div className="flex flex-col gap-6">
      <ShiftStepNav shiftId={shift.id} />
      {children}
    </div>
  )
}
