// Các màn hình: trang chủ, chi tiết truyện, đọc truyện
const Views = {};

const NO_DATA_MSG = 'Chưa có truyện nào. Hãy chép thư mục truyện vào <code>truyen\\</code> rồi bấm đúp '
  + '<code>cap-nhat-truyen.bat</code> để cập nhật danh sách.';

/** " · Trang y" cho nút Đọc tiếp; chương chỉ có 1 trang thì không ghi */
function pageSuffix(comic, entry) {
  const ch = comic.chapters.find(x => x.id === entry.chapterId);
  return entry.page && pageCount(ch.images.length) > 1 ? ` · Trang ${Number(entry.page) || 1}` : '';
}

/* ======================= Đăng nhập ======================= */
Views.login = function (app, ctx, onSuccess) {
  document.title = 'Đăng nhập – Web Truyện';
  app.innerHTML = `
    <main class="container">
      <form id="loginForm" class="login-box" autocomplete="on">
        <h1>Đăng nhập</h1>
        <label>Tên đăng nhập
          <input id="loginUser" name="username" autocomplete="username" required autofocus>
        </label>
        <label>Mật khẩu
          <input id="loginPass" name="password" type="password" autocomplete="current-password" required>
        </label>
        <label class="check"><input id="loginRemember" type="checkbox"> Ghi nhớ đăng nhập</label>
        <div id="loginError" class="error small"></div>
        <button class="btn" type="submit">Đăng nhập</button>
      </form>
    </main>`;

  const form = $('#loginForm'), err = $('#loginError'), pass = $('#loginPass');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (login($('#loginUser').value, pass.value, $('#loginRemember').checked)) {
      onSuccess();
    } else {
      err.textContent = 'Sai tên đăng nhập hoặc mật khẩu.';
      pass.value = '';
      pass.focus();
    }
  }, ctx);
  form.addEventListener('input', () => { err.textContent = ''; }, ctx);
};

/* ======================= Trang chủ ======================= */
Views.home = function (app) {
  app.innerHTML = `
    <main class="container">
      <input id="search" class="search" type="search" placeholder="🔍 Tìm truyện...">
      <section id="continueBox" class="hidden">
        <h2 class="section-title">Đọc tiếp</h2>
        <div id="continueList" class="continue-list"></div>
      </section>
      <h2 class="section-title">Danh sách truyện</h2>
      <div id="status" class="status"></div>
      <div id="grid" class="grid"></div>
    </main>`;

  const grid = $('#grid'), status = $('#status'), search = $('#search');
  const comics = [...getLibrary()].sort((a, b) => b.time - a.time);

  // Chỉ hiện "Đọc tiếp" cho truyện/chương còn tồn tại
  const history = Object.entries(getHistory())
    .filter(([id, h]) => findComic(id)?.chapters.some(ch => ch.id === h.chapterId))
    .sort((a, b) => b[1].time - a[1].time).slice(0, 8);
  if (history.length) {
    $('#continueBox').classList.remove('hidden');
    $('#continueList').innerHTML = history.map(([id, h]) => {
      const c = findComic(id);
      return `
      <a class="continue-item" href="${links.read(id, h.chapterId)}">
        ${c.cover ? `<img src="${esc(c.cover)}" alt="" loading="lazy">` : ''}
        <div>
          <div class="card-title">${esc(c.title)}</div>
          <div class="muted small">${esc(h.chapterTitle)}${pageSuffix(c, h)}</div>
        </div>
      </a>`;
    }).join('');
  }

  const render = () => {
    const q = plain(search.value);
    const list = q ? comics.filter(c => plain(c.title).includes(q)) : comics;
    grid.innerHTML = list.map(c => `
      <a class="card" href="${links.comic(c.id)}">
        <div class="cover">${c.cover ? `<img src="${esc(c.cover)}" loading="lazy" alt="">` : '<span>📖</span>'}</div>
        <div class="card-body">
          <div class="card-title">${esc(c.title)}</div>
          <div class="muted small">${c.chapters.length} chương</div>
        </div>
      </a>`).join('');
    status.innerHTML = list.length ? '' : comics.length ? 'Không tìm thấy truyện phù hợp.' : NO_DATA_MSG;
  };
  search.addEventListener('input', render);
  render();
};

/* ======================= Chi tiết truyện ======================= */
Views.comic = function (app, ctx, id) {
  const c = findComic(id);
  if (!c) {
    app.innerHTML = `<main class="container"><div class="status">Không tìm thấy truyện. <a href="#/">Về trang chủ</a></div></main>`;
    return;
  }
  document.title = `${c.title} – Web Truyện`;
  const h = getHistory()[id];
  const lastRead = c.chapters.some(ch => ch.id === h?.chapterId) ? h : null;
  const first = c.chapters[0], last = c.chapters[c.chapters.length - 1];

  app.innerHTML = `
    <main class="container">
      <section class="detail">
        <div class="detail-cover">${c.cover ? `<img src="${esc(c.cover)}" alt="">` : ''}</div>
        <div class="detail-info">
          <h1>${esc(c.title)}</h1>
          <div class="muted">${c.chapters.length} chương · Cập nhật ${formatDate(c.time)}</div>
          <div class="actions">
            ${lastRead ? `<a class="btn btn-accent" href="${links.read(id, lastRead.chapterId)}">Đọc tiếp: ${esc(lastRead.chapterTitle)}${pageSuffix(c, lastRead)}</a>` : ''}
            <a class="btn" id="readFirst" href="${links.read(id, first.id, 1)}">Đọc từ đầu</a>
            ${c.chapters.length > 1 ? `<a class="btn btn-ghost" href="${links.read(id, last.id)}">Chương mới nhất</a>` : ''}
          </div>
        </div>
      </section>
      <section>
        <div class="row-between">
          <h2 class="section-title">Danh sách chương</h2>
          <button id="sortBtn" class="btn btn-ghost"></button>
        </div>
        <div id="chapters" class="chapter-list"></div>
      </section>
    </main>`;

  // "Đọc từ đầu" thì bỏ vị trí đã lưu của chương đầu
  $('#readFirst').addEventListener('click', () => {
    if (getHistory()[id]) writeHistory(id, entry => forgetPosition(entry, first.id));
  });

  const chaptersEl = $('#chapters'), sortBtn = $('#sortBtn');
  let newestFirst = false;
  const renderChapters = () => {
    const list = newestFirst ? [...c.chapters].reverse() : c.chapters;
    chaptersEl.innerHTML = list.map(ch => `
      <a class="chapter-item ${ch.id === lastRead?.chapterId ? 'read' : ''}" href="${links.read(id, ch.id)}">
        <span>${esc(ch.title)}</span>
        <span class="muted small">${ch.images.length} ảnh</span>
      </a>`).join('');
    sortBtn.textContent = newestFirst ? 'Sắp xếp: Mới nhất ↓' : 'Sắp xếp: Cũ nhất ↑';
  };
  sortBtn.addEventListener('click', () => { newestFirst = !newestFirst; renderChapters(); });
  renderChapters();
};

/* ======================= Đọc truyện ======================= */
Views.reader = function (app, ctx, comicId, startChId, startPage) {
  const c = findComic(comicId);
  if (!c) {
    app.innerHTML = `<main class="container"><div class="status">Không tìm thấy truyện. <a href="#/">Về trang chủ</a></div></main>`;
    return null;
  }
  document.body.classList.add('reader');
  app.innerHTML = readerShell({ back: links.comic(comicId) });

  const select = $('#chapterSelect');
  const pagesEl = $('#pages'), bar = $('#bar');
  const chapters = c.chapters;
  let index = -1, page = 0, saveTimer = 0;

  $('#readerTitle').textContent = c.title;
  select.innerHTML = chapters.map(ch => `<option value="${esc(ch.id)}">${esc(ch.title)}</option>`).join('');

  const anchor = createAnchor(pagesEl, ctx.signal);
  const offset = () => pageRange(page, chapters[index].images.length).start;

  /** Lưu chương, trang và ảnh đầu tiên đang xem */
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (index < 0) return;
    const ch = chapters[index];
    const local = anchor.target ?? firstVisibleImage(pagesEl);
    saveHistory(comicId, { chapterId: ch.id, chapterTitle: ch.title, page, index: offset() + local });
  };

  // Thanh trên có thể xuống 2 dòng (điện thoại) → chừa đúng chiều cao
  const fitBar = () => { pagesEl.style.paddingTop = bar.offsetHeight + 'px'; };

  const show = (i, wantPage) => {
    const ch = chapters[i];
    const total = ch.images.length;
    const same = i === index && (wantPage == null || clampPage(wantPage, total) === page);
    if (!same) {
      if (index >= 0) save(); // chốt vị trí trang đang xem trước khi rời
      anchor.release();
      const pos = resolvePosition({ page: wantPage, saved: savedPosition(getHistory()[comicId], ch.id), total });
      index = i;
      page = pos.page;
      const { start, end } = pageRange(page, total);
      const local = pos.index == null ? 0 : pos.index - start;

      select.value = ch.id;
      updateReaderNav({ index: i, total: chapters.length, page, pages: pageCount(total) });
      document.title = `${ch.title}${pageCount(total) > 1 ? ` · Trang ${page}` : ''} – ${c.title}`;
      renderPages(pagesEl, ch.images.slice(start, end), { offset: start, eagerAt: local });
      $('#chapterEnd').classList.remove('hidden');
      bar.classList.remove('hide');
      fitBar();
      if (local) anchor.to(local);
      scrubber.reset(local);
      saveHistory(comicId, { chapterId: ch.id, chapterTitle: ch.title, page, index: start + local });
    }
    // Ghi số trang vào địa chỉ để F5 giữ nguyên (replaceState không gọi lại router)
    window.history.replaceState(null, '', links.read(comicId, ch.id, page));
  };

  // Đổi chương/trang = đổi địa chỉ #/doc/..., router sẽ gọi go()
  const goIndex = (i, p) => { if (chapters[i]) location.hash = links.read(comicId, chapters[i].id, p); };
  const goPage = p => goIndex(index, p);
  const prevStep = () => {
    if (page > 1) goPage(page - 1);
    else if (chapters[index - 1]) goIndex(index - 1, pageCount(chapters[index - 1].images.length)); // lùi về trang cuối chương trước
  };
  const nextStep = () => {
    if (page < pageCount(chapters[index].images.length)) goPage(page + 1);
    else goIndex(index + 1);
  };

  const scrubber = setupScrubber({
    signal: ctx.signal, container: pagesEl, anchor,
    label: i => `Ảnh ${offset() + i + 1}/${chapters[index].images.length}`
  });
  setupReader({
    signal: ctx.signal, prev: () => goIndex(index - 1), next: () => goIndex(index + 1), prevStep, nextStep, goPage
  });
  select.addEventListener('change', () => { select.blur(); location.hash = links.read(comicId, select.value); });

  // Lưu khi cuộn (tối đa 1 lần mỗi 500ms) và khi rời trình đọc / đóng tab
  window.addEventListener('scroll', () => { saveTimer ||= setTimeout(save, 500); }, { passive: true, signal: ctx.signal });
  window.addEventListener('pagehide', save, ctx);
  window.addEventListener('resize', fitBar, ctx);
  ctx.signal.addEventListener('abort', save);

  const go = (chId, p) => {
    const i = chapters.findIndex(ch => ch.id === chId);
    show(i < 0 ? 0 : i, p);
  };
  go(startChId, startPage);

  return { comicId, go };
};
