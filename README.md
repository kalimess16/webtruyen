# 📚 Web Truyện

Web đọc truyện tranh cuộn dọc từ trên xuống, chạy hoàn toàn tĩnh (không cần server, không Firebase).
Mở bằng cách **bấm đúp `index.html`**, hoặc đưa lên **GitHub Pages**.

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

1. Chép thư mục truyện vào `truyen\`.
2. **Bấm đúp `cap-nhat-truyen.bat`**. File này quét thư mục và tạo `truyen\danh-sach.js`.
   Trình duyệt không tự liệt kê được thư mục, nên mỗi lần thêm, xoá hoặc đổi tên truyện/chương đều phải chạy lại.
3. Mở lại (F5) `index.html`.

## Đưa lên GitHub Pages

1. Chạy `cap-nhat-truyen.bat` trước, để có `truyen/danh-sach.js` mới nhất.
2. Tạo repo trên GitHub và đẩy toàn bộ thư mục lên (kể cả `truyen/` và file `.nojekyll`).
3. Vào repo → **Settings → Pages → Build and deployment**, chọn *Deploy from a branch*, nhánh `main`, thư mục `/ (root)`.

Giới hạn của GitHub: mỗi file tối đa 100 MB, cả trang Pages nên dưới 1 GB.
Ảnh PNG rất nặng, nên đổi sang JPG hoặc WebP nếu truyện nhiều.

## Mã nguồn

| File | Nội dung |
| --- | --- |
| `index.html` | Trang duy nhất, nạp `truyen/danh-sach.js` và các script |
| `js/utils.js` | Hàm chung, đọc danh sách truyện, lịch sử đọc |
| `js/views.js` | Trang chủ, trang truyện, trình đọc |
| `js/viewer.js` | Khung trình đọc cuộn dọc |
| `js/app.js` | Điều hướng `#/`, `#/truyen/{tên}`, `#/doc/{tên}/{chương}` |
| `tools/tao-danh-sach.ps1` | Script tạo danh sách (được `cap-nhat-truyen.bat` gọi) |
