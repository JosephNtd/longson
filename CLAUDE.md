# CLAUDE.md: Long Sơn Island

Website kể chuyện theo kiểu cuộn trang (scrollytelling) giới thiệu **xã đảo Long Sơn (TP. Hồ Chí Minh)**. Trang có 4 chương nội dung (chương "Kinh tế – Xã hội" đã bỏ ngày 22/12/2026), một bản đồ du lịch dựng bằng WebGL và một trợ lý chat AI. Đơn vị thực hiện: **Đoàn - Hội Trường Cao đẳng Công nghệ Thủ Đức**; slogan "Du lịch cộng đồng". Phong cách chủ đạo là "sổ tay hành trình": giấy cũ, mực in, băng keo washi, ảnh polaroid, con dấu bưu điện, hải đồ.

- Phân tích chi tiết từng hiệu ứng, từng file: [docs/phan-tich-chi-tiet.md](docs/phan-tich-chi-tiet.md)
- Nhật ký làm việc / nhật ký thực tập: [nhat-ky.md](nhat-ky.md)

## 0. Quy tắc làm việc trong repo này

1. **Ngôn ngữ:** trao đổi, tài liệu, nhật ký và commit message đều viết bằng tiếng Việt.
2. **Ghi nhật ký sau mỗi phiên.** Phiên nào có thay đổi code hoặc tài liệu, phát hiện lỗi, quyết định kỹ thuật, hay thử nghiệm gì, thì thêm một mục vào **cuối** [nhat-ky.md](nhat-ky.md) theo mẫu có sẵn trong file đó.
   - Mục gồm: ngày, việc đã làm, cách xử lý, vấn đề gặp phải, kết quả, việc tiếp theo.
   - Ghi đúng sự thật. Cái gì chưa chạy thử hoặc chưa kiểm chứng thì ghi rõ "chưa kiểm chứng".
3. **Giữ CLAUDE.md khớp với code.** Khi đổi kiến trúc, lệnh, quy ước, hoặc xử lý xong một mục ở §10, cập nhật file này.
   - Mục đã xử lý: đánh dấu ✅, kèm ngày và mục nhật ký tương ứng.
   - Phần chi tiết dài viết vào `docs/phan-tich-chi-tiet.md`. File này được nạp vào mọi phiên làm việc nên chỉ giữ phần tóm tắt.
4. **Bí mật:** `GEMINI_API_KEY` chỉ được dùng phía server (`api/chat.js`). Không commit `.env` hay `.env.local`. Từ 23/12/2026 repo đã có `.gitignore` chặn các file này cùng `node_modules/` và `dist/`. Vẫn nên xem `git status` trước khi commit và `git add` theo đường dẫn cụ thể.
5. **Trước khi báo xong một thay đổi giao diện hoặc animation:**
   - chạy `npm run build`;
   - thử ở desktop (≥960px) và mobile (<960px);
   - thử với chế độ `prefers-reduced-motion` bật.
6. **Commit và pull request:** không thêm dòng `Co-Authored-By: Claude …` hay "Generated with Claude Code". Chủ repo không muốn Claude hiện trong danh sách contributor trên GitHub.

## 1. Lệnh

```bash
npm install
npm run dev       # Vite dev server: http://localhost:5174 (README ghi 5173 là sai)
npm run build     # build production -> dist/
npm run preview   # xem bản build: http://localhost:4174
```

- **Build chỉ có bản đồ (standalone):**
  - bash: `VITE_MAP_ONLY=true npm run build`
  - PowerShell: `$env:VITE_MAP_ONLY='true'; npm run build`
- **Biến môi trường** (đặt trong `.env.local`, xem mẫu ở `.env.example`): `GEMINI_API_KEY`, `GEMINI_MODEL` (mặc định `gemini-3.5-flash-lite`).
  - Khi deploy lên Vercel, đặt hai biến này trong phần env của project.
  - Không có key thì chat chạy chế độ offline, tức là tìm theo từ khoá trong dữ liệu của trang.
- `VITE_USE_STORY_API=true` làm `storyApi.js` gọi `/api/long-son`, nhưng endpoint này **không có** trong repo.
- Repo không có lint, test hay TypeScript. Cách kiểm tra duy nhất: `npm run build` rồi chạy thử trên trình duyệt.

## 2. Công nghệ

| Mảng | Dùng gì |
|---|---|
| Giao diện | React 18.3 + Vite 5.4 (`@vitejs/plugin-react`), JSX thuần, CSS thuần (không Tailwind) |
| Animation | GSAP 3.15 + ScrollTrigger; Lenis 1.3 để cuộn mượt (chỉ bật trên desktop) |
| 3D | Three.js 0.187, dùng cho 2 cảnh lịch sử ở chương 1 |
| Bản đồ | WebGL thuần (WebGL2, lùi về WebGL1 nếu cần), shader GLSL tự viết, bộ đọc GLB tự viết, Canvas 2D cho lớp khí quyển |
| Âm thanh | Web Audio API: cảnh 3D phát file mp3 trong `public/audio/`; bản đồ tự tổng hợp âm thanh, không dùng file |
| Icon | lucide-react (khung chat, nút khảo sát ở social rail); icon Facebook và TikTok là SVG tự vẽ trong `SocialRail.jsx` |
| Chat AI | Google Gemini REST (`generateContent`, có Google Search grounding); hàm serverless `api/chat.js` (Vercel) |
| Font | Newsreader (serif), Be Vietnam Pro (sans), Charm (kiểu viết tay), Playwrite VN (đã nạp), lấy từ Google Fonts |

## 3. Cấu trúc thư mục

```
index.html               # lang=vi, preload logo + ảnh hero, Google Fonts
vite.config.js           # plugin localChatApiPlugin: phục vụ /api/chat khi chạy dev
api/chat.js              # chat serverless (Vercel), dev middleware dùng chung code này
public/
  images/                # brand, hero-assets, places, history, sketches, story, culinary, diorama(-v2,-v3)
  audio/                 # mp3 cho cảnh 3D lịch sử
  long-son-map/          # waypoints.json (11 điểm), tiles/, assets/ (ảnh nền, dem, glb, sprite, mây...)
src/
  main.jsx               # chọn App hoặc bản đồ standalone (VITE_MAP_ONLY)
  App.jsx                # "nhạc trưởng": preloader, Lenis, ScrollTrigger toàn trang, pin hero, auto-tour
  index.css              # CSS gốc + design tokens (4.4k dòng, còn nhiều CSS cũ không dùng)
  data/longSonStory.js   # TOÀN BỘ nội dung trang (chữ, số liệu, ảnh, hồ sơ)
  services/storyApi.js   # gom data thành object story (có nhánh gọi API, tùy chọn)
  shared/                # chatbotCore.js (dùng chung client + server), barefootGeometry.js (dùng cho SVG + canvas)
  components/            # các chương và hiệu ứng (xem §5)
    diorama/             # các module dựng cảnh Three.js cho FormationLowPoly3D
    culinary/            # mâm xoay món ăn, phác thảo nét mực, la bàn canvas
  features/long-son-map/ # bản đồ WebGL (JS thuần): config/ engine/ services/ ui/ styles.css
  styles/                # CSS riêng cho từng khu vực (hero-journal, formation-history, culinary, social-rail...)
```

## 4. Kiến trúc và luồng chạy

**Khởi động.** `main.jsx` tải lười `App` (nạp trước `culinary.css` và `culinary-land.css`). Trong `App.jsx`:
1. **Preloader:** vòng la bàn canvas `EstuaryTidePreloaderRing` chạy tới 92% trong lúc chờ ảnh hero `decode()` và `document.fonts.ready`.
   - Chờ tối thiểu 1100ms, tối đa 2600ms. Nếu vẫn kẹt, sau 4200ms trang tự hiện (cơ chế cứu hộ).
   - Code: [App.jsx:346-400](src/App.jsx#L346-L400).
2. **Lộ trang:** vòng chạy đủ 100% thì gọi `onRingComplete`.
   - `ScrollTrigger.refresh()` chạy; hero nhận class `is-entering is-revealed` (vòng tròn nở ra + zoom vào).
   - Sau 1450ms hero chuyển sang `is-settled` và preloader được gỡ khỏi DOM.

**Dữ liệu.** Toàn bộ nội dung nằm ở `src/data/longSonStory.js`. Luồng: `getInitialStoryData()` → `story` (state của App) → props xuống từng chương. Chat (cả `api/chat.js` lẫn client) đọc chính file này cộng với `waypoints.json` để làm "kiến thức".

**Hạ tầng cuộn** (trong `App.jsx`):
- **Lenis** ([App.jsx:239-253](src/App.jsx#L239-L253)):
  - chỉ bật khi thiết bị có con trỏ chính xác, có hover, và người dùng không bật reduced-motion;
  - nối vào `gsap.ticker`, kèm `lenis.on('scroll', ScrollTrigger.update)`.
- **`scrollToSection(id | số | 'top')`** ([App.jsx:90-135](src/App.jsx#L90-L135)):
  - mọi điều hướng nên đi qua hàm này (truyền xuống dưới dạng prop `onNavigate`);
  - khi về đầu trang từ xa, màn `page-top-veil` che lại rồi nhảy tức thì.
- **Auto-tour "Bắt đầu hành trình"** ([App.jsx:141-230](src/App.jsx#L141-L230)):
  - vòng rAF tự cuộn 225px/s, nhanh gấp 1.9 lần trong vùng hero, chậm dần khi gần cuối trang;
  - dừng ngay khi người dùng lăn chuột, chạm màn hình hoặc bấm phím.
- **Tự refresh:** `ResizeObserver` theo dõi root; chiều cao đổi từ 2px trở lên thì sau debounce 140ms gọi `ScrollTrigger.sort()` + `refresh()`.
- **Bản đồ và Lenis:** mở bản đồ thì `lenis.stop()`, đóng thì `start()`. Modal bản đồ được tải trước lúc trình duyệt rảnh (`requestIdleCallback`).

**Cây component**
```
App
├─ Navbar · EstuaryTidePreloaderRing · SocialRail · ChatAssistant
├─ HeroCinema                                  (hero-journal.css)
├─ ChapterGeneral  #chapter-01 → BarefootTrail, SplitNumber,
│     FormationHistory | lazy FormationDiorama → lazy FormationDiorama3D
│     lazy FormationLowPoly3D (modal) → diorama/*
├─ ChapterTourism  #chapter-03 + #act-sunset → SplitNumber
├─ ChapterCulinary #chapter-04 → CulinaryInkSketches, CulinaryLandSpread
│     (DishOrbitDecor, LandInkMarginSketches, TideCompassCanvas)
├─ ChapterCustoms  #chapter-05 → BarefootTrail
├─ ChapterDrawer   (ngăn kéo "hồ sơ chi tiết")
└─ lazy LongSonMapModal → features/long-son-map/mountLongSonMap.js
```

- Chương 02 cũ (`ChapterEconomy`, `#chapter-02`) đã bỏ ngày 22/12/2026. Id các chương còn lại **giữ nguyên**, chỉ số hiển thị được đánh lại: `#chapter-01` → 01, `#chapter-03` → 02, `#chapter-04` → 03, `#chapter-05` → 04. Trong tài liệu, "Chương N" luôn hiểu theo id.
- `Navbar` nhận prop `brand` (từ `SITE_BRAND`), `SocialRail` nhận prop `links` (từ `SOCIAL_LINKS`). Cả hai đi qua `getInitialStoryData()` như phần data khác.

**Bản đồ.** `LongSonMapModal.jsx` chỉ là lớp vỏ React. `mountLongSonMap(root, cfg)` tự dựng mọi thứ bằng JS thuần:
- giao diện từ template `innerHTML`, cộng WebGL và canvas;
- các listener gắn qua `AbortController` để gỡ một lần;
- trả về API `{flyTo, openStory, resetOverview, setCategory, getWaypoints, destroy, ...}`.

**Chat.** `ChatAssistant.jsx` gửi `POST /api/chat`:
- khi dev, request do middleware trong `vite.config.js` xử lý;
- khi production, request vào Vercel function `api/chat.js`, rồi gọi Gemini.
Nếu lỗi, offline hoặc không có key, chat trả lời bằng tìm kiếm từ khoá cục bộ (`shared/chatbotCore.js`).

## 5. Bản đồ hiệu ứng theo khu vực

Tên chương trong bảng đọc theo id DOM (xem ghi chú dưới cây component ở §4).

| Khu vực | Hiệu ứng chính | Kỹ thuật | File |
|---|---|---|---|
| Preloader | Vòng la bàn 72 vạch, số % chạy, gợn sóng lan ra khi xong | Canvas 2D, rAF, ghi `textContent` trực tiếp (không setState) | `EstuaryTidePreloaderRing.jsx` |
| Navbar | Logo Đoàn (chừa chỗ logo Hội), vạch ngăn, logo Long Sơn kèm slogan "Du lịch cộng đồng"; cụm logo luôn hiện (`hero-journal.css` ép `opacity: 1`); đổi nền khi cuộn; sheet menu mobile (01–04); chấm chương đang xem | ScrollTrigger → state, `memo`; dữ liệu từ `SITE_BRAND` | `Navbar.jsx`, `index.css` (`editorial-nav__*`) |
| Hero | Vòng tròn nở + zoom vào; Ken Burns; nắng lấp lánh; thuyền trôi; parallax chuột 3 lớp ngược chiều; gạch chân bút lông tự vẽ; tuyến đường nét đứt lộ dần; polaroid rơi xuống; con dấu đóng; pin + scrub khi cuộn, trang giấy trượt lên | Keyframes CSS + class vòng đời; CSS var `--hj-px/--hj-py`; `stroke-dashoffset`; SVG mask; `textPath`; GSAP pin `+=90%` | `HeroCinema.jsx`, `hero-journal.css`, [App.jsx:502-531](src/App.jsx#L502-L531) |
| Chương 1 | Ảnh co lại nhường chỗ cho chữ (clip-path); từng dòng chữ trồi lên khỏi mask; số chạy kiểu đồng hồ cơ (odometer); dấu chân trần đi theo dòng đọc | GSAP scrub; `SplitNumber`; đường Bézier + SVG filter giả vết bùn | `ChapterGeneral.jsx`, `SplitNumber.jsx`, `BarefootTrail.jsx` |
| Chương 1 · Sổ tay lịch sử | Chồng ảnh bay lên theo cuộn; chữ viết tay hiện từng từ; hình vẽ lộ ra theo nét zig-zag; lightbox | Sticky CSS + ScrollTrigger; CSS mask; SVG mask | `FormationHistory.jsx`, `formation-history.css` |
| Chương 1 · Diorama giấy | Cảnh giấy cắt 3D: cây lay trong gió, cá nhảy, thuyền chèo đi, nhà "mọc lên"; màu chuyển từ sepia sang hiện đại | Three.js + `onBeforeCompile` (lay gió, khử viền trắng); camera chạy theo đường CatmullRom | `FormationDiorama.jsx`, `FormationDiorama3D.jsx` |
| Chương 1 · 3D 1900–1929 | Modal 3D low-poly: bay qua rừng đước, 5 ghe Sấm, Nhà Lớn ráp từng thanh gỗ; âm thanh không gian; nghiêng điện thoại để nhìn; hotspot | Three.js, Web Audio, DeviceMotion + bộ lọc One Euro | `FormationLowPoly3D.jsx`, `diorama/*` |
| Chương 3 | Thước kẻ chạy; odometer; bộ 3 ảnh (triptych) dạng accordion tự mở; lịch trình kiểu bản in; cổng vào bản đồ; cảnh hoàng hôn mở khung (clip-path) và navbar chuyển sang chế độ "twilight" | ScrollTrigger; khoá state khi người dùng đã tương tác | `ChapterTourism.jsx`, App.jsx |
| Chương 4 | "Sợi sông mực" tự vẽ, có mũi tên và thuyền chạy theo path; món ăn "được nấu" dần theo cuộn (frame sequence); hover để tua frame và nghiêng 3D; mâm xoay món trên cạn với callout chữ viết tay | `getPointAtLength`, opacity từng frame, rAF lerp, sticky 440svh, `Intl.Segmenter('vi')`, la bàn canvas | `ChapterCulinary.jsx`, `culinary/*`, `culinary*.css` |
| Chương 5 | Khung phim mở ra; câu trích sáng dần từng từ theo cuộn; dấu chân quanh câu trích; 4 nếp sống; footer có mục lục 01–04 và dòng bản quyền ở góc phải | GSAP scrub stagger | `ChapterCustoms.jsx`, App.jsx |
| Bản đồ | Xem danh sách hiệu ứng ngay dưới bảng | WebGL thuần + GLSL, Canvas 2D, FLIP, Web Audio | `features/long-son-map/*` |
| Social rail | 4 nút tròn 42px màu thương hiệu (Facebook, TikTok, Zalo, Khảo sát ý kiến) trên nền giấy mờ; hover/focus thì nhấc lên, có quầng màu và tooltip tên; ẩn khi mở bản đồ | CSS var `--rail-brand` + `color-mix()`; tooltip `::after { content: attr(data-label) }`; dữ liệu từ `SOCIAL_LINKS` | `SocialRail.jsx`, `social-rail.css` |
| Chat | Nút mở, chấm trạng thái, 3 chấm "đang gõ", câu gợi ý, nguồn tham khảo | React state + localStorage | `ChatAssistant.jsx`, `chat-assistant.css` |

Hiệu ứng của **bản đồ**:
- Màn mở đầu chuyển từ đêm sang bình minh, mây tách ra; camera bay kiểu điện ảnh giữa các điểm.
- Nền vẽ theo kiểu hải đồ, có đường đẳng sâu; hiệu ứng tilt-shift.
- Cây giấy; mô hình GLB của Nhà Lớn và làng bè; cầu Chà Và dựng bằng code (procedural).
- Chim, cá, thuyền, sương bay; dấu chân in theo đường bay.
- Khung truyện "chronicle" mở ra bằng ảnh bay từ marker.
- Âm thanh tổng hợp thay đổi theo vị trí camera.

## 6. Quy ước code (làm theo khi sửa hoặc thêm)

**GSAP và cuộn trang**
- Code GSAP luôn nằm trong `gsap.context(() => {...}, scopeRef)` và gọi `ctx.revert()` khi unmount.
- Responsive dùng `gsap.matchMedia()` với mốc **960px**: `(min-width: 960px)` cho desktop, `(max-width: 959px)` cho mobile, khớp với CSS.
- `gsap.registerPlugin(ScrollTrigger)` và `ScrollTrigger.config({ ignoreMobileResize: true })` đã được gọi trong App; component con chỉ việc import ra dùng.
- **Cuộn bằng code:** dùng `onNavigate` / `scrollToSection` (đi qua Lenis). Tránh `window.scrollTo({ behavior: 'smooth' })` (hiện vẫn còn ở [CulinaryLandSpread.jsx:346](src/components/culinary/CulinaryLandSpread.jsx#L346) và hàm `goTo` của `FormationHistory.jsx`).
- **Vùng cuộn lồng** (modal, drawer, chat, bản đồ) phải có thuộc tính `data-lenis-prevent`.
- **Cảnh dài theo cuộn:** section cao (ví dụ `440svh`) + stage `position: sticky; height: 100svh` + ScrollTrigger `scrub` để lấy progress. GSAP `pin` giờ chỉ còn dùng ở hero (chương 2 cũ từng dùng, đã bỏ).

**Hiệu năng**
- **Cập nhật theo frame hoặc theo cuộn không đi qua React state.** Ghi thẳng vào `style`, CSS variable hoặc `textContent` qua ref.
  - Chỉ `setState` khi một giá trị rời rạc thay đổi (ví dụ `activeIdx`), kèm ref chặn set trùng.
- **Vòng rAF phải tự dừng** khi:
  - lerp đã hội tụ;
  - phần tử ra khỏi viewport (`IntersectionObserver`);
  - tab bị ẩn (`visibilitychange`).
  Đồng thời giới hạn (clamp) `dt`.
- **Three.js:** dispose geometry, material, texture và renderer khi unmount; DPR ≤ 2 (mobile ≤ 1.75); tải lười bằng `lazy()`.

**Accessibility và chữ**
- **Reduced motion là bắt buộc.** Mỗi hiệu ứng mới cần một nhánh cho `prefers-reduced-motion: reduce`: trong JS thì bỏ qua timeline; trong CSS thì tắt animation và hiện luôn trạng thái cuối.
- **Tách chữ tiếng Việt** thành từng ký tự bằng `Intl.Segmenter('vi', { granularity: 'grapheme' })` để không làm vỡ dấu.

**CSS và asset**
- **Trạng thái hiển thị bằng class** (`is-active`, `is-revealed`, `is-settled`, `is-offscreen`, `is-open`, `is-reached`, `is-inspecting`...). CSS lo phần transition.
- Mỗi khu vực một file trong `src/styles/`, class có tiền tố riêng:

  | Tiền tố | Khu vực |
  |---|---|
  | `hj-` | hero |
  | `ch1-` | chương 1 |
  | `fhx-` | sổ tay lịch sử |
  | `fd-` | diorama |
  | `flp-` | low-poly 3D |
  | `culinary-` | ẩm thực |
  | `wheel-`, `platter-`, `hw-` | mâm xoay |
  | `ls-` | chat, social rail |
  | `editorial-nav__` | navbar (CSS nằm trong `index.css`) |
  | `monograph-` | phần kết, mục lục và footer của chương cuối (CSS nằm trong `index.css`) |

- Ảnh dùng định dạng `.webp`, đặt trong `public/images/...`. Asset hay thay đổi thì thêm `?v=N` vào URL để phá cache.

## 7. Design tokens

- **Token trong `:root`** (`index.css`):
  - `--font-serif` Newsreader, `--font-sans` Be Vietnam Pro;
  - `--ink #191B19`, `--ink-soft #4F534E`, `--accent #9C422B`, `--rule rgba(25,27,25,.14)`.
- **Màu viết thẳng trong CSS:**
  - giấy `#F5F1E8` (nền chính);
  - CTA `#A44226` (hover `#8B341B`);
  - đỏ logo `#C34B32`, xanh lá `#174F40`, xanh ngọc `#43858A`;
  - tiêu đề hero `#1E362B`;
  - social rail: Facebook `#1877F2`, TikTok `#111111`, Zalo `#0068FF`, khảo sát dùng màu CTA `#A44226`.
- **Font viết tay:** Charm (phụ đề, nhãn, slogan trên navbar).
- **Easing chủ đạo:** `cubic-bezier(0.22, 1, 0.36, 1)` cho CSS, `power3.out` cho GSAP.
- **Breakpoint:** **960/959** là mốc chính; ngoài ra có 1180, 600/639, 540 (social rail, footer), 399, 374/340 (navbar trên màn rất hẹp) và 899 (cảnh 3D low-poly).
- **Thiết lập chung:**
  - `html, body { overflow-x: clip; overscroll-behavior-y: contain }`;
  - `:focus-visible` có viền màu nhấn (`--accent`). Quy tắc chung này cũng ép `border-radius: 2px`, nên nút tròn bị vuông khi focus (§10 #16). Nút tròn mới phải tự đặt lại `border-radius` trong `:focus-visible` của chính nó.

## 8. Dữ liệu và nội dung

**`src/data/longSonStory.js`** (880 dòng) export:
- `NAV_CHAPTERS`: 4 chương. 01 Thông tin chung · 02 Phát triển du lịch · 03 Ẩm thực địa phương · 04 Phong tục tập quán. Trường `id` giữ id cũ (`chapter-01/03/04/05`), trường `num` là số hiển thị.
- `SITE_BRAND`: tên, slogan, `orgLogos` (logo Đoàn; dòng logo Hội đang để comment, chờ file ảnh).
- `SOCIAL_LINKS`: Facebook, TikTok, Zalo, khảo sát, theo đúng thứ tự hiển thị. **Đang là link mẫu** (§10 #15).
- `HERO_DATA` (`highlights` có 3 ô, mỗi ô có `kicker` và `badge` để chọn icon), `GENERAL_INFO_DATA`.
- `TOURISM_SECTION`, `TOURISM_METRICS`, `TOURISM_TRIPTYCH`, `DAY_ITINERARY`, `CULINARY_SHOWCASE`.
- `CUSTOMS_SECTION`, `HERITAGE_QUOTE`, `CUSTOMS_PILLARS` (4 mục), `SITE_FOOTER` (có `copyright`).
- `CHAPTER_DOSSIERS`: 4 key `chapter-01/03/04/05`.
- Đã xoá ngày 22/12/2026: `ECONOMY_SECTION`, `ECONOMY_CHAPTERS`, hồ sơ `chapter-02`. Xem lại bằng `git show d2f8df5:src/data/longSonStory.js`; component và CSS cũ khôi phục bằng `git checkout d2f8df5 -- src/components/ChapterEconomy.jsx src/styles/economy-scroll.css`.

**`public/long-son-map/waypoints.json`** chứa 11 điểm.
- Trường dữ liệu: `id, category, sub, name, x, y` (hoặc `lat, lng`), `zoom, tilt, yaw, coord, tip, time, img, desc, chapters[], lighting`.
- `category` là một trong: Di tích · Ẩm thực · Thiên nhiên · Check-in.
- Điểm nào có `lat/lng` thì `fetchWaypoints` tự đổi sang toạ độ bản đồ (`latLngToMapXY`).

**Dữ liệu viết cứng trong component:**
- `JOURNAL_PAGES` (`FormationHistory.jsx`);
- `LAND_SKETCH_MOTIONS` (`CulinaryLandSpread.jsx`);
- đường ray camera và các ngưỡng beat (`FormationDiorama3D.jsx`, `FormationLowPoly3D.jsx`);
- toạ độ hit-test của Nhà Lớn trên bản đồ.

**Sửa nội dung** thì sửa trong file data. Kiến thức của chat tự đi theo; riêng server cache kiến thức trong bộ nhớ nên cần khởi động lại.

## 9. Hiệu năng và khả năng truy cập (đã có sẵn)

- **Tải lười:** App, modal bản đồ (tải trước lúc rảnh), FormationDiorama / FormationDiorama3D, FormationLowPoly3D.
- **Preload:** logo và ảnh hero (`fetchpriority="high"`).
- **Bản đồ tự giảm tải:**
  - phát hiện renderer phần mềm (SwiftShader, llvmpipe...) thì bỏ cây và mô hình GLB, ép DPR về 1;
  - thiết bị yếu: khi rảnh chỉ vẽ mỗi 50ms một khung hình;
  - tile ảnh chi tiết chỉ tải khi zoom > 1.5.
- **Accessibility:**
  - `aria-label` chứa nguyên văn cho các số odometer;
  - `role="dialog"` cho drawer và modal, Esc để đóng;
  - `role="tab"` cho triptych và nút chuyển chế độ;
  - các phần trang trí có `aria-hidden`.

## 10. Vấn đề đã biết / nợ kỹ thuật

Trạng thái: ⏳ chưa xử lý · ✅ đã xử lý (ghi kèm ngày và mục nhật ký).

| # | Mức | Vấn đề | Vị trí | Trạng thái |
|---|---|---|---|---|
| 1 | Cao | Repo **không có `.gitignore`**: `node_modules/`, `dist/`, `.env.local` (chứa API key) rất dễ bị commit nhầm. **Đã thêm** `.gitignore` (commit `0ea2bc3`) | `.gitignore` | ✅ 23/12/2026 (nhật ký 23/12/2026) |
| 2 | TB | Hồ sơ (dossier) của cả 4 chương có dữ liệu nhưng **không còn nút nào mở được**: nút duy nhất nằm ở chương 02 cũ, đã bỏ ngày 22/12/2026. `ChapterDrawer` vẫn được render. Prop `onOpenDossier` được truyền xuống nhưng bỏ không ở FormationHistory, ChapterTourism, CulinaryLandSpread, ChapterCustoms (data đã có sẵn nhãn nút `dossierCtaLabel` cho chương 01, 04, 05; chương 03 chưa có) | [App.jsx:137](src/App.jsx#L137) (`handleOpenDossier`), `ChapterDrawer.jsx` | ⏳ |
| 3 | TB | Bản đồ không giải phóng WebGL context khi `destroy` (không gọi `loseContext` hay `delete*`). Hai cảnh Three.js chỉ `dispose()` mà không `forceContextLoss()`. Mở/đóng nhiều lần có thể dồn context | `engine/webglMap.js`, `FormationDiorama3D.jsx`, `FormationLowPoly3D.jsx` | ⏳ |
| 4 | TB | `ChapterDrawer` thiếu focus trap, không khoá cuộn body, không trả focus về chỗ cũ khi đóng | `ChapterDrawer.jsx` | ⏳ |
| 5 | TB | Một số chỗ cuộn bằng `window.scrollTo` smooth thay vì qua Lenis, có thể giật hoặc "đánh nhau" với Lenis trên desktop | [CulinaryLandSpread.jsx:346](src/components/culinary/CulinaryLandSpread.jsx#L346), `FormationHistory.jsx` (`goTo`) | ⏳ |
| 6 | TB | Rate limit của chat lưu trong một `Map` theo IP: không bao giờ dọn key, và mỗi instance serverless giữ một bản riêng | [api/chat.js:17](api/chat.js#L17) | ⏳ |
| 7 | Thấp | History gửi lên Gemini có thể bắt đầu bằng tin `model` (lời chào). Nếu API từ chối, chat âm thầm chuyển sang offline. **Chưa kiểm chứng** | [ChatAssistant.jsx:155](src/components/ChatAssistant.jsx#L155), [api/chat.js:63-71](api/chat.js#L63-L71) | ⏳ |
| 8 | Thấp | CSS cũ: khoảng 156/343 class trong `index.css` không được JS/JSX/HTML nào dùng (hero mây/máy bay/chim, `carto-*`, `gallery-*`, `story-chapter-*`, `ch1-timeline/folio`, `dossier-tabs`, `paper-menu`...). Kết quả dò bằng script, có thể sót vài class được ghép tên động | `src/index.css` | ⏳ |
| 9 | Thấp | Code chết: tween `#riverRippleTurb` (không có phần tử nào được render), biến `postcards` trong ChapterCustoms, nhánh `economyList` trong chatbotCore (luôn rỗng từ khi bỏ chương 02) | `App.jsx`, `ChapterCustoms.jsx`, [chatbotCore.js:74-87](src/shared/chatbotCore.js#L74-L87) | ⏳ |
| 10 | Thấp | `h1.hj-title` vẫn dính animation `heroTitleRise` từ class `.hero-title` cũ trong index.css | `index.css`, `hero-journal.css` | ⏳ |
| 11 | Thấp | Số viết cứng: ngưỡng beat của diorama `.21/.43/.63/.83` chỉ đúng khi có 5 beat; hit-test mô hình Nhà Lớn ở (1182, 657) chép lại toạ độ của waypoint 03 | `FormationDiorama3D.jsx`, [mountLongSonMap.js:1032](src/features/long-son-map/mountLongSonMap.js#L1032) | ⏳ |
| 12 | Thấp | Đóng bản đồ khi nó đang khởi động: `mountLongSonMap` vẫn chạy tiếp đến xong rồi mới bị `destroy` | `LongSonMapModal.jsx` | ⏳ |
| 13 | Thấp | README ghi cổng 5173 nhưng script dùng 5174; class `nav-link-btn--test` còn sót lại; `VITE_USE_STORY_API` trỏ tới endpoint không tồn tại | `README.md`, `Navbar.jsx`, `storyApi.js` | ⏳ |
| 14 | Thấp | Không có lint, test hay TypeScript | — | ⏳ |
| 15 | TB | Link Facebook, TikTok, Zalo và form khảo sát trong `SOCIAL_LINKS` đang là **link mẫu** (trang chủ của từng dịch vụ). Chưa có file logo Hội Sinh viên (chỗ đã chừa sẵn trong `SITE_BRAND.orgLogos`) | [longSonStory.js:30-54](src/data/longSonStory.js#L30-L54) | ⏳ |
| 16 | Thấp | Quy tắc `:focus-visible` chung ép `border-radius: 2px` (độ ưu tiên 0,1,1 thắng class đơn), nên `.floating-back-to-top`, `.ls-chat-launcher`, `.hj-btn-primary` bị vuông góc khi focus bằng bàn phím (đã đo). Mới vá riêng ở social rail | [index.css:50-56](src/index.css#L50-L56) | ⏳ |
| 17 | Thấp | Ảnh thừa sau khi bỏ chương 02: `salt-fields.webp` (khoảng 150 KB). `be-hau.webp` và `industry-bridge.webp` của chương cũ vẫn được chương khác dùng, không được xoá | `public/images/places/` | ⏳ |

## 11. Nhật ký

- Toàn bộ nhật ký nằm ở [nhat-ky.md](nhat-ky.md), xếp theo thời gian, mục mới thêm vào cuối.
- 22/12/2026: phân tích toàn bộ dự án; tạo `CLAUDE.md`, `docs/phan-tich-chi-tiet.md`, `nhat-ky.md`. Chưa sửa dòng code nào.
- 22/12/2026 (phiên 2): chỉnh giao diện theo yêu cầu của Đoàn - Hội.
  - Thêm logo Đoàn (chừa chỗ logo Hội), slogan "Du lịch cộng đồng" và dòng bản quyền ở footer.
  - Bỏ chương Kinh tế – Xã hội.
  - Làm lại social rail: 4 nút màu thương hiệu, to và dễ nhìn hơn.
  - Đã build và chụp ảnh kiểm tra trên desktop, mobile và với reduced motion.
  - Phát hiện thêm §10 #15–#17.
- 23/12/2026: thêm `.gitignore` (§10 #1 ✅). Commit thay đổi phiên 2 và tài liệu vào nhánh `chinh-giao-dien-doan-hoi` (3 commit), đã push lên GitHub, chưa merge vào `main`. Trước khi push đã bỏ dòng đồng tác giả Claude khỏi các commit (§0 quy tắc 6).
