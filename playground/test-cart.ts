
// Import hàm định dạng giá
import { formatPrice } from "../src/utils/format.ts";

// Import các hàm lọc và thống kê xe
import {
  filterCars,
  getCarCategories,
  groupCarsByCategory,
  searchByPriceRange,
  groupByCategory,
  getLowStockCars,
} from "../src/utils/car.ts";

// Import các hàm giỏ hàng
import {
  addToCart,
  updateQuantity,
  removeFromCart,
  countItems,
  calcTotal,
  clearCart,
} from "../src/utils/cart.ts";

import type { CartItem } from "../src/utils/cart.ts";

// ==========================================
// 1. TẠO DỮ LIỆU XE MẪU ĐỂ KIỂM THỬ
// ==========================================

type DemoCar = {
  id: number;
  name: string;
  brand: string;
  category: string;
  price: number;
  stock: number;
};

const cars: DemoCar[] = [
  {
    id: 1,
    name: "C-Class",
    brand: "Mercedes-Benz",
    category: "Sedan",
    price: 1599000000,
    stock: 2,
  },
  {
    id: 2,
    name: "320i",
    brand: "BMW",
    category: "Sedan",
    price: 1649000000,
    stock: 8,
  },
  {
    id: 3,
    name: "Camry",
    brand: "Toyota",
    category: "Sedan",
    price: 540000000,
    stock: 0,
  },
  {
    id: 4,
    name: "Everest",
    brand: "Ford",
    category: "SUV",
    price: 1200000000,
    stock: 4,
  },
];

// ==========================================
// 2. KIỂM TRA CÁC HÀM GIỎ HÀNG
// ==========================================

let cart: CartItem<DemoCar>[] = [];

// Thêm xe vào giỏ hàng
cart = addToCart(cart, cars[0]);
cart = addToCart(cart, cars[0], 2);
cart = addToCart(cart, cars[1]);

console.log("Số lượng xe:", countItems(cart));

// Cập nhật số lượng xe
cart = updateQuantity(cart, cars[0].id, 1);

// Xóa xe khỏi giỏ hàng
cart = removeFromCart(cart, cars[1].id);

console.log(
  "Danh sách xe:",
  cart.map(
    (item) => `${item.product.name} x${item.quantity}`
  )
);

// ==========================================
// 3. KIỂM TRA CÁC HÀM LỌC XE
// ==========================================

// Lấy danh sách danh mục
console.log("Danh mục:", getCarCategories(cars));

// Tìm xe theo thương hiệu BMW
console.log(
  "Tìm hãng BMW:",
  filterCars(cars, { brand: "BMW" }).map(
    (car) => car.name
  )
);

// Tìm xe theo danh mục SUV
console.log(
  "Tìm xe SUV:",
  filterCars(cars, { category: "SUV" }).map(
    (car) => car.name
  )
);

// ==========================================
// 4. KIỂM TRA HÀM ĐỊNH DẠNG GIÁ
// ==========================================

console.log(
  "Định dạng giá mẫu:",
  formatPrice(635000)
);

// ==========================================
// 5. KIỂM TRA HÀM TÍNH TỔNG TIỀN
// ==========================================

// Dữ liệu sản phẩm mẫu có giá
type DemoProduct = {
  id: number;
  name: string;
  price: number;
};

const demoProducts: CartItem<DemoProduct>[] = [
  {
    product: {
      id: 101,
      name: "Sản phẩm A",
      price: 150000,
    },
    quantity: 2,
  },
  {
    product: {
      id: 102,
      name: "Sản phẩm B",
      price: 200000,
    },
    quantity: 1,
  },
];

console.log(
  "Tổng tiền mẫu:",
  formatPrice(calcTotal(demoProducts))
);

// ==========================================
// 6. KIỂM TRA HÀM ĐẾM XE THEO DANH MỤC
// ==========================================

console.log(
  "Số xe theo danh mục:",
  groupCarsByCategory(cars)
);

// ==========================================
// 7. BÀI TẬP BỔ SUNG LAB 2
// ==========================================
console.log("Xe trong khoảng giá 600 triệu–1,3 tỷ:", searchByPriceRange(cars, 600000000, 1300000000).map((car) => car.name));
console.log("Nhóm xe theo danh mục (tên hàm đề bài):", groupByCategory(cars));
console.log("Xe tồn kho thấp (<= 5):", getLowStockCars(cars, 5).map((car) => `${car.name}: ${car.stock}`));
cart = clearCart(cart);
console.log("Số lượng sau khi xóa toàn bộ giỏ:", countItems(cart));
