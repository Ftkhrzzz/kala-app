import React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "tertiary" | "icon" | "danger" | "hug";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed select-none";

    const variantStyles = {
      primary:
        "bg-primary text-white hover:bg-primary-hover active:scale-[0.98] disabled:bg-border disabled:text-appText-light shadow-sm",
      secondary:
        "bg-transparent text-primary border border-primary hover:bg-secondary/40 active:scale-[0.98] disabled:border-border disabled:text-appText-light",
      tertiary:
        "bg-transparent text-primary hover:underline disabled:text-appText-light p-0",
      icon: "p-2 rounded-full text-appText-light hover:text-primary hover:bg-secondary/30 active:scale-[0.95] disabled:text-border",
      danger:
        "bg-status-error text-white hover:bg-red-600 active:scale-[0.98] disabled:bg-border disabled:text-appText-light shadow-sm",
      hug: "bg-hug text-white font-semibold hover:bg-hug-hover active:scale-[0.96] shadow-hug disabled:bg-border disabled:text-appText-light",
    };

    const sizeStyles = {
      sm: variant === "icon" ? "p-1.5" : "text-sm px-3 py-1.5 rounded-sm",
      md: variant === "icon" ? "p-2" : "text-base px-4 py-2.5 rounded-md",
      lg: variant === "icon" ? "p-3" : "text-lg px-6 py-3 rounded-lg",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading && (
          <Loader2 className={cn("animate-spin mr-2", size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")} />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

