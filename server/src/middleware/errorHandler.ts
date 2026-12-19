import type { ErrorRequestHandler } from "express";
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const message = error instanceof Error ? error.message : "Lỗi máy chủ không xác định.";
  const code = (error as { code?: string })?.code;
  if (process.env.NODE_ENV !== "production") console.error(error);
  if (error instanceof SyntaxError && "status" in error && (error as SyntaxError & { status?: number }).status === 400) { res.status(400).json({ message: "JSON gửi lên không hợp lệ." }); return; }
  if (code === "ER_DUP_ENTRY") { res.status(409).json({ message: "Dữ liệu đã tồn tại trong hệ thống." }); return; }
  if (code === "ER_NO_REFERENCED_ROW_2" || code === "ER_BAD_NULL_ERROR") { res.status(400).json({ message: "Dữ liệu tham chiếu hoặc trường bắt buộc không hợp lệ." }); return; }
  if (code === "ECONNREFUSED" || code === "PROTOCOL_CONNECTION_LOST") { res.status(503).json({ message: "Không kết nối được MySQL. Hãy kiểm tra dịch vụ Database." }); return; }
  res.status(500).json({ message: process.env.NODE_ENV === "production" ? "Máy chủ gặp lỗi. Vui lòng thử lại." : message });
};
