import dotenv from "dotenv";
import { existsSync } from "node:fs";
const defaultEnvPath = existsSync(".env") ? ".env" : "server/.env";
dotenv.config({ path: process.env.ENV_FILE || defaultEnvPath });

const requiredSecret = process.env.JWT_SECRET || "";
if (requiredSecret.length < 32 && process.env.NODE_ENV === "production") {
  throw new Error("JWT_SECRET phải có ít nhất 32 ký tự trong môi trường production.");
}

export const env = {
  port: Number(process.env.PORT || 3001),
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  apiPrefix: process.env.API_PREFIX || "/api",
  jwtSecret: requiredSecret || "dev-only-secret-change-before-deployment-32chars",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  bcryptRounds: Math.min(14, Math.max(10, Number(process.env.BCRYPT_ROUNDS || 12))),
};
