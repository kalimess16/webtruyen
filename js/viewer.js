// Khung trình đọc cuộn dọc

const WIDTH_KEY = 'webtruyen_width';

/** Thanh chọn trang trong chương (dùng ở thanh trên và cuối trang) */
function pagerHtml() {
  return `
    <div class="pager hidden">
      <button class="btn btn-ghost page-prev" title="Trang trước">‹</button>
      <select class="page-select" title="Nhảy tới trang"></select>
      <button class="btn btn-ghost page-next" title="Trang sau">›</button>
    </div>`;
}

/** HTML khung trình đọc */
function readerShell({ back, left = '' }) {
  return `
    <header class="reader-bar" id="bar">
      <a href="${back}" class="icon-btn" title="Quay lại">←</a>
      ${left}
      <div class="reader-title" id="readerTitle"></div>
      <div class="reader-nav">
        <button class="btn btn-ghost" id="prevBtn" title="Chương trước" disabled>‹</button>
        <select id="chapterSelect" class="chapter-select"></select>
        <button class="btn btn-ghost" id="nextBtn" title="Chương sau" disabled>›</button>
        <select id="widthSelect" class="width-select" title="Độ rộng trang">
          <option value="600">600px</option>
          <option value="800">800px</option>
          <option value="1000">1000px</option>
          <option value="1200">1200px</option>
          <option value="full">Toàn màn hình</option>
        </select>
      </div>
      ${pagerHtml()}
    </header>
    <div class="progress"><div id="progress"></div></div>
    <div id="readerStatus" class="status center"></div>
    <main id="pages" class="pages"></main>
    <div id="chapterEnd" class="chapter-end hidden">
      <div class="muted" id="endLabel">Hết chương</div>
      ${pagerHtml()}
      <div class="actions center">
        <button class="btn btn-ghost" id="prevBtn2">‹ Chương trước</button>
        <button class="btn" id="nextBtn2">Chương sau ›</button>
      </div>
    </div>
    <div id="scrubber" class="scrubber hidden" title="Kéo để nhảy nhanh">
      <div class="scrubber-track"><div id="scrubThumb" class="scrubber-thumb"></div></div>
      <div id="scrubLabel" class="scrubber-label"></div>
    </div>
    <button id="toTop" class="to-top" title="Lên đầu trang">↑</button>`;
}

/**
 * Hiển thị ảnh liền nhau từ trên xuống.
 * offset = số ảnh của các trang trước; eagerAt = ảnh cần tải ngay (vị trí sắp cuộn tới);
 * fallbacks[i] = link dự phòng nếu link chính lỗi
 */
function renderPages(container, urls, { offset = 0, eagerAt = 0, fallbacks = [] } = {}) {
  container.innerHTML = '';
  const frag = document.createDocumentFragment();
  urls.forEach((url, i) => {
    const img = new Image();
    img.className = 'page loading';
    img.alt = `Ảnh ${offset + i + 1}`;
    img.decoding = 'async';
    img.loading = i < 3 || i === eagerAt ? 'eager' : 'lazy'; // phải đặt trước src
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
 * độ rộng trang, chuyển chương/trang, phím ← →. Tự gỡ khi rời trang (signal).
 * prev/next = đổi chương; prevStep/nextStep = đổi trang, hết trang thì đổi chương; goPage(n) = nhảy trang
 */
function setupReader({ signal, prev, next, prevStep, nextStep, goPage }) {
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
    if (e.altKey || e.ctrlKey || e.metaKey) return; // giữ Alt+← của trình duyệt
    if (e.key === 'ArrowLeft') prevStep();
    if (e.key === 'ArrowRight') nextStep();
  }, { signal });

  $('#prevBtn').addEventListener('click', prev);
  $('#prevBtn2').addEventListener('click', prevStep);
  $('#nextBtn').addEventListener('click', next);
  $('#nextBtn2').addEventListener('click', nextStep);

  document.querySelectorAll('.page-prev').forEach(b => b.addEventListener('click', prevStep));
  document.querySelectorAll('.page-next').forEach(b => b.addEventListener('click', nextStep));
  document.querySelectorAll('.page-select').forEach(s => s.addEventListener('change', () => {
    s.blur(); // để phím ← → dùng được ngay
    goPage(Number(s.value));
  }));
}

/** Cập nhật nút chuyển chương/trang và thanh chọn trang */
function updateReaderNav({ index, total, page, pages }) {
  const hasPrev = index > 0, hasNext = index < total - 1;
  const morePrev = page > 1, moreNext = page < pages;
  $('#prevBtn').disabled = !hasPrev;
  $('#nextBtn').disabled = !hasNext;
  $('#prevBtn2').disabled = !morePrev && !hasPrev;
  $('#nextBtn2').disabled = !moreNext && !hasNext;
  $('#prevBtn2').textContent = morePrev ? '‹ Trang trước' : '‹ Chương trước';
  $('#nextBtn2').textContent = moreNext ? 'Trang sau ›' : hasNext ? 'Chương sau ›' : 'Đã là chương cuối';
  $('#endLabel').textContent = moreNext ? `Hết trang ${page}/${pages}` : 'Hết chương';

  const options = Array.from({ length: pages }, (_, i) => `<option value="${i + 1}">Trang ${i + 1}/${pages}</option>`).join('');
  document.querySelectorAll('.pager').forEach(el => el.classList.toggle('hidden', pages < 2));
  document.querySelectorAll('.page-select').forEach(s => { s.innerHTML = options; s.value = page; });
  document.querySelectorAll('.page-prev').forEach(b => { b.disabled = !morePrev; });
  document.querySelectorAll('.page-next').forEach(b => { b.disabled = !moreNext; });
}

/** Chỉ số (trong trang hiện tại) của ảnh đầu tiên đang nằm trong khung nhìn */
function firstVisibleImage(container) {
  const imgs = container.children;
  for (let i = 0; i < imgs.length; i++) {
    if (imgs[i].getBoundingClientRect().bottom > 40) return i; // bỏ qua ảnh chỉ còn ló vài px
  }
  return Math.max(imgs.length - 1, 0);
}

/**
 * Cuộn tới một ảnh và giữ đúng chỗ khi các ảnh phía trên tải xong làm đổi chiều cao.
 * Thôi giữ ngay khi người đọc tự thao tác (hoặc sau vài giây).
 */
function createAnchor(container, signal) {
  let target = null, timer = 0;

  const align = () => {
    const img = target == null ? null : container.children[target];
    if (!img) return;
    window.scrollTo(0, target ? img.getBoundingClientRect().top + window.scrollY : 0);
  };
  const release = e => {
    // chạm vào thanh kéo nhanh không tính: touchstart tới sau pointerdown, sẽ huỷ mất mốc vừa đặt
    if (e?.target?.closest?.('#scrubber')) return;
    target = null;
    clearTimeout(timer);
  };

  // sự kiện load/error của ảnh không nổi bọt nên phải bắt ở pha capture
  const later = () => requestAnimationFrame(align);
  container.addEventListener('load', later, { capture: true, signal });
  container.addEventListener('error', later, { capture: true, signal });
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(type =>
    window.addEventListener(type, release, { capture: true, passive: true, signal }));
  signal.addEventListener('abort', release);

  return {
    get target() { return target; },
    release,
    to(i) {
      release();
      target = i;
      timer = setTimeout(release, 5000);
      align();
    }
  };
}

/** Thanh kéo nhanh cạnh phải: kéo/chạm để nhảy tới ảnh trong trang hiện tại */
function setupScrubber({ signal, container, anchor, label }) {
  const el = $('#scrubber'), track = el.firstElementChild, thumb = $('#scrubThumb'), tip = $('#scrubLabel');
  let dragging = false, last = -1, timer = 0;

  const place = i => {
    const n = container.children.length;
    thumb.style.top = (n > 1 ? (i / (n - 1)) * 100 : 0) + '%';
  };
  const wake = () => {
    el.classList.add('active');
    clearTimeout(timer);
    timer = setTimeout(() => { if (!dragging) el.classList.remove('active'); }, 1200);
  };
  const jump = y => {
    const n = container.children.length;
    const r = track.getBoundingClientRect();
    const ratio = Math.min(Math.max((y - r.top) / r.height, 0), 1);
    const i = Math.round(ratio * (n - 1));
    tip.textContent = label(i);
    tip.style.top = (r.top - el.getBoundingClientRect().top + ratio * r.height) + 'px';
    place(i);
    if (i !== last) { last = i; anchor.to(i); }
  };
  const stop = () => {
    dragging = false;
    el.classList.remove('dragging');
    wake();
  };

  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    dragging = true;
    last = -1;
    el.classList.add('dragging');
    wake();
    jump(e.clientY);
  }, { signal });
  el.addEventListener('pointermove', e => { if (dragging) jump(e.clientY); }, { signal });
  el.addEventListener('pointerup', stop, { signal });
  el.addEventListener('pointercancel', stop, { signal });
  el.addEventListener('lostpointercapture', stop, { signal });
  window.addEventListener('scroll', () => {
    if (dragging) return;
    place(firstVisibleImage(container));
    wake();
  }, { passive: true, signal });
  signal.addEventListener('abort', () => clearTimeout(timer));

  return {
    /** Gọi sau khi dựng trang mới */
    reset(i) {
      el.classList.toggle('hidden', container.children.length < 2);
      place(i);
      wake();
    }
  };
}
