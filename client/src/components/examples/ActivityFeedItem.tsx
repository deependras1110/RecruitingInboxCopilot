import ActivityFeedItem from '../ActivityFeedItem';
import { Mail, Reply, Tag, UserCheck, Filter } from 'lucide-react';

export default function ActivityFeedItemExample() {
  return (
    <div className="p-4 max-w-2xl">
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
  );
}
