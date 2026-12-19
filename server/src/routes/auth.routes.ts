import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const registerSchema = z.object({
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(120),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ").max(190),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100)
    .regex(/[A-Za-z]/, "Mật khẩu phải có chữ")
    .regex(/\d/, "Mật khẩu phải có số"),
});
const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

router.post("/register", asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Dữ liệu đăng ký không hợp lệ.", errors: parsed.error.flatten() }); return; }
  const { name, email, password } = parsed.data;
  const [existing] = await pool.execute<any[]>("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
  if (existing.length) { res.status(409).json({ message: "Email này đã được sử dụng." }); return; }
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const [result] = await pool.execute<any>("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'USER')", [name, email, passwordHash]);
  res.status(201).json({ user: { id: Number(result.insertId), name, email, role: "USER" } });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Email hoặc mật khẩu không hợp lệ." }); return; }
  const [rows] = await pool.execute<any[]>("SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1", [parsed.data.email]);
  const account = rows[0];
  if (!account || !(await bcrypt.compare(parsed.data.password, account.password_hash))) { res.status(401).json({ message: "Email hoặc mật khẩu không chính xác." }); return; }
  const token = jwt.sign({ sub: Number(account.id) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] });
  res.json({ token, user: { id: Number(account.id), name: account.name, email: account.email, role: account.role } });
}));

router.get("/me", requireAuth, (req, res) => { res.json(req.user); });

router.patch("/change-password", requireAuth, asyncHandler(async (req, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, "Mật khẩu mới tối thiểu 8 ký tự").max(100)
      .regex(/[A-Za-z]/, "Mật khẩu mới phải có chữ")
      .regex(/\d/, "Mật khẩu mới phải có số"),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 8 ký tự." }); return; }
  const [rows] = await pool.execute<any[]>("SELECT password_hash FROM users WHERE id = ?", [req.user!.id]);
  if (!rows[0] || !(await bcrypt.compare(parsed.data.currentPassword, rows[0].password_hash))) { res.status(400).json({ message: "Mật khẩu hiện tại không chính xác." }); return; }
  const hash = await bcrypt.hash(parsed.data.newPassword, env.bcryptRounds);
  await pool.execute("UPDATE users SET password_hash = ? WHERE id = ?", [hash, req.user!.id]);
  res.json({ message: "Đổi mật khẩu thành công." });
}));

export default router;
