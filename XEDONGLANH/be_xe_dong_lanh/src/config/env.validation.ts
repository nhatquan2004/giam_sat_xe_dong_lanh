export interface Environment {
  MONGODB_URI: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES_IN: string;
  TELEMETRY_API_KEY: string;
  PORT: string;
  CORS_ORIGIN: string;
}

export function validateEnv(config: Record<string, unknown>): Environment {
  const required = [
    'MONGODB_URI',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'TELEMETRY_API_KEY',
  ] as const;

  for (const key of required) {
    if (!config[key] || typeof config[key] !== 'string') {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    MONGODB_URI: config.MONGODB_URI as string,
    JWT_SECRET: config.JWT_SECRET as string,
    JWT_EXPIRES_IN: (config.JWT_EXPIRES_IN as string) || '15m',
    JWT_REFRESH_SECRET: config.JWT_REFRESH_SECRET as string,
    JWT_REFRESH_EXPIRES_IN: (config.JWT_REFRESH_EXPIRES_IN as string) || '7d',
    TELEMETRY_API_KEY: config.TELEMETRY_API_KEY as string,
    PORT: (config.PORT as string) || '3001',
    CORS_ORIGIN: (config.CORS_ORIGIN as string) || 'http://localhost:3000',
  };
}
