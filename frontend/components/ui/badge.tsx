import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium transition-all duration-200",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-white",
        secondary:
          "border-transparent bg-primary-light text-primary",
        outline:
          "border-border-medium text-text-secondary hover:border-primary hover:bg-primary-light hover:text-primary",
        filter:
          "border-transparent bg-primary-light text-primary gap-1.5 pr-1.5",
        positive:
          "border-transparent bg-positive/10 text-positive",
        negative:
          "border-transparent bg-negative/10 text-negative",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
