import { Module } from '@nestjs/common';
import { AgentsController } from './agents.controller.js';
import { AgentsService } from './agents.service.js';

// Nest – feature module: one module per resource
@Module({
  controllers: [AgentsController],
  providers: [AgentsService],
})
export class AgentsModule {}
