import { storage } from "./storage";
import type { InsertThread, InsertMessage } from "@shared/schema";
import { classifyAndProcessEmail, type EmailContext } from "./agents";
import { AgentMailClient } from "agentmail";

interface AgentMailWebhookPayload {
  type: "message_received";
  inbox_id: string;
  message_id: string;
  thread_id?: string;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content_type: string;
    size: number;
    url?: string;
  }>;
  timestamp: string;
  headers?: Record<string, string>;
}

export async function processAgentMailWebhook(payload: any): Promise<void> {
  try {
    console.log(`[Webhook] Received payload:`, JSON.stringify(payload, null, 2));
    
    // AgentMail uses different field names - normalize them
    const inboxId = payload.inbox_id || payload.inboxId || payload.to?.[0]?.split('@')[1];
    const from = payload.from || payload.sender || payload.fromEmail;
    const messageType = payload.type || payload.event || payload.eventType;
    
    console.log(`Processing AgentMail webhook: ${messageType} from ${from}`);

    const inbox = await storage.getInboxByAgentMailId(inboxId);
    if (!inbox) {
      console.error(`Inbox not found for AgentMail ID: ${inboxId}`);
      console.error(`Available inbox IDs in database:`, await storage.getInboxes(payload.organizationId || ""));
      return;
    }

    const organizationId = inbox.organizationId;

    let thread = payload.thread_id 
      ? await storage.getThreadByAgentMailId(payload.thread_id, organizationId)
      : undefined;

    const isNewThread = !thread;

    if (!thread) {
      const threadData: InsertThread = {
        organizationId,
        inboxId: inbox.id,
        agentmailThreadId: payload.thread_id || payload.message_id,
        fromEmail: payload.from,
        fromName: extractNameFromEmail(payload.from),
        subject: payload.subject,
        labels: ["unreplied"],
        lastMessageAt: new Date(payload.timestamp),
      };

      thread = await storage.createThread(threadData);
      console.log(`Created new thread: ${thread.id}`);
    } else {
      thread = await storage.updateThread(thread.id, organizationId, {
        lastMessageAt: new Date(payload.timestamp),
        messageCount: (thread.messageCount || 0) + 1,
      });
    }

    const messageData: InsertMessage = {
      threadId: thread.id,
      agentmailMessageId: payload.message_id,
      fromEmail: payload.from,
      toEmail: payload.to[0],
      subject: payload.subject,
      body: payload.text || payload.html || "",
      isOutbound: false,
    };

    const message = await storage.createMessage(messageData);
    console.log(`Created message: ${message.id} in thread: ${thread.id}`);

    if (isNewThread) {
      await storage.createActivity({
        organizationId,
        type: "email_received",
        title: `New email from ${extractNameFromEmail(payload.from)}`,
        description: payload.subject,
        threadId: thread.id,
        metadata: {
          messageId: message.id,
          from: payload.from,
          subject: payload.subject,
        },
      });
    }

    const existingCandidate = await storage.getCandidateByEmail(organizationId, payload.from);
    const activeJobs = await storage.getJobs(organizationId, true);

    const emailContext: EmailContext = {
      thread,
      latestMessageBody: payload.text || payload.html || "",
      organizationId,
      existingCandidate,
      activeJobs,
    };

    const agentResponse = await classifyAndProcessEmail(emailContext);

    const threadUpdates: Partial<typeof thread> = {};
    
    if (agentResponse.labels && agentResponse.labels.length > 0) {
      threadUpdates.labels = agentResponse.labels;
    }

    if (agentResponse.candidateData?.id) {
      threadUpdates.candidateId = agentResponse.candidateData.id;
    }

    if (Object.keys(threadUpdates).length > 0) {
      thread = await storage.updateThread(thread.id, organizationId, threadUpdates);
    }

    if (agentResponse.metadata) {
      await storage.createActivity({
        organizationId,
        type: "ai_processing",
        title: "AI classified email",
        description: `Action: ${agentResponse.action}`,
        threadId: thread.id,
        metadata: agentResponse.metadata,
      });
    }

    if (agentResponse.action === "reply" && agentResponse.responseText) {
      const sendResult = await sendEmailViaAgentMail({
        inboxId: payload.inbox_id,
        to: payload.from,
        subject: `Re: ${payload.subject}`,
        text: agentResponse.responseText,
        threadId: payload.thread_id,
        messageId: payload.message_id,
      });

      if (sendResult.success && sendResult.messageId) {
        await storage.createMessage({
          threadId: thread.id,
          agentmailMessageId: sendResult.messageId,
          fromEmail: payload.to[0],
          toEmail: payload.from,
          subject: `Re: ${payload.subject}`,
          body: agentResponse.responseText,
          isOutbound: true,
        });

        const replyThreadUpdates: Partial<typeof thread> = {
          lastMessageAt: new Date(),
          messageCount: thread.messageCount + 1,
        };

        if (agentResponse.labels && agentResponse.labels.length > 0) {
          replyThreadUpdates.labels = agentResponse.labels;
        }

        await storage.updateThread(thread.id, organizationId, replyThreadUpdates);

        await storage.createActivity({
          organizationId,
          type: "email_sent",
          title: `AI replied to ${extractNameFromEmail(payload.from)}`,
          description: `Automated response sent`,
          threadId: thread.id,
        });
      } else {
        console.error(`Failed to send email via AgentMail:`, sendResult.error);
        
        await storage.createActivity({
          organizationId,
          type: "error",
          title: `Failed to send AI reply`,
          description: sendResult.error || "Unknown error",
          threadId: thread.id,
        });
      }
    }

    if (agentResponse.action === "escalate") {
      await storage.createActivity({
        organizationId,
        type: "escalation",
        title: `Thread escalated: ${thread.subject}`,
        description: agentResponse.escalationReason || "Requires human review",
        threadId: thread.id,
      });
    }

    console.log(`Successfully processed webhook for thread: ${thread.id}`, {
      action: agentResponse.action,
      labels: agentResponse.labels,
    });
  } catch (error) {
    console.error("Error processing AgentMail webhook:", error);
    throw error;
  }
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

const agentMailClient = process.env.AGENTMAIL_API_KEY 
  ? new AgentMailClient({ apiKey: process.env.AGENTMAIL_API_KEY })
  : null;

export async function createInboxViaAgentMail(params: {
  username: string;
  domain: string;
  displayName: string;
  webhookUrl?: string;
}): Promise<{ success: boolean; inboxId?: string; email?: string; error?: string }> {
  try {
    console.log(`[AgentMail] Creating inbox ${params.username}@${params.domain}`);
    
    if (!agentMailClient) {
      console.warn("[AgentMail] No API key configured - inbox creation mocked (dev mode)");
      const mockInboxId = `mock_inbox_${Date.now()}`;
      return { 
        success: true, 
        inboxId: mockInboxId,
        email: `${params.username}@${params.domain}`
      };
    }

    const result: any = await agentMailClient.inboxes.create({
      username: params.username,
      domain: params.domain,
      displayName: params.displayName,
    });

    const inboxId = result.inboxId || result.inbox_id || result.id;
    const email = result.email || result.address || `${params.username}@${params.domain}`;
    
    console.log(`[AgentMail] Inbox created successfully. ID: ${inboxId}, Email: ${email}`);

    if (params.webhookUrl && inboxId) {
      try {
        const webhookResult: any = await (agentMailClient as any).webhooks?.create({
          inboxId: inboxId,
          url: params.webhookUrl,
          eventTypes: ["message.received"],
        });
        console.log(`[AgentMail] Webhook configured for inbox ${inboxId}:`, webhookResult);
      } catch (webhookError) {
        console.warn("[AgentMail] Could not set up webhook (will need manual configuration):", webhookError);
      }
    }

    return {
      success: true,
      inboxId: inboxId,
      email: email,
    };
  } catch (error) {
    console.error("[AgentMail] Error creating inbox:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function sendEmailViaAgentMail(params: {
  inboxId: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  threadId?: string;
  messageId?: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    console.log(`[AgentMail] Sending email to ${params.to} via inbox ${params.inboxId}`);
    
    if (!agentMailClient) {
      console.warn("[AgentMail] No API key configured - email not sent (dev mode)");
      const mockMessageId = `mock_msg_${Date.now()}`;
      return { success: true, messageId: mockMessageId };
    }

    if (params.messageId) {
      const result = await agentMailClient.inboxes.messages.reply(
        params.inboxId,
        params.messageId,
        {
          text: params.text,
          html: params.html,
        }
      );
      
      console.log(`[AgentMail] Reply sent successfully. Message ID: ${result.messageId}`);
      return { success: true, messageId: result.messageId };
    } else {
      const result = await agentMailClient.inboxes.messages.send(
        params.inboxId,
        {
          to: [params.to],
          subject: params.subject,
          text: params.text,
          html: params.html,
        }
      );
      
      console.log(`[AgentMail] Email sent successfully. Message ID: ${result.messageId}`);
      return { success: true, messageId: result.messageId };
    }
  } catch (error) {
    console.error("[AgentMail] Error sending email:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
