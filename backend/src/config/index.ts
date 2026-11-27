import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  host: process.env.HOST || '0.0.0.0',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET || 'fortress-secure-jwt-signing-secret-key-32-chars-long!',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  refreshSecret: process.env.REFRESH_SECRET || 'fortress-secure-refresh-token-signing-secret-key-32!',
  refreshExpiresIn: process.env.REFRESH_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL || '',
  dataDir: process.env.PG_DATA_DIR || path.resolve(process.cwd(), '.pgdata'),
  nodeEnv: process.env.NODE_ENV || 'development',
};
