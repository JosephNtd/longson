// Bản tiếng Anh của longSonStory.js: CHỈ chứa phần chữ.
// Ảnh, đường dẫn, số liệu camera... lấy từ file tiếng Việt qua hàm overlay()
// (src/shared/overlay.js), nên khi đổi ảnh chỉ cần sửa một chỗ.
// Cấu trúc và THỨ TỰ phần tử trong mảng phải khớp file tiếng Việt.
//
// Quy ước dịch (đã chốt 23/12/2026, chi tiết ở docs/phan-tich-chi-tiet.md, mục Song ngữ):
// - Tên riêng giữ nguyên dấu: Long Sơn, Gò Găng, Chà Và, Bà Trao, Ông Trần, Lê Văn Mưu,
//   Nhà Lớn, Nhà Thánh, Ghe Sấm. "Núi Nứa" → "Nứa Mountain", "sông Chà Và" → "the Chà Và River".
// - Thuật ngữ văn hoá giữ tiếng Việt và giải thích kèm khi cần: áo bà ba, bao quan (quan tài tre
//   dùng chung), Vía Ông Trần (Ông Trần’s feast day), Trùng Cửu (the Double Ninth festival).
// - "Đạo Ông Trần" → "the Ông Trần faith". Không dùng "sect" hay "cult" (sắc thái miệt thị).
// - "Biển Đông" → "the East Sea". Tên đường Hoàng Sa – Trường Sa giữ nguyên.
// - Ngày âm lịch viết rõ: "20th day of the 2nd lunar month".
// - Chính tả Anh–Anh (centre, flavour, honour) cho khớp nút cờ Anh.
// - Không thêm hay bớt sự kiện so với bản tiếng Việt.

export const NAV_CHAPTERS = [
  { "label": "Overview", "fullTitle": "General information" },
  { "label": "Tourism", "fullTitle": "Tourism development" },
  { "label": "Cuisine", "fullTitle": "Local cuisine" },
  { "label": "Customs", "fullTitle": "Customs and traditions" }
];

export const SITE_BRAND = {
  "slogan": "Community-based tourism",
  "orgLogos": [
    { "alt": "Emblem of the Ho Chi Minh Communist Youth Union" }
    // Logo Hội (khi có): { "alt": "Emblem of the Vietnam Students’ Association" }
  ]
};

export const SOCIAL_LINKS = [
  {},
  {},
  {},
  { "label": "Feedback survey" }
];

export const HERO_DATA = {
  "tagline": "An island commune of Ho Chi Minh City, about two hours from the city centre via the Chà Và Bridge.",
  "exploreLabel": "Explore",
  "expandedQuote": "An island commune between three river branches, home to the century-old Nhà Lớn (‘Great House’), mangrove forests and rows of floating oyster rafts.",
  "bgAlt": "A wooden boat cutting through the waves on a wide river in Long Sơn island commune",
  "highlights": [
    {
      "kicker": "OVERVIEW",
      "title": "General information",
      "sub": "An island commune set between three great river branches"
    },
    {
      "kicker": "EXPERIENCES",
      "title": "Tourism development",
      "sub": "The Nhà Lớn heritage, river life and mangrove ecology"
    },
    {
      "kicker": "SPECIALITIES",
      "title": "Local cuisine",
      "sub": "Flavours of the Chà Và estuary & the foot of Nứa Mountain"
    }
  ]
};

export const GENERAL_INFO_DATA = {
  "kicker": "01 · General information",
  "portalTitleLines": [
    "An island apart from the city,",
    "but never apart from the current."
  ],
  "portalCaption": "Small creeks and belts of mangrove surround Long Sơn island commune.",
  "portalLead": "Once you come down off the Chà Và Bridge, an island commune of about 92 km² opens up, with three rare layers of terrain: Nứa Mountain at its back, mangrove forest all around and great rivers on three sides.",
  "contextNote": "Located at the south-western gateway (within the expanded Ho Chi Minh City), Long Sơn is made up of two main islands, Long Sơn and Gò Găng: separate enough to keep a slow pace of life, yet directly connected to the marine economic region of Southeast Vietnam.",
  "stats": [
    {
      "value": "~92 km²",
      "label": "Total area of the island commune (Long Sơn & Gò Găng)"
    },
    {
      "value": "Mt Nứa · 138 m",
      "label": "The eastern anchor that shields the island from sea winds"
    },
    {
      "value": "3 rivers",
      "label": "The Chà Và, Rạng and Dinh rivers wrap around the island"
    },
    {
      "value": "~88 km · 2 hrs",
      "label": "From central Ho Chi Minh City via National Route 51 & the Chà Và Bridge"
    }
  ],
  "milestones": [
    {
      "era": "Before 1900",
      "title": "An untouched, isolated mangrove land",
      "summary": "Between three brackish river branches there were only dense belts of mangrove forest and a few scattered fishing hamlets that lived by the tides."
    },
    {
      "era": "1900 – 1910",
      "title": "The footsteps of Ông Trần’s land clearing",
      "summary": "Lê Văn Mưu (Ông Trần) led a group of people from the Mekong Delta to the foot of Nứa Mountain, founded Bà Trao hamlet and built Nhà Lớn (‘Great House’, 1910) as the root of the community."
    },
    {
      "era": "From the Chà Và Bridge to today",
      "title": "Ending the isolation, joined to the mainland",
      "summary": "The Chà Và and Gò Găng bridges opened up the Hoàng Sa – Trường Sa road, linking the island to the mainland while keeping its native calm."
    }
  ],
  "portalImageAlt": "Small creeks and deep-green belts of mangrove surrounding Long Sơn island commune",
  "timelineKicker": "History of Long Sơn · Scroll through each period",
  "timelineBadgeLeft": "LONG SƠN CHRONICLE",
  "timelineBadgeRight": "1900 – TODAY",
  "dossierCtaLabel": "Read the full local gazetteer & history dossier",
  "formationDiorama": {
    "kicker": "History of Long Sơn · Through time",
    "title": "How the island commune took shape",
    "scrollHint": "Scroll to glide the camera through five chapters of history",
    "beats": [
      {
        "era": "Before 1900",
        "title": "A wild mangrove island between three river branches",
        "caption": "Surrounded by the Chà Và, Rạng and Dinh rivers, the land at the foot of Nứa Mountain was once nothing but thick mangrove forest, flocks of egrets on the wing and a few scattered fishing hamlets.",
        "alt": "Ink-wash painting of the untouched mangrove island of Long Sơn before 1900"
      },
      {
        "era": "1900",
        "title": "Ông Trần’s boats land at the foot of Nứa Mountain",
        "caption": "After many years taking refuge in the Southeast, Lê Văn Mưu (Ông Trần, a native of Hà Tiên) and about 20 members of his clan sailed in a fleet of sailboats, among them the Ghe Sấm, and drifted to this wild island.",
        "alt": "Ink-wash painting of Ông Trần’s people sailing to the foot of Nứa Mountain"
      },
      {
        "era": "1900 – 1929",
        "title": "Founding Bà Trao hamlet and raising the Nhà Lớn complex",
        "caption": "Ông Trần’s clan and people from all over built the first wooden stilt houses and founded Bà Trao hamlet. From 1910 to 1929 the Nhà Lớn complex gradually took shape on the slopes of Nứa Mountain as the root of the community.",
        "alt": "Ink-wash painting of villagers building Bà Trao hamlet and the Nhà Lớn Long Sơn complex"
      },
      {
        "era": "2011",
        "title": "The Chà Và Bridge is completed, joining the island to the mainland",
        "caption": "The Chà Và Bridge, more than 1.1 km long, and the Gò Găng Bridge opened at the end of 2011, creating a road link between the island commune and the mainland and ending more than a century of isolation.",
        "alt": "Ink-wash painting of the Chà Và Bridge spanning the river to link Long Sơn with the mainland",
        "miniPhotos": [
          { "label": "Mangrove creek" },
          { "label": "Nhà Lớn gate" },
          { "label": "Chà Và oyster rafts" },
          { "label": "A bridge between shores" }
        ]
      },
      {
        "era": "Today",
        "title": "Industrial parks and seaports beside native green space",
        "caption": "Petrochemical complexes and ports rise on the downstream edge, standing side by side with the Nhà Lớn way of life and the green of Nứa Mountain.",
        "alt": "Ink-wash panorama of the industrial park and seaport along Long Sơn island"
      }
    ]
  },
  "formationLowPoly": {
    "scrollHint": "Scroll to continue",
    "beats": [
      {
        "era": "Before 1900",
        "title": "A wild mangrove island between three river branches",
        "caption": "Surrounded by the Chà Và, Rạng and Dinh rivers, the land at the foot of Nứa Mountain was once nothing but thick mangrove forest and a few scattered fishing hamlets.",
        "photoAlt": "Mangrove forest and the three river branches of Long Sơn in the early-morning mist"
      },
      {
        "era": "1900",
        "title": "Ông Trần’s boats land at the foot of Nứa Mountain",
        "caption": "After many years taking refuge in the Southeast, Lê Văn Mưu (Ông Trần, a native of Hà Tiên) and about 20 members of his clan travelled by sailboat, among them the Ghe Sấm, and drifted to this wild island.",
        "photoAlt": "A fleet of wooden sailboats heading for the foot of Nứa Mountain"
      },
      {
        "era": "1901 – 1909",
        "title": "Clearing the land and founding Bà Trao hamlet",
        "caption": "Ông Trần’s clan and settlers from many places built the first wooden stilt houses, cleared fields, made salt and fished along the shore. That small settlement gradually became Bà Trao hamlet, the old name of Long Sơn commune.",
        "photoAlt": "Wooden stilt houses along a mangrove creek and the first salt fields of the settlement"
      },
      {
        "era": "1910 – 1929",
        "title": "Building the Nhà Lớn Long Sơn complex",
        "caption": "In 1910 Ông Trần began building the Nhà Thánh (sanctuary hall), then expanded it over almost two decades into the Nhà Lớn (‘Great House’) complex: the centre of community life and of the islanders’ way of living, built on loyalty and mutual care.",
        "photoAlt": "Rows of wooden pillars and yin-yang tiled roofs at Nhà Lớn Long Sơn"
      }
    ],
    "hotspots": [
      {
        "label": "Nhà Lớn Long Sơn",
        "era": "1910 – 1929",
        "detail": "Begun with the Nhà Thánh in 1910, the complex was built of precious timber and yin-yang roof tiles in the traditional Southern style, with temple buildings, a community hall, a school and rows of houses for residents."
      },
      {
        "label": "Bà Trao stilt houses",
        "era": "1901 – 1909",
        "detail": "The first stilt houses stood high on wooden posts above the rising and falling tides, roofed with airy nipa-palm thatch and linked by small wooden walkways between the clan’s households."
      },
      {
        "label": "Ghe Sấm, a wooden boat with a leaf sail",
        "era": "1900",
        "detail": "This wooden sailboat carried about 20 members of Ông Trần’s clan, with farm tools and food, across the sea mouths of the Southeast to clear the land at the foot of Nứa Mountain."
      }
    ]
  }
};

export const TOURISM_SECTION = {
  "kicker": "02 · Tourism development",
  "heading": "From local appeal to a green tourism vision for 2030",
  "lead": "About two hours from Ho Chi Minh City via National Route 51 and the Chà Và Bridge, Long Sơn is moving towards community-based tourism tied to conservation: keeping the traditions of Nhà Lớn, widening craft-village experiences and protecting the mangrove buffer zone.",
  "itineraryKicker": "A suggested slow day on the island",
  "portal": {
    "kicker": "Long Sơn island map",
    "title": "Discover the stops",
    "desc": "A few interesting places to visit in Long Sơn"
  },
  "sunset": {
    "alt": "A copper-toned sunset settling over a row of raft houses by the river",
    "kicker": "Sustainable tourism · Chà Và River",
    "headlineLines": [
      "The river runs full,",
      "and the raft-house lights come on."
    ],
    "prose": "Keeping quiet space for the mangroves and the water is how Long Sơn creates its own appeal amid the wave of coastal urbanisation.",
    "moments": [
      "17:30 · High tide peaks",
      "18:15 · The raft village lights up",
      "19:00 · Back to the city over the Chà Và Bridge"
    ]
  }
};

export const TOURISM_METRICS = [
  {
    "value": "15,000 – 20,000+",
    "label": "Visitors at each Vía Ông Trần festival (20th day of the 2nd lunar month) and Trùng Cửu, the Double Ninth (9th day of the 9th lunar month)"
  },
  {
    "value": "~90 ha",
    "label": "Of salt fields in the dry season (9th to 3rd lunar month)"
  },
  {
    "value": "~2 hrs",
    "label": "From Ho Chi Minh City via National Route 51 & the Chà Và Bridge, ideal for a weekend trip"
  }
];

export const TOURISM_TRIPTYCH = [
  {
    "tabLabel": "01 · Existing appeal",
    "kicker": "Present · A local foundation",
    "title": "From the Nhà Lớn heritage to the estuary raft villages",
    "summary": "The wooden Nhà Lớn complex (~2 ha) welcomes tens of thousands of pilgrims at every major festival with free vegetarian meals and a place to rest; beyond it lie the oyster-farming raft villages on the Chà Và River, ~90 ha of dry-season salt fields and the peaceful setting around Nứa Mountain and Mang Cá Lake.",
    "highlight": "Its community traditions are kept whole, free from mass commercialisation.",
    "imageAlt": "The three-entrance gate of the Nhà Lớn Long Sơn heritage complex at the foot of Nứa Mountain"
  },
  {
    "tabLabel": "02 · Wider experiences",
    "kicker": "Shifting · From “lunch stop” to “staying on”",
    "title": "Walk with salt farmers, haul oyster cages and stay in garden homes",
    "summary": "Instead of just eating seafood on a raft and leaving the same day, Long Sơn tourism is building a chain of experiences rooted in real local life: mornings in the salt fields as crystals form in the sun, midday hauling oyster cages with the raft owners, afternoons paddling a small boat through the mangrove creeks or walking the slopes of Nứa Mountain, and nights at a garden homestay.",
    "highlight": "Turning the livelihoods of fishers and salt farmers into natural experiences.",
    "imageAlt": "Oyster-farming raft houses along the Chà Và River welcoming visitors"
  },
  {
    "tabLabel": "03 · Vision 2030",
    "kicker": "Direction · Culture – Ecology – Livelihoods",
    "title": "Community ownership and a protected green buffer",
    "summary": "The long-term direction puts local people at the centre as providers of small- to medium-scale services and favours green tourism with as little concrete as possible. The mangrove belts along the three river branches are strictly protected as an ecological buffer, kept separate from the industrial zone, linking conservation with carbon absorption.",
    "highlight": "Keeping the natural green belt along the river mouth.",
    "imageAlt": "The mangrove ecosystem along the rivers of Long Sơn"
  }
];

export const DAY_ITINERARY = [
  {
    "title": "Leave Ho Chi Minh City by expressway / National Route 51",
    "detail": "Cross the Gò Găng and Chà Và bridges and reach the island commune in about 2 hours."
  },
  {
    "title": "Nhà Lớn Long Sơn & the salt fields",
    "detail": "Visit the old wooden complex at the foot of Nứa Mountain; stop by the salt fields if you come in the dry season."
  },
  {
    "title": "Take a boat out to the Chà Và River raft village",
    "detail": "See the oyster cages and have a seafood lunch right on the wooden deck in the middle of the river."
  },
  {
    "title": "Mangrove creeks, Mang Cá Lake & sunset",
    "detail": "Walk or paddle a small boat around the mangrove forest and watch evening fall over the river landing."
  }
];

export const CULINARY_SHOWCASE = {
  "sectionKicker": "03 · Local cuisine",
  "sectionTitle": "Flavours of the Chà Và estuary & the foot of Nứa Mountain",
  "marqueeText": "CHÀ VÀ MILK OYSTERS · BLOOD COCKLES IN TAMARIND SAUCE · GREEN MUSSELS GRILLED WITH LEMONGRASS · SUN-DRIED CÁ DỨA · GRILLED CHICKEN WITH BAMBOO-TUBE RICE · ",
  "featuredDishes": [
    {
      "origin": "Raft cages on the Chà Và River",
      "title": "Grilled milk oysters with scallion oil",
      "poeticLine": "Oysters raised naturally on estuary silt are shucked on the spot, straight from the cage. They go onto a charcoal grill until the edges just firm up, then get a drizzle of sizzling scallion oil and a sprinkle of crispy fried shallots, crushed peanuts and slices of red chilli, to be eaten hot in the river breeze.",
      "marginalNote": "The dry season, from the 11th to the 4th lunar month, is when the oysters are at their plumpest and sweetest.",
      "frames": [
        { "alt": "Long Sơn milk oysters, freshly shucked" },
        { "alt": "Milk oysters on the charcoal grill with the first layer of scallion oil" },
        { "alt": "Milk oysters sizzling with scallion oil and golden fried shallots" },
        { "alt": "Grilled milk oysters with scallion oil and peanuts, served with Vietnamese coriander and lime" }
      ],
      "watermark": "CHÀ VÀ RIVER MILK OYSTERS · SILTY BRACKISH WATER · CHÀ VÀ RIVER MILK OYSTERS · ",
      "fieldPrints": [
        {
          "alt": "Oyster-farming raft village on the Chà Và River, Long Sơn",
          "caption": "Raft cages on the Chà Và"
        },
        {
          "alt": "Fresh Long Sơn milk oysters, just shucked",
          "caption": "Fresh oysters on the raft"
        }
      ]
    },
    {
      "origin": "Estuary mudflats",
      "title": "Grilled blood cockles with tamarind sauce",
      "poeticLine": "Blood cockles from Long Sơn’s mudflats are large and meaty. The raft cooks grill them only until just done so the sweet red juices stay inside, then coat them in a smooth tamarind and garlic glaze, add crispy fried shallots, peanuts and Vietnamese coriander, and serve them with salt, pepper and lime for dipping.",
      "marginalNote": "The cockle meat is naturally crunchy and sweet, balanced by the gentle sourness of tamarind and the aroma of fried shallots.",
      "frames": [
        { "alt": "Fresh Chà Và blood cockles opened on the half shell" },
        { "alt": "Blood cockles lightly grilled over charcoal" },
        { "alt": "Blood cockles coated in smooth tamarind-garlic sauce and fried shallots" },
        { "alt": "Finished grilled blood cockles in tamarind sauce with peanuts and Vietnamese coriander" }
      ],
      "watermark": "MUDFLAT BLOOD COCKLES · TAMARIND & FRIED SHALLOTS · MUDFLAT BLOOD COCKLES · ",
      "fieldPrints": [
        {
          "alt": "Mudflats and the raft houses of Long Sơn at high tide",
          "caption": "Estuary raft houses"
        },
        {
          "alt": "Brackish water at the Chà Và estuary",
          "caption": "High tide on the Chà Và"
        }
      ]
    },
    {
      "origin": "Wooden posts around the raft houses",
      "title": "Grilled green mussels with lemongrass and scallion oil",
      "poeticLine": "Green mussels cling naturally to the rows of wooden posts in the brackish water, their orange-gold flesh pleasantly chewy and firm. Warmed on the charcoal grill with a few thin slices of lemongrass, the lemongrass oil blends with scallion oil and roasted peanuts into an aroma unique to meals on the raft deck.",
      "marginalNote": "Firm flesh with a clean, sweet finish and a hint of fresh lemongrass and Thai basil.",
      "frames": [
        { "alt": "Long Sơn green mussels on the half shell, showing orange-gold flesh" },
        { "alt": "Green mussels warming with fresh lemongrass slices and scallion oil" },
        { "alt": "Green mussels sizzling with scallion oil and crispy fried shallots" },
        { "alt": "Grilled green mussels with lemongrass and scallion oil, topped with peanuts and Thai basil" }
      ],
      "watermark": "RAFT-POST GREEN MUSSELS · FRESH LEMONGRASS & SCALLION OIL · RAFT-POST GREEN MUSSELS · ",
      "fieldPrints": [
        {
          "alt": "Mangrove roots and the brackish waters of Long Sơn",
          "caption": "Mangrove roots, brackish water"
        },
        {
          "alt": "The mangrove ecosystem along the rivers of Long Sơn",
          "caption": "A Long Sơn mangrove creek"
        }
      ]
    }
  ],
  "landSpread": {
    "chicken": {
      "horizonAlt": "Green forested slopes at the foot of Nứa Mountain and kitchen smoke rising from a Long Sơn garden home",
      "title": "Up onto the slopes at the foot of Nứa Mountain",
      "dishTitle": "Long Sơn grilled chicken & bamboo-tube rice",
      "dishNote": "Free-range chicken with crackling golden skin, eaten hot with bamboo-tube rice and hand-pounded chilli-lime salt under the fruit trees.",
      "imageAlt": "Long Sơn grilled chicken with crisp golden skin, served with rice cooked in bamboo tubes",
      "prose": "Leaving the water for the slopes below Nứa Mountain, the smell of kitchen smoke turns into the aroma of free-range chicken grilled over charcoal. The skin is golden, the meat firm, eaten with soft, fragrant rice cooked in fresh bamboo tubes (cơm lam) and a small bowl of hand-pounded chilli-lime salt.",
      "tag": "Foot of Nứa Mountain",
      "callouts": [
        {
          "label": "Free-range chicken from the foot of Nứa Mountain",
          "sub": "Charcoal-grilled for crisp golden skin"
        },
        {
          "label": "Rice cooked in fresh bamboo tubes",
          "sub": "Soft, fragrant sticky rice infused with young bamboo"
        }
      ]
    },
    "riverTitle": "A meal beside the brackish water",
    "riverLead": "Beyond seafood on the charcoal grill, a meal in Long Sơn carries on with the simple, rustic dishes of the Chà Và and Dinh rivers.",
    "riverNotes": [
      {
        "tag": "Floating-raft starter",
        "name": "Mullet salad with toasted rice powder & wild greens",
        "imageAlt": "Mullet salad tossed with toasted rice powder, served with wild greens and first-press fish sauce",
        "detail": "Fresh mullet is filleted and briefly cured in lime, tossed with fragrant toasted rice powder (thính), then rolled in rice paper with đinh lăng leaves and young ambarella and dipped in first-press fish sauce (nước mắm nhĩ) with chilli and garlic.",
        "callouts": [
          {
            "label": "Estuary mullet cured in lime",
            "sub": "Filleted to keep its clean sweetness"
          },
          {
            "label": "Toasted rice powder & đinh lăng leaves",
            "sub": "Rolled in rice paper with young ambarella"
          },
          {
            "label": "First-press coastal fish sauce",
            "sub": "Gently salty, lifting the rice-powder aroma"
          }
        ]
      },
      {
        "tag": "A hot pot in the middle of the raft",
        "name": "Cobia hot pot with sour bamboo shoots",
        "imageAlt": "A steaming cobia hot pot with sour bamboo shoots on a wooden table",
        "detail": "Cobia raised in raft cages in flowing water has thick flesh, crisp skin and no fishy smell; it is simmered with tomato, pineapple or sour bamboo shoots and field water spinach.",
        "callouts": [
          {
            "label": "Cobia raised in flowing-water cages",
            "sub": "Thick, firm flesh and rich, crisp skin"
          },
          {
            "label": "Sour bamboo shoot & pineapple broth",
            "sub": "Gently sour, softening the richness of the fish"
          }
        ]
      },
      {
        "tag": "A windy afternoon at the estuary",
        "name": "Oyster & mung bean porridge in a clay pot",
        "imageAlt": "Oyster and mung bean porridge cooked in a clay pot, sprinkled with pepper and spring onion",
        "detail": "Porridge of toasted rice cooked with split mung beans and fresh milk oysters, finished with plenty of white pepper and spring onion: just right eaten hot on windy afternoons on the raft.",
        "callouts": [
          {
            "label": "Plump milk oysters straight from the cage",
            "sub": "Staying plump and sweet in the porridge"
          },
          {
            "label": "Toasted rice & mung beans in a clay pot",
            "sub": "Keeps warm through a windy river afternoon"
          }
        ]
      },
      {
        "tag": "Long Sơn home cooking",
        "name": "Cá dứa, sun-dried & clay-pot braised",
        "imageAlt": "Cá dứa braised in a clay pot and golden-fried sun-dried cá dứa",
        "detail": "Cá dứa is a smooth-skinned catfish living in brackish water rich in mangrove apples (trái bần) and grey mangroves (cây mắm); its white flesh is rich yet clean-tasting. Braised hot with pepper to eat with rice, or dried for a day in the sun to take home, it keeps its own sweetness.",
        "callouts": [
          {
            "label": "Brackish-water cá dứa that feed on mangrove apples",
            "sub": "Smooth white flesh with a delicate layer of fat"
          },
          {
            "label": "Dried for one day in the sea breeze",
            "sub": "Firm and chewy, a good gift to take home"
          },
          {
            "label": "Clay-pot braised in coconut caramel",
            "sub": "Deeply flavoured, eaten with hot rice"
          }
        ]
      }
    ],
    "wheelWatermark": "GRILLED CHICKEN & BAMBOO-TUBE RICE · MULLET SALAD · COBIA HOT POT · CLAY-POT OYSTER PORRIDGE · SUN-DRIED CÁ DỨA · "
  },
  "seasonLabel": "Season & signature taste",
  "hoverHint": "Drag across the plate to turn it",
  "dossierCtaLabel": "Read the Part 03 cuisine dossier",
  "riverStops": [
    "Down the Chà Và · High tide reaches the rafts",
    "Estuary mudflats · Green mussel posts"
  ],
  "bridgeStopLabel": "Docking at Chà Và · Ashore at the foot of Nứa Mountain"
};

export const CUSTOMS_SECTION = {
  "kicker": "04 · Customs and traditions",
  "heading": "The Ông Trần faith: a way of life beneath the yin-yang roofs of 1910",
  "imageAlt": "A corridor with yin-yang tiled roofs and ironwood pillars at Nhà Lớn Long Sơn",
  "caption": "National architectural and artistic relic · Nhà Lớn Long Sơn (Ông Trần Temple)",
  "quoteSource": "The Ông Trần faith · Long Sơn island commune",
  "dossierCtaLabel": "Read the detailed Part 04 dossier"
};

export const HERITAGE_QUOTE = "Amid all the change brought by new bridges, roads and industry, the people of Long Sơn still walk barefoot into the courtyard of Nhà Lớn, still offer visitors a free bowl of vegetarian rice, and keep equality to the very end of life.";

export const CUSTOMS_PILLARS = [
  {
    "title": "Black áo bà ba, hair in a bun & bare feet",
    "detail": "Followers of the Ông Trần faith dress simply and go barefoot within the grounds of Nhà Lớn, to keep the place pure and to stay in harmony with one another."
  },
  {
    "title": "Free vegetarian meals & no commercialisation",
    "detail": "Nhà Lớn is open freely all year round: no tickets, no hawkers inside, and visitors from afar are always welcome to share a meal offered with heartfelt kindness."
  },
  {
    "title": "The shared bamboo coffin",
    "detail": "A uniquely humane custom: the departed are carried to their rest in a single bamboo casing (bao quan) shared by the community, then buried simply, erasing the line between rich and poor."
  },
  {
    "title": "Vía Ông Trần (20th day, 2nd lunar month) & Trùng Cửu (9th day, 9th lunar month)",
    "detail": "The year’s two biggest festivals, Ông Trần’s feast day and the Double Ninth festival, bring together tens of thousands of locals and visitors from near and far to honour the forebears who opened up the island."
  }
];

export const CUSTOMS_RITUAL = {
  "threshold": {
    "imageAlt": "The gate of Nhà Lớn Long Sơn: a tiled roof, two red pillars bearing parallel sentences and a door open onto the grounds",
    "kicker": "At the threshold of Nhà Lớn",
    "script": "Head beneath the sky, feet upon the earth.",
    "note": "Followers of the Ông Trần faith go bareheaded, hair in a bun, feet bare. Like them, we leave our sandals behind before stepping inside.",
    "sandalsNote": "sandals left behind"
  },
  "hall": {
    "kicker": "Inside Nhà Lớn",
    "title": "Four ways of life, seen by the light of one candle",
    "silence": "No bells, no wooden fish, no chanted scriptures. People simply offer vegetarian rice in silence."
  },
  "casket": {
    "kicker": "The shared coffin",
    "title": "One coffin for the whole village",
    "steps": [
      {
        "tag": "Lồ ô bamboo",
        "text": "Its lid is woven from lồ ô bamboo and edged with bamboo; its base is a single wooden board. For more than a century, followers of the Ông Trần faith on Long Sơn have shared this one coffin."
      },
      {
        "tag": "Candle wax",
        "text": "Its deep red is not paint. People say the colour comes from melted candle wax."
      },
      {
        "tag": "Going and returning",
        "text": "A bereaved family comes to Nhà Lớn to receive the coffin for the laying-out. At the graveside, the body is lowered on strips of white cloth, and the coffin is carried back to Nhà Lớn."
      },
      {
        "tag": "Equal",
        "text": "Rich or poor, commoner or dignitary, all are equal on returning to the earth. The family is spared the expense, the funeral stays simple, and no more trees need be felled."
      }
    ],
    "loopOut": "received for the laying-out",
    "loopBack": "returned to Nhà Lớn",
    "stat": "More than 100 years · a thousand farewells"
  },
  "farewell": {
    "note": "sandals on, heading home"
  }
};

export const SITE_FOOTER = {
  "kicker": "Long Sơn island commune · Chà Và estuary",
  "headlineLines": [
    "Come to the island one day,",
    "and hear the river wind over the Chà Và Bridge."
  ],
  "prose": "About two hours by road from Ho Chi Minh City along National Route 51, Long Sơn is close enough for a day trip: oysters on a floating raft, a visit to Nhà Lớn and waiting for the sun to set over the water.",
  "mapCtaLabel": "View the destination map",
  "backToTopLabel": "Back to top",
  "colophonLeft": "Long Sơn · Ho Chi Minh City",
  "colophonRight": "Notes from the estuary",
  "copyright": "© 2026 Designed by the Youth Union & Students’ Association of Thu Duc College of Technology",
  "festivals": [
    { "name": "Vía Ông Trần" },
    { "name": "Trùng Cửu, the Double Ninth festival" }
  ],
  "postcards": [
    { "caption": "Chà Và River · Morning ebb tide" },
    { "caption": "Nhà Lớn · Foot of Nứa Mountain" }
  ],
  "seal": {
    "ringText": "LONG SƠN ISLAND COMMUNE • CHÀ VÀ ESTUARY •",
    "centerSub": "SINCE 1910"
  }
};

export const CHAPTER_DOSSIERS = {
  "chapter-01": {
    "kicker": "Gazetteer dossier · General information",
    "title": "Long Sơn: from land cleared by settlers to an island commune by the sea",
    "lead": "With a total area of about 92 km², Long Sơn brings together three layers of terrain: the high green slopes of Nứa Mountain, belts of mangrove along the creeks and the Chà Và – Gành Rái estuary.",
    "facts": [
      { "label": "Geography", "value": "Long Sơn Island & Gò Găng Island" },
      { "label": "Landmark terrain", "value": "Nứa Mountain (about 138 m high)" },
      { "label": "Surrounding waters", "value": "The Dinh, Rạng and Chà Và rivers" },
      { "label": "Hamlet founded", "value": "Around 1900 (Lê Văn Mưu)" }
    ],
    "sections": [
      {
        "heading": "A strategic position between the estuary and the East Sea",
        "text": "Before the Chà Và and Gò Găng bridges, residents and traders coming from the mainland all had to cross to the island by ferry or motorboat. That relative isolation helped Long Sơn keep its natural environment and its enduring community way of life for more than a century."
      },
      {
        "heading": "The legacy of the pioneer Ông Trần (Lê Văn Mưu)",
        "text": "In the early 20th century, Lê Văn Mưu (respectfully called Ông Trần by local people) brought his family and fellow countrymen from the Bảy Núi area (An Giang) to the foot of Nứa Mountain and founded Bà Trao hamlet. Nhà Lớn, begun in 1910, became the centre of cultural life, education and mutual support for the whole island."
      }
    ]
  },
  "chapter-03": {
    "kicker": "Planning dossier · Tourism development",
    "title": "Current state, planning challenges & the Long Sơn tourism vision for 2030",
    "lead": "Despite major advantages in its forest – mountain – river landscape and 15,000–20,000+ pilgrims in each major festival season, Long Sơn tourism still faces several planning problems that must be solved for sustainable development.",
    "facts": [
      { "label": "Festival-season visitors", "value": "15,000 – 20,000+ (Vía Ông Trần, Trùng Cửu)" },
      { "label": "Livelihood resources", "value": "~90 ha of salt fields & hundreds of oyster rafts on the Chà Và River" },
      { "label": "Long-term positioning", "value": "Estuary culture – ecology – livelihoods" },
      { "label": "Conservation focus", "value": "Mangrove buffer zone & river water quality" }
    ],
    "sections": [
      {
        "heading": "1. Current state & unplanned growth to address",
        "text": "Most weekend visitors today only stop for a seafood lunch on a raft and return the same day. In-depth experiences (canoeing or SUP through the mangroves, guided treks on Nứa Mountain, salt-field visits) and supporting infrastructure such as eco-friendly boat landings, garden homestays that meet standards and riverside waste treatment are still being developed."
      },
      {
        "heading": "2. Competing land use & environmental pressure",
        "text": "Households’ aquaculture ponds are interspersed with mangrove land, which easily leads to embankments being extended and hinders the natural recovery of the forest, along with the risk of riverbank erosion during spring tides. In addition, the presence of the Long Sơn Petrochemical Complex (LSP) and the industrial port area calls for strict management of water quality to protect the oyster-raft areas."
      },
      {
        "heading": "3. A sustainable direction to 2030",
        "text": "The development strategy puts local residents at the centre (community-based tourism, keeping Nhà Lớn free from commercialisation), lengthens stays through small-scale garden homes, strictly protects the mangrove buffer zone in connection with carbon absorption, and clearly separates heavy industry from the estuary ecosystem."
      }
    ]
  },
  "chapter-04": {
    "kicker": "Flavour dossier · Local cuisine",
    "title": "From raft cages on the Chà Và River to grilled chicken at the foot of Nứa Mountain",
    "lead": "Long Sơn’s cuisine wins people over with its pure freshness: seafood pulled straight from the cages beneath the raft deck, alongside rustic dishes on land such as honey-grilled chicken and bamboo-tube rice.",
    "facts": [
      { "label": "Signature speciality", "value": "Chà Và milk oysters (raw, grilled, in porridge)" },
      { "label": "Speciality on land", "value": "Long Sơn grilled chicken & bamboo-tube rice" },
      { "label": "Brackish-water seafood", "value": "Blood cockles, cá dứa, green mussels, octopus" },
      { "label": "Best season", "value": "Dry season (November – April)" }
    ],
    "sections": [
      {
        "heading": "Eating on the floating rafts",
        "text": "Visitors leave their vehicles at the boat landing near the Chà Và Bridge, then take a small boat for about 5 minutes out to the middle of the river. On the airy wooden deck, guests choose fresh seafood, weighed on the spot, for the raft owners to grill over glowing charcoal or steam with lemongrass and serve right away."
      },
      {
        "heading": "Rustic flavours at the foot of Nứa Mountain",
        "text": "Beyond seafood, the road towards Nứa Mountain is known for free-range local chicken, marinated and grilled whole until the skin is crisp, served with soft, fragrant rice cooked in bamboo tubes and a bowl of hand-pounded chilli-lime salt."
      }
    ]
  },
  "chapter-05": {
    "kicker": "Heritage dossier · Customs and traditions",
    "title": "The Ông Trần faith: a way of life of equality, bare feet and kindness",
    "lead": "Without elaborate scriptures, the beliefs and customs of Long Sơn uphold the duties of being a good person, a spirit of mutual help and a simple way of life passed down through many generations.",
    "facts": [
      { "label": "Central heritage site", "value": "Nhà Lớn Long Sơn (National Relic)" },
      { "label": "Traditional dress", "value": "Black áo bà ba, hair in a bun, bare feet" },
      { "label": "Biggest festivals", "value": "Vía Ông Trần (20th day, 2nd lunar month) & Trùng Cửu (9th day, 9th lunar month)" },
      { "label": "Hospitality", "value": "Free vegetarian meals, no admission fee" }
    ],
    "sections": [
      {
        "heading": "The meaning of bare feet and the shared bamboo coffin",
        "text": "Local people keep the custom of walking barefoot in the main shrine hall as a way of staying humble and keeping the place of worship clean. In particular, the custom of using one shared bamboo casing (bao quan) at funerals is a profound symbol of equality: people work side by side in life, and return to the earth with no distinction between high and low."
      },
      {
        "heading": "Two festival seasons that keep the community’s soul alive",
        "text": "On the 20th day of the 2nd lunar month (Vía Ông Trần, Ông Trần’s feast day) and the 9th day of the 9th lunar month (Trùng Cửu, the Double Ninth festival), people from all over the island come together to put up marquees and cook tens of thousands of free vegetarian meals for pilgrims, turning the whole Nhà Lớn complex into a festival of kindness steeped in the spirit of Southern Vietnam."
      }
    ]
  }
};
