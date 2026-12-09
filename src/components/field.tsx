import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

/** Label + control + error, used by all react-hook-form forms. */
export function Field({ label, error, hint, htmlFor, className, children }: { label: string; error?: string; hint?: string; htmlFor?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** Native select styled like our inputs (reliable on mobile, no portal needed). */
export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn("h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50", className)}
      {...props}
    />
  );
}
