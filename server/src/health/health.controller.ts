import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

// Nest – controller: maps GET /api/health to a method; it stays thin and has no service because there is no logic
@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  // Nest – Swagger: documents the 200 response in /api/docs
  @ApiOkResponse({ description: 'The server is up' })
  check() {
    return { status: 'ok', time: new Date().toISOString() };
  }
}
