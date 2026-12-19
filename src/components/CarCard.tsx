import { Link } from "react-router";
import type { Car } from "../types";
import { formatPrice } from "../utils/format";
import { carPrices } from "../data/carPrices";

type CarCardProps = { car: Car; onContact: (carName: string) => void; onAdd?: (car: Car) => void };
export default function CarCard({ car, onContact, onAdd }: CarCardProps) {
  const info = carPrices[car.id];
  const priceValue = car.priceType
    ? car.priceType === "CONTACT" ? undefined : car.price ?? undefined
    : car.price ?? info?.newPriceMin ?? info?.usedAverage ?? info?.usedRangeMin;
  const priceType = car.priceType ?? (info?.newPriceMin ? "NEW" : info?.usedAverage || info?.usedRangeMin ? "USED" : "CONTACT");
  const priceLabel = priceType === "NEW" ? "GIÁ XE MỚI THAM KHẢO" : priceType === "USED" ? "GIÁ XE CŨ THAM KHẢO" : "GIÁ THAM KHẢO";
  return (
    <article className="car-card">
      <Link to={`/cars/${car.id}`} className="car-image car-image-link" aria-label={`Xem chi tiết ${car.brand} ${car.name}`}>
        <img src={car.image} alt={`${car.brand} ${car.name}`} loading="lazy" onError={(event) => { event.currentTarget.style.opacity = "0.25"; }} />
        <span className="car-type">{car.category}</span>
        {typeof car.stock === "number" && <span className={`stock-tag ${car.stock > 0 ? "in-stock" : "out-stock"}`}>{car.stock > 0 ? `Còn ${car.stock} (demo)` : "Hết hàng (demo)"}</span>}
      </Link>
      <div className="car-details">
        <span className="car-brand">{car.brand}</span><h3>{car.name}</h3><p>{car.description}</p>
        <div className="car-price-single"><span className="car-price-single-label">{priceLabel}</span>
          <strong className="car-price-single-value">{priceValue ? `Từ ${formatPrice(Number(priceValue))}` : "Liên hệ báo giá"}</strong>
          {(info?.newSourceUrl || info?.usedSourceUrl) && <a className="car-price-single-source" href={priceType === "NEW" ? info?.newSourceUrl : info?.usedSourceUrl} target="_blank" rel="noreferrer">{priceType === "NEW" ? info?.newSourceLabel : info?.usedSourceLabel} ↗</a>}
        </div>
        <div className="car-card-bottom car-card-actions">
          {onAdd && <button className="card-add-button" onClick={() => onAdd(car)} disabled={car.stock === 0}>+ Thêm vào giỏ</button>}
          <button className="card-button" onClick={() => onContact(`${car.brand} ${car.name}`)}>Tư vấn xe ↗</button>
        </div>
        <Link className="source-link" to={`/cars/${car.id}`}>Xem chi tiết mẫu xe ↗</Link>
      </div>
    </article>
  );
}
