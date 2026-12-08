import { SetMetadata } from '@nestjs/common';
import type { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';

// Nest – custom decorator: lists the roles allowed on a route, e.g. @Roles('admin'); RolesGuard enforces it
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
