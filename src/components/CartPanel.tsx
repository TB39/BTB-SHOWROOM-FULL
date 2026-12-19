
import type { Car } from "../types";
import type { CartItem } from "../utils/cart";

import {
  calcTotal,
} from "../utils/cart";

import { formatPrice } from "../utils/format";
import { carPrices } from "../data/carPrices";

type CartPanelProps = {
  items: CartItem<Car>[];
  onChangeQuantity: (carId: Car["id"], quantity: number) => void;
  onRemove: (carId: Car["id"]) => void;
  onClear?: () => void;
  onViewCart?: () => void;
  onClose: () => void;
};

// Lấy giá tham khảo cho từng xe
function getReferencePrice(car: Car): number | undefined {
  if (car.priceType) return car.priceType !== "CONTACT" && typeof car.price === "number" && car.price > 0 ? car.price : undefined;
  if (typeof car.price === "number" && car.price > 0) return car.price;
  const priceInfo = carPrices[car.id];

  if (priceInfo?.newPriceMin !== undefined) {
    return priceInfo.newPriceMin;
  }

  if (priceInfo?.usedAverage !== undefined) {
    return priceInfo.usedAverage;
  }

  if (priceInfo?.usedRangeMin !== undefined) {
    return priceInfo.usedRangeMin;
  }

  return undefined;
}

export default function CartPanel({
  items,
  onChangeQuantity,
  onRemove,
  onClear,
  onViewCart,
  onClose,
}: CartPanelProps) {
  // Chỉ đưa các xe có giá tham khảo vào phép tính
  const itemsWithPrice = items.flatMap(({ product, quantity }) => {
    const price = getReferencePrice(product);

    if (price === undefined) {
      return [];
    }

    return [
      {
        product: {
          id: product.id,
          name: product.name,
          price,
        },
        quantity,
      },
    ];
  });

  // Dùng lại calcTotal của Lab 2
  const total = calcTotal(itemsWithPrice);

  const carsWithoutPrice = items.filter(
    (item) => getReferencePrice(item.product) === undefined
  ).length;

  return (
    <div className="cart-backdrop" onClick={onClose}>
      <aside
        className="cart-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Giỏ xe quan tâm"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cart-panel-head">
          <div>
            <span className="section-kicker">
              BTB SHOWROOM
            </span>
            <h2>Giỏ xe quan tâm</h2>
            <p>{items.length} mẫu xe đang được chọn</p>
          </div>

          <button
            className="cart-panel-close"
            onClick={onClose}
            aria-label="Đóng giỏ hàng"
          >
            ✕
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-panel-empty">
            <span>🚗</span>
            <h3>Chưa có mẫu xe nào</h3>
            <p>
              Hãy chọn mẫu xe bạn quan tâm để thêm vào danh sách.
            </p>

            <button
              className="btn btn-blue"
              onClick={onClose}
            >
              Tiếp tục xem xe
            </button>
          </div>
        ) : (
          <ul className="cart-panel-list">
            {items.map(({ product, quantity }) => {
              const price = getReferencePrice(product);

              return (
                <li
                  key={product.id}
                  className="cart-panel-item"
                >
                  <img
                    src={product.image}
                    alt={`${product.brand} ${product.name}`}
                  />

                  <div className="cart-panel-item-info">
                    <span>{product.brand}</span>

                    <strong>{product.name}</strong>

                    <p>
                      {price !== undefined
                        ? `Từ ${formatPrice(price)}`
                        : "Chưa có giá tham khảo"}
                    </p>

                    <div className="cart-panel-quantity">
                      <button
                        onClick={() =>
                          onChangeQuantity(
                            product.id,
                            quantity - 1
                          )
                        }
                        aria-label="Giảm số lượng"
                      >
                        −
                      </button>

                      <span>{quantity}</span>

                      <button
                        onClick={() =>
                          onChangeQuantity(
                            product.id,
                            quantity + 1
                          )
                        }
                        aria-label="Tăng số lượng"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    className="cart-panel-remove"
                    onClick={() => onRemove(product.id)}
                  >
                    Xóa
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="cart-panel-footer">
          <div className="cart-panel-total">
            <span>Tổng giá tham khảo tạm tính</span>

            <strong>{formatPrice(total)}</strong>
          </div>

          {carsWithoutPrice > 0 && (
            <p className="cart-panel-note">
              Chưa tính {carsWithoutPrice} mẫu xe chưa có dữ liệu giá.
            </p>
          )}

          <p className="cart-panel-note">
            Tổng tiền được tính theo giá tham khảo của từng xe,
            không phải báo giá mua bán hoặc giá giao dịch thực tế.
          </p>

          <div className="cart-panel-actions">
            {items.length > 0 && onClear && <button className="text-button danger" onClick={onClear}>Xóa toàn bộ giỏ</button>}
            <button className="btn btn-blue cart-panel-contact" onClick={onViewCart ?? onClose} disabled={items.length === 0}>Xem giỏ hàng ↗</button>
          </div>
        </div>
      </aside>
    </div>
  );
}
