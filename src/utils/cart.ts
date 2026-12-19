// Kiểu dữ liệu có mã định danh
type Identifiable = {
  id: string | number;
};

// Một mục trong giỏ hàng
export type CartItem<T extends Identifiable = Identifiable> = {
  product: T;
  quantity: number;
};

// Thêm sản phẩm vào giỏ hàng
export function addToCart<T extends Identifiable>(
  cart: CartItem<T>[],
  product: T,
  quantity = 1
): CartItem<T>[] {
  const existing = cart.find(
    (item) => item.product.id === product.id
  );

  if (existing) {
    return cart.map((item) =>
      item.product.id === product.id
        ? { ...item, quantity: item.quantity + quantity }
        : item
    );
  }

  return [...cart, { product, quantity }];
}

// Xóa sản phẩm khỏi giỏ hàng
export function removeFromCart<T extends Identifiable>(
  cart: CartItem<T>[],
  productId: T["id"]
): CartItem<T>[] {
  return cart.filter(
    (item) => item.product.id !== productId
  );
}

// Cập nhật số lượng
export function updateQuantity<T extends Identifiable>(
  cart: CartItem<T>[],
  productId: T["id"],
  quantity: number
): CartItem<T>[] {
  if (quantity <= 0) {
    return removeFromCart(cart, productId);
  }

  return cart.map((item) =>
    item.product.id === productId
      ? { ...item, quantity }
      : item
  );
}

// Đếm tổng số lượng sản phẩm
export function countItems<T extends Identifiable>(
  cart: CartItem<T>[]
): number {
  return cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
}

// Tính tổng tiền khi sản phẩm có thuộc tính price dạng number
export function calcTotal<
  T extends Identifiable & { price: number }
>(cart: CartItem<T>[]): number {
  return cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
}
// Xóa toàn bộ giỏ hàng (bài tập Lab 3).
export function clearCart<T extends Identifiable>(
  _cart: CartItem<T>[]
): CartItem<T>[] {
  return [];
}
