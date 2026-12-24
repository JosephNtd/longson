// Nội dung trang, tách khỏi code để trang quản trị (/admin) sửa được:
//   story.vi.json   toàn bộ nội dung tiếng Việt (chữ, ảnh, liên kết, ngày lễ)
//   story.en.json   bản tiếng Anh: CHỈ phần chữ, cùng thứ tự phần tử với bản Việt
//   waypoints.json  các điểm trên bản đồ (bản tiếng Anh nằm ở khối "en" của từng điểm)
//   review.json     câu nào sửa tiếng Việt mà chưa xem lại bản Anh (chỉ trang quản trị đọc)
// Hình dạng, nhãn và giới hạn độ dài của từng ô: schema.js.
//
// Trong JSON chỉ có thứ người quản trị sửa được, cộng vài mã cố định (id, vị trí chú thích...).
// Số liệu camera, toạ độ, hình vẽ nằm trong component.
//
// Quy ước dịch (chốt 23/12/2026, chi tiết: docs/phan-tich-chi-tiet.md §18.3):
// - Tên riêng giữ dấu: Long Sơn, Gò Găng, Chà Và, Bà Trao, Ông Trần, Lê Văn Mưu, Nhà Lớn,
//   Nhà Thánh, Ghe Sấm. "Núi Nứa" → "Nứa Mountain", "sông Chà Và" → "the Chà Và River".
// - "Đạo Ông Trần" → "the Ông Trần faith" (không dùng "sect", "cult"). "Biển Đông" → "the East Sea".
// - Ngày âm lịch viết rõ: "20th day of the 2nd lunar month". Chính tả Anh–Anh.
// - Không thêm hay bớt sự kiện so với bản tiếng Việt.
//
// Tư liệu về áo quan tre (customsRitual.casket): VTC News (01/12/2011), Tiền Phong (27/06/2011),
// VnExpress International (13/11/2018).
import VI from './story.vi.json';
import EN from './story.en.json';
import { getChapterDossiers } from '../data/chapterDossiers.js';
import { overlay } from '../shared/overlay.js';

// Chỗ nào chưa có bản Anh thì hiện tiếng Việt, không bao giờ trống.
export function buildStory(vi, en, lang) {
  return {
    ...(lang === 'en' ? overlay(vi, en) : vi),
    chapterDossiers: getChapterDossiers(lang),
  };
}

const cache = new Map();

export function getStory(lang) {
  if (!cache.has(lang)) cache.set(lang, buildStory(VI, EN, lang));
  return cache.get(lang);
}
