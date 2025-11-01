import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Bot, Zap, Shield } from "lucide-react";

export default function LandingPage() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="h-6 w-6 text-primary" />
            <span className="text-xl font-semibold">Recruiting Inbox Copilot</span>
          </div>
          <Button onClick={handleLogin} data-testid="button-login">
            Log In
          </Button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-5xl font-bold mb-6">
            Automate Your Recruiting Inbox
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            AI-powered email management for recruiting teams. Screen candidates, send responses, and track applications automatically.
          </p>
          <Button size="lg" onClick={handleLogin} data-testid="button-get-started">
            Get Started
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card>
            <CardHeader>
              <Bot className="h-8 w-8 mb-2 text-primary" />
              <CardTitle>Multi-Agent AI</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                7 specialized AI agents handle candidate applications, vendor outreach, referrals, and more
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Zap className="h-8 w-8 mb-2 text-primary" />
              <CardTitle>Instant Screening</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Automatically extract profiles, score candidates against job descriptions, and send responses
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Mail className="h-8 w-8 mb-2 text-primary" />
              <CardTitle>Self-Serve Inboxes</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Create and manage recruiting inboxes directly from the app with one click
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="h-8 w-8 mb-2 text-primary" />
              <CardTitle>Smart Escalation</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Complex cases automatically flagged for human review with full context
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>How It Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold">
                  1
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Create Your Inbox</h3>
                  <p className="text-sm text-muted-foreground">
                    Set up a dedicated recruiting email address in seconds
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold">
                  2
                </div>
                <div>
                  <h3 className="font-semibold mb-1">AI Agents Process Emails</h3>
                  <p className="text-sm text-muted-foreground">
                    Incoming emails are automatically triaged, candidates are screened, and responses sent
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold">
                  3
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Review & Track</h3>
                  <p className="text-sm text-muted-foreground">
                    Monitor all activity with real-time dashboards and activity logs
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Recruiting Inbox Copilot - Intelligent Email Automation for Recruiting Teams</p>
        </div>
      </footer>
    </div>
  );
}
