# Recruiting Inbox Copilot

## Overview

Recruiting Inbox Copilot is a production-quality SaaS web application designed to automate recruiting operations through intelligent email processing. The application integrates with AgentMail to manage recruiting inboxes and employs a multi-agent workflow system to handle candidate applications, vendor outreach, referrals, and hiring manager communications.

The system automatically triages incoming emails, extracts candidate profiles, performs JD-aware screening, sends auto-replies, and escalates complex cases to human recruiters when necessary. It provides real-time activity tracking and analytics to give recruiting teams full visibility into their automated workflows.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and development server.

**UI Component System**: The application uses shadcn/ui components (New York style) built on Radix UI primitives. This provides accessible, customizable components that follow Material Design 3 principles for a productivity-focused interface.

**Styling**: Tailwind CSS with a custom design system defined in `tailwind.config.ts`. The application supports both light and dark modes with CSS variables for theming. Design guidelines emphasize information clarity, scannable layouts, and minimal cognitive load.

**State Management**: TanStack Query (React Query) handles server state, data fetching, and caching. Local state is managed with React hooks.

**Routing**: Wouter provides lightweight client-side routing for navigation between pages (Dashboard, Threads, Candidates, Jobs, Activity, Settings).

**Key Pages**:
- **Dashboard**: KPI cards and recent activity overview
- **Threads**: Email thread management with filtering and labeling
- **Candidates**: Candidate profile browsing with search and sorting
- **Jobs**: Job description management
- **Activity Feed**: Complete audit log of agent actions
- **Settings**: Self-serve inbox management with AgentMail integration - users can create, activate, deactivate, and manage email inboxes directly within the app

### Backend Architecture

**Runtime**: Node.js with Express.js server framework.

**Database ORM**: Drizzle ORM with Neon PostgreSQL (serverless). The database uses PostgreSQL dialect with connection pooling via `@neondatabase/serverless`.

**Database Schema**:
- **organizations**: Multi-tenant organization entities
- **users**: User accounts with org association and roles
- **inboxes**: AgentMail inbox configurations with lifecycle management (email, name, domain, agentmailUsername, agentmailInboxId, webhookSecret, status, isActive, ownerUserId, activatedAt, deactivatedAt)
- **jobs**: Job descriptions with requirements, location, and active status
- **candidates**: Candidate profiles with extracted data (email, name, phone, linkedin, github, skills, score, status)
- **threads**: Email threads with labels and AgentMail thread IDs
- **messages**: Individual messages within threads
- **activities**: Activity log for agent actions and system events

**Data Access Layer**: The `storage` module provides a clean abstraction over database operations with methods for CRUD operations on all entities. All queries include organization ID for tenant isolation.

**Session Management**: Uses `express-session` with `connect-pg-simple` for PostgreSQL-backed session storage. Session data is stored in the PostgreSQL database for persistence across server restarts.

**Authentication & Authorization**: The application uses Replit Auth (OIDC) for secure user authentication. Key features:
- **Automatic Organization Creation**: New users automatically get their own organization created on first login
- **Session-Based Auth**: User sessions are managed via express-session with PostgreSQL storage
- **Token Refresh**: Automatically refreshes expired access tokens using refresh tokens
- **Middleware Protection**: All API routes (except public webhook) are protected by `isAuthenticated` middleware
- **Tenant Isolation**: The `isAuthenticated` middleware fetches the user from the database and attaches their `organizationId` to the request, ensuring all operations are scoped to the correct organization
- **Frontend Auth Flow**: Uses `useAuth` hook to check authentication status and conditionally render landing page vs authenticated app
- **Security**: All mutation routes (POST /api/candidates, POST /api/jobs) inject `req.organizationId` from the authenticated user to prevent cross-tenant data creation

### Multi-Agent Workflow System

**Agent Runtime**: Located in `server/agents/index.ts`, the system implements a classifier-based workflow that routes emails to specialized handlers.

**Email Classification**: The `classifyAndProcessEmail` function uses OpenAI to analyze incoming emails and determine their type (candidate application, vendor outreach, referral, hiring manager inquiry, etc.).

**Agent Types**:
- **Classifier**: Determines email type and appropriate handling
- **Candidate Application Handler**: Processes job applications, extracts profile data, sends acknowledgments
- **Vendor Filter**: Identifies and auto-declines vendor outreach
- **Referral Handler**: Processes employee referrals with special treatment
- **Hiring Manager Handler**: Routes internal hiring manager communications and auto-creates job postings from requisition requests
- **Candidate Follow-up**: Manages follow-up sequences for candidates
- **Escalation Handler**: Flags complex cases requiring human review

**Agent Response Structure**: Each agent returns an `AgentResponse` with action type (reply, forward, update_labels, create_candidate, escalate, no_action), response text, label updates, candidate data, forwardTo/ccEmails for routing, and metadata.

**Intelligent Routing**: The system automatically routes emails to stakeholders:
- **Hiring Manager Inquiries**: Automatically forwarded to job's hiringManagerEmail
- **High-Scoring Candidates** (score > 75): Technical contacts (job's technicalContactEmails) receive notification emails with candidate context
- **Email Forwarding**: The "forward" action sends emails to specified recipients with original context
- **CC Functionality**: High-priority candidate applications can CC technical team members

**Automatic Job Creation**: The Hiring Manager Handler includes intelligent job requisition processing:
1. **AI Classification**: Detects when a hiring manager email is a job requisition request versus a general inquiry
2. **Quality Evaluation**: Uses AI to assess whether information is adequate for creating a professional job posting, not just checking for presence of fields but evaluating quality and specificity of each field (title must be specific, description must have substance, location must be clear, requirements must include 2-3+ meaningful qualifications)
3. **Data Extraction**: Extracts structured job details (title, description, requirements, location) from the email with quality validation
4. **Auto-Creation**: When information is adequate and complete, automatically creates the job posting and sends a confirmation email
5. **Smart Feedback**: If information is inadequate or too vague, sends detailed feedback specifying exactly what needs improvement for each field (e.g., "Title: too vague, needs specificity" or "Description: lacks detail about responsibilities")
6. **Activity Logging**: All auto-created jobs are logged in the activity feed with comprehensive metadata including job ID, title, location, and hiring manager email
7. **Labels**: Threads are tagged with `job_created` (successful creation), `needs_info` (inadequate details), or `forwarded` (general inquiry)

### AgentMail Integration

**Client**: Uses the `agentmail` npm package (AgentMailClient) to interact with the AgentMail API.

**Self-Serve Inbox Creation**: The application provides programmatic inbox creation through `createInboxViaAgentMail()` in `server/agentmail.ts`. When users create an inbox via the Settings page:
1. Backend calls AgentMail SDK to create a new inbox
2. Configures webhook pointing to `/webhooks/agentmail` endpoint
3. Stores inbox details (ID, webhook secret, domain, username) in database
4. Returns complete inbox configuration to frontend
5. Supports dev mode with mocked responses when AGENTMAIL_API_KEY is unavailable

**Webhook Processing**: The `/webhooks/agentmail` endpoint receives `message_received` events from AgentMail. The webhook handler (`processAgentMailWebhook` in `server/agentmail.ts`) acknowledges immediately with 200 and processes messages asynchronously.

**Inbox Management**: Inboxes store the `agentmailInboxId` to map internal inbox records to AgentMail inboxes. The system supports creating and managing multiple inboxes per organization.

**Message Threading**: The application maintains thread state by linking AgentMail thread IDs to internal thread records. When a new message arrives, it either creates a new thread or appends to an existing one.

**Sending Replies**: When agents generate responses, the system sends both `text` and `html` versions via AgentMail's API. Users can also manually send emails through the UI with AI-generated drafts via the `sendEmailViaAgentMail()` function.

**Manual Email Composition**: The application provides a manual email sending feature for threads requiring human review:
1. Users can click "Compose Reply" on any thread to open an email dialog
2. AI generates context-aware drafts using `generateEmailDraft()` with thread history, candidate info, and active jobs
3. Users can edit the draft before sending
4. Manual sends are tracked in the activity log and message history
5. Dialog state resets properly when switching threads to prevent sending incorrect responses

**Label System**: Threads use labels to represent workflow state:
- `unreplied`, `replied`: Response status
- `candidate`, `vendor`, `referral`, `hiring_manager`: Email classification
- `screened`: Candidate scoring completed
- `needs_human`: Escalated for manual review
- `followed_up`: Follow-up sent
- `job_created`: Job posting automatically created from hiring manager request
- `needs_info`: Job requisition needs additional information
- `forwarded`: Email forwarded to another hiring manager

### External Dependencies

**AgentMail Service**: Email inbox provisioning, message delivery, webhook events for incoming mail. Requires `AGENTMAIL_API_KEY` environment variable.

**OpenAI API**: Powers the multi-agent classification and response generation system. Requires `OPENAI_API_KEY` environment variable.

**Neon PostgreSQL**: Serverless PostgreSQL database for data persistence. Connection string provided via `DATABASE_URL` environment variable.

**Third-Party UI Libraries**: Radix UI primitives (@radix-ui/react-*) provide accessible, unstyled component foundations. Additional libraries include date-fns for date formatting, lucide-react for icons, and react-hook-form with zod for form validation.

**Development Tools**: Vite plugins from Replit (@replit/vite-plugin-runtime-error-modal, @replit/vite-plugin-cartographer, @replit/vite-plugin-dev-banner) enhance the development experience on the Replit platform.

### API Design

**RESTful Endpoints**: All API routes are prefixed with `/api` and require authentication via Replit Auth. The authenticated user's organization ID is automatically attached to the request by the `isAuthenticated` middleware, ensuring tenant isolation without requiring client-side headers.

**Authentication Routes**:
- `GET /api/login` - Initiates Replit OAuth flow
- `GET /api/callback` - OAuth callback that creates/updates user and establishes session
- `GET /api/logout` - Destroys session and redirects to login page
- `GET /api/auth/user` - Returns current authenticated user (requires auth)

**Key Protected Routes** (all require authentication):
- `GET /api/inboxes` - List organization inboxes
- `POST /api/inboxes` - Create new inbox via AgentMail SDK with automatic webhook setup
- `PATCH /api/inboxes/:id` - Update inbox status (activate/deactivate)
- `DELETE /api/inboxes/:id` - Soft-delete inbox by setting status to 'deleted'
- `GET /api/threads` - List threads with optional label and search filtering
- `GET /api/threads/:id` - Thread details
- `GET /api/threads/:id/messages` - Messages in a thread
- `PATCH /api/threads/:id` - Update thread labels
- `POST /api/threads/:id/generate-draft` - Generate AI email draft based on thread context
- `POST /api/threads/:id/send-email` - Manually send email reply via AgentMail
- `POST /api/candidates` - Create candidate (organizationId injected server-side)
- `PATCH /api/candidates/:id` - Update candidate
- `GET /api/candidates` - List candidates
- `POST /api/jobs` - Create job (organizationId injected server-side)
- `PATCH /api/jobs/:id` - Update job
- `GET /api/jobs` - List jobs
- `GET /api/activities` - Activity log with limit parameter
- `GET /api/stats` - Dashboard statistics

**Public Routes**:
- `POST /webhooks/agentmail` - AgentMail webhook receiver (public, verified via webhook secret)

**Error Handling**: Routes return appropriate HTTP status codes with JSON error messages. The query client throws errors for non-OK responses.

### Build and Deployment

**Development**: `npm run dev` starts the Vite dev server with HMR and the Express API server.

**Production Build**: `npm run build` compiles the React frontend with Vite and bundles the Node.js backend with esbuild. Static assets are output to `dist/public`, server bundle to `dist/index.js`.

**Database Migrations**: `npm run db:push` pushes schema changes to the database using Drizzle Kit.

**Environment Requirements**: `DATABASE_URL`, `AGENTMAIL_API_KEY`, and `OPENAI_API_KEY` must be configured before running the application.