// Thứ tự sắp xếp
export type SortOrder = "asc" | "desc";

// Điều kiện lọc xe
export type CarFilter = {
  keyword?: string;
  brand?: string;
  category?: string;
  sort?: SortOrder;
};

// Kiểu dữ liệu xe cần có để lọc
type FilterableCar = {
  name: string;
  brand: string;
  category: string;
};

// Lấy danh sách danh mục không trùng nhau
export function getCarCategories<T extends FilterableCar>(
  cars: T[]
): string[] {
  return [...new Set(cars.map((car) => car.category))];
}

// Lọc danh sách xe
export function filterCars<T extends FilterableCar>(
  cars: T[],
  filter: CarFilter = {}
): T[] {
  const {
    keyword = "",
    brand,
    category,
    sort,
  } = filter;

  const kw = keyword.trim().toLocaleLowerCase("vi");

  const result = cars.filter((car) => {
    const searchable =
      `${car.brand} ${car.name} ${car.category}`.toLocaleLowerCase("vi");

    const matchKeyword = searchable.includes(kw);
    const matchBrand = !brand || car.brand === brand;
    const matchCategory = !category || car.category === category;

    return matchKeyword && matchBrand && matchCategory;
  });

  if (sort === "asc") {
    return [...result].sort((a, b) =>
      a.name.localeCompare(b.name, "vi")
    );
  }

  if (sort === "desc") {
    return [...result].sort((a, b) =>
      b.name.localeCompare(a.name, "vi")
    );
  }

  return result;
}
// Đếm số lượng xe theo từng danh mục
export function groupCarsByCategory<T extends FilterableCar>(
  cars: T[]
): Record<string, number> {
  return cars.reduce<Record<string, number>>((groups, car) => {
    groups[car.category] = (groups[car.category] ?? 0) + 1;
    return groups;
  }, {});
}
// Tìm xe trong một khoảng giá (Lab 2). Xe chưa có giá được bỏ qua.
export function searchByPriceRange<T extends FilterableCar & { price?: number | null }>(
  cars: T[],
  minPrice: number,
  maxPrice: number
): T[] {
  const min = Math.max(0, Math.min(minPrice, maxPrice));
  const max = Math.max(minPrice, maxPrice);
  return cars.filter((car) => typeof car.price === "number" && car.price >= min && car.price <= max);
}

// Tên hàm theo đề bài Lab 2: nhóm sản phẩm/xe theo danh mục.
export const groupByCategory = groupCarsByCategory;

// Danh sách xe có lượng tồn kho thấp, bao gồm cả xe hết hàng.
export function getLowStockCars<T extends FilterableCar & { stock?: number }>(
  cars: T[],
  threshold = 5
): T[] {
  return cars.filter((car) => typeof car.stock === "number" && car.stock <= threshold);
}
