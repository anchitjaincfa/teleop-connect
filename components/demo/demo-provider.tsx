"use client"

import * as React from "react"
import {
  DEMO_STORAGE_KEY,
  executeDemoCommand,
  initialDemoState,
  parseDemoState,
  type CommandResult,
  type DemoCommand,
  type DemoState,
} from "@/lib/domain/state"
import { getScenario } from "@/lib/data/repository"
import type { Scenario } from "@/lib/domain/types"

export type DemoContextValue = {
  scenario: Scenario
  state: DemoState
  hydrated: boolean
  execute: (command: DemoCommand) => CommandResult
}

const DemoContext = React.createContext<DemoContextValue | null>(null)

export function DemoProvider({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  const scenario = React.useMemo(() => getScenario(), [])
  const [state, setState] = React.useState<DemoState>(initialDemoState)
  const [hydrated, setHydrated] = React.useState(false)

  // Kept in sync with `state` on every update so a rapid second `execute`
  // call never runs against a stale render closure.
  const stateRef = React.useRef<DemoState>(initialDemoState)

  // Suppresses exactly one persistence write, used right after `reset_demo`
  // clears storage so the following state update does not immediately
  // recreate the storage key.
  const skipNextPersistRef = React.useRef(false)

  // Server render and the first client render both use `initialDemoState`.
  // Saved state is read and parsed only here, in an effect, so there is no
  // hydration mismatch and no write can happen before this read completes.
  React.useEffect(() => {
    let restored: DemoState = initialDemoState

    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY)
      if (raw) {
        const parsed = parseDemoState(scenario, JSON.parse(raw))
        if (parsed) {
          restored = parsed
        }
      }
    } catch {
      restored = initialDemoState
    }

    stateRef.current = restored
    setState(restored)
    setHydrated(true)
    // Intentionally runs once, after mount, regardless of later scenario
    // identity (the scenario is a frozen constant for the life of the tab).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persists every canonical state change once hydration has completed.
  React.useEffect(() => {
    if (!hydrated) {
      return
    }

    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false
      return
    }

    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage failures (private mode, quota, etc.); in-memory
      // state still reflects the latest command.
    }
  }, [state, hydrated])

  const execute = React.useCallback(
    (command: DemoCommand): CommandResult => {
      const result = executeDemoCommand(scenario, stateRef.current, command)

      if (!result.ok) {
        return result
      }

      if (command.type === "reset_demo") {
        skipNextPersistRef.current = true
        try {
          window.localStorage.removeItem(DEMO_STORAGE_KEY)
        } catch {
          // Ignore storage failures; in-memory state is still reset.
        }
      }

      stateRef.current = result.state
      setState(result.state)

      return result
    },
    [scenario],
  )

  const value = React.useMemo<DemoContextValue>(
    () => ({ scenario, state, hydrated, execute }),
    [scenario, state, hydrated, execute],
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoContextValue {
  const context = React.useContext(DemoContext)
  if (!context) {
    throw new Error("useDemo must be used within a DemoProvider")
  }
  return context
}
