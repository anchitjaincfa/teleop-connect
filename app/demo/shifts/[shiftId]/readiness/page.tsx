import { ReadinessWorkflow } from "@/components/readiness/readiness-workflow"

export default async function ShiftReadinessPage({
  params,
}: {
  params: Promise<{ shiftId: string }>
}) {
  const { shiftId } = await params

  return <ReadinessWorkflow shiftId={shiftId} />
}
