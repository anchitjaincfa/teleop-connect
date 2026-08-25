import type { ReactNode } from "react"
import { DemoProvider } from "@/components/demo/demo-provider"
import { DemoShell } from "@/components/demo/demo-shell"
import { getScenario } from "@/lib/data/repository"
import { assertScenarioIntegrity } from "@/lib/domain/invariants"

export default function DemoLayout({ children }: { children: ReactNode }) {
  // Run the fixture/rule invariant check at prerender time, unconditionally.
  assertScenarioIntegrity(getScenario())

  return (
    <DemoProvider>
      <DemoShell>{children}</DemoShell>
    </DemoProvider>
  )
}
