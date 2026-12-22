# Phân tích chi tiết website Long Sơn Island

> Tài liệu tham khảo sâu cho dự án. Bản tóm tắt để làm việc hằng ngày nằm ở [CLAUDE.md](../CLAUDE.md); nhật ký làm việc nằm ở [nhat-ky.md](../nhat-ky.md).
> Viết ngày 22/12/2026, dựa trên commit `da5e193`. Số dòng (`file:dòng`) đúng với commit đó. Khi code thay đổi, cập nhật lại tài liệu này.

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Luồng khởi động và preloader](#2-luồng-khởi-động-và-preloader)
3. [Hạ tầng cuộn: Lenis, ScrollTrigger, auto-tour](#3-hạ-tầng-cuộn-lenis-scrolltrigger-auto-tour)
4. [Thành phần chung: Navbar, SplitNumber, Drawer, SocialRail, nút về đầu trang](#4-thành-phần-chung)
5. [Hero: "nhật ký hành trình"](#5-hero-nhật-ký-hành-trình)
6. [Chương 1: Thông tin chung](#6-chương-1-thông-tin-chung)
7. [Chương 1: ba chế độ xem lịch sử hình thành](#7-chương-1-ba-chế-độ-xem-lịch-sử-hình-thành)
8. [Chương 2 cũ: Kinh tế – Xã hội (đã bỏ khỏi trang)](#8-chương-2-cũ-kinh-tế--xã-hội-đã-bỏ-khỏi-trang)
9. [Chương 3: Du lịch và hoàng hôn](#9-chương-3-du-lịch-và-hoàng-hôn)
10. [Chương 4: Ẩm thực](#10-chương-4-ẩm-thực)
11. [Chương 5: Phong tục và footer](#11-chương-5-phong-tục-và-footer)
12. [Bản đồ du lịch WebGL](#12-bản-đồ-du-lịch-webgl)
13. [Trợ lý chat AI](#13-trợ-lý-chat-ai)
14. [Design system](#14-design-system)
15. [Các kỹ thuật và pattern lặp lại](#15-các-kỹ-thuật-và-pattern-lặp-lại)
16. [Vấn đề, rủi ro, gợi ý cải thiện](#16-vấn-đề-rủi-ro-gợi-ý-cải-thiện)
17. [Phụ lục](#17-phụ-lục)

---

## 1. Tổng quan

### 1.1 Sản phẩm

Đây là trang web một trang (single page) theo dạng **scrollytelling**: người đọc cuộn xuống và câu chuyện về xã đảo Long Sơn mở ra theo từng chương. Nội dung gồm:

- **Hero**: bìa "sổ tay hành trình" có ảnh sông nước, collage polaroid và tuyến đường vẽ tay.
- **4 chương** (chương "Kinh tế – Xã hội" đã bỏ ngày 22/12/2026): 01 Thông tin chung · 02 Phát triển du lịch · 03 Ẩm thực địa phương · 04 Phong tục tập quán.
  - Id DOM giữ như cũ để không vỡ liên kết: `#chapter-01`, `#chapter-03`, `#chapter-04`, `#chapter-05`.
  - Các mục §6–§11 của tài liệu này gọi tên chương theo id. Ví dụ "Chương 3" là `#chapter-03`, nay hiển thị số 02.
- **Nhận diện**: website do Đoàn - Hội Trường Cao đẳng Công nghệ Thủ Đức thực hiện. Navbar có logo Đoàn (chừa sẵn chỗ cho logo Hội) và slogan "Du lịch cộng đồng"; footer có dòng bản quyền.
- **Bản đồ du lịch**: viết bằng WebGL thuần, có 11 điểm đến, bay camera kiểu điện ảnh và "sách" giới thiệu từng điểm.
- **Hai cảnh 3D lịch sử** (Three.js): diorama giấy cắt và không gian low-poly "1900–1929".
- **Trợ lý chat** dùng Gemini, có chế độ offline.

Tinh thần thiết kế xuyên suốt: **giấy, mực và hải đồ**. Nền giấy `#F5F1E8`, chữ serif Newsreader, chữ viết tay Charm, nét mực vẽ tay, băng keo washi, ảnh polaroid, con dấu bưu điện, la bàn và vạch hải đồ. Ngay cả âm thanh và hiệu ứng (sông, chim, chuông chùa, sóng) cũng bám theo không khí miền sông nước.

### 1.2 Công nghệ

| Gói | Phiên bản | Vai trò |
|---|---|---|
| react / react-dom | 18.3 | Giao diện, `lazy` + `Suspense`, `StrictMode` |
| vite + @vitejs/plugin-react | 5.4 / 4 | Dev server (cổng 5174), build |
| gsap | 3.15 | Timeline, ScrollTrigger, `quickTo`, `matchMedia`, `context`, `ticker` |
| lenis | 1.3 | Cuộn mượt trên desktop |
| three | 0.187 | Diorama giấy và cảnh low-poly 3D |
| lucide-react | 0.469 | Icon trong khung chat |

Không có Tailwind, TypeScript, ESLint hay test. Bản đồ **không dùng Three.js**: toàn bộ là WebGL thuần viết tay.

### 1.3 Thư mục và quy mô

Tổng khoảng 33.6k dòng (tính cả `package-lock.json`). Các file lớn nhất:

| File | Dòng |
|---|---|
| `src/index.css` | 4,408 |
| `src/features/long-son-map/styles.css` | 3,068 |
| `src/features/long-son-map/mountLongSonMap.js` | 1,553 |
| `src/components/FormationLowPoly3D.jsx` | 1,288 |
| `src/styles/formation-history.css` | 1,057 |
| `src/components/FormationDiorama3D.jsx` | 1,034 |
| `src/data/longSonStory.js` | 946 |
| `src/App.jsx` | 815 |

### 1.4 Sơ đồ import

```
main.jsx → index.css
  ├─ VITE_MAP_ONLY=true → lazy LongSonMapModal (standalone)
  └─ lazy App (nạp trước culinary.css, culinary-land.css)
App → Navbar, HeroCinema (hero-journal.css), ChapterGeneral,
      ChapterTourism, ChapterCulinary, ChapterCustoms, ChapterDrawer, ChatAssistant (chat-assistant.css),
      SocialRail (social-rail.css, lucide-react), EstuaryTidePreloaderRing, services/storyApi → data/longSonStory,
      lazy LongSonMapModal (tải trước lúc rảnh)
ChapterGeneral → BarefootTrail (shared/barefootGeometry), SplitNumber, FormationHistory (formation-history.css),
      formation-lowpoly-3d.css, lazy FormationDiorama (formation-diorama.css → FormationMobileStory,
      lazy FormationDiorama3D), lazy FormationLowPoly3D (diorama/terrain, forest, fleet, village → buildings3d,
      cutout, soundscape, tiltController; FormationMobileStory)
ChapterTourism → SplitNumber
ChapterCulinary → culinary/CulinaryInkSketches, culinary/CulinaryLandSpread
      (DishOrbitDecor, LandInkMarginSketches, TideCompassCanvas)
ChapterCustoms → BarefootTrail
LongSonMapModal → features/long-son-map/mountLongSonMap (+ styles.css)
      → services (waypointService, ambientAudio), engine (webglMap → paperTrees, glbModel, floatingRafts,
        chaVaBridge; atmosphere → shared/barefootGeometry), ui (chronicleView, mapTemplate), config/mapConfig
api/chat.js → src/data/longSonStory.js + src/shared/chatbotCore.js + public/long-son-map/waypoints.json (đọc bằng fs)
```

---

## 2. Luồng khởi động và preloader

### 2.1 `index.html`

- `lang="vi"`, `viewport-fit=cover` (tràn sát tai thỏ trên iPhone).
- Preload `/images/brand/loading.webp` (logo của preloader) và `/images/hero-assets/hero-river.webp` với `fetchpriority="high"`, để ảnh hero sẵn sàng sớm nhất có thể.
- Google Fonts: Be Vietnam Pro 300–600, Charm, Newsreader (có trục opsz và chữ nghiêng), Playwrite VN.

### 2.2 `src/main.jsx`

- [main.jsx:5-9](../src/main.jsx#L5-L9): khi `VITE_MAP_ONLY === 'true'`, trang chỉ render `LongSonMapModal standalone` (fallback là vòng xoay "Đang mở bản đồ Long Sơn…").
- Ngược lại, `lazy` import `App`, đồng thời nạp song song `culinary.css` và `culinary-land.css` để CSS có sẵn khi App xuất hiện. Fallback là một `div` nền `#F5F1E8` cao 100vh, cùng màu với preloader nên không bị chớp.
- Có bọc `StrictMode`. Ở chế độ dev, effect chạy hai lần, nên mọi effect đều phải dọn dẹp sạch.

### 2.3 Dữ liệu: `services/storyApi.js`

- `getInitialStoryData()` gom các export của `data/longSonStory.js` thành object `story` (camelCase), `source: 'local-fallback'`.
- Từ 22/12/2026 `story` có thêm `brand` (`SITE_BRAND`: tên, slogan, logo đơn vị) và `socialLinks` (`SOCIAL_LINKS`); bỏ `economySection`, `economyChapters`.
- `fetchLongSonStory(signal)` chỉ gọi `/api/long-son` khi `VITE_USE_STORY_API === 'true'`, rồi merge vào `story`. **Endpoint này không tồn tại trong repo**, nên mặc định trang chạy hoàn toàn bằng dữ liệu tĩnh.

### 2.4 Pipeline "lộ trang" trong `App.jsx`

Code ở [App.jsx:346-400](../src/App.jsx#L346-L400):

1. Chờ `decode()` của mọi `img.hero-photo` cộng `document.fonts.ready`.
2. Đua (`Promise.race`) với hai mốc thời gian:
   - `minCurtain` **1100ms**: preloader hiện ít nhất 1.1s cho khỏi chớp;
   - `maxAssetsTimeout` **2600ms**: mạng chậm cũng không chờ quá lâu.
3. Xong thì `setIsAssetsReady(true)`. Cứu hộ cứng sau **4200ms**: dù sao trang cũng hiện.
4. Vòng preloader chạy nốt tới 100% rồi gọi `onRingComplete` → `finishSetupAndReveal()`:
   - `ScrollTrigger.sort()` + `refresh()` (tính lại vị trí sau khi layout đã ổn định);
   - `setIsSiteReady(true)`;
   - sau double rAF, `.hero-stage` nhận `is-entering` + `is-revealed` ([App.jsx:356](../src/App.jsx#L356)).
5. Sau **1450ms** ([App.jsx:358-364](../src/App.jsx#L358-L364)): gỡ hai class trên, thêm `is-settled`, unmount preloader.

Ý nghĩa của các class vòng đời hero:

| Class | Ý nghĩa |
|---|---|
| (không có) | Trạng thái ẩn ban đầu |
| `is-entering` + `is-revealed` | Chạy animation mở màn: vòng tròn nở, zoom, vẽ nét, polaroid rơi, đóng dấu |
| `is-settled` | Tắt các animation một lần, bỏ `clip-path`, để trạng thái cuối đứng yên |
| `is-offscreen` | Hero đã ra khỏi màn hình: tạm dừng các animation vô hạn (Ken Burns, thuyền, nắng) để đỡ tốn CPU/GPU |

Có `prefers-reduced-motion`: hiện brand và đánh dấu trang sẵn sàng ngay, bỏ preloader, không tạo timeline nào.

### 2.5 `EstuaryTidePreloaderRing.jsx`: vòng la bàn "thuỷ triều cửa sông"

**Canvas và vạch chia**
- Canvas 2D, DPR ≤ 2, kích thước tối thiểu 240px; `ResizeObserver` dựng lại canvas khi đổi cỡ.
- **72 vạch chia**: cứ 18 vạch có một vạch chính (dài 9px, màu đỏ), cứ 6 vạch có một vạch phụ (5.5px), còn lại là vạch nhỏ (3px).
- Vạch được **vẽ gộp theo nhóm màu**: mỗi nhóm một `beginPath`/`stroke`, thay vì 72 lần stroke riêng.

**Tiến độ** ([EstuaryTidePreloaderRing.jsx:103-104](../src/components/EstuaryTidePreloaderRing.jsx#L103-L104))
- Khi chưa `isDone`: chạy easeInOutSine tới **0.92** trong 1.32s (trễ 0.09s), "giả vờ" tải tới 92% rồi chờ.
- Khi `isDone`: tăng nhanh với tốc độ `max(0.45, phần còn lại × 4.5)` mỗi giây cho tới 1.

**Hình vẽ**
- Cung chính màu đỏ `#C34B32`, nét 1.9, đầu tròn, có chấm ở đầu mút.
- Cung trong màu teal chạy ngược chiều (0.85 lần độ quét).
- Chữ "LONG SƠN · xx%" ghi thẳng vào `textContent`, **không setState**, nên React không phải re-render mỗi frame.

**Kết thúc**
- Đạt 99.5% thì chờ 0.16s, gọi `onRingComplete` đúng một lần (`notifiedRef`).
- Một vòng gợn lan ra trong 0.5s, rồi vòng rAF tự dừng. `dt` được kẹp trong [0.004, 0.033].

**CSS**
- `.site-preloader` (fixed, z-index 95, nền giấy) mờ dần 0.45s.
- 4 góc khung; logo tròn chạy `preloaderEmblemIn` (scale .93→1).
- Kích thước vòng: `clamp(236px, min(74vw, 56svh), 388px)`.

---

## 3. Hạ tầng cuộn: Lenis, ScrollTrigger, auto-tour

### 3.1 Đăng ký và cấu hình

- `gsap.registerPlugin(ScrollTrigger)`.
- `ScrollTrigger.config({ ignoreMobileResize: true })`: trên mobile, thanh địa chỉ co giãn làm đổi chiều cao viewport liên tục. Cấu hình này giúp không phải refresh mỗi lần như vậy, đỡ giật.

### 3.2 Lenis ([App.jsx:239-253](../src/App.jsx#L239-L253))

```js
// Chỉ bật khi không reduced-motion VÀ (pointer: fine) and (hover: hover), tức desktop
lenis = new Lenis({ duration: 0.78, lerp: 0.13, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);           // ScrollTrigger đọc vị trí mới mỗi lần Lenis cuộn
gsap.ticker.add((time) => lenis.raf(time * 1000));  // một vòng rAF duy nhất (của GSAP) cho cả hai
gsap.ticker.lagSmoothing(500, 33);
```

- Mobile dùng cuộn gốc của trình duyệt: mượt sẵn, không "đánh nhau" với quán tính chạm.
- Mọi vùng cuộn lồng (drawer, chat, modal, bản đồ) gắn `data-lenis-prevent` để Lenis không "nuốt" sự kiện wheel.
- Mở bản đồ thì `lenis.stop()`, đóng thì `lenis.start()`.

### 3.3 `scrollToSection` ([App.jsx:90-135](../src/App.jsx#L90-L135))

- Nhận `id` của section, một con số (toạ độ y), hoặc `'top'`. Tham số mặc định `duration = 1.2`.
- Luôn dừng auto-tour trước.
- **`'top'`**:
  - Nếu đang cách đầu trang hơn 2.5 viewport: bật màn che `page-top-veil` (180ms), nhảy tức thì về 0, rồi tắt màn che sau rAF + 60ms. Người dùng không phải xem một cú cuộn dài chóng mặt.
  - Nếu gần hơn: cuộn mượt 0.65s.
- **Phần tử**: `lenis.scrollTo(target, { offset: -64 })` (chừa chỗ cho navbar). Fallback là `scrollIntoView`.
- Hàm được truyền xuống các chương qua prop `onNavigate`.

### 3.4 Auto-tour "Bắt đầu hành trình" ([App.jsx:141-230](../src/App.jsx#L141-L230))

Nút CTA ở hero kích hoạt một vòng rAF tự cuộn cả trang như một "chuyến tham quan":

```
speed = 225 px/s
      × (0.45 + 0.55 · startEase)   // khởi động mượt trong 0.35s
      × heroBoost                   // ×1.9 khi còn trong vùng hero (0.95 viewport), giảm dần về 1 trong 280px
      × endEase                     // còn < 180px tới cuối thì chậm dần (tối thiểu 0.25)
dt được kẹp ở 0.05
```

- Dừng khi người dùng `wheel`, `touchstart`, hoặc bấm phím (mũi tên, PageUp/Down, Home, End, Space, Esc). Người dùng luôn giành lại quyền điều khiển.
- Cuộn bằng `lenis.scrollTo(y, { immediate: true })`, hoặc `window.scrollTo` + `ScrollTrigger.update()` khi không có Lenis.
- Bật reduced-motion thì chỉ cuộn thẳng tới `#chapter-01`.

### 3.5 Các trigger toàn trang (trong `gsap.context`, [App.jsx:281-631](../src/App.jsx#L281-L631))

| Trigger | Tác dụng |
|---|---|
| `.opening-essay` start `top 58px` | Đổi navbar sáng/tối (`isHeroOverNav`) |
| Mỗi `#chapter-0x` (01, 03, 04, 05), `top 46%` / `bottom 46%` | `setActiveNavId` (chấm active trên navbar) |
| `.hero-stage` onLeave | Thêm `is-offscreen` để tạm dừng animation hero |
| `.sunset-section` | `isTwilight`: root có class `is-twilight`, navbar chuyển sáng |
| `.ch1-reveal` | Fade lên, stagger 0.08 (trigger `.ch1-ledger-band` top 76%, chạy một lần) |
| `.general-stats-row .digit-reel-strip` | Odometer, xem §4.2 |
| `.sunset-frame` | `clip-path: inset(10% 8% … round 4px)` → `inset(0)` scrub; `.sunset-photo` scale 1.1→1 |
| `.customs-cinema-frame` | Khung mở tương tự; `.customs-cinema-photo` scale 1.08→1 |
| `.quote-word` | Opacity → 1, stagger 0.04, scrub (`.heritage-quote` top 82% → bottom 44%): chữ sáng dần theo cuộn |

### 3.6 `gsap.matchMedia` theo mốc 960px

- **≤959px**: một trigger `onUpdate` bật `isScrolled` khi cuộn quá 20px và hiện logo navbar khi quá 130px.
- **≥960px**:
  - **Parallax chuột** bằng `gsap.quickTo`: `.hero-photo-bg` ±4/3px, `.hero-title-par` ±10/6px. Chỉ hoạt động khi tiến độ hero ≤ 0.12.
  - **Timeline hero** ([App.jsx:502-531](../src/App.jsx#L502-L531)): pin `.hero-stage` từ `top top` tới `+=90%` ([App.jsx:506](../src/App.jsx#L506)), `scrub: true`, `anticipatePin: 1`. Các bước:
    - `.hero-title-depth` yPercent −5; `.hero-photo-bg` scale 1.01→1.05;
    - `.hj-torn-corner` mờ và tụt xuống 18px; `.hero-intro-footer` nhấc lên và mờ;
    - `.hero-expanded-stage` yPercent 100→0: "trang giấy" chứa 3 mục lục trượt lên che hero;
    - `.hj-band-col` hiện stagger; `.hero-paper-rise` trồi lên ở mốc 0.78;
    - logo navbar hiện khi progress ≥ 0.36.

### 3.7 Giữ ScrollTrigger luôn đúng

- `ResizeObserver` trên root: chiều cao đổi ≥2px thì debounce 140ms, rồi `ScrollTrigger.sort()` + `refresh()`. Nhờ vậy lazy component, ảnh tải xong hay font đổi đều không làm lệch vị trí trigger.
- Nút về đầu trang có vòng tiến độ: circle r=19, chu vi 119.38, `strokeDashoffset = chu vi × (1 − tỉ lệ cuộn)`.
- Khi unmount, cleanup đầy đủ: `ctx.revert()`, `ticker.remove`, `lenis.destroy()`, ngắt observer và listener.

---

## 4. Thành phần chung

### 4.1 `Navbar.jsx` (bọc `memo`)

- Class trạng thái: `is-light` (nằm trên nền tối: hero hoặc hoàng hôn), `is-scrolled` (có nền), `is-menu-open`.
- **Cụm nhận diện bên trái** (`.editorial-nav__identity`, thêm ngày 22/12/2026). Dữ liệu lấy từ `SITE_BRAND`.
  - **Logo đơn vị** (`.editorial-nav__orgs`): hiện có Huy hiệu Đoàn `public/images/brand/logo-doan-tncs-hcm.webp` (174×192, nền trong suốt).
    - Cao 40px; mobile 34px; ≤374px còn 30px. Có vạch ngăn bên phải.
    - Logo Hội Sinh viên đang chờ file: chép ảnh vào `public/images/brand/` rồi bỏ comment dòng `hoi` trong `SITE_BRAND.orgLogos`.
  - **Nút logo Long Sơn**: SVG Nhà Lớn (mái `#C34B32`, cột `#174F40`, sóng `#43858A`; đổi sang tông sáng khi `is-light`) và khối chữ hai dòng.
    - Dòng trên "Long Sơn"; dòng dưới slogan "Du lịch cộng đồng" viết bằng Charm 15px (mobile 13px), màu `#9C422B`.
    - Ở màn ≤340px thì ẩn SVG để đủ chỗ cho nút Bản đồ và menu.
  - `hero-journal.css` ép nút logo luôn hiện (`opacity: 1`). Tuy vậy `aria-hidden` và `tabIndex` vẫn bật tắt theo `showNavBrand`, nên ở đầu trang logo nhìn thấy được nhưng trình đọc màn hình bỏ qua. Click logo thì về `'top'`.
  - Selector `.island-story .editorial-nav .editorial-nav__brand span` (hero-journal.css) tô mọi `span` thành `#1E2420`. Vì vậy màu slogan phải dùng selector 4 class mới thắng.
- 4 nút chương cộng nút "Bản đồ" (class `nav-link-btn--test`, tên còn sót từ lúc thử nghiệm).
- **Mobile**: nút bản đồ, hamburger 2 vạch, sheet trượt vào với số 01–04 và chấm active; click backdrop hoặc Esc để đóng.
- `hero-journal.css` ghi đè trạng thái `is-light` thành nền giấy `blur(10px)` chữ tối, nên thực tế navbar gần như luôn chữ tối. Hover/active màu `#9C422B`.
- Chiều cao: desktop 74px (trước khi có slogan là 65.5px); mobile cố định 56px.

### 4.2 `SplitNumber.jsx`: số chạy kiểu đồng hồ cơ (slot reel)

**Tách chuỗi**
- Regex tách chuỗi thành token: `dòng sông | km² | ha | km | giờ | m | chữ số | ký hiệu | chữ | khoảng trắng`.
- Mỗi loại token được biến thành một **cuộn** (reel), tức một cột chứa nhiều ô:
  - **Chữ số** t → `[t+6, t+7, t+8, t+9, t] % 10` (quay qua 4 số rồi dừng ở số thật);
  - **Đơn vị** → `UNIT_REEL_MAP` ([SplitNumber.jsx:4](../src/components/SplitNumber.jsx#L4)), ví dụ `km²` quay qua `m², ha, km, m, km²`;
  - **Ký hiệu** → lấy từ bộ `+ − × ÷ ~ –`.
- Các cuộn chẵn đảo ngược thứ tự và có `data-dir="down"`; cuộn lẻ có `data-dir="up"`. Nhờ vậy các cột quay ngược chiều nhau trông "máy móc" hơn.
- `data-order` dùng cho stagger.

**Animation** (nằm ở `App.jsx` cho chương 1, ở `ChapterTourism.jsx` cho chương 3)
- `yPercent` −80→0 (down) hoặc 0→−80 (up); thời lượng `1.05 + order·0.08`, trễ `order·0.05`, `power3.out`, chạy một lần.

**Accessibility**: `aria-label` mang nguyên văn chuỗi, các ô quay đều `aria-hidden`, nên trình đọc màn hình đọc đúng con số.

### 4.3 `ChapterDrawer.jsx`: ngăn kéo "hồ sơ chi tiết"

- Render khi `activeDossierId` khác null. Có `role="dialog"` + `aria-modal`, tự focus nút Đóng; Esc hoặc click nền thì đóng.
- Vùng cuộn có `data-lenis-prevent`.
- Nội dung: kicker, tiêu đề, ảnh lớn, đoạn dẫn, bảng `dl` dữ kiện, các mục.
- **Thiếu**: focus trap (Tab có thể lọt ra ngoài), khoá cuộn body, trả focus về nút đã mở khi đóng.
- Dữ liệu `CHAPTER_DOSSIERS` còn 4 hồ sơ (`chapter-01/03/04/05`), nhưng **không còn nút nào mở drawer**. Nút mở duy nhất nằm ở chương 02 (Kinh tế – Xã hội), đã bỏ ngày 22/12/2026.

### 4.4 `SocialRail.jsx` + `styles/social-rail.css`

Làm lại ngày 22/12/2026 cho to và dễ nhìn hơn.

- **Dữ liệu**: 4 liên kết lấy từ `SOCIAL_LINKS` trong file data.
  - Thứ tự từ trên xuống: Facebook, TikTok, Zalo, vạch ngăn, Khảo sát ý kiến.
  - **Link hiện vẫn là link mẫu** (trang chủ chung; form khảo sát chưa có).
- **Nút**: vòng tròn 42px (≤540px: 38px), tô màu nhận diện qua biến `--rail-brand`.

  | Nút | Màu | Icon |
  |---|---|---|
  | Facebook | `#1877F2` | chữ "f" SVG |
  | TikTok | `#111111` | nốt nhạc vẽ 3 lớp: xanh ngọc `#25F4EE`, hồng `#FE2C55`, trắng |
  | Zalo | `#0068FF` | chữ "Zalo" |
  | Khảo sát ý kiến | `#A44226` (màu CTA của trang) | `ClipboardCheck` của lucide-react |

- **Khung**: "viên thuốc" nền giấy rộng 56px, `right: 18px; bottom: 136px`.
  - Tâm thanh cách mép phải 46px, thẳng hàng với nút về đầu trang và nút chat.
  - Cách nút về đầu trang 12px. Ở ≤540px: `right: 12px; bottom: 122px`.
- **Hover/focus**: nút nhấc lên 2px và có quầng màu `color-mix(in srgb, var(--rail-brand) 20%, transparent)`. Nhãn tên (`::after` với `content: attr(data-label)`) trượt ra bên trái. Mobile ẩn nhãn.
- **Focus bàn phím**: viền `--accent`. Phải đặt lại `border-radius: 50%` vì `a:focus-visible { border-radius: 2px }` trong `index.css` có độ ưu tiên (0,1,1), cao hơn class đơn.
- **Accessibility**: `aria-label` dạng "Facebook (mở thẻ mới)"; link mở tab mới với `rel="noopener noreferrer"`.
- **Reduced motion**: tắt transition và dịch chuyển.
- Ẩn khi bản đồ mở (cùng với ChatAssistant).

---

## 5. Hero: "nhật ký hành trình"

File: `HeroCinema.jsx`, `styles/hero-journal.css`, cộng một phần `index.css` (bloom, zoom).

### 5.1 Thứ tự lớp (z-index)

| z | Lớp | Hiệu ứng |
|---|---|---|
| — | `.hero-cinema-layer` | `clip-path: circle(0% at 43.5% 51%)` → `heroCircleBloom` 1.35s nở tới 150%: hero "mở mắt" từ một vòng tròn |
| — | `.hero-cinema-enter` | `heroEnterZoom` 1.45s, scale 1.09→1 |
| 1 | `.hj-bg-motion-wrap` | Ảnh `hero-river` + **Ken Burns** `hjKenBurns` 24s alternate (scale 1→1.045, dịch −0.6%/−0.4%); filter brightness 1.04, contrast .88, saturate .78 (màu ảnh cũ) |
| 1 | `.hj-sun-shimmer` | Gradient tròn vàng, `mix-blend-mode: soft-light`, `hjSunShimmer` 8.5s (opacity .42↔.92, scaleX .96↔1.06): nắng lấp lánh |
| 2 | `.hj-top-paper-tint` | Gradient màu giấy phủ phía trên cho chữ dễ đọc |
| 3 | `.hj-vintage-map` | Bản đồ cổ, `multiply`, opacity .36, mask tròn |
| 4 | `.hj-boat-etching` | Tranh khắc thuyền, `hjBoatDrift` 11s |
| 6 | `.hj-layout` | Grid 2 cột: chữ \| collage |
| 7 | `.hj-torn-corner` (trái/phải) | Góc giấy rách + thuyền tam bản `hjSampanBob` 7.5s |
| 9 | `.hero-intro-footer` | Gợi ý cuộn (scroll cue) |
| 10 | `.hero-expanded-stage` | Băng giấy rách chứa 3 mục lục, trượt lên khi cuộn |
| — | `.hero-paper-rise` | Mép giấy trồi lên ở cuối timeline |

### 5.2 Parallax chuột 3 lớp ([HeroCinema.jsx:43-93](../src/components/HeroCinema.jsx#L43-L93))

- `pointermove` trên stage tính `tx, ty ∈ [−1, 1]`. Mỗi frame lerp 0.08; vòng rAF **tự dừng khi đã hội tụ**.
- Ghi ra CSS var `--hj-px`, `--hj-py`. CSS nhân với biên độ riêng cho từng lớp:
  - nền: (−8, −5) px;
  - bản đồ cổ: (−12, −7) px;
  - collage: (+11, +7) px.
- Hai lớp chạy **ngược chiều nhau**, tạo cảm giác chiều sâu.
- Bỏ qua khi hero `is-offscreen`, khi reduced-motion, hoặc khi thiết bị không có con trỏ chính xác.
- Trên desktop, App còn có thêm parallax `gsap.quickTo` (§3.6). Tổng cộng hai hệ parallax chồng lên nhau.

### 5.3 Cột chữ

- Kicker "KHÁM PHÁ · TRẢI NGHIỆM · CẢM NHẬN".
- **h1** Newsreader `clamp(64px, 8.6vw, 134px)`, màu `#1E362B`.
  - Chữ nhấn (`.hj-word-accent`) có **gạch chân bút lông SVG** tự vẽ: `stroke-dashoffset` 102→0 trong 0.95s, trễ .25s.
  - Lưu ý: h1 vẫn dính `heroTitleRise` từ `.hero-title` cũ trong `index.css` (chữ trồi lên từ `translateY(38%)`).
- Phụ đề font Charm "Hành trình giữa miền sông nước", sau đó là đoạn mô tả.
- **CTA**:
  - "Bắt đầu hành trình": viên thuốc đỏ `#A44226`, hover `#8B341B` và nhấc 1px; bấm vào chạy auto-tour (§3.4).
  - "Gợi ý lịch trình 1 ngày trên đảo": nút tròn biểu tượng play, dẫn tới `chapter-03`.

### 5.4 Cột collage (chỉ desktop)

- **Tuyến đường**: SVG nét đứt (`stroke-dasharray: 2.6 4.8`).
  - Nét đứt không thể "vẽ dần" bằng dashoffset (vì dasharray đã dùng cho nét đứt). Vì vậy tác giả **lộ nó bằng mask**: một path liền trong `<mask>` chạy dashoffset 102→0 (1.05s, trễ .42s).
  - Điểm đầu mờ dần vào; điểm đích scale .6→1 lúc 1.05s; chữ "Long Sơn" (Charm) trượt vào lúc 1.1s.
- **Hai polaroid** (cổng Nhà Lớn, ghe Sấm) rơi xuống và xoay (trễ .28s và .44s).
  - Băng keo washi làm bằng `::before`, vân giấy làm bằng `::after` (`multiply`).
  - Hover: nhấc 8px, xoay nhẹ, scale 1.028.
- **Con dấu bưu điện**: SVG tròn, chữ chạy theo vòng bằng `textPath` ("LONG SƠN" / "MIỀN SÔNG NƯỚC"). Hiệu ứng "đóng dấu": rotate −24°/scale 1.16 → −14°/scale 1, trễ .68s.

### 5.5 Scroll cue và băng mục lục

- **Scroll cue**: `hjScrollCueAutoHide` 4.6s (trễ .35s) hiện lên rồi tự ẩn (kết thúc bằng `visibility: hidden`). Bánh xe của icon chuột nảy bằng `hjWheelBounce`. Trên mobile, chữ đổi thành "Vuốt lên để khám phá".
- **Băng mục lục** (`.hero-expanded-stage`, chỉ hiện ở desktop): 3 cột `.hj-band-col`, mỗi cột có badge, kicker, tiêu đề, phụ đề. Bấm vào thì `onNavigate(item.target)`.
  - Từ 22/12/2026, kicker và icon lấy từ dữ liệu: `HERO_DATA.highlights[].kicker` và `.badge`. `BAND_BADGES` là object gồm `overview`, `heritage`, `river`, không còn gán theo vị trí trong mảng.
  - Ba cột hiện tại: 01 · TỔNG QUAN (Thông tin chung), 02 · TRẢI NGHIỆM (Phát triển du lịch), 03 · ĐẶC SẢN (Ẩm thực địa phương).
  - Hover: cột nhấc lên, badge scale 1.04, tiêu đề chuyển đỏ, vạch ngăn chuyển đỏ. Vạch của cột kế bên cũng đổi màu nhờ selector `+`.

### 5.6 Responsive và reduced motion

- **≤960px**: một cột, ẩn collage và thuyền.
- **≤600px**: CTA dồn xuống đáy (`margin-top: auto`), chữ sáng có `text-shadow`, ẩn tam bản, đổi `object-position` của ảnh.
- **Reduced motion**: tắt mọi animation, nét vẽ hiện sẵn.

---

## 6. Chương 1: Thông tin chung

File: `ChapterGeneral.jsx` (`#chapter-01`), bọc trong `.journey-walk-stage` cùng `<BarefootTrail variant="journey">`.

### 6.1 "Cổng" mở chương (desktop)

Một timeline scrub (top 64% → bottom 88%):

- `.ch1-portal-photo`: `clip-path: inset(0)` → `inset(0 54% 0 0)`. Ảnh co dần sang trái, nhường chỗ cho chữ.
- `.ch1-portal-img`: scale 1.12→1, xPercent −14 (bù chuyển động để ảnh không bị "trượt").
- `.ch1-line-inner`: yPercent 115→0, stagger. Từng dòng chữ trồi lên từ một khung `overflow: hidden` (kỹ thuật "line mask reveal").
- `.ch1-portal-copy` fade lên.

### 6.2 Dải sổ cái (ledger band)

- Ghi chú bối cảnh (`.ch1-reveal`) và hàng số liệu `SplitNumber` (diện tích, dân số...). Odometer được animate từ `App.jsx`.

### 6.3 `BarefootTrail.jsx`: dấu chân trần

Dấu chân gợi tục đi chân trần khi vào Nhà Lớn Long Sơn. Có 2 biến thể: `journey` (chương 1) và `quote` (quanh câu trích ở chương 5). **Chỉ chạy trên desktop** (stage ≥960px).

1. **Đo DOM**: `getBoundingClientRect` của `.ch1-portal-stage`, `.ch1-ledger-band`, `.ch1-context-note`, `.general-stats-row`, `.ch1-history-shell` (biến thể quote đo `.heritage-quote-inner`). Từ đó dựng 2–3 đoạn **Bézier bậc 3** men theo lề, vòng qua ghi chú rồi băng ngang.
2. **Lấy mẫu bước chân**, `sampleFootstepsByStride` ([BarefootTrail.jsx:25](../src/components/BarefootTrail.jsx#L25)):
   - 140 mẫu mỗi đoạn, tính độ dài cộng dồn, cứ **64px** (một sải chân) đặt một bước;
   - tiếp tuyến lấy từ ±4 mẫu, suy ra pháp tuyến; lệch hông **13.5px**, trái/phải xen kẽ;
   - góc xoè ±6° cộng một chút ngẫu nhiên; có hai góc riêng cho đi xuống và đi lên (xoay 180°).
3. **Đo lại** khi `ResizeObserver` báo hoặc `document.fonts.ready`; các lần đo được gom vào một rAF.
4. **Animation** trên `gsap.ticker` ([BarefootTrail.jsx:410](../src/components/BarefootTrail.jsx#L410)), dùng chung nhịp với Lenis:
   - một "người đi bộ" tiến về bước gần nhất với **dòng đọc ở 54% chiều cao viewport** ([BarefootTrail.jsx:306](../src/components/BarefootTrail.jsx#L306));
   - nhịp bước 0.115s khi còn xa (>4 bước), 0.15s, rồi 0.185s khi tới gần, tức là đi chậm lại khi sắp tới nơi; nếu tụt lại quá 10 bước thì nhảy cóc;
   - mỗi dấu chân ([BarefootTrail.jsx:257-260](../src/components/BarefootTrail.jsx#L257-L260)): **ấn** 0.13s (opacity .15→.86, scale .88→1), **giữ** .42s, **phai** 1.15s (lũy thừa 1.35);
   - hướng cuộn quyết định dấu chân quay xuống hay quay lên.
5. **SVG**:
   - Một symbol bàn chân (đế, 2 đệm áp lực, 5 ngón hình ellipse) được tái dùng bằng `<use>`.
   - Filter `feTurbulence` + `feDisplacementMap` làm mép dấu nhoè như in trên bùn.
   - Transform và opacity được ghi thẳng vào ref, không qua React.
6. Hình học bàn chân nằm ở `shared/barefootGeometry.js`, dùng chung cho SVG và canvas. `drawBarefootOnCanvas` ([barefootGeometry.js:27](../src/shared/barefootGeometry.js#L27)) cache `Path2D`; bản đồ dùng hàm này để in dấu chân dọc đường bay (§12.6).

### 6.4 Bộ chuyển chế độ xem lịch sử

- Hai nút "1" (editorial → `FormationHistory`) và "2" (ink2d → lazy `FormationDiorama`).
- Nút "Khám phá ở góc nhìn khác" gọi `onOpenAltView` ([ChapterGeneral.jsx:137-141](../src/components/ChapterGeneral.jsx#L137-L141)):
  - **xin quyền cảm biến chuyển động** `DeviceMotionEvent.requestPermission()`. Trên iOS 13+, lệnh này phải chạy trong lúc người dùng vừa bấm, nên được gọi ngay tại đây;
  - được phép thì đặt `window.__lsTiltPermGranted = true`;
  - sau đó mở modal `FormationLowPoly3D` (lazy), loader "Long Sơn · 1900 – 1929 / Đang mở không gian lịch sử...".

---

## 7. Chương 1: ba chế độ xem lịch sử hình thành

### 7.1 Chế độ 1: `FormationHistory.jsx`, "sổ tay lịch sử"

**Desktop** (≥960, có theo dõi khi `matchMedia` đổi):

**Bố cục**
- Section `.fhx` cao `calc((số thẻ − 1) · 75svh + 100svh)`; `.fhx-stage` sticky 100svh, nền vân giấy cổ (`multiply`).

**Chồng ảnh** (`updateStack(progress)`, [FormationHistory.jsx:334](../src/components/FormationHistory.jsx#L334))
- ScrollTrigger scrub gọi `updateStack` theo progress.
- Thanh tiến độ dọc `scaleY`.
- Thẻ chưa tới xếp chồng phía sau, sâu tối đa 3 lớp: mỗi lớp scale −3.2%, y +12px, lệch x theo `REST_X_OFFSETS`, xoay theo `REST_ANGLES` ([FormationHistory.jsx:9](../src/components/FormationHistory.jsx#L9)).
- Thẻ đã qua **bay lên**: y −165%, lệch x ±42, xoay thêm ±7°, ease lũy thừa 2.2, rồi ẩn.

**Trang trí thẻ**
- Băng keo washi (4 kiểu theo thời kỳ), kẹp giấy SVG ở thẻ chẵn, icon phóng to.
- Thẻ đang active bấm vào mở **lightbox**: `createPortal` vào `body`, khoá `overflow` của body, Esc để đóng.

**Cột trái**
- Dateline lớn ("Long Sơn, / năm 1900").
- Nút timeline: `goTo`, dùng `window.scrollTo` gốc, chưa qua Lenis.
- Đường nét đứt có vòng xoắn chạy lặp; các hình phác thảo.

**`JOURNAL_PAGES`** ([FormationHistory.jsx:11](../src/components/FormationHistory.jsx#L11)): 4 trang viết cứng trong component.
- Ghi chú bên lề, kèm mũi tên vẽ tay (dashoffset, trễ 1.08s khi thẻ active).
- Doodle (chim, buồm, muối, sao) và ảnh phác thảo `.webp` **lộ dần bằng mask zig-zag**: trong `<mask>` có một path zig-zag nét rộng 26/36. Path này chạy dashoffset, trông như nét bút tô qua tô lại (transition 1.35–1.42s).

**Chữ "viết tay"**, `renderHandwrittenWords` ([FormationHistory.jsx:277](../src/components/FormationHistory.jsx#L277)):
- Mỗi từ là một `span.fhx-ink-word` với `--ink-delay` tăng dần.
- CSS `mask-image: linear-gradient(...)` với `mask-size: 260%`, transition `mask-position` 100%→0%. Từng từ hiện từ trái sang phải như mực đang chảy.
- Gạch chân tiêu đề vẽ sau cùng, `--underline-delay = 0.05 + số từ · 0.055`.

**Mobile**: danh sách thẻ xếp chồng đơn giản. Prop `onOpenDossier` và `dossierLabel` được nhận nhưng **không dùng**.

### 7.2 Chế độ 2: `FormationDiorama.jsx` và `FormationDiorama3D.jsx`, diorama giấy cắt

**`FormationDiorama.jsx`**
- `.fd-section` cao 560svh, `.fd-stage` sticky 100svh.
- HUD chú thích: các mục bật `.is-active` bằng `classList`, do callback `onBeatChange` gọi (không setState).
- Mobile dùng `FormationMobileStory`: danh sách thẻ gồm thời kỳ, tiêu đề, ảnh, chú thích và lưới ảnh nhỏ.

**`FormationDiorama3D.jsx`**: chỉ chạy ở desktop ≥961px và khi không bật reduced-motion.

**Scene**
- Nền giấy, `FogExp2` (mật độ 0.03 − p·0.013, sương tan dần khi tiến về hiện đại), camera FOV 42, DPR ≤ 2.

**`createCutout()`** ([FormationDiorama3D.jsx:53](../src/components/FormationDiorama3D.jsx#L53)), mỗi vật thể là một tấm giấy cắt:
- Plane có tâm xoay đặt ở đáy; tỉ lệ khung tự chỉnh theo ảnh khi texture tải xong.
- Shader được vá bằng `onBeforeCompile`:
  - **Vertex: lay gió**. `foliageMask = smoothstep(.36, .96, uv.y)` nên chỉ phần ngọn lay; hai sóng sin chồng nhau tạo "cơn gió".
  - **Fragment: khử viền trắng** (defringe). Pixel ở mép alpha mà sáng và ít bão hoà (quầng trắng do tách nền) bị kéo về màu mực và giảm alpha.
  - Có đặt `customProgramCacheKey` để Three.js cache đúng shader đã vá.

**Texture và hiệu ứng phụ** (texture vẽ bằng canvas)
- Nước, bờ xa, vệt sóng sau thuyền, sương.
- Chim: 2 tam giác vỗ cánh.
- 14 dải lấp lánh trên mặt nước.
- Cá nhảy theo chu kỳ 4.2s, kèm vòng gợn (`RingGeometry`) lan ra.

**Kịch bản theo progress**: camera đi theo **CatmullRom 7 điểm**. Thứ tự cảnh:
1. rừng ngập mặn và cá nhảy;
2. bến và thuyền;
3. thuyền chèo đi;
4. lùi xa, sương, khung gỗ dựng lên;
5. Nhà Lớn và nhà sàn;
6. cầu Chà Và;
7. toàn cảnh nhà máy lọc dầu và cảng.

**Hiệu ứng theo kịch bản**
- `registerRise` ([:677](../src/components/FormationDiorama3D.jsx#L677)): vật thể "mọc lên" như sách pop-up (`scale.y` 0.001→1, nhô lên 0.55).
- `registerEraFade` ([:466](../src/components/FormationDiorama3D.jsx#L466)): vật thể của thời trước mờ đi; trong lúc mờ thì tắt `depthWrite`.
- Người dựng nhà xuất hiện trong khoảng progress .46–.56.
- Thuyền dập dềnh rồi chèo đi (smoothstep .19–.42), vệt sóng giãn ra.
- **Chỉnh màu "hiện đại hoá"** bằng CSS filter trên canvas: `sepia(.36→0) saturate(.62→1.04) contrast(.94→1.01)`. Quá khứ ngả sepia, hiện tại rõ màu.
- Bóng cầu phản chiếu trên mặt nước, opacity tối đa .22.

**Kỹ thuật**
- Ngưỡng beat viết cứng `.21/.43/.63/.83`; prop `beats` chỉ xuất hiện trong deps của effect.
- Progress lerp 0.1. Chỉ chạy khi `IntersectionObserver` thấy section; resize thì cập nhật camera; unmount thì dispose toàn bộ.
- `SHOW_DEV_TAGS = false`: bật lên để hiện nhãn sprite, tiện cho lúc dàn dựng cảnh.

### 7.3 Chế độ 3: `FormationLowPoly3D.jsx`, không gian 3D "1900–1929"

**Vỏ modal**
- `createPortal` vào `body`. `.flp-modal-overlay` **tự là vùng cuộn** (`data-lenis-prevent`, `-wheel`, `-touch`).
- Khoá overflow của `body` và `html`; Esc hoặc nút "← Quay lại" để đóng.
- Loader giữ tới khi `isSceneReady`: frame đầu tiên + 520ms, dự phòng 1800ms.
- **Progress**:
  - trong modal: `scrollTop / maxScroll` của overlay, qua một `triggerRef { start, end }` giả lập ScrollTrigger;
  - ngoài modal: ScrollTrigger thật (`refreshPriority: -1`, refresh sau 300ms).
- Mobile (<900px) mà không ở dạng modal thì chỉ render `FormationMobileStory`.
- Scene khởi tạo trễ 2 rAF, để modal kịp vẽ khung trước.

**Scene**
- Đèn: Hemisphere + Directional. Đèn lệch theo chuột/độ nghiêng máy nên bóng đổ thay đổi.
- FOV theo tỉ lệ màn hình: 52 / 49 / 44.
- Camera: **16 điểm vị trí + 16 điểm nhìn**, đều là CatmullRom ([:364](../src/components/FormationLowPoly3D.jsx#L364), [:383](../src/components/FormationLowPoly3D.jsx#L383)). Thứ tự cảnh:
  1. hành lang rừng đước sát mặt nước;
  2. dolly qua vòm cây;
  3. vượt lên tán;
  4. toàn cảnh trên không Núi Nứa;
  5. xuyên sương về khoảng năm 1900;
  6. sông chữ S với 5 ghe Sấm;
  7. khúc quanh có mặt trời;
  8. lia sang đảo làng;
  9. nhà sàn và khói bếp;
  10. Nhà Lớn ráp từng tầng;
  11. toàn cảnh diorama.
- Chuột lệch camera theo x·0.42, y·0.18 (lerp .06).
- **FOV động**: +3 ở đoạn bay cao, −8 (tele) ở cảnh 3.
- Màu trời và sương lerp qua 3 thời kỳ; "màn sương" dày lên quanh p .36–.50.
- Cây billboard quay về phía camera, có giới hạn góc.
- Mốc phụ: đoàn ghe vào/ra .42–.65, làng .71, bến .76, dựng nhà .85–.985, núi mờ dần .66–.74.

**Beat và giao diện điều khiển**
- Một beat active khi p nằm trong [showFrom, showTo] (mặc định camP − .06 … camP + .14). Beat quyết định:
  - dải chú thích ngang (thời kỳ, tiêu đề, chú thích, lộ bằng mask);
  - rail chấm (`is-active` / `is-passed`);
  - viên "thời kỳ".
  Tất cả được cập nhật qua ref; chỉ `setActiveBeatIdx` khi beat thực sự đổi.
- **Autoplay** ([:636](../src/components/FormationLowPoly3D.jsx#L636)):
  - tốc độ .054/s, chậm lại .031/s khi đang trong vùng đọc một beat;
  - tự bật âm thanh nếu người dùng chưa tắt;
  - dừng khi có wheel, chạm hoặc phím.
- **Trước/Sau**: tween "trượt mượt", thời lượng `clamp(khoảng cách · 5.2, 1.15, 2.6)`.
- **Chấm beat**:
  - gần (≤ .14) thì trượt 0.95s;
  - xa thì hiện **màn che nhảy** 260ms ([:989](../src/components/FormationLowPoly3D.jsx#L989)) rồi nhảy tức thì, không bắt người dùng xem một cú bay dài.
- **Mobile**:
  - nút giữ để trượt (.088/s);
  - phân biệt vuốt ngang/dọc sau 7px với tỉ lệ 1.15. Vuốt ngang thì xoay hướng nhìn (`dragYaw`, tối đa ±0.36 rad); vuốt dọc thì cuộn;
  - chặn kéo-để-làm-mới khi đang ở đỉnh.

**Hotspot** (p ≥ .83; mỗi điểm có `minP` riêng, mặc định .965)
- Bounding box 3D được chiếu qua `camera.project`, đổi ra % rồi đặt nút HTML lên trên canvas.
- Hover hoặc focus thì vật thể 3D sáng lên; click thì mở popover (thời kỳ, tiêu đề, chi tiết).
- Mobile có "nhìn để chọn" (gaze focus): hotspot gần tâm màn hình nhất tự sáng.

**Hiệu năng**
- Vòng lặp chạy theo `IntersectionObserver` (margin 250px) và trạng thái tab.
- `dt` kẹp .1; DPR mobile ≤ 1.75; anisotropy ≤ 4; dispose đầy đủ.

### 7.4 Các module `src/components/diorama/*`

**`terrain.js`**
- `GROUND_SIZE 220`, tâm z −56.
- Đường sông dựng bằng CatmullRom; `getMinRiverClearance` để không trồng cây lên sông.
- Texture cửa sông vẽ bằng canvas.
- **Shader mặt đất** nhận ra pixel nước nhờ `g − r`, rồi cộng gợn sóng sin theo toạ độ thế giới và `uTime`. Mặt nước lăn tăn mà không cần mesh nước riêng.
- 3 lớp Núi Nứa (`setMountainOpacity`), 3 dải sương.
- Bãi cát: hình trụ 9 cạnh, flat shading.
- Texture "vòng tiếp xúc" làm bóng dưới chân vật thể.

**`cutout.js`**
- `createLowPolyCutout`: plane texture có độ chìm dưới nước, lay gió, billboard.

**`forest.js`**
- **Cây**: các loại cây (`v3_nipa`, `v3_grove`, `v3_mam_sedge`, `v3_leaning`, `v3_fern_red_rock`, `v3_arch`) đặt bằng `seededRand`: ngẫu nhiên nhưng lần nào chạy cũng ra cùng một bố cục. Có thêm cây vọt cao.
- **Động vật**:
  - cò trắng sprite 8 frame (`diorama-v2/egret8_1..8`), cò lội nước;
  - cua 4 frame;
  - cá 4 frame, khi nhảy đặt `fishSplashed` để kích hoạt âm thanh;
  - bướm, lá rơi, bụi sáng (`Points`).
- `update()` trả về dữ liệu không gian (khoảng cách, pan) cho soundscape.

**`fleet.js`**
- 5 ghe Sấm, sprite chèo 8 frame (`diorama-v3/boat1_*`, `boat2_*`, `boat3_*`).
- Mỗi ghe có lệch pha, lệch ngang, độ chìm và frame offset riêng, để chúng không chèo đồng loạt như rô-bốt.
- Vệt sóng, bóng thân thuyền, một con cò dẫn đường bay theo CatmullRom.

**`village.js`**
- Làng trên đảo (`COVE_SHIFT_X = 16`, tâm (58, −63)).
- Cây cọ, đá (vertex color, flat shading), cột, thuyền neo, người đang làm việc, khói bếp.
- Làm sáng vật thể theo hotspot.

**`buildings3d.js`**: dựng nhà kiểu "que diêm".
- `addStick` ([:86](../src/components/diorama/buildings3d.js#L86)): mỗi thanh gỗ có cửa sổ thời gian [start, end] và độ cao rơi `dropY`. Thanh rơi vào chỗ với `easeOutCubic` / `easeOutBackSoft` ([:7](../src/components/diorama/buildings3d.js#L7), nảy nhẹ).
- Sau khung là các mảng texture: nhà sàn (nền, vách, mái trái/phải, viền) và Nhà Lớn (bệ, vách, mái 1–3, viền), hiện dần theo `buildProgress`.

**`soundscape.js`**: Web Audio.
- `AudioContext` chỉ tạo khi người dùng bật âm thanh (do chính sách autoplay của trình duyệt).
- Decode 7 file mp3 trong `public/audio/`: river-ambient, forest-birds, coastal-gulls, timber-build, leaf-rustle, oar-row, fish-splash.
- 6 kênh lặp. Mỗi kênh có `GainNode` + `StereoPannerNode` với pan cố định: sông 0, chim −.1, hải âu −.24, gỗ .34, lá .08, mái chèo −.15.
- Kênh master đặt .85 khi bật, đang trong tầm nhìn và tab đang hiện; dùng `setTargetAtTime` để chuyển mượt.
- **Trộn theo cảnh**: chim to ở đầu; hải âu ở giữa; tiếng gỗ to khi dựng nhà; lá xào xạc ở đoạn tán cây .13–.28 và khúc quanh .65–.74; mái chèo .41–.70; tiếng sông nhỏ đi khi dựng nhà.
- **Sự kiện**:
  - cá quẫy phát `fish-splash`, âm lượng và pan theo khoảng cách;
  - cò bay gần phát tiếng vỗ cánh **tự tổng hợp**: 0.22s white noise qua bandpass 260Hz, giới hạn 0.36s một lần.

**`tiltController.js`**: nghiêng điện thoại để nhìn.
- `OneEuroFilter` ([:2](../src/components/diorama/tiltController.js#L2)) lọc nhiễu cảm biến; bộ lọc tự thích ứng (lọc mạnh khi máy đứng yên, nhạy khi máy di chuyển nhanh).
- Đọc `devicemotion.accelerationIncludingGravity` cộng `deviceorientation`.
- Bù góc xoay màn hình `screen.orientation.angle`; lấy 6 mẫu đầu làm mốc.
- Vùng chết 0.024 rad; roll tối đa 0.42, pitch tối đa 0.31.
- Các trạng thái: unsupported / prompt / active / denied / paused.
- `needsIOSMotionPermission` và `requestTiltPermissionOnGesture` dùng cờ toàn cục `window.__lsTiltPermGranted`.

---

## 8. Chương 2 cũ: Kinh tế – Xã hội (đã bỏ khỏi trang)

> **Đã bỏ ngày 22/12/2026** theo yêu cầu của Đoàn - Hội.
> - Đã xoá `ChapterEconomy.jsx`, `styles/economy-scroll.css`, dữ liệu `ECONOMY_SECTION`, `ECONOMY_CHAPTERS` và hồ sơ `chapter-02`. Chat lấy kiến thức từ file data nên cũng không còn phần này.
> - Chương này dùng 3 ảnh trong `public/images/places/`. Sau khi bỏ, chỉ `salt-fields.webp` là không còn nơi nào dùng. Hai ảnh kia vẫn hiển thị ở chương khác:
>   - `be-hau.webp`: triptych chương 3, phần ẩm thực, ảnh nhỏ (`miniPhotos`) của diorama bản mobile;
>   - `industry-bridge.webp`: ảnh nhỏ của diorama bản mobile (ngoài ra còn nằm trong `milestones`, chỉ chat đọc).
> - Muốn khôi phục: chạy `git checkout d2f8df5 -- src/components/ChapterEconomy.jsx src/styles/economy-scroll.css`, lấy lại dữ liệu từ `src/data/longSonStory.js` ở commit `d2f8df5`, rồi thêm lại vào `App.jsx`, `storyApi.js` và `NAV_CHAPTERS`.
>
> Phần mô tả bên dưới giữ lại để tham khảo.

File (đã xoá): `ChapterEconomy.jsx`, `styles/economy-scroll.css`.

**Desktop ≥960px**: cuộn dọc nhưng nội dung chạy ngang.

```js
gsap.to(track, { x: () => -(track.scrollWidth - stage.clientWidth) })  // x là hàm, tính lại khi refresh
ScrollTrigger: pin stage, start 'top top',
  end: () => `+=${Math.max(stage.clientWidth * (n - 1) * 0.92, 1380)}`,   // ChapterEconomy.jsx:63
  scrub: 0.65, anticipatePin: 1, invalidateOnRefresh: true
```

- `onUpdate`:
  - `activeIdx = round(progress · (n − 1))`;
  - thanh tiến độ `scaleX(progress)` ghi thẳng vào style (dòng 74);
  - parallax ảnh trong từng panel: `scale(1.06) translate3d(rel · 10%)`, với `rel = progress − i/(n−1)`.
- **Nút phân trang**: tính `targetY = st.start + idx/(n−1) · (st.end − st.start)` rồi `onNavigate(targetY)`, tức cuộn qua Lenis tới đúng vị trí dọc tương ứng với panel.
- `--econ-paper-tint` đổi theo panel (`PANEL_TINTS`, dòng 8): 3 tông giấy gần nhau.

**Mobile**
- Cuộn ngang gốc của trình duyệt; một listener đọc `scrollLeft` để cập nhật `activeIdx` và thanh tiến độ. Nhảy panel bằng `scrollIntoView`. Có chữ "← Vuốt ngang để xem tiếp →".

**Hồ sơ**: nút "Đọc hồ sơ chi tiết" (panel cuối và thanh mobile) gọi `onOpenDossier('chapter-02')`. Đây là chỗ **duy nhất** trong toàn trang mở được hồ sơ, nên sau khi bỏ chương này drawer không còn đường mở.

---

## 9. Chương 3: Du lịch và hoàng hôn

File: `ChapterTourism.jsx` (`#chapter-03` và `#act-sunset`).

- **Reveal**:
  - thước kẻ `.tourism-metrics-rule` scaleX 0→1;
  - odometer `SplitNumber` cho các chỉ số;
  - nhãn fade;
  - `.atlas-reveal` stagger;
  - bộ ba ảnh: `clip-path: inset(6% 2%)` → 0, opacity .4→1.
- **Triptych accordion** (3 ảnh lớn):
  - hover, click, focus, Enter hoặc Space gọi `selectPanel` ([:126](../src/components/ChapterTourism.jsx#L126)) và đặt `userLockRef = true` ([:16](../src/components/ChapterTourism.jsx#L16));
  - khi cuộn tới (top 42%, [:111](../src/components/ChapterTourism.jsx#L111)), tự mở panel giữa, **trừ khi người dùng đã chọn**;
  - cuộn ngược lên thì reset về panel đầu và mở khoá;
  - tab có `role="tab"` và `aria-selected`.
- **Lịch trình 1 ngày** (`DAY_ITINERARY`, trình bày kiểu bảng giờ in), đặt cạnh **cổng bản đồ**: ảnh `overview.webp`, badge, chấm nhấp nháy, nút "Khám phá bản đồ" gọi `onOpenMap`.
- **Hoàng hôn** (`#act-sunset`): ảnh, vignette, lớp chữ 2 cột (kicker, tiêu đề nhiều dòng, đoạn văn, các khoảnh khắc). Animation nằm ở App (§3.5): khung mở bằng clip-path, ảnh thu scale, chữ hiện dần, navbar chuyển sang twilight.
- Có nhận `onOpenDossier` nhưng không có nút dùng.

---

## 10. Chương 4: Ẩm thực

File: `ChapterCulinary.jsx`, `culinary/*`, `styles/culinary.css`, `styles/culinary-land.css`. Đây là chương dùng GSAP dày đặc nhất.

### 10.1 Nền và "sợi sông mực"

- `.culinary-par-stage` scrub màu nền từ `#F5F1E8` sang `#ECE5D6` (giấy ngả màu dần).
- SVG "sông mực" (viewBox 1000×1200, `preserveAspectRatio="none"`) chạy zig-zag qua các hàng món:
  - path mờ làm nền; path vang (echo) và path mực chính có `pathLength=1000`, `stroke-dashoffset` 1000→0, scrub;
  - **mũi tên chạy theo path** ([:167-168](../src/components/ChapterCulinary.jsx#L167-L168)): `getPointAtLength(p · len)` cho vị trí, cộng một điểm phía trước 4px rồi `atan2` để ra góc xoay. Ẩn ở hai đầu;
  - 2 trạm dừng (`data-at` .33 và .72) bật `.is-reached`;
  - 3 thuyền SVG bật `.is-active` theo các khoảng progress [.14–.5], [.5–.8] (lật gương), [.8–1.01]. Khi active, CSS chạy `culinaryBoatFloat` 3.6s; bản lật gương có keyframe riêng để giữ `scaleX(-1)`.
- Một **cây cầu SVG** nối xuống phần "món trên cạn", tự vẽ khi cuộn, kèm nhãn trạm và mũi tên.

### 10.2 Mỗi hàng món (`.culinary-par-row`, xen kẽ `is-reversed`)

**Parallax nhiều lớp**
- Chữ chìm (watermark) trôi ngang xPercent 3 ↔ −11.
- 2 ảnh "bản in thực địa" parallax y và xoay với tốc độ khác nhau; 3 phác thảo nét mực (a, b, c) parallax mạnh hơn. Nhiều tốc độ chồng nhau tạo chiều sâu.
- Đĩa món trôi y 70→−70 (hàng lẻ 90→−84) và xoay −18→22°; vòng orbit đi theo với tốc độ 0.65 lần.

**Frame sequence: món "được nấu" theo cuộn** ([:9-13](../src/components/ChapterCulinary.jsx#L9-L13))
```js
const thresholds = [0, 0.22, 0.44, 0.66];
opacity_i = clamp((progress - thresholds[i]) / 0.14, 0, 1); // frame 1..3 phủ dần lên frame 0
```
Mỗi món có 4 ảnh step-1..4 (ví dụ các bước chế biến hàu, vẹm, sò). Cuộn tới đâu món chín tới đó, giống stop-motion.

**Phần chữ**
- Cột chữ trôi y 26→−22.
- Timeline reveal (chạy một lần, top 78%): đĩa scale .84→1; orbit; cụm ảnh trượt x ±34; meta; tiêu đề `clip-path: inset(0 0 100% 0)` → 0 (lộ từ trên xuống); mô tả; mùa.

### 10.3 Hover "soi món" (desktop ≥960, có hover)

- **Bắt đầu**: `pointerenter` thêm `.is-inspecting` ([:459](../src/components/ChapterCulinary.jsx#L459)) và cache `getBoundingClientRect`, để không phải đo lại mỗi lần `pointermove`.
- **Tua frame**: vị trí chuột theo chiều ngang tua frame sequence. Kéo chuột qua lại thì món "nấu" tới lui.
- **Nghiêng 3D**: `perspective(960px) rotateX(-cy·4.5) rotateY(cx·5.2)`.
- **Xoay**: đĩa xoay `(currentP − .5) · 64°`; chấm orbit xoay `currentP · 360°`.
- **Trộn mượt**: `hoverBlend` (lerp 0.1) trộn giữa progress do cuộn và progress do hover. `currentP` lerp 0.12 khi hover và 0.08 khi trả về theo cuộn.
- **Vòng rAF**: chỉ chạy khi `IntersectionObserver` thấy section (margin 80px) và vẫn còn chuyển động.

### 10.4 `CulinaryInkSketches.jsx`

Phác thảo nét mực SVG vẽ tay theo từng món: `'hau-sua'` (hàu sữa), `'so-huyet'` (sò huyết) và một bộ mặc định. Mỗi bộ có 4 item a–d; GSAP parallax a, b, c.

### 10.5 `CulinaryLandSpread.jsx`: "mâm xoay" món trên cạn

**Bố cục**
- Danh sách món: gà nướng đứng đầu, sau đó là `riverNotes` (gỏi cá đối, lẩu cá bóp, cháo hàu, cá dứa...).
- `stepDeg = 360 / số món`; ảnh được preload bằng `new Image()`.
- `.wheel-scene` cao **440svh**, `.wheel-stage` sticky 100svh. Đây là **sticky CSS, không phải GSAP pin**.

**Điều khiển góc**
- ScrollTrigger (top top → bottom bottom; chỉ desktop và khi không reduced-motion) đặt `targetAngle = −progress · (n − 1) · stepDeg`.
- Một vòng rAF lerp 0.12 gọi `renderWheelAtAngle`. Vòng này chỉ chạy khi section hiện trên màn (margin 120px) và tự dừng khi đã hội tụ.

**`renderWheelAtAngle`** ([:72](../src/components/culinary/CulinaryLandSpread.jsx#L72))
- Xoay `.wheel-track`; watermark trôi `angle · 1.4` px.
- Mỗi đĩa: `rotate(base) translateY(-var(--wheel-r)) scale(1.1 − norm^0.9 · 0.4)`, opacity ≥ .18, z-index theo độ gần.
- `--focus = 1 − |rel|/34°`, CSS dùng biến này cho lá và blob.
- Lớp `.wheel-platter-upright` xoay ngược lại, nên ảnh món luôn đứng thẳng dù mâm đang quay.
- Đĩa gần 0° nhất thành active.
- `--wheel-r: clamp(320px, 33.5vw, 485px)`.

**Phác thảo bên lề**: `LAND_SKETCH_MOTIONS` mô tả chuyển động riêng cho từng món (top, edge, vx, vy, rot, spin, scale). Hai phác thảo hai bên bay theo `signedNorm` cộng dao động sin.

**Callout chữ viết tay** khi món active đổi (trễ .14s, các nhánh cách nhau .14s):
1. chấm đường mòn scale vào, `back.out(2.2)`;
2. vòng đích, `back.out(2.6)`;
3. tiêu đề hiện **từng grapheme**: tách bằng `Intl.Segmenter('vi')` để "ấ", "ộ" không bị tách khỏi dấu; mỗi ký tự đi từ y 6, rotate −5, scale .9 về vị trí, stagger .022;
4. gạch chân vẽ tay, dashoffset 100→0;
5. phụ đề từng ký tự, stagger .013.

**Các thành phần phụ**
- `DishOrbitDecor`: blob nền và lá SVG riêng cho mỗi món; callout có 6 vị trí (`TRAIL_GEOMETRY`), mỗi vị trí 7 chấm và một điểm cuối.
- `TideCompassCanvas` (trục giữa mâm, desktop):
  - 3 vòng sóng lan, tốc độ theo vận tốc quay của mâm;
  - 72 vạch la bàn quay ngược −angle·0.45;
  - vòng nét đứt, cung tiến độ, kim chỉ bắc;
  - reduced-motion thì chỉ vẽ một frame tĩnh.

**Tương tác và mobile**
- Click một đĩa thì `window.scrollTo` smooth gốc ([:346](../src/components/culinary/CulinaryLandSpread.jsx#L346)), **không qua Lenis**.
- `.wheel-readout` có `key={dish.id}`: mỗi lần đổi món, khối này remount, nên `wheelCopyIn` (.34s) chạy lại. Đây là mẹo replay animation CSS bằng `key`.
- Mobile: danh sách tĩnh.
- `dossierCtaLabel` và `onOpenDossier` được nhận nhưng không dùng.

---

## 11. Chương 5: Phong tục và footer

File: `ChapterCustoms.jsx` (`#chapter-05`).

- **Khung phim phong tục**: tiêu đề, khung ảnh (clip-path mở và scale ảnh, điều khiển từ App), chú thích.
- **Câu trích di sản** (`HERITAGE_QUOTE`):
  - tách thành `span.quote-word`, mặc định mờ; App scrub opacity → 1, stagger .04, nên chữ sáng dần theo nhịp cuộn;
  - có `BarefootTrail variant="quote"` vòng quanh câu trích.
- **4 nếp sống** (`CUSTOMS_PILLARS`): lưới gồm số, tiêu đề, chi tiết.
- **Footer kiểu monograph**:
  - tiêu đề và đoạn kết;
  - mục lục từ `NAV_CHAPTERS` (01–04), bấm vào gọi `onNavigate`;
  - colophon: bên trái là `colophonLeft · colophonRight`; bên phải là dòng bản quyền `SITE_FOOTER.copyright` (thêm ngày 22/12/2026): "© 2026 Thiết kế bởi Đoàn - Hội Trường Cao đẳng Công nghệ Thủ Đức".
    - `.monograph-colophon` có `padding-right: max(0px, calc(84px - max(3.5vw, 50vw - 640px)))`. Nhờ vậy mép phải chữ luôn cách mép màn hình ít nhất 84px, nút chat nổi (right 24px, rộng 44px) không che chữ. Mobile dùng 60px, ≤540px dùng 50px.
    - `text-wrap: balance`: khi xuống dòng ở mobile, các dòng dài bằng nhau thay vì để một chữ rơi xuống.
- Thừa: prop `onOpenDossier` và biến `postcards` không được dùng.

---

## 12. Bản đồ du lịch WebGL

Thư mục: `src/features/long-son-map/`. Viết bằng **JS thuần, kiểu imperative**; React chỉ bọc bên ngoài.

### 12.1 `LongSonMapModal.jsx`

**Cấu hình mount**
- Mount trong rAF + `setTimeout(0)`, với cấu hình:
  - `waypointsUrl: '/long-son-map/waypoints.json'`, `tilesBase: '/long-son-map/tiles'`, `assetsBase: '/long-son-map/assets'`;
  - `syncHash: standalone`, `showIntro: true`, `alwaysShowIntro: true`, `fullscreen: true`.

**Vỏ modal**
- Khoá overflow của `body`/`html`; có `data-lenis-prevent`; nút "← Quay lại".
- Chế độ standalone dùng `role="main"`, còn lại là dialog.
- Nếu bị huỷ trước khi mount xong thì `api.destroy()` được gọi khi mount trả về. Nghĩa là bản đồ vẫn tải hết rồi mới bị huỷ.

### 12.2 `config/mapConfig.js`

**Kích thước và camera**
- `MAP_W 2442`, `MAP_H 1569`; `FOV_Y 44°`; `BASE_DIST 2050`.
- `DEM_HEIGHT_SCALE 0`: độ cao địa hình đang tắt, nên lưới địa hình chỉ có 1×1.
- `OVERVIEW_CAM { x 1221, y 784, zoom 1, tilt 12, yaw 0 }`.

**Toạ độ địa lý**
- `MERCATOR_CAL`, kèm `latLngToMapXY` / `mapXYToLatLng`.
- `formatDMS` in độ-phút-giây theo kiểu Việt (B/N, Đ/T), ví dụ "10°27′09″B · 107°07′01″Đ".

**Nhãn và giao diện**
- `REGION_LABELS`: Vịnh Gành Rái, Sông Chà Và, Đảo Gò Găng, XÃ ĐẢO LONG SƠN.
- `LIGHTING_PRESETS`: dawn, morning, noon, sunset. Mỗi waypoint có trường `lighting` riêng.
- `CATEGORY_ICONS`: chuỗi SVG cho Di tích, Ẩm thực, Thiên nhiên, Check-in.

**Dữ liệu sinh vật và hiệu ứng**: `CLOUDS` (10), `BIRDS` (11, chia 3 đàn), `SWIM_FISH`, `JUMP_FISH`, `LIVING_BOATS`, `SUN_MOTES` (24), `PARALLAX_MIST` (6), `INTRO_CLOUD_PART` (10).

### 12.3 `mountLongSonMap.js`: bộ điều phối

**Khởi tạo**
- Giao diện dựng bằng `innerHTML = createMapMarkup()`; một `AbortController` gom mọi listener để gỡ một lần.
- **Phát hiện thiết bị**:
  - `REDUCED_MOTION`;
  - `IS_MOBILE` (dựa vào user-agent hoặc chiều rộng < 768);
  - `IS_LOW_END_DEVICE` ([:36](../src/features/long-son-map/mountLongSonMap.js#L36)): mobile và có `deviceMemory ≤ 4` hoặc ≤ 4 nhân;
  - `?dev=1` bật chế độ dev.
- Điểm đã thăm: `createVisitedStore('ls_visited')`, lưu trong **sessionStorage**.

**Vòng render**
- Camera bám theo mục tiêu với `k = 1 − exp(−6·dt)` (14 khi reduced-motion), giúp mượt đều bất kể FPS. Ánh sáng lerp .05.
- **Hạn chế khung hình khi rảnh**: `IDLE_FRAME_MS` 32, hoặc 50 với máy yếu / renderer phần mềm ([:124](../src/features/long-son-map/mountLongSonMap.js#L124)).
- **Renderer phần mềm** (`detectSoftwareRenderer`): thêm class `is-low-perf`, bỏ cây và GLB, DPR 1.
- **DPR**: GL ≤ 2 (mobile ≤ 1.5); canvas khí quyển ≤ 1.25 (mobile 1, phần mềm .85).
- Dùng `ResizeObserver`; tạm dừng theo `visibilitychange` và `IntersectionObserver`.
- Tile chi tiết (quad tile) chỉ tải khi zoom > 1.5.

**Bay kiểu điện ảnh**: `startCinematicFlight` ([:654](../src/features/long-son-map/mountLongSonMap.js#L654)) và `flyToWaypoint` ([:708](../src/features/long-son-map/mountLongSonMap.js#L708)).
- Thời lượng `clamp(950 + dist · 1.1, 1300, 2300)` ms (450 khi reduced-motion), ease cosine.
- `arcBell = sin²` cộng thêm ba thứ:
  - một cú quét ngang (bow ≤ 85);
  - lùi zoom giữa chặng (≤ .14);
  - chúi tilt với các chặng ngắn (≤ 5°).
  Kết quả là camera bay theo đường cong như máy quay flycam, không đi thẳng.
- Yaw thông minh nghiêng về phía hướng bay (tối đa 64°). Có vệt bay (flight trail) và gợn nước khi tới nơi; `onArrival` gọi sau 220ms.
- Khi hạ cánh: zoom ≥ 6.8, tilt ≥ 67.
- `computeAutoTilt(z) = 12 + smoothstep((z − 1.35)/3.2) · 56` ([:175](../src/features/long-son-map/mountLongSonMap.js#L175)): càng zoom gần thì càng nghiêng, chuyển từ nhìn bản đồ phẳng sang nhìn phối cảnh.
- Giới hạn: zoom [0.88, 9], tilt [0, 72]; mức tự do pan tăng theo zoom.

**Marker HTML** (`#screenMarkers`, dựng ở khoảng [:1346-1391](../src/features/long-son-map/mountLongSonMap.js#L1346-L1391)): mỗi frame được chiếu từ toạ độ 3D lên màn hình.
- Lúc nhìn toàn cảnh, marker là chấm `.overview-pin`.
- Khi zoom gần, marker là thẻ `.monument-card` có khiên `.monument-shield`. Nút CTA của thẻ nhấp nháy bằng `ctaPulse` khi `is-ready`.
- Các nút lọc loại trong `.category-bar` có hình "biển treo". Animation tương ứng:
  - `plaqueElasticDrop`: rơi nảy khi mở;
  - `plaqueSnapUp`: bật lên khi đóng;
  - `plaquePendulum`: đung đưa như con lắc khi hover;
  - `plaqueClickTap`: nhún khi bấm.

**Thẻ câu chuyện** (`#mapStoryCard`)
- Hiện cho waypoint gần nhất (trong bán kính 170) khi độ nghiêng blend > .35 và giao diện không ở dạng thu gọn.
- Đổi thẻ có animation 145ms; thẻ người dùng đã đóng thì không tự hiện lại.

**Hành trình tự động** (`startTour`, [:627](../src/features/long-son-map/mountLongSonMap.js#L627))
- Nút "HÀNH TRÌNH" / "TẠM DỪNG".
- Dừng ở mỗi điểm `clamp(650 + độ dài chữ · 13, 1500, 3400)` ms (nhiều chữ thì dừng lâu hơn), có thanh tiến độ và nhãn "TỰ ĐỘNG · 01/NN".
- Kết thúc: banner "outro" 4.6s rồi về toàn cảnh.

**Lọc theo loại**: "Tất cả" hoặc một loại; các điểm còn lại mờ đi.

**Cử chỉ**
- **Wheel**: mỗi nấc ×1.15, **neo theo con trỏ** (dùng `screenToWorldXZ` trước và sau khi zoom để bù). Zoom < 1.35 thì yaw tự trả về hướng bắc.
- **Pan**: đổi pixel ra toạ độ thế giới từ FOV và khoảng cách, có bù cos(tilt).
- **Xoay (orbit)**: chuột phải, giữ Shift, hoặc chế độ xoay trên mobile. Yaw `dx·.28`, tilt `dy·.22`.
- **Pinch**: tỉ lệ khoảng cách hai ngón quyết định zoom. Kéo dọc quá 8px thì mở khoá tilt (.24 mỗi px); xoay quá 5° thì mở khoá xoay. Vẫn giữ neo.
- **Tap** (< 5px): đóng thẻ câu chuyện, tạo gợn nước. Tap trúng mô hình 3D Nhà Lớn (toạ độ cứng 1182, 657, bán kính 22, khi tilt > 30 và zoom > 1.5, [:1032](../src/features/long-son-map/mountLongSonMap.js#L1032)) thì bay tới waypoint `'03'`.
- **Double-click**: zoom vào điểm đó. Menu chuột phải bị chặn.
- **Hover (desktop)**: để lại vệt sóng nước kèm tiếng gợn (giới hạn 68ms và 14px).

**Hash routing** (chỉ ở bản standalone): `#fly=ID`, `#story=ID`, `#overview`, ghi bằng `history.replaceState` (`syncHash`, [:196](../src/features/long-son-map/mountLongSonMap.js#L196)).

**Bàn phím**: Esc và ←/→ xử lý theo thứ tự ưu tiên lightbox → chronicle → waypoint.

**Màn mở đầu (boot curtain)**
- **Bị bỏ qua khi**:
  - tắt intro;
  - đã xem trong phiên (`sessionStorage['ls_intro_seen']`, [:1464](../src/features/long-son-map/mountLongSonMap.js#L1464)), trừ khi `alwaysShowIntro`;
  - bật reduced-motion;
  - URL có hash.
- **Diễn biến**:
  - hiện tối thiểu 3.1s, rồi `is-exiting` 680ms;
  - mây tách ra (5200ms), cùng lúc camera bay từ (y+75, zoom .78, tilt 14) về toàn cảnh trong 2450ms.
- **Cảnh CSS**: đêm sang bình minh. Sao tắt dần, mặt trời mọc, trăng lặn, mây trôi, chim, nước lấp lánh, buồm xa, thuyền lắc, vạch tốc độ, đổi tông chữ (khoảng 25 keyframe `boot*`).
- **Gợi ý thao tác** hiện từ 450ms đến 4600ms. Mobile: "Kéo 1 ngón để bay · 2 ngón chụm/vuốt để xoay & nghiêng".

**API trả về**: `latLngToMapXY`, `mapXYToLatLng`, `formatDMS`, `flyTo`, `openStory`, `resetOverview`, `setCategory`, `getWaypoints`, `destroy`.

### 12.4 `engine/webglMap.js`: renderer WebGL tự viết

**Camera và chiếu**
- Tự dựng hệ trục camera và ma trận view-projection (near 15, far 26000).
- `projectToScreen` (scale `680/depth`); `screenToWorldXZ` (bắn tia cắt mặt phẳng y=0).

**Fragment shader** ([webglMap.js:30-166](../src/features/long-son-map/engine/webglMap.js#L30-L166)): biến ảnh bản đồ thường thành "hải đồ giấy cũ".
- **Pha tile**: texture toàn cảnh pha với 4 tile chi tiết theo `smoothstep(1.8, 2.8, zoom)` ([:58](../src/features/long-son-map/engine/webglMap.js#L58)).
- **Phân loại màu**: pixel là nước khi `b − r` cao và `g ≥ .68`; tím đổi thành nâu sepia ấm; xanh lá chỉnh lại; độ bão hoà ×1.16.
- **Vân giấy** sinh từ hash noise.
- **Bóng bờ** lấy từ các mẫu lân cận.
- **Đường đẳng sâu kiểu hải đồ**: lấy mẫu 4 hướng ở bán kính ~9.5px và ~22px, cộng dịch chuyển thuỷ triều `sin(t·.75)`; thêm màu nước nông.
- **Ánh sáng**: vệt sáng trôi trên nước, nhịp sáng dọc bờ, ánh mặt trời (half-vector, mũ 16).
- **Không khí**: sương theo hàm mũ khi xa quá 560 đơn vị; màu trời ở đường chân trời.
- **Tilt-shift**: tăng LOD bias của texture khi càng xa vạch y .46 của màn hình. Mờ kiểu mô hình thu nhỏ mà không cần pass blur riêng.

**Phát hiện renderer phần mềm**: `detectSoftwareRenderer` ([:169](../src/features/long-son-map/engine/webglMap.js#L169)) đọc `UNMASKED_RENDERER`, tìm SwiftShader, llvmpipe, software, Microsoft Basic Render. Context dùng để dò được `loseContext` ngay ([:185-186](../src/features/long-son-map/engine/webglMap.js#L185-L186)).

**Tải dữ liệu**
- `loadBaseTextures`: `overview.webp` và `dem.png`.
- Sau đó: cây (dựng từ ảnh toàn cảnh), `nha_lon.glb?v=5`, `lang_be_cha_va.glb?v=2`, bè nổi.
- Tile tải theo URL template `${tilesBase}/tile_${key}.webp` ([:481](../src/features/long-son-map/engine/webglMap.js#L481)).

**Thứ tự vẽ**: địa hình → GLB Nhà Lớn → GLB làng bè Chà Và → bè nổi → cầu Chà Và → cây giấy.

### 12.5 Các lớp vật thể

**`paperTrees.js`**: cây giấy, sprite `trees_sprite.webp?v=5`, shader riêng.
- `buildFromOverviewImage` thu ảnh toàn cảnh về 480×300 rồi đọc `getImageData`.
- Pixel được tính là "xanh" khi `g > max(r, b) + 8` và `95 < g < 238`. Chỉ lấy pixel nằm **sâu trong vùng xanh** (cả ô 3×3 quanh nó đều xanh).
- Bước quét 3 (mobile 4); trộn ngẫu nhiên bằng PRNG Park–Miller (seed 4242), nên lần nào tải cũng ra cùng một bố cục.
- Cây được tách nhóm Núi Nứa và nhóm còn lại; có canvas bóng đổ. Thiết bị yếu thì bỏ qua lớp cây.

**`glbModel.js`**: **tự đọc file GLB** bằng `DataView` (chunk JSON nằm ở offset 20, giải mã bằng `TextDecoder`), shader riêng.
- Tuỳ chọn `bobAmp` (dập dềnh), `minTilt`, `minZoom`: mô hình chỉ hiện khi camera đã nghiêng và zoom đủ.
- Bản thứ hai là làng bè Chà Và tại (10.44925, 107.12130): `rotY −0.18`, `spanSize 34`, `padMode 'water'`, `bobAmp .08`, `minTilt 28`.

**`floatingRafts.js`**: làng bè nuôi hàu **sinh bằng code**.
- Các cụm `CLUSTERS`; ghép hình bằng `pushQuad` / `pushBox`; tam bản có thân và mui.
- UV lấy từ `raft_atlas.webp`. Pha dập dềnh gắn theo từng đỉnh, shader đọc pha để làm bè lắc lệch nhau. `SCALE .78`.

**`chaVaBridge.js`**: cầu Chà Và **sinh bằng code**.
- Nhịp cầu dài 194 đơn vị bản đồ, nằm trên đoạn sông x 1556..1705; tâm z 716.5 (tim đường Trường Sa); nửa bề rộng 3.9; cao 0.20–8.6.
- 4 trụ tại t = .22/.40/.60/.78; mặt cầu cong tính từ `deckY`, `girderDepth`, `soffitY`.
- Material ID cộng ambient occlusion. Uniform `pop` và alpha làm cầu hiện dần theo tilt/zoom.

### 12.6 `engine/atmosphere.js`: lớp khí quyển Canvas 2D

Canvas này nằm chồng trên canvas WebGL. Các thành phần:
- Sương parallax (mờ đi khi lại gần), mây `cloud-1..10.webp` có phối cảnh.
- Chim vỗ cánh bằng đường cong bậc hai; đàn cá bơi theo ellipse; cá nhảy; thuyền có vệt sóng chữ V; bụi nắng.
- `water_mask.png` được đọc bằng `getImageData` để làm `isWater(x, y)` ([:50](../src/features/long-son-map/engine/atmosphere.js#L50)).
- Mây tách ra lúc intro; gợn khi tap (`activeRipple`); vệt sóng theo con trỏ.

**Vệt bay (flight trail)**, bắt đầu ở [:416](../src/features/long-son-map/engine/atmosphere.js#L416): khi bay giữa hai điểm, một dải dấu vết hiện dần dọc đường cong.
- Độ cong `bow = min(110, dist·0.16)`; số bước `clamp(dist/24, 8, 34)`.
- Mỗi dấu: bung ra trong 0.06, phai dần phía sau; trái/phải lệch 5.4.
- **Trên nước** vẽ dấu ">" (như vệt chèo); **trên đất** vẽ **dấu chân trần** bằng `drawBarefootOnCanvas` ([:486](../src/features/long-son-map/engine/atmosphere.js#L486)), co theo phối cảnh (scale y 0.78). Dấu chân này nối lại motif của chương 1 và 5.

### 12.7 `ui/chronicleView.js`: "sách" giới thiệu một điểm

**Mở (`open(wp)`)**
- **Điểm gốc của animation**: lấy rect của `.monument-shield` trên marker (hoặc của anchor), đổi ra `--ox/--oy`.
- **Camera lặn xuống**: thêm `is-diving` và gọi `onDiveCamera(wp)` (zoom +1.4, tilt +3), đồng thời ghi hash `#story=ID`.
- **Điền nội dung**:
  - eyebrow ghép loại và `sub` (bỏ phần trùng);
  - tiêu đề, đoạn dẫn, số chìm (watermark) là id, badge "03 / 11";
  - toạ độ;
  - link chỉ đường Google Maps (`https://www.google.com/maps/dir/?api=1&destination=lat,lng`).
- **Nội dung chuẩn hoá**: `normalizeWaypointContent(wp)` (trong `waypointService.js`) trả về `mediaList` (đã bỏ trùng) và `blocks`:
  - nếu có `blocks` thì dùng nguyên;
  - nếu không: `chapters` có hơn 1 mục thành timeline "Dòng câu chuyện"; có đúng 1 thành prose; không có thì `desc` thành "Tổng quan";
  - thêm facts "Thông tin thực dụng" (thời điểm đẹp, gợi ý, cách di chuyển);
  - nhiều ảnh thì thêm gallery.
- **Đồng bộ ảnh với chữ**: `IntersectionObserver` (threshold .6) theo dõi từng mục timeline. Đọc tới mục nào thì ảnh bên trái đổi theo mục đó. Thanh tiến độ đọc `scaleX`.
- **Vòng sương** (`mistRing.burst`) lan ra từ điểm gốc.
- **Ảnh bay kiểu FLIP**:
  1. đặt một ảnh "ghost" đúng vị trí và kích thước khung ảnh đích;
  2. transform ngược về vị trí và cỡ của khiên marker (scale kẹp .18–.95);
  3. sau double rAF, thêm `is-flying` để CSS transition về `translate3d(0,0,0) rotate(-0.45deg) scale(1)`;
  4. sau 490ms hiện khung thật; 90ms sau ẩn ghost.
  Kết quả: ảnh như bay từ biển tên trên bản đồ vào trang sách.
- **Đổi ảnh**: hiệu ứng "rút ảnh khỏi xấp rồi cài lại" (`is-shuffling`, `is-pull-out`, `is-tuck-back`).
- **Vuốt** trên ảnh và trên thân bài; lightbox có trước/sau, vuốt, click ra ngoài để đóng.

**Đóng (`close()`)**: gỡ các class, ngắt observer, `onRestoreCamera(restoreHash)` để camera trở lại vị trí cũ.

### 12.8 `ui/mapTemplate.js`: khung giao diện

| Nhóm | Phần tử |
|---|---|
| Màn mở đầu | `#bootCurtain`: khung viền, tán mây, vạch tốc độ, logo, tiêu đề, cảnh |
| Header | `#floatingHeader`, `#floatingKicker` ("Hải Đồ Du Lịch Xã Đảo") |
| Lọc | `#categoryBar`; `#mobileCategoryBar` trên mobile |
| HUD trái | Nút khám phá, `#btnTour` (play/pause), `#btnAudio` (bật/tắt), `#zoomBadge` |
| Thẻ câu chuyện | `#mapStoryCard`: eyebrow, nút đóng, gợi ý, nút "đọc" (ngôi sao), nút tiếp (orb), thanh tour |
| Điều khiển | La bàn `#btnCompass`/`#compassDial`, menu, nút xoay trên mobile, xoay trái/phải, zoom +/− |
| Khung bản đồ | `#glCanvas` (WebGL), `#atmoCanvas` (2D), `#screenMarkers` (HTML), `.tilt-shift-band` |
| Lớp phủ | Gợi ý thao tác, `#mistRing`, `#tourOutroBanner` |
| Chronicle | `#chronicleOverlay`: khung ảnh in, xấp ảnh lót, nút trước/sau, chú thích, phân trang, dòng toạ độ; thân bài có thanh tiến độ, nút quay lại, eyebrow, blocks, footer trước/sau; `.c-hero-ghost`; lightbox |

### 12.9 `services/ambientAudio.js`: âm thanh bản đồ (tự tổng hợp 100%)

Không dùng file âm thanh nào. Mọi âm thanh sinh bằng Web Audio:

- **Sóng nước**:
  - buffer noise 4s, lọc kiểu Paul Kellet (gần với pink noise);
  - qua lowpass 420Hz;
  - một **LFO 0.13Hz** (biên độ .18) điều chế gain, tạo nhịp sóng vỗ chậm.
- **Rừng**: noise qua bộ lọc 1080Hz.
- **Chim hót**: oscillator quét tần số (×1.26 rồi ×0.91), lịch phát ngẫu nhiên 3.2–10.6s; gần rừng thì dày hơn.
- **Chuông chùa**: 2 oscillator (f và f·2.01, lệch nhẹ để tạo tiếng "rền"), tắt dần 2.3s.
- **Âm thanh theo vị trí**, `updateSpatial(cam)`:
  - trọng số rừng tính theo khoảng cách camera tới (920, 690);
  - trọng số "chùa" tính theo khoảng cách tới (1182, 657) (Nhà Lớn) nhân mức zoom;
  - trọng số nước là phần còn lại;
  - độ cao (zoom) cũng ảnh hưởng.
  Kết quả: bay lại gần Nhà Lớn nghe chuông rõ hơn, bay vào rừng nghe chim nhiều hơn.
- **Hiệu ứng ngắn**:
  - click marker: 520→260Hz trong 55ms;
  - gợn nước: f0→f0·1.48;
  - tiếng "tick" la bàn: 1580→980Hz trong 28ms.
- **`toggle()`**: master ramp lên 0.24 trong 0.6s hoặc tắt trong 0.35s. `destroy()` dừng mọi node và `ctx.close()`.

### 12.10 `services/waypointService.js` và `waypoints.json`

- `fetchWaypoints(url, assetsBase)`:
  - viết lại đường dẫn asset theo `assetsBase`;
  - nếu có `lat/lng` thì đổi sang `x, y` bằng `latLngToMapXY` và tự sinh `coord` bằng `formatDMS`.
- `createVisitedStore(key)`: tập id đã thăm, lưu `sessionStorage`.
- **11 điểm**:

| ID | Tên | Loại |
|---|---|---|
| 01 | Cầu Chà Và | Check-in |
| 02 | Làng Bè Hàu | Ẩm thực |
| 03 | Nhà Lớn Long Sơn | Di tích |
| 04 | Ruộng Muối Long Sơn | Check-in |
| 05 | Đỉnh Núi Nứa | Thiên nhiên |
| 06 | Hồ Rồng | Thiên nhiên |
| 07 | Mũi Bà Nanh | Check-in |
| 08 | Bè Cá Mang Cá | Ẩm thực |
| 09 | Bến Đá Long Sơn | Di tích |
| 10 | Đảo Gò Găng | Thiên nhiên |
| 11 | Làng bè Chà Và | Ẩm thực |

Điểm 11 chỉ có `lat/lng`, không có `x/y`.

---

## 13. Trợ lý chat AI

### 13.1 Giao diện: `ChatAssistant.jsx` + `styles/chat-assistant.css` (tiền tố `ls-`)

**Bố cục**
- Nút mở tròn có chấm trạng thái.
- Panel:
  - header gồm avatar la bàn, nút xoá lịch sử (`Trash2`), nút đóng (`X`);
  - danh sách tin nhắn có `data-lenis-prevent`;
  - 3 chấm "Đang tìm thông tin..." (`lsChatDot`);
  - câu gợi ý (chỉ hiện khi mới có tin chào);
  - ô nhập.
- **Markdown tối giản**: `**đậm**`, `*nghiêng*`, dòng bắt đầu bằng `-`/`*` đổi thành "• ". Tối đa 3 link nguồn.

**Lưu trữ và trạng thái**
- Lịch sử lưu ở `localStorage['long_son_island_chat_history_v1']` (30 tin cuối); mỗi lần gửi kèm 6 tin trước làm ngữ cảnh ([:155](../src/components/ChatAssistant.jsx#L155)).
- Trạng thái mạng: `navigator.onLine` cộng listener online/offline. `GET /api/chat` ([:95](../src/components/ChatAssistant.jsx#L95)) trả về `{ aiEnabled }`. Nhãn hiển thị:
  - "Ngoại tuyến · Dữ liệu trang";
  - "AI sẵn sàng";
  - "Chưa kết nối AI · Dữ liệu trang".
- Lần đầu mở panel thì tải `waypoints.json` ([:111](../src/components/ChatAssistant.jsx#L111)) để dựng kiến thức cục bộ.

**Gửi tin**: `POST /api/chat`; lỗi hoặc offline thì dùng `computeLocalFallback` ([:138](../src/components/ChatAssistant.jsx#L138)). Có 4 chế độ trả lời: `gemini`, `gemini-search`, `offline`, `guardrail`.

### 13.2 `shared/chatbotCore.js`: lõi dùng chung client/server

**Chuẩn hoá và kiến thức**
- `normalize` ([:12](../src/shared/chatbotCore.js#L12)): chữ thường, NFD rồi bỏ dấu, đ→d.
- `buildLongSonKnowledge(story, waypoints)` ([:23](../src/shared/chatbotCore.js#L23)): nhận cả key UPPER_CASE (export của module) lẫn camelCase (object story).
- `isInLongSonScope` ([:225](../src/shared/chatbotCore.js#L225)) cộng `ALLOWED_TOPICS`: kiểm tra câu hỏi có thuộc phạm vi hay không (guardrail).

**Chấm điểm `findRelevant`** ([:272](../src/shared/chatbotCore.js#L272))

| Điều kiện | Điểm |
|---|---|
| Câu hỏi chung chung (broad query) | +3 |
| Ý định (`INTENT_GROUPS`) khớp category | +10 |
| Từ khoá trùng tên | +6 |
| Từ khoá có trong nội dung | +1.5 |
| Hỏi thời điểm và item có `bestTime` | +3 |
| Món không có trong dữ liệu (bún bò, phở...) | 0 |
| Hỏi về ăn uống nhưng item không phải ẩm thực | 0 |

Ngưỡng ≥ 3; lấy top 6.

**Các hàm còn lại**
- `shouldUseGoogleSearch` ([:347](../src/shared/chatbotCore.js#L347)) trả về true khi không có kết quả nào khớp, hoặc câu hỏi chứa `EXTERNAL_INFO_TERMS` (quán, giá vé, giờ mở cửa, thời tiết...).
- `formatContextItem`, `formatOfflineReply` (lấy top 3), `CHAT_SUGGESTIONS`, `OUT_OF_SCOPE_REPLY`.

### 13.3 `api/chat.js`: serverless

**Chuẩn bị**
- Cache kiến thức: module story cộng `waypoints.json` đọc bằng `fs`.
- **Rate limit**: `requestsByIp = new Map()` ([:17](../api/chat.js#L17)), 20 request/phút/IP. Không dọn key; mỗi instance serverless giữ một bản riêng.
- Câu hỏi cắt còn 1200 ký tự ([:137](../api/chat.js#L137)).
- **Không có key**: guardrail theo từ khoá. **Có key**: để Gemini tự đánh giá phạm vi.

**`askGemini`** ([:44](../api/chat.js#L44))
- REST `v1beta …:generateContent?key=…`.
- System instruction tiếng Việt: có 3 nguồn (website, Google Search, kiến thức nền); cấm bịa tên quán, giá, giờ mở cửa.
- History: 6 tin cuối, `assistant` đổi thành `model`, mỗi tin cắt 1200 ký tự ([:63-71](../api/chat.js#L63-L71)).
- `temperature` .65 khi dùng search, .3 khi không; `maxOutputTokens 900` ([:85](../api/chat.js#L85)); `tools: [{ googleSearch: {} }]` khi cần ([:89](../api/chat.js#L89)); timeout 25s.
- Nguồn tham khảo lấy từ `groundingMetadata.groundingChunks`, bỏ trùng theo URL.

**Chuỗi dự phòng**: search lỗi thì thử lại không search; vẫn lỗi thì trả câu trả lời offline.

**Export**
- `handleChatPayload` ([:129](../api/chat.js#L129)): dùng chung cho Vercel và Vite middleware.
- `getChatStatus`.
- `default handler` ([:205](../api/chat.js#L205)): handler kiểu Vercel, IP lấy từ `x-forwarded-for`.

### 13.4 `vite.config.js`: chạy `/api/chat` khi dev

- `localChatApiPlugin(mode)` ([:4](../vite.config.js#L4)):
  - `loadEnv` nạp `GEMINI_API_KEY` và `GEMINI_MODEL` vào `process.env`;
  - gắn middleware cho `/api/chat` ([:16](../vite.config.js#L16)).
- Middleware:
  - `GET` → `getChatStatus()`;
  - `POST` → đọc body, `JSON.parse`, gọi `handleChatPayload({ message, history, ip })`;
  - method khác → 405.
- `api/chat.js` được import động ở mỗi request, nên sửa file là có hiệu lực ngay, không cần khởi động lại dev server.

---

## 14. Design system

### 14.1 Màu

| Vai trò | Giá trị | Nguồn |
|---|---|---|
| Giấy (nền chính) | `#F5F1E8` | viết thẳng |
| Giấy ngả (cuối ch.4) | `#ECE5D6` | viết thẳng |
| Mực | `#191B19` | `--ink` |
| Mực nhạt | `#4F534E` | `--ink-soft` |
| Nhấn (hover/active) | `#9C422B` | `--accent` |
| Đường kẻ | `rgba(25,27,25,.14)` | `--rule` |
| CTA | `#A44226` (hover `#8B341B`) | viết thẳng |
| Đỏ logo / la bàn | `#C34B32` | viết thẳng |
| Xanh lá | `#174F40` | viết thẳng |
| Xanh ngọc | `#43858A` | viết thẳng |
| Tiêu đề hero | `#1E362B` | viết thẳng |
| Nút mạng xã hội | Facebook `#1877F2`, TikTok `#111111` (+ `#25F4EE`, `#FE2C55`), Zalo `#0068FF`, Khảo sát `#A44226` | `social-rail.css` (`--rail-brand`) |

### 14.2 Chữ

- `--font-serif`: Newsreader (tiêu đề, trích dẫn).
- `--font-sans`: Be Vietnam Pro (thân bài, nhãn).
- Charm: chữ viết tay (phụ đề hero, nhãn "Long Sơn", slogan "Du lịch cộng đồng" trên navbar, callout).
- Playwrite VN: đã nạp.
- Kích thước dùng `clamp()` (ví dụ h1 hero `clamp(64px, 8.6vw, 134px)`).

### 14.3 Chuyển động

- **Easing**: CSS `cubic-bezier(0.22, 1, 0.36, 1)` (giống easeOutQuint); GSAP `power3.out`; nảy dùng `back.out(2.2–2.6)`.
- **Nhịp**: reveal 0.6–1.2s; stagger .022–.14; scrub 0.65 (chương 2) hoặc `true`.

### 14.4 Breakpoint

- **960/959**: mốc chính, khớp với `gsap.matchMedia`.
- 1180: tinh chỉnh layout rộng.
- 600/639, 399: điện thoại.
- 899/900: cảnh low-poly 3D.
- 961: diorama 3D.
- 768: bản đồ (`IS_MOBILE`).

### 14.5 Keyframes

| File | Keyframes |
|---|---|
| `index.css` | `preloaderEmblemIn`, `preloaderSweep`*, `heroCircleBloom`, `heroEnterZoom`, `sunbeamDrift`*, `cloudDriftSlow`*, `cloudShadowGlide`*, `planeDiagonalFlight`*, `flockHorizonGlide`*, `birdWingBeat`*, `mistGlide`*, `heroTitleRise`, `heroBottomRise`*, `wakeSparkle`*, `pinPulse`*, `lsBootPulse` (nhãn "Đang mở bản đồ…" lúc chờ tải modal) |
| `hero-journal.css` | `hjKenBurns`, `hjSunShimmer`, `hjBoatDrift`, `hjSampanBob`, `hjScrollCueAutoHide`, `hjWheelBounce` |
| `culinary.css` | `culinaryBoatFloat`, `culinaryBoatFloatMirrored` |
| `culinary-land.css` | `wheelCopyIn` |
| `formation-lowpoly-3d.css` | `flpPopoverIn`, `flpLoaderSpin` |
| `chat-assistant.css` | `lsChatDot` |
| `long-son-map/styles.css` | `boot*` (khoảng 20: tốc độ, đêm/bình minh, sao, mặt trời, trăng, mây, chim, nước, buồm, thuyền, tông chữ); `plaqueSnapUp`, `plaqueElasticDrop`, `plaquePendulum`, `plaqueClickTap` (nút lọc loại); `ctaPulse` (CTA của thẻ marker) |

\* selector dùng keyframe này (hero cũ, `carto-pin`, `preloaderSweep`) không còn khớp phần tử nào được render.

---

## 15. Các kỹ thuật và pattern lặp lại

| Pattern | Ở đâu | Vì sao |
|---|---|---|
| `gsap.context` + `ctx.revert()` | Mọi component có GSAP | Dọn sạch tween/trigger khi unmount, an toàn với StrictMode |
| `gsap.matchMedia` mốc 960 | App, các chương | Tách hẳn logic desktop/mobile, tự revert khi đổi kích thước |
| Sticky CSS + ScrollTrigger scrub | Mâm xoay, sổ tay lịch sử, diorama | Nhẹ hơn pin, không chèn spacer, ít giật trên mobile |
| GSAP pin | Hero (chương 2 cũ cũng dùng, đã bỏ) | Khi cần "giữ" nội dung trong lúc biến đổi phức tạp |
| Ghi DOM qua ref, không setState | Preloader, odometer, diorama, beat | Tránh re-render 60 lần/giây |
| CSS variable làm cầu nối JS→CSS | `--hj-px`, `--focus`, `--ink-delay`, `--ox/--oy` | JS chỉ đổi một con số, CSS lo hiển thị |
| rAF + lerp, tự dừng khi hội tụ | Parallax hero, mâm xoay, hover món | Mượt, không tốn pin khi đứng yên |
| `IntersectionObserver` + `visibilitychange` | 3D, mâm xoay, bản đồ, món ăn | Không render khi không ai nhìn |
| Lộ dần bằng `stroke-dashoffset` | Gạch chân, sông mực, cầu, mũi tên | "Nét vẽ tay" chạy dần |
| SVG mask để lộ nét đứt / ảnh | Tuyến đường hero, doodle, sketch | Lộ dần những thứ không vẽ được bằng dashoffset |
| CSS mask gradient | Chữ viết tay | Hiệu ứng mực chảy theo từng từ |
| `clip-path` animate | Hero, chương 1, triptych, hoàng hôn, khung phong tục, tiêu đề món | Mở khung kiểu điện ảnh, rẻ hơn animate kích thước |
| Frame sequence bằng opacity | Món ăn | Stop-motion theo cuộn |
| `onBeforeCompile` vá shader | Diorama, low-poly | Thêm gió, khử viền, nước lăn tăn mà vẫn dùng material có sẵn |
| CatmullRom camera rail | Diorama, low-poly | Camera bay mượt theo kịch bản |
| `exp(−k·dt)` smoothing | Camera bản đồ | Mượt như nhau ở mọi FPS |
| FLIP | Ảnh chronicle bay vào | Chuyển cảnh liền mạch giữa marker và trang |
| `Intl.Segmenter('vi')` | Callout mâm xoay | Không tách dấu tiếng Việt khỏi chữ |
| `key` để replay animation | `.wheel-readout` | Remount để CSS animation chạy lại |
| `seededRand` / PRNG | Rừng, cây giấy | Ngẫu nhiên nhưng giống nhau mọi lần tải |
| Lazy + prefetch idle | Bản đồ, cảnh 3D | Trang đầu nhẹ, mở modal vẫn nhanh |
| Quyền cảm biến xin ngay lúc click | `ChapterGeneral` | iOS chỉ cho xin quyền trong user gesture |
| Âm thanh tạo khi người dùng bật | Soundscape, ambientAudio | Tuân thủ chính sách autoplay |
| `data-lenis-prevent` | Drawer, chat, modal, bản đồ | Vùng cuộn lồng hoạt động đúng |

---

## 16. Vấn đề, rủi ro, gợi ý cải thiện

Danh sách chính thức (có theo dõi trạng thái) nằm ở [CLAUDE.md §10](../CLAUDE.md). Phần này giải thích thêm và gợi ý cách sửa.

1. **`.gitignore`**: ✅ đã thêm ngày 23/12/2026 (commit `0ea2bc3`).
   - Gồm `node_modules/`, `dist/`, `dist-ssr/`, `.env`, `.env.local`, `.env.*.local`, `.vercel/`, `*.log`, `.DS_Store`, `Thumbs.db`, `.claude/settings.local.json`.
   - Không dùng mẫu `.env*` vì sẽ chặn nhầm file mẫu `.env.example`.
2. **Hồ sơ không mở được.** Từ khi bỏ chương 02 (22/12/2026), không còn chương nào mở được drawer. Hai cách xử lý:
   - thêm nút "Đọc hồ sơ" cho chương 01/03/04/05 (prop `onOpenDossier` đã được truyền sẵn tới FormationHistory, ChapterTourism, CulinaryLandSpread, ChapterCustoms);
   - hoặc xoá dữ liệu và prop thừa.
3. **WebGL context.**
   - Trong `destroy()` của bản đồ: `gl.getExtension('WEBGL_lose_context')?.loseContext()`, cộng `deleteTexture/deleteBuffer/deleteProgram`.
   - Với Three.js: `renderer.forceContextLoss()` sau `dispose()`.
   - Cách kiểm tra: mở/đóng bản đồ khoảng 20 lần, xem console có cảnh báo "Too many active WebGL contexts" hay không.
4. **Drawer a11y.**
   - Thêm focus trap (vòng Tab trong dialog), khoá cuộn (`lenis.stop()` + `overflow: hidden`), lưu `document.activeElement` để trả focus khi đóng.
   - Có thể cân nhắc dùng thẻ `<dialog>` gốc.
5. **Cuộn ngoài Lenis.** Truyền `onNavigate` vào `CulinaryLandSpread` và `FormationHistory` thay cho `window.scrollTo`.
6. **Rate limit.** Dọn key cũ theo thời gian; muốn chính xác trên serverless thì cần nơi lưu chung (KV/Redis).
7. **History bắt đầu bằng `model`** (chưa kiểm chứng). Cách kiểm tra: có key, hỏi một câu đầu tiên, xem log server có "[api/chat] Gemini fallback to offline" hay không. Cách sửa phòng xa: ở server, bỏ các tin `model` đứng đầu history.
8. **Dọn CSS cũ trong `index.css`.** Khoảng 156/343 class không còn được tham chiếu (dò bằng script so tên class với toàn bộ JS/JSX/HTML).
   - Các nhóm lớn: `hero-*` (mây, máy bay, chim, sương, sunbeam), `carto-*`, `ch1-timeline/folio`, `story-chapter/pager`, `gallery-*`, `atlas-route-toggle`, `dossier-tabs`, `paper-menu`.
   - Một số class ở file khác bị script báo nhầm vì tên được ghép động (`fhx-margin-note--${pos}`, `platter-callout--${side}`, `culinary-river-boat--boat-${n}`, `tone-${tone}`). Nên xoá theo từng khối và kiểm tra bằng mắt.
9. **Code chết.** Tween `#riverRippleTurb` trong App, biến `postcards` trong ChapterCustoms. Từ 22/12/2026 có thêm nhánh `economyList` trong [chatbotCore.js:74-87](../src/shared/chatbotCore.js#L74-L87): luôn ra mảng rỗng vì data không còn `ECONOMY_CHAPTERS`.
10. **`heroTitleRise` cũ** vẫn áp lên h1 hero. Quyết định giữ (thêm vào CSS mới cho rõ ràng) hay bỏ.
11. **Số viết cứng.** Ngưỡng beat diorama nên tính từ `beats.length`; toạ độ hit-test Nhà Lớn nên lấy từ `waypoints.json` (id `'03'`).
12. **Huỷ bản đồ khi đang khởi động.** Truyền `AbortSignal` vào `mountLongSonMap` để dừng tải sớm.
13. **Lặt vặt.** Sửa README (cổng 5174), đổi tên `nav-link-btn--test`, bỏ hoặc hoàn thiện `VITE_USE_STORY_API`.
14. **Công cụ.** Nên thêm ESLint (`eslint-plugin-react-hooks` để bắt lỗi deps của effect) và Prettier. Có thể thêm Playwright để chụp ảnh kiểm tra hồi quy giao diện.
15. **Nội dung còn chờ** (từ 22/12/2026).
    - Link Facebook, TikTok, Zalo và form khảo sát trong `SOCIAL_LINKS` đang là link mẫu.
    - Logo Hội Sinh viên chưa có file. Khi có: chép ảnh vào `public/images/brand/` (nên dùng `.webp` nền trong suốt) rồi bỏ comment dòng `hoi` trong `SITE_BRAND.orgLogos`.
16. **Quy tắc focus chung làm nút tròn thành vuông.**
    - `button:focus-visible, a:focus-visible, [tabindex]:focus-visible { border-radius: 2px }` ([index.css:50-56](../src/index.css#L50-L56)) có độ ưu tiên (0,1,1), cao hơn class đơn (0,1,0).
    - Đã đo bằng trình duyệt: khi focus bằng bàn phím, `.floating-back-to-top`, `.ls-chat-launcher` (50% → 2px) và `.hj-btn-primary` (999px → 2px) bị vuông góc.
    - Đã vá riêng cho SocialRail. Cách sửa chung: bỏ `border-radius` khỏi quy tắc chung. Trình duyệt hiện đại vẽ outline theo đúng bo góc của phần tử nên không cần dòng đó.
17. **Ảnh thừa sau khi bỏ chương 02**: `public/images/places/salt-fields.webp` (khoảng 150 KB). Hai ảnh còn lại của chương cũ (`be-hau.webp`, `industry-bridge.webp`) vẫn được chương khác dùng, không được xoá.

---

## 17. Phụ lục

### 17.1 Biến môi trường

| Biến | Nơi dùng | Ghi chú |
|---|---|---|
| `GEMINI_API_KEY` | `api/chat.js` (server) | Bí mật. Đặt trong `.env.local` hoặc env của Vercel |
| `GEMINI_MODEL` | `api/chat.js` | Mặc định trong `.env.example`: `gemini-3.5-flash-lite` |
| `VITE_MAP_ONLY` | `main.jsx` | `true` thì chỉ build bản đồ |
| `VITE_USE_STORY_API` | `storyApi.js` | `true` thì gọi `/api/long-son` (chưa có) |

### 17.2 Lưu trữ trình duyệt

| Khoá | Loại | Dùng cho |
|---|---|---|
| `long_son_island_chat_history_v1` | localStorage | Lịch sử chat (30 tin) |
| `ls_visited` | sessionStorage | Các điểm đã xem trên bản đồ |
| `ls_intro_seen` | sessionStorage | Đã xem màn mở đầu bản đồ |
| `window.__lsTiltPermGranted` | biến toàn cục | Đã được cấp quyền cảm biến (iOS) |

### 17.3 Asset

| Thư mục | Nội dung |
|---|---|
| `public/images/` | `brand` (logo Long Sơn, loading, logo Đoàn `logo-doan-tncs-hcm.webp` thêm ngày 22/12/2026), `hero-assets`, `places`, `history`, `sketches`, `story`, `culinary` (ảnh món + step-1..4), `diorama` (bản 1 cho diorama giấy), `diorama-v2` (sprite động vật), `diorama-v3` (low-poly: thuyền 8 frame, các phần nhà) |
| `public/audio/` | 7 mp3 cho cảnh low-poly |
| `public/long-son-map/` | `waypoints.json`; `tiles/` (`tile_0_0`…`tile_1_1.webp`); `assets/` (`overview.webp`, `dem.png`, `water_mask.png`, `trees_sprite.webp`, `raft_atlas.webp`, `cloud-1..10.webp`, `nha_lon.glb`, `lang_be_cha_va.glb`, ảnh từng điểm) |

Kiểm tra bằng script (22/12/2026): không có asset nào thừa. 4 tile được tải qua template string nên không xuất hiện nguyên tên trong code.
Sau khi bỏ chương 02 (cùng ngày): `places/salt-fields.webp` không còn nơi nào dùng. `be-hau.webp` và `industry-bridge.webp` (cũng từng dùng ở chương 02) vẫn được chương khác dùng.
