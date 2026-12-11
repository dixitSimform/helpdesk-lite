import { Transform } from 'class-transformer';

// Nest – class-transformer @Transform: trims and lower-cases the email BEFORE validation,
// so "  Priya@X.test " is stored (and looked up) as "priya@x.test"
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));
