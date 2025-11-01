import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type LabelType = 
  | "unreplied"
  | "replied"
  | "candidate"
  | "vendor"
  | "referral"
  | "hiring_manager"
  | "screened"
  | "needs_human"
  | "followed_up";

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
