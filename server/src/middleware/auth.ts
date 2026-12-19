import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { pool } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";

type JwtPayload = { sub: number };
export const requireAuth: RequestHandler = asyncHandler(async (req, res, next) => {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) { res.status(401).json({ message: "Vui lòng đăng nhập để tiếp tục." }); return; }
  let payload: JwtPayload;
  try { payload = jwt.verify(token, env.jwtSecret) as JwtPayload; }
  catch { res.status(401).json({ message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." }); return; }
  const [rows] = await pool.execute<any[]>("SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1", [payload.sub]);
  const account = rows[0];
  if (!account) { res.status(401).json({ message: "Tài khoản không còn tồn tại." }); return; }
  req.user = { id: Number(account.id), name: account.name, email: account.email, role: account.role };
  next();
});

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (!req.user) { res.status(401).json({ message: "Vui lòng đăng nhập." }); return; }
  if (req.user.role !== "ADMIN") { res.status(403).json({ message: "Bạn không có quyền quản trị." }); return; }
  next();
};
