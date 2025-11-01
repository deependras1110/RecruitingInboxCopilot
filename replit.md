# Recruiting Inbox Copilot

## Overview
Recruiting Inbox Copilot is a production-quality SaaS web application designed to automate recruiting operations through intelligent email processing. It integrates with AgentMail to manage recruiting inboxes and employs a multi-agent workflow system to handle various communications, including candidate applications, vendor outreach, referrals, and hiring manager interactions. The system automates email triaging, candidate screening, auto-replies, and escalates complex cases to human recruiters, while providing real-time activity tracking and analytics.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
### Frontend
The frontend uses React with TypeScript and Vite. UI components are built with shadcn/ui (New York style) based on Radix UI, styled with Tailwind CSS, supporting light/dark modes. TanStack Query manages server state, and Wouter handles client-side routing. Key pages include Dashboard, Threads, Candidates, Jobs, Activity Feed, and Settings for inbox management.

### Backend
The backend is built with Node.js and Express.js. It uses Drizzle ORM with Neon PostgreSQL (serverless) for data persistence. The schema includes entities for organizations (with optional `vendorPreferences` markdown field), users, inboxes, jobs, candidates, threads, messages, and activities, with multi-tenancy enforced by `organizationId`. Session management uses `express-session` with PostgreSQL storage. Authentication is handled by Replit Auth (OIDC), providing automatic organization creation, session-based auth, and tenant isolation through middleware. All API routes require authentication except the public webhook.

**CRUD Operations**: Full create, read, update, and delete operations are implemented for candidates and jobs with proper foreign key constraint handling. Delete operations first clear dependent references (e.g., `deleteCandidate` nulls `threads.candidateId`, `deleteJob` nulls `candidates.jobId`) before deletion to maintain referential integrity. Inboxes use soft delete (deactivation) to preserve data while hiding them from the UI.

**Vendor Intelligence**: Organizations can store vendor preferences as markdown in the `vendorPreferences` field, accessible via `/api/organization/vendor-preferences` (GET/PATCH). This profile includes current tools, pain points, and vendor categories of interest, enabling intelligent vendor filtering.

### Multi-Agent Workflow System
The system employs a classifier-based workflow to route emails to specialized agents (`server/agents/index.ts`). OpenAI is used for email classification (e.g., candidate application, vendor outreach, referral, hiring manager inquiry). Agents include:
- **Classifier**: Determines email type.
- **Candidate Application Handler**: Processes applications, extracts data, sends acknowledgments.
- **Vendor Filter**: Intelligently filters vendor outreach using the organization's vendor preferences profile. Analyzes vendor offerings against stated pain points, current tools, and interests to determine if the vendor should receive an INTERESTED response, REQUEST_INFO for more details, or a polite DECLINE. Adds labels like `vendor_interested`, `vendor_needs_info`, or `vendor_declined` for workflow tracking.
- **Referral Handler**: Processes employee referrals.
- **Hiring Manager Handler**: Routes communications, and intelligently auto-creates job postings from requisition requests, providing smart feedback if information is inadequate.
- **Candidate Follow-up**: Manages follow-up sequences.
- **Escalation Handler**: Flags cases for human review.
Agents return `AgentResponse` objects detailing actions such as replying, forwarding, updating labels, or creating candidates. The system also supports intelligent routing of emails to relevant stakeholders based on content and candidate scores.

### AgentMail Integration
The application integrates with AgentMail via the `agentmail` npm package. It supports self-serve inbox creation, webhook processing for incoming messages, and maintains message threading by linking AgentMail thread IDs to internal records. The system can send both automated agent replies and manual user-composed emails (with AI-generated drafts) via the AgentMail API. A label system (`unreplied`, `replied`, `candidate`, `needs_human`, `job_created`, etc.) is used to manage workflow states.

### API Design
RESTful API endpoints prefixed with `/api` are protected by Replit Auth, ensuring tenant isolation. Key protected routes include operations for inboxes, threads, candidates, jobs, activities, and dashboard statistics. The `/webhooks/agentmail` endpoint is public, receiving and asynchronously processing `message_received` events from AgentMail.

## External Dependencies
- **AgentMail Service**: For email inbox provisioning, message delivery, and webhook events.
- **OpenAI API**: Powers email classification and response generation for the multi-agent system.
- **Neon PostgreSQL**: Serverless PostgreSQL database for data persistence.
- **Third-Party UI Libraries**: Radix UI primitives, date-fns, lucide-react, react-hook-form, zod.
- **Development Tools**: Replit-specific Vite plugins for enhanced development experience.