// 세 시안 공통: 과정 고르기 → 신청서 과정 선택, 신청서 막기(시안), 나타나기, 과정 분야 탭
(function () {
  var sel = document.getElementById('lfCourse');
  function pick(v) { if (sel && v) { for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === v) sel.selectedIndex = i; } }
  document.querySelectorAll('[data-pick]').forEach(function (a) { a.addEventListener('click', function () { pick(a.getAttribute('data-pick')); }); });
  var q = new URLSearchParams(location.search).get('pick'); if (q) pick(q);
  var f = document.getElementById('leadForm');
  if (f) f.addEventListener('submit', function (e) { e.preventDefault(); var d = document.getElementById('lfDone'); if (d) d.hidden = false; });
  // 분야 탭(B안)
  document.querySelectorAll('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-filter');
      document.querySelectorAll('[data-filter]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      document.querySelectorAll('[data-cat]').forEach(function (c) { c.hidden = !(v === 'all' || c.getAttribute('data-cat') === v); });
    });
  });
  // 스크롤 나타나기
  var els = document.querySelectorAll('.m-up');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add('in'); });
  // 머리 그림자
  var h = document.querySelector('header'); if (h) addEventListener('scroll', function () { h.classList.toggle('sc', scrollY > 10); }, { passive: true });
})();

// 깨끗한 주소(miraecare.co.kr/) 유지
(function () {
  function clean() { if (location.hash || /index\.html$/.test(location.pathname)) history.replaceState(null, '', location.pathname.replace(/index\.html$/, '') + location.search); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
    var id = a.getAttribute('href').slice(1), t = id === 'top' ? document.body : document.getElementById(id); if (!t) return;
    e.preventDefault(); if (id === 'top') scrollTo({ top: 0, behavior: 'smooth' }); else t.scrollIntoView({ behavior: 'smooth' }); clean();
  });
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(function () { t.scrollIntoView(); clean(); }, 60); else clean(); } else clean();
})();
