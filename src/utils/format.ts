// Định dạng số thành tiền Việt Nam
export function formatPrice(value: number): string {
  return value.toLocaleString("vi-VN") + " đ";
}