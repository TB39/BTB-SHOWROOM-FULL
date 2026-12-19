export type Car = {
  id: number;
  brand: string;
  name: string;
  category: string;
  image: string;
  label: string;
  description: string;
  sourceUrl: string;
  /** Giá tham khảo để phục vụ bài thực hành; không phải báo giá giao dịch. */
  price?: number | null;
  priceType?: "NEW" | "USED" | "CONTACT";
  /** Tồn kho mẫu phục vụ kiểm thử Lab 2, 6; không phải tồn kho xe thực tế. */
  stock?: number;
};

export type ContactFormData = {
  name: string;
  phone: string;
  carName: string;
};

export type UserRole = "USER" | "ADMIN";
export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

export type OrderStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
export type OrderSummary = {
  id: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  items: Array<{ productId: number | null; productName: string; quantity: number; unitPrice: number }>;
};
