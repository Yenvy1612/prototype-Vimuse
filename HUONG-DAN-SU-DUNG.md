# Hướng dẫn sử dụng prototype ViMuse

Prototype mô phỏng giao diện ViMuse: tạo giọng nói (TTS), chép lời âm thanh (STT), thư viện giọng, credit và API key.
Prototype **không gọi máy chủ thật**. Giọng đọc, credit, tác vụ và tài khoản đều là dữ liệu dùng thử,
chỉ lưu trong tab trình duyệt đang mở.

---

## 1. Mở prototype

Trong thư mục `prototype`, chạy:

```powershell
python -m http.server 5173 --bind 127.0.0.1
```

Rồi mở **http://127.0.0.1:5173** bằng Chrome hoặc Edge (bản mới).

> Cũng có thể mở thẳng `index.html`, nhưng nên dùng lệnh trên để mọi tính năng chạy ổn định.

---

## 2. Tài khoản đăng nhập

| Vai trò | Email | Mật khẩu | Quyền |
|---|---|---|---|
| **Chủ sở hữu** | `demo@vimuse.test` | `ViMuse@2026` | Toàn quyền: tạo/thu hồi API key, mời/xóa thành viên |
| **Biên tập** | `editor@vimuse.test` | `Editor@2026` | Tạo giọng nói, chép lời, xem lịch sử. Chỉ **xem** API key và thành viên |

- Ở màn đăng nhập có nút **"Điền sẵn tài khoản dùng thử"** để điền nhanh tài khoản Chủ sở hữu.
- Có thể tự **tạo tài khoản mới** ở `Bắt đầu` → điền form → nhập **6 chữ số bất kỳ** ở bước xác minh email →
  chọn mục đích, đặt tên workspace → vào Studio. Tài khoản mới có quyền Chủ sở hữu.
- Đăng xuất: bấm avatar góc phải trên trong Studio → **Đăng xuất**.
- Phiên đăng nhập và tài khoản tự tạo **mất khi đóng tab**. Tải lại trang (F5) vẫn giữ phiên.

> Đây là tài khoản dùng thử của prototype, không phải tài khoản thật của ViMuse.

---

## 3. Trang chủ (không cần đăng nhập)

### Nghe thử một câu
1. Ô soạn thảo đã có sẵn một câu mẫu. Sửa hoặc gõ câu mới, tối đa **300 ký tự**.
2. Chọn cài đặt bằng các chip:
   - **Giọng** (ví dụ "Ngọc Minh · Bắc"): chọn 1 trong 4 giọng nghe thử.
   - **Cảm xúc**: Vui, Điềm tĩnh, Trang trọng… Bị **khóa** khi chọn tier Fast.
   - **Chèn ngắt**: chèn `[pause=500ms]` tại vị trí con trỏ.
   - **Standard ▾**: đổi tier Fast / Standard / Premium.
3. Bấm nút tròn **▶** hoặc nhấn **Enter**. Dùng **Shift+Enter** để xuống dòng.

Sau lần gửi đầu tiên, trang chuyển sang **dạng hội thoại**:
- Câu của bạn hiện bên phải. Bản nghe thử của ViMuse hiện bên trái, có trình phát dạng dải sóng.
- Khi đang phát, dải sóng nền to lên theo âm thanh. Bấm nút ▶ (lúc này là ❚❚) để dừng.
- Trên mỗi bản nghe thử: **↻** tạo lại với giọng khác, **Mở trong Studio** để mang văn bản sang trang Tạo giọng nói.
- Nếu bạn cuộn lên đọc lại, khi có bản mới sẽ hiện nút **"↓ Tin mới"**.
- Giới hạn **20 lượt** nghe thử. Muốn bắt đầu lại từ đầu, đóng tab rồi mở lại.

> **Về âm thanh:** prototype dùng giọng đọc có sẵn của Windows/trình duyệt (nếu máy có giọng tiếng Việt hoặc
> tiếng Anh). Không có thì vẫn thấy dải sóng và thanh tiến trình chạy, chỉ không có tiếng. Đây không phải giọng
> AI thật của ViMuse.

### Nền dải sóng
Rê chuột lại gần đường sóng: dải sóng lan tới chỗ con trỏ, sáng lên và uốn về phía chuột. Rê nhanh dọc đường sóng
sẽ tạo gợn lan ra hai bên. Khi đang phát âm thanh, dải sóng phồng lên theo âm lượng.

### Các mục trên thanh điều hướng
Bấm **Nền tảng / Giọng đọc / Bảng giá / Developer** để mở popup (trên điện thoại: nút ☰).
- **Giọng đọc**: lọc theo miền, bấm ▶ để nghe thử, **"Dùng giọng này"** để gán giọng vào ô soạn thảo.
- **Bảng giá**: Fast 1 · Standard 2 · Premium 4 credit/ký tự. **"Dùng …"** để đặt tier cho ô soạn thảo.
- **Developer**: ví dụ gọi API bằng curl, có nút sao chép.
- Đóng popup bằng **Esc**, nút **✕**, bấm ra ngoài, hoặc nút **Back** của trình duyệt.

📎 trong ô soạn thảo và các link "Mở Studio" sẽ chuyển sang Studio. Nếu chưa đăng nhập, bạn được đưa tới màn
đăng nhập, rồi quay về đúng trang định mở.

---

## 4. ViMuse Studio (cần đăng nhập)

Thanh bên trái là menu, góc phải trên là **số dư credit** (bấm để xem gói) và avatar tài khoản.
Trên màn hình nhỏ (≤ 900px), mở menu bằng nút ☰.

Số dư ban đầu là **12.400 credit**. Credit trừ/hoàn theo thao tác và về lại 12.400 khi tải lại trang.

### Tổng quan
Gõ kịch bản vào ô ở giữa rồi nhấn **Enter** để chuyển sang Tạo giọng nói với văn bản đó. Bên dưới là số credit
theo từng nguồn và biến động credit gần đây.

### Tạo giọng nói
1. Nhập kịch bản (tối đa 5.000 ký tự). Góc trên bên phải hiện **credit ước tính** = số ký tự × đơn giá tier.
2. Hàng **Chèn**: thêm thẻ ngắt nghỉ 0.5s / 1s, [cười], [thở dài], [hắng giọng], [nhấn mạnh] tại con trỏ.
3. Hàng cài đặt: **Giọng** (gồm cả giọng tiếng Anh), **Cảm xúc**, **Phong cách**, **Tốc độ**, **Định dạng** (WAV/MP3).
   Chip có ổ khóa 🔒 là tính năng cần tier cao hơn.
4. Chọn tier rồi bấm **"Tạo giọng nói · N credits"**.
5. Tác vụ đi qua các bước *Đang gửi → Đang chờ → Đang xử lý (có %)*. Trong lúc này có thể bấm
   **"Hủy & hoàn credit tạm giữ"**.
6. Xong thì bản thu xuất hiện ở mục **Bản thu gần đây**: bấm ▶ để nghe. Khi cuộn xa, trình phát dính ở đáy màn hình.
   **"Dùng lại văn bản"** đưa kịch bản cũ lên lại ô soạn thảo.

### Chép lời âm thanh
1. Kéo thả một tệp âm thanh vào khung, bấm để chọn tệp, hoặc bấm **"Dùng tệp mẫu"**. Tệp chỉ được đọc trong
   trình duyệt để lấy tên và thời lượng, không tải lên đâu cả.
2. Chọn ngôn ngữ, bật/tắt **Dấu câu**. **Tách người nói** chỉ có ở tier **Premium**.
3. Bấm **"Chép lời · ~N credits"**. Kết quả là một đoạn hội thoại mẫu, có nút **Sao chép**, tải **.txt** và **.srt**.

### Thư viện giọng
Lọc theo **Vùng miền / Giới tính / Mục đích** hoặc gõ tìm kiếm. Bấm ▶ để nghe câu mẫu.
**"Dùng giọng này"** chọn giọng đó và mở trang Tạo giọng nói.

### Lịch sử tác vụ
Mọi tác vụ, kể cả tác vụ bạn vừa tạo, với trạng thái *Đang chờ / Đang xử lý / Hoàn tất / Thất bại / Đã hủy*.
Lọc theo dịch vụ và trạng thái.

### Gói dịch vụ & credit
Biểu đồ credit đã dùng trong tháng, các gói nạp, bảng tier, biến động credit. Nút **Nạp credit** chưa kết nối
cổng thanh toán.

### API keys *(Chủ sở hữu)*
- **Tạo API key** → đặt tên → key đầy đủ chỉ hiện **một lần**, có nút sao chép.
- **Thu hồi**: phải gõ đúng tên key để xác nhận.
- Đăng nhập bằng tài khoản Biên tập thì chỉ xem được danh sách.

### Thành viên *(Chủ sở hữu)*
**Mời thành viên** bằng email (không gửi email thật). **Xóa** thành viên phải gõ đúng tên để xác nhận.
Dòng có chữ "(bạn)" là tài khoản đang đăng nhập.

### Đổi workspace
Bấm ô workspace ở đầu menu trái để chuyển giữa **Cá nhân** và **Nhóm Demo**.

---

## 5. Kịch bản thử nhanh

| Muốn xem | Làm thế nào |
|---|---|
| Trạng thái **lỗi** | Thêm `#lỗi` vào văn bản rồi gửi (trang chủ hoặc Tạo giọng nói). Studio sẽ hoàn lại credit. Ở trang chủ, bấm "Thử lại" là thành công |
| Tính năng bị **khóa theo tier** | Chọn tier **Fast** → chip Cảm xúc / Phong cách có 🔒 |
| **Hủy** tác vụ, hoàn credit | Bấm Tạo giọng nói, rồi bấm "Hủy & hoàn credit tạm giữ" ngay khi đang chạy |
| **Phân quyền** | Đăng nhập `editor@vimuse.test` → vào API keys / Thành viên |
| **Không đủ credit** | Dán một kịch bản rất dài, chọn Premium: nút tạo bị khóa khi ước tính vượt số dư |
| **Giao diện điện thoại** | Thu nhỏ cửa sổ dưới 600px, hoặc mở DevTools (F12) → chế độ thiết bị |
| **Giảm chuyển động** | Bật "Hiển thị hiệu ứng động" = Tắt trong cài đặt Windows: dải sóng đứng yên, tắt hiệu ứng |

---

## 6. Phím tắt

| Phím | Tác dụng |
|---|---|
| Enter | Gửi / nghe thử (trang chủ), chuyển sang Tạo giọng nói (Tổng quan) |
| Shift + Enter | Xuống dòng trong ô soạn thảo |
| Esc | Đóng popup, menu, hộp thoại, menu bên trên điện thoại |
| ↑ / ↓ | Di chuyển trong menu chọn |
| ← / → | Chuyển tab trong popup trang chủ |
| Tab | Di chuyển giữa các nút (có viền tím khi đang chọn) |

---

## 7. Giới hạn của prototype

- Không có giọng AI thật, không có tệp âm thanh tải xuống được. Tải transcript .txt/.srt thì dùng được.
- Không gửi email, không thanh toán, API key tạo ra không gọi được API.
- Mọi dữ liệu (credit, tác vụ, key, thành viên) đặt lại khi tải lại trang. Phiên đăng nhập và lịch sử nghe thử
  giữ đến khi đóng tab.
- Chưa có chế độ sáng và trang quản trị (Admin).
