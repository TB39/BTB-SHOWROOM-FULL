import "../config/env.js";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { cars } from "../../../src/data/cars.ts";
import { carPrices } from "../../../src/data/carPrices.ts";

const categoryNames = ["Sedan", "SUV / Crossover", "SUV 7 chỗ", "MPV 7 chỗ", "Bán tải"];

async function seed() {
  for (const category of categoryNames) {
    await pool.execute("INSERT INTO categories (name,description) VALUES (?,?) ON DUPLICATE KEY UPDATE description=VALUES(description)", [category, `Danh mục ${category}`]);
  }
  const [categoryRows] = await pool.query<any[]>("SELECT id,name FROM categories");
  const categoryMap = new Map<string, number>(categoryRows.map((row) => [row.name, Number(row.id)]));
  for (const car of cars) {
    const info = carPrices[car.id];
    const price = info?.newPriceMin ?? info?.usedAverage ?? info?.usedRangeMin ?? null;
    const priceType = info?.newPriceMin ? "NEW" : info?.usedAverage || info?.usedRangeMin ? "USED" : "CONTACT";
    // Đây là tồn kho mô phỏng để kiểm thử Lab 2/6, tuyệt đối không phải số xe thực tế.
    const stock = car.id % 11 === 0 ? 0 : car.id % 6 === 0 ? 2 : car.id % 4 === 0 ? 5 : 10;
    await pool.execute(`INSERT INTO products (brand,name,category_id,image_url,label,description,source_url,price,price_type,stock,is_active)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)
      ON DUPLICATE KEY UPDATE category_id=VALUES(category_id),image_url=VALUES(image_url),label=VALUES(label),description=VALUES(description),source_url=VALUES(source_url),price=VALUES(price),price_type=VALUES(price_type),is_active=1`,
      [car.brand,car.name,categoryMap.get(car.category),car.image,car.label,car.description,car.sourceUrl || null,price,priceType,stock]);
  }
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const name = process.env.ADMIN_NAME || "BTB Administrator";
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, env.bcryptRounds);
    await pool.execute("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'ADMIN') ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role='ADMIN'", [name,email,hash]);
    console.log(`Đã tạo/cập nhật tài khoản Admin: ${email}`);
  }
  console.log(`Đã nạp ${cars.length} mẫu xe vào Database.`);
}

seed().catch((error) => { console.error("Seed thất bại:", error); process.exitCode = 1; }).finally(() => pool.end());
