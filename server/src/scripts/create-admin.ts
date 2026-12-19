import "../config/env.js";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { env } from "../config/env.js";

// Explicit one-off utility: changes only the selected administrator account.
// It never touches categories, products, orders, or order_items.
async function createAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const name = (process.env.ADMIN_NAME || "BTB Administrator").trim();
  if (!email || !password) {
    throw new Error("Hãy điền ADMIN_EMAIL và ADMIN_PASSWORD trong file .env trước khi chạy npm run admin:create.");
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error("Mật khẩu Admin cần ít nhất 8 ký tự, có chữ và có số.");
  }
  const hash = await bcrypt.hash(password, env.bcryptRounds);
  await pool.execute(
    `INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'ADMIN')
     ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role='ADMIN'`,
    [name, email, hash],
  );
  console.log(`Đã tạo/cập nhật tài khoản Admin: ${email}`);
}

createAdmin()
  .catch((error: unknown) => {
    console.error("Không tạo được tài khoản Admin:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => { await pool.end(); });
