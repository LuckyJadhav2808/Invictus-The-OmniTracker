import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center font-heading font-bold whitespace-nowrap transition-all duration-100 outline-none select-none cursor-pointer focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[#CEF431] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] border-2 border-[var(--btn-primary-border)] shadow-[2.5px_2.5px_0px_0px_var(--btn-primary-shadow)] hover:bg-[var(--btn-primary-hover)] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none active:bg-[var(--btn-primary-active)]",
        secondary:
          "bg-[#03D26F] text-[#161514] border border-[#161514]/20 dark:border-transparent hover:bg-[#10E57E]",
        outline:
          "bg-card text-foreground border border-[#161514]/15 dark:border-[#2A2724] hover:bg-secondary",
        ghost:
          "text-foreground border border-transparent hover:bg-secondary/80 active:bg-secondary",
        destructive:
          "bg-[#EF4444] text-white border border-[#161514]/20 dark:border-transparent hover:bg-[#DC2626]",
        accent:
          "bg-[#C084FC] text-[#161514] border border-[#161514]/20 dark:border-transparent hover:bg-[#CC99FD]",
        link: "text-foreground underline-offset-4 hover:underline border-none shadow-none active:scale-100",
      },
      size: {
        default: "min-h-[40px] px-4 py-2 text-sm rounded-xl gap-2",
        xs: "min-h-[28px] px-2.5 py-1 text-xs rounded-lg gap-1 [&_svg:not([class*='size-'])]:size-3",
        sm: "min-h-[34px] px-3 py-1.5 text-xs rounded-lg gap-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "min-h-[44px] px-5 py-2.5 text-base rounded-xl gap-2.5",
        icon: "size-10 rounded-xl",
        "icon-xs": "size-7 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8.5 rounded-lg",
        "icon-lg": "size-11 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
