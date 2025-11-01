import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertThreadSchema,
  insertCandidateSchema,
  insertJobSchema,
  insertActivitySchema,
  insertInboxSchema,
  type LabelType
} from "@shared/schema";
import { fromZodError } from "zod-validation-error";
import { z } from "zod";
import { processAgentMailWebhook, createInboxViaAgentMail } from "./agentmail";
import { setupAuth, isAuthenticated } from "./replitAuth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Auth
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  
  app.get("/api/threads", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const labels = req.query.labels ? (req.query.labels as string).split(",") as LabelType[] : undefined;
      const search = req.query.search as string | undefined;
      
      const threads = await storage.getThreads(organizationId, { labels, search });
      res.json(threads);
    } catch (error) {
      console.error("Error fetching threads:", error);
      res.status(500).json({ error: "Failed to fetch threads" });
    }
  });

  app.get("/api/threads/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const thread = await storage.getThread(req.params.id, organizationId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }
      res.json(thread);
    } catch (error) {
      console.error("Error fetching thread:", error);
      res.status(500).json({ error: "Failed to fetch thread" });
    }
  });

  app.get("/api/threads/:id/messages", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const messages = await storage.getMessages(req.params.id, organizationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.patch("/api/threads/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const updateSchema = insertThreadSchema.partial();
      const validationResult = updateSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const updated = await storage.updateThread(req.params.id, organizationId, validationResult.data);
      if (!updated) {
        return res.status(404).json({ error: "Thread not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating thread:", error);
      res.status(500).json({ error: "Failed to update thread" });
    }
  });

  app.post("/api/threads/:id/generate-draft", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const threadId = req.params.id;
      
      const thread = await storage.getThread(threadId, organizationId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }

      const messages = await storage.getMessages(threadId, organizationId);
      const activeJobs = await storage.getJobs(organizationId, true);
      
      const candidate = thread.candidateId 
        ? await storage.getCandidate(thread.candidateId, organizationId) 
        : undefined;

      const { generateEmailDraft } = await import("./agentmail");
      const draft = await generateEmailDraft({
        thread,
        messages,
        candidate,
        activeJobs,
      });

      res.json({ draft });
    } catch (error) {
      console.error("Error generating email draft:", error);
      res.status(500).json({ error: "Failed to generate draft" });
    }
  });

  app.post("/api/threads/:id/send-email", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const threadId = req.params.id;
      
      const { subject, body } = req.body;
      if (!subject || !body) {
        return res.status(400).json({ error: "Subject and body are required" });
      }

      const thread = await storage.getThread(threadId, organizationId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }

      const inboxes = await storage.getInboxes(organizationId);
      const inbox = inboxes.find(i => i.isActive && i.agentmailInboxId);
      if (!inbox || !inbox.agentmailInboxId) {
        return res.status(404).json({ error: "No active inbox found" });
      }

      const { sendEmailViaAgentMail } = await import("./agentmail");
      const result = await sendEmailViaAgentMail({
        inboxId: inbox.agentmailInboxId,
        to: thread.fromEmail,
        subject,
        text: body,
        threadId: thread.agentmailThreadId || undefined,
      });

      if (!result.success) {
        return res.status(500).json({ error: result.error || "Failed to send email" });
      }

      if (result.messageId) {
        await storage.createMessage({
          threadId: thread.id,
          agentmailMessageId: result.messageId,
          fromEmail: inbox.email,
          toEmail: thread.fromEmail,
          subject,
          body,
          isOutbound: true,
        });

        await storage.updateThread(threadId, organizationId, {
          lastMessageAt: new Date(),
          messageCount: thread.messageCount + 1,
        });

        await storage.createActivity({
          organizationId,
          type: "email_sent",
          title: `Manual reply sent to ${thread.fromName || thread.fromEmail}`,
          description: `Subject: ${subject}`,
          threadId: thread.id,
        });
      }

      res.json({ success: true, messageId: result.messageId });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ error: "Failed to send email" });
    }
  });

  app.get("/api/candidates", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const jobId = req.query.jobId as string | undefined;
      const status = req.query.status as string | undefined;
      
      const candidates = await storage.getCandidates(organizationId, { jobId, status });
      res.json(candidates);
    } catch (error) {
      console.error("Error fetching candidates:", error);
      res.status(500).json({ error: "Failed to fetch candidates" });
    }
  });

  app.get("/api/candidates/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const candidate = await storage.getCandidate(req.params.id, organizationId);
      if (!candidate) {
        return res.status(404).json({ error: "Candidate not found" });
      }
      res.json(candidate);
    } catch (error) {
      console.error("Error fetching candidate:", error);
      res.status(500).json({ error: "Failed to fetch candidate" });
    }
  });

  app.post("/api/candidates", isAuthenticated, async (req: any, res: Response) => {
    try {
      // Inject organizationId from authenticated user to prevent cross-tenant data creation
      const payload = { ...req.body, organizationId: req.organizationId };
      
      const validationResult = insertCandidateSchema.safeParse(payload);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const candidate = await storage.createCandidate(validationResult.data);
      res.status(201).json(candidate);
    } catch (error) {
      console.error("Error creating candidate:", error);
      res.status(500).json({ error: "Failed to create candidate" });
    }
  });

  app.patch("/api/candidates/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const updateSchema = insertCandidateSchema.partial();
      const validationResult = updateSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const updated = await storage.updateCandidate(req.params.id, organizationId, validationResult.data);
      if (!updated) {
        return res.status(404).json({ error: "Candidate not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating candidate:", error);
      res.status(500).json({ error: "Failed to update candidate" });
    }
  });

  app.delete("/api/candidates/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const candidate = await storage.getCandidate(req.params.id, organizationId);
      if (!candidate) {
        return res.status(404).json({ error: "Candidate not found" });
      }
      
      await storage.deleteCandidate(req.params.id, organizationId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting candidate:", error);
      res.status(500).json({ error: "Failed to delete candidate" });
    }
  });

  app.get("/api/jobs", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const activeOnly = req.query.activeOnly === "true";
      
      const jobs = await storage.getJobs(organizationId, activeOnly);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  });

  app.get("/api/jobs/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const job = await storage.getJob(req.params.id, organizationId);
      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Error fetching job:", error);
      res.status(500).json({ error: "Failed to fetch job" });
    }
  });

  app.post("/api/jobs", isAuthenticated, async (req: any, res: Response) => {
    try {
      // Inject organizationId from authenticated user to prevent cross-tenant data creation
      const payload = { ...req.body, organizationId: req.organizationId };
      
      const validationResult = insertJobSchema.safeParse(payload);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const job = await storage.createJob(validationResult.data);
      res.status(201).json(job);
    } catch (error) {
      console.error("Error creating job:", error);
      res.status(500).json({ error: "Failed to create job" });
    }
  });

  app.patch("/api/jobs/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const updateSchema = insertJobSchema.partial();
      const validationResult = updateSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const updated = await storage.updateJob(req.params.id, organizationId, validationResult.data);
      if (!updated) {
        return res.status(404).json({ error: "Job not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating job:", error);
      res.status(500).json({ error: "Failed to update job" });
    }
  });

  app.delete("/api/jobs/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const job = await storage.getJob(req.params.id, organizationId);
      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }
      
      await storage.deleteJob(req.params.id, organizationId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting job:", error);
      res.status(500).json({ error: "Failed to delete job" });
    }
  });

  app.get("/api/activities", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      
      const activities = await storage.getActivities(organizationId, limit);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ error: "Failed to fetch activities" });
    }
  });

  app.get("/api/inboxes", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const inboxes = await storage.getInboxes(organizationId);
      res.json(inboxes);
    } catch (error) {
      console.error("Error fetching inboxes:", error);
      res.status(500).json({ error: "Failed to fetch inboxes" });
    }
  });

  app.post("/api/inboxes", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const createInboxSchema = z.object({
        username: z.string().min(1),
        domain: z.string().min(1),
        displayName: z.string().min(1),
        ownerUserId: z.string().optional(),
      });
      
      const validationResult = createInboxSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const { username, domain, displayName, ownerUserId } = validationResult.data;
      const email = `${username}@${domain}`;
      
      const webhookUrl = `${req.protocol}://${req.get('host')}/webhooks/agentmail`;
      
      const agentMailResult = await createInboxViaAgentMail({
        username,
        domain,
        displayName,
        webhookUrl,
      });
      
      if (!agentMailResult.success) {
        return res.status(500).json({ 
          error: "Failed to create inbox via AgentMail",
          details: agentMailResult.error 
        });
      }
      
      const inbox = await storage.createInbox({
        organizationId,
        ownerUserId,
        email: agentMailResult.email || email,
        name: displayName,
        agentmailInboxId: agentMailResult.inboxId,
        agentmailUsername: username,
        domain,
        status: "active",
        isActive: true,
        activatedAt: new Date(),
      });
      
      await storage.createActivity({
        organizationId,
        type: "inbox_created",
        title: `Inbox created: ${inbox.email}`,
        description: `New AgentMail inbox activated by user`,
      });
      
      res.status(201).json(inbox);
    } catch (error) {
      console.error("Error creating inbox:", error);
      res.status(500).json({ error: "Failed to create inbox" });
    }
  });

  app.patch("/api/inboxes/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const updateSchema = z.object({
        status: z.enum(["active", "inactive", "deactivated"]).optional(),
        name: z.string().optional(),
        isActive: z.boolean().optional(),
      });
      
      const validationResult = updateSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const updates: any = { ...validationResult.data };
      
      if (validationResult.data.status === "deactivated") {
        updates.isActive = false;
        updates.deactivatedAt = new Date();
      }
      
      const updated = await storage.updateInbox(req.params.id, organizationId, updates);
      if (!updated) {
        return res.status(404).json({ error: "Inbox not found" });
      }
      
      await storage.createActivity({
        organizationId,
        type: "inbox_updated",
        title: `Inbox updated: ${updated.email}`,
        description: validationResult.data.status ? `Status changed to ${validationResult.data.status}` : "Inbox settings updated",
      });
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating inbox:", error);
      res.status(500).json({ error: "Failed to update inbox" });
    }
  });

  app.delete("/api/inboxes/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const updated = await storage.updateInbox(req.params.id, organizationId, {
        status: "deactivated",
        isActive: false,
        deactivatedAt: new Date(),
      });
      
      if (!updated) {
        return res.status(404).json({ error: "Inbox not found" });
      }
      
      await storage.createActivity({
        organizationId,
        type: "inbox_deactivated",
        title: `Inbox deactivated: ${updated.email}`,
        description: "Inbox has been deactivated and will no longer receive emails",
      });
      
      res.json({ success: true, message: "Inbox deactivated successfully" });
    } catch (error) {
      console.error("Error deactivating inbox:", error);
      res.status(500).json({ error: "Failed to deactivate inbox" });
    }
  });

  app.get("/api/stats", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      
      const [allThreads, allCandidates, activeJobs] = await Promise.all([
        storage.getThreads(organizationId),
        storage.getCandidates(organizationId),
        storage.getJobs(organizationId, true)
      ]);

      const unrepliedThreads = allThreads.filter(t => t.labels?.includes("unreplied")).length;
      const screenedCandidates = allCandidates.filter(c => c.status === "screened").length;
      const avgScore = allCandidates.length > 0
        ? Math.round(allCandidates.reduce((sum, c) => sum + (c.score || 0), 0) / allCandidates.length)
        : 0;

      res.json({
        unrepliedCount: unrepliedThreads,
        screenedCount: screenedCandidates,
        avgCandidateScore: avgScore,
        activeJobsCount: activeJobs.length,
        totalThreads: allThreads.length,
        totalCandidates: allCandidates.length
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.get("/api/organization/vendor-preferences", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const org = await storage.getOrganization(organizationId);
      
      if (!org) {
        return res.status(404).json({ error: "Organization not found" });
      }
      
      res.json({ vendorPreferences: org.vendorPreferences || "" });
    } catch (error) {
      console.error("Error fetching vendor preferences:", error);
      res.status(500).json({ error: "Failed to fetch vendor preferences" });
    }
  });

  app.patch("/api/organization/vendor-preferences", isAuthenticated, async (req: any, res: Response) => {
    try {
      const organizationId = req.organizationId;
      const { vendorPreferences } = req.body;
      
      const updated = await storage.updateOrganization(organizationId, { vendorPreferences });
      
      await storage.createActivity({
        organizationId,
        type: "settings_updated",
        title: "Vendor preferences updated",
        description: "Company vendor profile has been updated",
      });
      
      res.json({ vendorPreferences: updated.vendorPreferences || "" });
    } catch (error) {
      console.error("Error updating vendor preferences:", error);
      res.status(500).json({ error: "Failed to update vendor preferences" });
    }
  });

  app.post("/webhooks/agentmail", async (req: any, res: Response) => {
    res.status(200).json({ received: true });
    
    setImmediate(async () => {
      try {
        await processAgentMailWebhook(req.body);
      } catch (error) {
        console.error("Error processing AgentMail webhook:", error);
      }
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}
