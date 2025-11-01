import { useState } from "react";
import ThreadListItem from "@/components/ThreadListItem";
import EmptyState from "@/components/EmptyState";
import LabelChip, { type LabelType } from "@/components/LabelChip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ComposeEmailDialog } from "@/components/ComposeEmailDialog";
import { Search, Filter, Inbox, X, Mail, Clock, Send } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";
import type { Thread, Message } from "@shared/schema";


export default function ThreadsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLabels, setSelectedLabels] = useState<LabelType[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [showComposeDialog, setShowComposeDialog] = useState(false);

  const allLabels: LabelType[] = ["unreplied", "replied", "candidate", "vendor", "referral", "hiring_manager", "screened", "needs_human", "followed_up", "job_created", "needs_info", "forwarded"];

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

  const { data: selectedThread } = useQuery<Thread>({
    queryKey: ["/api/threads", selectedThreadId],
    queryFn: async () => {
      const response = await fetch(`/api/threads/${selectedThreadId}`, {
      });
      return response.json();
    },
    enabled: !!selectedThreadId,
  });

  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["/api/threads", selectedThreadId, "messages"],
    queryFn: async () => {
      const response = await fetch(`/api/threads/${selectedThreadId}/messages`, {
      });
      return response.json();
    },
    enabled: !!selectedThreadId,
  });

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
              onClick={() => setSelectedThreadId(thread.id)}
            />
          ))}
        </div>
      )}

      <Sheet open={!!selectedThreadId} onOpenChange={(open) => !open && setSelectedThreadId(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto" data-testid="thread-detail-sheet">
          {selectedThread && selectedThreadId && (
            <>
              <SheetHeader>
                <SheetTitle className="text-2xl pr-8" data-testid="text-thread-subject">
                  {selectedThread.subject}
                </SheetTitle>
              </SheetHeader>
              
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback>
                      {(selectedThread.fromName || selectedThread.fromEmail).split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium" data-testid="text-thread-from-name">
                      {selectedThread.fromName || selectedThread.fromEmail}
                    </p>
                    <p className="text-sm text-muted-foreground" data-testid="text-thread-from-email">
                      {selectedThread.fromEmail}
                    </p>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <Clock className="w-4 h-4 inline mr-1" />
                    {formatDistanceToNow(new Date(selectedThread.lastMessageAt), { addSuffix: true })}
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  {(selectedThread.labels || []).map((label) => (
                    <LabelChip key={label} label={label as LabelType} />
                  ))}
                </div>

                <div className="pt-4">
                  <Button 
                    onClick={() => setShowComposeDialog(true)} 
                    className="w-full"
                    data-testid="button-compose-reply"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Compose Reply
                  </Button>
                </div>

                <div className="border-t pt-4 space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Messages ({messages.length})
                  </h3>
                  {messages.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Loading messages...</p>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((message) => (
                        <div 
                          key={message.id} 
                          className={`p-4 rounded-lg border ${message.isOutbound ? 'bg-primary/5 border-primary/20' : 'bg-muted/50'}`}
                          data-testid={`message-item-${message.id}`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-medium text-sm">
                                {message.isOutbound ? 'You' : message.fromEmail}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                To: {message.toEmail}
                              </p>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          <p className="text-sm font-medium mb-1">{message.subject}</p>
                          <p className="text-sm whitespace-pre-wrap">{message.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {selectedThreadId && selectedThread && (
        <ComposeEmailDialog
          open={showComposeDialog}
          onOpenChange={setShowComposeDialog}
          threadId={selectedThreadId}
          defaultSubject={`Re: ${selectedThread.subject}`}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["/api/threads", selectedThreadId, "messages"] });
            queryClient.invalidateQueries({ queryKey: ["/api/threads"] });
          }}
        />
      )}
    </div>
  );
}
