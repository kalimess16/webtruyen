// Các hàm thuần cho phân trang, địa chỉ và lịch sử đọc (không đụng DOM, test được bằng node)

const PAGE_SIZE = 60; // số ảnh trong một trang

function pageCount(total) {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

/** Đưa số trang (bắt đầu từ 1) về khoảng hợp lệ */
function clampPage(page, total) {
  const n = Math.floor(Number(page)) || 1;
  return Math.min(Math.max(n, 1), pageCount(total));
}

/** Trang chứa ảnh có chỉ số index (ảnh đầu tiên của chương là 0) */
function pageOfIndex(index) {
  return Math.floor(index / PAGE_SIZE) + 1;
}

/** Khoảng ảnh [start, end) của một trang */
function pageRange(page, total) {
  const start = (clampPage(page, total) - 1) * PAGE_SIZE;
  return { start, end: Math.min(start + PAGE_SIZE, total) };
}

/** "#/doc/{id}/{ch}/{trang}" → { route, id, chapterId, page }; page = null nếu thiếu hoặc sai */
function parseHash(hash) {
  const [route = '', id, chapterId, p] = String(hash).replace(/^#\/?/, '').split('/').map(s => {
    try { return decodeURIComponent(s); } catch { return s; }
  });
  return { route, id, chapterId, page: /^[1-9]\d*$/.test(p || '') ? Number(p) : null };
}

/** Vị trí đã lưu của một chương: { page, index } hoặc null (lịch sử cũ không có) */
function savedPosition(entry, chapterId) {
  const pos = entry?.chapters?.[chapterId] ?? (entry?.chapterId === chapterId ? entry : null);
  return Number.isInteger(pos?.index) && pos.index >= 0 ? { page: pos.page, index: pos.index } : null;
}

/**
 * Chọn trang cần mở và ảnh cần cuộn tới (index = null: đầu trang).
 * Địa chỉ không có số trang → theo lịch sử. Có số trang → chỉ khôi phục ảnh nếu nó nằm trong trang đó (F5).
 */
function resolvePosition({ page, saved, total }) {
  const index = saved && total ? Math.min(saved.index, total - 1) : null;
  if (page == null) {
    return index == null ? { page: 1, index: null } : { page: pageOfIndex(index), index };
  }
  const p = clampPage(page, total);
  return { page: p, index: index != null && pageOfIndex(index) === p ? index : null };
}

/** Gộp vị trí mới vào lịch sử của một truyện, giữ vị trí các chương khác */
function mergeHistory(prev, { chapterId, chapterTitle, page, index }, time) {
  return {
    chapterId, chapterTitle, page, index, time,
    chapters: { ...prev?.chapters, [chapterId]: { page, index } }
  };
}

/** Bỏ vị trí đã lưu của một chương (dùng cho "Đọc từ đầu") */
function forgetPosition(entry, chapterId) {
  const next = { ...entry, chapters: { ...entry?.chapters } };
  delete next.chapters[chapterId];
  if (next.chapterId === chapterId) { delete next.page; delete next.index; }
  return next;
}

if (typeof module !== 'undefined') {
  module.exports = {
    PAGE_SIZE, pageCount, clampPage, pageOfIndex, pageRange, parseHash,
    savedPosition, resolvePosition, mergeHistory, forgetPosition
  };
}
