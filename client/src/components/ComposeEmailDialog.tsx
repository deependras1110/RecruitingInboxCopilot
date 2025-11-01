import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Sparkles } from "lucide-react";

interface ComposeEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  threadId: string;
  defaultSubject: string;
  onSuccess?: () => void;
}

export function ComposeEmailDialog({
  open,
  onOpenChange,
  threadId,
  defaultSubject,
  onSuccess,
}: ComposeEmailDialogProps) {
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState("");
  const { toast } = useToast();

  // Sync subject with defaultSubject and clear body when thread changes
  useEffect(() => {
    setSubject(defaultSubject);
    setBody("");
  }, [defaultSubject, threadId]);

  // Reset both subject and body when dialog closes
  useEffect(() => {
    if (!open) {
      setSubject(defaultSubject);
      setBody("");
    }
  }, [open, defaultSubject]);

  const generateDraftMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/threads/${threadId}/generate-draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) throw new Error("Failed to generate draft");
      return await response.json() as { draft: string };
    },
    onSuccess: (data) => {
      setBody(data.draft);
      toast({
        title: "Draft generated",
        description: "AI has generated a draft email for you. Feel free to edit it before sending.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to generate draft",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const sendEmailMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/threads/${threadId}/send-email`, {
        subject,
        body,
      });
    },
    onSuccess: () => {
      toast({
        title: "Email sent",
        description: "Your email has been sent successfully.",
      });
      // Reset form
      setBody("");
      setSubject(defaultSubject);
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to send email",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const handleGenerateDraft = () => {
    generateDraftMutation.mutate();
  };

  const handleSend = () => {
    if (!subject.trim() || !body.trim()) {
      toast({
        title: "Missing fields",
        description: "Please provide both subject and body",
        variant: "destructive",
      });
      return;
    }
    sendEmailMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Compose Reply</DialogTitle>
          <DialogDescription>
            Send a manual reply to this thread. Use AI to generate a draft or write your own.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject" data-testid="label-email-subject">Subject</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
              data-testid="input-email-subject"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="body" data-testid="label-email-body">Email Body</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateDraft}
                disabled={generateDraftMutation.isPending}
                data-testid="button-generate-draft"
              >
                {generateDraftMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Draft
                  </>
                )}
              </Button>
            </div>
            <Textarea
              id="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Email body"
              rows={12}
              data-testid="textarea-email-body"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-cancel-email"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={sendEmailMutation.isPending || !subject.trim() || !body.trim()}
            data-testid="button-send-email"
          >
            {sendEmailMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send Email"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
