// Các màn hình: trang chủ, chi tiết truyện, đọc truyện
const Views = {};

const NO_DATA_MSG = 'Chưa có truyện nào. Hãy chép thư mục truyện vào <code>truyen\\</code> rồi bấm đúp '
  + '<code>cap-nhat-truyen.bat</code> để cập nhật danh sách.';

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
          <div class="muted small">${esc(h.chapterTitle)}</div>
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
            ${lastRead ? `<a class="btn btn-accent" href="${links.read(id, lastRead.chapterId)}">Đọc tiếp: ${esc(lastRead.chapterTitle)}</a>` : ''}
            <a class="btn" href="${links.read(id, first.id)}">Đọc từ đầu</a>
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

  const chaptersEl = $('#chapters'), sortBtn = $('#sortBtn');
  let newestFirst = false;
  const renderChapters = () => {
    const list = newestFirst ? [...c.chapters].reverse() : c.chapters;
    chaptersEl.innerHTML = list.map(ch => `
      <a class="chapter-item ${ch.id === lastRead?.chapterId ? 'read' : ''}" href="${links.read(id, ch.id)}">
        <span>${esc(ch.title)}</span>
        <span class="muted small">${ch.images.length} trang</span>
      </a>`).join('');
    sortBtn.textContent = newestFirst ? 'Sắp xếp: Mới nhất ↓' : 'Sắp xếp: Cũ nhất ↑';
  };
  sortBtn.addEventListener('click', () => { newestFirst = !newestFirst; renderChapters(); });
  renderChapters();
};

/* ======================= Đọc truyện ======================= */
Views.reader = function (app, ctx, comicId, startChId) {
  const c = findComic(comicId);
  if (!c) {
    app.innerHTML = `<main class="container"><div class="status">Không tìm thấy truyện. <a href="#/">Về trang chủ</a></div></main>`;
    return null;
  }
  document.body.classList.add('reader');
  app.innerHTML = readerShell({ back: links.comic(comicId) });

  const select = $('#chapterSelect');
  const chapters = c.chapters;
  let index = -1;

  $('#readerTitle').textContent = c.title;
  select.innerHTML = chapters.map(ch => `<option value="${esc(ch.id)}">${esc(ch.title)}</option>`).join('');

  const show = i => {
    if (i === index) return;
    index = i;
    const ch = chapters[i];
    select.value = ch.id;
    updateReaderNav(i, chapters.length, 'Đã là chương cuối');
    document.title = `${ch.title} – ${c.title}`;
    renderPages($('#pages'), ch.images);
    $('#chapterEnd').classList.remove('hidden');
    saveHistory(comicId, { chapterId: ch.id, chapterTitle: ch.title });
  };

  // Đổi chương = đổi địa chỉ #/doc/..., router sẽ gọi go()
  const goIndex = i => { if (chapters[i]) location.hash = links.read(comicId, chapters[i].id); };
  setupReader({ signal: ctx.signal, prev: () => goIndex(index - 1), next: () => goIndex(index + 1) });
  select.addEventListener('change', () => { location.hash = links.read(comicId, select.value); });

  const go = chId => {
    const i = chapters.findIndex(ch => ch.id === chId);
    show(i < 0 ? 0 : i);
  };
  go(startChId);

  return { comicId, go };
};
