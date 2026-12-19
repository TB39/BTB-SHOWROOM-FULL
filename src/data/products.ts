import { cars } from "./cars";
import type { Car } from "../types";
export type Product = Car;
// Giữ tên export products để phục vụ bài thực hành Lab 1, dữ liệu thống nhất với showroom.
export const products: Product[] = cars;
