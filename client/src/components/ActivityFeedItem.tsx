import { formatDistanceToNow } from "date-fns";
import { LucideIcon } from "lucide-react";

interface ActivityFeedItemProps {
  id: string;
  action: string;
  details: string;
  timestamp: Date;
  icon: LucideIcon;
  agentName?: string;
}

export default function ActivityFeedItem({ action, details, timestamp, icon: Icon, agentName }: ActivityFeedItemProps) {
  return (
    <div className="relative pl-10 pr-4 py-4" data-testid="activity-feed-item">
      <div className="absolute left-0 top-4 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      
      <div className="absolute left-4 top-12 bottom-0 w-px bg-border" />
      
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          {formatDistanceToNow(timestamp, { addSuffix: true })}
        </p>
        <p className="text-sm font-medium">{action}</p>
        <p className="text-sm text-muted-foreground">{details}</p>
        {agentName && (
          <p className="text-xs text-muted-foreground mt-1">
            Agent: <span className="font-medium">{agentName}</span>
          </p>
        )}
      </div>
    </div>
  );
}
