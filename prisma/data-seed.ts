import "dotenv/config"
import { Prisma } from "../src/generated/prisma/client.js"
import { prisma } from "../src/shared/db/prisma.js"

type GroupRole = "LEADER" | "ASSISTANT" | "ACCOUNTANT" | "MEMBER"

const MEMBERS: { name: string; phone: string; role: GroupRole }[] = [
  { name: "Alice Uwase", phone: "0799303356", role: "ACCOUNTANT" },
  { name: "Bob Mugabo", phone: "0799303357", role: "ASSISTANT" },
  { name: "Chantal Ingabire", phone: "0799303358", role: "MEMBER" },
  { name: "David Habimana", phone: "0799303359", role: "MEMBER" },
  { name: "Emma Uwimana", phone: "0799303360", role: "MEMBER" },
  { name: "Frank Niyonzima", phone: "0799303361", role: "MEMBER" },
  { name: "Grace Mukamana", phone: "0799303362", role: "MEMBER" },
  { name: "Henry Kwizera", phone: "0799303363", role: "LEADER" },
]

const CONTRIBUTIONS: {
  title: string
  description: string | null
  type: "TARGETED" | "OPEN"
  targetAmount: string | null
  deadlineDaysAhead: number | null
}[] = [
  {
    title: "Q4 Emergency Fund",
    description: "Collective safety net for unexpected member needs",
    type: "TARGETED",
    targetAmount: "200000",
    deadlineDaysAhead: 30,
  },
  {
    title: "Group Savings Round",
    description: "Rotating savings round for the coming quarter",
    type: "TARGETED",
    targetAmount: "500000",
    deadlineDaysAhead: 60,
  },
  {
    title: "Community Development Fund",
    description: "Open-ended contributions for community projects",
    type: "OPEN",
    targetAmount: null,
    deadlineDaysAhead: null,
  },
  {
    title: "Annual Dinner Fund",
    description: "Voluntary contributions towards the year-end dinner",
    type: "OPEN",
    targetAmount: null,
    deadlineDaysAhead: null,
  },
]

const TARGETED_ASSIGNMENTS: Record<string, string> = {
  "Q4 Emergency Fund": "25000",
  "Group Savings Round": "62500",
}

const PAYMENTS: {
  phone: string
  contribution: string
  amount: string
  note?: string
  daysAgo: number
}[] = [
  { phone: "0799303356", contribution: "Q4 Emergency Fund", amount: "25000", note: "Full payment", daysAgo: 20 },
  { phone: "0799303357", contribution: "Q4 Emergency Fund", amount: "25000", note: "Full payment", daysAgo: 18 },
  { phone: "0799303358", contribution: "Q4 Emergency Fund", amount: "10000", note: "Partial", daysAgo: 12 },
  { phone: "0799303359", contribution: "Q4 Emergency Fund", amount: "25000", daysAgo: 10 },
  { phone: "0799303356", contribution: "Group Savings Round", amount: "62500", note: "Full payment", daysAgo: 8 },
  { phone: "0799303357", contribution: "Group Savings Round", amount: "30000", note: "Partial", daysAgo: 5 },
  { phone: "0799303360", contribution: "Community Development Fund", amount: "15000", daysAgo: 7 },
  { phone: "0799303361", contribution: "Community Development Fund", amount: "20000", daysAgo: 6 },
  { phone: "0799303362", contribution: "Annual Dinner Fund", amount: "10000", daysAgo: 4 },
  { phone: "0799303363", contribution: "Annual Dinner Fund", amount: "15000", daysAgo: 2 },
]

const EXPENSES: {
  contribution: string
  type: "HANDOVER" | "MEMBER_SUPPORT" | "LEISURE" | "OTHER"
  amount: string
  recipientPhone?: string
  description: string
  daysAgo: number
}[] = [
  {
    contribution: "Community Development Fund",
    type: "HANDOVER",
    amount: "8000",
    recipientPhone: "0799303358",
    description: "Handover to member",
    daysAgo: 9,
  },
  {
    contribution: "Annual Dinner Fund",
    type: "LEISURE",
    amount: "12000",
    description: "Venue deposit",
    daysAgo: 3,
  },
  {
    contribution: "Q4 Emergency Fund",
    type: "MEMBER_SUPPORT",
    amount: "15000",
    recipientPhone: "0799303359",
    description: "Support payout",
    daysAgo: 11,
  },
  {
    contribution: "Group Savings Round",
    type: "OTHER",
    amount: "2000",
    description: "Bank charges",
    daysAgo: 1,
  },
]

const RECURRING = {
  title: "Monthly Savings",
  description: "Recurring monthly savings towards group goals",
  period: "MONTHLY" as const,
  targetAmount: "100000",
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
}

function daysAgo(days: number): Date {
  return daysFromNow(-days)
}

async function seedMembers(): Promise<Map<string, string>> {
  const idsByPhone = new Map<string, string>()

  for (const member of MEMBERS) {
    const existing = await prisma.member.findFirst({ where: { phone: member.phone } })
    if (existing) {
      idsByPhone.set(member.phone, existing.id)
      await prisma.member.update({
        where: { id: existing.id },
        data: { name: member.name, role: member.role },
      })
      continue
    }

    const created = await prisma.member.create({
      data: { name: member.name, phone: member.phone, role: member.role },
    })
    idsByPhone.set(member.phone, created.id)
  }

  return idsByPhone
}

async function seedContributions(): Promise<Map<string, string>> {
  const idsByTitle = new Map<string, string>()

  for (const contribution of CONTRIBUTIONS) {
    const existing = await prisma.contribution.findFirst({
      where: { title: contribution.title, recurringContributionId: null },
    })
    if (existing) {
      idsByTitle.set(contribution.title, existing.id)
      continue
    }

    const created = await prisma.contribution.create({
      data: {
        title: contribution.title,
        description: contribution.description,
        type: contribution.type,
        targetAmount:
          contribution.targetAmount != null ? new Prisma.Decimal(contribution.targetAmount) : null,
        deadline:
          contribution.deadlineDaysAhead != null
            ? daysFromNow(contribution.deadlineDaysAhead)
            : null,
      },
    })
    idsByTitle.set(contribution.title, created.id)
  }

  return idsByTitle
}

async function seedAssignments(
  contributionIds: Map<string, string>,
  memberIds: Map<string, string>
): Promise<void> {
  for (const [contributionTitle, requiredAmount] of Object.entries(TARGETED_ASSIGNMENTS)) {
    const contributionId = contributionIds.get(contributionTitle)
    if (!contributionId) {
      continue
    }

    for (const memberPhone of memberIds.keys()) {
      const memberId = memberIds.get(memberPhone)
      if (!memberId) {
        continue
      }

      await prisma.contributionAssignment.upsert({
        where: { contributionId_memberId: { contributionId, memberId } },
        update: { requiredAmount: new Prisma.Decimal(requiredAmount) },
        create: {
          contributionId,
          memberId,
          requiredAmount: new Prisma.Decimal(requiredAmount),
        },
      })
    }
  }
}

async function seedPayments(
  contributionIds: Map<string, string>,
  memberIds: Map<string, string>,
  seededContributionIds: string[]
): Promise<void> {
  await prisma.payment.deleteMany({ where: { contributionId: { in: seededContributionIds } } })

  for (const payment of PAYMENTS) {
    const contributionId = contributionIds.get(payment.contribution)
    const memberId = memberIds.get(payment.phone)
    if (!contributionId || !memberId) {
      continue
    }

    await prisma.payment.create({
      data: {
        contributionId,
        memberId,
        amount: new Prisma.Decimal(payment.amount),
        note: payment.note ?? null,
        paidAt: daysAgo(payment.daysAgo),
      },
    })
  }
}

async function seedExpenses(
  contributionIds: Map<string, string>,
  memberIds: Map<string, string>,
  seededContributionIds: string[]
): Promise<void> {
  await prisma.expense.deleteMany({ where: { contributionId: { in: seededContributionIds } } })

  for (const expense of EXPENSES) {
    const contributionId = contributionIds.get(expense.contribution)
    if (!contributionId) {
      continue
    }

    await prisma.expense.create({
      data: {
        contributionId,
        type: expense.type,
        amount: new Prisma.Decimal(expense.amount),
        recipientMemberId: expense.recipientPhone
          ? (memberIds.get(expense.recipientPhone) ?? null)
          : null,
        description: expense.description,
        spentAt: daysAgo(expense.daysAgo),
      },
    })
  }
}

async function seedRecurring(): Promise<void> {
  const existing = await prisma.recurringContribution.findFirst({
    where: { title: RECURRING.title },
  })
  if (!existing) {
    await prisma.recurringContribution.create({
      data: {
        title: RECURRING.title,
        description: RECURRING.description,
        period: RECURRING.period,
        targetAmount: new Prisma.Decimal(RECURRING.targetAmount),
      },
    })
    return
  }

  await prisma.contribution.deleteMany({ where: { recurringContributionId: existing.id } })
  for (const period of [1, 2]) {
    await prisma.contribution.create({
      data: {
        title: RECURRING.title,
        description: RECURRING.description,
        type: "TARGETED",
        status: "OPEN",
        targetAmount: new Prisma.Decimal(RECURRING.targetAmount),
        recurringContributionId: existing.id,
        recurringPeriod: period,
      },
    })
  }
}

async function main(): Promise<void> {
  const memberIds = await seedMembers()
  const contributionIds = await seedContributions()
  const seededContributionIds = [...contributionIds.values()]

  await seedAssignments(contributionIds, memberIds)
  await seedPayments(contributionIds, memberIds, seededContributionIds)
  await seedExpenses(contributionIds, memberIds, seededContributionIds)
  await seedRecurring()

  console.log(
    `Seeded ${memberIds.size} members, ${contributionIds.size} contributions, ` +
      `${PAYMENTS.length} payments, ${EXPENSES.length} expenses, and 1 recurring contribution`
  )
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
