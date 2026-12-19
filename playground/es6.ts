
// 1. let / const
const shopName = "BTB SHOWROOM";
let visitCount = 0;
visitCount += 1;

// 2. Template string
console.log(`Chào mừng đến ${shopName}! Lượt xem: ${visitCount}`);
// 3. Arrow function và default parameter
const sayHello = (name: string = "Khách hàng"): string => {
  return `Xin chào, ${name}!`;
};

console.log(sayHello("BTB SHOWROOM"));
console.log(sayHello());
// 4. Destructuring đối tượng và mảng
const car = {
  id: 1,
  brand: "Mercedes-Benz",
  name: "C-Class",
  category: "Sedan",
  tags: ["mới", "nổi bật"],
};

// Lấy dữ liệu từ đối tượng và đổi tên biến name thành carName
const { brand, name: carName, category } = car;

// Lấy phần tử đầu tiên trong mảng tags
const [firstTag] = car.tags;

console.log(brand, carName, category, firstTag);
// 5. Spread: sao chép đối tượng và mảng

// Sao chép đối tượng car và thêm thuộc tính isFeatured
const featuredCar = {
  ...car,
  isFeatured: true,
};

// Sao chép mảng tags và thêm một nhãn mới
const moreTags = [...car.tags, "được quan tâm"];

// Kiểm tra kết quả
console.log("Xe gốc:", car);
console.log("Xe nổi bật:", featuredCar);
console.log("Danh sách nhãn mới:", moreTags);
// 6. Rest Parameter
const sum = (...numbers: number[]): number => {
  return numbers.reduce((a, b) => a + b, 0);
};

console.log("Tổng:", sum(1, 2, 3, 4));
console.log("Tổng khác:", sum(10, 20, 30));
// 7. map / filter / find / reduce
const prices = [150000, 420000, 690000, 185000];

// map: chuyển đổi từng phần tử thành chuỗi tiền Việt
const vnd = prices.map((p) => p.toLocaleString("vi-VN") + " đ");

// filter: lọc các giá nhỏ hơn 300000
const cheap = prices.filter((p) => p < 300000);

// find: tìm giá đầu tiên lớn hơn 400000
const firstExpensive = prices.find((p) => p > 400000);

// reduce: tính tổng tất cả giá
const total = prices.reduce((acc, p) => acc + p, 0);

console.log({ vnd, cheap, firstExpensive, total });
// 8. Optional Chaining và Nullish Coalescing

type User = {
  name: string;
  address?: {
    city?: string;
  };
};

const guest: User = {
  name: "Khách",
};

// ?. kiểm tra thuộc tính có tồn tại không
// ?? cung cấp giá trị mặc định nếu kết quả là null hoặc undefined
console.log(guest.address?.city ?? "Chưa có địa chỉ");
// 9. Promise và async/await

// Mô phỏng việc tải danh sách xe
const fakeFetchCars = (): Promise<string[]> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(["Mercedes-Benz C-Class", "BMW 3 Series"]), 500)
  );

async function main() {
  console.log("Đang tải danh sách xe...");

  const names = await fakeFetchCars();

  console.log("Đã tải:", names);
}

main();