import { STATUS_COLOR, STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", STATUS_COLOR[status], className)}>
      {STATUS_LABEL[status]}
    </span>
  );
}
