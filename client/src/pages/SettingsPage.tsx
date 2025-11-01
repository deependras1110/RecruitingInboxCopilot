import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Inbox, Plus, Trash2 } from "lucide-react";

export default function SettingsPage() {
  const [apiKey, setApiKey] = useState("");
  const [followUpDelay, setFollowUpDelay] = useState("48");

  const mockInboxes = [
    { id: "1", name: "Main Recruiting", email: "jobs@company.agentmail.to", active: true },
    { id: "2", name: "General Inquiries", email: "info@company.agentmail.to", active: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Settings</h1>
        <p className="text-muted-foreground">Configure your recruiting copilot</p>
      </div>

      <Tabs defaultValue="inboxes" className="w-full">
        <TabsList>
          <TabsTrigger value="inboxes" data-testid="tab-inboxes">Inboxes</TabsTrigger>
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
            <Button data-testid="button-create-inbox">
              <Plus className="w-4 h-4 mr-2" />
              Create Inbox
            </Button>
          </div>

          <div className="space-y-3">
            {mockInboxes.map(inbox => (
              <Card key={inbox.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Inbox className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium mb-1">{inbox.name}</h3>
                      <p className="text-sm text-muted-foreground font-mono">{inbox.email}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Switch checked={inbox.active} data-testid={`switch-inbox-${inbox.id}`} />
                        <span className="text-sm text-muted-foreground">Active</span>
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" data-testid={`button-delete-inbox-${inbox.id}`}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>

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
