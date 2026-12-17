import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leading?: ReactNode;
  trailing?: ReactNode;
}

export const fieldBase =
  "w-full rounded-lg border border-border bg-surface text-[15px] text-foreground placeholder:text-subtle-foreground transition-[border-color,box-shadow] duration-150 hover:border-border-strong focus:border-foreground/40 focus:outline-none focus:ring-4 focus:ring-foreground/[0.06] disabled:opacity-60 md:text-sm";

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, leading, trailing, ...props }, ref) => {
    if (!leading && !trailing) {
      return <input ref={ref} className={cn(fieldBase, "h-11 px-3 md:h-10", className)} {...props} />;
    }
    return (
      <div className="relative">
        {leading && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-subtle-foreground [&_svg]:size-4">
            {leading}
          </span>
        )}
        <input
          ref={ref}
          className={cn(fieldBase, "h-11 md:h-10", leading ? "pl-9" : "pl-3", trailing ? "pr-10" : "pr-3", className)}
          {...props}
        />
        {trailing && <span className="absolute inset-y-0 right-2 flex items-center">{trailing}</span>}
      </div>
    );
  },
);
Input.displayName = "Input";
