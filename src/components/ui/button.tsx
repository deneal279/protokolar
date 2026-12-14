import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        accent: "bg-accent-600 text-white hover:bg-accent-700 shadow-sm",
        primary: "bg-primary-800 text-white hover:bg-primary-900 shadow-sm",
        outline: "border-2 border-primary-800 bg-white text-primary-800 hover:bg-primary-50",
        ghost: "text-primary-800 hover:bg-primary-50",
        danger: "bg-danger-600 text-white hover:bg-danger-700",
        link: "text-primary-600 underline-offset-4 hover:underline h-auto px-0",
      },
      size: {
        default: "h-12 px-5 text-base",
        sm: "h-10 px-4 text-sm",
        lg: "h-14 px-7 text-lg",
        icon: "size-12",
      },
    },
    defaultVariants: { variant: "accent", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
