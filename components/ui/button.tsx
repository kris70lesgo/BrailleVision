import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-14 items-center justify-center gap-3 rounded-md text-base font-bold transition focus-visible:outline focus-visible:outline-4 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_5px_0_hsl(var(--secondary))] hover:-translate-y-0.5 hover:shadow-[0_7px_0_hsl(var(--secondary))] active:translate-y-0 active:shadow-[0_3px_0_hsl(var(--secondary))]",
        secondary:
          "bg-secondary text-secondary-foreground shadow-[0_5px_0_hsl(var(--primary))] hover:-translate-y-0.5 hover:shadow-[0_7px_0_hsl(var(--primary))]",
        accent:
          "bg-accent text-accent-foreground shadow-[0_5px_0_hsl(var(--secondary))] hover:-translate-y-0.5 hover:shadow-[0_7px_0_hsl(var(--secondary))]",
        outline:
          "border-2 border-foreground bg-background text-foreground hover:bg-muted",
        destructive:
          "bg-destructive text-destructive-foreground shadow-[0_5px_0_hsl(var(--secondary))] hover:-translate-y-0.5"
      },
      size: {
        default: "px-6 py-3",
        lg: "min-h-16 px-8 py-4 text-lg",
        icon: "h-14 w-14 p-0"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
