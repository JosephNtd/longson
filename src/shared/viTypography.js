const NBSP = '\u00A0';

const VI_COMPOUNDS = [
  'Hồ Chí Minh',
  'Đông Nam Bộ',
  'Hồ Mang Cá',
  'ngói âm dương',
  'thanh thiếu nhi',
  'nghề chài lưới',
  'du lịch xanh',
  'lọc hóa dầu',
  'hương vị',
  'chân núi Nứa',
  'một nắng',
  'chài lưới',
  'tách dòng chảy',
  'Long Sơn',
  'Gò Găng',
  'Chà Và',
  'núi Nứa',
  'Nhà Lớn',
  'Ông Trần',
  'Bà Trao',
  'Gành Rái',
  'sông Dinh',
  'sông Rạng',
  'sông Chà Và',
  'Ghe Sấm',
  'Trùng Cửu',
  'Vía Ông',
  'Hoàng Sa',
  'Trường Sa',
  'hóa dầu',
  'dòng chảy',
  'hòn đảo',
  'xã đảo',
  'mùa khô',
  'mùa mưa',
  'rừng đước',
  'ngập mặn',
  'lồng bè',
  'nhà bè',
  'bè hàu',
  'hàu sữa',
  'sò huyết',
  'vẹm xanh',
  'ruộng muối',
  'đồng muối',
  'diêm dân',
  'nghề muối',
  'đánh bắt',
  'nước lợ',
  'phù sa',
  'cửa sông',
  'bến sông',
  'bãi bồi',
  'lòng sông',
  'gió sông',
  'đất liền',
  'cơm lam',
  'gà nướng',
  'mỡ hành',
  'sốt me',
  'nước mắm',
  'nồi đất',
  'măng chua',
  'rau rừng',
  'cá dứa',
  'cá đối',
  'cá bớp',
  'cháo hàu',
  'kho tộ',
  'ống tre',
  'nếp sống',
  'chân trần',
  'cơm chay',
  'địa phương',
  'truyền thống',
  'bền vững',
  'du lịch',
  'vùng đệm',
  'sinh thái',
  'sinh kế',
  'thủy sản',
  'kinh tế',
  'công nghiệp',
  'cơ cấu',
  'hạ tầng',
  'nhịp sống',
  'thông tin',
  'phong tục',
  'tập quán',
  'tự nhiên',
  'cộng đồng',
  'trải nghiệm',
  'di sản',
  'bản địa',
  'tách phố',
  'tách biệt',
  'hoạt động',
  'cuối tuần',
  'lên đèn',
  'người dân',
  'di tích',
  'hành hương',
  'nhà vườn',
  'mâm cơm',
  'triền đất',
  'tổ hợp',
  'điểm dừng',
  'lịch sử',
  'bình đẳng',
  'nghĩa tình',
  'quan tài',
  'bắt đầu',
  'bến đò',
  'hải sản',
  'vùng nước',
  'trên sông',
  'nghệ thuật',
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const COMPOUND_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(${VI_COMPOUNDS.map(escapeRegex).join('|')})(?![\\p{L}\\p{N}])`,
  'giu'
);

const UNIT_PATTERN =
  /(\d+(?:[.,]\d+)?)\s+(km²|km|ha|m²|m|giờ|phút|ngày|tháng|năm|lượt|dòng|bước|phần|độ|ÂL|Âm lịch|âm lịch|%)(?![\p{L}\p{N}])/gu;

const COUNTER_PATTERN = /\b(\d{2})\s*\/\s*(\d{2})\b/g;
const SECTION_NUM_PATTERN = /(?<![\p{L}\p{N}])(Phần|Hình|Chương)\s+(\d{1,2})(?![\p{L}\p{N}])/gu;
const APPROX_PATTERN = /([~+−])\s+(?=\d)/g;

export function viText(input) {
  if (typeof input !== 'string' || input.length < 3) return input;

  return input
    .replace(APPROX_PATTERN, '$1')
    .replace(COUNTER_PATTERN, `$1${NBSP}/${NBSP}$2`)
    .replace(SECTION_NUM_PATTERN, `$1${NBSP}$2`)
    .replace(UNIT_PATTERN, `$1${NBSP}$2`)
    .replace(COMPOUND_PATTERN, (match) => match.replace(/ /g, NBSP));
}

export function viHeading(input) {
  if (typeof input !== 'string' || input.length < 3) return input;

  const out = viText(input.trim());
  const regularSpaces = out.match(/ /g);
  if (!regularSpaces || regularSpaces.length < 2) return out;

  return out.replace(/ ([^ ]+) ([^ ]+)$/, (full, prev, last) => {
    const cleanLast = last.replace(/[.,;:!?…"'”)]+$/g, '');
    const cleanPrev = prev.replace(/^["'“(]+/g, '');
    if (cleanLast.length <= 7 && cleanPrev.length + cleanLast.length + 1 <= 16) {
      return ` ${prev}${NBSP}${last}`;
    }
    return full;
  });
}
