import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Frozen variant/size vocabulary (round 4, section 1.6). Do not add new
 * members without re-freezing the contract for D/E/F.
 */
export type ButtonVariant = "primary" | "secondary" | "tertiary" | "danger"
export type ButtonSize = "default" | "small"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "border border-transparent bg-brand text-on-brand hover:bg-brand-hover",
        secondary:
          "border border-line-strong bg-surface text-ink hover:bg-surface-subtle",
        tertiary:
          "border border-transparent bg-transparent text-brand hover:text-brand-hover hover:underline underline-offset-4",
        danger:
          "border border-danger-line bg-surface text-danger hover:bg-danger-soft",
      },
      size: {
        // 44px — the primary golden-path action height per round 3.
        default: "h-11 px-4 py-2",
        // 40px — the round-3 minimum control height for denser contexts.
        small: "h-10 px-3 py-2",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { buttonVariants }
