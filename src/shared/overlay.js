// Ghép một bản dịch (chỉ chứa phần chữ) lên dữ liệu gốc tiếng Việt.
// - Object: ghép theo từng key; key nào bản dịch không có thì giữ nguyên bản gốc
//   (ảnh, đường dẫn, số liệu, toạ độ... chỉ cần khai báo một lần ở file tiếng Việt).
// - Mảng object: ghép theo vị trí, độ dài theo bản gốc.
// - Mảng chữ/số (dòng tiêu đề, mốc giờ...): bản dịch thay cả mảng.
// - Giá trị đơn: bản dịch thắng.
// Thiếu bản dịch ở đâu thì chỗ đó hiện tiếng Việt, không bao giờ trống.
export function overlay(base, patch) {
  if (patch === undefined || patch === null) return base;

  if (Array.isArray(base)) {
    if (!Array.isArray(patch)) return base;
    const isObjectList = base.some((item) => item && typeof item === 'object');
    if (!isObjectList) return patch;
    return base.map((item, idx) => overlay(item, patch[idx]));
  }

  if (base && typeof base === 'object') {
    if (typeof patch !== 'object' || Array.isArray(patch)) return base;
    const out = { ...base };
    for (const key of Object.keys(patch)) {
      out[key] = key in base ? overlay(base[key], patch[key]) : patch[key];
    }
    return out;
  }

  return patch;
}
