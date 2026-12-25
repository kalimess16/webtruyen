// Các hàm dùng chung

const $ = (sel, root = document) => root.querySelector(sel);
const enc = encodeURIComponent;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

/** Bỏ dấu tiếng Việt + chữ thường, dùng để tìm kiếm */
function plain(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().trim();
}

/** Sắp xếp tự nhiên: "2.jpg" đứng trước "10.jpg" */
function naturalCompare(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

/** "05" -> "Chương 5", "Quyen 1/Chap 2" -> "Quyen 1 / Chap 2" */
function prettyChapterTitle(name) {
  const t = String(name).trim();
  if (!t) return 'Toàn tập';
  if (/^\d+(\.\d+)?$/.test(t)) return `Chương ${Number(t)}`;
  return t.split('/').join(' / ');
}

/** Đường dẫn ảnh trong thư mục truyen/ (mã hoá từng phần để tên có dấu, dấu cách, # vẫn chạy) */
function imagePath(...parts) {
  return ['truyen', ...parts.join('/').split('/').filter(Boolean)].map(enc).join('/');
}

/* ---------- Dữ liệu truyện (từ truyen/danh-sach.js) ---------- */
let _library = null;

function getLibrary() {
  if (_library) return _library;
  const raw = Array.isArray(window.DANH_SACH_TRUYEN) ? window.DANH_SACH_TRUYEN : [];
  _library = raw.map(c => {
    const chapters = (c.chapters || [])
      .map(ch => ({
        id: ch.dir || 'toan-tap',
        title: prettyChapterTitle(ch.dir),
        images: [...ch.images].sort(naturalCompare).map(f => imagePath(c.name, ch.dir, f))
      }))
      .sort((a, b) => naturalCompare(a.id, b.id));
    return {
      id: c.name,
      title: c.name,
      time: c.time || 0,
      cover: c.cover ? imagePath(c.name, c.cover) : (chapters[0]?.images[0] || ''),
      chapters
    };
  }).filter(c => c.chapters.length);
  return _library;
}

function findComic(id) {
  return getLibrary().find(c => c.id === id) || null;
}

/* ---------- Lịch sử đọc (lưu trong trình duyệt) ---------- */
const HISTORY_KEY = 'webtruyen_history';

function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || {}; } catch { return {}; }
}

/** Ghi đè lịch sử của một truyện bằng update(lịch sử cũ) */
function writeHistory(comicId, update) {
  try {
    const h = getHistory();
    h[comicId] = update(h[comicId]);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
  } catch { /* trình duyệt chặn localStorage */ }
}

/** data = { chapterId, chapterTitle, page, index } */
function saveHistory(comicId, data) {
  writeHistory(comicId, prev => mergeHistory(prev, data, Date.now()));
}

function formatDate(ms) {
  return ms ? new Date(ms).toLocaleDateString('vi-VN') : '';
}

/* ---------- Đường dẫn trong trang (hash) ---------- */
const links = {
  home: () => '#/',
  comic: id => `#/truyen/${enc(id)}`,
  read: (id, chId, page) => `#/doc/${enc(id)}/${enc(chId)}${page ? '/' + page : ''}`
};
