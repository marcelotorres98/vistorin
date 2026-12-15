import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      // Campo do sistema: fundo papel, hairline, canto reto, 15px.
      // Em foco a borda passa a aço, além do anel de globals.css.
      className={cn(
        "flex h-11 w-full rounded-md border border-[#d5dae1] bg-white px-[13px] py-[11px] text-[15px]",
        "placeholder:text-cinza-500",
        "focus-visible:border-aco focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-aco",
        "aria-[invalid=true]:border-estado-erro",
        "disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
