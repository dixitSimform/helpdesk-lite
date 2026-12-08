import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';

// Nest – feature module: one module per resource
@Module({
  controllers: [HealthController],
})
export class HealthModule {}
