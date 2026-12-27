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
 * Data-driven Cinema Story Mode cue timeline (36s total).
 * Each cue specifies its timestamp (ms) and declarative action.
 */
export const CINEMA_CUES = [
  { atMs: 0, action: 'setTod', tod: 'day', sceneIdx: 0 },
  { atMs: 0, action: 'goSceneIfDifferent', sceneIdx: 0 },
  { atMs: 2600, action: 'triggerEgret', requireScene: 0 },
  { atMs: 8200, action: 'goScene', sceneIdx: 1 },
  { atMs: 9600, action: 'setTod', tod: 'dusk', sceneIdx: 1 },
  { atMs: 9600, action: 'windGust', sfx: 'boat', vol: 0.3 },
  { atMs: 16400, action: 'goScene', sceneIdx: 2 },
  { atMs: 18200, action: 'resetSettlement', requireScene: 2 },
  { atMs: 18550, action: 'buildSettlement', requireScene: 2 },
  { atMs: 26200, action: 'setTod', tod: 'night', sceneIdx: 3 },
  { atMs: 26200, action: 'goScene', sceneIdx: 3 },
  { atMs: 28600, action: 'lightIncense', requireScene: 3 },
  { atMs: 36000, action: 'finish' },
];

export const CRITICAL_PRELOAD_ASSETS = [
  'bt-longson-emblem.jpg',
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
