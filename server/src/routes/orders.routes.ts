import { Router } from "express";
import { z } from "zod";
import type { PoolConnection } from "mysql2/promise";
import { pool } from "../config/db.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const createOrderSchema = z.object({
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(100) })).min(1).max(30),
}).superRefine((value, ctx) => {
  const ids = value.items.map((item) => item.productId);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "Không gửi trùng mẫu xe trong cùng yêu cầu." });
});
const statusSchema = z.object({ status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"]) });
const orderIdSchema = z.coerce.number().int().positive();

async function cancelOrderWithConnection(connection: PoolConnection, orderId: number, userId?: number, admin = false) {
  const where = userId && !admin ? "AND user_id = ?" : "";
  const params = userId && !admin ? [orderId, userId] : [orderId];
  const [orders] = await connection.execute<any[]>(`SELECT id,user_id,status FROM orders WHERE id=? ${where} FOR UPDATE`, params);
  const order = orders[0];
  if (!order) return { status: 404, message: "Không tìm thấy đơn hàng." };
  if (order.status === "CANCELLED") return { status: 409, message: "Đơn hàng đã được hủy trước đó." };
  if (order.status === "COMPLETED") return { status: 409, message: "Không thể hủy đơn đã hoàn thành." };
  if (!admin && order.status !== "PENDING") return { status: 409, message: "Chỉ có thể tự hủy đơn đang chờ xử lý." };
  const [items] = await connection.execute<any[]>("SELECT product_id,quantity FROM order_items WHERE order_id=?", [orderId]);
  for (const item of items) {
    if (item.product_id !== null) {
      await connection.execute("UPDATE products SET stock=stock+? WHERE id=?", [Number(item.quantity), Number(item.product_id)]);
    }
  }
  await connection.execute("UPDATE orders SET status='CANCELLED' WHERE id=?", [orderId]);
  return { status: 200, message: "Đã hủy đơn và hoàn lại tồn kho demo." };
}

router.post("/", requireAuth, asyncHandler(async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Danh sách mẫu xe không hợp lệ.", errors: parsed.error.flatten() }); return; }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const ids = parsed.data.items.map((item) => item.productId);
    const placeholders = ids.map(() => "?").join(",");
    const [rows] = await connection.execute<any[]>(`SELECT id,brand,name,price,stock,is_active FROM products WHERE id IN (${placeholders}) FOR UPDATE`, ids);
    const productMap = new Map<number, any>(rows.map((row) => [Number(row.id), row]));
    let total = 0;
    const orderLines: Array<{ productId: number; productName: string; quantity: number; unitPrice: number }> = [];
    for (const item of parsed.data.items) {
      const product = productMap.get(item.productId);
      if (!product || !product.is_active) { await connection.rollback(); res.status(404).json({ message: `Mẫu xe #${item.productId} không tồn tại hoặc đã ngừng hiển thị.` }); return; }
      if (product.price === null || product.price === undefined) { await connection.rollback(); res.status(400).json({ message: `${product.brand} ${product.name} chưa có giá tham khảo để tạo đơn demo; hãy gửi yêu cầu tư vấn.` }); return; }
      if (Number(product.stock) < item.quantity) { await connection.rollback(); res.status(409).json({ message: `${product.brand} ${product.name} không đủ tồn kho demo. Hiện còn ${product.stock}.` }); return; }
      const unitPrice = Number(product.price);
      total += unitPrice * item.quantity;
      orderLines.push({ productId: Number(product.id), productName: `${product.brand} ${product.name}`, quantity: item.quantity, unitPrice });
    }
    const [orderResult] = await connection.execute<any>("INSERT INTO orders (user_id,total_amount,status) VALUES (?,?, 'PENDING')", [req.user!.id, total]);
    const orderId = Number(orderResult.insertId);
    for (const line of orderLines) {
      await connection.execute("INSERT INTO order_items (order_id,product_id,product_name,quantity,unit_price) VALUES (?,?,?,?,?)", [orderId,line.productId,line.productName,line.quantity,line.unitPrice]);
      await connection.execute("UPDATE products SET stock=stock-? WHERE id=?", [line.quantity,line.productId]);
    }
    await connection.commit();
    res.status(201).json({ orderId, totalAmount: total, status: "PENDING", message: "Đã tạo yêu cầu đặt xe demo." });
  } catch (error) {
    await connection.rollback(); throw error;
  } finally { connection.release(); }
}));

async function loadOrders(whereSql = "", values: Array<string | number> = []) {
  const [rows] = await pool.execute<any[]>(`SELECT o.id,o.total_amount,o.status,o.created_at,oi.product_id,oi.product_name,oi.quantity,oi.unit_price
    FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.id ${whereSql} ORDER BY o.created_at DESC,o.id DESC`, values);
  const map = new Map<number, any>();
  for (const row of rows) {
    const id = Number(row.id);
    if (!map.has(id)) map.set(id, { id, totalAmount: Number(row.total_amount), status: row.status, createdAt: row.created_at, items: [] });
    if (row.product_name) map.get(id).items.push({ productId: row.product_id === null ? null : Number(row.product_id), productName: row.product_name, quantity: Number(row.quantity), unitPrice: Number(row.unit_price) });
  }
  return [...map.values()];
}

router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const status = String(req.query.status ?? "");
  if (status && !["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(status)) { res.status(400).json({ message: "Trạng thái lọc không hợp lệ." }); return; }
  const where = status ? "WHERE o.user_id=? AND o.status=?" : "WHERE o.user_id=?";
  res.json(await loadOrders(where, status ? [req.user!.id, status] : [req.user!.id]));
}));

router.get("/", requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const status = String(req.query.status ?? "");
  if (status && !["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(status)) { res.status(400).json({ message: "Trạng thái lọc không hợp lệ." }); return; }
  res.json(await loadOrders(status ? "WHERE o.status=?" : "", status ? [status] : []));
}));

// Lab 8: người dùng chỉ xem được đơn của mình; admin được xem mọi đơn.
// Nếu đơn không tồn tại hoặc thuộc người khác, đều trả 404 để không làm lộ dữ liệu.
router.get("/:id", requireAuth, asyncHandler(async (req, res) => {
  const parsedId = orderIdSchema.safeParse(req.params.id);
  if (!parsedId.success) {
    res.status(400).json({ message: "Mã đơn hàng không hợp lệ." });
    return;
  }
  const orderId = parsedId.data;
  const [owners] = await pool.execute<any[]>("SELECT user_id FROM orders WHERE id = ? LIMIT 1", [orderId]);
  const owner = owners[0];
  if (!owner || (Number(owner.user_id) !== req.user!.id && req.user!.role !== "ADMIN")) {
    res.status(404).json({ message: "Không tìm thấy đơn hàng." });
    return;
  }
  const order = (await loadOrders("WHERE o.id = ?", [orderId]))[0];
  if (!order) {
    res.status(404).json({ message: "Không tìm thấy đơn hàng." });
    return;
  }
  res.json(order);
}));

router.post("/:id/cancel", requireAuth, asyncHandler(async (req, res) => {
  const parsedId = orderIdSchema.safeParse(req.params.id);
  if (!parsedId.success) { res.status(400).json({ message: "Mã đơn hàng phải là số nguyên dương." }); return; }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await cancelOrderWithConnection(connection, parsedId.data, req.user!.id, false);
    if (result.status !== 200) { await connection.rollback(); res.status(result.status).json({ message: result.message }); return; }
    await connection.commit(); res.json({ message: result.message });
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

router.patch("/:id/status", requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const parsedId = orderIdSchema.safeParse(req.params.id);
  if (!parsedId.success) { res.status(400).json({ message: "Mã đơn hàng phải là số nguyên dương." }); return; }
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Trạng thái đơn hàng không hợp lệ." }); return; }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const orderId = parsedId.data;
    if (parsed.data.status === "CANCELLED") {
      const result = await cancelOrderWithConnection(connection, orderId, undefined, true);
      if (result.status !== 200 && result.status !== 409) { await connection.rollback(); res.status(result.status).json({ message: result.message }); return; }
      if (result.status === 409 && !result.message.includes("đã được hủy")) { await connection.rollback(); res.status(result.status).json({ message: result.message }); return; }
      if (result.status === 409 && result.message.includes("đã được hủy")) { await connection.rollback(); res.status(409).json({ message: result.message }); return; }
    } else {
      const [result] = await connection.execute<any>("UPDATE orders SET status=? WHERE id=? AND status<>'CANCELLED'", [parsed.data.status, orderId]);
      if (!result.affectedRows) { await connection.rollback(); res.status(404).json({ message: "Không tìm thấy đơn hàng hoặc đơn đã hủy." }); return; }
    }
    await connection.commit(); res.json({ message: "Đã cập nhật trạng thái đơn hàng." });
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}));

export default router;
