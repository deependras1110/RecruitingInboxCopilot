import { useState } from "react";
import ThreadListItem from "@/components/ThreadListItem";
import EmptyState from "@/components/EmptyState";
import LabelChip, { type LabelType } from "@/components/LabelChip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, Inbox, X } from "lucide-react";
import ThreadDetailsDrawer from "@/components/ThreadDetailsDrawer";

const mockThreads = [
  {
    id: "1",
    subject: "Interested in Senior React Developer position",
    from: "jane.doe@example.com",
    preview: "Hi, I saw your job posting and I'm very interested in the Senior React Developer role. I have 5 years of experience...",
    labels: ["candidate", "unreplied", "screened"] as LabelType[],
    lastUpdate: new Date(Date.now() - 1000 * 60 * 30),
    inboxName: "jobs@company.com",
    score: 85,
  },
  {
    id: "2",
    subject: "Partnership Opportunity",
    from: "sales@vendor.com",
    preview: "We'd love to discuss how our recruiting software can help your team scale faster...",
    labels: ["vendor", "replied"] as LabelType[],
    lastUpdate: new Date(Date.now() - 1000 * 60 * 60 * 2),
    inboxName: "info@company.com",
  },
  {
    id: "3",
    subject: "Referral: John Smith for Backend Engineer",
    from: "alice@techcorp.com",
    preview: "I'd like to refer John Smith for your Backend Engineer opening. He's an excellent developer with...",
    labels: ["referral", "unreplied"] as LabelType[],
    lastUpdate: new Date(Date.now() - 1000 * 60 * 60 * 4),
    inboxName: "jobs@company.com",
  },
  {
    id: "4",
    subject: "Re: Interview scheduling",
    from: "hiring.manager@company.com",
    preview: "Thanks for the update. Can we schedule the candidate interview for next week?",
    labels: ["hiring_manager", "replied"] as LabelType[],
    lastUpdate: new Date(Date.now() - 1000 * 60 * 60 * 6),
    inboxName: "recruiting@company.com",
  },
];

export default function ThreadsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLabels, setSelectedLabels] = useState<LabelType[]>([]);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const allLabels: LabelType[] = ["unreplied", "replied", "candidate", "vendor", "referral", "hiring_manager", "screened", "needs_human", "followed_up"];

  const toggleLabel = (label: LabelType) => {
    setSelectedLabels(prev => 
      prev.includes(label) 
        ? prev.filter(l => l !== label)
        : [...prev, label]
    );
  };

  const filteredThreads = mockThreads.filter(thread => {
    const matchesSearch = !searchQuery || 
      thread.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      thread.from.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesLabels = selectedLabels.length === 0 ||
      selectedLabels.some(label => thread.labels.includes(label));

    return matchesSearch && matchesLabels;
  });

  return (
    <>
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
                <button
                  key={label}
                  onClick={() => toggleLabel(label)}
                  className={`inline-flex ${selectedLabels.includes(label) ? 'ring-2 ring-primary' : ''}`}
                  data-testid={`filter-${label}`}
                >
                  <LabelChip label={label} />
                </button>
              ))}
            </div>
          </div>
        )}

        {filteredThreads.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={searchQuery || selectedLabels.length > 0 ? "No threads found" : "No threads yet"}
            description={searchQuery || selectedLabels.length > 0 
              ? "Try adjusting your search or filters"
              : "When you receive emails to your AgentMail inboxes, they'll appear here."}
          />
        ) : (
          <div className="border rounded-lg divide-y">
            {filteredThreads.map(thread => (
              <ThreadListItem
                key={thread.id}
                {...thread}
                onClick={() => setSelectedThread(thread.id)}
              />
            ))}
          </div>
        )}
      </div>

      {selectedThread && (
        <ThreadDetailsDrawer
          threadId={selectedThread}
          onClose={() => setSelectedThread(null)}
        />
      )}
    </>
  );
}
