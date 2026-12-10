import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

// Nest – feature module: one module per resource; PrismaService is available because PrismaModule is global
@Module({
  controllers: [TicketsController],
  providers: [TicketsService],
})
export class TicketsModule {}
