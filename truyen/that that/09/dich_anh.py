# -*- coding: utf-8 -*-
"""
Dịch chữ Trung trên ảnh sang tiếng Việt rồi dàn chữ lại lên ảnh.

- Nhận chữ bằng RapidOCR (chạy offline)
- Dịch miễn phí: Google -> Google-2 -> MyMemory (nguồn nào bị chặn tự chuyển nguồn khác)
- Vẽ khung mờ bán trong suốt che chữ cũ, viết chữ Việt chạy ngang
- Khung mới không đè lên các khung chữ khác
- Lưu PNG cùng tên, dưới 3MB; xong ảnh nào lưu ảnh đó ngay

Cách dùng:  python dich_anh.py [--vao THU_MUC_ANH] [--ra THU_MUC_LUU] [--lam-lai] [ten_anh ...]
"""
import argparse
import os
import re
import sys
import time

from PIL import Image, ImageDraw, ImageFilter, ImageFont

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

THU_MUC_SCRIPT = os.path.dirname(os.path.abspath(__file__))
DUOI_ANH = (".webp", ".png", ".jpg", ".jpeg", ".bmp")
GIOI_HAN_BYTE = 3 * 1024 * 1024
FONT_DUONG_DAN = [
    os.path.join(THU_MUC_SCRIPT, "font.ttf"),          # đặt font riêng tên font.ttf cạnh script nếu muốn
    r"C:\Windows\Fonts\arialbd.ttf",
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arial.ttf",
]
CJK = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]")
NGHI_GIUA_ANH = 3.0  # giây, tránh bị Google chặn


def tim_font():
    for p in FONT_DUONG_DAN:
        if os.path.isfile(p):
            return p
    raise SystemExit("Không tìm thấy font hỗ trợ tiếng Việt.")


FONT_FILE = tim_font()
_font_cache = {}


def font(size):
    if size not in _font_cache:
        _font_cache[size] = ImageFont.truetype(FONT_FILE, size)
    return _font_cache[size]


# ---------------------------------------------------------------- OCR & gom dòng
class Dong:
    def __init__(self, box, text, score):
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        self.x1, self.y1, self.x2, self.y2 = min(xs), min(ys), max(xs), max(ys)
        self.text = text.strip()
        self.score = score
        w, h = self.x2 - self.x1, self.y2 - self.y1
        self.doc = h > 1.5 * w and len(self.text) >= 2  # chữ viết dọc

    @property
    def w(self):
        return self.x2 - self.x1

    @property
    def h(self):
        return self.y2 - self.y1


def cung_khung(a, b):
    if a.doc != b.doc:
        return False
    if not a.doc:
        ha, hb = a.h, b.h
        if max(ha, hb) > 1.7 * min(ha, hb):
            return False
        gap = max(a.y1, b.y1) - min(a.y2, b.y2)
        overlap = min(a.x2, b.x2) - max(a.x1, b.x1)
        return gap <= 0.8 * min(ha, hb) and overlap > 0
    wa, wb = a.w, b.w
    if max(wa, wb) > 1.7 * min(wa, wb):
        return False
    gap = max(a.x1, b.x1) - min(a.x2, b.x2)
    overlap = min(a.y2, b.y2) - max(a.y1, b.y1)
    return gap <= 0.8 * min(wa, wb) and overlap > 0


class Khung:
    def __init__(self, dongs):
        self.dongs = dongs
        self.doc = dongs[0].doc
        self.x1 = min(d.x1 for d in dongs)
        self.y1 = min(d.y1 for d in dongs)
        self.x2 = max(d.x2 for d in dongs)
        self.y2 = max(d.y2 for d in dongs)
        if self.doc:
            ds = sorted(dongs, key=lambda d: -d.x1)  # dọc: đọc từ phải sang trái
            self.co_dong = sum(d.w for d in dongs) / len(dongs)
        else:
            ds = sorted(dongs, key=lambda d: d.y1)
            self.co_dong = sum(d.h for d in dongs) / len(dongs)
        self.goc = "".join(d.text for d in ds)
        self.dich = ""


def gom_khung(dongs):
    n = len(dongs)
    cha = list(range(n))

    def tim(i):
        while cha[i] != i:
            cha[i] = cha[cha[i]]
            i = cha[i]
        return i

    for i in range(n):
        for j in range(i + 1, n):
            if cung_khung(dongs[i], dongs[j]):
                cha[tim(i)] = tim(j)
    nhom = {}
    for i in range(n):
        nhom.setdefault(tim(i), []).append(dongs[i])
    ks = [Khung(g) for g in nhom.values()]
    ks.sort(key=lambda k: (k.y1, k.x1))
    return ks


# ---------------------------------------------------------------- Dịch
# Các nguồn dịch miễn phí, dùng lần lượt: nguồn nào bị chặn thì tạm nghỉ và chuyển nguồn sau.
import json
import urllib.error
import urllib.parse
import urllib.request

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"


def _post(url, params, text):
    body = urllib.parse.urlencode({"q": text}).encode("utf-8")
    req = urllib.request.Request(url + "?" + urllib.parse.urlencode(params), data=body, headers={
        "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded;charset=utf-8"})
    with urllib.request.urlopen(req, timeout=8) as r:
        return json.loads(r.read().decode("utf-8"))


def google_gtx(text):
    data = _post("https://translate.googleapis.com/translate_a/single",
                 {"client": "gtx", "sl": "zh-CN", "tl": "vi", "dt": "t"}, text)
    return "".join(seg[0] for seg in data[0] if seg and seg[0])


def google_clients5(text):
    data = _post("https://clients5.google.com/translate_a/t",
                 {"client": "dict-chrome-ex", "sl": "zh-CN", "tl": "vi"}, text)
    x = data[0] if isinstance(data, list) else data
    return x[0] if isinstance(x, list) else x


def mymemory(text):
    # giới hạn ~500 ký tự/lượt, ~5000 ký tự/ngày -> dịch từng dòng
    ra = []
    for dong in text.split("\n"):
        if not dong.strip():
            ra.append("")
            continue
        url = "https://api.mymemory.translated.net/get?" + urllib.parse.urlencode(
            {"q": dong[:480], "langpair": "zh-CN|vi"})
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
            data = json.loads(r.read().decode("utf-8"))
        if data.get("quotaFinished") or data.get("responseStatus") != 200:
            raise RuntimeError("MyMemory hết lượt")
        ra.append(data["responseData"]["translatedText"])
    return "\n".join(ra)


NGUON = [("Google", google_gtx), ("Google-2", google_clients5), ("MyMemory", mymemory)]
_nghi_den = {}   # tên nguồn -> thời điểm được dùng lại
_thoi_gian_nghi = {}


def dich_mot(text):
    for vong in range(20):
        bay_gio = time.time()
        for ten, ham in NGUON:
            if _nghi_den.get(ten, 0) > bay_gio:
                continue
            try:
                t0 = time.time()
                kq = (ham(text) or "").strip()
                if time.time() - t0 > 5:  # trả lời chậm = sắp bị chặn -> tạm nghỉ nguồn này
                    nghi = min(max(120, _thoi_gian_nghi.get(ten, 0) * 2), 1800)
                    _thoi_gian_nghi[ten] = nghi
                    _nghi_den[ten] = time.time() + nghi
                    print(f"    ! {ten} trả lời chậm, nghỉ nguồn này {nghi}s", flush=True)
                else:
                    _thoi_gian_nghi[ten] = 0
                return kq
            except Exception as e:  # bị chặn / lỗi mạng -> tạm nghỉ nguồn này
                nghi = min(max(60, _thoi_gian_nghi.get(ten, 0) * 2), 1800)
                _thoi_gian_nghi[ten] = nghi
                _nghi_den[ten] = bay_gio + nghi
                print(f"    ! {ten} lỗi ({e.__class__.__name__}), nghỉ nguồn này {nghi}s, chuyển nguồn khác", flush=True)
        cho = max(5, min(_nghi_den.values()) - time.time())
        print(f"    ! Tất cả nguồn đang bị chặn, chờ {int(cho)}s...", flush=True)
        time.sleep(cho)
    raise RuntimeError("Không dịch được sau nhiều lần thử (tất cả nguồn đều bị chặn).")


def dich_khung(khungs):
    if not khungs:
        return
    goc = [k.goc.replace("\n", " ") for k in khungs]
    ket_qua = dich_mot("\n".join(goc)).split("\n") if len(goc) > 1 else [dich_mot(goc[0])]
    ket_qua = [r.strip() for r in ket_qua if r.strip()]
    if len(ket_qua) != len(goc):  # Google gộp/tách dòng -> dịch từng khung
        ket_qua = [dich_mot(g) for g in goc]
    for k, r in zip(khungs, ket_qua):
        k.dich = r


# ---------------------------------------------------------------- Dàn chữ
def ngat_dong(text, f, rong):
    dong, hien = [], ""
    for tu in text.split():
        thu = (hien + " " + tu).strip()
        if f.getlength(thu) <= rong or not hien:
            hien = thu
        else:
            dong.append(hien)
            hien = tu
    if hien:
        dong.append(hien)
    # từ quá dài so với khung -> ngắt cứng
    if any(f.getlength(d) > rong * 1.05 for d in dong):
        return None
    return dong


def giao(a, b, le=0):
    return not (a[2] + le <= b[0] or b[2] + le <= a[0] or a[3] + le <= b[1] or b[3] + le <= a[1])


def hop(a, b):
    return (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))


def tim_vi_tri(k, W, H, vat_can):
    """Chọn cỡ chữ và khung chữ nhật để chứa bản dịch, không đè lên khung khác."""
    pad = max(6, int(k.co_dong * 0.3))
    B = (max(0, k.x1 - pad), max(0, k.y1 - pad), min(W, k.x2 + pad), min(H, k.y2 + pad))
    bw, bh = B[2] - B[0], B[3] - B[1]
    cx, cy = (B[0] + B[2]) / 2, (B[1] + B[3]) / 2

    if k.doc:
        fs0 = int(min(k.co_dong * 0.55, 60))
        rong_ds = [int(W * t) for t in (0.3, 0.4, 0.5, 0.6)]
        dien_tich_max = bw * bh * 1.2
    else:
        fs0 = int(min(k.co_dong * 0.85, 60))
        rong_ds = [int(bw * t) for t in (1.0, 1.1, 1.25, 1.4)]
        dien_tich_max = bw * bh * 2.2
    fs0 = max(fs0, 14)

    tot_nhat = None
    for fs in range(fs0, 11, -1):
        f = font(fs)
        cao_dong = int(fs * 1.25)
        for rong in rong_ds:
            rong = min(rong, W - 8)
            dong = ngat_dong(k.dich, f, rong - 2 * pad)
            if not dong:
                continue
            rong_that = int(max(f.getlength(d) for d in dong)) + 2 * pad
            cao = cao_dong * len(dong) + 2 * pad
            if not k.doc:
                rong_that = max(rong_that, bw)
            x1 = int(cx - rong_that / 2)
            y1 = int(cy - cao / 2) if k.doc else B[1]
            x1 = max(2, min(x1, W - rong_that - 2))
            y1 = max(2, min(y1, H - cao - 2))
            R = (x1, y1, x1 + rong_that, y1 + cao)
            if R[2] > W or R[3] > H:
                continue
            if rong_that * cao > dien_tich_max and fs > 12:
                continue
            if any(giao(R, v, 4) for v in vat_can):
                continue
            return fs, dong, R, B
        tot_nhat = (fs, dong, None, B) if dong else tot_nhat
    # không tìm được chỗ trống: dùng chữ nhỏ nhất trong khung gốc
    f = font(12)
    dong = ngat_dong(k.dich, f, max(bw, 120) - 2 * pad) or [k.dich]
    cao = int(12 * 1.25) * len(dong) + 2 * pad
    R = (B[0], B[1], B[0] + max(bw, 120), B[1] + cao)
    return 12, dong, R, B


def ve_khung(img, k, fs, dong, R, B):
    r = max(8, fs // 2)
    B = tuple(int(v) for v in B)
    R = tuple(int(v) for v in R)
    if k.doc:
        # chữ dọc: xoá cột chữ gốc bằng lớp mờ nhẹ, khung chữ ngang đặt riêng
        lam_mo = [(B, 70), (R, 175)]
        vung = R
    else:
        vung = hop(R, B)  # luôn che phủ chữ gốc
        lam_mo = [(vung, 175)]
    for v, alpha in lam_mo:
        # 1) làm mờ nền trong khung để xoá chữ gốc
        crop = img.crop(v).filter(ImageFilter.GaussianBlur(max(10, fs)))
        mask = Image.new("L", crop.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, crop.size[0] - 1, crop.size[1] - 1), r, fill=255)
        img.paste(crop, v[:2], mask)
        # 2) lớp khung tối bán trong suốt
        lop = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lop)
        d.rounded_rectangle(v, r, fill=(15, 15, 20, alpha),
                            outline=(255, 255, 255, 60 if alpha > 100 else 0), width=1)
        img.alpha_composite(lop)
    # 3) chữ Việt chạy ngang, căn giữa
    d = ImageDraw.Draw(img)
    f = font(fs)
    cao_dong = int(fs * 1.25)
    tong = cao_dong * len(dong)
    y = (vung[1] + vung[3]) / 2 - tong / 2
    cx = (vung[0] + vung[2]) / 2
    vien = max(1, fs // 14)
    for t in dong:
        w = f.getlength(t)
        d.text((cx - w / 2, y), t, font=f, fill=(255, 255, 255, 255),
               stroke_width=vien, stroke_fill=(0, 0, 0, 255))
        y += cao_dong
    return vung


# ---------------------------------------------------------------- Lưu PNG < 3MB
def luu_png(img, duong_dan):
    rgb = img.convert("RGB")
    tmp = duong_dan + ".tmp"
    rgb.save(tmp, "PNG", optimize=True)
    if os.path.getsize(tmp) > GIOI_HAN_BYTE:
        rgb.quantize(colors=256, method=Image.Quantize.MEDIANCUT).save(tmp, "PNG", optimize=True)
    scale = 0.9
    while os.path.getsize(tmp) > GIOI_HAN_BYTE and scale > 0.3:
        nho = rgb.resize((int(rgb.width * scale), int(rgb.height * scale)), Image.LANCZOS)
        nho.quantize(colors=256, method=Image.Quantize.MEDIANCUT).save(tmp, "PNG", optimize=True)
        scale -= 0.1
    os.replace(tmp, duong_dan)
    return os.path.getsize(duong_dan)


# ---------------------------------------------------------------- Xử lý 1 ảnh
def xu_ly(ocr, vao, ra, log):
    img = Image.open(vao).convert("RGBA")
    W, H = img.size
    kq, _ = ocr(vao)
    dongs = [Dong(b, t, s) for b, t, s in (kq or []) if s >= 0.5 and CJK.search(t)]
    khungs = gom_khung(dongs)
    dich_khung(khungs)

    vat_can = [(k.x1, k.y1, k.x2, k.y2) for k in khungs]
    for i, k in enumerate(khungs):
        if not k.dich:
            continue
        khac = vat_can[:i] + vat_can[i + 1:]
        fs, dong, R, B = tim_vi_tri(k, W, H, khac)
        vung = ve_khung(img, k, fs, dong, R, B)
        vat_can[i] = vung  # khung đã vẽ cũng là vật cản cho khung sau

    size = luu_png(img, ra)
    with open(log, "a", encoding="utf-8") as fl:
        fl.write(f"===== {os.path.basename(vao)} =====\n")
        for k in khungs:
            fl.write(f"[ZH] {k.goc}\n[VI] {k.dich}\n")
        fl.write("\n")
    return len(khungs), size


def main():
    ap = argparse.ArgumentParser(description="Dịch chữ Trung trên ảnh sang tiếng Việt.")
    ap.add_argument("--vao", default=r"E:\abc\tt8", help="Thư mục ảnh gốc")
    ap.add_argument("--ra", default=r"E:\abc\08", help="Thư mục lưu ảnh PNG đã dịch")
    ap.add_argument("--lam-lai", action="store_true", help="Làm lại cả ảnh đã có kết quả")
    ap.add_argument("anh", nargs="*", help="Chỉ xử lý các ảnh này (tên file)")
    a = ap.parse_args()

    os.makedirs(a.ra, exist_ok=True)
    if a.anh:
        ds = [x if os.path.isabs(x) else os.path.join(a.vao, x) for x in a.anh]
    else:
        ds = sorted(os.path.join(a.vao, f) for f in os.listdir(a.vao) if f.lower().endswith(DUOI_ANH))
    log = os.path.join(a.ra, "ban_dich.txt")

    print("Đang nạp mô hình nhận chữ...", flush=True)
    from rapidocr_onnxruntime import RapidOCR
    ocr = RapidOCR()

    tong = len(ds)
    for i, vao in enumerate(ds, 1):
        ten = os.path.splitext(os.path.basename(vao))[0] + ".png"
        ra = os.path.join(a.ra, ten)
        if os.path.exists(ra) and not a.lam_lai:
            print(f"[{i}/{tong}] {ten}: đã có, bỏ qua", flush=True)
            continue
        t0 = time.time()
        try:
            n, size = xu_ly(ocr, vao, ra, log)
            print(f"[{i}/{tong}] {ten}: {n} khung chữ, {size / 1048576:.2f}MB, {time.time() - t0:.1f}s", flush=True)
        except KeyboardInterrupt:
            print("Đã dừng. Chạy lại sẽ làm tiếp từ ảnh dang dở.")
            return
        except Exception as e:
            print(f"[{i}/{tong}] {ten}: LỖI - {e}", flush=True)
        time.sleep(NGHI_GIUA_ANH)
    print("Xong.")


if __name__ == "__main__":
    main()
