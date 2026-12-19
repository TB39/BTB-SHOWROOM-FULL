import { Link } from "react-router";
export default function Banner() {
  return <section className="banner"><div><h1>Khám phá bộ sưu tập xe tại BTB SHOWROOM</h1><p>Tra cứu các dòng xe và gửi yêu cầu tư vấn phù hợp với nhu cầu của bạn.</p></div><Link className="banner-button" to="/cars">Khám phá mẫu xe</Link></section>;
}
