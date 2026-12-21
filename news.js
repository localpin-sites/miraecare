// 교육원 소식: 목록·분류 탭·글 보기 (Supabase REST로 공개 글만 읽음, 글은 모두 textContent로 넣음)
(function () {
  var C = window.MC_SB || {}, list = document.getElementById('nwList'), empty = document.getElementById('nwEmpty'),
      post = document.getElementById('nwPost'), board = document.getElementById('nwBoard'), tabs = [].slice.call(document.querySelectorAll('.nw-tabs button'));
  var DEMO = /[?&]demo=1/.test(location.search), ALL = [], cat = '전체';

  function photo(p) { return /^(https?:|img\/)/.test(p) ? p : C.url + '/storage/v1/object/public/mc-news/' + p; }
  function day(s) { var d = new Date(s); return d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function chip(c) { return el('span', 'nw-cat c-' + ({ '공지': 'n', '모집': 'r', '현장': 'f' }[c] || 'n'), c); }
  function para(box, text) { String(text || '').split(/\n{2,}/).forEach(function (b) { var p = el('p'); b.split('\n').forEach(function (l, i) { if (i) p.appendChild(document.createElement('br')); p.appendChild(document.createTextNode(l)); }); box.appendChild(p); }); }

  function render() {
    list.textContent = '';
    var rows = ALL.filter(function (r) { return cat === '전체' || r.category === cat; });
    empty.hidden = rows.length > 0;
    rows.forEach(function (r) {
      var a = el('a', 'nw-card' + (r.pinned ? ' pin' : '')); a.href = '?id=' + r.id;
      var th = el('div', 'nw-th');
      if (r.photos && r.photos.length) { var im = el('img'); im.src = photo(r.photos[0]); im.alt = ''; im.loading = 'lazy'; th.appendChild(im); }
      else { th.classList.add('none'); th.appendChild(el('span', '', r.category)); }
      if (r.photos && r.photos.length > 1) th.appendChild(el('em', 'nw-n', '사진 ' + r.photos.length));
      a.appendChild(th);
      var tx = el('div', 'nw-tx'), top = el('div', 'nw-top'); top.appendChild(chip(r.category)); if (r.pinned) top.appendChild(el('span', 'nw-pin', '고정')); top.appendChild(el('time', '', day(r.created_at)));
      tx.appendChild(top); tx.appendChild(el('h3', '', r.title)); tx.appendChild(el('p', '', String(r.body || '').replace(/\s+/g, ' ').slice(0, 90)));
      a.appendChild(tx); list.appendChild(a);
    });
  }
  function show(r) {
    board.hidden = true; post.hidden = false; post.textContent = '';
    var back = el('a', 'nw-back', '← 소식 목록'); back.href = location.pathname; post.appendChild(back);
    var top = el('div', 'nw-top'); top.appendChild(chip(r.category)); top.appendChild(el('time', '', day(r.created_at))); post.appendChild(top);
    post.appendChild(el('h2', '', r.title));
    var body = el('div', 'nw-body-tx'); para(body, r.body); post.appendChild(body);
    if (r.photos && r.photos.length) { var g = el('div', 'nw-gal'); r.photos.forEach(function (p) { var im = el('img'); im.src = photo(p); im.alt = r.title + ' 사진'; im.loading = 'lazy'; g.appendChild(im); }); post.appendChild(g); }
    var cta = el('div', 'nw-cta'); cta.appendChild(el('p', '', '궁금하신 점은 전화·문자로 편하게 문의해 주세요.'));
    var t = el('a', 'nw-tel', document.body.getAttribute('data-tel')); t.href = 'tel:' + document.body.getAttribute('data-tel').replace(/-/g, ''); cta.appendChild(t); post.appendChild(cta);
    document.title = r.title + ' · ' + document.body.getAttribute('data-name');
    scrollTo(0, 0);
  }
  function start(rows) {
    ALL = rows; var id = new URLSearchParams(location.search).get('id');
    if (id) { var r = ALL.filter(function (x) { return String(x.id) === id; })[0]; if (r) return show(r); }
    render();
  }
  tabs.forEach(function (b) { b.onclick = function () { cat = b.getAttribute('data-c'); tabs.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); render(); }; });

  if (DEMO) {
    var now = Date.now(), D = function (n) { return new Date(now - n * 864e5).toISOString(); };
    return start([
      { id: 1, category: '모집', title: '[예시] 1월 교육생 모집 안내', body: '예시 글입니다. 센터장님이 올리시면 이 자리에 실제 모집 안내가 보입니다.\n\n교육 일정과 신청 방법을 적어 주시면 됩니다.', photos: ['img/escort.jpg'], pinned: true, created_at: D(1) },
      { id: 2, category: '현장', title: '[예시] 교육 현장 사진', body: '예시 글입니다. 수업 현장 사진을 여러 장 올리시면 글 안에 크게 보입니다.', photos: ['img/practice.jpg', 'img/pr-1.jpg', 'img/pr-2.jpg'], pinned: false, created_at: D(3) },
      { id: 3, category: '공지', title: '[예시] 공지사항 제목', body: '예시 글입니다. 사진 없이 글만 올려도 됩니다.', photos: [], pinned: false, created_at: D(6) }
    ]);
  }
  if (!C.url || !C.key) { empty.hidden = false; return; }
  fetch(C.url + '/rest/v1/mc_news?select=id,created_at,category,title,body,photos,pinned&published=eq.true&order=pinned.desc,created_at.desc&limit=200',
    { headers: { apikey: C.key, Authorization: 'Bearer ' + C.key } })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(start)
    .catch(function () { empty.hidden = false; empty.querySelector('b').textContent = '소식을 불러오지 못했습니다.'; });
})();
