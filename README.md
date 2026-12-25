# 📚 Web Truyện

Web đọc truyện tranh cuộn dọc từ trên xuống, chạy hoàn toàn tĩnh (không cần server, không Firebase).
Mở bằng cách **bấm đúp `index.html`**, hoặc đưa lên **GitHub Pages**.

## Đăng nhập

Phải đăng nhập mới xem được truyện. Tài khoản đặt trong `js/auth.js` (mặc định `nvhuy` / `@123`).
Tick *Ghi nhớ đăng nhập* để không phải nhập lại sau khi tắt trình duyệt; nút *Đăng xuất* ở thanh trên cùng.

> Web tĩnh không có server, nên đăng nhập chỉ chặn ở giao diện: ai mở mã nguồn vẫn đọc được tài khoản,
> và ảnh trong `truyen/` vẫn mở được nếu biết đường dẫn. Không dùng cho nội dung cần bảo mật thật.

## Cách đọc

- Mỗi chương chia thành nhiều **trang**, mỗi trang 60 ảnh. Chọn trang ở thanh trên hoặc cuối trang;
  cuối trang bấm *Trang sau ›*, hết trang cuối thì thành *Chương sau ›*.
- Phím **←/→**: trang trước / trang sau, hết trang thì sang chương trước / chương sau.
  Hai nút ‹ › cạnh ô chọn chương luôn đổi chương.
- **Thanh kéo nhanh** ở mép phải: kéo hoặc chạm để nhảy tới ảnh bất kỳ trong trang đang xem.
- **Lịch sử đọc** lưu trong trình duyệt: mở lại chương (nút *Đọc tiếp*, danh sách chương) sẽ tự tới đúng trang
  và ảnh đang xem dở. *Đọc từ đầu* thì bắt đầu lại từ ảnh đầu tiên.

## Cấu trúc thư mục truyện

```
truyen/
  Ten truyen/            <- tên truyện (hiện trên trang chủ)
    cover.jpg            <- (tuỳ chọn) ảnh bìa; không có thì lấy ảnh đầu tiên
    Chuong 1/            <- mỗi thư mục con là 1 chương
      001.jpg
      002.jpg
    Chuong 2/
      ...
```

- Ảnh được sắp theo tên tự nhiên (`2.jpg` trước `10.jpg`); chương cũng vậy.
- Thư mục chương tên là số (`05`) sẽ hiện thành “Chương 5”.
- Nếu thư mục truyện không có thư mục con mà chỉ có ảnh, cả truyện là 1 chương.
- Định dạng ảnh: jpg, png, webp, gif, avif, bmp.

## Thêm / sửa truyện

Chỉ cần chép thư mục truyện (hoặc chương mới) vào `truyen\` rồi commit + push lên GitHub:

```
git add truyen
git commit -m "Them truyen"
git push
```

GitHub Actions (`.github/workflows/pages.yml`) sẽ tự quét `truyen/`, tạo `truyen/danh-sach.js` và đưa trang lên GitHub Pages.
Sau khoảng 1–2 phút là thấy truyện mới, không cần sửa code hay chạy gì thêm. Xem tiến trình ở tab **Actions** của repo.

`truyen/danh-sach.js` không nằm trong git (`.gitignore`); trên máy, file này chỉ dùng để xem thử:
muốn xem bằng cách bấm đúp `index.html` thì **bấm đúp `cap-nhat-truyen.bat`** trước (trình duyệt không tự liệt kê được thư mục).

## Đưa lên GitHub Pages (làm 1 lần)

1. Đẩy toàn bộ thư mục lên repo GitHub (kể cả `truyen/` và `.github/`).
2. Vào repo → **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Vào tab **Actions** → *Deploy GitHub Pages* → **Run workflow** (hoặc push một commit bất kỳ).

Giới hạn của GitHub: mỗi file tối đa 100 MB, cả trang Pages nên dưới 1 GB.
Ảnh PNG rất nặng, nên đổi sang JPG hoặc WebP nếu truyện nhiều.

## Mã nguồn

| File | Nội dung |
| --- | --- |
| `index.html` | Trang duy nhất, nạp `truyen/danh-sach.js` và các script |
| `js/paging.js` | Hàm thuần: phân trang, đọc địa chỉ, lịch sử (test: `node tools/test-paging.js`) |
| `js/utils.js` | Hàm chung, đọc danh sách truyện, lịch sử đọc |
| `js/auth.js` | Tài khoản đăng nhập (`AUTH.user`, `AUTH.pass`) và trạng thái đăng nhập |
| `js/views.js` | Trang chủ, trang truyện, trình đọc |
| `js/viewer.js` | Khung trình đọc cuộn dọc |
| `js/app.js` | Điều hướng `#/`, `#/truyen/{tên}`, `#/doc/{tên}/{chương}/{trang}` |
| `tools/tao-danh-sach.ps1` | Script tạo danh sách (được `cap-nhat-truyen.bat` và GitHub Actions gọi) |
| `.github/workflows/pages.yml` | Tự tạo danh sách và deploy lên GitHub Pages mỗi lần push |
