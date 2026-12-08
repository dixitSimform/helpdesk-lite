import { PrismaClient } from '@prisma/client';
import type {
  Role,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS);

// Backend – password hashing: local development password only (see docs/PROJECT.md §3)
const SEED_PASSWORD = 'Password123!';

const agentSeeds: { name: string; email: string; role: Role }[] = [
  { name: 'Asha Admin', email: 'admin@helpdesk.test', role: 'admin' },
  { name: 'Ravi Agent', email: 'ravi@helpdesk.test', role: 'agent' },
  { name: 'Meera Agent', email: 'meera@helpdesk.test', role: 'agent' },
];

// Emails are stored lower-cased (Step 6 relies on that for the availability check)
const customerSeeds: { name: string; email: string; company?: string }[] = [
  { name: 'Priya Nair', email: 'priya.nair@brightmart.test', company: 'BrightMart' },
  { name: 'Daniel Okafor', email: 'daniel.okafor@northwind.test', company: 'Northwind Traders' },
  { name: 'Sofia Rossi', email: 'sofia.rossi@lumina.test', company: 'Lumina Studio' },
  { name: 'Kenji Tanaka', email: 'kenji.tanaka@tanakaworks.test' },
  { name: 'Hannah Becker', email: 'hannah.becker@greenleaf.test', company: 'GreenLeaf Foods' },
  { name: 'Omar Haddad', email: 'omar.haddad@skybridge.test', company: 'SkyBridge Logistics' },
];

interface TicketSeed {
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  customer: number; // index into customerSeeds
  agent: number | null; // index into agentSeeds, null = unassigned
  createdDaysAgo: number; // spread over the last 30 days
  dueInDays?: number; // negative = already past, undefined = no due date
}

const ticketSeeds: TicketSeed[] = [
  { subject: 'Cannot log in after password reset', description: 'After resetting my password the login page keeps saying my credentials are wrong. I tried three times.', status: 'open', priority: 'high', category: 'account', customer: 0, agent: 1, createdDaysAgo: 2, dueInDays: 1 },
  { subject: 'Invoice shows the wrong billing address', description: 'The latest invoice still has our old office address even though we updated it in settings last month.', status: 'in_progress', priority: 'medium', category: 'billing', customer: 1, agent: 2, createdDaysAgo: 6, dueInDays: -2 },
  { subject: 'Printer integration stopped working', description: 'Labels no longer print from the dashboard since yesterday. The print button does nothing at all.', status: 'open', priority: 'urgent', category: 'technical', customer: 2, agent: 1, createdDaysAgo: 1, dueInDays: -1 },
  { subject: 'Request to change account owner', description: 'Our previous manager has left. Please transfer ownership of the account to my email address.', status: 'resolved', priority: 'low', category: 'account', customer: 3, agent: 2, createdDaysAgo: 12 },
  { subject: 'Double charge on monthly subscription', description: 'I can see two charges for the same month on my bank statement. Please refund the duplicate payment.', status: 'in_progress', priority: 'urgent', category: 'billing', customer: 4, agent: 0, createdDaysAgo: 4, dueInDays: -3 },
  { subject: 'Export to CSV is missing columns', description: 'When I export the report to CSV the last three columns are empty, although they show on screen.', status: 'open', priority: 'medium', category: 'technical', customer: 5, agent: null, createdDaysAgo: 3, dueInDays: 5 },
  { subject: 'How do I add a new team member?', description: 'We just hired two people and I cannot find where to invite them to our workspace.', status: 'closed', priority: 'low', category: 'other', customer: 0, agent: 1, createdDaysAgo: 28 },
  { subject: 'Dashboard is very slow in the mornings', description: 'Between 9 and 10 am the dashboard takes more than 20 seconds to load for everyone on our team.', status: 'open', priority: 'high', category: 'technical', customer: 1, agent: null, createdDaysAgo: 5, dueInDays: -4 },
  { subject: 'Need a VAT receipt for last quarter', description: 'Our accountant needs VAT receipts for the last quarter, including the company registration number.', status: 'resolved', priority: 'medium', category: 'billing', customer: 2, agent: 2, createdDaysAgo: 15 },
  { subject: 'Two-factor codes are not arriving', description: 'I never receive the SMS code when I sign in, so I am locked out of my account since this morning.', status: 'open', priority: 'urgent', category: 'account', customer: 3, agent: 0, createdDaysAgo: 0, dueInDays: 0 },
  { subject: 'Feature request: dark mode for the portal', description: 'Our team works late and a dark theme would be much easier on the eyes. Is this on your roadmap?', status: 'closed', priority: 'low', category: 'other', customer: 4, agent: null, createdDaysAgo: 25 },
  { subject: 'Webhook delivers events twice', description: 'Every ticket update triggers our webhook endpoint two times, which creates duplicate records for us.', status: 'in_progress', priority: 'high', category: 'technical', customer: 5, agent: 1, createdDaysAgo: 8, dueInDays: 2 },
  { subject: 'Cancel my annual plan', description: 'We are moving to a different tool next month. Please cancel the annual plan and confirm any refund.', status: 'open', priority: 'medium', category: 'billing', customer: 0, agent: null, createdDaysAgo: 7 },
  { subject: 'Profile photo will not upload', description: 'I choose a JPG under 2 MB but the upload spinner never stops and the photo does not change.', status: 'resolved', priority: 'low', category: 'technical', customer: 1, agent: 2, createdDaysAgo: 18 },
  { subject: 'Account locked after too many attempts', description: 'My account was locked after I typed the wrong password a few times. Please unlock it for me.', status: 'in_progress', priority: 'medium', category: 'account', customer: 2, agent: 1, createdDaysAgo: 9, dueInDays: -1 },
  { subject: 'Question about data retention policy', description: 'How long do you keep closed tickets and attachments? We need this for our compliance review.', status: 'closed', priority: 'low', category: 'other', customer: 3, agent: 0, createdDaysAgo: 30 },
  { subject: 'Refund still not received', description: 'You confirmed my refund two weeks ago but the money has not arrived on my card yet.', status: 'open', priority: 'high', category: 'billing', customer: 4, agent: 2, createdDaysAgo: 14, dueInDays: -6 },
  { subject: 'API returns 500 on bulk import', description: 'Importing a file with more than 500 rows fails with an internal server error. Smaller files work.', status: 'open', priority: 'urgent', category: 'technical', customer: 5, agent: 0, createdDaysAgo: 2, dueInDays: 1 },
  { subject: 'Update company name on the account', description: 'We rebranded last week. Please change the company name everywhere, including future invoices.', status: 'resolved', priority: 'medium', category: 'account', customer: 0, agent: 1, createdDaysAgo: 20 },
  { subject: 'Where can I find the user guide?', description: 'I looked for a PDF user guide for new staff but could not find one on the help pages.', status: 'closed', priority: 'low', category: 'other', customer: 1, agent: null, createdDaysAgo: 22 },
  { subject: 'Email notifications arrive hours late', description: 'Ticket notifications reach my inbox three or four hours after the update was made in the app.', status: 'in_progress', priority: 'medium', category: 'technical', customer: 2, agent: 2, createdDaysAgo: 10, dueInDays: 4 },
  { subject: 'Payment method was declined', description: 'My new credit card was declined when I tried to update the payment method, but the card works elsewhere.', status: 'open', priority: 'high', category: 'billing', customer: 3, agent: null, createdDaysAgo: 1, dueInDays: 3 },
  { subject: 'Share a ticket link with a colleague', description: 'Can I send the link of a ticket to a colleague who does not have an account, so they can follow it?', status: 'open', priority: 'low', category: 'other', customer: 4, agent: null, createdDaysAgo: 4 },
  { subject: 'Mobile app crashes when opening reports', description: 'The Android app closes by itself every time I open the monthly report. It started after the last update.', status: 'closed', priority: 'high', category: 'technical', customer: 5, agent: 2, createdDaysAgo: 16 },
];

interface CommentSeed {
  ticket: number; // index into ticketSeeds
  author: number; // index into agentSeeds
  body: string;
  internal: boolean;
}

// 20 comments across 8 tickets
const commentSeeds: CommentSeed[] = [
  { ticket: 0, author: 1, body: 'Thanks for reporting this. Can you tell me which browser you are using?', internal: false },
  { ticket: 0, author: 1, body: 'Reset token looks valid in the logs. Could be a cached login page.', internal: true },
  { ticket: 0, author: 2, body: 'I asked the customer to try a private window.', internal: true },
  { ticket: 1, author: 2, body: 'I have updated the address on our side. A corrected invoice will follow.', internal: false },
  { ticket: 1, author: 0, body: 'Please double-check the tax ID on the corrected invoice too.', internal: true },
  { ticket: 1, author: 2, body: 'Corrected invoice sent to the customer.', internal: false },
  { ticket: 2, author: 1, body: 'Reproduced the problem. The print service returns a timeout.', internal: false },
  { ticket: 2, author: 0, body: 'Escalating to the platform team, this affects more than one customer.', internal: true },
  { ticket: 3, author: 2, body: 'Ownership has been transferred. Please confirm you can see the billing page.', internal: false },
  { ticket: 3, author: 2, body: 'Customer confirmed. Resolving the ticket.', internal: true },
  { ticket: 4, author: 0, body: 'I can confirm a duplicate charge. Starting the refund now.', internal: false },
  { ticket: 4, author: 0, body: 'Refund requested with the payment provider, it takes 3 to 5 days.', internal: true },
  { ticket: 4, author: 1, body: 'Customer has been told to expect the refund by Friday.', internal: false },
  { ticket: 7, author: 1, body: 'We see higher load at that time. Looking at the slowest queries.', internal: false },
  { ticket: 7, author: 0, body: 'Probably the morning report job. Ask the team to move it later.', internal: true },
  { ticket: 9, author: 0, body: 'SMS provider shows the messages as delayed in their region.', internal: true },
  { ticket: 9, author: 2, body: 'I sent the customer a backup code so they can sign in now.', internal: false },
  { ticket: 11, author: 1, body: 'Found the cause: the webhook is registered twice. Cleaning it up.', internal: false },
  { ticket: 11, author: 2, body: 'Please also check the staging environment for the same duplicate.', internal: true },
  { ticket: 11, author: 1, body: 'Fixed. Please tell us if you still see double events.', internal: false },
];

async function main() {
  // Backend – seeding: delete children before parents, so foreign keys are never violated
  await prisma.comment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.agent.deleteMany();

  // Backend – bcrypt salts every hash, so the same password gives a different hash for each agent
  const agents = await Promise.all(
    agentSeeds.map(async (agent) =>
      prisma.agent.create({
        data: { ...agent, passwordHash: await bcrypt.hash(SEED_PASSWORD, 10) },
      }),
    ),
  );

  const customers = await Promise.all(
    customerSeeds.map((customer) => prisma.customer.create({ data: customer })),
  );

  const tickets = [];
  for (const seed of ticketSeeds) {
    const createdAt = daysFromNow(-seed.createdDaysAgo);
    const ticket = await prisma.ticket.create({
      data: {
        subject: seed.subject,
        description: seed.description,
        status: seed.status,
        priority: seed.priority,
        category: seed.category,
        customerId: customers[seed.customer].id,
        agentId: seed.agent === null ? null : agents[seed.agent].id,
        dueDate: seed.dueInDays === undefined ? null : daysFromNow(seed.dueInDays),
        createdAt,
        updatedAt: createdAt,
      },
    });
    tickets.push(ticket);
  }

  // Comments come later than their ticket: one more hour for each comment on the same ticket
  const commentsPerTicket = new Map<number, number>();
  for (const seed of commentSeeds) {
    const position = (commentsPerTicket.get(seed.ticket) ?? 0) + 1;
    commentsPerTicket.set(seed.ticket, position);
    const ticket = tickets[seed.ticket];
    await prisma.comment.create({
      data: {
        ticketId: ticket.id,
        authorId: agents[seed.author].id,
        body: seed.body,
        internal: seed.internal,
        createdAt: new Date(ticket.createdAt.getTime() + position * 3 * HOUR_MS),
      },
    });
  }

  console.log(
    `Seeded ${agents.length} agents, ${customers.length} customers, ${tickets.length} tickets, ${commentSeeds.length} comments`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
