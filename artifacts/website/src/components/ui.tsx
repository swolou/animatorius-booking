import * as React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { motion, HTMLMotionProps } from "framer-motion";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ---------------- BUTTON ----------------
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, ...props }, ref) => {
    const variants = {
      primary: "bg-gradient-to-r from-primary to-pink-400 text-white shadow-md shadow-primary/30 hover:shadow-primary/40",
      secondary: "bg-gradient-to-r from-secondary to-purple-400 text-white shadow-md shadow-secondary/30 hover:shadow-secondary/40",
      outline: "border-2 border-primary/20 bg-transparent text-primary hover:bg-primary/5",
      ghost: "bg-transparent text-foreground hover:bg-muted",
      danger: "bg-destructive text-white shadow-md shadow-destructive/30",
      success: "bg-success text-white shadow-md shadow-success/30",
    };

    const sizes = {
      sm: "h-9 px-4 text-sm",
      md: "h-12 px-6 text-base font-semibold",
      lg: "h-14 px-8 text-lg font-bold rounded-2xl",
      icon: "h-12 w-12 flex items-center justify-center p-0",
    };

    return (
      <button
        ref={ref}
        disabled={isLoading || props.disabled}
        className={cn(
          "inline-flex items-center justify-center rounded-xl transition-all duration-300 ease-out",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
          "disabled:opacity-50 disabled:pointer-events-none active:scale-95",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

// ---------------- CARD ----------------
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("bg-card rounded-3xl border border-border/50 shadow-xl shadow-black/5 overflow-hidden", className)}
      {...props}
    />
  );
}

// ---------------- INPUT ----------------
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, label, ...props }, ref) => {
    return (
      <div className="w-full space-y-2">
        {label && <label className="text-sm font-bold text-foreground/80 ml-1">{label}</label>}
        <input
          ref={ref}
          className={cn(
            "w-full h-14 px-5 rounded-2xl bg-white border-2 text-foreground placeholder:text-muted-foreground",
            "transition-all duration-200 focus:outline-none focus:ring-4",
            error 
              ? "border-destructive focus:border-destructive focus:ring-destructive/20" 
              : "border-muted focus:border-primary focus:ring-primary/20 hover:border-primary/30",
            className
          )}
          {...props}
        />
        {error && <p className="text-sm text-destructive font-medium ml-1 flex items-center gap-1">
           <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
           {error}
        </p>}
      </div>
    );
  }
);
Input.displayName = "Input";

// ---------------- ANIMATED CONTAINER ----------------
export function FadeIn({ children, delay = 0, className, ...props }: HTMLMotionProps<"div"> & { delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.23, 1, 0.32, 1] }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}
