// Điều hướng trong một trang duy nhất (index.html) bằng địa chỉ #/...
//   #/                 trang chủ
//   #/truyen/{id}      chi tiết truyện
//   #/doc/{id}/{ch}    đọc chương

let current = null; // { name, view, ctrl }

function route() {
  const [r = '', a, b] = location.hash.replace(/^#\/?/, '').split('/').map(s => decodeURIComponent(s));

  // Đang đọc cùng truyện → chỉ đổi chương, không dựng lại trang
  if (r === 'doc' && current?.name === 'reader' && current.view?.comicId === a) {
    current.view.go(b);
    return;
  }

  current?.ctrl.abort(); // gỡ sự kiện của trang cũ
  const ctrl = new AbortController();
  const ctx = { signal: ctrl.signal };
  const app = $('#app');
  document.body.classList.remove('reader');
  document.title = 'Web Truyện';
  window.scrollTo(0, 0);

  let name, view;
  switch (r) {
    case 'truyen': name = 'comic';  view = Views.comic(app, ctx, a); break;
    case 'doc':    name = 'reader'; view = Views.reader(app, ctx, a, b); break;
    default:       name = 'home';   view = Views.home(app, ctx);
  }
  current = { name, view, ctrl };
}

window.addEventListener('hashchange', route);
route();
