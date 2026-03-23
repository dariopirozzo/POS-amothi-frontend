import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[rgba(0,191,165,0.16)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--primary)] text-white shadow-[0_14px_24px_-18px_rgba(0,137,123,0.8)] hover:bg-[var(--primary-strong)]",
        secondary:
          "bg-[var(--secondary)] text-white shadow-[0_14px_24px_-18px_rgba(69,90,100,0.85)] hover:bg-[#394a52]",
        outline:
          "border border-[var(--border-strong)] bg-white/82 text-[var(--foreground)] hover:border-[var(--primary)] hover:bg-white",
        ghost:
          "bg-transparent text-[var(--secondary)] hover:bg-white/80",
        destructive:
          "bg-[var(--danger)] text-white shadow-[0_14px_24px_-18px_rgba(212,61,51,0.7)] hover:bg-[#bf3128]",
        success:
          "bg-[var(--primary-strong)] text-white shadow-[0_14px_24px_-18px_rgba(0,137,123,0.8)] hover:bg-[#00796b]",
        warning:
          "bg-[var(--tertiary)] text-[#402800] shadow-[0_14px_24px_-18px_rgba(255,179,0,0.85)] hover:bg-[#e0a100]",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 rounded-xl px-3 text-xs",
        lg: "h-12 rounded-[20px] px-6 text-sm",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
