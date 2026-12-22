# Nhật ký thực tập: Dự án website Long Sơn Island

> Ghi lại công việc, cách xử lý, vấn đề và kết quả của từng buổi làm việc với dự án.
> Mục mới **thêm vào cuối file**, theo thứ tự thời gian. Kiến trúc và danh sách vấn đề đang theo dõi xem ở [CLAUDE.md](CLAUDE.md); phân tích kỹ thuật đầy đủ xem ở [docs/phan-tich-chi-tiet.md](docs/phan-tich-chi-tiet.md).

## Thông tin thực tập

- Họ và tên:
- MSSV / Lớp:
- Đơn vị thực tập:
- Người hướng dẫn:
- Thời gian thực tập: từ … đến …
- Đề tài / nhiệm vụ:

## Mục lục nhật ký

| Ngày | Nội dung chính |
|---|---|
| 22/12/2026 (Thứ Ba) | [Tiếp nhận mã nguồn, phân tích toàn bộ website, lập tài liệu dự án](#22122026-thứ-ba-tiếp-nhận-mã-nguồn-phân-tích-website-lập-tài-liệu) |
| 22/12/2026 (Thứ Ba) | [Phiên 2: logo Đoàn, slogan, dòng bản quyền, bỏ chương Kinh tế – Xã hội, làm lại social rail](#22122026-thứ-ba-phiên-2-logo-đoàn-slogan-bản-quyền-bỏ-chương-kinh-tế-làm-lại-social-rail) |
| 23/12/2026 (Thứ Tư) | [Thêm .gitignore, commit và push nhánh mới](#23122026-thứ-tư-thêm-gitignore-commit-và-push-nhánh-mới) |

## Mẫu một mục nhật ký

Copy khối dưới đây xuống cuối file cho mỗi buổi làm việc:

```markdown
### dd/mm/yyyy (Thứ …): Tiêu đề ngắn

**Mục tiêu:** …

**Công việc đã làm:**
- …

**Cách xử lý / kỹ thuật dùng:**
- …

**Vấn đề gặp phải và cách giải quyết:**
- Vấn đề: … → Cách giải quyết: …

**Kết quả:** … (đã kiểm chứng bằng cách nào: build, chạy thử trên desktop/mobile...)

**Kiến thức rút ra:** …

**Việc tiếp theo:**
- [ ] …

**File liên quan:** …
```

Sau khi thêm mục mới, nhớ thêm một dòng vào bảng "Mục lục nhật ký" ở trên.

---

## Nhật ký

### 22/12/2026 (Thứ Ba): Tiếp nhận mã nguồn, phân tích website, lập tài liệu

**Mục tiêu:** Nắm được cấu trúc, công nghệ, giao diện, hiệu ứng/animation và cách xử lý trong website Long Sơn Island; lập tài liệu để dùng lâu dài trong quá trình thực tập.

**Công cụ:** VS Code, Git, Claude Code (AI hỗ trợ đọc code và soạn tài liệu).

**Công việc đã làm:**
- Đọc cấu hình dự án: `package.json`, `vite.config.js`, `index.html`, `.env.example`, `README.md`. Repo có 2 commit ("khởi tạo src", "thêm readme").
- Đọc toàn bộ mã nguồn theo luồng chạy: `index.html` → `main.jsx` → `App.jsx` → từng chương → bản đồ → chat AI. Cụ thể:
  - Preloader dạng vòng la bàn (canvas), hero kiểu "sổ tay hành trình", Lenis + GSAP ScrollTrigger, auto-tour.
  - Chương 1: dấu chân trần chạy theo dòng đọc, số chạy kiểu odometer, 3 chế độ xem lịch sử (sổ tay, diorama giấy Three.js, không gian 3D low-poly "1900–1929").
  - Chương 2: cuộn ngang khi pin. Chương 3: triptych, lịch trình, hoàng hôn.
  - Chương 4: sông mực tự vẽ, frame sequence món ăn, mâm xoay. Chương 5: chữ sáng dần theo cuộn.
  - Bản đồ WebGL tự viết (shader hải đồ, bay camera, GLB, âm thanh tự tổng hợp).
  - Chat Gemini, có chế độ offline.
- Lập sơ đồ import / cây component, bảng design tokens, danh sách keyframes.
- Viết 2 script Node nhỏ để kiểm tra:
  1. class CSS nào không được JS/JSX/HTML nào dùng;
  2. keyframe nào còn rule dùng tới.
  Ngoài ra đã kiểm tra asset thừa (không có).
- Tạo 3 file tài liệu: `CLAUDE.md` (tóm tắt + quy tắc làm việc + danh sách vấn đề), `docs/phan-tich-chi-tiet.md` (phân tích sâu từng file, có số dòng), `nhat-ky.md` (file này).

**Cách xử lý / kỹ thuật dùng:**
- Đọc code theo đúng thứ tự chạy thật để hiểu luồng dữ liệu và thời điểm các hiệu ứng kích hoạt.
- Dùng `grep` lấy số dòng các hàm quan trọng, ghi dạng `file:dòng` để sau này tra nhanh.
- Script so khớp tên class CSS với toàn bộ code. Đây là cách dò gần đúng: class ghép tên động (ví dụ `fhx-margin-note--${pos}`) bị báo nhầm, nên phải lọc lại bằng mắt.

**Vấn đề phát hiện** (chi tiết và trạng thái theo dõi ở [CLAUDE.md §10](CLAUDE.md)):
- Repo **không có `.gitignore`**: dễ commit nhầm `node_modules/`, `dist/`, `.env.local` (chứa API key).
- Hồ sơ chi tiết của chương 01/03/04/05 có dữ liệu nhưng không có nút mở; chỉ chương 02 mở được.
- Bản đồ và cảnh 3D không giải phóng WebGL context khi đóng.
- Drawer hồ sơ thiếu focus trap, khoá cuộn và trả focus.
- Một vài chỗ cuộn bằng `window.scrollTo` thay vì qua Lenis.
- Rate limit chat lưu trong bộ nhớ, không dọn.
- Khoảng 156/343 class trong `index.css` là CSS cũ không còn dùng; có code chết (`#riverRippleTurb`, biến `postcards`).
- README ghi cổng 5173, thực tế là 5174.

**Kết quả:** Hoàn thành tài liệu phân tích. **Chưa sửa dòng code nào.**

**Chưa làm / chưa kiểm chứng:**
- Chưa `npm install` (máy chưa có `node_modules`), nên chưa chạy `npm run dev` / `npm run build` để xem trực tiếp.
- Chưa thử chat với Gemini key thật. Nghi vấn "history gửi Gemini bắt đầu bằng tin `model`" vẫn chưa kiểm chứng.

**Kiến thức rút ra:**
- Khác nhau giữa GSAP `pin` (hero, chương 2) và sticky CSS + `scrub` (mâm xoay, sổ tay lịch sử, diorama).
- Các cách "vẽ dần": `stroke-dashoffset`; SVG mask (cho nét đứt, ảnh); CSS mask gradient (chữ viết tay); `clip-path` (mở khung).
- Frame sequence bằng opacity theo progress cuộn ("món ăn được nấu" khi cuộn).
- Vá shader Three.js bằng `onBeforeCompile` (cây lay gió, khử viền trắng, mặt nước lăn tăn); camera đi theo đường CatmullRom.
- Kỹ thuật FLIP (ảnh bay từ marker vào trang sách trên bản đồ).
- Web Audio: tổng hợp tiếng sóng từ noise + LFO, tiếng chuông bằng 2 oscillator lệch tần; StereoPanner cho âm thanh không gian.
- Bộ lọc One Euro cho cảm biến nghiêng; iOS chỉ cho xin quyền cảm biến ngay trong lúc người dùng bấm.
- `Intl.Segmenter('vi')` để tách chữ tiếng Việt mà không vỡ dấu.
- Hiệu năng: ghi thẳng DOM/CSS variable thay cho setState mỗi frame; dừng rAF khi ngoài màn hình hoặc tab ẩn.

**Việc tiếp theo:**
- [ ] `npm install` → `npm run dev`, xem thử từng chương trên desktop và mobile, đối chiếu với tài liệu.
- [x] Thêm `.gitignore` (node_modules, dist, .env*). Xong 23/12/2026.
- [ ] Chọn và xử lý các vấn đề ưu tiên trong CLAUDE.md §10 (#1–#5).

**File liên quan:** `CLAUDE.md`, `docs/phan-tich-chi-tiet.md`, `nhat-ky.md`.

### 22/12/2026 (Thứ Ba): Phiên 2, logo Đoàn, slogan, bản quyền, bỏ chương Kinh tế, làm lại social rail

**Mục tiêu:** Chỉnh giao diện theo yêu cầu của Đoàn - Hội Trường Cao đẳng Công nghệ Thủ Đức:
1. đặt logo Đoàn - Hội lên navbar;
2. thêm slogan "Du lịch cộng đồng" dưới chữ Long Sơn;
3. thêm dòng bản quyền ở góc phải dưới cùng;
4. bỏ mục Kinh tế – Xã hội;
5. làm các nút Facebook, TikTok, Zalo, Khảo sát ý kiến to và dễ nhìn hơn.

**Công cụ:** VS Code, Claude Code, Chrome headless (chụp ảnh và đo giao diện qua DevTools Protocol), Python + Pillow (đổi ảnh logo sang webp).

**Công việc đã làm:**
- Chụp ảnh giao diện trước khi sửa (desktop 1440×900, mobile 390×844) để có mốc so sánh. Thấy hai vấn đề:
  - icon mạng xã hội nhỏ, một màu, khó nhìn;
  - trên mobile, nút chat che mất chữ ở góc phải footer.
- **Logo:**
  - đổi ảnh logo Đoàn (PNG 425×468) thành `public/images/brand/logo-doan-tncs-hcm.webp` (174×192, nền trong suốt, khoảng 13 KB);
  - navbar giờ hiện logo Đoàn, một vạch ngăn, rồi tới logo Long Sơn;
  - chưa có file logo Hội Sinh viên nên mới chừa sẵn chỗ (một dòng đang để comment trong data).
- **Slogan:** thêm "Du lịch cộng đồng" (font Charm, màu đỏ gạch) dưới chữ Long Sơn.
- **Bản quyền:** thêm dòng "© 2026 Thiết kế bởi Đoàn - Hội Trường Cao đẳng Công nghệ Thủ Đức" ở góc phải footer, chừa khoảng trống bên phải để nút chat không che.
- **Bỏ chương Kinh tế – Xã hội:**
  - xoá `ChapterEconomy.jsx`, `economy-scroll.css`, dữ liệu `ECONOMY_SECTION`, `ECONOMY_CHAPTERS` và hồ sơ `chapter-02`;
  - đánh lại số hiển thị thành 01–04 ở navbar, menu mobile, mục lục footer, kicker các chương và hồ sơ;
  - id DOM giữ nguyên `chapter-01/03/04/05` để không vỡ liên kết và code cuộn;
  - dải mục lục cuối hero trước là 01 Thông tin chung · 02 Kinh tế – Xã hội · 03 Phát triển du lịch, nay là 01 Thông tin chung · 02 Phát triển du lịch · 03 Ẩm thực địa phương;
  - trước đây kicker và icon của dải này gán theo vị trí ô; nay mỗi ô tự khai báo `kicker` và `badge` trong data.
- **Social rail:** viết lại `SocialRail.jsx` và `social-rail.css`.
  - 4 nút tròn 42px (38px trên màn ≤540px), mỗi nút một màu thương hiệu:
    - Facebook: xanh;
    - TikTok: nốt nhạc 3 lớp xanh ngọc, hồng, trắng trên nền đen;
    - Zalo: xanh, chữ "Zalo";
    - Khảo sát ý kiến: đỏ gạch của trang.
  - Khi hover hoặc focus, nút nhấc lên, có quầng màu và tooltip tên.
  - Link mở thẻ mới (`rel="noopener noreferrer"`) và có `aria-label`.
  - Link lấy từ `SOCIAL_LINKS` trong data (đang là link mẫu).
- Cập nhật `CLAUDE.md` và `docs/phan-tich-chi-tiet.md` cho khớp code: bỏ chương 2, thêm `SITE_BRAND` và `SOCIAL_LINKS`, thêm mục §10 #15–#17.

**Cách xử lý / kỹ thuật dùng:**
- Nội dung mới (tên, slogan, logo, link mạng xã hội, bản quyền) đặt trong `longSonStory.js` rồi truyền xuống qua props, đúng quy ước "toàn bộ nội dung nằm trong file data".
- Màu của từng nút đặt qua CSS variable `--rail-brand`. Quầng màu dùng `color-mix()` để pha độ trong từ chính màu đó.
- Tooltip dùng `::after { content: attr(data-label) }`, không cần thêm phần tử DOM.
- Chống nút chat che chữ bản quyền: `padding-right` của dòng colophon tính bằng `calc()` theo lề trang, cộng `text-wrap: balance` để các dòng dài đều nhau.
- Kiểm tra bằng script Node điều khiển Chrome headless qua DevTools Protocol:
  - chụp ảnh;
  - đo toạ độ phần tử (`getBoundingClientRect`) để chắc không có gì đè lên nhau;
  - giả lập `prefers-reduced-motion`;
  - bấm Tab để xem trạng thái focus.

**Vấn đề gặp phải và cách giải quyết:**
- Vấn đề: `hero-journal.css` tô mọi `span` trong logo màu `#1E2420` bằng selector có độ ưu tiên (0,3,1), nên màu riêng của slogan không có tác dụng.
  → Cách giải quyết: viết selector slogan gồm 4 class (độ ưu tiên 0,4,0, cao hơn).
- Vấn đề: khi focus bằng bàn phím, nút social bị **vuông**. Nguyên nhân: quy tắc `:focus-visible` chung trong `index.css` (dòng 50–56) ép `border-radius: 2px` và thắng class đơn.
  → Cách giải quyết: đặt lại `border-radius: 50%` trong `:focus-visible` của social rail.
  - Đo thêm thì thấy nút "lên đầu trang", nút chat và nút CTA ở hero cũng bị như vậy. Đây là lỗi có từ trước, **chưa sửa**, đã ghi vào CLAUDE.md §10 #16.
- Vấn đề: ở màn 360px, logo Long Sơn bị ẩn dù vẫn còn chỗ.
  → Cách giải quyết: chỉ ẩn khi màn ≤340px. Đo lại: 360px vẫn hiện, 320px ẩn, không đè nút menu.
- Vấn đề: trên mobile, nút chat che chữ ở góc phải footer (có từ trước).
  → Cách giải quyết: chừa `padding-right` cho colophon (60px khi <960px, 50px khi ≤540px).
- Vấn đề: lúc đầu tài liệu ghi cả 3 ảnh của chương cũ đều thừa.
  → Grep lại thì `be-hau.webp` và `industry-bridge.webp` vẫn được chương khác dùng, chỉ `salt-fields.webp` là thừa. Đã sửa lại tài liệu.

**Kết quả** (đã kiểm chứng bằng build và ảnh chụp):
- `npm run build` thành công. Chỉ còn cảnh báo cũ: chunk three.js lớn hơn 500 kB.
- Desktop 1440×900:
  - navbar cao 74px, logo Đoàn tải được;
  - menu còn Thông tin · Du lịch · Ẩm thực · Phong tục · Bản đồ; chấm chương đang xem chạy đúng;
  - mục lục footer 01–04; dòng bản quyền không chạm nút chat;
  - tooltip social hiện khi hover;
  - console không lỗi.
- Mobile 390×844:
  - navbar cao 56px; cụm logo không đè nút menu; menu mobile hiện 01–04;
  - dòng bản quyền không bị nút chat che;
  - console không lỗi.
- Các bề rộng khác:
  - 360px và 320px: cụm logo không đè nút menu;
  - 1024px: dòng bản quyền không chạm nút chat.
- Bật `prefers-reduced-motion` (desktop và mobile): không có preloader, trang hiện ngay, không lỗi.

**Chưa làm / chưa kiểm chứng:**
- Chưa thử trên điện thoại thật, Safari và Firefox. Theo lý thuyết, trình duyệt cũ không hỗ trợ `color-mix()` và `text-wrap: balance` thì vẫn hiện nút, chỉ mất quầng màu và chữ không cân dòng (**chưa kiểm chứng**).
- Chưa thử chat sau khi bỏ chương Kinh tế. Kiến thức chat không còn phần kinh tế. Server dev cache kiến thức trong bộ nhớ nên phải khởi động lại mới nạp data mới.
- Link mạng xã hội đang là link mẫu; chưa có logo Hội Sinh viên.
- Chưa commit (repo vẫn chưa có `.gitignore`).

**Kiến thức rút ra:**
- Độ ưu tiên CSS: selector gồm thẻ + pseudo-class (0,1,1) thắng một class đơn (0,1,0). Vì vậy quy tắc chung có thể âm thầm đè lên thiết kế riêng; khi thấy lạ thì đo bằng `getComputedStyle`.
- Bỏ một mục khỏi trang nhưng giữ id DOM cũ, chỉ đổi số hiển thị, giúp không vỡ liên kết và code cuộn.
- Đặt màu qua biến CSS (`--rail-brand`) cho phép một bộ quy tắc dùng chung cho nhiều nút khác màu; `color-mix()` pha màu ngay trong CSS.
- Kiểm tra giao diện bằng số đo (toạ độ, kích thước) phát hiện chồng lấn chính xác hơn chỉ nhìn ảnh.
- Trước khi kết luận một file là "thừa", phải grep toàn bộ code và data, không chỉ phần vừa xoá.

**Việc tiếp theo:**
- [ ] Thay link mẫu trong `SOCIAL_LINKS` bằng trang Facebook, TikTok, Zalo và form khảo sát thật.
- [ ] Nhận file logo Hội Sinh viên, chép vào `public/images/brand/`, bỏ comment dòng `hoi` trong `SITE_BRAND`.
- [x] Thêm `.gitignore` rồi commit. Xong 23/12/2026.
- [ ] Sửa quy tắc focus chung (§10 #16) để mọi nút tròn giữ bo góc khi focus.
- [ ] Quyết định với hồ sơ chi tiết: thêm nút mở cho các chương còn lại, hay bỏ hẳn (§10 #2).
- [ ] Xoá ảnh thừa `salt-fields.webp` (§10 #17).
- [ ] Thử trên điện thoại thật.

**File liên quan:**
- Code: `src/data/longSonStory.js`, `src/services/storyApi.js`, `src/App.jsx`, `src/components/Navbar.jsx`, `src/components/HeroCinema.jsx`, `src/components/SocialRail.jsx`, `src/styles/social-rail.css`, `src/components/ChapterCustoms.jsx`, `src/index.css`.
- Ảnh mới: `public/images/brand/logo-doan-tncs-hcm.webp`.
- Đã xoá: `src/components/ChapterEconomy.jsx`, `src/styles/economy-scroll.css`.
- Tài liệu: `CLAUDE.md`, `docs/phan-tich-chi-tiet.md`.

### 23/12/2026 (Thứ Tư): Thêm .gitignore, commit và push nhánh mới

**Mục tiêu:** Đưa thay đổi giao diện của phiên 2 và bộ tài liệu dự án vào git rồi lên GitHub một cách an toàn: không commit nhầm thư viện, bản build hay file chứa API key, và không đụng vào nhánh `main`.

**Công việc đã làm:**
- Kiểm tra trước khi commit:
  - trong thư mục không có file `.env` hay `.env.local`; chỉ có `.env.example`, vốn đã được commit từ trước;
  - `node_modules/` (khoảng 7.300 file) và `dist/` (206 file) chưa từng bị commit;
  - repo không có git hook nào;
  - đọc lại toàn bộ diff: chỉ có thay đổi của phiên 2, không lẫn thứ gì khác.
- Tạo nhánh `chinh-giao-dien-doan-hoi` từ `main`.
- Thêm `.gitignore`: `node_modules/`, `dist/`, `dist-ssr/`, `.env`, `.env.local`, `.env.*.local`, `.vercel/`, `*.log`, `.DS_Store`, `Thumbs.db`, `.claude/settings.local.json`.
- Chia thành 3 commit theo nhóm việc:
  - `0ea2bc3` Thêm `.gitignore`;
  - `c3f3750` Chỉnh giao diện theo yêu cầu Đoàn - Hội: 12 file (9 file sửa, 2 file xoá, 1 ảnh logo mới);
  - commit cuối: thêm tài liệu dự án và nhật ký thực tập (`CLAUDE.md`, `docs/phan-tich-chi-tiet.md`, `nhat-ky.md`, gồm cả mục này).
- Theo yêu cầu, bỏ dòng `Co-Authored-By: Claude …` khỏi cả 3 commit trước khi push, để Claude không hiện là contributor trên GitHub.
  - Các commit chưa từng được push nên viết lại được an toàn.
  - Tạo lại từng commit bằng `git commit-tree` từ đúng cây thư mục cũ, chỉ đổi message. Đã so khớp tree: nội dung không đổi.
  - Thêm quy tắc 6 vào CLAUDE.md §0 để các phiên sau không thêm dòng này nữa.
- Push nhánh lên GitHub (`origin`).
- Cập nhật `CLAUDE.md` (§0 quy tắc 4, §10 #1 chuyển ✅, §11) và `docs/phan-tich-chi-tiet.md` (§16 mục 1).

**Cách xử lý / kỹ thuật dùng:**
- Dùng `git ls-files` và `git status --porcelain` để chắc thư viện, bản build và file `.env` chưa từng nằm trong lịch sử git. Nếu đã nằm thì `.gitignore` không có tác dụng với chúng, phải gỡ bằng `git rm --cached`.
- Dùng `git check-ignore -v` thử từng đường dẫn: các file cần chặn đều bị chặn, còn `.env.example` và file của dự án thì không.
- Không dùng mẫu `.env*` vì nó chặn luôn `.env.example`; liệt kê từng mẫu cụ thể.
- `git add` theo đường dẫn cụ thể thay cho `git add .`. File đã xoá được ghi nhận bằng `git add -A <đường dẫn>`.
- Commit message viết tiếng Việt, đúng quy tắc của repo.

**Vấn đề gặp phải và cách giải quyết:**
- Khi `git add .gitignore`, git cảnh báo "LF will be replaced by CRLF". Nguyên nhân: máy bật `core.autocrlf=true`, git lưu file trong repo bằng LF và đổi sang CRLF khi lấy ra máy. Đây chỉ là cảnh báo, không cần xử lý.

**Kết quả** (kiểm chứng bằng `git log` và `git status`):
- Nhánh `chinh-giao-dien-doan-hoi` có 3 commit mới nằm trên `main`.
- Sau commit cuối, `git status` không còn thay đổi nào chưa commit; `node_modules/` và `dist/` nằm ngoài git.
- Nhánh được push lên GitHub (`origin`) ngay sau commit cuối, chưa merge vào `main`. Không commit nào có dòng đồng tác giả Claude.

**Kiến thức rút ra:**
- `.gitignore` chỉ có tác dụng với file **chưa** được theo dõi. File đã commit thì phải `git rm --cached` mới gỡ khỏi git được.
- `git check-ignore -v <đường dẫn>` cho biết dòng nào trong `.gitignore` đang chặn file đó, tiện để thử trước khi commit.
- Chia commit theo nhóm việc (cấu hình, code, tài liệu) giúp lịch sử dễ đọc và dễ hoàn tác từng phần, ví dụ `git revert` riêng commit giao diện.
- Trên Windows, `core.autocrlf=true` nghĩa là repo lưu LF còn máy dùng CRLF.
- GitHub tính người có dòng `Co-Authored-By` trong commit message là đồng tác giả và đưa vào danh sách contributor.
- Commit chưa push thì viết lại (sửa message, gộp, tách) được an toàn. Đã push rồi mà viết lại thì phải force-push, làm lệch lịch sử của người khác.

**Việc tiếp theo:**
- [ ] Xem lại nhánh `chinh-giao-dien-doan-hoi` trên GitHub; ổn thì mở pull request và merge vào `main`.
- [ ] Các việc còn treo từ phiên 2: link mạng xã hội thật, logo Hội Sinh viên, quy tắc focus chung (§10 #16), hồ sơ chi tiết (§10 #2), ảnh thừa (§10 #17), thử trên điện thoại thật.

**File liên quan:** `.gitignore`, `CLAUDE.md`, `docs/phan-tich-chi-tiet.md`, `nhat-ky.md`.
