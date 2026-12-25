// Điều hướng trong một trang duy nhất (index.html) bằng địa chỉ #/...
//   #/                 trang chủ
//   #/truyen/{id}      chi tiết truyện
//   #/doc/{id}/{ch}/{trang}  đọc chương (trang bắt đầu từ 1; thiếu thì theo lịch sử)

let current = null; // { name, view, ctrl }

function route() {
  const { route: r, id: a, chapterId: b, page } = parseHash(location.hash);

  const loggedIn = isLoggedIn();

  // Đang đọc cùng truyện → chỉ đổi chương/trang, không dựng lại trang
  if (loggedIn && r === 'doc' && current?.name === 'reader' && current.view?.comicId === a) {
    current.view.go(b, page);
    return;
  }

  current?.ctrl.abort(); // gỡ sự kiện của trang cũ
  const ctrl = new AbortController();
  const ctx = { signal: ctrl.signal };
  const app = $('#app');
  document.body.classList.remove('reader');
  document.title = 'Web Truyện';
  window.scrollTo(0, 0);
  $('#logoutBtn').classList.toggle('hidden', !loggedIn);

  // Chưa đăng nhập → mọi địa chỉ đều hiện trang đăng nhập; đăng nhập xong mở đúng trang đang định vào
  if (!loggedIn) {
    current = { name: 'login', view: Views.login(app, ctx, route), ctrl };
    return;
  }

  let name, view;
  switch (r) {
    case 'truyen': name = 'comic';  view = Views.comic(app, ctx, a); break;
    case 'doc':    name = 'reader'; view = Views.reader(app, ctx, a, b, page); break;
    default:       name = 'home';   view = Views.home(app, ctx);
  }
  current = { name, view, ctrl };
}

$('#logoutBtn').addEventListener('click', () => {
  logout();
  if (location.hash.replace(/^#\/?/, '')) location.hash = '#/'; // hashchange sẽ gọi route()
  else route();
});

// Trình đọc tự khôi phục vị trí, không để trình duyệt cuộn chen vào
if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

window.addEventListener('hashchange', route);
route();
