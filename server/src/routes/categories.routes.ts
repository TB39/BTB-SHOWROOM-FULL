import { Router } from "express";
import { pool } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
const router = Router();
router.get("/", asyncHandler(async (_req, res) => {
  const [rows] = await pool.query<any[]>(`SELECT c.id, c.name, c.description, COUNT(p.id) AS productCount
    FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
    GROUP BY c.id, c.name, c.description ORDER BY c.name`);
  res.json(rows.map((row) => ({ id: Number(row.id), name: row.name, description: row.description, productCount: Number(row.productCount) })));
}));
export default router;
