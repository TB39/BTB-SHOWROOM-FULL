import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Car } from "../types";
import { addToCart, clearCart as clearCartItems, countItems, removeFromCart, updateQuantity, type CartItem } from "../utils/cart";
import { carPrices } from "../data/carPrices";

type CartContextValue = {
  items: CartItem<Car>[];
  count: number;
  total: number;
  add: (car: Car) => void;
  update: (carId: number, quantity: number) => void;
  remove: (carId: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = "btb-showroom-cart-v1";

export function getCarReferencePrice(car: Car): number | undefined {
  // Nếu dữ liệu đến từ API đã xác định priceType thì không tự ý dùng giá cũ khác.
  if (car.priceType) return car.priceType !== "CONTACT" && typeof car.price === "number" && car.price > 0 ? car.price : undefined;
  if (typeof car.price === "number" && car.price > 0) return car.price;
  const info = carPrices[car.id];
  return info?.newPriceMin ?? info?.usedAverage ?? info?.usedRangeMin;
}

function readStoredCart(): CartItem<Car>[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is CartItem<Car> =>
      item && typeof item === "object" &&
      "product" in item && "quantity" in item &&
      typeof (item as CartItem<Car>).product?.id === "number" &&
      Number.isInteger((item as CartItem<Car>).quantity) &&
      (item as CartItem<Car>).quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem<Car>[]>(() =>
    readStoredCart()
      .map((item) => typeof item.product.stock === "number"
        ? { ...item, quantity: Math.min(item.quantity, item.product.stock) }
        : item)
      .filter((item) => item.quantity > 0)
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const add = useCallback((car: Car) => setItems((current) => {
    const existing = current.find((item) => item.product.id === car.id);
    const currentQuantity = existing?.quantity ?? 0;
    const maxQuantity = typeof car.stock === "number" ? car.stock : Number.MAX_SAFE_INTEGER;
    if (maxQuantity <= currentQuantity) return current;
    return addToCart(current, car, Math.min(1, maxQuantity - currentQuantity));
  }), []);
  const update = useCallback((carId: number, quantity: number) => setItems((current) => {
    const existing = current.find((item) => item.product.id === carId);
    if (!existing) return current;
    const maxQuantity = typeof existing.product.stock === "number" ? existing.product.stock : Number.MAX_SAFE_INTEGER;
    return updateQuantity(current, carId, Math.min(quantity, maxQuantity));
  }), []);
  const remove = useCallback((carId: number) => setItems((current) => removeFromCart(current, carId)), []);
  const clear = useCallback(() => setItems((current) => clearCartItems(current)), []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    count: countItems(items),
    total: items.reduce((sum, item) => sum + (getCarReferencePrice(item.product) ?? 0) * item.quantity, 0),
    add, update, remove, clear,
  }), [items, add, update, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart phải được dùng bên trong CartProvider");
  return context;
}
