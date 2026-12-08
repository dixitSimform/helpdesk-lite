// Keys the app cannot start without (PORT and DEV_DELAY_MS have defaults)
const REQUIRED_ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CLIENT_ORIGIN'];

// Nest – config validation: ConfigModule calls this at startup, so a missing key stops the app with a clear message
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const missing = REQUIRED_ENV_KEYS.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Check server/.env.example.`);
  }
  return config;
}
