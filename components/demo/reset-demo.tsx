"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { useDemo } from "@/components/demo/demo-provider"

/**
 * Resets the browser-local demo scenario. Uses a two-step inline confirm
 * (click once to arm, click again to confirm) instead of a blocking native
 * `confirm()` dialog.
 */
export function ResetDemo() {
  const { execute, hydrated } = useDemo()
  const [confirming, setConfirming] = React.useState(false)

  function handleClick() {
    if (!confirming) {
      setConfirming(true)
      return
    }

    execute({ type: "reset_demo" })
    setConfirming(false)
  }

  return (
    <Button
      type="button"
      variant="danger"
      size="small"
      disabled={!hydrated}
      onClick={handleClick}
      onBlur={() => setConfirming(false)}
    >
      {confirming ? "Click again to confirm" : "Reset demo"}
    </Button>
  )
}
