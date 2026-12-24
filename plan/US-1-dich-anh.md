# Plan US-1 — Dịch chữ trong ảnh truyện (AUS-3)

Yêu cầu và tiêu chí chấp nhận (TC): `docs/From-PO/User-Story/US.md`.

## Nguyên tắc
- Chạy cục bộ: OCR bằng rapidocr, vẽ bằng cv2/PIL, font NotoSans-Bold. Không gọi mạng, không tải model.
- Không ghi vào `E:\abc`. Chỉ ghi `06`, `08`, `09`; tệp trung gian (JSON OCR, bản dịch) để ở scratchpad hoặc `$env:TEMP`, ngoài cây repo. Vì chạy nhiều giờ/nhiều phiên, kiến trúc chọn một thư mục bền ngoài repo để không mất khi dọn tạm.
- Dừng và báo người dùng nếu gặp ảnh tình dục hoá nhân vật có vẻ là trẻ vị thành niên. (Tiền đề "nhân vật đều trưởng thành" do Ban Giám đốc nêu, Phòng Kế hoạch chưa xem ảnh.)

## Các bước

| # | Bước | Phòng | Kiểm chứng |
|---|---|---|---|
| 1 | Spec: quy tắc che/vẽ chữ theo mẫu `3A`/`07`, xưng hô, tượng thanh, watermark/chữ ký, ảnh không chữ, ép ≤3 MB | BA | Spec trong `docs/modules/`, phủ TC 1–8 |
| 2 | Kiến trúc: **ai dịch** (Claude dịch theo lô JSON từ OCR; không dùng API dịch ngoài), cỡ lô, lưu trạng thái để chạy tiếp, ước lượng usage và thời gian | Kiến trúc | Quyết định ghi văn bản, có ước lượng |
| 3 | Dev viết pipeline OCR → dịch → vẽ lại trong `tools/`, TDD bằng pytest (tên tệp, ≤3 MB, giữ kích thước, xuống dòng, chạy tiếp, không ghi vào nguồn) | Dev | `python -m pytest` xanh |
| 4 | Chạy thử 10 ảnh đầu tt6, ghi ra thư mục thử ngoài repo | Dev | Xem cả 10 ảnh, so với mẫu; đo thời gian/ảnh. Đạt mới sang bước 5 (tự chọn phương án khuyến nghị) |
| 5 | Chạy thật tt6 → `06` | Dev | 245/245, ≤3 MB, OCR lại, kiểm mắt ≥10% |
| 6 | Chạy thật tt8 → `08` | Dev | 358/358, kiểm như bước 5 |
| 7 | Chạy thật tt9 → `09` | Dev | 292/292, kiểm như bước 5 |
| 8 | Chạy `tools\tao-danh-sach.ps1` | Dev | `danh-sach.js` có 06/08/09 đúng số ảnh |
| 9 | Kiểm thử (song song bước 10) | QA | Tự chạy lại pytest và kiểm TC 1–9 |
| 10 | Bảo mật: không gọi mạng, không lộ secret/đường dẫn cá nhân, rà `git status`, chữ dịch và tên tệp không gây chèn mã trên trang | Bảo mật | Không còn lỗi Cao/Nghiêm trọng |
| 11 | Kiểm soát Nội bộ duyệt US, spec, plan, tracking, bằng chứng | Kiểm soát Nội bộ | Kết luận đạt |
| 12 | Hỏi người dùng push: nêu rủi ro bản quyền và nội dung người lớn, số tệp, dung lượng, danh sách tệp sẽ commit | Ban Giám đốc | Có câu đồng ý trong chat |
| 13 | Commit và push `master` (chỉ khi bước 12 đồng ý) | DevOps | Trước push: `git log origin/master..HEAD` chỉ có commit dự kiến, trang dưới 1 GB. Sau push: Actions xanh, mở được 3 chương |
| 14 | Tài liệu: cách chạy lại pipeline, danh sách ảnh ngoại lệ | Tài liệu (Claude khi Codex tắt) | Có tài liệu, cập nhật tracking |

Sau mỗi bước cập nhật `tracking/US-1.md`.

## Rollback

| Tình huống | Cách lùi |
|---|---|
| Ảnh lỗi, chưa commit | Chạy lại riêng ảnh đó; hoặc xoá tệp trong `06`/`08`/`09` (ban đầu rỗng) rồi tạo lại `danh-sach.js`. Nguồn còn nguyên |
| Pipeline lỗi | Xoá/sửa tệp mới trong `tools/`; không đụng `tao-danh-sach.ps1` |
| Đã commit, chưa push | `git reset --soft HEAD~1` (chỉ khi commit cuối đúng là của US-1), bỏ stage tệp không muốn đăng |
| Đã push | `git revert <hash>` rồi push (người dùng đồng ý) để Pages deploy lại không còn ảnh |
| Cần gỡ hẳn (bản quyền, khiếu nại) | Tắt Pages hoặc chuyển repo sang private; viết lại lịch sử và force push chỉ khi người dùng xác nhận. Bản sao/cache bên ngoài có thể vẫn còn |

Trước bước 13 ghi hash `HEAD` vào tracking làm mốc lùi.
