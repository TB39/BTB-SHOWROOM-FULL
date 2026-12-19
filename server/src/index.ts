import "./config/env.js";
import { app } from "./app.js";
import { pool } from "./config/db.js";
import { env } from "./config/env.js";

async function start() {
  await pool.query("SELECT 1");
  app.listen(env.port, () => console.log(`BTB SHOWROOM API đang chạy tại http://localhost:${env.port}${env.apiPrefix}`));
}
start().catch((error) => { console.error("Không thể khởi động API. Hãy kiểm tra MySQL và file .env.", error); process.exit(1); });
