US-1:
Dữ liệu nguồn E:\abc : gồm tt6,tt8,tt9
Dữ liều đầu ra tương ứng D:\Tools\Webtruyen\truyen\that that: gôm 06,08,09
Tôi muốn bạn thực hiện dịch thuật sang tiếng việt lần lượt các ảnh trong từng file và trả về các file tương ứng
+ Tham khỏa các kết quả trong D:\Tools\Webtruyen\truyen\that that\3A hoặc 07
+ Chạy lần lược từng thư mục xong thư mục nào thì qua thư mục đó
+ làm xong ảnh nào thì trả về ảnh đó ở đúng file tại nguồn ra
+ làm xong tự chạy file cap-nhat-truyen.bat
+ dỤNG LƯỢNG ẢNH LÀM RA KHÔNG QUÁ 3MB
** Ưu tiên dịch bằng codex
** FILE TƯƠNG ỨNG: TT6  = 06; TT8 = 08; TT9 = 09
** NẾU CÓ YÊU CẦU HỎI GÌ THÌ CỨ AUTO CHỌN RECOMENT

---

## US-1 (chuẩn hoá) — Dịch chữ trong ảnh truyện sang tiếng Việt

Mức: **AUS-3** (người dùng chỉ định; có push lên repo công khai và deploy GitHub Pages).

Là chủ trang Webtruyen, tôi muốn chữ tiếng Trung giản thể trong ảnh truyện được dịch sang tiếng Việt và xuất thành ảnh mới để đọc được truyện bằng tiếng Việt trên trang.

Bổ sung của người dùng trong chat: "khi chuyển sang file ảnh thì dung lượng ảnh tối đa không quá 3MB".

### Phạm vi
| Nguồn | Đích (`truyen\that that\`) | Số ảnh |
|---|---|---|
| `E:\abc\tt6` | `06` | 245 |
| `E:\abc\tt8` | `08` | 358 |
| `E:\abc\tt9` | `09` | 292 |

- Xử lý tuần tự 06 → 08 → 09; xong ảnh nào ghi ngay ảnh đó ra đích.
- Kiểu trình bày theo mẫu `3A` / `07`: chữ Việt trong khung tối bo góc, chữ gốc bị che hoặc làm mờ.
- Cập nhật danh sách bằng `tools\tao-danh-sach.ps1` (tương đương `cap-nhat-truyen.bat`), rồi push nhánh `master`.
- Ưu tiên Codex; hiện Codex tắt (`CODEX_TAT`) nên Claude làm.

### Ngoài phạm vi
- Sửa giao diện web, đăng nhập, workflow Pages.
- Sửa hoặc xoá ảnh nguồn, sửa các chương đã có (`05`, `07`, `3A`...).
- Gửi ảnh hoặc chữ ra dịch vụ OCR/dịch trực tuyến.
- Vẽ lại nền bị chữ che, chỉnh sửa nội dung tranh.

### Tiêu chí chấp nhận
1. `06`, `08`, `09` có đúng 245, 358, 292 ảnh (tổng 895/895); tên và phần mở rộng trùng khớp nguồn, không thiếu, không thừa.
2. 100% ảnh đích mở được, định dạng WebP, cùng kích thước pixel với ảnh nguồn.
3. Mỗi ảnh đích không quá 3 MB (kiểm bằng ngưỡng chặt 3.000.000 byte).
4. OCR lại toàn bộ ảnh đích: không còn chữ Trung đọc được ở các vùng đã nhận diện; ngoại lệ (nếu có) được liệt kê theo tên ảnh và lý do.
5. Chữ Việt có dấu đúng, không lỗi ô vuông, không tràn khỏi khung hoặc ảnh. Kiểm mắt tối thiểu 10% số ảnh mỗi chương, gồm cả ảnh nhiều chữ.
6. Ảnh không có chữ Trung vẫn có mặt ở đích.
7. Chạy lại sau khi bị ngắt thì tiếp tục từ ảnh chưa xong, không làm lại ảnh đã đạt.
8. Ảnh nguồn trong `E:\abc` không thay đổi (số tệp và tổng dung lượng trước/sau bằng nhau).
9. `truyen\danh-sach.js` (bản cục bộ) có chương `06`, `08`, `09` với đúng số ảnh. Tệp này không nằm trong git; GitHub Actions tự tạo lại khi push.
10. Chỉ push sau khi người dùng đồng ý rõ ràng trong chat; commit chỉ gồm các tệp người dùng đã duyệt.
11. Sau push: workflow Pages thành công và mở được chương 06, 08, 09 trên trang.

### Rủi ro
- **Bản quyền và nội dung người lớn:** tác phẩm có nguồn từ pixiv, đăng lên GitHub Pages công khai có thể vi phạm bản quyền và chính sách nội dung của GitHub (gỡ repo, khoá tài khoản). Người dùng quyết định ở bước push.
- Đăng nhập của trang chỉ chặn ở giao diện; ảnh vẫn mở được bằng đường dẫn (xem `README.md`).
- OCR có thể sót chữ dọc, chữ nghệ thuật, chữ tượng thanh; tiêu chí 4 không phát hiện được chữ OCR không nhận ra, nên cần kiểm mắt (tiêu chí 5).
- Dịch từng dòng rời dễ sai xưng hô, ngữ cảnh.
- GitHub Pages nên dưới 1 GB; cần đo dung lượng trang trước khi push.
- Đã đẩy lên repo công khai thì không chắc thu hồi được hết (lịch sử git, bản sao, cache).

### Vấn đề mở (hỏi người dùng ở bước push)
- Có đồng ý công khai 895 ảnh này không, hay chỉ giữ ở máy (khuyến nghị: chỉ giữ ở máy, do rủi ro trên)?
- Có commit mã pipeline, `docs/`, `plan/`, `tracking/`, `AGENTS.md` không? Khuyến nghị: không, vì workflow đăng toàn bộ repo (`path: .`) lên Pages.

Kế hoạch: `plan/US-1-dich-anh.md`. Tiến độ: `tracking/US-1.md`.
