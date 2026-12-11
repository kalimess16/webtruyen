// Đăng nhập (chạy hoàn toàn trong trình duyệt)
// Lưu ý: web tĩnh không có server, nên đây chỉ là lớp chặn giao diện:
// ai xem mã nguồn vẫn thấy tài khoản, và ảnh truyện vẫn mở được nếu biết đường dẫn.

const AUTH = {
  user: 'nvhuy',
  pass: '@123'
};
const AUTH_KEY = 'webtruyen_login';

function isLoggedIn() {
  try {
    return localStorage.getItem(AUTH_KEY) === AUTH.user || sessionStorage.getItem(AUTH_KEY) === AUTH.user;
  } catch { return false; }
}

/** Trả về true nếu đúng tài khoản. remember = giữ đăng nhập sau khi tắt trình duyệt */
function login(user, pass, remember) {
  if (user.trim() !== AUTH.user || pass !== AUTH.pass) return false;
  try { (remember ? localStorage : sessionStorage).setItem(AUTH_KEY, AUTH.user); } catch { /* bị chặn lưu trữ */ }
  return true;
}

function logout() {
  try {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
  } catch { /* bị chặn lưu trữ */ }
}
