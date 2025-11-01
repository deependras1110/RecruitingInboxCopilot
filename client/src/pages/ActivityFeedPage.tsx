import ActivityFeedItem from "@/components/ActivityFeedItem";
import { Button } from "@/components/ui/button";
import { Mail, Reply, Tag, UserCheck, Filter, Users, Send, AlertCircle, Activity as ActivityIcon } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import { useQuery } from "@tanstack/react-query";
import type { Activity } from "@shared/schema";

const ORGANIZATION_ID = "621ee8a7-f075-45fb-8105-3daedf180787";

export default function ActivityFeedPage() {
  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
    queryFn: async () => {
      const response = await fetch("/api/activities?limit=100", {
        headers: { "X-Organization-Id": ORGANIZATION_ID }
      });
      return response.json();
    }
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "email_classified": return Mail;
      case "auto_reply_sent": return Reply;
      case "labels_updated": return Tag;
      case "candidate_scored": return UserCheck;
      case "vendor_filtered": return Filter;
      default: return ActivityIcon;
    }
  };

  const getAgentName = (type: string) => {
    switch (type) {
      case "email_classified": return "Classifier";
      case "auto_reply_sent": return "CandidateConcierge";
      case "labels_updated": return "Classifier";
      case "candidate_scored": return "Screening";
      case "vendor_filtered": return "VendorFilter";
      default: return "System";
    }
  };
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Activity Feed</h1>
        <p className="text-muted-foreground">Complete history of all agent actions</p>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-muted-foreground">
          Loading activities...
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activity yet"
          description="Agent actions will appear here as they process emails"
        />
      ) : (
        <div className="border rounded-lg divide-y">
          {activities.map((activity) => (
            <ActivityFeedItem
              key={activity.id}
              id={activity.id}
              action={activity.title}
              details={activity.description || ""}
              timestamp={new Date(activity.createdAt)}
              icon={getActivityIcon(activity.type)}
              agentName={getAgentName(activity.type)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
