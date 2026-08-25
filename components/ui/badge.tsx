import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Frozen status-color mapping (round 3, "One canonical color contract" +
 * "The exact status mapping"). Feature agents may not pass arbitrary
 * background classes to fake a new variant — map domain status to one of
 * these five and always render visible text.
 */
export type BadgeVariant = "brand" | "success" | "warning" | "danger" | "neutral"

const badgeVariants = cva(
  "inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-xs leading-none font-medium",
  {
    variants: {
      variant: {
        brand: "border-brand bg-brand-soft text-brand",
        success: "border-success-line bg-success-soft text-success",
        warning: "border-warning-line bg-warning-soft text-warning",
        danger: "border-danger-line bg-danger-soft text-danger",
        neutral: "border-neutral-line bg-neutral-soft text-neutral",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant }), className)}
        {...props}
      />
    )
  },
)
Badge.displayName = "Badge"

export { badgeVariants }
