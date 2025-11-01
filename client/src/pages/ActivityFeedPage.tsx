import ActivityFeedItem from "@/components/ActivityFeedItem";
import { Button } from "@/components/ui/button";
import { Mail, Reply, Tag, UserCheck, Filter, Users, Send, AlertCircle } from "lucide-react";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function ActivityFeedPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">Activity Feed</h1>
          <p className="text-muted-foreground">Complete audit log of all agent actions</p>
        </div>
        <div className="flex gap-3">
          <Select defaultValue="all">
            <SelectTrigger className="w-[180px]" data-testid="select-agent-filter">
              <SelectValue placeholder="Filter by agent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Agents</SelectItem>
              <SelectItem value="classifier">Classifier</SelectItem>
              <SelectItem value="concierge">CandidateConcierge</SelectItem>
              <SelectItem value="screening">Screening</SelectItem>
              <SelectItem value="vendor">VendorFilter</SelectItem>
              <SelectItem value="referral">Referral</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" data-testid="button-export">Export</Button>
        </div>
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
        <ActivityFeedItem
          id="6"
          action="Referral processed"
          details="Warm intro sent to john.smith@example.com from referral by alice@techcorp.com"
          timestamp={new Date(Date.now() - 1000 * 60 * 90)}
          icon={Users}
          agentName="Referral"
        />
        <ActivityFeedItem
          id="7"
          action="Follow-up sent"
          details="Follow-up message sent to candidate after 48h"
          timestamp={new Date(Date.now() - 1000 * 60 * 120)}
          icon={Send}
          agentName="FollowUp"
        />
        <ActivityFeedItem
          id="8"
          action="Escalation triggered"
          details="Low confidence classification - marked needs_human for review"
          timestamp={new Date(Date.now() - 1000 * 60 * 180)}
          icon={AlertCircle}
          agentName="Escalation"
        />
        <ActivityFeedItem
          id="9"
          action="Message received"
          details="Hiring manager inquiry from hiring.manager@company.com"
          timestamp={new Date(Date.now() - 1000 * 60 * 240)}
          icon={Mail}
          agentName="Classifier"
        />
        <ActivityFeedItem
          id="10"
          action="Labels updated"
          details="Added labels: hiring_manager, unreplied"
          timestamp={new Date(Date.now() - 1000 * 60 * 240)}
          icon={Tag}
          agentName="Classifier"
        />
      </div>

      <div className="flex justify-center">
        <Button variant="outline" data-testid="button-load-more">Load More</Button>
      </div>
    </div>
  );
}
