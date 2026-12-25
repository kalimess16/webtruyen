# Tracking US-1 (bản mới) — Cách đọc: phân trang, thanh kéo nhanh, lịch sử (AUS-1)

Cập nhật: 2026-12-25. Thay cho nội dung US-1 cũ (dịch ảnh, `tracking/US-1.md`) — không làm nữa.

| # | Bước | Trạng thái | Bằng chứng |
|---|---|---|---|
| 1 | Phân trang 60 ảnh/trang, địa chỉ `#/doc/{id}/{ch}/{trang}` | Xong | `node tools/test-paging.js` -> OK; E2E Edge headless |
| 2 | Thanh kéo nhanh (chuột + cảm ứng) | Xong | E2E Edge headless (chuột, cảm ứng giả lập) |
| 3 | Lịch sử trang + ảnh, tự nhảy đúng chỗ | Xong | E2E: F5, Đọc tiếp, lịch sử cũ |
| 4 | README | Xong | Mục "Cách đọc" |
| 5 | QA | Xong | ĐẠT; vòng sửa 1/2: đã sửa L1 (chạm thanh kéo nhanh không còn huỷ mốc giữ vị trí), L3 (chương 1 trang không ghi "Trang 1"); `node --check` + `node tools/test-paging.js` -> OK |
| 6 | Commit / push | Chưa làm | Chờ người dùng |
