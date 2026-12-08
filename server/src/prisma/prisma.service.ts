import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

// Nest – provider: an injectable class that other classes receive through their constructor
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  // Nest – lifecycle hook: runs once when the module starts, so the database connection is ready before requests
  async onModuleInit() {
    await this.$connect();
  }
}
