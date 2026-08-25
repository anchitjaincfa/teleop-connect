import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"

type SampleLabelProps = {
  /** Convenience string prop; ignored when `children` is supplied. */
  text?: string
  children?: ReactNode
}

/**
 * Subtle, neutral marker used throughout the demo wherever synthetic data
 * appears. Defaults to "Sample data"; pass `text` or `children` to say
 * something more specific, e.g. "Scenario estimate".
 */
export function SampleLabel({ text, children }: SampleLabelProps) {
  return <Badge variant="neutral">{children ?? text ?? "Sample data"}</Badge>
}
