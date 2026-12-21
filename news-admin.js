// 센터 관리(교육 신청·소식): 로그인 → 글쓰기·고치기·지우기 (사진은 올리기 전에 가로 1600px로 줄임)
(function () {
  var C = window.MC_SB || {}, $ = function (id) { return document.getElementById(id); };
  var DEMO = /[?&]demo=1/.test(location.search), sb = null, MAX = 6;
  var views = ['vOff', 'vAuth', 'vApp'];
  function view(v) { views.forEach(function (x) { $(x).hidden = x !== v; }); $('adTop').hidden = v !== 'vApp'; }
  function msg(id, t, ok) { var m = $(id); m.textContent = t || ''; m.className = 'ad-msg' + (ok ? ' ok' : ''); m.hidden = !t; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function photo(p) { return /^(https?:|img\/|blob:)/.test(p) ? p : C.url + '/storage/v1/object/public/mc-news/' + p; }
  function day(s) { var d = new Date(s); return d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2); }
  var KO = { 'Invalid login credentials': '아이디 또는 비밀번호가 맞지 않습니다.', 'User already registered': '이미 쓰고 있는 아이디입니다. 다른 아이디를 적어 주세요.', 'MC_FULL': '관리자 아이디는 업체마다 2개까지 만들 수 있습니다. 이미 2개가 있어 더 만들 수 없습니다. 로컬핀에 말씀해 주세요.', 'MC_BAD_CODE': '가입 코드가 맞지 않습니다. 로컬핀에서 받은 코드를 확인해 주세요.', 'Database error saving new user': '가입 코드가 맞지 않습니다. 로컬핀에서 받은 코드를 확인해 주세요.' };
  function ko(e) { var m = (e && e.message) || String(e); return KO[m] || ('문제가 생겼습니다: ' + m); }

  // ── 글쓰기 상태 ──
  var edit = null, keep = [], add = [];   // keep: 이미 올린 사진 경로, add: 새로 고른 {file, url}
  function thumbs() {
    var box = $('adPh'); box.textContent = '';
    keep.forEach(function (p, i) { box.appendChild(tile(photo(p), function () { keep.splice(i, 1); thumbs(); })); });
    add.forEach(function (o, i) { box.appendChild(tile(o.url, function () { URL.revokeObjectURL(o.url); add.splice(i, 1); thumbs(); })); });
    var n = keep.length + add.length; $('adPhN').textContent = n + ' / ' + MAX + '장'; $('adPhPick').hidden = n >= MAX;
  }
  function tile(src, rm) { var d = el('div', 'ad-tile'), im = el('img'); im.src = src; im.alt = ''; var b = el('button', '', '×'); b.type = 'button'; b.setAttribute('aria-label', '사진 빼기'); b.onclick = rm; d.appendChild(im); d.appendChild(b); return d; }
  function reset() {
    edit = null; keep = []; add.forEach(function (o) { URL.revokeObjectURL(o.url); }); add = [];
    $('adForm').reset(); $('adFormT').textContent = '새 소식 쓰기'; $('adCancel').hidden = true; $('adSave').textContent = '올리기'; thumbs(); msg('adFormMsg');
  }
  function load(r) {
    reset(); edit = r; keep = (r.photos || []).slice();
    $('adForm').querySelector('[name=cat][value="' + r.category + '"]').checked = true;
    $('adTitle').value = r.title; $('adBody').value = r.body || ''; $('adPin').checked = !!r.pinned;
    $('adFormT').textContent = '소식 고치기'; $('adCancel').hidden = false; $('adSave').textContent = '고친 내용 저장'; thumbs();
    $('adForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('adFile').onchange = function () {
    [].slice.call(this.files).forEach(function (f) { if (keep.length + add.length < MAX && /^image\//.test(f.type)) add.push({ file: f, url: URL.createObjectURL(f) }); });
    this.value = ''; thumbs();
  };
  $('adCancel').onclick = reset;

  function shrink(f) {
    return new Promise(function (ok, no) {
      var im = new Image(), u = URL.createObjectURL(f);
      im.onload = function () {
        var s = Math.min(1, 1600 / im.naturalWidth), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * s); cv.height = Math.round(im.naturalHeight * s);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
        cv.toBlob(function (b) { b ? ok(b) : no(new Error('사진을 줄이지 못했습니다.')); }, 'image/jpeg', 0.84);
      };
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error('이 사진은 열 수 없습니다. JPG·PNG 사진으로 올려 주세요.')); };
      im.src = u;
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  $('adForm').onsubmit = async function (e) {
    e.preventDefault();
    var f = new FormData(this), cat = f.get('cat'), title = $('adTitle').value.trim(), body = $('adBody').value.trim();
    if (!cat) return msg('adFormMsg', '분류(공지·모집·현장)를 골라 주세요.');
    if (!title) return msg('adFormMsg', '제목을 적어 주세요.');
    var btn = $('adSave'); btn.disabled = true; msg('adFormMsg', '올리는 중입니다…', true);
    try {
      var paths = keep.slice();
      if (DEMO) { add.forEach(function (o) { paths.push(o.url); }); }
      else for (var i = 0; i < add.length; i++) {
        msg('adFormMsg', '사진 올리는 중… (' + (i + 1) + '/' + add.length + ')', true);
        var blob = await shrink(add[i].file), p = new Date().toISOString().slice(0, 7) + '/' + uid() + '.jpg';
        var up = await sb.storage.from('mc-news').upload(p, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
        if (up.error) throw up.error; paths.push(p);
      }
      var row = { category: cat, title: title, body: body, photos: paths, pinned: $('adPin').checked, updated_at: new Date().toISOString() };
      if (DEMO) { if (edit) Object.assign(edit, row); else DEMO_ROWS.unshift(Object.assign({ id: Date.now(), created_at: row.updated_at }, row)); }
      else {
        var r = edit ? await sb.from('mc_news').update(row).eq('id', edit.id) : await sb.from('mc_news').insert(row);
        if (r.error) throw r.error;
        if (edit) { var gone = (edit.photos || []).filter(function (p) { return keep.indexOf(p) < 0; }); if (gone.length) await sb.storage.from('mc-news').remove(gone); }
      }
      var was = !!edit; reset(); msg('adFormMsg', was ? '고친 내용이 홈페이지에 반영되었습니다.' : '홈페이지 소식에 올라갔습니다.', true); mine();
    } catch (err) { msg('adFormMsg', ko(err)); }
    btn.disabled = false;
  };

  // ── 내가 올린 소식 목록 ──
  var DEMO_ROWS = [
    { id: 1, category: '모집', title: '[예시] 1월 교육생 모집 안내', body: '예시 글입니다.', photos: ['img/escort.jpg'], pinned: true, created_at: new Date().toISOString() },
    { id: 2, category: '현장', title: '[예시] 교육 현장 사진', body: '예시 글입니다.', photos: ['img/practice.jpg', 'img/pr-1.jpg'], pinned: false, created_at: new Date(Date.now() - 2 * 864e5).toISOString() }
  ];
  async function mine() {
    var box = $('adList'); box.textContent = '';
    var rows = DEMO ? DEMO_ROWS : null;
    if (!DEMO) { var r = await sb.from('mc_news').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }); if (r.error) { box.appendChild(el('p', 'ad-none', ko(r.error))); return; } rows = r.data; }
    $('adCount').textContent = rows.length + '개';
    if (!rows.length) { box.appendChild(el('p', 'ad-none', '아직 올린 소식이 없습니다.')); return; }
    rows.forEach(function (r) {
      var li = el('div', 'ad-row'), th = el('div', 'ad-rth');
      if (r.photos && r.photos.length) { var im = el('img'); im.src = photo(r.photos[0]); im.alt = ''; th.appendChild(im); } else th.textContent = r.category;
      var tx = el('div', 'ad-rtx'), top = el('div', 'ad-rtop'); top.appendChild(el('span', 'nw-cat c-' + ({ '공지': 'n', '모집': 'r', '현장': 'f' }[r.category]), r.category));
      if (r.pinned) top.appendChild(el('span', 'nw-pin', '고정')); top.appendChild(el('time', '', day(r.created_at)));
      tx.appendChild(top); tx.appendChild(el('b', '', r.title));
      var bt = el('div', 'ad-rbt'), v = el('a', 'ad-b', '보기'); v.href = 'news.html?id=' + r.id; v.target = '_blank'; v.rel = 'noopener';
      var ed = el('button', 'ad-b', '고치기'); ed.type = 'button'; ed.onclick = function () { load(r); };
      var del = el('button', 'ad-b del', '지우기'); del.type = 'button';
      del.onclick = async function () {
        if (!confirm('"' + r.title + '" 소식을 지울까요?\n지우면 되돌릴 수 없습니다.')) return;
        if (DEMO) DEMO_ROWS.splice(DEMO_ROWS.indexOf(r), 1);
        else { var d = await sb.from('mc_news').delete().eq('id', r.id); if (d.error) return alert(ko(d.error)); if (r.photos && r.photos.length) await sb.storage.from('mc-news').remove(r.photos); }
        if (edit && edit.id === r.id) reset(); mine();
      };
      bt.appendChild(v); bt.appendChild(ed); bt.appendChild(del);
      li.appendChild(th); li.appendChild(tx); li.appendChild(bt); box.appendChild(li);
    });
  }

  var DOM = '@miraecare.local';   // 아이디를 Supabase 로그인용 주소로 바꿔 씀(메일은 보내지 않음)
  function who(u) { var m = u.user_metadata || {}; return (m.name || u.email.split('@')[0]) + ' (' + u.email.split('@')[0] + ')'; }
  function enter(name) { $('adWho').textContent = name; view('vApp'); reset(); mine(); if (window.MCApply) MCApply.start(sb, DEMO); }
  [].slice.call(document.querySelectorAll('.ad-tabs button')).forEach(function (b, _, all) {
    b.onclick = function () { all.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); $(x.getAttribute('data-t')).hidden = !on; }); };
  });
  if (/[?&]tab=news/.test(location.search)) setTimeout(function () { document.querySelector('[data-t=tNews]').click(); });
  function side(w) { $('lgForm').hidden = w !== 'login'; $('jnForm').hidden = w !== 'join'; msg('lgMsg'); msg('jnMsg'); (w === 'join' ? $('jnName') : $('lgId')).focus(); }
  [].slice.call(document.querySelectorAll('[data-go]')).forEach(function (b) { b.onclick = function () { side(b.getAttribute('data-go')); }; });
  var saved = localStorage.getItem('mcAdminId'); if (saved) { $('lgId').value = saved; $('lgRem').checked = true; }
  if (/[?&]join=1/.test(location.search)) side('join');

  if (DEMO && !/[?&]login=1/.test(location.search)) { $('adOut').onclick = function () { view('vAuth'); }; return enter('예시 센터장 (example)'); }
  if (DEMO) return view('vAuth');
  if (!C.url || !C.key || !window.supabase) return view('vOff');
  sb = window.supabase.createClient(C.url, C.key);

  $('lgForm').onsubmit = async function (e) {
    e.preventDefault(); var id = $('lgId').value.trim().toLowerCase(), b = this.querySelector('button[type=submit]'); b.disabled = true; msg('lgMsg', '');
    var r = await sb.auth.signInWithPassword({ email: id + DOM, password: $('lgPw').value });
    b.disabled = false; if (r.error) return msg('lgMsg', ko(r.error));
    if ($('lgRem').checked) localStorage.setItem('mcAdminId', id); else localStorage.removeItem('mcAdminId');
    $('lgPw').value = ''; enter(who(r.data.user));
  };
  $('jnForm').onsubmit = async function (e) {
    e.preventDefault();
    var nm = $('jnName').value.trim(), id = $('jnId').value.trim().toLowerCase(), pw = $('jnPw').value, code = $('jnCode').value.trim().toUpperCase();
    if (!nm) return msg('jnMsg', '이름을 적어 주세요.');
    if (!/^[a-z0-9]{4,20}$/.test(id)) return msg('jnMsg', '아이디는 영문 소문자와 숫자로 4~20자까지 적어 주세요.');
    if (pw.length < 8) return msg('jnMsg', '비밀번호는 8자 이상으로 정해 주세요.');
    if (pw !== $('jnPw2').value) return msg('jnMsg', '두 비밀번호가 서로 다릅니다.');
    if (!code) return msg('jnMsg', '로컬핀에서 받은 가입 코드를 적어 주세요.');
    var b = this.querySelector('button[type=submit]'); b.disabled = true; msg('jnMsg', '가입하는 중입니다…', true);
    var r = await sb.auth.signUp({ email: id + DOM, password: pw, options: { data: { name: nm, code: code } } });
    b.disabled = false;
    if (r.error) return msg('jnMsg', ko(r.error));
    if (!r.data.session) return msg('jnMsg', '가입은 됐지만 바로 들어가지 못했습니다. 로그인 화면에서 다시 로그인해 주세요.');
    this.reset(); localStorage.setItem('mcAdminId', id); enter(who(r.data.user));
  };
  $('adOut').onclick = async function () { await sb.auth.signOut(); $('lgId').value = localStorage.getItem('mcAdminId') || ''; $('lgRem').checked = !!$('lgId').value; view('vAuth'); side('login'); };
  sb.auth.getSession().then(function (r) { var s = r.data.session; if (s) enter(who(s.user)); else view('vAuth'); });
})();
