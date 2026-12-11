import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import type { PublicAgent } from '../auth/auth.types.js';
import { AgentsService } from './agents.service.js';

// Nest – controller: thin; the global JwtAuthGuard already protects every route here
@ApiTags('agents')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Get()
  @ApiOkResponse({ description: 'All agents, sorted by name, without passwordHash' })
  findAll(): Promise<PublicAgent[]> {
    return this.agentsService.findAll();
  }
}
