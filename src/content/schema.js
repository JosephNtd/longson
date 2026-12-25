// Mô tả nội dung trang: mỗi ô là gì, tên gọi, gợi ý, giới hạn độ dài.
// Trang quản trị dựng form từ đây; máy chủ và lúc build kiểm tra nội dung cũng bằng đúng bảng này.
// Thêm trường mới vào story.vi.json hay waypoints.json thì phải khai báo ở đây, không thì build báo lỗi.
//
// Giới hạn viết [tiếng Việt, tiếng Anh], đặt theo chỗ chứa thật trên trang: nhiều cảnh ghim giữ chữ
// trong khung cao đúng bằng màn hình, dài quá là chữ bị cắt. Nới giới hạn thì phải thử lại ở màn nhỏ.
//
// Danh sách có min = max là loại khoá số lượng, vì hoạt ảnh gắn với từng phần tử (4 mốc lịch sử, 3 món
// nướng × 4 ảnh, 4 tấm bảng, 4 bước áo quan...). Danh sách thêm bớt được thì phần tử có mã riêng (keyBy)
// để so sánh, trộn hai bản sửa và đổi thứ tự không nhầm.

// ---------- Các loại ô ----------
const text = (label, max, more) => ({ kind: 'text', label, max, ...more });
const plain = (label, max, more) => ({ kind: 'text', label, max: [max], ...more }); // giống nhau ở hai ngôn ngữ
const lines = (label, count, max, more) => ({ kind: 'lines', label, count, max, ...more });
const image = (label, more) => ({ kind: 'image', label, ...more });
const link = (label, more) => ({ kind: 'link', label, ...more });
const number = (label, min, max, more) => ({ kind: 'number', label, min, max, ...more });
const choice = (label, options, more) => ({ kind: 'choice', label, options, ...more });
const fixed = (test, more) => ({ kind: 'fixed', test, ...more }); // mã cố định, form không hiện
const group = (label, fields, more) => ({ kind: 'group', label, fields, ...more });
const list = (label, item, size, more) => ({ kind: 'list', label, item, min: size[0], max: size[1], ...more });

const alt = (label = 'Mô tả ảnh') =>
  text(label, [120, 150], {
    hint: 'Trình đọc màn hình đọc câu này cho người khiếm thị, trên trang không hiện.',
  });
const slug = /^[a-z0-9-]{1,30}$/;
const WIDE = { ratio: '16:9', size: 1800 };
const PHOTO = { ratio: '4:3', size: 1400 };
// Mã ngẫu nhiên chứ không đánh số tiếp, để hai người cùng thêm một lúc không trùng mã nhau.
const newId = () => Math.random().toString(36).slice(2, 8);

// ---------- Bản đồ ----------
// Khung ảnh nền bản đồ, tính bằng mapXYToLatLng ở hai góc ảnh rồi lùi vào một chút.
export const MAP_BOUNDS = { lat: [10.4128, 10.4843], lng: [107.0416, 107.1548] };
// Điểm 03 đứng đúng chỗ mô hình 3D Nhà Lớn (glbModel.js) nên không xoá, không dời.
export const NHA_LON_ID = '03';

export const CATEGORIES = ['Di tích', 'Ẩm thực', 'Thiên nhiên', 'Check-in'];

const placeStory = group('Chuyện', {
  id: fixed(slug),
  era: text('Thời gian', [24, 26], { hint: 'Ví dụ: 1910 – 1929' }),
  title: text('Tên đoạn', [48, 62]),
  text: text('Nội dung', [280, 330]),
  img: image('Ảnh', { ...PHOTO }),
  cap: text('Chú thích ảnh', [80, 100]),
  tone: choice('Màu ảnh', [
    ['natural', 'Tự nhiên'],
    ['warm', 'Nắng ấm'],
    ['archival', 'Ảnh cũ, ngả nâu'],
  ]),
});

const waypoints = list(
  'Điểm trên bản đồ',
  group('Điểm', {
    id: fixed(slug),
    category: choice('Loại điểm', CATEGORIES.map((c) => [c, c])),
    name: text('Tên điểm', [26, 34]),
    sub: text('Dòng nhỏ trên tên', [32, 44], { hint: 'Viết hoa, ví dụ: DI TÍCH · ĐỀN ÔNG TRẦN' }),
    desc: text('Giới thiệu ngắn', [180, 240]),
    img: image('Ảnh đại diện', { ...PHOTO }),
    time: text('Nên đến lúc', [30, 34]),
    tip: text('Gợi ý trải nghiệm', [70, 90]),
    lat: number('Vị trí', ...MAP_BOUNDS.lat, { widget: 'position', outside: 'Vị trí nằm ngoài bản đồ.' }),
    lng: number('Kinh độ', ...MAP_BOUNDS.lng, { partOf: 'lat', outside: 'Vị trí nằm ngoài bản đồ.' }),
    zoom: number('Khoảng cách nhìn', 4, 6.5, { step: 0.1, advanced: true, ends: ['Xa', 'Gần'] }),
    tilt: number('Độ nghiêng', 50, 68, { step: 1, advanced: true, ends: ['Nhìn từ trên', 'Nhìn ngang'] }),
    yaw: number('Hướng nhìn', -30, 30, { step: 1, advanced: true, ends: ['Xoay trái', 'Xoay phải'] }),
    lighting: choice(
      'Ánh sáng khi bay tới',
      [
        ['dawn', 'Bình minh'],
        ['morning', 'Buổi sáng'],
        ['noon', 'Giữa trưa'],
        ['sunset', 'Hoàng hôn'],
      ],
      { advanced: true }
    ),
    chapters: list('Câu chuyện của điểm', placeStory, [0, 4], {
      keyBy: 'id',
      noun: 'đoạn chuyện',
      title: (it) => it.title?.vi,
      about: (it) => it.era?.vi,
      thumb: (it) => it.img,
      blank: () => ({ id: newId(), tone: 'natural' }),
    }),
  }),
  [1, 30],
  {
    keyBy: 'id',
    noun: 'điểm',
    widget: 'map',
    title: (it) => it.name?.vi,
    about: (it) => `${it.category} · ${it.chapters?.length ? `${it.chapters.length} đoạn chuyện` : 'chưa có chuyện'}`,
    thumb: (it) => it.img,
    locked: (it) => (it.id === NHA_LON_ID ? 'Điểm này gắn với mô hình 3D Nhà Lớn nên không xoá và không dời được.' : ''),
    blank: () => ({
      id: `diem-${newId()}`,
      category: 'Check-in',
      lat: 10.4553,
      lng: 107.0915,
      zoom: 5.6,
      tilt: 64,
      yaw: 0,
      lighting: 'morning',
      chapters: [],
    }),
  }
);

// ---------- Mâm xoay món ăn ----------
const CALLOUT_SIDES = [
  ['left-top', 'Trái, trên'],
  ['left-mid', 'Trái, giữa'],
  ['left-bottom', 'Trái, dưới'],
  ['right-top', 'Phải, trên'],
  ['right-mid', 'Phải, giữa'],
  ['right-bottom', 'Phải, dưới'],
];

const wheelDishes = list(
  'Các món trên mâm xoay',
  group('Món', {
    id: fixed(slug),
    tag: text('Nhãn nhỏ', [24, 38], { hint: 'Chỉ hiện ở bản giảm chuyển động.' }),
    name: text('Tên món', [38, 54]),
    image: image('Ảnh món', { ratio: '1:1', size: 1000, hint: 'Chụp từ trên xuống, món nằm giữa. Trang cắt ảnh thành hình tròn.' }),
    imageAlt: alt(),
    detail: text('Mô tả', [240, 320]),
    callouts: list(
      'Chú thích quanh đĩa',
      group('Chú thích', {
        side: choice('Vị trí', CALLOUT_SIDES),
        label: text('Dòng chính', [30, 50]),
        sub: text('Dòng phụ', [38, 52]),
      }),
      [1, 3],
      {
        keyBy: 'side',
        noun: 'chú thích',
        title: (it) => it.label?.vi,
        blank: (items) => ({ side: CALLOUT_SIDES.map(([v]) => v).find((v) => !items.some((it) => it.side === v)) }),
      }
    ),
    sketches: group('Tranh lề', { left: fixed(/^\/images\/sketches\/[\w-]+\.svg$/), right: fixed(/^\/images\/sketches\/[\w-]+\.svg$/) }, { optional: true }),
  }),
  [3, 8],
  {
    keyBy: 'id',
    noun: 'món',
    title: (it) => it.name?.vi,
    about: (it) => it.detail?.vi,
    thumb: (it) => it.image,
    blank: () => ({ id: `mon-${newId()}`, callouts: [{ side: 'left-top' }, { side: 'right-bottom' }] }),
  }
);

// ---------- Toàn bộ nội dung. Thứ tự khai báo ở đây = thứ tự khoá khi ghi ra JSON. ----------
export const ROOT = group('', {
  brand: group('Nhận diện', {
    name: plain('Tên trang', 16),
    slogan: text('Khẩu hiệu', [28, 34]),
    orgLogos: list(
      'Logo đơn vị thực hiện',
      group('Logo', {
        id: fixed(slug),
        src: image('Logo', { size: 480, hint: 'Nên dùng ảnh PNG hoặc WebP nền trong suốt.' }),
        alt: text('Tên đơn vị', [80, 100], { hint: 'Trình đọc màn hình đọc tên này thay cho logo.' }),
        width: number('Rộng', 1, 4000, { partOf: 'src' }),
        height: number('Cao', 1, 4000, { partOf: 'src' }),
      }),
      [1, 3],
      { keyBy: 'id', noun: 'logo', title: (it) => it.alt?.vi, thumb: (it) => it.src, blank: () => ({ id: `logo-${newId()}`, width: 1, height: 1 }) }
    ),
  }),

  navChapters: list(
    'Tên chương trên menu',
    group('Chương', { id: fixed(/^chapter-0[1-5]$/), label: text('Tên trên menu', [12, 12]) }),
    [4, 4],
    { title: (it) => it.label?.vi }
  ),

  socialLinks: list(
    'Kênh liên hệ',
    group('Kênh', {
      id: fixed(['facebook', 'tiktok', 'zalo', 'survey']),
      label: text('Tên hiện khi rê chuột', [18, 20]),
      href: link('Đường dẫn', { optional: true, hint: 'Để trống thì nút này không hiện trên trang.' }),
    }),
    [4, 4],
    { title: (it) => it.label?.vi }
  ),

  hero: group('Đầu trang', {
    kicker: text('Dòng nhỏ trên cùng', [44, 44], { hint: 'Viết hoa, các từ cách nhau bằng dấu ·' }),
    titleLeft: plain('Tên lớn, từ thứ nhất', 5),
    titleRight: plain('Tên lớn, từ thứ hai', 5, { hint: 'Từ này có nét bút gạch chân.' }),
    scriptSub: text('Câu viết tay', [36, 40]),
    desc: text('Câu giới thiệu', [130, 140]),
    ctaStart: text('Nút chính', [22, 22]),
    ctaItineraryLine1: text('Nút phụ, dòng 1', [20, 22]),
    ctaItineraryLine2: text('Nút phụ, dòng 2', [20, 24]),
    image: image('Ảnh nền', { ratio: '16:9', size: 2200, hint: 'Nửa trái ảnh nên thoáng vì chữ nằm đè lên đó.' }),
    bgAlt: alt(),
    polaroids: list(
      'Hai tấm ảnh kẹp',
      group('Ảnh kẹp', { image: image('Ảnh', { ...PHOTO }), caption: text('Chữ dưới ảnh', [18, 24]) }),
      [2, 2],
      { title: (it) => it.caption?.vi, thumb: (it) => it.image }
    ),
    sealBottom: text('Chữ trên con dấu', [16, 16]),
    highlights: list(
      'Ba ô mục lục',
      group('Ô', {
        num: fixed(/^\d\d$/),
        kicker: text('Dòng nhỏ', [14, 16]),
        badge: fixed(['overview', 'heritage', 'river']),
        title: text('Tiêu đề', [22, 24]),
        sub: text('Mô tả ngắn', [54, 64]),
        target: fixed(/^chapter-0[1-5]$/),
      }),
      [3, 3],
      { title: (it) => it.title?.vi }
    ),
  }),

  generalInfo: group('Thông tin chung', {
    kicker: text('Dòng nhỏ trên tiêu đề', [28, 32]),
    portalTitleLines: lines('Tiêu đề', 2, [32, 38]),
    portalImage: image('Ảnh lớn', { ...PHOTO }),
    portalImageAlt: alt(),
    portalCaption: text('Chú thích ảnh', [70, 84]),
    portalLead: text('Đoạn mở đầu', [230, 280]),
    contextNote: text('Đoạn giới thiệu vị trí', [320, 400]),
    stats: list(
      'Bốn con số',
      group('Con số', {
        value: text('Con số', [18, 18], { hint: 'Chữ số trên trang quay như đồng hồ. Ví dụ: ~92 km²' }),
        label: text('Giải thích', [60, 84]),
      }),
      [4, 4],
      { title: (it) => it.value?.vi }
    ),

    formationLowPoly: group('Sổ tay lịch sử', {
      beats: list(
        'Bốn mốc lịch sử',
        group('Mốc', {
          id: fixed(['wilderness', 'departure', 'ba-trao-stilt', 'nha-lon-1910']),
          place: text('Nơi ghi trên dòng ngày tháng', [16, 24], { hint: 'Trang tự thêm dấu phẩy: “Chân núi Nứa, năm 1900”.' }),
          era: text('Thời gian', [12, 12]),
          title: text('Tên mốc', [42, 56]),
          caption: text('Nội dung', [230, 280]),
          photo: image('Ảnh', { ...WIDE, size: 1400 }),
          photoAlt: text('Chú thích khi phóng to ảnh', [90, 110]),
          notes: list(
            'Ghi chú viết tay bên lề',
            group('Ghi chú', {
              pos: fixed(['tl', 'tr', 'bl', 'br']),
              arrow: fixed(['down-right', 'down-left', 'up-right', 'up-left'], { optional: true }),
              compact: fixed([true], { optional: true }),
              // Ghi chú ở mép trên chỉ có một dòng; ghi chú nhỏ (compact) ở mép dưới có khung hẹp hơn.
              text: text('Ghi chú', [66, 92], { maxFor: ({ pos, compact }) => (pos?.[0] === 't' ? (compact ? [30, 38] : [34, 46]) : compact && [44, 56]) }),
            }),
            [2, 3],
            { frozen: true, title: (it) => it.text?.vi }
          ),
        }),
        [4, 4],
        { title: (it) => it.title?.vi, about: (it) => it.era?.vi, thumb: (it) => it.photo }
      ),
      hotspots: list(
        'Điểm bấm trong phim 3D',
        group('Điểm bấm', {
          id: fixed(['hs-nha-lon', 'hs-stilt', 'hs-ghe-sam']),
          label: text('Tên', [24, 40]),
          era: text('Thời gian', [14, 14]),
          detail: text('Nội dung', [180, 225]),
        }),
        [3, 3],
        { title: (it) => it.label?.vi }
      ),
    }),

    formationDiorama: group('Cảnh giấy cắt', {
      kicker: text('Dòng nhỏ trên tiêu đề', [44, 44]),
      title: text('Tiêu đề', [34, 40]),
      scrollHint: text('Lời nhắc cuộn', [48, 64]),
      beats: list(
        'Năm nhịp',
        group('Nhịp', {
          id: fixed(['wilderness', 'departure', 'settlement', 'bridges', 'industry']),
          num: fixed(/^\d\d$/),
          era: text('Thời gian', [14, 14]),
          title: text('Tên nhịp', [58, 72]),
          caption: text('Nội dung', [220, 256]),
          image: image('Tranh', { ...PHOTO, hint: 'Chỉ hiện trên máy không chạy được cảnh 3D hoặc đang bật giảm chuyển động.' }),
          alt: alt('Mô tả tranh'),
          miniPhotos: list(
            'Bốn ảnh nhỏ',
            group('Ảnh nhỏ', { src: image('Ảnh', { ...PHOTO, size: 800 }), label: text('Chữ dưới ảnh', [20, 26]) }),
            [4, 4],
            { optional: true, title: (it) => it.label?.vi, thumb: (it) => it.src }
          ),
        }),
        [5, 5],
        { title: (it) => it.title?.vi, about: (it) => it.era?.vi, thumb: (it) => it.image }
      ),
    }),
  }),

  tourismSection: group('Du lịch', {
    kicker: text('Dòng nhỏ trên tiêu đề', [28, 30]),
    heading: text('Tiêu đề', [64, 70]),
    lead: text('Đoạn mở đầu', [260, 330]),
    itineraryKicker: text('Tên khối lịch trình', [36, 42]),
    portal: group('Ô mở bản đồ', {
      kicker: text('Dòng nhỏ', [26, 26]),
      title: text('Tiêu đề', [26, 26]),
      desc: text('Mô tả', [60, 70]),
    }),
    sunset: group('Cảnh hoàng hôn', {
      image: image('Ảnh', { ...WIDE }),
      alt: alt(),
      kicker: text('Dòng nhỏ', [38, 42]),
      headlineLines: lines('Câu lớn', 2, [28, 38]),
      prose: text('Đoạn văn', [150, 170]),
      moments: lines('Ba mốc giờ', 3, [34, 50]),
    }),
  }),

  tourismMetrics: list(
    'Ba con số',
    group('Con số', { value: text('Con số', [18, 18]), label: text('Giải thích', [90, 150]) }),
    [3, 3],
    { title: (it) => it.value?.vi }
  ),

  tourismTriptych: list(
    'Ba tấm ảnh lớn',
    group('Tấm', {
      id: fixed(['current-appeal', 'expanding-experiences', 'sustainable-2030']),
      num: fixed(/^\d\d$/),
      tabLabel: text('Tên trên thanh chọn', [28, 28]),
      kicker: text('Dòng nhỏ', [44, 46]),
      title: text('Tiêu đề', [54, 72]),
      summary: text('Nội dung', [310, 400]),
      highlight: text('Câu nhấn mạnh', [76, 92]),
      image: image('Ảnh', { ...PHOTO }),
      imageAlt: alt(),
    }),
    [3, 3],
    { title: (it) => it.title?.vi, about: (it) => it.tabLabel?.vi, thumb: (it) => it.image }
  ),

  dayItinerary: list(
    'Lịch trình',
    group('Chặng', {
      id: fixed(slug),
      time: plain('Giờ', 7, { hint: 'Ví dụ: 07:30' }),
      title: text('Tên chặng', [44, 62]),
      detail: text('Chi tiết', [110, 140]),
    }),
    [2, 8],
    { keyBy: 'id', noun: 'chặng', title: (it) => [it.time, it.title?.vi].filter(Boolean).join(' · '), blank: () => ({ id: newId() }) }
  ),

  culinaryShowcase: group('Ẩm thực', {
    sectionKicker: text('Dòng nhỏ trên tiêu đề', [28, 28]),
    sectionTitle: text('Tiêu đề', [50, 64]),
    riverStops: lines('Hai bến trên đường sông', 2, [38, 50]),
    seasonLabel: text('Nhãn trước câu mùa vụ', [26, 28]),
    hoverHint: text('Lời nhắc trên đĩa', [34, 38]),
    bridgeStopLabel: text('Bến cuối, trước mâm xoay', [42, 58]),
    featuredDishes: list(
      'Ba món nướng trên sông',
      group('Món', {
        id: fixed(['hau-sua', 'so-huyet', 'vem-xanh']),
        num: fixed(/^\d\d$/),
        origin: text('Nơi có món', [26, 38]),
        title: text('Tên món', [32, 56]),
        poeticLine: text('Mô tả', [270, 330]),
        marginalNote: text('Mùa vụ, vị đặc trưng', [110, 140]),
        frames: list(
          'Bốn ảnh lúc nấu, theo thứ tự chín dần',
          group('Ảnh', { image: image('Ảnh', { ratio: '1:1', size: 1000 }), alt: alt() }),
          [4, 4],
          { hint: 'Bốn ảnh chồng lên nhau nên phải chụp cùng một góc, đĩa nằm cùng một chỗ. Đổi thì đổi cả bốn.', title: (it) => it.alt?.vi, thumb: (it) => it.image }
        ),
        watermark: text('Chữ mờ chạy phía sau', [90, 110], { hint: 'Viết hoa, kết thúc bằng dấu · và một dấu cách.', keepEnd: true }),
        fieldPrints: list(
          'Hai ảnh nơi có món',
          group('Ảnh', { src: image('Ảnh', { ...PHOTO, size: 900 }), alt: alt(), caption: text('Chữ dưới ảnh', [22, 32]) }),
          [2, 2],
          { title: (it) => it.caption?.vi, thumb: (it) => it.src }
        ),
      }),
      [3, 3],
      { title: (it) => it.title?.vi, about: (it) => it.origin?.vi, thumb: (it) => it.frames?.[3]?.image }
    ),
    landSpread: group('Mâm xoay', {
      riverTitle: text('Tiêu đề', [32, 38]),
      riverLead: text('Câu dẫn', [160, 180], { hint: 'Chỉ hiện ở bản giảm chuyển động.' }),
      wheelWatermark: text('Chữ mờ phía sau mâm', [160, 200], { hint: 'Viết hoa tên các món, kết thúc bằng dấu · và một dấu cách.', keepEnd: true }),
      dishes: wheelDishes,
    }),
  }),

  customsSection: group('Phong tục', {
    kicker: text('Dòng nhỏ trên tiêu đề', [28, 32]),
    heading: text('Tiêu đề', [64, 78]),
    caption: text('Nhãn trên ảnh cổng Nhà Lớn', [84, 92]),
    quoteSource: text('Nguồn của câu trích', [40, 50]),
  }),

  customsRitual: group('Ba cảnh', {
    threshold: group('Ngưỡng cửa', {
      image: fixed(/^\/images\/places\/nha-lon-gate\.webp$/), // dấu chân, ô cửa đo theo đúng ảnh này
      imageAlt: alt(),
      kicker: text('Dòng nhỏ', [30, 32]),
      script: text('Câu viết tay', [32, 46]),
      note: text('Đoạn dẫn', [130, 160]),
      clogsNote: text('Chữ cạnh đôi guốc', [18, 22]),
    }),
    hall: group('Chánh điện', {
      kicker: text('Dòng nhỏ', [22, 24]),
      title: text('Tiêu đề', [42, 56]),
      silence: text('Câu hiện ra khi đã soi đủ bốn tấm', [84, 110]),
    }),
    casket: group('Áo quan tre', {
      kicker: text('Dòng nhỏ', [30, 30]),
      title: text('Tiêu đề', [36, 40]),
      steps: list(
        'Bốn đoạn kể',
        group('Đoạn', { tag: text('Tên đoạn', [14, 22]), text: text('Nội dung', [170, 205]) }),
        [4, 4],
        { title: (it) => it.tag?.vi }
      ),
      loopOut: text('Chữ trên vòng đi', [22, 30]),
      loopBack: text('Chữ trên vòng về', [18, 24]),
      stat: text('Dòng cuối', [40, 48]),
    }),
    farewell: group('Ra về', { note: text('Chữ cạnh đôi guốc lúc ra về', [26, 28]) }),
  }),

  customsPillars: list(
    'Bốn nếp sống',
    group('Tấm bảng', { num: fixed(/^\d\d$/), title: text('Tiêu đề', [52, 82]), detail: text('Nội dung', [160, 220]) }),
    [4, 4],
    { title: (it) => it.title?.vi }
  ),

  heritageQuote: text('Câu trích', [210, 250]),

  siteFooter: group('Chân trang', {
    colophonLeft: text('Dòng cuối, vế đầu', [34, 36]),
    colophonRight: text('Dòng cuối, vế sau', [34, 36]),
    copyright: text('Dòng bản quyền', [90, 110]),
    festivals: list(
      'Các ngày lễ',
      group('Ngày lễ', {
        id: fixed(slug),
        name: text('Tên lễ', [28, 44], { hint: 'Nằm giữa câu “Còn 12 ngày tới lễ Trùng Cửu” nên viết thường chữ “lễ”.' }),
        lunarDay: number('Ngày âm lịch', 1, 30, { step: 1 }),
        lunarMonth: number('Tháng âm lịch', 1, 12, { step: 1 }),
      }),
      [0, 8],
      { keyBy: 'id', noun: 'ngày lễ', title: (it) => it.name?.vi, blank: () => ({ id: newId(), lunarDay: 1, lunarMonth: 1 }) }
    ),
    shipMessage: lines('Lời hẹn con tàu viết trên mặt sông', 2, [32, 50]),
    seal: group('Con dấu', {
      ringText: text('Chữ vòng quanh', [38, 44], { hint: 'Viết hoa, các cụm cách nhau bằng dấu •' }),
      centerTitle: plain('Chữ lớn ở giữa', 10),
      centerSub: text('Chữ nhỏ ở giữa', [13, 13]),
    }),
  }),

  waypoints,
});

// ---------- Cách chia mục trong trang quản trị ----------
// Xếp theo thứ tự khách cuộn trang. shared: phần dùng chung, không nằm ở một chỗ trên trang.
// about: một câu giới thiệu. cover: ảnh đầu mục, là đường dẫn ảnh hoặc ô ảnh trong nội dung.
// blocks[].paths: các ô thuộc khối đó. at: chỗ tương ứng trên trang để khung xem thử cuộn tới
//   sel  phần tử trên trang, p  đã cuộn được mấy phần của cảnh ghim (0 → 1)
//   item(i, n)  cho danh sách: phần tử thứ i ứng với chỗ nào
//   click  [phần tử, thứ mấy] phải bấm trước thì chỗ đó mới hiện ra
const along = (sel) => ({ sel, item: (i, n) => ({ sel, p: n > 1 ? i / (n - 1) : 0 }) });
const DIORAMA = { click: ['.flp-view-pill', 1], sel: '.fd-section' };

export const SECTIONS = [
  {
    id: 'dau-trang',
    title: 'Đầu trang',
    about: 'Màn đầu tiên khách thấy khi mở trang.',
    cover: 'hero.image',
    blocks: [
      { title: 'Lời mở đầu', paths: ['hero.kicker', 'hero.titleLeft', 'hero.titleRight', 'hero.scriptSub', 'hero.desc'], at: { sel: '.hero-stage' } },
      { title: 'Hai nút bấm', paths: ['hero.ctaStart', 'hero.ctaItineraryLine1', 'hero.ctaItineraryLine2'], at: { sel: '.hero-stage' } },
      { title: 'Ảnh nền', paths: ['hero.image', 'hero.bgAlt'], at: { sel: '.hero-stage' } },
      { title: 'Ảnh kẹp và con dấu', paths: ['hero.polaroids', 'hero.sealBottom'], at: { sel: '.hero-stage' } },
      { title: 'Dải mục lục', note: 'Hiện ra ở cuối phần đầu trang khi bắt đầu cuộn.', paths: ['hero.highlights'], at: { sel: '.pin-spacer', p: 0.72 } },
    ],
  },
  {
    id: 'thong-tin',
    title: 'Thông tin chung',
    about: 'Vị trí, diện tích và bốn con số về xã đảo.',
    cover: 'generalInfo.portalImage',
    blocks: [
      { title: 'Mở đầu chương', paths: ['generalInfo.kicker', 'generalInfo.portalTitleLines', 'generalInfo.portalLead', 'generalInfo.portalImage', 'generalInfo.portalCaption', 'generalInfo.portalImageAlt'], at: { sel: '.ch1-portal-stage', p: 0.95 } },
      { title: 'Vị trí và bốn con số', paths: ['generalInfo.contextNote', 'generalInfo.stats'], at: { sel: '.ch1-ledger-band' } },
    ],
  },
  {
    id: 'lich-su',
    title: 'Lịch sử',
    about: 'Bốn mốc từ năm 1900 đến khi dựng Nhà Lớn, kèm phim 3D và cảnh giấy cắt.',
    cover: 'generalInfo.formationLowPoly.beats.3.photo',
    blocks: [
      { title: 'Sổ tay bốn mốc', note: 'Tên mốc, thời gian và nội dung cũng dùng cho phim 3D.', paths: ['generalInfo.formationLowPoly.beats'], at: along('.fhx') },
      { title: 'Điểm bấm trong phim 3D', note: 'Muốn xem: bấm “Khám phá ở góc nhìn khác” trong khung xem thử, cuộn tới cuối phim.', paths: ['generalInfo.formationLowPoly.hotspots'], at: { sel: '.fhx', p: 1 } },
      { title: 'Cách xem thứ hai: cảnh giấy cắt', note: 'Hiện khi khách bấm số 2 ở góc phần lịch sử.', paths: ['generalInfo.formationDiorama'], at: { ...DIORAMA, item: (i) => ({ ...DIORAMA, p: [0.08, 0.32, 0.53, 0.73, 0.94][i] }) } },
    ],
  },
  {
    id: 'du-lich',
    title: 'Du lịch',
    about: 'Điểm hấp dẫn, lịch trình một ngày, lối vào bản đồ và cảnh hoàng hôn.',
    cover: 'tourismSection.sunset.image',
    blocks: [
      { title: 'Mở đầu chương', paths: ['tourismSection.kicker', 'tourismSection.heading', 'tourismSection.lead'], at: { sel: '#chapter-03' } },
      { title: 'Ba con số', paths: ['tourismMetrics'], at: { sel: '.tourism-metrics-row' } },
      { title: 'Ba tấm ảnh lớn', paths: ['tourismTriptych'], at: { sel: '.tourism-triptych', item: (i) => ({ sel: '.tourism-triptych', click: ['.tourism-triptych-panel', i] }) } },
      { title: 'Lịch trình một ngày', paths: ['tourismSection.itineraryKicker', 'dayItinerary'], at: { sel: '.print-timetable' } },
      { title: 'Ô mở bản đồ', paths: ['tourismSection.portal'], at: { sel: '.tourism-map-portal' } },
      { title: 'Cảnh hoàng hôn', paths: ['tourismSection.sunset'], at: { sel: '#act-sunset' } },
    ],
  },
  {
    id: 'am-thuc',
    title: 'Ẩm thực',
    about: 'Ba món nướng trên sông và mâm xoay các món trên bờ.',
    cover: 'culinaryShowcase.featuredDishes.0.frames.3.image',
    blocks: [
      { title: 'Mở đầu chương', paths: ['culinaryShowcase.sectionKicker', 'culinaryShowcase.sectionTitle'], at: { sel: '#chapter-04' } },
      { title: 'Ba món nướng trên sông', paths: ['culinaryShowcase.featuredDishes'], at: { sel: '.culinary-par-rows', item: (i) => ({ sel: '.culinary-par-row', nth: i }) } },
      { title: 'Chữ nhỏ dọc đường sông', paths: ['culinaryShowcase.riverStops', 'culinaryShowcase.bridgeStopLabel', 'culinaryShowcase.seasonLabel', 'culinaryShowcase.hoverHint'], at: { sel: '.culinary-par-rows' } },
      { title: 'Mâm xoay', note: 'Thêm được món mới. Món mới không có tranh vẽ hai bên lề như năm món đầu.', paths: ['culinaryShowcase.landSpread'], at: along('.wheel-scene') },
    ],
  },
  {
    id: 'phong-tuc',
    title: 'Phong tục',
    about: 'Ba cảnh ở Nhà Lớn, bốn nếp sống và câu trích.',
    cover: 'customsRitual.threshold.image',
    blocks: [
      { title: 'Mở đầu chương', paths: ['customsSection.kicker', 'customsSection.heading'], at: { sel: '#chapter-05' } },
      { title: 'Cảnh ngưỡng cửa', note: 'Ảnh cổng không đổi được vì dấu chân và ô cửa vẽ khớp theo ảnh.', paths: ['customsRitual.threshold', 'customsSection.caption'], at: { sel: '.cr-gate', p: 0.6 } },
      { title: 'Cảnh chánh điện', paths: ['customsRitual.hall', 'customsPillars'], at: { sel: '.cr-hall', item: (i) => ({ sel: '.cr-board', nth: i }) } },
      { title: 'Cảnh áo quan tre', paths: ['customsRitual.casket'], at: { sel: '.cr-wax', p: 0.1, item: (i) => ({ sel: '.cr-wax', p: [0.14, 0.44, 0.69, 0.92][i] }) } },
      { title: 'Câu trích và con dấu', paths: ['heritageQuote', 'customsSection.quoteSource', 'customsRitual.farewell', 'siteFooter.seal'], at: { sel: '.cr-quote', p: 0.98 } },
    ],
  },
  {
    id: 'chan-trang',
    title: 'Chân trang',
    about: 'Ngày lễ âm lịch, lời hẹn của con tàu, dòng bản quyền.',
    cover: '/images/places/industry-bridge.webp',
    blocks: [
      { title: 'Ngày lễ âm lịch', note: 'Trang đếm ngày tới lễ gần nhất ở ô “Long Sơn lúc này”.', paths: ['siteFooter.festivals'], at: { sel: '.monograph-footer' } },
      { title: 'Lời hẹn của con tàu', paths: ['siteFooter.shipMessage'], at: { sel: '.monograph-footer' } },
      { title: 'Dòng cuối trang', paths: ['siteFooter.colophonLeft', 'siteFooter.colophonRight', 'siteFooter.copyright'], at: { sel: '.monograph-footer__base' } },
    ],
  },
  {
    id: 'ban-do',
    title: 'Bản đồ',
    about: 'Vị trí, ảnh và câu chuyện của từng điểm du lịch.',
    cover: '/long-son-map/tiles/overview.webp',
    shared: true,
    view: 'map',
    blocks: [{ title: 'Các điểm trên bản đồ', paths: ['waypoints'], at: { map: true, item: (i) => ({ map: true, point: i }) } }],
  },
  {
    id: 'nhan-dien',
    title: 'Tên và liên kết',
    about: 'Tên trang, logo, menu và các kênh mạng xã hội.',
    cover: '/images/places/nui-nua-horizon.webp',
    shared: true,
    blocks: [
      { title: 'Tên và logo trên thanh menu', paths: ['brand'], at: { sel: '.hero-stage' } },
      { title: 'Tên bốn chương trên menu', paths: ['navChapters'], at: { sel: '.hero-stage' } },
      { title: 'Mạng xã hội và khảo sát', note: 'Kênh nào để trống đường dẫn thì nút của kênh đó không hiện.', paths: ['socialLinks'], at: { sel: '.hero-stage' } },
    ],
  },
];
