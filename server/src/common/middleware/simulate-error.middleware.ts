import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

// Nest – middleware: lets the client ask for a failure on demand to test its error states
@Injectable()
export class SimulateErrorMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // HTTP – request header: Express lowercases header names
    if (req.headers['x-simulate-error'] === 'true') {
      res.status(500).json({ statusCode: 500, message: 'Simulated server error' });
      return;
    }
    next();
  }
}
