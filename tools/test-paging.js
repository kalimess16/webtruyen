// Kiểm tra các hàm thuần trong js/paging.js. Chạy: node tools/test-paging.js
const assert = require('node:assert/strict');
const p = require('../js/paging.js');

assert.equal(p.PAGE_SIZE, 60);
assert.deepEqual([0, 1, 60, 61, 491, 523].map(p.pageCount), [1, 1, 1, 2, 9, 9]);
assert.deepEqual([0, -3, 'abc', 2, 99].map(n => p.clampPage(n, 491)), [1, 1, 1, 2, 9]);
assert.deepEqual([0, 59, 60, 490].map(p.pageOfIndex), [1, 1, 2, 9]);
assert.deepEqual(p.pageRange(1, 491), { start: 0, end: 60 });
assert.deepEqual(p.pageRange(9, 491), { start: 480, end: 491 });
assert.deepEqual(p.pageRange(2, 61), { start: 60, end: 61 });
assert.deepEqual(p.pageRange(1, 1), { start: 0, end: 1 });

// địa chỉ mới, địa chỉ cũ, tên có dấu và dấu "/", số trang sai, mã hoá hỏng
const e = encodeURIComponent;
assert.deepEqual(p.parseHash(`#/doc/${e('Truyện A')}/${e('Quyen 1/Chap 2')}/3`),
  { route: 'doc', id: 'Truyện A', chapterId: 'Quyen 1/Chap 2', page: 3 });
assert.equal(p.parseHash('#/doc/a/05').page, null);
for (const bad of ['0', '-1', 'x', '2.5']) assert.equal(p.parseHash(`#/doc/a/05/${bad}`).page, null);
assert.equal(p.parseHash('#/doc/%E0%A4%A/05').id, '%E0%A4%A');
assert.equal(p.parseHash('').route, '');

// lịch sử cũ (chỉ có chapterId) và lịch sử mới
assert.equal(p.savedPosition(undefined, '05'), null);
assert.equal(p.savedPosition({ chapterId: '05', chapterTitle: 'Chương 5', time: 1 }, '05'), null);
for (const index of [-1, '5']) assert.equal(p.savedPosition({ chapterId: '05', page: 1, index }, '05'), null);
let h = p.mergeHistory(undefined, { chapterId: '05', chapterTitle: 'Chương 5', page: 3, index: 130 }, 1);
h = p.mergeHistory(h, { chapterId: '06', chapterTitle: 'Chương 6', page: 1, index: 4 }, 2);
assert.deepEqual(p.savedPosition(h, '05'), { page: 3, index: 130 });
assert.equal(h.chapterId, '06');
assert.equal(h.page, 1);

const saved = p.savedPosition(h, '05');
assert.deepEqual(p.resolvePosition({ page: null, saved, total: 491 }), { page: 3, index: 130 });
assert.deepEqual(p.resolvePosition({ page: 3, saved, total: 491 }), { page: 3, index: 130 });
assert.deepEqual(p.resolvePosition({ page: 4, saved, total: 491 }), { page: 4, index: null });
assert.deepEqual(p.resolvePosition({ page: null, saved: null, total: 491 }), { page: 1, index: null });
assert.deepEqual(p.resolvePosition({ page: null, saved, total: 100 }), { page: 2, index: 99 }); // chương bị bớt ảnh

const f = p.forgetPosition(h, '06');
assert.equal(p.savedPosition(f, '06'), null);
assert.deepEqual(p.savedPosition(f, '05'), saved);
assert.deepEqual(p.savedPosition(h, '06'), { page: 1, index: 4 }); // không sửa đối tượng gốc

console.log('test-paging: OK');
