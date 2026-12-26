// shadcn/ui New York input with the styles moved to globals.css.
import type { ComponentProps } from "react";

export function Input({ className, type, ...props }: ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={className} {...props} />;
}
