# Tracking US-1 — Dịch chữ trong ảnh truyện (AUS-3)

Cập nhật: 2026-12-23. Trạng thái: Chưa làm / Đang làm / Xong. "Xong" phải có bằng chứng.

| # | Bước | Trạng thái | Bằng chứng |
|---|---|---|---|
| 0 | Kế hoạch: chuẩn hoá US, plan, tracking | Xong | `docs/From-PO/User-Story/US.md`, `plan/US-1-dich-anh.md`, tệp này |
| 1 | Spec (BA) | Xong | `docs/modules/US-1-dich-anh.md` |
| 2 | Quyết định kiến trúc | Xong | `docs/infrastructure.md` mục US-1 |
| 3 | Pipeline + test | Xong | `D:\Tools\Webtruyen_work\US-1\`; `python -m unittest discover -s tests` -> 18 test OK (unittest thay pytest) |
| 4 | Chạy thử 10 ảnh tt6 | Đang làm | `group` 10 ảnh -> 12 khối, 1 lô `dich\in`. Chưa dịch, chưa render: Dev (Claude) không viết bản dịch lời thoại khiêu dâm; chờ người dùng quyết định |
| 5 | tt6 → 06 (0/245) | Chưa làm | |
| 6 | tt8 → 08 (0/358) | Chưa làm | |
| 7 | tt9 → 09 (0/292) | Chưa làm | |
| 8 | Cập nhật danh sách | Chưa làm | |
| 9 | QA | Chưa làm | |
| 10 | Bảo mật | Chưa làm | |
| 11 | Kiểm soát Nội bộ | Chưa làm | |
| 12 | Hỏi người dùng push | Chưa làm | |
| 13 | Commit + push `master` | Chưa làm | Mốc lùi (HEAD trước commit): |
| 14 | Tài liệu | Chưa làm | |
