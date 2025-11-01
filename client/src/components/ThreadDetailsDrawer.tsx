import { X, Reply, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import LabelChip, { type LabelType } from "./LabelChip";
import CandidateCard from "./CandidateCard";
import { formatDistanceToNow } from "date-fns";

interface ThreadDetailsDrawerProps {
  threadId: string;
  onClose: () => void;
}

const mockThreadDetails: Record<string, {
  subject: string;
  from: string;
  labels: LabelType[];
  messages: Array<{
    id: string;
    from: string;
    timestamp: Date;
    content: string;
  }>;
  candidate?: {
    name: string;
    email: string;
    phone?: string;
    linkedin?: string;
    github?: string;
    location?: string;
    skills: string[];
    yearsExp?: number;
    currentRole?: string;
    score?: number;
  };
}> = {
  "1": {
    subject: "Interested in Senior React Developer position",
    from: "jane.doe@example.com",
    labels: ["candidate", "unreplied", "screened"] as LabelType[],
    messages: [
      {
        id: "m1",
        from: "jane.doe@example.com",
        timestamp: new Date(Date.now() - 1000 * 60 * 30),
        content: "Hi,\n\nI saw your job posting and I'm very interested in the Senior React Developer role. I have 5 years of experience building large-scale React applications.\n\nI've attached my resume and you can find my work on GitHub. I'd love to discuss this opportunity further.\n\nBest regards,\nJane Doe",
      }
    ],
    candidate: {
      name: "Jane Doe",
      email: "jane.doe@example.com",
      phone: "+1 (555) 123-4567",
      linkedin: "https://linkedin.com/in/janedoe",
      github: "https://github.com/janedoe",
      location: "San Francisco, CA",
      skills: ["React", "TypeScript", "Node.js", "GraphQL", "AWS", "Docker", "PostgreSQL", "Redis"],
      yearsExp: 5,
      currentRole: "Senior Frontend Developer",
      score: 85,
    }
  },
  "2": {
    subject: "Partnership Opportunity",
    from: "sales@vendor.com",
    labels: ["vendor", "replied"] as LabelType[],
    messages: [
      {
        id: "m1",
        from: "sales@vendor.com",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
        content: "We'd love to discuss how our recruiting software can help your team scale faster.",
      },
      {
        id: "m2",
        from: "recruiting@company.com",
        timestamp: new Date(Date.now() - 1000 * 60 * 60),
        content: "Thank you for reaching out. We're not looking for additional recruiting tools at this time.",
      }
    ],
  },
};

export default function ThreadDetailsDrawer({ threadId, onClose }: ThreadDetailsDrawerProps) {
  const thread = mockThreadDetails[threadId as keyof typeof mockThreadDetails];

  if (!thread) return null;

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50">
      <div className="fixed right-0 top-0 h-full w-full md:w-2/3 lg:w-1/2 bg-background border-l shadow-lg flex flex-col">
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-semibold mb-2 truncate">{thread.subject}</h2>
            <div className="flex gap-2 flex-wrap">
              {thread.labels.map(label => (
                <LabelChip key={label} label={label} />
              ))}
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onClose}
            className="ml-4 flex-shrink-0"
            data-testid="button-close-drawer"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6">
            {thread.messages.map((message, idx) => (
              <div key={message.id} className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium">{message.from}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(message.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <div className="text-sm whitespace-pre-wrap bg-muted/50 p-4 rounded-lg">
                  {message.content}
                </div>
                
                {idx === 0 && thread.candidate && (
                  <CandidateCard {...thread.candidate} />
                )}
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="p-6 border-t space-y-3">
          <div className="flex gap-3 flex-wrap">
            <Button data-testid="button-send-ack">
              <Reply className="w-4 h-4 mr-2" />
              Send Ack Again
            </Button>
            <Button variant="outline" data-testid="button-mark-needs-human">
              <AlertCircle className="w-4 h-4 mr-2" />
              Mark Needs Human
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
