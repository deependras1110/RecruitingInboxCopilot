import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import LabelChip, { type LabelType } from "./LabelChip";
import { formatDistanceToNow } from "date-fns";

interface ThreadListItemProps {
  id: string;
  subject: string;
  from: string;
  preview: string;
  labels: LabelType[];
  lastUpdate: Date;
  inboxName: string;
  score?: number;
  onClick?: () => void;
}

export default function ThreadListItem({
  subject,
  from,
  preview,
  labels,
  lastUpdate,
  inboxName,
  score,
  onClick,
}: ThreadListItemProps) {
  const initials = from
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div 
      className="flex items-start gap-4 px-4 py-3 hover-elevate active-elevate-2 rounded-lg cursor-pointer"
      onClick={onClick}
      data-testid="thread-list-item"
    >
      <Avatar className="w-10 h-10 flex-shrink-0">
        <AvatarFallback className="text-sm font-medium">{initials}</AvatarFallback>
      </Avatar>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4 mb-1">
          <h3 className="text-base font-medium truncate">{subject}</h3>
          {score !== undefined && (
            <div className="flex-shrink-0 px-2 py-1 bg-primary/10 text-primary rounded text-xs font-semibold" data-testid="text-score">
              {score}
            </div>
          )}
        </div>
        <p className="text-sm text-muted-foreground truncate mb-2">{preview}</p>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-muted-foreground font-mono">{from}</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-muted-foreground">{formatDistanceToNow(lastUpdate, { addSuffix: true })}</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-muted-foreground">{inboxName}</span>
        </div>
        <div className="flex gap-2 mt-2 flex-wrap">
          {labels.map((label) => (
            <LabelChip key={label} label={label} />
          ))}
        </div>
      </div>
    </div>
  );
}
