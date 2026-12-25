// Biểu tượng và ảnh của từng phần. Không để trong schema.js vì file đó còn chạy trên máy chủ.
import { Binoculars, Compass, FileText, Flame, Link2, Map, Sailboat, ScrollText, Ship, Soup, TreePalm } from 'lucide-react';
import { getAt } from '../content/model.js';

export const HOME = 'tong-quan';

const ICONS = {
  [HOME]: Compass,
  'dau-trang': Sailboat,
  'thong-tin': TreePalm,
  'lich-su': ScrollText,
  'du-lich': Binoculars,
  'am-thuc': Soup,
  'phong-tuc': Flame,
  'chan-trang': Ship,
  'ban-do': Map,
  'nhan-dien': Link2,
};
export const iconOf = (id) => ICONS[id] || FileText;

export function coverOf(section, doc, photos) {
  const src = section.cover.startsWith('/') ? section.cover : getAt(doc, section.cover);
  return photos.get(src)?.url || src;
}

export const blockId = (section, index) => `khoi-${section.id}-${index}`;
