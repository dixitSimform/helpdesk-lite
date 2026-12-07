import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Day 24 – environment configuration: the port comes from PORT, with 3000 as the default
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
