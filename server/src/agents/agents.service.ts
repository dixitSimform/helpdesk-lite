import { Injectable } from '@nestjs/common';
import type { PublicAgent } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Nest – service: all the Prisma calls live here, the controller only routes
@Injectable()
export class AgentsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<PublicAgent[]> {
    return this.prisma.agent.findMany({
      // Backend – Prisma select: passwordHash is never selected, so it can't leak into the response
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { name: 'asc' },
    });
  }
}
