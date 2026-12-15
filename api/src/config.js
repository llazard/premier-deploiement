import dotenv from 'dotenv';

dotenv.config({ quiet: true });

// Every setting comes from the environment: .env locally, the host's dashboard in production.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: process.env.PORT || 3000,
  databaseUrl: required('DATABASE_URL'),
  // No default value: with a known secret, anyone can sign a valid token.
  jwtSecret: required('JWT_SECRET'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
};
