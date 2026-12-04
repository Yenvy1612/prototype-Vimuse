# ViMuse — Prototype giao diện (ngôn ngữ Fastshot, chế độ tối)

Prototype tương tác cho ViMuse dựng theo bản mô tả giao diện ngày 19/11/2026. Đây là HTML/CSS/JS thuần,
**không cần build và không gọi API thật**. Mọi xử lý giọng nói, credit và tác vụ đều là mô phỏng.

## Chạy

```powershell
python -m http.server 5173 --bind 127.0.0.1
```

Mở http://127.0.0.1:5173. Cũng có thể mở thẳng `index.html` bằng trình duyệt.

Studio cần đăng nhập. Tài khoản dùng thử: `demo@vimuse.test` / `ViMuse@2026` (Chủ sở hữu),
`editor@vimuse.test` / `Editor@2026` (Biên tập). Hướng dẫn đầy đủ cho người dùng: [HUONG-DAN-SU-DUNG.md](HUONG-DAN-SU-DUNG.md).

## Màn hình (hash route)

| Route | Nội dung |
|---|---|
| `#/` | Landing một màn hình: stage ribbon, composer, chuyển sang hội thoại sau lần gửi đầu |
| `#nen-tang` `#giong-doc` `#bang-gia` `#developer` | Popup nội dung trên landing (bottom sheet khi < 600px) |
| `#/login` `#/register` `#/verify-email` `#/onboarding` | Auth trên cùng stage, card kính |
| `#/app/overview` | Tổng quan: composer mini, thẻ tạo nhanh, credit, biến động credit |
| `#/app/tts` | Tạo giọng nói: composer lớn, chip thẻ/cài đặt, tier, nút viên thuốc kèm credit, đủ trạng thái job |
| `#/app/stt` | Chép lời: thả tệp (đọc metadata tại chỗ) hoặc tệp mẫu, transcript, tải .txt/.srt |
| `#/app/voices` | Thư viện giọng: lọc vùng miền/giới tính/mục đích, tìm kiếm, nghe thử |
| `#/app/jobs` | Lịch sử tác vụ: bảng tối, pill trạng thái, thành thẻ trên mobile |
| `#/app/billing` `#/app/api-keys` `#/app/members` | Gói & credit (checkout tắt), API key (hiện một lần), thành viên (xác nhận nguy hiểm) |

## Mẹo demo

- Gõ `#lỗi` trong văn bản để xem trạng thái **thất bại**: thẻ lỗi trên landing, hoàn credit trong Studio.
- Chọn tier **Fast** để xem chip Cảm xúc / Phong cách bị khóa. Chọn **Premium** để mở "Tách người nói" trong STT.
- Hội thoại landing lưu trong `sessionStorage` (tối đa 20 lượt). Muốn về trạng thái trống: đóng tab hoặc xóa session storage.
- Nếu máy có giọng đọc hệ thống tiếng Việt/Anh, nút nghe thử sẽ đọc bằng `speechSynthesis`. Nếu không có, chỉ chạy
  hình ảnh: ribbon và player phản ứng theo "âm lượng" giả lập. Bản thật sẽ dùng AnalyserNode trên audio trả về.

## Cấu trúc

```
index.html               khung + 5 lớp stage
assets/css/app.css       token, stage, composer, popup, Studio, responsive, reduced-motion
assets/js/data.js        dữ liệu mô phỏng (giọng, tier, job, ledger…) + state dùng chung
assets/js/ui.js          icon, logo ViMuse (SVG gốc), popover, dialog, toast, focus-trap, ribbon mini
assets/js/stage.js       nền dải lụa âm thanh (theo video Wave): glow, phản ứng chuột, biên độ theo âm thanh
assets/js/audio.js       phát mô phỏng
assets/js/landing.js     landing, hội thoại, popup
assets/js/auth.js        auth
assets/js/studio.js      Studio shell và các trang
assets/brand/            SVG logo chép từ vimuse/docs/assets/brand
reference/fastshot.html  mẫu Fastshot gốc (giữ để đối chiếu)
```

## Khác với bản thật / còn mở

- Font Inter đang tải từ Google Fonts. Bản thật cần tự host font để hợp CSP.
- Nền dùng canvas vẽ lại theo ảnh/video Wave (bản gốc để đối chiếu: `reference/wave.mp4`), không phát video, để phản ứng được với chuột và âm thanh.
- Chỉ có chế độ tối (câu hỏi mở số 3). Chưa làm trang Admin (ưu tiên thấp).
- `package.json`/`vite.config.ts`/`src/` là phần còn lại của khung AI Studio, prototype không dùng tới.
