import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/auth.types.js';
import { CommentsService, type CommentWithAuthor } from './comments.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';

// HTTP – nested route: a comment only exists inside a ticket, so the URL says so: /tickets/7/comments
// Nest – controller: thin; the global JwtAuthGuard already protects every route here
@ApiTags('comments')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
@Controller('tickets/:ticketId/comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get()
  @ApiOkResponse({ description: "The ticket's comments, oldest first, each with its author { id, name }" })
  @ApiBadRequestResponse({ description: 'The ticket id is not a number' })
  @ApiNotFoundResponse({ description: 'No ticket with this id' })
  findByTicket(@Param('ticketId', ParseIntPipe) ticketId: number): Promise<CommentWithAuthor[]> {
    return this.commentsService.findByTicket(ticketId);
  }

  // HTTP – 201 Created is the default status for @Post
  @Post()
  @ApiCreatedResponse({ description: 'The created comment, including its author' })
  @ApiBadRequestResponse({ description: 'Validation failed (an authorId in the body is rejected too)' })
  @ApiNotFoundResponse({ description: 'No ticket with this id' })
  create(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() dto: CreateCommentDto,
    // Security – the author is the signed-in agent from the verified token; a client can't post as someone else
    @CurrentUser() user: JwtPayload,
  ): Promise<CommentWithAuthor> {
    return this.commentsService.create(ticketId, user.sub, dto);
  }
}
