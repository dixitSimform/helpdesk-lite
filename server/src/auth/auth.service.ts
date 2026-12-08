import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Agent } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthResponse, JwtPayload, PublicAgent } from './auth.types.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

const SALT_ROUNDS = 10;

// Nest – service: all the auth logic and Prisma calls live here, so the controller stays thin
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    // Backend – never store the password: bcrypt stores a salted one-way hash instead
    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    // Prisma – a duplicate email throws P2002, which PrismaExceptionFilter turns into 409
    const agent = await this.prisma.agent.create({
      data: { name: dto.name, email: dto.email, passwordHash, role: 'agent' },
    });
    return this.buildAuthResponse(agent);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const agent = await this.prisma.agent.findUnique({
      where: { email: dto.email },
    });
    // Security – same message for an unknown email and a wrong password, so attackers can't discover which emails exist
    const passwordMatches = agent
      ? await bcrypt.compare(dto.password, agent.passwordHash)
      : false;
    if (!agent || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.buildAuthResponse(agent);
  }

  // Used by GET /auth/me: reads the agent fresh from the database instead of trusting the token's old copy
  async getProfile(agentId: number): Promise<PublicAgent> {
    const agent = await this.prisma.agent.findUnique({
      where: { id: agentId },
    });
    if (!agent) {
      // The token is valid but its agent no longer exists
      throw new UnauthorizedException('Missing or invalid token');
    }
    return this.toPublicAgent(agent);
  }

  // Maps a database agent to the API shape: passwordHash is left out on purpose
  toPublicAgent(agent: Agent): PublicAgent {
    return {
      id: agent.id,
      name: agent.name,
      email: agent.email,
      role: agent.role,
      createdAt: agent.createdAt,
    };
  }

  private async buildAuthResponse(agent: Agent): Promise<AuthResponse> {
    const payload: JwtPayload = {
      sub: agent.id,
      email: agent.email,
      role: agent.role,
    };
    // Nest – JwtService.signAsync: signs the payload with JWT_SECRET and adds the expiry (exp) from the module config
    const accessToken = await this.jwtService.signAsync(payload);
    return { accessToken, user: this.toPublicAgent(agent) };
  }
}
