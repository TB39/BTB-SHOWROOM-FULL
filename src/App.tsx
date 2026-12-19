import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate,
  useOutletContext, useSearchParams, useParams,
} from "react-router";
import Header from "./components/Header";
import Hero from "./components/Hero";
import FilterBar from "./components/FilterBar";
import CarGrid from "./components/CarGrid";
import ContactModal from "./components/ContactModal";
import CartPanel from "./components/CartPanel";
import Footer from "./components/Footer";
import CategoryList from "./components/CategoryList";
import Banner from "./components/Banner";
import ProductList from "./components/ProductList";
import { cars } from "./data/cars";
import { carPrices } from "./data/carPrices";
import type { Car, OrderStatus, OrderSummary } from "./types";
import { filterCars, getCarCategories, getLowStockCars, searchByPriceRange, type SortOrder } from "./utils/car";
import { formatPrice } from "./utils/format";
import { getCarReferencePrice, useCart } from "./context/CartContext";
import { useAuth } from "./context/AuthContext";
import { authApi, getApiErrorMessage, ordersApi, productsApi } from "./services/api";
import type { ProductQuery } from "./services/api";
import "./App.css";

type LayoutContext = { openContact: (carName?: string) => void };
const categories = ["Tất cả", "Sedan", "SUV / Crossover", "SUV 7 chỗ", "MPV 7 chỗ", "Bán tải"];
const brands = ["Tất cả thương hiệu", ...new Set(cars.map((car) => car.brand))];
const demoCars: Car[] = cars.map((car) => {
  const price = carPrices[car.id];
  const referencePrice = price?.newPriceMin ?? price?.usedAverage ?? price?.usedRangeMin ?? null;
  const priceType = price?.newPriceMin ? "NEW" : price?.usedAverage || price?.usedRangeMin ? "USED" : "CONTACT";
  // Tồn kho chỉ là số liệu mô phỏng để thực hành lọc và transaction; không phải tồn kho showroom.
  const stock = car.id % 11 === 0 ? 0 : car.id % 6 === 0 ? 2 : car.id % 4 === 0 ? 5 : 10;
  return { ...car, price: referencePrice, priceType, stock };
});

function useLayoutContext() { return useOutletContext<LayoutContext>(); }

function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { count, items, update, remove, clear } = useCart();
  const [showCart, setShowCart] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCar, setSelectedCar] = useState("Chưa chọn mẫu xe");
  const search = new URLSearchParams(location.search).get("search") ?? "";
  const openContact = (carName = "Chưa chọn mẫu xe") => { setSelectedCar(carName); setModalOpen(true); };
  const onSearchChange = (value: string) => navigate(value.trim() ? `/cars?search=${encodeURIComponent(value)}` : "/cars");
  return <>
    <Header search={search} onSearchChange={onSearchChange} onContactClick={() => openContact()} cartCount={count} onCartClick={() => setShowCart(true)} />
    <Outlet context={{ openContact } satisfies LayoutContext} />
    <Footer />
    {showCart && <CartPanel items={items} onChangeQuantity={update} onRemove={remove} onClear={clear} onViewCart={() => { setShowCart(false); navigate("/cart"); }} onClose={() => setShowCart(false)} />}
    <ContactModal open={modalOpen} carName={selectedCar} onClose={() => setModalOpen(false)} />
  </>;
}

function HomePage() {
  const navigate = useNavigate();
  const { openContact } = useLayoutContext();
  const { add } = useCart();
  const [featuredCars, setFeaturedCars] = useState<Car[]>(demoCars.slice(0, 6));
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredFallback, setFeaturedFallback] = useState(false);
  useEffect(() => {
    let active = true;
    productsApi.list({ page: 1, pageSize: 6 })
      .then((result) => { if (active) setFeaturedCars(result.items); })
      .catch(() => { if (active) setFeaturedFallback(true); })
      .finally(() => { if (active) setFeaturedLoading(false); });
    return () => { active = false; };
  }, []);
  const brandNames = [...new Set(demoCars.map((car) => car.brand))];
  const homeCategories = getCarCategories(demoCars);
  return <main>
    <Hero onExplore={() => navigate("/cars")} onContact={() => openContact()} />
    <div className="container"><Banner /></div>
    <section className="stats-strip"><div className="container stats-inner">
      <div><strong>{cars.length}</strong><span>MẪU XE THAM KHẢO</span></div>
      <div><strong>{brandNames.length}</strong><span>THƯƠNG HIỆU</span></div>
      <div><strong>{homeCategories.length.toString().padStart(2, "0")}</strong><span>NHÓM KIỂU DÁNG</span></div>
      <p>Khám phá các dòng xe phù hợp với nhu cầu cá nhân và gia đình.</p>
    </div></section>
    <section className="home-section container"><div className="home-section-heading"><div><span className="section-kicker">BTB AUTO COLLECTION</span><h2>Khám phá <em>mẫu xe</em></h2><p>Một số mẫu xe đang có trong bộ sưu tập BTB SHOWROOM.</p></div><Link to="/cars" className="home-view-all">Xem tất cả mẫu xe ↗</Link></div>
      {featuredLoading && <p className="inline-loading">Đang tải mẫu xe từ hệ thống...</p>}
      {featuredFallback && <p className="api-status-note">Chưa kết nối được API; website đang hiển thị dữ liệu mẫu để bạn vẫn xem được giao diện.</p>}
      <ProductList title="" items={featuredCars} onContact={openContact} onAdd={add} />
      <div className="home-centered-action"><button className="btn btn-blue" onClick={() => navigate("/cars")}>Khám phá toàn bộ mẫu xe ↗</button></div>
    </section>
    <section className="home-brands"><div className="container"><div className="home-section-heading"><div><span className="section-kicker">OUR BRANDS</span><h2>Thương hiệu <em>xe</em></h2><p>Những thương hiệu đang được giới thiệu trên website.</p></div></div>
      <div className="home-brand-grid">{brandNames.map((brand) => <button key={brand} className="home-brand-item" onClick={() => navigate(`/cars?brand=${encodeURIComponent(brand)}`)}>{brand}<span>↗</span></button>)}</div>
    </div></section>
    <section className="home-section container"><div className="home-section-heading"><div><span className="section-kicker">FIND YOUR STYLE</span><h2>Chọn dòng xe <em>phù hợp</em></h2><p>Tìm hiểu các kiểu dáng xe theo nhu cầu sử dụng.</p></div></div>
      <div className="home-category-grid">{homeCategories.map((category, index) => <button key={category} className="home-category-card" onClick={() => navigate(`/category?name=${encodeURIComponent(category)}`)}><span className="home-category-number">0{index + 1}</span><strong>{category}</strong><span className="home-category-arrow">↗</span></button>)}</div>
    </section>
    <section className="home-benefits"><div className="container"><div className="home-section-heading"><div><span className="section-kicker">WHY BTB SHOWROOM</span><h2>Trải nghiệm <em>thuận tiện</em></h2><p>Hỗ trợ khách hàng tìm hiểu và lựa chọn mẫu xe.</p></div></div>
      <div className="home-benefit-grid"><article><span>01</span><h3>Đa dạng lựa chọn</h3><p>Tra cứu nhiều mẫu xe đến từ các thương hiệu khác nhau.</p></article><article><span>02</span><h3>Thông tin tham khảo</h3><p>Tìm hiểu hình ảnh, mô tả và giá tham khảo của các dòng xe.</p></article><article><span>03</span><h3>Hỗ trợ tư vấn</h3><p>Gửi yêu cầu tư vấn trực tiếp cho mẫu xe bạn quan tâm.</p></article></div>
    </div></section>
    <section className="contact-band container"><div><span>BTB SHOWROOM</span><h2>Bạn đang tìm chiếc xe nào?</h2><p>Để lại thông tin để bắt đầu trao đổi về mẫu xe phù hợp.</p></div><button className="btn btn-blue" onClick={() => openContact()}>Nhận tư vấn <span>↗</span></button></section>
    <CategoryList products={demoCars} />
  </main>;
}

function CarsPage() {
  const { openContact } = useLayoutContext();
  const { add } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const [activeCategory, setActiveCategory] = useState(() => {
    const value = searchParams.get("category") ?? "Tất cả";
    return categories.includes(value) ? value : "Tất cả";
  });
  const [activeBrand, setActiveBrand] = useState(() => {
    const brand = searchParams.get("brand");
    return brand && brands.includes(brand) ? brand : "Tất cả thương hiệu";
  });
  const [sort, setSort] = useState<SortOrder | "">(() => {
    const value = searchParams.get("sort");
    return value === "asc" || value === "desc" ? value : "";
  });
  const [onlyInStock, setOnlyInStock] = useState(() => searchParams.get("inStock") === "true");
  const [minPrice, setMinPrice] = useState(() => searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(() => searchParams.get("maxPrice") ?? "");
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get("page")) || 1));
  const [pageCars, setPageCars] = useState<Car[]>(demoCars.slice(0, 10));
  const [total, setTotal] = useState(demoCars.length);
  const [loading, setLoading] = useState(false);
  const [apiMode, setApiMode] = useState(false);
  const pageSize = 10;

  const filterKey = [search, activeCategory, activeBrand, sort, onlyInStock, minPrice, maxPrice].join("|");
  const previousFilterKey = useRef(filterKey);
  useEffect(() => {
    if (previousFilterKey.current !== filterKey) {
      previousFilterKey.current = filterKey;
      setPage(1);
    }
  }, [filterKey]);
  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (search) nextParams.set("search", search);
    if (activeCategory !== "Tất cả") nextParams.set("category", activeCategory);
    if (activeBrand !== "Tất cả thương hiệu") nextParams.set("brand", activeBrand);
    if (sort) nextParams.set("sort", sort);
    if (onlyInStock) nextParams.set("inStock", "true");
    if (minPrice) nextParams.set("minPrice", minPrice);
    if (maxPrice) nextParams.set("maxPrice", maxPrice);
    if (page > 1) nextParams.set("page", String(page));
    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [search, activeCategory, activeBrand, sort, onlyInStock, minPrice, maxPrice, page, searchParams, setSearchParams]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      const query: ProductQuery = {
        search,
        category: activeCategory === "Tất cả" ? undefined : activeCategory,
        brand: activeBrand === "Tất cả thương hiệu" ? undefined : activeBrand,
        sort,
        inStock: onlyInStock || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        page,
        pageSize,
      };
      try {
        const result = await productsApi.list(query);
        if (!active) return;
        setPageCars(result.items);
        setTotal(result.pagination.total);
        setApiMode(true);
      } catch {
        if (!active) return;
        let filtered = filterCars(demoCars, { keyword: search, category: activeCategory === "Tất cả" ? undefined : activeCategory, brand: activeBrand === "Tất cả thương hiệu" ? undefined : activeBrand });
        if (onlyInStock) filtered = filtered.filter((car) => (car.stock ?? 0) > 0);
        if (minPrice || maxPrice) filtered = searchByPriceRange(filtered, minPrice ? Number(minPrice) : 0, maxPrice ? Number(maxPrice) : Number.MAX_SAFE_INTEGER);
        if (sort) filtered = [...filtered].sort((a, b) => {
          const aPrice = getCarReferencePrice(a); const bPrice = getCarReferencePrice(b);
          if (aPrice === undefined && bPrice === undefined) return a.name.localeCompare(b.name, "vi");
          if (aPrice === undefined) return 1; if (bPrice === undefined) return -1;
          return sort === "asc" ? aPrice - bPrice : bPrice - aPrice;
        });
        setTotal(filtered.length);
        setPageCars(filtered.slice((page - 1) * pageSize, page * pageSize));
        setApiMode(false);
      } finally { if (active) setLoading(false); }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, activeCategory, activeBrand, sort, onlyInStock, minPrice, maxPrice, page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const resetFilters = () => { setActiveCategory("Tất cả"); setActiveBrand("Tất cả thương hiệu"); setSort(""); setOnlyInStock(false); setMinPrice(""); setMaxPrice(""); setPage(1); };
  const lowStock = useMemo(() => getLowStockCars(demoCars, 5), []);
  return <main><section className="inventory container">
    <div className="section-head"><div><span className="section-kicker">BTB AUTO COLLECTION</span><h2>Danh sách <em>mẫu xe</em></h2><p>Khám phá các dòng xe từ nhiều thương hiệu nổi tiếng.</p></div><div className="inventory-total"><strong>{total.toString().padStart(2, "0")}</strong><span>MẪU XE ĐANG HIỂN THỊ</span></div></div>
    <FilterBar categories={categories} brands={brands} activeCategory={activeCategory} activeBrand={activeBrand} sort={sort} onlyInStock={onlyInStock} onCategoryChange={setActiveCategory} onBrandChange={setActiveBrand} onSortChange={setSort} onOnlyInStockChange={setOnlyInStock} />
    <div className="price-range-filter"><label>Giá từ (VNĐ)<input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="0" /></label><label>Đến (VNĐ)<input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Không giới hạn" /></label></div>
    <div className="result-row"><span>Đang hiển thị <strong>{pageCars.length}</strong> / {total} mẫu xe · Trang {page}/{totalPages}</span><button onClick={resetFilters}>Xóa bộ lọc ×</button></div>
    {loading && <p className="inline-loading">Đang tải danh sách xe...</p>}
    <CarGrid cars={pageCars} onContact={openContact} onAdd={add} />
    {totalPages > 1 && <nav className="pagination" aria-label="Phân trang"><button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>← Trước</button>{Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => <button key={number} className={number === page ? "active" : ""} onClick={() => setPage(number)}>{number}</button>)}<button disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Sau →</button></nav>}
    <p className="image-disclaimer"><strong>Lưu ý:</strong> Giá là dữ liệu tham khảo, có thể là giá xe mới hoặc số liệu xe đã qua sử dụng tùy mẫu. Số lượng tồn kho hiển thị là dữ liệu mô phỏng cho bài thực hành, không phản ánh xe thực tế.</p>
    {!apiMode && <p className="api-status-note">Đang dùng dữ liệu mẫu trên giao diện. Bật Backend + MySQL để sử dụng API và quản lý dữ liệu thật trong cơ sở dữ liệu.</p>}
    <details className="low-stock-details"><summary>Lab 2 – Xem danh sách mẫu có tồn kho thấp (≤ 5)</summary><p>{lowStock.map((car) => `${car.brand} ${car.name} (${car.stock})`).join(" · ")}</p></details>
  </section></main>;
}

function CategoryPage() {
  const [params] = useSearchParams();
  const category = params.get("name") ?? "";
  const { openContact } = useLayoutContext();
  const { add } = useCart();
  const filtered = filterCars(demoCars, { category });
  return <main className="container simple-page"><span className="section-kicker">BTB CATEGORIES</span><h1>Danh mục <em>{category || "mẫu xe"}</em></h1><p>Danh sách các mẫu xe thuộc danh mục được chọn.</p><CarGrid cars={filtered} onContact={openContact} onAdd={add} /><Link to="/categories">← Xem tất cả danh mục</Link></main>;
}

function CategoriesPage() {
  const navigate = useNavigate();
  const groups = getCarCategories(demoCars).map((category) => ({ category, count: demoCars.filter((car) => car.category === category).length }));
  return <main className="container simple-page"><span className="section-kicker">BTB AUTO COLLECTION</span><h1>Danh mục <em>mẫu xe</em></h1><div className="home-category-grid">{groups.map((item, index) => <button key={item.category} className="home-category-card" onClick={() => navigate(`/category?name=${encodeURIComponent(item.category)}`)}><span className="home-category-number">0{index + 1}</span><strong>{item.category}</strong><span>{item.count} mẫu xe</span></button>)}</div></main>;
}

function CarDetailPage() {
  const { id } = useParams();
  const initialCar = demoCars.find((item) => String(item.id) === id) ?? null;
  const [car, setCar] = useState<Car | null>(initialCar);
  const [loading, setLoading] = useState(false);
  const { openContact } = useLayoutContext();
  const { add } = useCart();
  useEffect(() => {
    let active = true;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) { setCar(null); return; }
    setLoading(true);
    productsApi.get(productId).then((value) => { if (active) setCar(value); })
      .catch(() => { if (active) setCar(demoCars.find((item) => item.id === productId) ?? null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);
  if (loading && !car) return <main className="container simple-page"><p>Đang tải thông tin mẫu xe...</p></main>;
  if (!car) return <main className="container simple-page"><h2>Không tìm thấy mẫu xe</h2><Link to="/cars">Quay lại danh sách xe</Link></main>;
  const related = demoCars.filter((item) => item.category === car.category && item.id !== car.id).slice(0, 3);
  const info = carPrices[car.id];
  return <main className="container car-detail-page"><div className="section-head"><div><span className="section-kicker">{car.brand}</span><h2>Chi tiết <em>{car.name}</em></h2><p>{car.category}</p></div></div>
    <div className="car-detail-content"><img src={car.image} alt={`${car.brand} ${car.name}`} /><div className="car-detail-info"><span className="section-kicker">{car.brand}</span><h2>{car.name}</h2><p>{car.description}</p><div className="detail-meta"><span>{car.label}</span><span>{car.stock ? `Tồn kho demo: ${car.stock}` : "Hết hàng demo"}</span></div><strong className="detail-price">{getCarReferencePrice(car) ? `Từ ${formatPrice(getCarReferencePrice(car)!)}` : "Liên hệ báo giá"}</strong><small>{car.priceType === "USED" ? "Số liệu tham khảo từ thị trường xe đã qua sử dụng." : car.priceType === "CONTACT" ? "Mẫu xe chưa có dữ liệu giá xác minh; vui lòng liên hệ tư vấn." : "Giá xe mới tham khảo; cần xác minh phiên bản và giá bán thực tế."}</small>
      <button className="card-add-button" onClick={() => add(car)} disabled={car.stock === 0}>+ Thêm vào giỏ quan tâm</button><button className="btn btn-blue" onClick={() => openContact(`${car.brand} ${car.name}`)}>Tư vấn mẫu xe này ↗</button><p><a href={info?.newSourceUrl || info?.usedSourceUrl || car.sourceUrl} target="_blank" rel="noreferrer">Xem nguồn tham khảo giá ↗</a></p><p><a href={car.sourceUrl} target="_blank" rel="noreferrer">Nguồn hình ảnh / thông tin xe ↗</a></p>
    </div></div>
    <section className="related-cars"><h2>Mẫu xe tương tự</h2><CarGrid cars={related} onContact={openContact} onAdd={add} /></section><Link to="/cars">← Quay lại danh sách xe</Link>
  </main>;
}

function AboutPage() { return <main className="container simple-page"><span className="section-kicker">ABOUT BTB SHOWROOM</span><h1>Giới thiệu <em>BTB SHOWROOM</em></h1><p>BTB SHOWROOM là website giới thiệu và tham khảo các dòng xe ô tô từ nhiều thương hiệu trên thị trường.</p><p>Website cung cấp danh mục xe, hình ảnh tham khảo, thông tin các dòng xe và giá tham khảo để khách hàng thuận tiện tìm hiểu.</p><p>Khách hàng có thể tìm kiếm, lọc theo thương hiệu, kiểu dáng và gửi yêu cầu tư vấn về mẫu xe quan tâm.</p><Link className="btn btn-blue" to="/cars">Khám phá các mẫu xe ↗</Link></main>; }
function ContactPage() { const { openContact } = useLayoutContext(); return <main className="container simple-page"><span className="section-kicker">CONTACT BTB SHOWROOM</span><h1>Liên hệ <em>tư vấn</em></h1><p>Bạn đang quan tâm đến mẫu xe nào? Hãy gửi yêu cầu để bắt đầu trao đổi với BTB SHOWROOM.</p><button className="btn btn-blue" onClick={() => openContact()}>Mở biểu mẫu tư vấn ↗</button></main>; }
function NotFoundPage() { return <main className="container simple-page"><h1>404 – Không tìm thấy trang</h1><p>Đường dẫn bạn truy cập không tồn tại.</p><Link className="btn btn-blue" to="/">Quay về trang chủ</Link></main>; }

function CartPage() {
  const { items, total, update, remove, clear } = useCart();
  return <main className="container app-page"><span className="section-kicker">YOUR SELECTION</span><h1>Giỏ xe <em>quan tâm</em></h1>
    {items.length === 0 ? <div className="empty-state"><span>🚗</span><h3>Chưa có mẫu xe nào</h3><p>Hãy thêm mẫu xe bạn quan tâm từ danh sách.</p><Link className="btn btn-blue" to="/cars">Tiếp tục xem xe</Link></div> : <>
      <div className="cart-table">{items.map(({ product, quantity }) => <article className="cart-row" key={product.id}><img src={product.image} alt={product.name} /><div className="cart-row-info"><span>{product.brand}</span><strong>{product.name}</strong><small>{product.category}</small><b>{getCarReferencePrice(product) ? formatPrice(getCarReferencePrice(product)!) : "Liên hệ"}</b></div><div className="cart-quantity"><button onClick={() => update(product.id, quantity - 1)} aria-label="Giảm">−</button><span>{quantity}</span><button onClick={() => update(product.id, quantity + 1)} aria-label="Tăng" disabled={typeof product.stock === "number" && quantity >= product.stock}>+</button></div><button className="cart-remove" onClick={() => remove(product.id)}>Xóa</button></article>)}</div>
      <div className="cart-summary"><button className="text-button" onClick={clear}>Xóa toàn bộ giỏ hàng</button><div><span>Tổng giá tham khảo tạm tính</span><strong>{formatPrice(total)}</strong></div><small>Đây là tổng tham khảo, không phải báo giá giao dịch hoặc cam kết mua bán.</small><Link className="btn btn-blue" to="/checkout">Tiếp tục đặt yêu cầu ↗</Link></div>
    </>}
    <Link to="/cars">← Tiếp tục xem xe</Link>
  </main>;
}

function CheckoutPage() {
  const { items, total, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submit = async () => {
    if (!user) { navigate("/login?next=/checkout"); return; }
    if (!items.length) { setError("Giỏ quan tâm đang trống."); return; }
    setSubmitting(true); setError("");
    try {
      const result = await ordersApi.create(items.map((item) => ({ productId: item.product.id, quantity: item.quantity })));
      clear(); navigate(`/order-success/${result.orderId}`);
    } catch (err) { setError(getApiErrorMessage(err, "Không thể tạo đơn yêu cầu.")); }
    finally { setSubmitting(false); }
  };
  return <main className="container app-page"><span className="section-kicker">REQUEST CHECKOUT</span><h1>Xác nhận <em>yêu cầu</em></h1>
    {!user && <p>Bạn cần <Link to="/login?next=/checkout">đăng nhập</Link> để gửi yêu cầu và xem lịch sử đơn.</p>}
    {items.length === 0 ? <div className="empty-state"><h3>Giỏ xe đang trống</h3><Link to="/cars">Chọn mẫu xe</Link></div> : <div className="checkout-card"><h2>Thông tin yêu cầu</h2>{items.map(({ product, quantity }) => <div className="checkout-item" key={product.id}><span>{product.brand} {product.name} × {quantity}</span><strong>{getCarReferencePrice(product) ? formatPrice(getCarReferencePrice(product)! * quantity) : "Liên hệ"}</strong></div>)}<div className="checkout-total"><span>Tổng tham khảo</span><strong>{formatPrice(total)}</strong></div><p className="form-note">Đơn hàng chỉ dùng để minh họa quy trình đặt hàng của Lab 5–8. Giá do máy chủ lấy từ Database; tồn kho là dữ liệu demo.</p>{error && <p className="form-error">{error}</p>}<button className="btn btn-blue" onClick={submit} disabled={submitting || !user}>{submitting ? "Đang gửi..." : "Gửi yêu cầu đặt xe"}</button></div>}
  </main>;
}

function OrderSuccessPage() { const { id } = useParams(); return <main className="container simple-page"><span className="section-kicker">REQUEST SUCCESSFUL</span><h1>Đã tạo yêu cầu <em>#{id}</em></h1><p>Yêu cầu đã được ghi vào hệ thống demo. Bạn có thể xem trạng thái tại mục đơn hàng của tôi.</p><Link className="btn btn-blue" to="/account">Xem đơn hàng ↗</Link></main>; }

function LoginPage() {
  const { login } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const requestedNext = new URLSearchParams(location.search).get("next") || "/account";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/account";
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(""); try { await login(email, password); navigate(next); } catch (err) { setError(getApiErrorMessage(err, "Đăng nhập thất bại.")); } finally { setBusy(false); } };
  return <main className="container auth-page"><form className="auth-card" onSubmit={submit}><span className="section-kicker">BTB ACCOUNT</span><h1>Đăng <em>nhập</em></h1><label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label><label>Mật khẩu<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>{error && <p className="form-error">{error}</p>}<button className="btn btn-blue" disabled={busy}>{busy ? "Đang đăng nhập..." : "Đăng nhập"}</button><p>Chưa có tài khoản? <Link to="/register">Đăng ký</Link></p></form></main>;
}

function RegisterPage() {
  const { register } = useAuth(); const navigate = useNavigate();
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(""); try { await register(name, email, password); navigate("/account"); } catch (err) { setError(getApiErrorMessage(err, "Đăng ký thất bại.")); } finally { setBusy(false); } };
  return <main className="container auth-page"><form className="auth-card" onSubmit={submit}><span className="section-kicker">CREATE ACCOUNT</span><h1>Đăng <em>ký</em></h1><label>Họ và tên<input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></label><label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><label>Mật khẩu<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></label>{error && <p className="form-error">{error}</p>}<button className="btn btn-blue" disabled={busy}>{busy ? "Đang tạo tài khoản..." : "Tạo tài khoản"}</button><p>Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p></form></main>;
}

function ProtectedRoute({ admin = false }: { admin?: boolean }) {
  const { user, loading } = useAuth(); const location = useLocation();
  if (loading) return <main className="container app-page"><p>Đang kiểm tra đăng nhập...</p></main>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (admin && user.role !== "ADMIN") return <Navigate to="/" replace />;
  return <Outlet />;
}

function MyOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState(""); const [newPassword, setNewPassword] = useState(""); const [passwordMessage, setPasswordMessage] = useState("");
  const load = () => ordersApi.mine().then(setOrders).catch((err) => setError(getApiErrorMessage(err, "Không tải được lịch sử đơn hàng."))).finally(() => setLoading(false));
  useEffect(() => { void load(); }, []);
  const cancel = async (id: number) => { try { await ordersApi.cancel(id); await load(); } catch (err) { setError(getApiErrorMessage(err, "Không thể hủy đơn.")); } };
  const changePassword = async (event: FormEvent) => { event.preventDefault(); setError(""); setPasswordMessage(""); try { await authApi.changePassword({ currentPassword, newPassword }); setCurrentPassword(""); setNewPassword(""); setPasswordMessage("Đổi mật khẩu thành công."); } catch (err) { setError(getApiErrorMessage(err, "Không đổi được mật khẩu.")); } };
  return <main className="container app-page"><span className="section-kicker">CUSTOMER ACCOUNT</span><h1>Tài khoản <em>của tôi</em></h1>
    <section className="account-profile-card"><div><small>HỌ VÀ TÊN</small><strong>{user?.name ?? "Khách hàng"}</strong></div><div><small>EMAIL</small><strong>{user?.email ?? "—"}</strong></div><div><small>VAI TRÒ</small><strong>{user?.role === "ADMIN" ? "Quản trị viên" : "Khách hàng"}</strong></div></section>
    <h2 className="account-section-title">Lịch sử đơn hàng</h2>{error && <p className="form-error">{error}</p>}{passwordMessage && <p className="form-success">{passwordMessage}</p>}{loading ? <p>Đang tải...</p> : orders.length === 0 ? <div className="empty-state"><h3>Bạn chưa có đơn hàng</h3><Link to="/cars">Khám phá mẫu xe</Link></div> : <div className="orders-list">{orders.map((order) => <article className="order-card" key={order.id}><div className="order-card-head"><strong>Đơn #{order.id}</strong><span className={`status-pill status-${order.status.toLowerCase()}`}>{order.status}</span></div><small>{new Date(order.createdAt).toLocaleString("vi-VN")}</small>{order.items.map((item, index) => <p key={`${order.id}-${index}`}>{item.productName} × {item.quantity} — {formatPrice(item.unitPrice * item.quantity)}</p>)}<div className="order-card-total"><strong>{formatPrice(order.totalAmount)}</strong>{order.status === "PENDING" && <button className="text-button danger" onClick={() => cancel(order.id)}>Hủy yêu cầu</button>}</div></article>)}</div>}
    <form className="password-change-form" onSubmit={changePassword}><h2>Đổi mật khẩu</h2><label>Mật khẩu hiện tại<input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required /></label><label>Mật khẩu mới (ít nhất 8 ký tự)<input type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required /></label><button className="btn btn-blue">Cập nhật mật khẩu</button></form>
  </main>;
}

function AdminPage() {
  const [products, setProducts] = useState<Car[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"vehicles" | "orders">("vehicles");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const emptyForm = {
    brand: "Toyota", name: "", category: "Sedan", image: "", label: "Mẫu xe",
    description: "", sourceUrl: "", price: "", priceType: "NEW" as "NEW" | "USED" | "CONTACT", stock: "5",
  };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      // API giới hạn pageSize tối đa 50; showroom hiện có 39 mẫu xe.
      const [productResult, orderResult] = await Promise.all([
        productsApi.list({ page: 1, pageSize: 50 }),
        ordersApi.all(),
      ]);
      setProducts(productResult.items);
      setOrders(orderResult);
    } catch (err) {
      setError(getApiErrorMessage(err, "Không tải được dữ liệu quản trị. Hãy kiểm tra API và quyền Admin."));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const updateField = (key: keyof typeof emptyForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value } as typeof current));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const submitProduct = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    const selectedPriceType = form.price && form.priceType !== "CONTACT" ? form.priceType : "CONTACT";
    const payload: Partial<Car> = {
      brand: form.brand.trim(), name: form.name.trim(), category: form.category,
      image: form.image.trim(), label: form.label.trim() || "Mẫu xe",
      description: form.description.trim(), sourceUrl: form.sourceUrl.trim(),
      price: selectedPriceType === "CONTACT" ? null : Number(form.price),
      priceType: selectedPriceType, stock: Number(form.stock),
    };
    try {
      if (editingId) {
        await productsApi.update(editingId, payload);
        setMessage("Đã cập nhật thông tin mẫu xe.");
      } else {
        await productsApi.create(payload);
        setMessage("Đã thêm mẫu xe mới vào hệ thống.");
      }
      resetForm();
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, "Không lưu được mẫu xe."));
    } finally {
      setSaving(false);
    }
  };

  const edit = (car: Car) => {
    setEditingId(car.id);
    setForm({
      brand: car.brand, name: car.name, category: car.category, image: car.image,
      label: car.label, description: car.description, sourceUrl: car.sourceUrl,
      price: car.price ? String(car.price) : "", priceType: car.priceType ?? "NEW",
      stock: String(car.stock ?? 0),
    });
    setActiveTab("vehicles");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id: number) => {
    if (!window.confirm("Bạn có chắc muốn ẩn mẫu xe này khỏi showroom?")) return;
    setError("");
    setMessage("");
    try {
      await productsApi.remove(id);
      setMessage("Đã ẩn mẫu xe khỏi danh sách hiển thị.");
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, "Không xóa được mẫu xe."));
    }
  };

  const changeStatus = async (id: number, status: OrderStatus) => {
    setError("");
    try {
      await ordersApi.updateStatus(id, status);
      setMessage(`Đã cập nhật trạng thái đơn hàng #${id}.`);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, "Không cập nhật được trạng thái đơn."));
    }
  };

  const filteredProducts = products.filter((car) =>
    `${car.brand} ${car.name} ${car.category}`.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );
  const pendingOrders = orders.filter((order) => order.status === "PENDING").length;
  const lowStockProducts = products.filter((car) => (car.stock ?? 0) <= 3).length;
  const moneyLabel = (car: Car) => car.price ? formatPrice(car.price) : "Liên hệ";
  const statusLabel = (status: OrderStatus) => ({
    PENDING: "Chờ xử lý", CONFIRMED: "Đã xác nhận", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy",
  })[status];

  return (
    <main className="admin-workspace">
      <div className="admin-shell">
        <section className="admin-welcome">
          <div className="admin-welcome-copy">
            <div className="admin-breadcrumb"><span>BTB SHOWROOM</span><i>/</i><strong>TRUNG TÂM QUẢN TRỊ</strong></div>
            <span className="admin-eyebrow"><i /> ADMINISTRATOR WORKSPACE</span>
            <h1>Quản trị <em>showroom</em></h1>
            <p>Quản lý bộ sưu tập xe và theo dõi yêu cầu đặt xe tại một nơi.</p>
          </div>
          <div className="admin-welcome-side">
            <div className="admin-crest">BTB</div>
            <div><strong>BTB SHOWROOM</strong><span>MANAGEMENT SYSTEM</span></div>
            <button type="button" className="admin-refresh" onClick={() => void load()} disabled={loading}>
              <span className={loading ? "admin-spin" : ""}>↻</span> Làm mới dữ liệu
            </button>
          </div>
        </section>

        <section className="admin-stat-grid" aria-label="Tổng quan quản trị">
          <article className="admin-stat-card"><span className="admin-stat-icon">◫</span><div><small>TỔNG MẪU XE</small><strong>{products.length}</strong><span>Đang quản lý</span></div></article>
          <article className="admin-stat-card"><span className="admin-stat-icon blue">▤</span><div><small>TỔNG ĐƠN HÀNG</small><strong>{orders.length}</strong><span>Yêu cầu đã ghi nhận</span></div></article>
          <article className="admin-stat-card"><span className="admin-stat-icon amber">◷</span><div><small>CHỜ XỬ LÝ</small><strong>{pendingOrders}</strong><span>Đơn cần được xem</span></div></article>
          <article className="admin-stat-card"><span className="admin-stat-icon rose">!</span><div><small>TỒN KHO THẤP</small><strong>{lowStockProducts}</strong><span>Mẫu xe demo còn ít</span></div></article>
        </section>

        {(error || message) && <div className={`admin-notice ${error ? "is-error" : "is-success"}`} role="status"><span>{error ? "!" : "✓"}</span><p>{error || message}</p><button type="button" onClick={() => { setError(""); setMessage(""); }} aria-label="Đóng thông báo">×</button></div>}

        <div className="admin-tabs-row">
          <div className="admin-tabs" role="tablist" aria-label="Khu vực quản trị">
            <button type="button" role="tab" aria-selected={activeTab === "vehicles"} className={activeTab === "vehicles" ? "active" : ""} onClick={() => setActiveTab("vehicles")}><span>▦</span> Quản lý mẫu xe <b>{products.length}</b></button>
            <button type="button" role="tab" aria-selected={activeTab === "orders"} className={activeTab === "orders" ? "active" : ""} onClick={() => setActiveTab("orders")}><span>▤</span> Quản lý đơn hàng <b>{orders.length}</b></button>
          </div>
          <span className="admin-live"><i /> DỮ LIỆU TỪ MYSQL</span>
        </div>

        {activeTab === "vehicles" ? (
          <div className="admin-content-grid">
            <section className="admin-panel admin-editor-panel">
              <div className="admin-panel-heading">
                <div><span className="admin-panel-kicker">{editingId ? "UPDATE INVENTORY" : "NEW INVENTORY"}</span><h2>{editingId ? `Cập nhật mẫu xe #${editingId}` : "Thêm mẫu xe mới"}</h2><p>Nhập thông tin để đưa mẫu xe vào bộ sưu tập showroom.</p></div>
                <span className="admin-heading-icon">＋</span>
              </div>
              <form className="admin-product-form admin-form-polished" onSubmit={submitProduct}>
                <label><span>Thương hiệu <b>*</b></span><input value={form.brand} onChange={(e) => updateField("brand", e.target.value)} placeholder="Ví dụ: Toyota" required /></label>
                <label><span>Tên mẫu xe <b>*</b></span><input value={form.name} onChange={(e) => updateField("name", e.target.value)} placeholder="Ví dụ: Camry 2.5Q" required /></label>
                <label><span>Danh mục</span><select value={form.category} onChange={(e) => updateField("category", e.target.value)}>{categories.slice(1).map((c) => <option key={c}>{c}</option>)}</select></label>
                <label><span>Giá tham khảo (VNĐ)</span><input type="number" min="0" value={form.price} onChange={(e) => updateField("price", e.target.value)} placeholder="Để trống nếu cần liên hệ" /></label>
                <label><span>Loại giá</span><select value={form.priceType} onChange={(e) => updateField("priceType", e.target.value)}><option value="NEW">Xe mới</option><option value="USED">Xe đã qua sử dụng</option><option value="CONTACT">Liên hệ</option></select></label>
                <label><span>Tồn kho demo</span><input type="number" min="0" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} required /></label>
                <label className="admin-field-wide"><span>Đường dẫn hình ảnh <b>*</b></span><input type="url" value={form.image} onChange={(e) => updateField("image", e.target.value)} placeholder="https://..." required /></label>
                <label><span>Nhãn hiển thị</span><input value={form.label} onChange={(e) => updateField("label", e.target.value)} placeholder="Mẫu xe nổi bật" /></label>
                <label><span>Nguồn tham khảo</span><input type="url" value={form.sourceUrl} onChange={(e) => updateField("sourceUrl", e.target.value)} placeholder="https://..." /></label>
                <label className="admin-field-wide"><span>Mô tả mẫu xe</span><textarea value={form.description} onChange={(e) => updateField("description", e.target.value)} placeholder="Mô tả ngắn về mẫu xe, phiên bản và điểm nổi bật..." /></label>
                <div className="admin-form-actions"><button className="btn btn-blue admin-primary-button" disabled={saving}>{saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "＋ Thêm mẫu xe"}</button>{editingId && <button type="button" className="btn btn-light" onClick={resetForm}>Hủy chỉnh sửa</button>}<span>Thông tin có thể chỉnh sửa sau khi lưu.</span></div>
              </form>
            </section>

            <section className="admin-panel admin-inventory-panel">
              <div className="admin-panel-heading admin-inventory-heading">
                <div><span className="admin-panel-kicker">SHOWROOM INVENTORY</span><h2>Danh sách mẫu xe</h2><p>{filteredProducts.length} kết quả trong bộ sưu tập hiện tại.</p></div>
                <div className="admin-inventory-count">{products.length}<small>MẪU XE</small></div>
              </div>
              <div className="admin-table-tools"><label className="admin-search-field"><span>⌕</span><input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Tìm thương hiệu hoặc tên xe..." /></label><button type="button" onClick={() => setSearchTerm("")}>Xóa lọc</button></div>
              {loading ? <div className="admin-empty-state">Đang tải dữ liệu mẫu xe...</div> : filteredProducts.length === 0 ? <div className="admin-empty-state">Không tìm thấy mẫu xe phù hợp.</div> : (
                <div className="admin-table-wrap"><table className="admin-data-table"><thead><tr><th>MẪU XE</th><th>DANH MỤC</th><th>GIÁ THAM KHẢO</th><th>TỒN KHO DEMO</th><th>THAO TÁC</th></tr></thead><tbody>
                  {filteredProducts.map((car) => <tr key={car.id}><td><div className="admin-car-cell"><img src={car.image} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /><div><strong>{car.brand} {car.name}</strong><small>Mã mẫu xe #{car.id}</small></div></div></td><td><span className="admin-category-chip">{car.category}</span></td><td><strong className="admin-price-cell">{moneyLabel(car)}</strong></td><td><span className={`admin-stock-pill ${(car.stock ?? 0) <= 3 ? "low" : ""}`}>{car.stock ?? 0} xe</span></td><td><div className="admin-row-actions"><button type="button" onClick={() => edit(car)}>Sửa</button><button type="button" className="delete" onClick={() => remove(car.id)}>Ẩn</button></div></td></tr>)}
                </tbody></table></div>
              )}
            </section>
          </div>
        ) : (
          <section className="admin-panel admin-orders-panel">
            <div className="admin-panel-heading"><div><span className="admin-panel-kicker">ORDER MANAGEMENT</span><h2>Yêu cầu đặt xe</h2><p>Theo dõi và cập nhật trạng thái các yêu cầu do khách hàng gửi.</p></div><span className="admin-heading-icon">▤</span></div>
            {loading ? <div className="admin-empty-state">Đang tải danh sách đơn hàng...</div> : orders.length === 0 ? <div className="admin-empty-state">Chưa có đơn hàng nào được ghi nhận.</div> : <div className="admin-orders-table-wrap"><table className="admin-data-table admin-orders-table"><thead><tr><th>MÃ ĐƠN</th><th>THÔNG TIN ĐƠN HÀNG</th><th>NGÀY TẠO</th><th>TỔNG THAM KHẢO</th><th>TRẠNG THÁI</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong className="admin-order-id">#{order.id}</strong></td><td><div className="admin-order-description">{order.items.slice(0, 2).map((item) => <span key={`${order.id}-${item.productId}-${item.productName}`}>{item.productName} × {item.quantity}</span>)}{order.items.length > 2 && <small>+{order.items.length - 2} mẫu xe khác</small>}</div></td><td>{new Date(order.createdAt).toLocaleString("vi-VN")}</td><td><strong className="admin-price-cell">{formatPrice(order.totalAmount)}</strong></td><td><div className="admin-status-control"><span className={`admin-order-status status-${order.status.toLowerCase()}`}>{statusLabel(order.status)}</span><select aria-label={`Trạng thái đơn ${order.id}`} value={order.status} onChange={(e) => void changeStatus(order.id, e.target.value as OrderStatus)}><option value="PENDING">Chờ xử lý</option><option value="CONFIRMED">Đã xác nhận</option><option value="COMPLETED">Hoàn thành</option><option value="CANCELLED">Đã hủy</option></select></div></td></tr>)}</tbody></table></div>}
          </section>
        )}
        <div className="admin-footer-note"><span>BTB SHOWROOM · ADMINISTRATION</span><span>Quản lý nội bộ · Tồn kho hiển thị là dữ liệu demo phục vụ học tập</span></div>
      </div>
    </main>
  );
}

function App() {
  return <Routes>
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path="cars" element={<CarsPage />} />
      <Route path="cars/:id" element={<CarDetailPage />} />
      <Route path="categories" element={<CategoriesPage />} />
      <Route path="category" element={<CategoryPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="cart" element={<CartPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="order-success/:id" element={<OrderSuccessPage />} />
        <Route path="my-orders" element={<MyOrdersPage />} />
        <Route path="account" element={<MyOrdersPage />} />
      </Route>
      <Route element={<ProtectedRoute admin />}>
        <Route path="admin" element={<AdminPage />} />
        <Route path="admin/products" element={<AdminPage />} />
        <Route path="admin/orders" element={<AdminPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Route>
    <Route path="login" element={<LoginPage />} />
    <Route path="register" element={<RegisterPage />} />
  </Routes>;
}

export default App;
