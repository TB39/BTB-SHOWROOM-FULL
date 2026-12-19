import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/products.routes.js";
import categoryRoutes from "./routes/categories.routes.js";
import orderRoutes from "./routes/orders.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.clientUrl.split(",").map((value) => value.trim()), credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get(`${env.apiPrefix}/health`, (_req, res) => res.json({ status: "ok", service: "BTB SHOWROOM API", time: new Date().toISOString() }));
const loginLimiter = rateLimit({
  windowMs: 30 * 1000,
  limit: 10,
  message: {
    message: "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 30 giây."
  },
});
app.use(`${env.apiPrefix}/auth/login`, loginLimiter);
app.use(`${env.apiPrefix}/auth`, authRoutes);
app.use(`${env.apiPrefix}/products`, productRoutes);
app.use(`${env.apiPrefix}/categories`, categoryRoutes);
app.use(`${env.apiPrefix}/orders`, orderRoutes);
app.use((_req, res) => res.status(404).json({ message: "API endpoint không tồn tại." }));
app.use(errorHandler);
