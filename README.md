# Long Sơn

Mã nguồn web giới thiệu xã đảo Long Sơn (React + Vite + Three.js).

## Yêu cầu

- Node.js 20 trở lên
- Git

## Cài đặt và chạy

```bash
git clone https://github.com/JosephNtd/longson.git
cd longson
npm install
npm run dev
```

Mở trình duyệt theo đường dẫn Vite in ra (`http://localhost:5174`).

## Build bản chạy thật

```bash
npm run build
npm run preview
```

Thư mục xuất ra nằm ở `dist/`.

## Chế độ chỉ mở bản đồ

Mặc định web mở đầy đủ các phần. Nếu chỉ muốn build riêng bản đồ:

```bash
VITE_MAP_ONLY=true npm run build
```

Hoặc đặt biến `VITE_MAP_ONLY=true` trên Vercel rồi redeploy.

## Trang quản trị

Trang quản trị nằm ở `/admin`, dùng để sửa chữ (tiếng Việt và tiếng Anh), thay ảnh, thêm bớt điểm bản đồ, món trên mâm xoay, chặng trong lịch trình, ngày lễ và logo. Không cần cơ sở dữ liệu: nội dung là các file JSON trong `src/content/`. Bấm **Xuất bản** thì máy chủ tạo một commit trên GitHub, Vercel thấy commit mới và tự build lại trang.

### Dùng ở máy

```bash
npm run dev
```

Mở `http://localhost:5174/admin/`. Bản này không cần đăng nhập, bấm Xuất bản thì ghi thẳng vào thư mục dự án (`src/content/` và `public/images/uploads/`), tự commit như sửa code bình thường.

### Cài đặt trên Vercel (làm một lần)

**1. Khoá GitHub.** Dùng tài khoản là chủ repo, cũng là chủ project trên Vercel: gói Hobby không build repo riêng tư khi commit đến từ người khác.

- GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
- Repository access: *Only select repositories*, chọn đúng repo này.
- Permissions → Repository permissions → **Contents: Read and write**. Không cần quyền nào khác.
- Khoá có ngày hết hạn thì tới ngày đó phải tạo khoá mới và thay trên Vercel.

**2. Nút đăng nhập Google.** Vào <https://console.developers.google.com/auth/clients>, tạo project nếu chưa có, điền trang *Branding*, phần *Audience* chọn **External** (để trạng thái *Testing* cũng được: trang chỉ hỏi tên và email nên [không phải thêm *test user*](https://support.google.com/cloud/answer/15549945)), rồi:

- Create client → loại **Web application**.
- *Authorized JavaScript origins*: địa chỉ trang, chỉ gồm `https://` và tên miền, ví dụ `https://longson.vercel.app`. Trang có nhiều tên miền thì thêm đủ. Không cần *redirect URI*.
- Chép **Client ID** (kết thúc bằng `.apps.googleusercontent.com`). Không dùng tới *Client secret*.

**3. Biến môi trường.** Vercel → project → Settings → Environment Variables:

| Biến | Giá trị |
|---|---|
| `GITHUB_TOKEN` | Khoá ở bước 1. Chọn loại *Secret* |
| `GOOGLE_CLIENT_ID` | Client ID ở bước 2 |
| `ADMIN_EMAILS` | Email Google của những người được vào, cách nhau bằng dấu phẩy |

Cũng ở trang đó, bật *Enable access to System Environment Variables* để máy chủ biết tên repo và nhánh. Không bật thì thêm hai biến `GITHUB_REPO` (dạng `chủ-repo/tên-repo`) và `GITHUB_BRANCH`.

**4. Redeploy**, rồi mở `/admin`. Còn thiếu biến nào thì trang nói rõ tên biến đó.

### Khi dùng

- Vào `/admin` là thấy trang **Tổng quan**: việc đang chờ (chỗ phải sửa, câu chưa có bản Anh, liên kết còn thiếu), lối tắt cho việc hay làm và các phần của trang. Muốn sửa một câu mà không biết nó nằm đâu thì gõ vào ô tìm, không cần dấu.
- Thêm hoặc bớt người quản trị: sửa `ADMIN_EMAILS` rồi Redeploy.
- Bản nháp nằm trên trình duyệt đang dùng, chưa xuất bản thì máy khác không thấy.
- Hai người cùng sửa thì phần của cả hai được gộp lại, trùng đúng một ô thì trang hỏi giữ bản nào.
- Muốn quay về nội dung cũ: **Các lần xuất bản** → Mở lại → Xuất bản.
- Bấm **Đăng nhập bằng Google** mà không thấy cửa sổ nào hiện ra: trình duyệt đang chặn cửa sổ bật lên (pop-up). Cho phép ở cuối thanh địa chỉ hoặc tắt tiện ích chặn cho trang này, rồi bấm lại.
- Google không cho đăng nhập trong trình duyệt của Zalo, Facebook, Messenger. Gặp vậy thì mở liên kết bằng Chrome hoặc Safari.
- Bản xem trước (preview) của một nhánh xuất bản vào chính nhánh đó, không đụng tới trang chính. Muốn đăng nhập ở bản xem trước thì thêm địa chỉ của nó vào *Authorized JavaScript origins*.

### Thêm một ô nội dung mới

Khai báo ô đó trong `src/content/schema.js` (tên gọi, giới hạn độ dài, thuộc mục nào), thêm giá trị vào `story.vi.json` và `story.en.json`, rồi dùng trong component. Form, kiểm tra lỗi và khung xem thử tự nhận ô mới. Nội dung sai khuôn thì `npm run build` dừng và báo tên ô.

## Cấu trúc thư mục

- `src/`: giao diện, mô hình 3D và bản đồ
  - `src/content/`: nội dung trang (JSON) và bảng mô tả từng ô
  - `src/admin/`: trang quản trị
- `api/`, `server/`: phần máy chủ của trang quản trị
- `admin/`: hai trang HTML của trang quản trị (trang chính và khung xem thử)
- `public/`: ảnh WebP, âm thanh, ảnh nền bản đồ và file `.glb`
