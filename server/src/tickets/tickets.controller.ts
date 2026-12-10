import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { Paginated } from '../common/types/paginated.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { PatchTicketDto } from './dto/patch-ticket.dto.js';
import { ReplaceTicketDto } from './dto/replace-ticket.dto.js';
import { TicketQueryDto } from './dto/ticket-query.dto.js';
import { TicketsService, type TicketStats, type TicketWithRelations } from './tickets.service.js';

// Nest – controller: thin; it maps routes to TicketsService calls. The global JwtAuthGuard already protects every route here
// Nest – Swagger: filters are documented from the @ApiPropertyOptional decorators on TicketQueryDto
@ApiTags('tickets')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  // HTTP – query params: ?status=open&page=2 is bound to a validated TicketQueryDto
  @Get()
  @ApiOkResponse({ description: 'A page of tickets: { items, total, page, pageSize }' })
  @ApiBadRequestResponse({ description: 'Invalid query parameter (fieldErrors names it)' })
  findMany(@Query() query: TicketQueryDto): Promise<Paginated<TicketWithRelations>> {
    return this.ticketsService.findMany(query);
  }

  // Nest – route order: Express matches top to bottom, so this fixed path must come before ':id' or "stats" would be read as an id
  @Get('stats')
  @ApiOkResponse({ description: 'Counts by status and priority, plus overdue and unassigned' })
  stats(): Promise<TicketStats> {
    return this.ticketsService.stats();
  }

  // HTTP – route param: :id is part of the path; ParseIntPipe turns "7" into 7 and rejects "abc" with 400
  @Get(':id')
  @ApiOkResponse({ description: 'The ticket with its customer and agent' })
  @ApiBadRequestResponse({ description: 'The id is not a number' })
  @ApiNotFoundResponse({ description: 'No ticket with this id' })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<TicketWithRelations> {
    return this.ticketsService.findOne(id);
  }

  // HTTP – 201 Created is the default status for @Post
  @Post()
  @ApiCreatedResponse({ description: 'The created ticket' })
  @ApiBadRequestResponse({ description: 'Validation failed (fieldErrors names each field)' })
  create(@Body() dto: CreateTicketDto): Promise<TicketWithRelations> {
    return this.ticketsService.create(dto);
  }

  // HTTP – PUT: replace the whole ticket, so every editable field must be in the body
  @Put(':id')
  @ApiOkResponse({ description: 'The replaced ticket' })
  @ApiBadRequestResponse({ description: 'Validation failed, or the id is not a number' })
  @ApiNotFoundResponse({ description: 'No ticket with this id' })
  replace(@Param('id', ParseIntPipe) id: number, @Body() dto: ReplaceTicketDto): Promise<TicketWithRelations> {
    return this.ticketsService.replace(id, dto);
  }

  // HTTP – PATCH: change only the fields in the body
  @Patch(':id')
  @ApiOkResponse({ description: 'The updated ticket' })
  @ApiBadRequestResponse({ description: 'Validation failed, or the id is not a number' })
  @ApiNotFoundResponse({ description: 'No ticket with this id' })
  patch(@Param('id', ParseIntPipe) id: number, @Body() dto: PatchTicketDto): Promise<TicketWithRelations> {
    return this.ticketsService.patch(id, dto);
  }

  // Nest – @Roles('admin'): RolesGuard answers 403 for a signed-in agent
  @Delete(':id')
  @Roles('admin')
  // HTTP – 204 No Content: success with no response body
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiForbiddenResponse({ description: 'Only admins can delete tickets' })
  @ApiNotFoundResponse({ description: 'No ticket with this id' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.ticketsService.remove(id);
  }
}
