import type { Car } from "../types";
import CarCard from "./CarCard";
type Props = { product: Car; onAdd?: (car: Car) => void; onContact?: (carName: string) => void };
export default function ProductCard({ product, onAdd, onContact = () => {} }: Props) {
  return <CarCard car={product} onAdd={onAdd} onContact={onContact} />;
}
