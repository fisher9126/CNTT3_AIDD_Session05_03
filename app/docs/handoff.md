# Bàn giao: Đổi phòng ở màn "Lịch của tôi"

## Đã xong
- Đã đề xuất và dựng xong giao diện đổi phòng trực tiếp trên thẻ ở `src/MyBookings.jsx`:
  - Thêm nút `"Đổi phòng"` bên cạnh `"Đổi giờ"` và `"Hủy lịch"`.
  - Khi bấm `"Đổi phòng"`, mở form inline ngay trên thẻ hiển thị danh sách phòng từ `GET /api/rooms`, giữ nguyên ngày và khung giờ hiện tại, vô hiệu hóa phòng hiện tại trong `<select>`, có nút `"Xác nhận đổi phòng"` và `"Đóng"`.
  - Hiện mới xử lý ở state giao diện (`submitRoomChange`), **chưa lưu lên backend/database**.
- **Đã thử:**
  - Chạy `npm install --prefix ex03/app --offline` và `npm run build --prefix ex03/app` thành công không lỗi (`vite build` tạo `dist/`).
  - Rà soát luồng validate chọn phòng mới khác phòng hiện tại và hiển thị thông báo lỗi `.booking-edit-error`.

## Quyết định đã chốt (Quy tắc nghiệp vụ)
1. **Đổi phòng không sửa dòng cũ:** phải đánh dấu hủy dòng cũ (`UPDATE bookings SET cancelled_at = ? WHERE id = ? AND cancelled_at IS NULL`) và `INSERT` một dòng lịch mới ở phòng đích với cùng `owner`, `title`, `date`, `start_time`, `end_time`.
2. **Kiểm tra trùng giờ phòng đích:** nếu phòng đích đã có lịch chưa hủy (`cancelled_at IS NULL`) trùng khung giờ (`start_time < endTime AND end_time > startTime`), trả về lỗi HTTP `409` (`{ error: 'Phòng đã có người đặt trong giờ này' }`) và **giữ nguyên lịch cũ** (không đánh dấu hủy).

## Việc tiếp theo
1. Trong `server/index.js`, thêm endpoint `PATCH /api/bookings/:id/change-room` nhận `{ roomId }`:
   - Kiểm tra lịch gốc tồn tại và `cancelled_at IS NULL` (nếu không trả `404`).
   - Kiểm tra `roomId` tồn tại trong bảng `rooms` và khác `room_id` hiện tại (nếu không trả `400`).
   - Kiểm tra trùng giờ tại phòng đích (`cancelled_at IS NULL`); nếu trùng trả `409` và giữ nguyên lịch cũ.
   - Nếu không trùng, thực hiện trong transaction (`BEGIN` ... `COMMIT`): cập nhật `cancelled_at` cho dòng cũ và `INSERT` dòng mới, trả về `200` kèm dữ liệu lịch mới (hoặc `{ ok: true }`).
2. Trong `src/MyBookings.jsx`, cập nhật `submitRoomChange` gọi `PATCH /api/bookings/${booking.id}/change-room`:
   - Nếu server trả lỗi (ví dụ `409`), hiển thị `result.error` vào `changeRoomError`, giữ nguyên lịch cũ và giữ form mở.
   - Nếu thành công, tải lại danh sách lịch từ `GET /api/bookings?owner=Nam` (hoặc cập nhật state bằng bản ghi mới từ server) và đóng form.
3. Chạy `npm run build --prefix ex03/app` và kiểm chứng cả trường hợp thành công lẫn trường hợp trùng bằng `npm run show:bookings --prefix ex03/app`.
