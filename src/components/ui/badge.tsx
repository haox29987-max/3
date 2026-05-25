import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-[#F5F4F0] text-[#111111] border border-[#E5E5E5]",
        secondary:
          "bg-[#EAE9E4] text-[#111111] border border-transparent",
        destructive:
          "bg-[#FFF0F0] text-[#C62828] border border-[#FFD6D6]",
        success:
          "bg-[#F0FDF4] text-[#166534] border border-[#DCFCE7]",
        warning:
          "bg-[#FFFBEB] text-[#B45309] border border-[#FEF3C7]",
        outline: 
          "text-[#111111] border border-[#E5E5E5]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export type BadgeProps = React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
