import { useState } from "react";
import ThreadListItem from "@/components/ThreadListItem";
import EmptyState from "@/components/EmptyState";
import LabelChip, { type LabelType } from "@/components/LabelChip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, Inbox, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Thread } from "@shared/schema";

const ORGANIZATION_ID = "621ee8a7-f075-45fb-8105-3daedf180787";

export default function ThreadsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLabels, setSelectedLabels] = useState<LabelType[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const allLabels: LabelType[] = ["unreplied", "replied", "candidate", "vendor", "referral", "hiring_manager", "screened", "needs_human", "followed_up"];

  const { data: threads = [], isLoading } = useQuery<Thread[]>({
    queryKey: ["/api/threads", { labels: selectedLabels, search: searchQuery }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedLabels.length > 0) {
        params.append("labels", selectedLabels.join(","));
      }
      if (searchQuery) {
        params.append("search", searchQuery);
      }
      const response = await fetch(`/api/threads?${params}`, {
        headers: { "X-Organization-Id": ORGANIZATION_ID }
      });
      return response.json();
    }
  });

  const toggleLabel = (label: LabelType) => {
    setSelectedLabels(prev => 
      prev.includes(label) 
        ? prev.filter(l => l !== label)
        : [...prev, label]
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Threads</h1>
        <p className="text-muted-foreground">Manage your recruiting inbox</p>
      </div>

      <div className="flex gap-4 items-start flex-wrap">
        <div className="relative flex-1 min-w-[300px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by subject or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-threads"
          />
        </div>
        <Button 
          variant="outline" 
          onClick={() => setShowFilters(!showFilters)}
          data-testid="button-toggle-filters"
        >
          <Filter className="w-4 h-4 mr-2" />
          Filters
          {selectedLabels.length > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-primary/10 text-primary rounded-full text-xs">
              {selectedLabels.length}
            </span>
          )}
        </Button>
      </div>

      {showFilters && (
        <div className="p-4 border rounded-lg space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Filter by labels</p>
            {selectedLabels.length > 0 && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setSelectedLabels([])}
                data-testid="button-clear-filters"
              >
                Clear all
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {allLabels.map(label => (
              <LabelChip 
                key={label}
                label={label}
                isSelected={selectedLabels.includes(label)}
                onClick={() => toggleLabel(label)}
              />
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="p-12 text-center text-muted-foreground">
          Loading threads...
        </div>
      ) : threads.length === 0 ? (
        <EmptyState 
          icon={Inbox}
          title="No threads found"
          description="No email threads match your current filters"
        />
      ) : (
        <div className="border rounded-lg divide-y">
          {threads.map(thread => (
            <ThreadListItem
              key={thread.id}
              id={thread.id}
              subject={thread.subject}
              from={thread.fromEmail}
              preview={`From: ${thread.fromName || thread.fromEmail}`}
              labels={(thread.labels || []) as LabelType[]}
              lastUpdate={new Date(thread.lastMessageAt)}
              inboxName="Inbox"
            />
          ))}
        </div>
      )}
    </div>
  );
}
