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
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { initials, type LabelId, type PersonId, type Priority, type StatusId } from "@/lib/issues";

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

/** Initials, or an outline when nobody is assigned. */
export function PersonIcon({ person }: { person: PersonId }) {
  if (person === "none") return <UserRound aria-hidden size={16} className="shrink-0 text-muted" />;
  return (
    <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[10px] leading-none font-medium text-on-accent">
      {initials(person)}
    </span>
  );
}

export const LabelIcon = ({ label }: { label: LabelId }) => (
  <span aria-hidden data-label={label} className="mx-1 size-2 shrink-0 rounded-full" />
);
