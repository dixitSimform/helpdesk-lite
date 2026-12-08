import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Request, Response } from 'express';

// Nest – middleware: runs before the route handler; here it slows every request so loading states are visible
@Injectable()
export class DevDelayMiddleware implements NestMiddleware {
  constructor(private readonly config: ConfigService) {}

  use(_req: Request, _res: Response, next: NextFunction) {
    const delayMs = Number(this.config.get('DEV_DELAY_MS') ?? 0);
    setTimeout(next, delayMs);
  }
}
