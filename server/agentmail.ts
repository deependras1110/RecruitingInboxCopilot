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
    const eventType = payload.event_type || payload.event || payload.type;
    console.log(`[Webhook] Received event: ${eventType}`);
    console.log(`[Webhook] Full payload:`, JSON.stringify(payload, null, 2));
    
    // Handle different payload structures:
    // 1. AgentMail SDK style: { event_type, message: { inbox_id, ... } }
    // 2. Direct style: { event, data: { inboxId, ... } }
    // 3. Flat style: { event_type, inbox_id, ... }
    const message = payload.message || payload.data || payload;
    
    const inboxId = message.inbox_id || message.inboxId;
    const from = message.from?.email || message.from || message.from_;
    const to = message.to || [];
    const subject = message.subject || "";
    const text = message.text || message.message?.text || "";
    const html = message.html || message.message?.html || "";
    const threadId = message.thread_id || message.threadId;
    const messageId = message.message_id || message.messageId || message.id;
    const timestamp = message.timestamp || message.created_at || new Date().toISOString();
    
    console.log(`Processing message from ${from} to inbox ${inboxId}`);

    const inbox = await storage.getInboxByAgentMailId(inboxId);
    if (!inbox) {
      console.error(`Inbox not found for AgentMail ID: ${inboxId}`);
      return;
    }

    const organizationId = inbox.organizationId;

    let thread = threadId 
      ? await storage.getThreadByAgentMailId(threadId, organizationId)
      : undefined;

    const isNewThread = !thread;

    if (!thread) {
      const threadData: InsertThread = {
        organizationId,
        inboxId: inbox.id,
        agentmailThreadId: threadId || messageId,
        fromEmail: from,
        fromName: extractNameFromEmail(from),
        subject: subject,
        labels: ["unreplied"],
        lastMessageAt: new Date(timestamp),
      };

      thread = await storage.createThread(threadData);
      console.log(`Created new thread: ${thread.id}`);
    } else {
      thread = await storage.updateThread(thread.id, organizationId, {
        lastMessageAt: new Date(timestamp),
        messageCount: (thread.messageCount || 0) + 1,
      });
    }

    const messageData: InsertMessage = {
      threadId: thread.id,
      agentmailMessageId: messageId,
      fromEmail: from,
      toEmail: to[0],
      subject: subject,
      body: text || html || "",
      isOutbound: false,
    };

    const newMessage = await storage.createMessage(messageData);
    console.log(`Created message: ${newMessage.id} in thread: ${thread.id}`);

    if (isNewThread) {
      await storage.createActivity({
        organizationId,
        type: "email_received",
        title: `New email from ${extractNameFromEmail(from)}`,
        description: subject,
        threadId: thread.id,
        metadata: {
          messageId: newMessage.id,
          from: from,
          subject: subject,
        },
      });
    }

    const existingCandidate = await storage.getCandidateByEmail(organizationId, from);
    const activeJobs = await storage.getJobs(organizationId, true);

    const emailContext: EmailContext = {
      thread,
      latestMessageBody: text || html || "",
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
        inboxId: inboxId,
        to: from,
        subject: `Re: ${subject}`,
        text: agentResponse.responseText,
        threadId: threadId,
        messageId: messageId,
      });

      if (sendResult.success && sendResult.messageId) {
        await storage.createMessage({
          threadId: thread.id,
          agentmailMessageId: sendResult.messageId,
          fromEmail: to[0],
          toEmail: from,
          subject: `Re: ${subject}`,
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
          title: `AI replied to ${extractNameFromEmail(from)}`,
          description: `Automated response sent`,
          threadId: thread.id,
        });

        // If there are CC emails (e.g., technical contacts for high-scoring candidates), notify them
        if (agentResponse.ccEmails && agentResponse.ccEmails.length > 0) {
          const ccSubject = `FYI: Strong candidate - ${subject}`;
          const ccBody = `A high-scoring candidate has applied:\n\nFrom: ${from}\nSubject: ${subject}\n\nCandidate Score: ${agentResponse.metadata?.score || 'N/A'}/100\n\nOriginal message:\n${text || html || ""}\n\nOur automated response:\n${agentResponse.responseText}`;

          for (const ccEmail of agentResponse.ccEmails) {
            const ccResult = await sendEmailViaAgentMail({
              inboxId: inboxId,
              to: ccEmail,
              subject: ccSubject,
              text: ccBody,
              threadId: threadId,
              messageId: messageId,
            });

            if (ccResult.success) {
              await storage.createActivity({
                organizationId,
                type: "notification_sent",
                title: `Technical contact notified: ${ccEmail}`,
                description: `Strong candidate alert sent`,
                threadId: thread.id,
                metadata: {
                  notifiedEmail: ccEmail,
                  candidateScore: agentResponse.metadata?.score,
                },
              });
            }
          }
        }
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

    if (agentResponse.action === "forward" && agentResponse.forwardTo && agentResponse.forwardTo.length > 0) {
      // Forward the email to the specified recipients (hiring managers, technical contacts, etc.)
      const forwardSubject = `Fwd: ${subject}`;
      const forwardBody = `Original email from ${from}:\n\n${text || html || ""}`;
      
      for (const recipientEmail of agentResponse.forwardTo) {
        const forwardResult = await sendEmailViaAgentMail({
          inboxId: inboxId,
          to: recipientEmail,
          subject: forwardSubject,
          text: forwardBody,
          threadId: threadId,
          messageId: messageId,
        });

        if (forwardResult.success) {
          await storage.createActivity({
            organizationId,
            type: "email_forwarded",
            title: `Email forwarded to ${recipientEmail}`,
            description: `Automatically forwarded: ${subject}`,
            threadId: thread.id,
            metadata: {
              forwardedTo: recipientEmail,
              reason: agentResponse.metadata?.reason || "Routing to stakeholder",
            },
          });
        } else {
          console.error(`Failed to forward email to ${recipientEmail}:`, forwardResult.error);
        }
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

export async function generateEmailDraft(params: {
  thread: any;
  messages: any[];
  candidate?: any;
  activeJobs: any[];
}): Promise<string> {
  const { thread, messages, candidate, activeJobs } = params;
  
  const conversationHistory = messages
    .map(m => `${m.isOutbound ? 'You' : thread.fromName || thread.fromEmail}: ${m.body}`)
    .join('\n\n');

  const candidateInfo = candidate 
    ? `\n\nCandidate Information:\n- Name: ${candidate.name}\n- Email: ${candidate.email}\n- Score: ${candidate.score}/100\n- Status: ${candidate.status}\n- Notes: ${candidate.notes || 'None'}`
    : '';

  const jobsInfo = activeJobs.length > 0
    ? `\n\nActive Jobs:\n${activeJobs.map(j => `- ${j.title} (${j.location})`).join('\n')}`
    : '';

  const systemPrompt = `You are a professional recruiter assistant. Generate a helpful, professional email response based on the conversation history and context provided.

Thread Subject: ${thread.subject}
From: ${thread.fromName || thread.fromEmail}
Labels: ${thread.labels?.join(', ') || 'None'}${candidateInfo}${jobsInfo}

Conversation History:
${conversationHistory}

Generate a professional and helpful email response. Be concise, friendly, and address any questions or concerns raised. Do not include a subject line, signature, or greeting - just the email body.`;

  try {
    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: "Generate a draft email response:" }
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    return response.choices[0].message.content || "Thank you for your email. We will review your inquiry and get back to you shortly.";
  } catch (error) {
    console.error("Error generating email draft:", error);
    return "Thank you for your email. We appreciate your interest and will respond as soon as possible.";
  }
}
