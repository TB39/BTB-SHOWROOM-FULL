import ProductCard from "./ProductCard";
import type { Car } from "../types";
type Props = { title: string; items: Car[]; onAdd?: (car: Car) => void; onContact?: (carName: string) => void };
export default function ProductList({ title, items, onAdd, onContact }: Props) {
  return <section className="product-list-section">{title && <h2 className="section-title">{title}</h2>}<div className="car-grid">{items.map((car) => <ProductCard key={car.id} product={car} onAdd={onAdd} onContact={onContact} />)}</div></section>;
}
