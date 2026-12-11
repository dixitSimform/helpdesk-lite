import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AgentsModule } from './agents/agents.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { validateEnv } from './common/config/validate-env.js';
import { CustomersModule } from './customers/customers.module.js';
import { DevDelayMiddleware } from './common/middleware/dev-delay.middleware.js';
import { SimulateErrorMiddleware } from './common/middleware/simulate-error.middleware.js';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { TicketsModule } from './tickets/tickets.module.js';

// Nest – root module: it imports one module per resource (tickets, auth, …) as later steps add them
@Module({
  imports: [
    // Nest – ConfigModule: loads server/.env into process.env and validates it at startup; isGlobal avoids re-importing it
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    AuthModule,
    HealthModule,
    TicketsModule,
    AgentsModule,
    CustomersModule,
    CommentsModule,
  ],
})
export class AppModule implements NestModule {
  // Nest – middleware registration: the dev helpers are only attached outside production
  configure(consumer: MiddlewareConsumer) {
    if (process.env.NODE_ENV !== 'production') {
      // Order matters: the delay runs first, so a simulated error is slow too
      consumer
        .apply(DevDelayMiddleware, SimulateErrorMiddleware)
        .forRoutes('*path');
    }
  }
}
