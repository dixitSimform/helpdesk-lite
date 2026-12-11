import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCommentDto } from './dto/create-comment.dto.js';

// Backend – Prisma include: only the author's id and name, so no email or passwordHash leaves the server
const commentInclude = {
  author: { select: { id: true, name: true } },
} satisfies Prisma.CommentInclude;

export type CommentWithAuthor = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;

// Nest – service: all the logic and Prisma calls live here, the controller only routes
@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByTicket(ticketId: number): Promise<CommentWithAuthor[]> {
    await this.assertTicketExists(ticketId);
    return this.prisma.comment.findMany({
      where: { ticketId },
      include: commentInclude,
      // Oldest first, like a conversation; id breaks ties between comments created in the same millisecond
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  async create(ticketId: number, authorId: number, dto: CreateCommentDto): Promise<CommentWithAuthor> {
    await this.assertTicketExists(ticketId);
    return this.prisma.comment.create({
      data: { ticketId, authorId, body: dto.body, internal: dto.internal },
      include: commentInclude,
    });
  }

  private async assertTicketExists(ticketId: number): Promise<void> {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId }, select: { id: true } });
    if (!ticket) {
      // HTTP – 404 Not Found: a nested route is only valid when its parent exists
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }
  }
}
