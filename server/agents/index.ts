import OpenAI from "openai";
import { storage } from "../storage";
import type { Thread, Candidate, Job } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
});

export interface EmailContext {
  thread: Thread;
  latestMessageBody: string;
  organizationId: string;
  existingCandidate?: Candidate;
  activeJobs: Job[];
}

export interface AgentResponse {
  action: "reply" | "update_labels" | "create_candidate" | "escalate" | "no_action" | "forward";
  responseText?: string;
  labels?: string[];
  candidateData?: Partial<Candidate>;
  escalationReason?: string;
  forwardTo?: string[];
  ccEmails?: string[];
  metadata?: Record<string, any>;
}

export async function classifyAndProcessEmail(context: EmailContext): Promise<AgentResponse> {
  try {
    const classification = await classifyEmail(context);
    
    console.log(`Email classified as: ${classification.type}`);
    
    switch (classification.type) {
      case "candidate_application":
        return await handleCandidateApplication(context, classification);
      
      case "vendor_outreach":
        return await handleVendorOutreach(context);
      
      case "referral":
        return await handleReferral(context);
      
      case "hiring_manager_inquiry":
        return await handleHiringManagerInquiry(context);
      
      case "candidate_followup":
        return await handleCandidateFollowup(context);
      
      case "needs_human":
        return await handleEscalation(context, classification.reason);
      
      default:
        return {
          action: "update_labels",
          labels: ["needs_human"],
        };
    }
  } catch (error) {
    console.error("Error in classifyAndProcessEmail:", error);
    return {
      action: "escalate",
      escalationReason: `AI processing error: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}

interface EmailClassification {
  type: "candidate_application" | "vendor_outreach" | "referral" | "hiring_manager_inquiry" | "candidate_followup" | "needs_human";
  reason?: string;
  confidence: number;
  extractedInfo?: {
    jobTitle?: string;
    candidateName?: string;
    vendorCompany?: string;
    referrerName?: string;
  };
}

async function classifyEmail(context: EmailContext): Promise<EmailClassification> {
  const systemPrompt = `You are an email classification AI for a recruiting platform. 
Your job is to analyze incoming emails and classify them into one of these categories:

1. candidate_application: Job applications from candidates
2. vendor_outreach: Sales/marketing emails from recruiting vendors
3. referral: Employee referrals for job candidates
4. hiring_manager_inquiry: Questions from hiring managers about candidates or roles
5. candidate_followup: Follow-up messages from existing candidates
6. needs_human: Complex or sensitive emails that require human review

Active job openings: ${context.activeJobs.map(j => j.title).join(", ")}

Analyze the email and respond in JSON format:
{
  "type": "classification_type",
  "confidence": 0.95,
  "reason": "brief explanation",
  "extractedInfo": {}
}`;

  const userPrompt = `From: ${context.thread.fromEmail}
Subject: ${context.thread.subject}

Message:
${context.latestMessageBody}

Classify this email.`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(response.choices[0].message.content || "{}");
  return result;
}

async function handleCandidateApplication(
  context: EmailContext,
  classification: EmailClassification
): Promise<AgentResponse> {
  const { thread, latestMessageBody, organizationId, activeJobs } = context;

  const systemPrompt = `You are a recruiting assistant AI. A candidate has applied for a position.
Your tasks:
1. Analyze their email for relevant experience and job interest
2. Match them to the best-fit job opening
3. Score them 0-100 based on qualifications
4. Write a professional acknowledgment email

Active jobs: ${JSON.stringify(activeJobs.map(j => ({ id: j.id, title: j.title, description: j.description })))}

Respond in JSON format:
{
  "matchedJobId": "job_id",
  "score": 75,
  "experience": "brief summary of qualifications",
  "responseEmail": "email text"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `From: ${thread.fromEmail}\nSubject: ${thread.subject}\n\n${latestMessageBody}` },
    ],
    temperature: 0.7,
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(response.choices[0].message.content || "{}");

  let candidate = context.existingCandidate;
  if (!candidate) {
    candidate = await storage.createCandidate({
      organizationId,
      email: thread.fromEmail,
      name: thread.fromName || extractNameFromEmail(thread.fromEmail),
      jobId: result.matchedJobId,
      status: "new",
      score: result.score,
      notes: result.experience || "",
    });
  } else {
    await storage.updateCandidate(candidate.id, organizationId, {
      score: result.score,
      status: "screened",
      notes: candidate.notes ? `${candidate.notes}\n\nUpdate: ${result.experience}` : result.experience,
    });
  }

  // Find the matched job and get technical contacts
  const matchedJob = activeJobs.find(j => j.id === result.matchedJobId);
  const ccEmails: string[] = [];
  
  // If this is a high-scoring candidate (>75) and job has technical contacts, CC them
  if (result.score > 75 && matchedJob?.technicalContactEmails && matchedJob.technicalContactEmails.length > 0) {
    ccEmails.push(...matchedJob.technicalContactEmails);
  }

  return {
    action: "reply",
    responseText: result.responseEmail,
    labels: ["candidate", "screened"],
    candidateData: { id: candidate.id },
    ccEmails: ccEmails.length > 0 ? ccEmails : undefined,
    metadata: {
      score: result.score,
      matchedJobId: result.matchedJobId,
      ccedTechnicalContacts: ccEmails.length > 0 ? ccEmails : undefined,
    },
  };
}

async function handleVendorOutreach(context: EmailContext): Promise<AgentResponse> {
  const { organizationId, thread, latestMessageBody } = context;
  
  // Fetch organization's vendor preferences
  const org = await storage.getOrganization(organizationId);
  const vendorPreferences = org?.vendorPreferences || "";
  
  const systemPrompt = `You are an intelligent AI assistant managing vendor outreach emails. 
Your job is to analyze vendor emails and respond based on the company's stated preferences.

Company's Vendor Profile:
${vendorPreferences || "No specific preferences provided. Default to polite decline."}

Based on the vendor's offering and the company profile, determine one of three responses:
1. **INTERESTED**: If the vendor's offering aligns with stated pain points or "what we're open to"
2. **REQUEST_INFO**: If potentially relevant but need more specific information
3. **DECLINE**: If not aligned with needs or in the "not interested" category

Respond in JSON:
{
  "decision": "INTERESTED" | "REQUEST_INFO" | "DECLINE",
  "reasoning": "brief explanation of why",
  "responseEmail": "appropriate email response (professional, brief)",
  "actionLabel": "vendor_interested" | "vendor_needs_info" | "vendor_declined"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `Subject: ${thread.subject}\n\nFrom: ${thread.fromEmail}\n\n${latestMessageBody}` },
    ],
    temperature: 0.7,
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(response.choices[0].message.content || "{}");

  return {
    action: "reply",
    responseText: result.responseEmail || "Thank you for reaching out. We're not interested at this time.",
    labels: ["vendor", result.actionLabel || "vendor_declined"],
    metadata: {
      vendorDecision: result.decision,
      reasoning: result.reasoning,
    },
  };
}

async function handleReferral(context: EmailContext): Promise<AgentResponse> {
  const systemPrompt = `You are a recruiting assistant. An employee has sent a candidate referral.
Extract the candidate details and write a thank-you email to the referrer.

Respond in JSON:
{
  "candidateName": "name",
  "candidateEmail": "email",
  "referredForJob": "job title",
  "responseEmail": "thank you message"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `From: ${context.thread.fromEmail}\n\n${context.latestMessageBody}` },
    ],
    temperature: 0.7,
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(response.choices[0].message.content || "{}");

  return {
    action: "reply",
    responseText: result.responseEmail,
    labels: ["referral", "replied"],
    metadata: {
      candidateName: result.candidateName,
      candidateEmail: result.candidateEmail,
    },
  };
}

async function handleHiringManagerInquiry(context: EmailContext): Promise<AgentResponse> {
  const { thread, latestMessageBody, organizationId } = context;
  
  // First, check if this is a job requisition request
  const classificationPrompt = `You are a recruiting AI. Analyze this email from a hiring manager.
Is this a job requisition request (asking to create/post a new job opening)?

Respond in JSON:
{
  "isJobRequisition": true/false,
  "reason": "brief explanation"
}`;

  const classificationResponse = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: classificationPrompt },
      { role: "user", content: `From: ${thread.fromEmail}\nSubject: ${thread.subject}\n\n${latestMessageBody}` },
    ],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const classification = JSON.parse(classificationResponse.choices[0].message.content || "{}");

  // If this is a job requisition request, try to extract job details
  if (classification.isJobRequisition) {
    const extractionPrompt = `You are a recruiting AI. Analyze this hiring manager's job requisition request and evaluate if it contains ADEQUATE information to create a professional job posting.

Evaluate each field for both presence AND quality:

1. **Title**: Must be specific (e.g., "Senior React Developer" not just "developer")
2. **Description**: Must explain what the person will actually do, not just "we need someone" - needs at least 1-2 sentences of substance
3. **Location**: Must be clear (e.g., "San Francisco, CA - Remote", "New York office", "Hybrid - Austin, TX")
4. **Requirements**: Should have at least 2-3 meaningful qualifications/skills

IMPORTANT: Set "hasEnoughInfo" to TRUE only if ALL fields have ADEQUATE detail. If information is too vague, incomplete, or lacking substance, set it to FALSE and specify what needs improvement.

Respond in JSON:
{
  "hasEnoughInfo": true/false,
  "title": "extracted job title or null",
  "description": "extracted job description or null",
  "location": "extracted location or null",
  "requirements": ["req1", "req2"] or [],
  "inadequateFields": [
    {"field": "title", "issue": "too vague, needs specificity"},
    {"field": "description", "issue": "lacks detail about responsibilities"}
  ],
  "feedbackForHiringManager": "brief message about what needs improvement"
}`;

    const extractionResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: extractionPrompt },
        { role: "user", content: `From: ${thread.fromEmail}\nSubject: ${thread.subject}\n\n${latestMessageBody}` },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" },
    });

    const jobData = JSON.parse(extractionResponse.choices[0].message.content || "{}");

    // If we have enough information, create the job
    if (jobData.hasEnoughInfo && jobData.title && jobData.description) {
      const job = await storage.createJob({
        organizationId,
        title: jobData.title,
        description: jobData.description,
        location: jobData.location || "Not specified",
        requirements: jobData.requirements || [],
        hiringManagerEmail: thread.fromEmail,
        technicalContactEmails: [],
        isActive: true,
      });

      // Log the auto-created job in the activity feed
      await storage.createActivity({
        organizationId,
        type: "job_created",
        title: `Auto-created job: ${job.title}`,
        description: `Job automatically created from hiring manager request (${thread.fromEmail})`,
        threadId: thread.id,
        metadata: {
          jobId: job.id,
          jobTitle: job.title,
          location: job.location,
          autoCreated: true,
          hiringManager: thread.fromEmail,
        },
      });

      const confirmationEmail = `Thank you for your job requisition request!

I've created the job posting with the following details:

Job Title: ${job.title}
Location: ${job.location}
Description: ${job.description}
${job.requirements && job.requirements.length > 0 ? `\nRequirements:\n${job.requirements.map(r => `  - ${r}`).join('\n')}` : ''}

The job posting is now active and I'll start screening candidates against these criteria. You'll receive notifications about strong candidates automatically.

If you need to make any changes to this posting, please let me know!

Best regards,
Your Recruiting AI`;

      return {
        action: "reply",
        responseText: confirmationEmail,
        labels: ["hiring_manager", "job_created", "replied"],
        metadata: {
          jobId: job.id,
          jobTitle: job.title,
          autoCreated: true,
        },
      };
    } else {
      // Not enough information - ask for more details
      let detailsNeeded = "";
      
      if (jobData.inadequateFields && jobData.inadequateFields.length > 0) {
        detailsNeeded = "I need more details to create a complete job posting:\n\n" +
          jobData.inadequateFields.map((item: any) => 
            `  • ${item.field.charAt(0).toUpperCase() + item.field.slice(1)}: ${item.issue}`
          ).join('\n');
      } else if (jobData.feedbackForHiringManager) {
        detailsNeeded = jobData.feedbackForHiringManager;
      } else {
        detailsNeeded = `Please provide complete details:
  • Job title (be specific, e.g., "Senior Frontend Developer" not just "developer")
  • Job description (what will they do day-to-day? what's the role about?)
  • Location (office location, remote, or hybrid)
  • Requirements (at least 2-3 key qualifications or skills needed)`;
      }

      const requestMoreInfoEmail = `Thank you for your job requisition request!

${detailsNeeded}

Once you provide these details, I'll create the job posting right away and start screening candidates for you!

Best regards,
Your Recruiting AI`;

      return {
        action: "reply",
        responseText: requestMoreInfoEmail,
        labels: ["hiring_manager", "needs_info", "replied"],
        metadata: {
          inadequateFields: jobData.inadequateFields || [],
          feedback: jobData.feedbackForHiringManager,
        },
      };
    }
  }

  // Not a job requisition - check if we should forward to other hiring managers
  const jobsWithManagers = context.activeJobs.filter(j => j.hiringManagerEmail);
  
  if (jobsWithManagers.length > 0) {
    const hiringManagerEmails = jobsWithManagers
      .map(j => j.hiringManagerEmail)
      .filter((email): email is string => !!email);
    
    return {
      action: "forward",
      forwardTo: hiringManagerEmails,
      labels: ["hiring_manager", "forwarded"],
      metadata: {
        forwardedTo: hiringManagerEmails,
        reason: "Hiring manager inquiry",
      },
    };
  }
  
  // Default: escalate for human review
  return {
    action: "update_labels",
    labels: ["hiring_manager", "needs_human"],
  };
}

async function handleCandidateFollowup(context: EmailContext): Promise<AgentResponse> {
  if (!context.existingCandidate) {
    return {
      action: "update_labels",
      labels: ["needs_human"],
    };
  }

  const systemPrompt = `You are a recruiting assistant. A candidate is following up on their application.
Candidate status: ${context.existingCandidate.status}
Candidate score: ${context.existingCandidate.score}

Write a professional response. If they scored well (>70), be encouraging. If lower, be polite but realistic.`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: context.latestMessageBody },
    ],
    temperature: 0.7,
  });

  return {
    action: "reply",
    responseText: response.choices[0].message.content || "",
    labels: ["candidate", "followed_up"],
  };
}

async function handleEscalation(context: EmailContext, reason?: string): Promise<AgentResponse> {
  return {
    action: "escalate",
    escalationReason: reason || "Email requires human review",
    labels: ["needs_human"],
  };
}

function extractNameFromEmail(email: string): string {
  const match = email.match(/^"?([^"<]+)"?\s*</);
  if (match && match[1]) {
    return match[1].trim();
  }
  
  const atIndex = email.indexOf("@");
  if (atIndex > 0) {
    return email.substring(0, atIndex);
  }
  
  return email;
}
