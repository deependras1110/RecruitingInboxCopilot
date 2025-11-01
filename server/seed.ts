import { storage } from "./storage";

async function seed() {
  console.log("Seeding database...");

  const org = await storage.createOrganization({
    name: "Demo Recruiting Company"
  });
  
  const demoOrgId = org.id;
  console.log("Created organization:", org.name);

  const user = await storage.createUser({
    organizationId: demoOrgId,
    email: "recruiter@demo.com",
    name: "Demo Recruiter",
    role: "recruiter"
  });
  console.log("Created user:", user.email);

  const inbox = await storage.createInbox({
    organizationId: demoOrgId,
    email: "jobs@demo.com",
    name: "Jobs Inbox",
    isActive: true
  });
  console.log("Created inbox:", inbox.email);

  const job1 = await storage.createJob({
    organizationId: demoOrgId,
    title: "Senior React Developer",
    description: "We're looking for an experienced React developer to join our team.",
    requirements: ["5+ years React experience", "TypeScript proficiency", "Team player"],
    location: "Remote",
    isActive: true
  });

  const job2 = await storage.createJob({
    organizationId: demoOrgId,
    title: "Backend Engineer",
    description: "Join our backend team to build scalable services.",
    requirements: ["Node.js expertise", "Database design", "API development"],
    location: "San Francisco, CA",
    isActive: true
  });
  console.log("Created jobs:", job1.title, job2.title);

  const candidate1 = await storage.createCandidate({
    organizationId: demoOrgId,
    email: "jane.doe@example.com",
    name: "Jane Doe",
    score: 85,
    status: "screened",
    jobId: job1.id,
    notes: "Strong React background, 5 years experience"
  });

  const candidate2 = await storage.createCandidate({
    organizationId: demoOrgId,
    email: "john.smith@example.com",
    name: "John Smith",
    score: 72,
    status: "new",
    jobId: job2.id,
    notes: "Backend specialist with Node.js focus"
  });
  console.log("Created candidates:", candidate1.name, candidate2.name);

  const thread1 = await storage.createThread({
    organizationId: demoOrgId,
    inboxId: inbox.id,
    candidateId: candidate1.id,
    subject: "Interested in Senior React Developer position",
    fromEmail: "jane.doe@example.com",
    fromName: "Jane Doe",
    labels: ["candidate", "unreplied", "screened"],
    lastMessageAt: new Date(Date.now() - 1000 * 60 * 30),
    messageCount: 1,
    isRead: false
  });

  await storage.createMessage({
    threadId: thread1.id,
    fromEmail: "jane.doe@example.com",
    toEmail: "jobs@demo.com",
    subject: "Interested in Senior React Developer position",
    body: "Hi, I saw your job posting and I'm very interested in the Senior React Developer role. I have 5 years of experience with React and TypeScript...",
    isOutbound: false
  });

  const thread2 = await storage.createThread({
    organizationId: demoOrgId,
    inboxId: inbox.id,
    subject: "Partnership Opportunity",
    fromEmail: "sales@vendor.com",
    fromName: "Sales Team",
    labels: ["vendor", "replied"],
    lastMessageAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    messageCount: 2,
    isRead: true
  });

  await storage.createMessage({
    threadId: thread2.id,
    fromEmail: "sales@vendor.com",
    toEmail: "jobs@demo.com",
    subject: "Partnership Opportunity",
    body: "We'd love to discuss how our recruiting software can help your team scale faster...",
    isOutbound: false
  });

  const thread3 = await storage.createThread({
    organizationId: demoOrgId,
    inboxId: inbox.id,
    subject: "Referral: John Smith for Backend Engineer",
    fromEmail: "alice@techcorp.com",
    fromName: "Alice Johnson",
    labels: ["referral", "unreplied"],
    lastMessageAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
    messageCount: 1,
    isRead: false
  });

  await storage.createMessage({
    threadId: thread3.id,
    fromEmail: "alice@techcorp.com",
    toEmail: "jobs@demo.com",
    subject: "Referral: John Smith for Backend Engineer",
    body: "I'd like to refer John Smith for your Backend Engineer opening. He's an excellent developer with strong Node.js skills...",
    isOutbound: false
  });

  console.log("Created threads and messages");

  await storage.createActivity({
    organizationId: demoOrgId,
    type: "email_classified",
    title: "New candidate email from Jane Doe",
    description: "Email classified as candidate application",
    threadId: thread1.id,
    candidateId: candidate1.id
  });

  await storage.createActivity({
    organizationId: demoOrgId,
    type: "candidate_scored",
    title: "Candidate Jane Doe scored 85/100",
    description: "AI screening completed with high score",
    candidateId: candidate1.id
  });

  await storage.createActivity({
    organizationId: demoOrgId,
    type: "vendor_filtered",
    title: "Vendor email filtered from sales@vendor.com",
    description: "Partnership email moved to vendor category",
    threadId: thread2.id
  });

  console.log("Created activities");
  console.log("\nSeed completed successfully!");
  console.log(`Organization ID: ${demoOrgId}`);
  console.log("Use this in X-Organization-Id header for API requests");
}

seed().catch(console.error);
