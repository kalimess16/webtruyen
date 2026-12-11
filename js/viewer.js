// Khung trình đọc cuộn dọc

const WIDTH_KEY = 'webtruyen_width';

/** HTML khung trình đọc */
function readerShell({ back, left = '' }) {
  return `
    <header class="reader-bar" id="bar">
      <a href="${back}" class="icon-btn" title="Quay lại">←</a>
      ${left}
      <div class="reader-title" id="readerTitle"></div>
      <div class="reader-nav">
        <button class="btn btn-ghost" id="prevBtn" title="Chương trước (←)" disabled>‹</button>
        <select id="chapterSelect" class="chapter-select"></select>
        <button class="btn btn-ghost" id="nextBtn" title="Chương sau (→)" disabled>›</button>
        <select id="widthSelect" class="width-select" title="Độ rộng trang">
          <option value="600">600px</option>
          <option value="800">800px</option>
          <option value="1000">1000px</option>
          <option value="1200">1200px</option>
          <option value="full">Toàn màn hình</option>
        </select>
      </div>
    </header>
    <div class="progress"><div id="progress"></div></div>
    <div id="readerStatus" class="status center"></div>
    <main id="pages" class="pages"></main>
    <div id="chapterEnd" class="chapter-end hidden">
      <div class="muted">Hết chương</div>
      <div class="actions center">
        <button class="btn btn-ghost" id="prevBtn2">‹ Chương trước</button>
        <button class="btn" id="nextBtn2">Chương sau ›</button>
      </div>
    </div>
    <button id="toTop" class="to-top" title="Lên đầu trang">↑</button>`;
}

/** Hiển thị ảnh liền nhau từ trên xuống. fallbacks[i] = link dự phòng nếu link chính lỗi */
function renderPages(container, urls, fallbacks = []) {
  container.innerHTML = '';
  const frag = document.createDocumentFragment();
  urls.forEach((url, i) => {
    const img = new Image();
    img.className = 'page loading';
    img.alt = `Trang ${i + 1}`;
    img.decoding = 'async';
    img.loading = i < 3 ? 'eager' : 'lazy'; // phải đặt trước src
    img.onload = () => img.classList.remove('loading', 'error');
    img.onerror = () => {
      if (fallbacks[i] && img.dataset.fb !== '1') { img.dataset.fb = '1'; img.src = fallbacks[i]; return; }
      img.classList.remove('loading');
      img.classList.add('error');
      img.title = 'Lỗi tải ảnh – bấm để thử lại';
    };
    img.addEventListener('click', e => {
      if (!img.classList.contains('error')) return;
      e.stopPropagation();
      img.classList.replace('error', 'loading');
      img.src = url.startsWith('blob:') ? url : url + (url.includes('?') ? '&' : '?') + 'retry=' + Date.now();
    });
    img.src = url;
    frag.appendChild(img);
  });
  container.appendChild(frag);
  window.scrollTo(0, 0);
}

/**
 * Gắn các điều khiển của trình đọc: thanh trên tự ẩn, thanh tiến độ, nút lên đầu,
 * độ rộng trang, phím ← →. Tự gỡ khi rời trang (signal).
 */
function setupReader({ signal, prev, next }) {
  const bar = $('#bar'), progress = $('#progress'), toTop = $('#toTop'), pages = $('#pages');
  let lastY = window.scrollY;

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    if (y > lastY + 8 && y > 80) bar.classList.add('hide');
    else if (y < lastY - 8) bar.classList.remove('hide');
    toTop.classList.toggle('show', y > window.innerHeight);
    lastY = y;
  }, { passive: true, signal });

  // Chạm vào trang để hiện/ẩn thanh điều khiển (tiện cho điện thoại)
  pages.addEventListener('click', () => bar.classList.toggle('hide'));
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  const widthSelect = $('#widthSelect');
  const applyWidth = v => document.documentElement.style.setProperty('--page-width', v === 'full' ? '100%' : v + 'px');
  try { widthSelect.value = localStorage.getItem(WIDTH_KEY) || '800'; } catch { widthSelect.value = '800'; }
  applyWidth(widthSelect.value);
  widthSelect.addEventListener('change', () => {
    try { localStorage.setItem(WIDTH_KEY, widthSelect.value); } catch {}
    applyWidth(widthSelect.value);
  });

  document.addEventListener('keydown', e => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'ArrowRight') next();
  }, { signal });

  $('#prevBtn').addEventListener('click', prev);
  $('#prevBtn2').addEventListener('click', prev);
  $('#nextBtn').addEventListener('click', next);
  $('#nextBtn2').addEventListener('click', next);
}

/** Cập nhật trạng thái nút trước/sau */
function updateReaderNav(index, total, lastText) {
  const hasPrev = index > 0, hasNext = index < total - 1;
  $('#prevBtn').disabled = $('#prevBtn2').disabled = !hasPrev;
  $('#nextBtn').disabled = $('#nextBtn2').disabled = !hasNext;
  $('#nextBtn2').textContent = hasNext ? 'Chương sau ›' : lastText;
}
