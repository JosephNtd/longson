import {
  AUDIO_BASE,
  SCENE_ACTS,
  SCENE_AMBIENCE,
  SCENE_DEFAULT_TOD,
  SCENE_PLATES,
} from './constants';

/**
 * Declarative Scene Registry for the 2D Paper-Cut Theater.
 * Adding a new historical act only requires registering an entry here
 * (plus its scene component & assets) instead of scattering hardcoded arrays.
 */
export const SCENE_REGISTRY = [
  {
    id: 'estuary',
    index: 0,
    num: '01',
    act: { vi: SCENE_ACTS.vi[0], en: SCENE_ACTS.en[0] },
    defaultTod: SCENE_DEFAULT_TOD[0],
    plate: { vi: SCENE_PLATES.vi[0], en: SCENE_PLATES.en[0] },
    ambience: SCENE_AMBIENCE[0],
    supportsWidePan: true,
    stageOpenSound: 'estuary',
  },
  {
    id: 'fleet',
    index: 1,
    num: '02',
    act: { vi: SCENE_ACTS.vi[1], en: SCENE_ACTS.en[1] },
    defaultTod: SCENE_DEFAULT_TOD[1],
    plate: { vi: SCENE_PLATES.vi[1], en: SCENE_PLATES.en[1] },
    ambience: SCENE_AMBIENCE[1],
    supportsWidePan: false,
    stageOpenSound: 'fleet',
  },
  {
    id: 'settlement',
    index: 2,
    num: '03',
    act: { vi: SCENE_ACTS.vi[2], en: SCENE_ACTS.en[2] },
    defaultTod: SCENE_DEFAULT_TOD[2],
    plate: { vi: SCENE_PLATES.vi[2], en: SCENE_PLATES.en[2] },
    ambience: SCENE_AMBIENCE[2],
    supportsWidePan: false,
    stageOpenSound: null,
  },
  {
    id: 'nha-lon',
    index: 3,
    num: '04',
    act: { vi: SCENE_ACTS.vi[3], en: SCENE_ACTS.en[3] },
    defaultTod: SCENE_DEFAULT_TOD[3],
    plate: { vi: SCENE_PLATES.vi[3], en: SCENE_PLATES.en[3] },
    ambience: SCENE_AMBIENCE[3],
    supportsWidePan: false,
    stageOpenSound: null,
  },
];

export function getSceneMeta(index) {
  return SCENE_REGISTRY[index] || SCENE_REGISTRY[0];
}

/**
 * Data-driven Cinema Story Mode cue timeline (44s Kamishibai short film).
 * Includes gentle 1-line storyteller narrations and a serene Act IV Epilogue climax.
 * Cue `action: 'caption'` chỉ đổi câu kể: giờ của câu tách khỏi giờ chạy cảnh để mỗi câu đứng ít nhất 4,5 giây.
 */
export const CINEMA_CUES = [
  {
    atMs: 0,
    action: 'setTod',
    tod: 'day',
    sceneIdx: 0,
    caption: {
      vi: 'Thuở sơ khai, ba nhánh sông Chà Và – Rạng – Dinh ôm lấy cồn đước bình minh yên ả…',
      en: 'At dawn before 1900, three braided rivers cradle the untouched mangrove islets…',
    },
  },
  { atMs: 0, action: 'goSceneIfDifferent', sceneIdx: 0 },
  { atMs: 3200, action: 'triggerEgret', requireScene: 0 },
  {
    atMs: 5200,
    action: 'caption',
    requireScene: 0,
    caption: {
      vi: 'Đàn cò trắng cất cánh trên làn sương sớm dưới chân núi Nứa.',
      en: 'White egrets lift off through the morning mist beneath Nứa Mountain.',
    },
  },
  {
    atMs: 10200,
    action: 'goScene',
    sceneIdx: 1,
    caption: {
      vi: 'Năm 1900, đoàn thuyền Ghe Sấm của gia tộc Ông Trần vượt Vịnh Gành Rái tiến vào đảo…',
      en: 'In 1900, Ông Trần’s Ghe Sấm fleet sails across Gành Rái Bay toward the island…',
    },
  },
  { atMs: 12200, action: 'windGust', sfx: 'boat', vol: 0.3 },
  {
    atMs: 15000,
    action: 'caption',
    caption: {
      vi: 'Gió biển căng buồm đưa hai mươi con người mở cõi cập vào cửa rạch.',
      en: 'A sea breeze fills the sails as twenty pioneers approach the creek mouth.',
    },
  },
  {
    atMs: 19600,
    action: 'goScene',
    sceneIdx: 2,
    caption: {
      vi: 'Ánh chiều vàng phủ xuống ấp Bà Trao — bà con đắp ruộng muối, dựng nếp nhà sàn ven rạch.',
      en: 'Golden dusk settles over Bà Trao as settlers dike salt pans and raise stilt houses.',
    },
  },
  { atMs: 21400, action: 'resetSettlement', requireScene: 2 },
  { atMs: 21800, action: 'buildSettlement', requireScene: 2 },
  {
    atMs: 24200,
    action: 'caption',
    requireScene: 2,
    caption: {
      vi: 'Từng nhịp cột gỗ, mái lá dừa nước nối nhau thành mái ấm đầu tiên giữa rừng đước.',
      en: 'Timber posts and nipa thatch rise beam by beam into the island’s first homestead.',
    },
  },
  { atMs: 31400, action: 'setTod', tod: 'night', sceneIdx: 3 },
  {
    atMs: 31400,
    action: 'goScene',
    sceneIdx: 3,
    caption: {
      vi: '1910 – 1929: Từ mái Nhà Thánh ban đầu, quần thể Nhà Lớn Long Sơn sáng đèn dưới chân núi.',
      en: '1910 – 1929: From the first sanctuary hall, the Nhà Lớn complex glows beneath the mountain.',
    },
  },
  { atMs: 34600, action: 'lightIncense', requireScene: 3 },
  {
    atMs: 37400,
    action: 'caption',
    requireScene: 3,
    caption: {
      vi: 'Một nén hương trầm tỏa khói "Bình an" — giữ trọn nếp sống nghĩa tình qua hơn một thế kỷ.',
      en: 'A wisp of incense writes "Peace" in the night air — preserving a century of community.',
    },
  },
  { atMs: 44000, action: 'finish' },
];

export const CRITICAL_PRELOAD_ASSETS = [
  'bt-longson-emblem.webp',
  'c1-nui-nua-tile.webp',
  'c1-wave-horizon-tile.webp',
  'c1-wave-back-tile.webp',
  'c1-wave-mid-tile.webp',
  'c1-wave-front-tile.webp',
  'c1-islet-mound.webp?v=3',
  'c1-islet-twin-far.webp?v=2',
  'c1-islet-twin-mid.webp?v=2',
  'c1-mangrove-a.webp',
  'c1-mangrove-b.webp',
  'c1-fg-tree-left.webp',
  'c1-fg-tree-right.webp',
  'c1-reeds-left.webp',
  'c1-reeds-right.webp',
  'c1-nipa-palms-fg.webp',
  'c1-mudbank.webp',
  'c1-rocks.webp',
  'c1-cloud-2.webp',
  'c1-cloud-3.webp',
  'c1-cloud-streak.webp',
  'c1-cloud-billow.webp',
  'c1-egret-perched.webp?v=3',
];

export const IDLE_PRELOAD_ASSETS = [
  'c3-mountain-foothill.webp',
  'c3-shore-meadow.webp?v=4',
  'c3-tiny-jetty.webp',
  'c3-build-step-1.webp',
  'c3-timber-frame-1900.webp',
  'c3-salt-eyelevel.webp',
  'c4-courtyard-ground.webp',
  'c3-nha-thanh-1910.webp',
  'c3-tam-quan-1929.webp',
  'c4-lau-cam-left.webp?v=2',
  'c4-lau-cam-right.webp?v=3',
  'c4-hall-left.webp?v=2',
  'c4-hall-right.webp?v=2',
  'c4-censer.webp?v=2',
  'c4-wall-tile.webp?v=2',
  'c4-village-road.webp?v=5',
];

export { AUDIO_BASE };
