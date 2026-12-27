// Hồ sơ chi tiết của từng chương (ngăn kéo ChapterDrawer). Hiện KHÔNG chương nào có nút mở:
// chờ chủ repo quyết định thêm nút hay bỏ hẳn (CLAUDE.md §10 #2). Vì chưa hiện lên trang nên phần này
// nằm ngoài src/content/ và không có trong trang quản trị. ctaLabel là nhãn dành cho nút đó.
import { overlay } from '../shared/overlay.js';

const VI = {
  "chapter-01": {
    "ctaLabel": "Đọc Hồ sơ Địa chí & Lịch sử đầy đủ",
    "num": "01",
    "kicker": "Hồ sơ địa chí · Thông tin chung",
    "title": "Long Sơn: Từ vùng đất khẩn hoang đến xã đảo cửa biển",
    "heroImage": "/images/places/hero-river.webp",
    "lead": "Với tổng diện tích khoảng 92 km², Long Sơn hội tụ đủ ba tầng địa hình: sườn núi Nứa cao xanh, dải rừng ngập mặn ven rạch và vùng cửa sông Chà Và – Gành Rái.",
    "facts": [
      {
        "label": "Cấu trúc địa lý",
        "value": "Đảo Long Sơn & đảo Gò Găng"
      },
      {
        "label": "Điểm tựa địa hình",
        "value": "Núi Nứa (cao ~183 m)"
      },
      {
        "label": "Bao bọc thủy văn",
        "value": "Sông Dinh, sông Rạng, sông Chà Và"
      },
      {
        "label": "Mốc lập ấp",
        "value": "Khoảng năm 1900 (Ông Lê Văn Mưu)"
      }
    ],
    "sections": [
      {
        "heading": "Vị trí chiến lược giữa cửa sông và biển Đông",
        "text": "Trước khi có cầu Chà Và và cầu Gò Găng, người dân và thương lái từ đất liền muốn sang đảo đều phải qua phà hoặc ghe máy. Chính sự tách biệt tương đối đó đã giúp Long Sơn giữ được không gian sinh thái và nếp sống cộng đồng bền bỉ suốt hơn một thế kỷ."
      },
      {
        "heading": "Dấu ấn người khai hoang Ông Trần (Lê Văn Mưu)",
        "text": "Khoảng đầu thế kỷ XX, Ông Lê Văn Mưu (người dân kính trọng gọi là Ông Trần) đưa gia quyến và đồng bào từ vùng Bảy Núi (An Giang) tìm đến chân núi Nứa lập ấp Bà Trao. Công trình Nhà Lớn khởi dựng năm 1910 trở thành trung tâm sinh hoạt văn hóa, giáo dục và tương trợ của cả vùng đảo."
      }
    ]
  },
  "chapter-03": {
    "num": "02",
    "kicker": "Hồ sơ định hướng · Phát triển du lịch",
    "title": "Đánh giá thực trạng, thách thức quy hoạch & tầm nhìn du lịch Long Sơn 2030",
    "heroImage": "/images/places/sunset-rafts.webp",
    "lead": "Dù có lợi thế lớn về cảnh quan rừng – núi – sông và lượng khách hành hương 15.000–20.000+ lượt mỗi mùa lễ lớn, du lịch Long Sơn vẫn đối mặt nhiều bài toán quy hoạch cần giải quyết để phát triển bền vững.",
    "facts": [
      {
        "label": "Lượng khách mùa lễ",
        "value": "15.000 – 20.000+ lượt (Vía Ông Trần, Trùng Cửu)"
      },
      {
        "label": "Tài nguyên sinh kế",
        "value": "~90 ha ruộng muối & hàng trăm bè hàu sông Chà Và"
      },
      {
        "label": "Định vị dài hạn",
        "value": "Văn hóa – Sinh thái – Sinh kế cửa sông"
      },
      {
        "label": "Trọng tâm bảo tồn",
        "value": "Vùng đệm rừng đước & chất lượng nước sông"
      }
    ],
    "sections": [
      {
        "heading": "1. Thực trạng & tính tự phát cần khắc phục",
        "text": "Phần lớn du khách cuối tuần hiện nay chỉ dừng ở hoạt động ăn trưa hải sản trên bè rồi quay về trong ngày. Chuỗi sản phẩm trải nghiệm chuyên sâu (chèo xuồng/SUP xuyên rừng ngập mặn, trekking Núi Nứa có hướng dẫn, tham quan ruộng muối) và hạ tầng đồng bộ như bến thuyền sinh thái, homestay nhà vườn đạt chuẩn, xử lý rác thải ven sông vẫn đang trong quá trình hoàn thiện."
      },
      {
        "heading": "2. Xung đột không gian & áp lực môi trường",
        "text": "Vùng ao đầm nuôi trồng thủy sản của hộ dân nằm xen kẽ đất rừng ngập mặn, dễ dẫn tới việc cơi nới bờ đập ảnh hưởng phục hồi rừng tự nhiên, đi kèm nguy cơ sạt lở bờ sông theo triều cường. Bên cạnh đó, sự hiện diện của Tổ hợp Hóa dầu Long Sơn (LSP) và khu vực cảng công nghiệp đòi hỏi quản trị nghiêm ngặt nguồn nước để bảo vệ vùng bè hàu."
      },
      {
        "heading": "3. Định hướng bền vững đến năm 2030",
        "text": "Chiến lược phát triển đặt người dân bản địa làm chủ thể (du lịch cộng đồng, giữ nếp Nhà Lớn không thương mại hóa), mở rộng thời gian lưu trú qua mô hình nhà vườn quy mô nhỏ, đồng thời bảo vệ nghiêm ngặt vùng đệm rừng ngập mặn gắn với hấp thụ carbon và phân khu rạch ròi giữa công nghiệp nặng với sinh thái cửa sông."
      }
    ]
  },
  "chapter-04": {
    "ctaLabel": "Đọc hồ sơ ẩm thực Phần 03",
    "num": "03",
    "kicker": "Hồ sơ hương vị · Ẩm thực địa phương",
    "title": "Từ lồng bè sông Chà Và đến mâm gà nướng chân núi Nứa",
    "heroImage": "/images/culinary/grilled-chicken.webp",
    "lead": "Ẩm thực Long Sơn hấp dẫn ở độ tươi nguyên bản: hải sản kéo trực tiếp từ lồng dưới gầm sàn bè, kết hợp cùng các món dân dã trên bờ như gà nướng mật ong và cơm lam.",
    "facts": [
      {
        "label": "Đặc sản nổi bật",
        "value": "Hàu sữa Chà Và (sống, nướng, cháo)"
      },
      {
        "label": "Món đặc sản trên bờ",
        "value": "Gà nướng Long Sơn & cơm lam ống tre"
      },
      {
        "label": "Hải sản nước lợ",
        "value": "Sò huyết, cá dứa, vẹm xanh, bạch tuộc"
      },
      {
        "label": "Mùa ngon nhất",
        "value": "Mùa khô (Tháng 11 – Tháng 4 Âm lịch)"
      }
    ],
    "sections": [
      {
        "heading": "Văn hóa ăn uống trên bè nổi",
        "text": "Khách gửi xe ở bến đò gần cầu Chà Và rồi đi tàu nhỏ khoảng 5 phút ra giữa sông. Sàn bè bằng gỗ thoáng mát, khách chọn hải sản tươi cân ký tại chỗ để nhà bè nướng than hồng hoặc hấp sả ăn ngay."
      },
      {
        "heading": "Hương vị mộc mạc dưới chân núi Nứa",
        "text": "Ngoài hải sản, khu vực đường vào núi Nứa nổi tiếng với gà ta thả vườn ướp gia vị nướng nguyên con da giòn, dùng kèm cơm lam dẻo thơm nấu trong ống tre và chén muối ớt chanh giã tay."
      }
    ]
  },
  "chapter-05": {
    "ctaLabel": "Đọc hồ sơ chi tiết Phần 04",
    "num": "04",
    "kicker": "Hồ sơ di sản · Phong tục tập quán",
    "title": "Đạo Ông Trần: Nếp sống bình đẳng, chân trần và nghĩa tình",
    "heroImage": "/images/places/nha-lon.webp",
    "lead": "Không kinh kệ cầu kỳ, tín ngưỡng và phong tục tại Long Sơn đề cao đạo làm người, tinh thần tương thân tương ái và lối sống giản dị truyền qua nhiều thế hệ.",
    "facts": [
      {
        "label": "Di tích trung tâm",
        "value": "Nhà Lớn Long Sơn (Di tích Quốc gia)"
      },
      {
        "label": "Trang phục truyền thống",
        "value": "Áo bà ba đen, búi tóc, đi chân đất"
      },
      {
        "label": "Lễ hội lớn nhất",
        "value": "Vía Ông (20/2 Âm lịch) & Trùng Cửu (9/9 Âm lịch)"
      },
      {
        "label": "Nếp đối đãi khách",
        "value": "Cơm chay miễn phí, không thu vé tham quan"
      }
    ],
    "sections": [
      {
        "heading": "Ý nghĩa của bước chân trần và chiếc quan tài tre dùng chung",
        "text": "Người dân giữ lệ đi chân trần trong khu chánh điện như cách giữ sự khiêm nhường và sạch sẽ nơi thờ tự. Đặc biệt, tục dùng chung một chiếc bao quan bằng tre khi đưa tang là biểu tượng sâu sắc của sự bình đẳng: lúc sống lao động cùng nhau, lúc về đất cũng không phân biệt sang hèn."
      },
      {
        "heading": "Hai mùa lễ hội giữ hồn cộng đồng",
        "text": "Vào ngày 20 tháng 2 Âm lịch (Vía Ông Trần) và mùng 9 tháng 9 Âm lịch (lễ Trùng Cửu), người dân khắp đảo cùng nhau dựng rạp, nấu hàng vạn suất cơm chay đãi khách hành hương miễn phí, biến toàn khu Nhà Lớn thành ngày hội nghĩa tình đậm chất Nam Bộ."
      }
    ]
  }
};

const EN = {
  "chapter-01": {
    "ctaLabel": "Read the full local gazetteer & history dossier",
    "kicker": "Gazetteer dossier · General information",
    "title": "Long Sơn: from land cleared by settlers to an island commune by the sea",
    "lead": "With a total area of about 92 km², Long Sơn brings together three layers of terrain: the high green slopes of Nứa Mountain, belts of mangrove along the creeks and the Chà Và – Gành Rái estuary.",
    "facts": [
      {
        "label": "Geography",
        "value": "Long Sơn Island & Gò Găng Island"
      },
      {
        "label": "Landmark terrain",
        "value": "Nứa Mountain (about 183 m high)"
      },
      {
        "label": "Surrounding waters",
        "value": "The Dinh, Rạng and Chà Và rivers"
      },
      {
        "label": "Hamlet founded",
        "value": "Around 1900 (Lê Văn Mưu)"
      }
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
      {
        "label": "Festival-season visitors",
        "value": "15,000 – 20,000+ (Vía Ông Trần, Trùng Cửu)"
      },
      {
        "label": "Livelihood resources",
        "value": "~90 ha of salt fields & hundreds of oyster rafts on the Chà Và River"
      },
      {
        "label": "Long-term positioning",
        "value": "Estuary culture – ecology – livelihoods"
      },
      {
        "label": "Conservation focus",
        "value": "Mangrove buffer zone & river water quality"
      }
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
    "ctaLabel": "Read the Part 03 cuisine dossier",
    "kicker": "Flavour dossier · Local cuisine",
    "title": "From raft cages on the Chà Và River to grilled chicken at the foot of Nứa Mountain",
    "lead": "Long Sơn’s cuisine wins people over with its pure freshness: seafood pulled straight from the cages beneath the raft deck, alongside rustic dishes on land such as honey-grilled chicken and bamboo-tube rice.",
    "facts": [
      {
        "label": "Signature speciality",
        "value": "Chà Và milk oysters (raw, grilled, in porridge)"
      },
      {
        "label": "Speciality on land",
        "value": "Long Sơn grilled chicken & bamboo-tube rice"
      },
      {
        "label": "Brackish-water seafood",
        "value": "Blood cockles, cá dứa, green mussels, octopus"
      },
      {
        "label": "Best season",
        "value": "Dry season (11th – 4th lunar month, approx. Dec–May)"
      }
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
    "ctaLabel": "Read the detailed Part 04 dossier",
    "kicker": "Heritage dossier · Customs and traditions",
    "title": "The Ông Trần faith: a way of life of equality, bare feet and kindness",
    "lead": "Without elaborate scriptures, the beliefs and customs of Long Sơn uphold the duties of being a good person, a spirit of mutual help and a simple way of life passed down through many generations.",
    "facts": [
      {
        "label": "Central heritage site",
        "value": "Nhà Lớn Long Sơn (National Relic)"
      },
      {
        "label": "Traditional dress",
        "value": "Black áo bà ba, hair in a bun, bare feet"
      },
      {
        "label": "Biggest festivals",
        "value": "Vía Ông Trần (20th day, 2nd lunar month) & Trùng Cửu (9th day, 9th lunar month)"
      },
      {
        "label": "Hospitality",
        "value": "Free vegetarian meals, no admission fee"
      }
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

export function getChapterDossiers(lang) {
  return lang === 'en' ? overlay(VI, EN) : VI;
}
