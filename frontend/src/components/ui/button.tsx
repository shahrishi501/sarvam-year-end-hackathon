// shadcn/ui New York button, adapted for native buttons and plain CSS.
import type { ComponentProps } from "react";

export function Button({
  variant = "default", className = "", ...props
}: ComponentProps<"button"> & { variant?: "default" | "outline" }) {
  return <button data-slot="button" data-variant={variant}
    className={`btn ${variant} ${className}`} {...props} />;
}
