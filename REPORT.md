# Báo cáo bài 3: Đổi phòng qua hai hội thoại (`ex03/app`)

## 1. Quy trình hai hội thoại & bản bàn giao
- **Hội thoại 1:** Đề xuất và dựng giao diện nút **"Đổi phòng"** + form chọn phòng mới trực tiếp trên thẻ ở `app/src/MyBookings.jsx` (chưa lưu xuống backend), kiểm tra `npm run build` và viết bản bàn giao `app/docs/handoff.md` (gồm đủ quy tắc nghiệp vụ và mục "Đã xong" ghi rõ những gì đã thử).
- **Hội thoại 2:** Chỉ giao đọc `app/docs/handoff.md` và làm tiếp:
  - Thêm `PATCH /api/bookings/:id/change-room` trong `app/server/index.js` (kiểm tra trùng giờ phòng đích, cập nhật `cancelled_at` dòng cũ và tạo dòng mới trong transaction).
  - Nối `submitRoomChange` trong `app/src/MyBookings.jsx` với API mới và xử lý lỗi `409`.

## 2. Kết quả kiểm chứng dữ liệu (`npm run show:bookings`)
- **Trường hợp trùng giờ:** Tạo lịch `id=4` ở `Phòng Trúc` (`room_id=2`, `2026-12-14`, `09:00`–`10:00`), gọi `PATCH /api/bookings/1/change-room` với `{"roomId":2}` → `HTTP 409 {"error":"Phòng đã có người đặt trong giờ này"}`. Dòng cũ `id=1` giữ nguyên (`cancelled_at = null`).
- **Trường hợp thành công:** Gọi `PATCH /api/bookings/1/change-room` với `{"roomId":3}` (`Phòng Mai`) → `HTTP 200` kèm bản ghi mới `id=5`. Dòng cũ `id=1` có `cancelled_at = '2026-12-11T07:58:38.795Z'`, dòng mới `id=5` được tạo ở `room_id=3` (`2026-12-14`, `09:00`–`10:00`, `cancelled_at = null`).
- **Build:** `npm run build` thành công không lỗi.
