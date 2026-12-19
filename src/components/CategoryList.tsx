import type { Car } from "../types";
import { Link } from "react-router";
export default function CategoryList({ products }: { products: Car[] }) {
  const categories = [...new Set(products.map((product) => product.category))];
  return <section className="container section"><h2 className="section-title">Danh mục mẫu xe</h2><div className="category-list">{categories.map((category) => <Link className="category-chip" key={category} to={`/category?name=${encodeURIComponent(category)}`}>{category}</Link>)}</div></section>;
}
