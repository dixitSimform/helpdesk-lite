import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthResponse, JwtPayload, PublicAgent } from './auth.types.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

// Nest – controller: thin; it maps routes to AuthService calls
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Nest – @Public(): no token needed to register
  @Public()
  @Post('register')
  // HTTP – 201 Created is the default status for @Post
  @ApiCreatedResponse({
    description: 'Account created; returns { accessToken, user }',
  })
  @ApiConflictResponse({ description: 'Email already in use' })
  register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  // HTTP – login does not create anything, so we override the POST default of 201 with 200
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Signed in; returns { accessToken, user }' })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(dto);
  }

  @Get('me')
  // Nest – Swagger: shows the lock icon and sends the Authorize token on this route
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'The signed-in agent' })
  @ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
  // Nest – @CurrentUser(): the payload JwtAuthGuard attached to the request
  me(@CurrentUser() user: JwtPayload): Promise<PublicAgent> {
    return this.authService.getProfile(user.sub);
  }
}
