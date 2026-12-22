# Long Sơn

Mã nguồn web giới thiệu xã đảo Long Sơn (React + Vite + Three.js, API chat nằm ở `api/chat.js`).

## Yêu cầu

- Node.js 18 trở lên
- Git

## Cài đặt và chạy

```bash
git clone https://github.com/JosephNtd/longson.git
cd longson
npm install
npm run dev
```

Mở trình duyệt theo đường dẫn Vite in ra (thường là `http://localhost:5173`).

## Cấu hình trợ lý chat (không bắt buộc)

Nếu muốn dùng phần chat AI, copy file `.env.example` thành `.env.local` rồi điền key:

```env
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Không điền key thì web vẫn chạy bình thường. Khi deploy lên Vercel, thêm các biến trên trong mục `Settings -> Environment Variables`.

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

## Cấu trúc thư mục

- `src/` — giao diện, dữ liệu bài viết, mô hình 3D và bản đồ
- `api/chat.js` — hàm serverless cho phần chat
- `public/` — ảnh WebP, âm thanh, dữ liệu bản đồ và file `.glb`
