import { Module } from '@nestjs/common';

// Nest – root module: it will import one module per resource (tickets, auth, …) in later steps
@Module({})
export class AppModule {}
