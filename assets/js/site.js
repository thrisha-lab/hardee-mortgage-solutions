/* Hardee Mortgage Solutions — site script (no dependencies) */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- image reveals (restrained; images stay visible without JS or IntersectionObserver) ---- */
  var rv = $$('.reveal');
  if (rv.length && 'IntersectionObserver' in window && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    document.documentElement.classList.add('js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---- mobile navigation ---- */
  var btn = $('.menu-btn'), nav = $('#nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var hdr = $('.hdr'); if (hdr) nav.style.top = Math.max(0, hdr.getBoundingClientRect().bottom) + 'px';
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }
  $$('.nav .nb').forEach(function (b) {
    b.addEventListener('click', function () {
      var li = b.parentNode, open = !li.classList.contains('open');
      $$('.nav li.open').forEach(function (x) { if (x !== li) { x.classList.remove('open'); var bb = $('.nb', x); if (bb) bb.setAttribute('aria-expanded', 'false'); } });
      li.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      $$('.nav li.open').forEach(function (x) { x.classList.remove('open'); });
      if (nav && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || e.target.closest('.nav')) return;
    $$('.nav li.open').forEach(function (x) { x.classList.remove('open'); });
  });

  /* ---- content source labels (review mode) ---- */
  var rv = $('.rv button');
  if (rv) {
    var on = true;
    try { var s = localStorage.getItem('hms-review'); if (s === '0') on = false; } catch (e) {}
    var apply = function () {
      document.body.classList.toggle('review', on);
      rv.textContent = on ? 'Hide labels' : 'Show labels';
      rv.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    apply();
    rv.addEventListener('click', function () { on = !on; try { localStorage.setItem('hms-review', on ? '1' : '0'); } catch (e) {} apply(); });
  }

  /* ---- testimonials carousel ---- */
  $$('[data-carousel]').forEach(function (wrap) {
    var list = $('.tlist', wrap); if (!list) return;
    var step = function (dir) {
      var card = $('.tcard', list); if (!card) return;
      list.scrollBy({ left: dir * (card.getBoundingClientRect().width + 20), behavior: 'smooth' });
    };
    var p = $('[data-prev]', wrap), n = $('[data-next]', wrap);
    if (p) p.addEventListener('click', function () { step(-1); });
    if (n) n.addEventListener('click', function () { step(1); });
    list.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
  });

  /* ---- calculators ---- */
  var money = function (v) {
    if (!isFinite(v)) return '—';
    return '$' + Math.round(v).toLocaleString('en-AU');
  };
  var num = function (el) { var v = parseFloat(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(v) ? v : NaN; };
  var periods = { monthly: 12, fortnightly: 26, weekly: 52 };
  var pmt = function (P, annual, years, per) {
    var n = years * per, r = annual / 100 / per;
    if (n <= 0) return NaN;
    if (r === 0) return P / n;
    return P * r / (1 - Math.pow(1 + r, -n));
  };

  $$('[data-calc=repay]').forEach(function (f) {
    var out = $('#' + f.getAttribute('data-out'));
    var run = function () {
      var P = num(f.amount), R = num(f.rate), Y = num(f.term);
      var fq = f.freq ? f.freq.value : 'monthly', per = periods[fq] || 12;
      var io = f.type && f.type.value === 'io';
      var bad = !(P > 0) || !(R >= 0 && R < 30) || !(Y > 0 && Y <= 40);
      $$('.fld', f).forEach(function (x) { x.classList.remove('err'); });
      if (bad) {
        if (!(P > 0)) f.amount.closest('.fld').classList.add('err');
        if (!(R >= 0 && R < 30)) f.rate.closest('.fld').classList.add('err');
        if (!(Y > 0 && Y <= 40)) f.term.closest('.fld').classList.add('err');
        return;
      }
      var pay = io ? P * R / 100 / per : pmt(P, R, Y, per);
      var total = io ? pay * Y * per + P : pay * Y * per;
      $('[data-o=pay]', out).textContent = money(pay);
      $('[data-o=per]', out).textContent = '/' + (fq === 'monthly' ? 'month' : fq === 'weekly' ? 'week' : 'fortnight');
      $('[data-o=int]', out).textContent = money(total - P);
      $('[data-o=tot]', out).textContent = money(total);
    };
    f.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    f.addEventListener('input', run);
    f.addEventListener('change', run);
    run();
  });

  $$('[data-calc=extra]').forEach(function (f) {
    var out = $('#' + f.getAttribute('data-out'));
    var run = function () {
      var P = num(f.amount), R = num(f.rate), Y = num(f.term), X = num(f.extra);
      $$('.fld', f).forEach(function (x) { x.classList.remove('err'); });
      var bad = false;
      if (!(P > 0)) { f.amount.closest('.fld').classList.add('err'); bad = true; }
      if (!(R > 0 && R < 30)) { f.rate.closest('.fld').classList.add('err'); bad = true; }
      if (!(Y > 0 && Y <= 40)) { f.term.closest('.fld').classList.add('err'); bad = true; }
      if (!(X >= 0)) { f.extra.closest('.fld').classList.add('err'); bad = true; }
      if (bad) return;
      var r = R / 100 / 12, n = Y * 12, base = pmt(P, R, Y, 12);
      var bal = P, m = 0, intr = 0;
      while (bal > 0.005 && m < 1200) { var i = bal * r; intr += i; bal = bal + i - (base + X); m++; if (bal < 0) { intr += 0; } }
      var baseInt = base * n - P;
      var saved = Math.max(0, n - m);
      $('[data-o=pay]', out).textContent = money(base + X);
      $('[data-o=time]', out).textContent = Math.floor(saved / 12) + ' yrs ' + (saved % 12) + ' mths';
      $('[data-o=int]', out).textContent = money(Math.max(0, baseInt - intr));
      $('[data-o=new]', out).textContent = Math.floor(m / 12) + ' yrs ' + (m % 12) + ' mths';
    };
    f.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    f.addEventListener('input', run);
    run();
  });

  /* ---- enquiry forms (no backend connected yet) ---- */
  $$('form[data-enquiry]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      $$('[required]', f).forEach(function (el) {
        var fld = el.closest('.fld') || el.closest('.consent');
        var valid = el.type === 'checkbox' ? el.checked : el.value.trim() !== '' && (!el.checkValidity || el.checkValidity());
        if (fld) fld.classList.toggle('err', !valid);
        if (!valid && ok) { el.focus(); ok = false; }
      });
      if (!ok) return;
      var to = f.getAttribute('data-mailto');
      if (to) {
        var v = function (n) { var el = f.elements[n]; return el ? String(el.value || '').trim() : ''; };
        var body = 'Name: ' + v('name') + '\nPhone: ' + v('phone') + '\nEmail: ' + v('email') + '\nSubject: ' + v('subject') + '\nSuburb: ' + v('suburb') + '\nPreferred contact: ' + v('pref') + '\n\n' + v('message');
        window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Website enquiry: ' + (v('subject') || 'General')) + '&body=' + encodeURIComponent(body);
      }
      var msg = $('.ok', f.parentNode);
      if (msg) { msg.classList.add('show'); msg.focus(); }
      f.reset();
    });
  });

  var y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
})();
