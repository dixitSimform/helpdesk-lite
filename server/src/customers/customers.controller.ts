import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CustomersService, type CustomerWithTicketCount } from './customers.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { EmailAvailabilityQueryDto } from './dto/email-availability-query.dto.js';

// Nest – controller: thin; it maps routes to CustomersService calls. The global JwtAuthGuard already protects every route here
@ApiTags('customers')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOkResponse({ description: 'All customers, sorted by name, each with a ticketCount' })
  findAll(): Promise<CustomerWithTicketCount[]> {
    return this.customersService.findAll();
  }

  // Nest – route order: this fixed path must come before ':id' or "email-availability" would be read as an id
  @Get('email-availability')
  @ApiOkResponse({ description: '{ available: boolean }' })
  @ApiBadRequestResponse({ description: 'The email is missing or not a valid email address' })
  emailAvailability(@Query() query: EmailAvailabilityQueryDto): Promise<{ available: boolean }> {
    return this.customersService.isEmailAvailable(query.email);
  }

  // HTTP – route param: ParseIntPipe turns "7" into 7 and rejects "abc" with 400
  @Get(':id')
  @ApiOkResponse({ description: 'The customer with a ticketCount' })
  @ApiBadRequestResponse({ description: 'The id is not a number' })
  @ApiNotFoundResponse({ description: 'No customer with this id' })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<CustomerWithTicketCount> {
    return this.customersService.findOne(id);
  }

  // HTTP – 201 Created is the default status for @Post
  @Post()
  @ApiCreatedResponse({ description: 'The created customer' })
  @ApiBadRequestResponse({ description: 'Validation failed (fieldErrors names each field)' })
  // HTTP – 409 Conflict: the request is valid, but it clashes with existing data (the email is taken)
  @ApiConflictResponse({ description: 'A customer with this email already exists (fieldErrors.email)' })
  create(@Body() dto: CreateCustomerDto): Promise<CustomerWithTicketCount> {
    return this.customersService.create(dto);
  }
}
