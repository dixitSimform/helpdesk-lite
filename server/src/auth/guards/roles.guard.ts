import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@prisma/client';
import type { AuthenticatedRequest } from '../auth.types.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

// Nest – global guard: runs after JwtAuthGuard; a route with @Roles(...) answers 403 when the signed-in role isn't listed
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    // No @Roles() on the route: any signed-in agent may pass
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // @Public() routes carry no user; they have no @Roles() either, so this only runs on protected routes
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!requiredRoles.includes(user.role)) {
      // HTTP – 403: we know who you are, but you are not allowed to do this
      throw new ForbiddenException('You do not have permission to do this');
    }
    return true;
  }
}
