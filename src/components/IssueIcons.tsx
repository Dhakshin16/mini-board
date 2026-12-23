import {
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleX,
  Minus,
  SignalHigh,
  SignalLow,
  SignalMedium,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { Priority, StatusId } from "@/lib/issues";

const STATUS: Record<StatusId, [LucideIcon, string]> = {
  backlog: [CircleDashed, "text-muted"],
  todo: [Circle, "text-muted"],
  progress: [CircleDot, "text-warn"],
  done: [CircleCheck, "text-accent"],
  cancelled: [CircleX, "text-muted"],
};

const PRIORITY: Record<Priority, [LucideIcon, string]> = {
  none: [Minus, "No priority"],
  low: [SignalLow, "Low priority"],
  medium: [SignalMedium, "Medium priority"],
  high: [SignalHigh, "High priority"],
  urgent: [TriangleAlert, "Urgent"],
};

/** Decorative: the status name is always shown as text beside it or in the group heading. */
export function StatusIcon({ status }: { status: StatusId }) {
  const [Icon, color] = STATUS[status];
  return <Icon aria-hidden size={16} className={`shrink-0 ${color}`} />;
}

export function PriorityIcon({ priority }: { priority: Priority }) {
  const [Icon, label] = PRIORITY[priority];
  return (
    <Icon
      role="img"
      aria-label={label}
      size={16}
      className={`shrink-0 ${priority === "urgent" ? "text-warn" : "text-muted"}`}
    />
  );
}
