// app/demo/shifts/[shiftId]/matches/page.tsx
// Server component. Next 16 async params. The parent shift layout
// (`app/demo/shifts/[shiftId]/layout.tsx`, owned by Agent C) already
// validates `shiftId` and calls `notFound()` on a miss, and already renders
// the 3-step shift nav around this page's output — so this file only needs
// to narrow the route param to the literal `ShiftId` type before handing it
// to the client-independent match shortlist.

import { notFound } from "next/navigation"
import { MatchShortlist } from "@/components/matches/match-shortlist"
import { getShiftById } from "@/lib/data/repository"

export default async function MatchesPage({
  params,
}: {
  params: Promise<{ shiftId: string }>
}) {
  const { shiftId } = await params
  const shift = getShiftById(shiftId)

  if (!shift) {
    notFound()
  }

  return <MatchShortlist shiftId={shift.id} />
}
