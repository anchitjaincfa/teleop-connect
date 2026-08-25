import { notFound } from "next/navigation"
import { DispatchWorkflow } from "@/components/dispatch/dispatch-workflow"
import { getShiftById } from "@/lib/data/repository"

export default async function DispatchPage({
  params,
}: {
  params: Promise<{ shiftId: string }>
}) {
  const { shiftId } = await params
  const shift = getShiftById(shiftId)

  if (!shift) {
    notFound()
  }

  return <DispatchWorkflow shiftId={shift.id} />
}
