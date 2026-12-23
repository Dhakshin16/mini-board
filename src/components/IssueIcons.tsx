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
  none: [Minus, "text-muted"],
  low: [SignalLow, "text-muted"],
  medium: [SignalMedium, "text-muted"],
  high: [SignalHigh, "text-muted"],
  urgent: [TriangleAlert, "text-warn"],
};

// Decorative: the name is always given as text or in the label of the control around the icon.

export function StatusIcon({ status }: { status: StatusId }) {
  const [Icon, color] = STATUS[status];
  return <Icon aria-hidden size={16} className={`shrink-0 ${color}`} />;
}

export function PriorityIcon({ priority }: { priority: Priority }) {
  const [Icon, color] = PRIORITY[priority];
  return <Icon aria-hidden size={16} className={`shrink-0 ${color}`} />;
}
