import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';
import { validationExceptionFactory } from './common/validation/validation-exception-factory.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Nest – global prefix: every route lives under /api
  app.setGlobalPrefix('api');

  // HTTP – CORS: the browser only lets the React app (CLIENT_ORIGIN) call this API, and only with these request headers
  app.enableCors({
    origin: config.getOrThrow<string>('CLIENT_ORIGIN'),
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Simulate-Error'],
  });

  // Nest – ValidationPipe: whitelist strips unknown fields, forbidNonWhitelisted rejects them with 400, transform builds DTO instances
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );

  // Nest – exception filters: the catch-all goes first so the more specific Prisma filter wins for Prisma errors
  app.useGlobalFilters(new HttpExceptionFilter(), new PrismaExceptionFilter());

  // Nest – Swagger: interactive API docs; addBearerAuth adds the Authorize button for the JWT
  const swaggerConfig = new DocumentBuilder().setTitle('HelpDesk Lite API').setVersion('1.0').addBearerAuth().build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  // Day 24 – environment configuration: the port comes from PORT, with 3000 as the default
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
