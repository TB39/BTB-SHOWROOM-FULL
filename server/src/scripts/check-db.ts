import "../config/env.js";
import { pool } from "../config/db.js";

// Read-only preflight. This script never creates, alters, deletes, or seeds data.
const required: Record<string, string[]> = {
  categories: ["id", "name"],
  products: ["id", "brand", "name", "category_id", "image_url", "label", "description", "source_url", "price", "price_type", "stock", "is_active"],
  users: ["id", "name", "email", "password_hash", "role"],
  orders: ["id", "user_id", "total_amount", "status", "created_at"],
  order_items: ["id", "order_id", "product_id", "product_name", "quantity", "unit_price"],
};

async function checkDatabase() {
  try {
    const jwtSecret = process.env.JWT_SECRET || "";
    if (jwtSecret.length < 32 || jwtSecret.includes("CHANGE_TO_A_RANDOM_SECRET")) {
      throw new Error("Hãy đặt JWT_SECRET riêng dài ít nhất 32 ký tự trong file .env trước khi chạy.");
    }
    const [dbRows] = await pool.query<any[]>("SELECT DATABASE() AS databaseName");
    const databaseName = String(dbRows[0]?.databaseName ?? "");
    console.log(`\nKiểm tra kết nối MySQL: ${databaseName || "(không chọn CSDL)"}`);
    if (databaseName !== "btb_showroom") {
      throw new Error(`DB_NAME hiện là "${databaseName}"; dự án này cần CSDL btb_showroom.`);
    }

    let hasError = false;
    for (const [table, requiredColumns] of Object.entries(required)) {
      const [columnRows] = await pool.execute<any[]>(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
        [table],
      );
      const actual = new Set<string>(columnRows.map((row) => String(row.COLUMN_NAME)));
      const missing = requiredColumns.filter((column) => !actual.has(column));
      if (missing.length) {
        hasError = true;
        console.log(`✗ ${table}: thiếu cột ${missing.join(", ")}`);
        continue;
      }
      const [countRows] = await pool.query<any[]>(`SELECT COUNT(*) AS total FROM \`${table}\``);
      console.log(`✓ ${table}: đủ cột cần thiết · ${Number(countRows[0]?.total ?? 0)} dòng`);
    }

    const [roleRows] = await pool.execute<any[]>(
      "SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role'",
    );
    const roleType = String(roleRows[0]?.COLUMN_TYPE ?? "");
    if (!roleType.includes("USER") || !roleType.includes("ADMIN")) {
      hasError = true;
      console.log(`✗ users.role: cần hỗ trợ cả USER và ADMIN; hiện tại là ${roleType || "không tìm thấy"}`);
    } else {
      console.log("✓ users.role: có USER và ADMIN");
    }

    if (hasError) {
      throw new Error("Cấu trúc CSDL hiện tại chưa khớp với mã nguồn. Không có dữ liệu nào bị thay đổi.");
    }
    console.log("\n✓ CSDL khớp với các truy vấn của BTB SHOWROOM. Đây là bước kiểm tra chỉ đọc.");
  } finally {
    await pool.end();
  }
}

checkDatabase().catch((error: unknown) => {
  console.error("\n✗ Kiểm tra CSDL thất bại:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
