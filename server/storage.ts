import { db } from "./db";
import {
  type Organization, type InsertOrganization,
  type User, type InsertUser, type UpsertUser,
  type Inbox, type InsertInbox,
  type Job, type InsertJob,
  type Candidate, type InsertCandidate,
  type Thread, type InsertThread,
  type Message, type InsertMessage,
  type Activity, type InsertActivity,
  organizations, users, inboxes, jobs, candidates, threads, messages, activities,
  type LabelType
} from "@shared/schema";
import { eq, desc, and, inArray, or, ilike, sql } from "drizzle-orm";

export interface IStorage {
  getOrganization(id: string): Promise<Organization | undefined>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(id: string, data: Partial<InsertOrganization>): Promise<Organization>;
  
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  getInboxes(organizationId: string): Promise<Inbox[]>;
  getInbox(id: string, organizationId: string): Promise<Inbox | undefined>;
  getInboxByAgentMailId(agentmailInboxId: string): Promise<Inbox | undefined>;
  createInbox(inbox: InsertInbox): Promise<Inbox>;
  updateInbox(id: string, organizationId: string, data: Partial<InsertInbox>): Promise<Inbox>;
  
  getJobs(organizationId: string, activeOnly?: boolean): Promise<Job[]>;
  getJob(id: string, organizationId: string): Promise<Job | undefined>;
  createJob(job: InsertJob): Promise<Job>;
  updateJob(id: string, organizationId: string, data: Partial<InsertJob>): Promise<Job>;
  deleteJob(id: string, organizationId: string): Promise<void>;
  
  getCandidates(organizationId: string, filters?: { jobId?: string, status?: string }): Promise<Candidate[]>;
  getCandidate(id: string, organizationId: string): Promise<Candidate | undefined>;
  getCandidateByEmail(organizationId: string, email: string): Promise<Candidate | undefined>;
  createCandidate(candidate: InsertCandidate): Promise<Candidate>;
  updateCandidate(id: string, organizationId: string, data: Partial<InsertCandidate>): Promise<Candidate>;
  deleteCandidate(id: string, organizationId: string): Promise<void>;
  
  getThreads(organizationId: string, filters?: { labels?: LabelType[], search?: string }): Promise<Thread[]>;
  getThread(id: string, organizationId: string): Promise<Thread | undefined>;
  getThreadByAgentMailId(agentmailThreadId: string, organizationId: string): Promise<Thread | undefined>;
  createThread(thread: InsertThread): Promise<Thread>;
  updateThread(id: string, organizationId: string, data: Partial<InsertThread>): Promise<Thread>;
  
  getMessages(threadId: string, organizationId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  
  getActivities(organizationId: string, limit?: number): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;
}

export class DbStorage implements IStorage {
  async getOrganization(id: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
    return org;
  }

  async createOrganization(org: InsertOrganization): Promise<Organization> {
    const [created] = await db.insert(organizations).values(org).returning();
    return created;
  }

  async updateOrganization(id: string, data: Partial<InsertOrganization>): Promise<Organization> {
    const [updated] = await db.update(organizations)
      .set(data)
      .where(eq(organizations.id, id))
      .returning();
    return updated;
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getInboxes(organizationId: string): Promise<Inbox[]> {
    return db.select().from(inboxes).where(eq(inboxes.organizationId, organizationId));
  }

  async getInbox(id: string, organizationId: string): Promise<Inbox | undefined> {
    const [inbox] = await db.select().from(inboxes).where(
      and(eq(inboxes.id, id), eq(inboxes.organizationId, organizationId))
    );
    return inbox;
  }

  async getInboxByAgentMailId(agentmailInboxId: string): Promise<Inbox | undefined> {
    const [inbox] = await db.select().from(inboxes).where(eq(inboxes.agentmailInboxId, agentmailInboxId));
    return inbox;
  }

  async createInbox(inbox: InsertInbox): Promise<Inbox> {
    const [created] = await db.insert(inboxes).values(inbox).returning();
    return created;
  }

  async updateInbox(id: string, organizationId: string, data: Partial<InsertInbox>): Promise<Inbox> {
    const [updated] = await db.update(inboxes).set(data).where(
      and(eq(inboxes.id, id), eq(inboxes.organizationId, organizationId))
    ).returning();
    return updated;
  }

  async getJobs(organizationId: string, activeOnly = false): Promise<Job[]> {
    const conditions = [eq(jobs.organizationId, organizationId)];
    if (activeOnly) {
      conditions.push(eq(jobs.isActive, true));
    }
    return db.select().from(jobs).where(and(...conditions)).orderBy(desc(jobs.createdAt));
  }

  async getJob(id: string, organizationId: string): Promise<Job | undefined> {
    const [job] = await db.select().from(jobs).where(
      and(eq(jobs.id, id), eq(jobs.organizationId, organizationId))
    );
    return job;
  }

  async createJob(job: InsertJob): Promise<Job> {
    const [created] = await db.insert(jobs).values(job).returning();
    return created;
  }

  async updateJob(id: string, organizationId: string, data: Partial<InsertJob>): Promise<Job> {
    const [updated] = await db.update(jobs).set(data).where(
      and(eq(jobs.id, id), eq(jobs.organizationId, organizationId))
    ).returning();
    return updated;
  }

  async deleteJob(id: string, organizationId: string): Promise<void> {
    await db.update(candidates).set({ jobId: null }).where(
      and(eq(candidates.jobId, id), eq(candidates.organizationId, organizationId))
    );
    
    await db.delete(jobs).where(
      and(eq(jobs.id, id), eq(jobs.organizationId, organizationId))
    );
  }

  async getCandidates(organizationId: string, filters?: { jobId?: string, status?: string }): Promise<Candidate[]> {
    const conditions = [eq(candidates.organizationId, organizationId)];
    
    if (filters?.jobId) {
      conditions.push(eq(candidates.jobId, filters.jobId));
    }
    
    if (filters?.status) {
      conditions.push(eq(candidates.status, filters.status));
    }
    
    return db.select().from(candidates).where(and(...conditions)).orderBy(desc(candidates.updatedAt));
  }

  async getCandidate(id: string, organizationId: string): Promise<Candidate | undefined> {
    const [candidate] = await db.select().from(candidates).where(
      and(eq(candidates.id, id), eq(candidates.organizationId, organizationId))
    );
    return candidate;
  }

  async getCandidateByEmail(organizationId: string, email: string): Promise<Candidate | undefined> {
    const [candidate] = await db.select().from(candidates).where(
      and(
        eq(candidates.organizationId, organizationId),
        eq(candidates.email, email)
      )
    );
    return candidate;
  }

  async createCandidate(candidate: InsertCandidate): Promise<Candidate> {
    const [created] = await db.insert(candidates).values(candidate).returning();
    return created;
  }

  async updateCandidate(id: string, organizationId: string, data: Partial<InsertCandidate>): Promise<Candidate> {
    const updateData = { ...data, updatedAt: new Date() };
    const [updated] = await db.update(candidates).set(updateData).where(
      and(eq(candidates.id, id), eq(candidates.organizationId, organizationId))
    ).returning();
    return updated;
  }

  async deleteCandidate(id: string, organizationId: string): Promise<void> {
    await db.update(threads).set({ candidateId: null }).where(
      and(eq(threads.candidateId, id), eq(threads.organizationId, organizationId))
    );
    
    await db.delete(candidates).where(
      and(eq(candidates.id, id), eq(candidates.organizationId, organizationId))
    );
  }

  async getThreads(organizationId: string, filters?: { labels?: LabelType[], search?: string }): Promise<Thread[]> {
    const conditions = [eq(threads.organizationId, organizationId)];
    
    if (filters?.labels && filters.labels.length > 0) {
      conditions.push(
        sql`${threads.labels} && ARRAY[${sql.join(filters.labels.map(l => sql`${l}`), sql`, `)}]::text[]`
      );
    }
    
    if (filters?.search) {
      conditions.push(
        or(
          ilike(threads.subject, `%${filters.search}%`),
          ilike(threads.fromEmail, `%${filters.search}%`)
        )!
      );
    }
    
    return db.select().from(threads).where(and(...conditions)).orderBy(desc(threads.lastMessageAt));
  }

  async getThread(id: string, organizationId: string): Promise<Thread | undefined> {
    const [thread] = await db.select().from(threads).where(
      and(eq(threads.id, id), eq(threads.organizationId, organizationId))
    );
    return thread;
  }

  async getThreadByAgentMailId(agentmailThreadId: string, organizationId: string): Promise<Thread | undefined> {
    const [thread] = await db.select().from(threads).where(
      and(eq(threads.agentmailThreadId, agentmailThreadId), eq(threads.organizationId, organizationId))
    );
    return thread;
  }

  async createThread(thread: InsertThread): Promise<Thread> {
    const [created] = await db.insert(threads).values(thread).returning();
    return created;
  }

  async updateThread(id: string, organizationId: string, data: Partial<InsertThread>): Promise<Thread> {
    const [updated] = await db.update(threads).set(data).where(
      and(eq(threads.id, id), eq(threads.organizationId, organizationId))
    ).returning();
    return updated;
  }

  async getMessages(threadId: string, organizationId: string): Promise<Message[]> {
    return db.select()
      .from(messages)
      .innerJoin(threads, eq(messages.threadId, threads.id))
      .where(and(eq(messages.threadId, threadId), eq(threads.organizationId, organizationId)))
      .orderBy(messages.createdAt)
      .then(rows => rows.map(row => row.messages));
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [created] = await db.insert(messages).values(message).returning();
    return created;
  }

  async getActivities(organizationId: string, limit = 50): Promise<Activity[]> {
    return db.select().from(activities)
      .where(eq(activities.organizationId, organizationId))
      .orderBy(desc(activities.createdAt))
      .limit(limit);
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [created] = await db.insert(activities).values(activity).returning();
    return created;
  }
}

export const storage = new DbStorage();
