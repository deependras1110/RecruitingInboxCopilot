import KPICard from "@/components/KPICard";
import ActivityFeedItem from "@/components/ActivityFeedItem";
import { Button } from "@/components/ui/button";
import { Mail, Users, Filter, Reply, ArrowRight, Tag, UserCheck } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Activity } from "@shared/schema";

interface Stats {
  unrepliedCount: number;
  screenedCount: number;
  avgCandidateScore: number;
  activeJobsCount: number;
  totalThreads: number;
  totalCandidates: number;
}

const ORGANIZATION_ID = "621ee8a7-f075-45fb-8105-3daedf180787";

export default function Dashboard() {
  const { data: stats, isLoading: loadingStats } = useQuery<Stats>({
    queryKey: ["/api/stats"],
    queryFn: async () => {
      const response = await fetch("/api/stats", {
        headers: { "X-Organization-Id": ORGANIZATION_ID }
      });
      return response.json();
    }
  });

  const { data: activities = [], isLoading: loadingActivities } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
    queryFn: async () => {
      const response = await fetch("/api/activities?limit=5", {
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
      default: return Mail;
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
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your recruiting operations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard 
          title="Unreplied Threads" 
          value={loadingStats ? 0 : stats?.unrepliedCount || 0} 
          icon={Mail}
          description="Needs attention"
          data-testid="kpi-unreplied-threads"
        />
        <KPICard 
          title="Screened Candidates" 
          value={loadingStats ? 0 : stats?.screenedCount || 0} 
          icon={Users}
          description={`Avg score: ${stats?.avgCandidateScore || 0}/100`}
          data-testid="kpi-screened-candidates"
        />
        <KPICard 
          title="Active Jobs" 
          value={loadingStats ? 0 : stats?.activeJobsCount || 0} 
          icon={Filter}
          description="Currently hiring"
          data-testid="kpi-active-jobs"
        />
        <KPICard 
          title="Total Candidates" 
          value={loadingStats ? 0 : stats?.totalCandidates || 0} 
          icon={UserCheck}
          description="All time"
          data-testid="kpi-total-candidates"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Activity</h2>
          <Link href="/activity">
            <Button variant="ghost" size="sm" data-testid="button-view-all-activity">
              View All
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>

        <div className="border rounded-lg divide-y">
          {loadingActivities ? (
            <div className="p-8 text-center text-muted-foreground">
              Loading activities...
            </div>
          ) : activities.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No recent activity
            </div>
          ) : (
            activities.map((activity) => (
              <ActivityFeedItem
                key={activity.id}
                id={activity.id}
                action={activity.title}
                details={activity.description || ""}
                timestamp={new Date(activity.createdAt)}
                icon={getActivityIcon(activity.type)}
                agentName={getAgentName(activity.type)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
