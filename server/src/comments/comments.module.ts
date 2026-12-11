import { Module } from '@nestjs/common';
import { CommentsController } from './comments.controller.js';
import { CommentsService } from './comments.service.js';

// Nest – feature module: one module per resource
@Module({
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
