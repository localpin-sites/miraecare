// 센터 관리 · 교육 신청: 목록, 진행 상태·메모 저장, 과정·상태 거르기, 찾기, CSV 내려받기, 지우기
window.MCApply = (function () {
  var $ = function (id) { return document.getElementById(id); }, ST = ['신규', '연락함', '수강 확정', '수료', '보류·취소'];
  var sb = null, DEMO = false, ALL = [], fSt = '', started = false;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function when(s) { var d = new Date(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function demoRows() {
    var t = Date.now(), D = function (h) { return new Date(t - h * 36e5).toISOString(); };
    return [
      { id: 3, created_at: D(2), course: '생활지원사·병원동행 교육', name: '[예시] 김○○', phone: '010-0000-0000', message: '주차가 되는지 궁금합니다.', status: '신규', admin_memo: null },
      { id: 2, created_at: D(26), course: '간병·병원동행 교육', name: '[예시] 이○○', phone: '010-0000-0000', message: null, status: '연락함', admin_memo: '12/18 통화, 24일 참석 예정' },
      { id: 1, created_at: D(70), course: '장기요양 실무 I · 방문요양', name: '[예시] 박○○', phone: '010-0000-0000', message: '사회복지사 자격증 있습니다.', status: '수강 확정', admin_memo: null }
    ];
  }
  async function load() {
    if (DEMO) ALL = ALL.length ? ALL : demoRows();
    else { var r = await sb.from('mc_apply').select('*').order('created_at', { ascending: false }); if (r.error) { $('apList').textContent = '신청 목록을 불러오지 못했습니다: ' + r.error.message; return; } ALL = r.data; }
    var cs = $('apFCourse'), cur = cs.value, seen = {};
    while (cs.options.length > 1) cs.remove(1);
    ALL.forEach(function (r) { if (!seen[r.course]) { seen[r.course] = 1; cs.add(new Option(r.course, r.course)); } });
    cs.value = seen[cur] ? cur : '';
    draw();
  }
  function stats() {
    var box = $('apStats'); box.textContent = '';
    [''].concat(ST).forEach(function (s) {
      var n = ALL.filter(function (r) { return !s || r.status === s; }).length, b = el('button', 'ap-st' + (s === fSt ? ' on' : '') + (s === '신규' && n ? ' hot' : ''));
      b.type = 'button'; b.appendChild(el('small', '', s || '전체')); b.appendChild(el('b', '', n));
      b.onclick = function () { fSt = s; draw(); }; box.appendChild(b);
    });
    var nw = ALL.filter(function (r) { return r.status === '신규'; }).length; $('apNew').textContent = nw; $('apNew').hidden = !nw;
    $('apCount').textContent = ALL.length + '건';
  }
  function rows() {
    var c = $('apFCourse').value, q = $('apQ').value.trim().replace(/-/g, '');
    return ALL.filter(function (r) { return (!fSt || r.status === fSt) && (!c || r.course === c) && (!q || (r.name + r.phone.replace(/-/g, '')).indexOf(q) >= 0); });
  }
  function draw() {
    stats(); var box = $('apList'); box.textContent = '';
    var list = rows();
    if (!list.length) { box.appendChild(el('p', 'ad-none', ALL.length ? '조건에 맞는 신청이 없습니다.' : '아직 들어온 신청이 없습니다.')); return; }
    list.forEach(function (r) {
      var card = el('div', 'ap-card' + (r.status === '신규' ? ' is-new' : ''));
      var top = el('div', 'ap-top'); top.appendChild(el('span', 'ap-badge s' + ST.indexOf(r.status), r.status)); top.appendChild(el('b', 'ap-course', r.course)); top.appendChild(el('time', '', when(r.created_at)));
      var who = el('div', 'ap-who'); who.appendChild(el('strong', '', r.name));
      var tel = el('a', 'ap-call', r.phone); tel.href = 'tel:' + r.phone.replace(/-/g, ''); who.appendChild(tel);
      var sms = el('a', 'ap-sms', '문자'); sms.href = 'sms:' + r.phone.replace(/-/g, ''); who.appendChild(sms);
      card.appendChild(top); card.appendChild(who);
      if (r.message) card.appendChild(el('p', 'ap-q', '“' + r.message + '”'));
      var ed = el('div', 'ap-ed'), sel = el('select'); sel.setAttribute('aria-label', '진행 상태');
      ST.forEach(function (s) { var o = new Option(s, s); o.selected = s === r.status; sel.add(o); });
      var memo = el('textarea'); memo.rows = 2; memo.maxLength = 1000; memo.placeholder = '통화 내용, 다음 연락일 등'; memo.value = r.admin_memo || ''; memo.setAttribute('aria-label', '메모');
      var save = el('button', 'ad-b', '저장'), del = el('button', 'ad-b del', '지우기'), note = el('span', 'ap-saved');
      save.type = del.type = 'button';
      save.onclick = async function () {
        var up = { status: sel.value, admin_memo: memo.value.trim() || null, updated_at: new Date().toISOString() };
        if (!DEMO) { var x = await sb.from('mc_apply').update(up).eq('id', r.id); if (x.error) { note.textContent = '저장 안 됨: ' + x.error.message; return; } }
        Object.assign(r, up); note.textContent = '저장했습니다'; setTimeout(draw, 700);
      };
      del.onclick = async function () {
        if (!confirm(r.name + '님의 신청을 지울까요?\n지우면 되돌릴 수 없습니다.')) return;
        if (!DEMO) { var x = await sb.from('mc_apply').delete().eq('id', r.id); if (x.error) return alert('지우지 못했습니다: ' + x.error.message); }
        ALL.splice(ALL.indexOf(r), 1); draw();
      };
      ed.appendChild(sel); ed.appendChild(memo); var bt = el('div', 'ap-bt'); bt.appendChild(note); bt.appendChild(save); bt.appendChild(del); ed.appendChild(bt);
      card.appendChild(ed); box.appendChild(card);
    });
  }
  function csv() {
    var head = ['신청일', '과정', '이름', '연락처', '궁금한 점', '진행 상태', '메모'], q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var lines = [head.map(q).join(',')].concat(rows().map(function (r) { return [new Date(r.created_at).toLocaleString('ko-KR'), r.course, r.name, r.phone, r.message, r.status, r.admin_memo].map(q).join(','); }));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' }));
    a.download = '교육 신청_' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  return {
    start: function (client, demo) {
      sb = client; DEMO = demo;
      if (!started) { started = true; $('apFCourse').onchange = draw; $('apQ').oninput = draw; $('apCsv').onclick = csv; }
      load();
    }
  };
})();
