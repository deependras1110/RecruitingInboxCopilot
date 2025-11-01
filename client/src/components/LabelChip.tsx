import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LabelType } from "@shared/schema";

export type { LabelType };

interface LabelChipProps {
  label: LabelType;
  className?: string;
  isSelected?: boolean;
  onClick?: () => void;
}

const labelConfig: Record<LabelType, { color: string; text: string }> = {
  unreplied: { color: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400", text: "Unreplied" },
  replied: { color: "bg-green-500/10 text-green-700 dark:text-green-400", text: "Replied" },
  candidate: { color: "bg-blue-500/10 text-blue-700 dark:text-blue-400", text: "Candidate" },
  vendor: { color: "bg-purple-500/10 text-purple-700 dark:text-purple-400", text: "Vendor" },
  referral: { color: "bg-pink-500/10 text-pink-700 dark:text-pink-400", text: "Referral" },
  hiring_manager: { color: "bg-orange-500/10 text-orange-700 dark:text-orange-400", text: "Hiring Manager" },
  screened: { color: "bg-teal-500/10 text-teal-700 dark:text-teal-400", text: "Screened" },
  needs_human: { color: "bg-red-500/10 text-red-700 dark:text-red-400", text: "Needs Review" },
  followed_up: { color: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400", text: "Followed Up" },
  job_created: { color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400", text: "Job Created" },
  needs_info: { color: "bg-amber-500/10 text-amber-700 dark:text-amber-400", text: "Needs Info" },
  forwarded: { color: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400", text: "Forwarded" },
};

export default function LabelChip({ label, className, isSelected, onClick }: LabelChipProps) {
  const config = labelConfig[label];
  
  return (
    <Badge 
      variant="secondary" 
      className={cn(
        "text-xs font-medium",
        config.color,
        onClick && "cursor-pointer hover-elevate active-elevate-2",
        isSelected && "ring-2 ring-primary",
        className
      )}
      onClick={onClick}
      data-testid={`label-${label}`}
    >
      {config.text}
    </Badge>
  );
}
