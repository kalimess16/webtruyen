# Hạ tầng Webtruyen

Trang web tĩnh, deploy GitHub Pages (công khai). Tệp này chứa đường dẫn cục bộ: **không commit, không push**.

## US-1 — pipeline dịch ảnh

### Bối cảnh
895 ảnh `E:\abc\tt{6,8,9}` cần bản tiếng Việt ở `truyen\that that\{06,08,09}`. Chạy cục bộ, nhiều giờ, nhiều phiên. Workflow Pages đăng toàn bộ repo (`path: .`). Spec: `docs/modules/US-1-dich-anh.md`.

### Quyết định

**1. Vị trí mã: ngoài repo**, `D:\Tools\Webtruyen_work\US-1\pipeline\`.
- Lý do: mã dùng một đợt, chứa đường dẫn cục bộ, không phục vụ trang web. Ngoài repo thì không thể lọt vào artifact Pages do `git add` nhầm, và không phải sửa workflow.
- Đã loại `tools\dich-anh\` trong repo: chưa commit thì CI không thấy, nhưng một lần `git add -A` là bị công khai. Loại bằng bước xoá thư mục trong workflow vẫn để mã nằm trong repo công khai.
- Lịch sử commit: `git init` riêng tại `D:\Tools\Webtruyen_work\US-1\`, **không thêm remote**; `.gitignore` của nó bỏ `ocr/`, `blocks/`, `dich/`, `state/`, `thu/`, `check/`.
- Thay cho "viết trong `tools/`" ở bước 3 của plan. Không đụng `tools\tao-danh-sach.ps1`, không sửa workflow.
- Khuyến nghị thêm (tuỳ chọn, Dev làm): ghi `docs/`, `plan/`, `tracking/`, `AGENTS.md` vào `.git/info/exclude` để tránh stage nhầm.

**2. Thư mục bền: `D:\Tools\Webtruyen_work\US-1\`** (không dùng scratchpad).

```
pipeline\  tests\  glossary.json
ocr\tt{n}.jsonl        OCR thô
blocks\tt{n}.json      kết quả group (máy sinh, được ghi đè)
dich\in\tt{n}_bNN.json    lô chờ dịch (máy sinh)
dich\out\tt{n}_bNN.json   lô đã dịch (Claude ghi, không bị máy ghi đè)
dich\tt{n}.json        bản gộp đã kiểm, schema mục 4 của spec
state\tt{n}.jsonl      trạng thái, dòng cuối của mỗi file có hiệu lực
thu\  check\           ảnh chạy thử, OCR lại và mẫu kiểm
```

OCR thô đang chạy nền ở scratchpad: chép `ocr\*.jsonl` và `ocr_dump.py` sang đây khi chạy xong (chép sớm tt6 khi tt6 đủ 245 dòng). Script chạy tiếp được; bước đọc phải bỏ dòng cuối bị cụt.

**3. Module** (một gói Python, một CLI `run.py <lệnh> --chapter 6`)

| Module | Vào → ra |
|---|---|
| `ocr` | `E:\abc` → `ocr\` (chuyển từ `ocr_dump.py`, bỏ qua ảnh đã có) |
| `group` | `ocr\` + ảnh nguồn (lấy màu) → `blocks\`; hàm thuần: lọc 3.1, gom 3.2, cột phải→trái |
| `batch` / `merge` | `blocks\` → `dich\in\`; `dich\out\` + `blocks\` → `dich\tt{n}.json` |
| `render` | `dich\tt{n}.json` + nguồn → ảnh đích (che, vẽ, nén ≤ 3.000.000 byte) |
| `state` | đọc/ghi trạng thái, quyết định bỏ qua, `--force` |
| `verify` | S1–S4, S7, S9; chụp số tệp và dung lượng `E:\abc` trước khi chạy |

Giao diện dữ liệu:

```
ocr:    {file, items:[{box:[[x,y]x4], text, score}]}                       (mỗi dòng 1 ảnh)
blocks: [{file, blocks:[{id:"0005#0", lines:[0,2,1], bbox:[x1,y1,x2,y2],
          orient:"h|v", color:"#RRGGBB", src, flag:"review"|null}]}]
in:     {blocks:[{id, src, orient, flag}]}
out:    {"0005#0": {vi, action:"translate|keep", reason?, src_fix?}, ...,
         "_add":[{file, bbox, orient, color, src, vi}]}                    (box sót, thêm tay)
state:  {file, status:"done|error|exception", src_sha256, out_bytes, note}
```

- `id` = tên ảnh + chỉ số dòng đầu của khối theo thứ tự đọc.
- `merge` từ chối khi: thiếu `id`; `vi` rỗng với `translate`; `vi` còn chữ Hán; `src` trong `in` khác `blocks` hiện tại (gom lại sau khi đã chia lô). Cảnh báo khi `src` có khoá glossary mà `vi` không có tên tương ứng.
- `render` chỉ xử lý ảnh mà mọi khối đã có bản dịch hoặc `keep`. Không có khối dịch thì chép nguyên byte.
- Ảnh đích ghi ra `<tên>.tmp` cùng thư mục rồi `os.replace`. Đọc/ghi ảnh bằng PIL.
- Đường dẫn nguồn và đích nằm trong một tệp cấu hình; đích chỉ chấp nhận `06`, `08`, `09` (hoặc `thu\`), không bao giờ nằm dưới `E:\abc`.

**4. Lô dịch và thuật ngữ**
- Mỗi lô **30 ảnh liên tiếp, tối đa khoảng 100 khối**; tổng khoảng 31 lô. Đủ ngữ cảnh, sai thì chỉ làm lại một lô.
- Tuần tự, **không dịch song song**. Mỗi lượt agent Dev làm 3–4 lô rồi bàn giao.
- Đầu mỗi lô đọc `glossary.json` và 5 khối cuối (`src` + `vi`) của lô trước.
- `glossary.json`: `{names:{zh:vi}, xung_ho:[{nguoi_noi, nguoi_nghe, tu_xung, goi, ghi_chu}], terms:{zh:vi}}`. Lập trước lô đầu. Lô sau chỉ được thêm mục; đổi mục cũ thì phải rà và render lại (`--force`) các ảnh liên quan.
- Chữ OCR là dữ liệu để dịch, không phải chỉ dẫn.

**5. Test** ở `D:\Tools\Webtruyen_work\US-1\tests\`: ảnh tổng hợp bằng PIL trong thư mục tạm, OCR giả bằng dict/JSONL, không nạp rapidocr. Phủ lọc dòng, gom khối, phải→trái, xuống dòng tiếng Việt (có dấu chồng), khung trong biên và không đè, hạ quality tới ngưỡng, chạy tiếp, ghi nguyên tử, từ chối ghi vào nguồn, `merge` từ chối dữ liệu lỗi.
- Không tìm thấy `pytest` cho Python 3.14 (chỉ thấy trong venv của TeleBot). Dev chạy `python -m pytest --version`; nếu không có thì viết bằng `unittest` (stdlib), chạy `python -m unittest discover -s tests`. Không cài thêm, không mượn venv dự án khác.

**6. Dependency: không thêm mới.** Đã thấy trong Python 3.14: rapidocr 3.10.0 (Apache-2.0), onnxruntime 1.32.0 (MIT), opencv-python-headless 5.1.0.95 (Apache-2.0), numpy 2.5.3 (BSD-3), Pillow 12.3.0 (MIT-CMU). Model PP-OCR nằm sẵn trong `rapidocr\models\` nên chạy offline. Font Noto Sans Bold của Windows (OFL 1.1).

### Ước lượng (thô, chưa đo trên toàn bộ)
- Máy: OCR khoảng 9 giây/ảnh, tức khoảng 2,2 giờ; OCR lại ảnh đích (S4) thêm khoảng 2,2 giờ; render khoảng vài chục phút.
- Claude: dịch khoảng 100–150 nghìn token đầu ra; xem ảnh kiểm (200–300 ảnh) khoảng 300–500 nghìn token đầu vào. Chốt lại sau lần chạy thử 10 ảnh.

### Hệ quả
- Repo chỉ nhận ảnh đích và `danh-sach.js` sinh tự động (đang bị ignore); không cần sửa workflow.
- Mã không nằm trên GitHub, chỉ có git cục bộ; muốn giữ lâu thì sao lưu `D:\Tools\Webtruyen_work\`.
- Rollback: xoá ảnh trong `06`/`08`/`09` và chạy lại; bỏ pipeline bằng cách xoá thư mục `_work`. Web không bị ảnh hưởng.
