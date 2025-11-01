import KPICard from "@/components/KPICard";
import ActivityFeedItem from "@/components/ActivityFeedItem";
import { Button } from "@/components/ui/button";
import { Mail, Users, Filter, Reply, ArrowRight, Tag, UserCheck } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your recruiting operations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard 
          title="Inbound Today" 
          value={42} 
          icon={Mail}
          trend={{ value: 12, isPositive: true }}
        />
        <KPICard 
          title="Candidates (7d)" 
          value={28} 
          icon={Users}
          description="Avg score: 76/100"
        />
        <KPICard 
          title="Vendors Filtered" 
          value={8} 
          icon={Filter}
          description="Last 7 days"
        />
        <KPICard 
          title="Auto-Replies" 
          value={35} 
          icon={Reply}
          trend={{ value: 8, isPositive: true }}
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
          <ActivityFeedItem
            id="1"
            action="Message received"
            details="New candidate inquiry from jane.doe@example.com"
            timestamp={new Date(Date.now() - 1000 * 60 * 5)}
            icon={Mail}
            agentName="Classifier"
          />
          <ActivityFeedItem
            id="2"
            action="Auto-reply sent"
            details="Candidate acknowledgment sent to jane.doe@example.com"
            timestamp={new Date(Date.now() - 1000 * 60 * 10)}
            icon={Reply}
            agentName="CandidateConcierge"
          />
          <ActivityFeedItem
            id="3"
            action="Labels updated"
            details="Added labels: candidate, replied, screened"
            timestamp={new Date(Date.now() - 1000 * 60 * 10)}
            icon={Tag}
            agentName="Classifier"
          />
          <ActivityFeedItem
            id="4"
            action="Candidate scored"
            details="Profile scored 85/100 based on Senior React Developer JD"
            timestamp={new Date(Date.now() - 1000 * 60 * 11)}
            icon={UserCheck}
            agentName="Screening"
          />
          <ActivityFeedItem
            id="5"
            action="Vendor filtered"
            details="Auto-declined partnership inquiry from sales@vendor.com"
            timestamp={new Date(Date.now() - 1000 * 60 * 60)}
            icon={Filter}
            agentName="VendorFilter"
          />
        </div>
      </div>
    </div>
  );
}
