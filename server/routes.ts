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
import { processAgentMailWebhook } from "./agentmail";

export async function registerRoutes(app: Express): Promise<Server> {
  
  app.get("/api/threads", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      
      const labels = req.query.labels ? (req.query.labels as string).split(",") as LabelType[] : undefined;
      const search = req.query.search as string | undefined;
      
      const threads = await storage.getThreads(organizationId, { labels, search });
      res.json(threads);
    } catch (error) {
      console.error("Error fetching threads:", error);
      res.status(500).json({ error: "Failed to fetch threads" });
    }
  });

  app.get("/api/threads/:id", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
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

  app.get("/api/threads/:id/messages", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      const messages = await storage.getMessages(req.params.id, organizationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.patch("/api/threads/:id", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      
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

  app.get("/api/candidates", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      const jobId = req.query.jobId as string | undefined;
      const status = req.query.status as string | undefined;
      
      const candidates = await storage.getCandidates(organizationId, { jobId, status });
      res.json(candidates);
    } catch (error) {
      console.error("Error fetching candidates:", error);
      res.status(500).json({ error: "Failed to fetch candidates" });
    }
  });

  app.get("/api/candidates/:id", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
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

  app.post("/api/candidates", async (req: Request, res: Response) => {
    try {
      const validationResult = insertCandidateSchema.safeParse(req.body);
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

  app.patch("/api/candidates/:id", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      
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

  app.get("/api/jobs", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      const activeOnly = req.query.activeOnly === "true";
      
      const jobs = await storage.getJobs(organizationId, activeOnly);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  });

  app.get("/api/jobs/:id", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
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

  app.post("/api/jobs", async (req: Request, res: Response) => {
    try {
      const validationResult = insertJobSchema.safeParse(req.body);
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

  app.patch("/api/jobs/:id", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      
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

  app.get("/api/activities", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      
      const activities = await storage.getActivities(organizationId, limit);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ error: "Failed to fetch activities" });
    }
  });

  app.get("/api/inboxes", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      const inboxes = await storage.getInboxes(organizationId);
      res.json(inboxes);
    } catch (error) {
      console.error("Error fetching inboxes:", error);
      res.status(500).json({ error: "Failed to fetch inboxes" });
    }
  });

  app.post("/api/inboxes", async (req: Request, res: Response) => {
    try {
      const validationResult = insertInboxSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: fromZodError(validationResult.error).message });
      }
      
      const inbox = await storage.createInbox(validationResult.data);
      res.status(201).json(inbox);
    } catch (error) {
      console.error("Error creating inbox:", error);
      res.status(500).json({ error: "Failed to create inbox" });
    }
  });

  app.get("/api/stats", async (req: Request, res: Response) => {
    try {
      const organizationId = req.headers["x-organization-id"] as string || "demo-org";
      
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

  app.post("/webhooks/agentmail", async (req: Request, res: Response) => {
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
