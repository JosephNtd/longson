// Bản đồ dựng giao diện bằng innerHTML, còn tên, mô tả điểm do người quản trị nhập.
// Mọi chữ lấy từ dữ liệu phải đi qua esc() trước khi ghép vào chuỗi HTML (nội dung thẻ lẫn thuộc tính).
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
