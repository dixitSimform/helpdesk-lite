import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TicketPriority, TicketStatus } from '@prisma/client';
import type { Paginated } from '../common/types/paginated.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateTicketDto } from './dto/create-ticket.dto.js';
import type { PatchTicketDto } from './dto/patch-ticket.dto.js';
import type { ReplaceTicketDto } from './dto/replace-ticket.dto.js';
import type { TicketQueryDto, TicketSort } from './dto/ticket-query.dto.js';

// Backend – Prisma include: only the columns the UI needs, so no email or passwordHash leaves the server
const ticketInclude = {
  agent: { select: { id: true, name: true } },
  customer: { select: { id: true, name: true } },
} satisfies Prisma.TicketInclude;

export type TicketWithRelations = Prisma.TicketGetPayload<{ include: typeof ticketInclude }>;

export interface TicketStats {
  total: number;
  byStatus: Record<TicketStatus, number>;
  byPriority: Record<TicketPriority, number>;
  overdue: number;
  unassigned: number;
}

// Backend – Prisma orderBy: id is the tie-breaker, so pages never repeat or skip a ticket that shares a date
const orderByForSort: Record<TicketSort, Prisma.TicketOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  oldest: [{ createdAt: 'asc' }, { id: 'asc' }],
  // Tickets without a due date go last
  dueDate: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
  updated: [{ updatedAt: 'desc' }, { id: 'desc' }],
};

// Nest – service: all the logic and Prisma calls live here, the controller only routes
@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(query: TicketQueryDto): Promise<Paginated<TicketWithRelations>> {
    const { page, pageSize, status, priority, category, agentId, customerId, q, sort } = query;

    // Prisma ignores filters whose value is undefined, so only the filters the client sent are applied
    const where: Prisma.TicketWhereInput = {
      status,
      priority,
      category,
      agentId,
      customerId,
      // Search text matches the subject OR the description
      ...(q ? { OR: [{ subject: { contains: q } }, { description: { contains: q } }] } : {}),
    };

    // Backend – $transaction([…]): both queries run on one consistent snapshot, so `total` matches the `items` returned
    const [items, total] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        orderBy: orderByForSort[sort],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: ticketInclude,
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: number): Promise<TicketWithRelations> {
    const ticket = await this.prisma.ticket.findUnique({ where: { id }, include: ticketInclude });
    if (!ticket) {
      // HTTP – 404 Not Found: the route is valid but this ticket doesn't exist
      throw new NotFoundException(`Ticket ${id} not found`);
    }
    return ticket;
  }

  async create(dto: CreateTicketDto): Promise<TicketWithRelations> {
    await this.assertReferencesExist(dto.customerId, dto.agentId);
    const { dueDate, agentId, ...rest } = dto;
    return this.prisma.ticket.create({
      data: { ...rest, agentId: agentId ?? null, dueDate: dueDate ? new Date(dueDate) : null },
      include: ticketInclude,
    });
  }

  async replace(id: number, dto: ReplaceTicketDto): Promise<TicketWithRelations> {
    await this.findOne(id);
    await this.assertReferencesExist(dto.customerId, dto.agentId);
    const { dueDate, ...rest } = dto;
    return this.prisma.ticket.update({
      where: { id },
      data: { ...rest, dueDate: dueDate ? new Date(dueDate) : null },
      include: ticketInclude,
    });
  }

  async patch(id: number, dto: PatchTicketDto): Promise<TicketWithRelations> {
    const existing = await this.findOne(id);

    // The DTO can't see the stored ticket, so check "urgent needs an agent" on the merged result
    const priority = dto.priority ?? existing.priority;
    const agentId = dto.agentId === undefined ? existing.agentId : dto.agentId;
    if (priority === 'urgent' && agentId === null) {
      throw this.fieldError('agentId', 'Urgent tickets must be assigned to an agent');
    }

    await this.assertReferencesExist(dto.customerId, dto.agentId);
    const { dueDate, ...rest } = dto;
    return this.prisma.ticket.update({
      where: { id },
      data: {
        ...rest,
        // undefined = leave unchanged, null = clear the date, string = set it
        dueDate: dueDate === undefined || dueDate === null ? dueDate : new Date(dueDate),
      },
      include: ticketInclude,
    });
  }

  async remove(id: number): Promise<void> {
    // Backend – Prisma P2025: deleting a missing row throws, and PrismaExceptionFilter turns it into a 404
    await this.prisma.ticket.delete({ where: { id } });
  }

  async stats(): Promise<TicketStats> {
    // Overdue = past its due date and still being worked on (resolved and closed tickets don't count)
    const overdueWhere: Prisma.TicketWhereInput = {
      dueDate: { lt: new Date() },
      status: { in: ['open', 'in_progress'] },
    };

    // Backend – groupBy: the database counts each status / priority, instead of loading every ticket into memory
    const [byStatusRows, byPriorityRows, overdue, unassigned] = await this.prisma.$transaction([
      this.prisma.ticket.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      this.prisma.ticket.groupBy({ by: ['priority'], _count: { _all: true }, orderBy: { priority: 'asc' } }),
      this.prisma.ticket.count({ where: overdueWhere }),
      this.prisma.ticket.count({ where: { agentId: null } }),
    ]);

    // Start every key at 0, so the client always receives every status and priority
    const byStatus = Object.fromEntries(Object.values(TicketStatus).map((s) => [s, 0])) as Record<TicketStatus, number>;
    const byPriority = Object.fromEntries(Object.values(TicketPriority).map((p) => [p, 0])) as Record<TicketPriority, number>;
    for (const row of byStatusRows) {
      byStatus[row.status] = row._count._all;
    }
    for (const row of byPriorityRows) {
      byPriority[row.priority] = row._count._all;
    }

    const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
    return { total, byStatus, byPriority, overdue, unassigned };
  }

  // HTTP – 400: a foreign key that points nowhere is a bad request body, reported against the field that holds it
  private async assertReferencesExist(customerId?: number, agentId?: number | null): Promise<void> {
    const fieldErrors: Record<string, string> = {};

    if (customerId !== undefined) {
      const customer = await this.prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } });
      if (!customer) {
        fieldErrors.customerId = 'Customer does not exist';
      }
    }
    if (agentId !== undefined && agentId !== null) {
      const agent = await this.prisma.agent.findUnique({ where: { id: agentId }, select: { id: true } });
      if (!agent) {
        fieldErrors.agentId = 'Agent does not exist';
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw new BadRequestException({ statusCode: 400, message: 'Validation failed', fieldErrors });
    }
  }

  private fieldError(field: string, message: string): BadRequestException {
    return new BadRequestException({ statusCode: 400, message: 'Validation failed', fieldErrors: { [field]: message } });
  }
}
