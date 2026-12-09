import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { VariantProps } from "class-variance-authority";

type Props = Omit<React.ComponentProps<typeof Link>, "className"> & VariantProps<typeof buttonVariants> & { className?: string };

/** A next/link that looks like a Button. */
export function LinkButton({ variant, size, className, ...props }: Props) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

/** Plain <a> that looks like a Button (for external links: wa.me, upi://, tel:). */
export function ExternalButton({ variant, size, className, ...props }: Omit<React.ComponentProps<"a">, "className"> & VariantProps<typeof buttonVariants> & { className?: string }) {
  return <a className={cn(buttonVariants({ variant, size }), className)} target="_blank" rel="noopener noreferrer" {...props} />;
}
