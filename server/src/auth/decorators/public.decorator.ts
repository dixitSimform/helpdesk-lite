import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Nest – custom decorator: tags a route with metadata that JwtAuthGuard reads to skip the token check
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
