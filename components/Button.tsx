"use client";

// Button: the app's button primitive — variant/size/loading, forwards all native button props.
import { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "leaf" | "mustard" | "brand" | "alert";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, disabled, children, className = "", ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold rounded-pill transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-paper-card active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none font-body select-none";

    const variants = {
      primary: "bg-brand text-white shadow-soft hover:bg-brand-hover focus-visible:ring-brand",
      brand: "bg-brand text-white hover:bg-brand-hover focus-visible:ring-brand",
      leaf: "bg-leaf-hover text-white hover:bg-ink focus-visible:ring-leaf",
      mustard: "bg-mustard text-ink hover:bg-mustard-hover focus-visible:ring-mustard",
      alert: "bg-alert text-white hover:bg-alert-hover focus-visible:ring-alert",
      secondary:
        "bg-paper-card text-text border border-line-strong hover:border-brand hover:text-brand focus-visible:ring-leaf",
      outline:
        "border-[1.5px] border-line-strong hover:border-ink text-text bg-transparent hover:bg-white focus-visible:ring-leaf",
      ghost: "text-text-muted underline-offset-4 hover:text-text hover:bg-paper-subtle/60 focus-visible:ring-leaf",
      danger: "bg-alert text-white hover:bg-alert-hover focus-visible:ring-alert",
    };

    // Every size is at least 44px tall, so it is easy to press on a phone.
    const sizes = {
      sm: "min-h-[44px] px-4 py-2 text-sm gap-2",
      md: "min-h-[48px] px-5 py-2.5 text-base gap-2.5",
      lg: "min-h-[56px] px-7 py-3.5 text-lg gap-3",
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Loader2 className="animate-spin h-4 w-4 shrink-0" />}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
