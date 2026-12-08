# ViMuse — Prototype giao diện

Prototype tương tác cho ViMuse dựng theo bản mô tả giao diện ngày 19/11/2026. Bản demo tĩnh mở trực tiếp từ `index.html`. Mọi xử lý giọng nói, credit và tác vụ đều là mô phỏng.

## Chạy

```powershell
python -m http.server 5173 --bind 127.0.0.1
```

Mở http://127.0.0.1:5173. Cũng có thể mở thẳng `index.html` bằng trình duyệt.

## Xuất bản

GitHub Actions xuất bản prototype tại repo này thành GitHub Pages khi có thay đổi trên nhánh `main`. Workflow chỉ đóng gói `index.html`, `assets/` và tài liệu hướng dẫn. Nếu Pages chưa được bật, chọn **Settings → Pages → Source → GitHub Actions** một lần trước khi chạy workflow. Bản demo chỉ gồm giao diện tĩnh, không gọi backend hay API thật.

### Component dùng chung từ ViMuse

`components/vimuse.tsx` chuyển các component trình bày từ frontend ViMuse sang markup dùng được trong prototype. Các bản nguồn được ghi ngay trong file. Sau khi sửa TSX, chạy `npm run components:build` với các gói phát triển đã cài và commit cả `assets/js/vimuse-components.js` tạo ra. GitHub Pages phục vụ file đã tạo.

| Màn hình prototype | Component ViMuse dùng lại |
| --- | --- |
| Landing, Nền tảng, Giọng đọc, Bảng giá, Developer | Brand, Icon, SectionHeading, bố cục Nền tảng, VoiceCard, TtsOutputPlayer |
| Đăng nhập, đăng ký, xác minh email, onboarding | AuthHeading, PasswordInput, Input, Button |
| Tổng quan và gói dịch vụ | PageHeading, CreditBucketCard, Table và Button |
| Tạo giọng và chép lời | PageTitle, Input, Textarea, Button và TtsOutputPlayer |
| Thư viện giọng | PageHeading, Input, VoiceCard và EmptyState |
| Tác vụ, API keys, thành viên | PageHeading, Table, StatusBadge, Button, DialogContent và các ô nhập trong hộp thoại |

Các mẫu giữ cấu trúc HTML của component trình bày và dùng CSS của prototype. Router hash, session demo, waveform và các hành động mô phỏng do `assets/js/` xử lý.

### Khung nhập nghe thử trên landing

`components/chat/` tích hợp mẫu [Prompt Input with Actions](https://github.com/ibelick/prompt-kit/blob/main/app/docs/prompt-input/prompt-input-with-actions.tsx) của Prompt Kit, cùng shadcn/ui và Tailwind có tiền tố `vm:`. Khi sửa khung nhập, tạo lại các tệp `assets/js/chat-composer.js`, `assets/js/chat-composer.js.LEGAL.txt` và `assets/css/chat-composer.css` để xuất bản.

```powershell
npm --prefix components/chat ci
npm --prefix components/chat run build
```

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
assets/brand/            logo ViMuse
assets/icons/            biểu tượng theme
HUONG-DAN-SU-DUNG.md     hướng dẫn demo
```

## Khác với bản thật / còn mở

- Giao diện dùng system UI và không tải font ngoài.
- Nền waveform được vẽ bằng Canvas; không tải video hay gọi dịch vụ ngoài.
- Có theme sáng và tối. Trang Admin chưa có.
- Bản web tĩnh chỉ cần `index.html` và `assets/`; không gọi backend hoặc API thật.
