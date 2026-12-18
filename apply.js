// 교육 신청서: 과정 고르기(data-pick), 보내기(Supabase에 넣기만, 남의 신청은 못 읽음)
(function () {
  var C = window.MC_SB || {}, f = document.getElementById('applyForm'), sel = document.getElementById('apCourse'),
      msg = document.getElementById('apMsg'), done = document.getElementById('apDone'), btn = document.getElementById('apSend');
  if (!f) return;
  function pick(v) { if (!v) return; for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === v) { sel.selectedIndex = i; return; } }
  window.mcPick = pick;
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-pick]'); if (a) pick(a.getAttribute('data-pick')); });
  function say(t, ok) { msg.textContent = t; msg.className = 'ap-msg' + (ok ? ' ok' : ''); msg.hidden = !t; }
  var ph = document.getElementById('apPhone');
  ph.addEventListener('input', function () {
    var d = ph.value.replace(/\D/g, '').slice(0, 11);
    ph.value = d.length < 4 ? d : d.length < 8 ? d.slice(0, 3) + '-' + d.slice(3) : d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4);
  });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (f.website.value) return;                                   // 자동 등록 막기
    var row = { course: sel.value, name: f.nm.value.trim(), phone: ph.value.trim(), message: f.msg.value.trim() || null, agree: f.agree.checked };
    if (!row.course) return say('신청하실 과정을 골라 주세요.');
    if (!row.name) return say('이름을 적어 주세요.');
    if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(row.phone)) return say('연락처를 확인해 주세요. 예) 010-1234-5678');
    if (!row.agree) return say('개인정보 수집·이용에 동의해 주셔야 신청할 수 있습니다.');
    if (/[?&]demo=1/.test(location.search)) { f.hidden = true; done.hidden = false; return; }
    if (!C.url || !C.key) return say('지금은 온라인 신청을 준비 중입니다. 전화 ' + document.body.getAttribute('data-tel') + '로 신청해 주세요.');
    btn.disabled = true; say('보내는 중입니다…', true);
    fetch(C.url + '/rest/v1/mc_apply', { method: 'POST', headers: { apikey: C.key, Authorization: 'Bearer ' + C.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) })
      .then(function (r) { if (!r.ok) throw 0; f.hidden = true; done.hidden = false; say(''); done.scrollIntoView({ behavior: 'smooth', block: 'center' }); })
      .catch(function () { say('신청이 전송되지 않았습니다. 잠시 후 다시 시도하시거나 전화 ' + document.body.getAttribute('data-tel') + '로 신청해 주세요.'); })
      .then(function () { btn.disabled = false; });
  });
  document.getElementById('apAgain').onclick = function () { f.reset(); f.hidden = false; done.hidden = true; };
})();
