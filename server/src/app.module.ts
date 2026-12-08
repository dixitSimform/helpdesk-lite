import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';

// Nest – root module: it imports one module per resource (tickets, auth, …) as later steps add them
@Module({
  imports: [PrismaModule],
})
export class AppModule {}
