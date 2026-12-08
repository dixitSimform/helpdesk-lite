import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator.js';

// Nest – controller: maps GET /api/health to a method; it stays thin and has no service because there is no logic
@ApiTags('health')
@Controller('health')
export class HealthController {
  // Nest – @Public(): the global JwtAuthGuard skips this route, so monitors can call it without a token
  @Public()
  @Get()
  // Nest – Swagger: documents the 200 response in /api/docs
  @ApiOkResponse({ description: 'The server is up' })
  check() {
    return { status: 'ok', time: new Date().toISOString() };
  }
}
