import { Router } from "express";
import { z } from "zod";
import { pool } from "../config/db.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const productSchema = z.object({
  brand: z.string().trim().min(1).max(100), name: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(100), image: z.string().url(), label: z.string().max(150).default(""),
  description: z.string().max(2000).default(""), sourceUrl: z.string().url().or(z.literal("")).optional(),
  price: z.number().nonnegative().nullable().optional(), priceType: z.enum(["NEW", "USED", "CONTACT"]).optional(),
  stock: z.number().int().nonnegative().max(100000).default(10),
});
const productQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(100).optional(),
  brand: z.string().trim().max(100).optional(),
  inStock: z.enum(["true", "false"]).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  sort: z.enum(["asc", "desc"]).optional(),
}).refine((value) => value.minPrice === undefined || value.maxPrice === undefined || value.minPrice <= value.maxPrice, {
  message: "Giá tối thiểu không được lớn hơn giá tối đa.",
});
const idSchema = z.coerce.number().int().positive();

function mapProduct(row: any) {
  return { id: Number(row.id), brand: row.brand, name: row.name, category: row.category, image: row.image_url, label: row.label,
    description: row.description, sourceUrl: row.source_url || "", price: row.price === null ? null : Number(row.price),
    priceType: row.price_type, stock: Number(row.stock) };
}

async function getCategoryId(category: string, connection = pool) {
  const [rows] = await connection.execute<any[]>("SELECT id FROM categories WHERE name = ? LIMIT 1", [category]);
  if (!rows[0]) return null;
  return Number(rows[0].id);
}

router.get("/", asyncHandler(async (req, res) => {
  const parsedQuery = productQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    res.status(400).json({ message: "Tham số lọc sản phẩm không hợp lệ.", errors: parsedQuery.error.flatten() });
    return;
  }
  const { search = "", category = "", brand = "", inStock, minPrice, maxPrice, page, pageSize, sort: sortValue } = parsedQuery.data;
  const sort = sortValue === "asc" ? "ASC" : sortValue === "desc" ? "DESC" : "";
  const clauses = ["p.is_active = 1"];
  const values: Array<string | number> = [];
  if (search) { clauses.push("(p.brand LIKE ? OR p.name LIKE ? OR c.name LIKE ?)"); values.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (category) { clauses.push("c.name = ?"); values.push(category); }
  if (brand) { clauses.push("p.brand = ?"); values.push(brand); }
  if (inStock === "true") clauses.push("p.stock > 0");
  if (minPrice !== undefined) { clauses.push("p.price >= ?"); values.push(minPrice); }
  if (maxPrice !== undefined) { clauses.push("p.price <= ?"); values.push(maxPrice); }
  const where = clauses.join(" AND ");
  const [countRows] = await pool.execute<any[]>(`SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id WHERE ${where}`, values);
  const total = Number(countRows[0]?.total || 0);
  const orderBy = sort ? `ORDER BY p.price IS NULL, p.price ${sort}, p.name ASC` : "ORDER BY p.id ASC";
  const [rows] = await pool.execute<any[]>(`SELECT p.*, c.name AS category FROM products p JOIN categories c ON c.id = p.category_id WHERE ${where} ${orderBy} LIMIT ? OFFSET ?`, [...values, pageSize, (page - 1) * pageSize]);
  res.json({ items: rows.map(mapProduct), pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const parsedId = idSchema.safeParse(req.params.id);
  if (!parsedId.success) { res.status(400).json({ message: "Mã mẫu xe phải là số nguyên dương." }); return; }
  const [rows] = await pool.execute<any[]>(`SELECT p.*, c.name AS category FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ? AND p.is_active = 1 LIMIT 1`, [parsedId.data]);
  if (!rows[0]) { res.status(404).json({ message: "Không tìm thấy mẫu xe." }); return; }
  res.json(mapProduct(rows[0]));
}));

router.post("/", requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Dữ liệu mẫu xe không hợp lệ.", errors: parsed.error.flatten() }); return; }
  const data = parsed.data;
  const categoryId = await getCategoryId(data.category);
  if (!categoryId) { res.status(400).json({ message: "Danh mục chưa tồn tại trong Database." }); return; }
  const [result] = await pool.execute<any>(`INSERT INTO products (brand,name,category_id,image_url,label,description,source_url,price,price_type,stock)
    VALUES (?,?,?,?,?,?,?,?,?,?)`, [data.brand,data.name,categoryId,data.image,data.label,data.description,data.sourceUrl || null,data.price ?? null,data.priceType ?? (data.price ? "NEW" : "CONTACT"),data.stock]);
  const [rows] = await pool.execute<any[]>(`SELECT p.*, c.name AS category FROM products p JOIN categories c ON c.id=p.category_id WHERE p.id=?`, [result.insertId]);
  res.status(201).json(mapProduct(rows[0]));
}));

router.put("/:id", requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const parsedId = idSchema.safeParse(req.params.id);
  if (!parsedId.success) { res.status(400).json({ message: "Mã mẫu xe phải là số nguyên dương." }); return; }
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Dữ liệu mẫu xe không hợp lệ.", errors: parsed.error.flatten() }); return; }
  const data = parsed.data;
  const categoryId = await getCategoryId(data.category);
  if (!categoryId) { res.status(400).json({ message: "Danh mục chưa tồn tại trong Database." }); return; }
  const [result] = await pool.execute<any>(`UPDATE products SET brand=?,name=?,category_id=?,image_url=?,label=?,description=?,source_url=?,price=?,price_type=?,stock=? WHERE id=? AND is_active=1`,
    [data.brand,data.name,categoryId,data.image,data.label,data.description,data.sourceUrl || null,data.price ?? null,data.priceType ?? (data.price ? "NEW" : "CONTACT"),data.stock,parsedId.data]);
  if (!result.affectedRows) { res.status(404).json({ message: "Không tìm thấy mẫu xe cần cập nhật." }); return; }
  const [rows] = await pool.execute<any[]>(`SELECT p.*, c.name AS category FROM products p JOIN categories c ON c.id=p.category_id WHERE p.id=?`, [parsedId.data]);
  res.json(mapProduct(rows[0]));
}));

router.delete("/:id", requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const parsedId = idSchema.safeParse(req.params.id);
  if (!parsedId.success) { res.status(400).json({ message: "Mã mẫu xe phải là số nguyên dương." }); return; }
  const [result] = await pool.execute<any>("UPDATE products SET is_active=0 WHERE id=? AND is_active=1", [parsedId.data]);
  if (!result.affectedRows) { res.status(404).json({ message: "Không tìm thấy mẫu xe cần xóa." }); return; }
  res.status(204).send();
}));

export default router;
