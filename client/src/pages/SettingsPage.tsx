import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Inbox, Plus, Trash2, Loader2 } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Inbox as InboxType } from "@shared/schema";


export default function SettingsPage() {
  const { toast } = useToast();
  const [apiKey, setApiKey] = useState("");
  const [followUpDelay, setFollowUpDelay] = useState("48");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [username, setUsername] = useState("");
  const [domain, setDomain] = useState("agentmail.to");
  const [displayName, setDisplayName] = useState("");

  const { data: allInboxes = [], isLoading } = useQuery<InboxType[]>({
    queryKey: ["/api/inboxes"],
    queryFn: async () => {
      const response = await fetch("/api/inboxes", {
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch inboxes: ${response.statusText}`);
      }
      return response.json();
    }
  });

  const inboxes = allInboxes.filter(inbox => inbox.isActive && inbox.status !== "deactivated");

  const createInboxMutation = useMutation({
    mutationFn: async (data: { username: string; domain: string; displayName: string }) => {
      const response = await fetch("/api/inboxes", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create inbox");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inboxes"] });
      setShowCreateDialog(false);
      setUsername("");
      setDisplayName("");
      toast({
        title: "Inbox created!",
        description: "Your new AgentMail inbox is ready to receive emails.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create inbox",
        description: error.message || "An error occurred while creating the inbox.",
        variant: "destructive",
      });
    },
  });

  const updateInboxMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { isActive: boolean; status: string } }) => {
      const response = await fetch(`/api/inboxes/${id}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error("Failed to update inbox");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inboxes"] });
      toast({
        title: "Inbox updated",
        description: "Inbox status has been updated.",
      });
    },
  });

  const deleteInboxMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/inboxes/${id}`, {
        method: "DELETE",
        headers: { 
        },
      });
      if (!response.ok) {
        throw new Error("Failed to deactivate inbox");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inboxes"] });
      toast({
        title: "Inbox deactivated",
        description: "The inbox has been deactivated and will no longer receive emails.",
      });
    },
  });

  const { data: vendorPreferencesData, isLoading: isLoadingVendorPreferences } = useQuery<{ vendorPreferences: string }>({
    queryKey: ["/api/organization/vendor-preferences"],
  });

  const [vendorPreferencesText, setVendorPreferencesText] = useState("");

  const updateVendorPreferencesMutation = useMutation({
    mutationFn: async (vendorPreferences: string) => {
      const response = await fetch("/api/organization/vendor-preferences", {
        method: "PATCH",
        body: JSON.stringify({ vendorPreferences }),
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) {
        throw new Error("Failed to update vendor preferences");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/organization/vendor-preferences"] });
      toast({
        title: "Saved!",
        description: "Company vendor profile has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to save",
        description: "Could not update vendor preferences.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (vendorPreferencesData?.vendorPreferences !== undefined) {
      setVendorPreferencesText(vendorPreferencesData.vendorPreferences || "");
    }
  }, [vendorPreferencesData]);

  const handleCreateInbox = () => {
    if (!username || !displayName) {
      toast({
        title: "Missing information",
        description: "Please fill in all fields.",
        variant: "destructive",
      });
      return;
    }
    createInboxMutation.mutate({ username, domain, displayName });
  };

  const handleSaveVendorPreferences = () => {
    updateVendorPreferencesMutation.mutate(vendorPreferencesText);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Settings</h1>
        <p className="text-muted-foreground">Configure your recruiting copilot</p>
      </div>

      <Tabs defaultValue="inboxes" className="w-full">
        <TabsList>
          <TabsTrigger value="inboxes" data-testid="tab-inboxes">Inboxes</TabsTrigger>
          <TabsTrigger value="company-profile" data-testid="tab-company-profile">Company Profile</TabsTrigger>
          <TabsTrigger value="agents" data-testid="tab-agents">Agents</TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">Templates</TabsTrigger>
          <TabsTrigger value="account" data-testid="tab-account">Account</TabsTrigger>
        </TabsList>

        <TabsContent value="inboxes" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold mb-1">Connected Inboxes</h2>
              <p className="text-sm text-muted-foreground">Manage your AgentMail inboxes</p>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-inbox">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Inbox
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Inbox</DialogTitle>
                  <DialogDescription>
                    Create a new AgentMail inbox to start receiving and processing candidate emails automatically.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="display-name">Display Name</Label>
                    <Input
                      id="display-name"
                      placeholder="e.g., Recruiting Team"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="mt-2"
                      data-testid="input-display-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="username">Email Username</Label>
                    <Input
                      id="username"
                      placeholder="e.g., jobs"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="mt-2 font-mono"
                      data-testid="input-username"
                    />
                  </div>
                  <div>
                    <Label htmlFor="domain">Domain</Label>
                    <Select value={domain} onValueChange={setDomain}>
                      <SelectTrigger className="mt-2 font-mono" data-testid="select-domain">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="agentmail.to">agentmail.to</SelectItem>
                        <SelectItem value="agentmail.io">agentmail.io</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your full email will be: {username || "username"}@{domain}
                    </p>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowCreateDialog(false)} data-testid="button-cancel-create">
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleCreateInbox} 
                      disabled={createInboxMutation.isPending}
                      data-testid="button-submit-create"
                    >
                      {createInboxMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create Inbox"
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
              Loading inboxes...
            </div>
          ) : inboxes.length === 0 ? (
            <Card className="p-12 text-center">
              <Inbox className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No inboxes yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create your first AgentMail inbox to start receiving candidate emails
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {inboxes.map(inbox => (
                <Card key={inbox.id} className="p-4" data-testid={`card-inbox-${inbox.id}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Inbox className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-medium mb-1" data-testid={`text-inbox-name-${inbox.id}`}>{inbox.name}</h3>
                        <p className="text-sm text-muted-foreground font-mono" data-testid={`text-inbox-email-${inbox.id}`}>{inbox.email}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Switch 
                            checked={inbox.isActive} 
                            onCheckedChange={(checked) => {
                              updateInboxMutation.mutate({
                                id: inbox.id,
                                data: {
                                  isActive: checked,
                                  status: checked ? "active" : "inactive"
                                }
                              });
                            }}
                            data-testid={`switch-inbox-${inbox.id}`} 
                          />
                          <span className="text-sm text-muted-foreground">
                            {inbox.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => deleteInboxMutation.mutate(inbox.id)}
                      disabled={deleteInboxMutation.isPending}
                      data-testid={`button-delete-inbox-${inbox.id}`}
                    >
                      {deleteInboxMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4 text-destructive" />
                      )}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">AgentMail API Key</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="api-key">API Key</Label>
                <Input
                  id="api-key"
                  type="password"
                  placeholder="Enter your AgentMail API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="mt-2 font-mono"
                  data-testid="input-api-key"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Get your API key from the AgentMail dashboard
                </p>
              </div>
              <Button data-testid="button-save-api-key">Save API Key</Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="agents" className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-1">Agent Configuration</h2>
            <p className="text-sm text-muted-foreground">Configure automated agent behaviors</p>
          </div>

          <Card className="p-6 space-y-4">
            <div>
              <Label htmlFor="followup-delay">Follow-up Delay (hours)</Label>
              <Input
                id="followup-delay"
                type="number"
                value={followUpDelay}
                onChange={(e) => setFollowUpDelay(e.target.value)}
                className="mt-2 max-w-xs"
                data-testid="input-followup-delay"
              />
              <p className="text-xs text-muted-foreground mt-1">
                How long to wait before sending a follow-up to candidates
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-decline Vendors</Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Automatically decline vendor messages
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-auto-decline-vendors" />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-acknowledge Candidates</Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Send automatic acknowledgment to candidate inquiries
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-auto-ack-candidates" />
            </div>

            <Button data-testid="button-save-agent-settings">Save Settings</Button>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-1">Email Templates</h2>
            <p className="text-sm text-muted-foreground">Customize automated email responses</p>
          </div>

          <Card className="p-6 space-y-4">
            <div>
              <Label htmlFor="candidate-ack">Candidate Acknowledgment</Label>
              <Textarea
                id="candidate-ack"
                rows={4}
                className="mt-2 font-mono text-sm"
                defaultValue="Thank you for your interest! We've received your application and will review it shortly. We'll be in touch soon."
                data-testid="textarea-candidate-ack"
              />
            </div>

            <div>
              <Label htmlFor="vendor-decline">Vendor Decline</Label>
              <Textarea
                id="vendor-decline"
                rows={4}
                className="mt-2 font-mono text-sm"
                defaultValue="Thank you for reaching out. We're not looking for additional services at this time."
                data-testid="textarea-vendor-decline"
              />
            </div>

            <div>
              <Label htmlFor="followup">Candidate Follow-up</Label>
              <Textarea
                id="followup"
                rows={4}
                className="mt-2 font-mono text-sm"
                defaultValue="Just following up on your application. We're still reviewing candidates and will be in touch soon!"
                data-testid="textarea-followup"
              />
            </div>

            <Button data-testid="button-save-templates">Save Templates</Button>
          </Card>
        </TabsContent>

        <TabsContent value="company-profile" className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-1">Company Profile for Vendor Intelligence</h2>
            <p className="text-sm text-muted-foreground">
              Define your company's vendor preferences to help AI agents make intelligent decisions about vendor outreach
            </p>
          </div>

          <Card className="p-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="vendor-preferences">Vendor Profile (Markdown)</Label>
              <p className="text-sm text-muted-foreground">
                Describe your current tools, pain points, and what you're open to exploring. 
                AI agents will use this to intelligently respond to vendor emails.
              </p>
              <Textarea
                id="vendor-preferences"
                rows={20}
                className="mt-2 font-mono text-sm"
                value={vendorPreferencesText}
                onChange={(e) => setVendorPreferencesText(e.target.value)}
                placeholder={`# Current Tools & Stack
- **ATS:** Greenhouse
- **CRM:** Salesforce
- **Email:** Gmail

# Pain Points
- Manual candidate screening takes too much time
- Difficult to track candidate pipeline
- Need better analytics on recruiting funnel

# What We're Open To
- AI-powered screening tools
- Better candidate engagement platforms
- Analytics and reporting solutions

# Not Interested In
- Another job board
- Generic recruiting agencies
- Cold outreach from staffing firms`}
                data-testid="textarea-vendor-preferences"
                disabled={isLoadingVendorPreferences}
              />
            </div>

            <Button 
              onClick={handleSaveVendorPreferences}
              disabled={updateVendorPreferencesMutation.isPending}
              data-testid="button-save-vendor-preferences"
            >
              {updateVendorPreferencesMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Company Profile"
              )}
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-1">Account Settings</h2>
            <p className="text-sm text-muted-foreground">Manage your account and organization</p>
          </div>

          <Card className="p-6 space-y-4">
            <div>
              <Label htmlFor="org-name">Organization Name</Label>
              <Input
                id="org-name"
                defaultValue="Acme Corp"
                className="mt-2 max-w-md"
                data-testid="input-org-name"
              />
            </div>

            <div>
              <Label htmlFor="user-email">Your Email</Label>
              <Input
                id="user-email"
                type="email"
                defaultValue="user@acme.com"
                className="mt-2 max-w-md"
                data-testid="input-user-email"
              />
            </div>

            <div className="pt-4">
              <h3 className="text-lg font-semibold mb-2">Team Members</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Invite team members to collaborate
              </p>
              <Button variant="outline" data-testid="button-invite-member">
                <Plus className="w-4 h-4 mr-2" />
                Invite Member
              </Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
