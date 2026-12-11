import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCustomerDto } from './dto/create-customer.dto.js';

// Backend – Prisma _count: asks the database for the number of related tickets, without loading them
const customerWithTicketCount = {
  _count: { select: { tickets: true } },
} satisfies Prisma.CustomerInclude;

type CustomerRow = Prisma.CustomerGetPayload<{ include: typeof customerWithTicketCount }>;

// The API shape: the _count wrapper is flattened into a plain ticketCount
export type CustomerWithTicketCount = Omit<CustomerRow, '_count'> & { ticketCount: number };

function toCustomerWithTicketCount({ _count, ...customer }: CustomerRow): CustomerWithTicketCount {
  return { ...customer, ticketCount: _count.tickets };
}

// Nest – service: all the logic and Prisma calls live here, the controller only routes
@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CustomerWithTicketCount[]> {
    const customers = await this.prisma.customer.findMany({
      include: customerWithTicketCount,
      orderBy: { name: 'asc' },
    });
    return customers.map(toCustomerWithTicketCount);
  }

  async findOne(id: number): Promise<CustomerWithTicketCount> {
    const customer = await this.prisma.customer.findUnique({ where: { id }, include: customerWithTicketCount });
    if (!customer) {
      // HTTP – 404 Not Found: the route is valid but this customer doesn't exist
      throw new NotFoundException(`Customer ${id} not found`);
    }
    return toCustomerWithTicketCount(customer);
  }

  // Emails are stored lower-cased (see NormalizeEmail), so an exact match here is a case-insensitive check
  async isEmailAvailable(email: string): Promise<{ available: boolean }> {
    const existing = await this.prisma.customer.findUnique({ where: { email }, select: { id: true } });
    return { available: existing === null };
  }

  async create(dto: CreateCustomerDto): Promise<CustomerWithTicketCount> {
    // Prisma – a duplicate email throws P2002, which PrismaExceptionFilter turns into 409 with fieldErrors.email.
    // This is the real protection: the availability check above can be out of date by the time the form is sent
    const customer = await this.prisma.customer.create({
      data: { name: dto.name, email: dto.email, company: dto.company ?? null },
      include: customerWithTicketCount,
    });
    return toCustomerWithTicketCount(customer);
  }
}
