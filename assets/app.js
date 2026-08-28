/* ============================================================
   4 СОЛНЦА — shared behaviour
   Every block is optional: each initialiser bails out if its
   markup is absent, so one file serves all pages.
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var rub = function (n) { return n.toLocaleString('ru-RU') + ' ₽'; };

  /* ---------- sticky header ---------- */
  (function () {
    var header = $('#header');
    if (!header) return;
    var on = function () { header.classList.toggle('is-stuck', window.scrollY > 20); };
    on();
    window.addEventListener('scroll', on, { passive: true });
  })();

  /* ---------- scroll progress ---------- */
  (function () {
    var bar = $('#progress');
    if (!bar) return;
    var on = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
  })();

  /* ---------- back to top ---------- */
  (function () {
    var btn = $('#totop');
    if (!btn) return;
    var on = function () { btn.classList.toggle('is-on', window.scrollY > 700); };
    on();
    window.addEventListener('scroll', on, { passive: true });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  })();

  /* ---------- mobile drawer ---------- */
  (function () {
    var burger = $('#burger'), drawer = $('#drawer');
    if (!burger || !drawer) return;
    var close = function () {
      burger.setAttribute('aria-expanded', 'false');
      drawer.classList.remove('is-open');
      document.body.style.overflow = '';
    };
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      drawer.classList.toggle('is-open', !open);
      document.body.style.overflow = !open ? 'hidden' : '';
    });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  })();

  /* ---------- scroll reveal ---------- */
  (function () {
    var items = $$('.rv');
    if (!items.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i, 5) * 0.06) + 's';
      io.observe(el);
    });
  })();

  /* ---------- animated counters ---------- */
  (function () {
    var stats = $$('[data-count]');
    if (!stats.length) return;
    var run = function (el) {
      var target   = parseFloat(el.dataset.count);
      var decimals = parseInt(el.dataset.decimals || '0', 10);
      var suffix   = el.dataset.suffix || '';
      var fmt = function (v) {
        return v.toLocaleString('ru-RU', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
      };
      if (reduced) { el.textContent = fmt(target) + suffix; return; }
      var t0 = performance.now(), dur = 1400;
      var tick = function (now) {
        var p = Math.min((now - t0) / dur, 1);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(target * e) + (p === 1 ? suffix : '');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (!('IntersectionObserver' in window)) { stats.forEach(run); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { run(x.target); io.unobserve(x.target); } });
    }, { threshold: .6 });
    stats.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- progress bars (ratings + aspects) ---------- */
  (function () {
    var bars = $$('.fill');
    if (!bars.length) return;
    var fill = function (el) { el.style.width = el.dataset.w + '%'; };
    if (!('IntersectionObserver' in window)) { bars.forEach(fill); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { fill(x.target); io.unobserve(x.target); } });
    }, { threshold: .5 });
    bars.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- price calculator ----------
     data-price  base price
     data-fixed  present  → price does NOT scale with wheel size
     data-days   duration contribution, in hours
  ------------------------------------------------------------ */
  (function () {
    var calc = $('#calc');
    if (!calc) return;

    var sizeBtns = $$('.seg button', calc);
    var opts     = $$('.opt input', calc);
    var rowsEl   = $('#calcRows'), emptyEl = $('#calcEmpty'), totalEl = $('#calcTotal');
    var timeEl   = $('#calcTime'), offEl = $('#calcOff'), multEl = $('#calcMult');
    var mult = 1;

    var render = function () {
      var chosen = opts.filter(function (i) { return i.checked; });
      var sum = 0, mins = 0;

      rowsEl.innerHTML = '';
      chosen.forEach(function (i) {
        var scales = i.dataset.fixed === undefined;
        var price  = Math.round(parseInt(i.dataset.price, 10) * (scales ? mult : 1));
        sum  += price;
        mins += parseInt(i.dataset.mins || '0', 10);
        var li = document.createElement('li');
        li.innerHTML = '<span>' + i.dataset.name + '</span><span>' + rub(price) + '</span>';
        rowsEl.appendChild(li);
      });

      var discount = chosen.length >= 3 ? 0.1 : 0;
      var total = Math.round(sum * (1 - discount));

      emptyEl.hidden = chosen.length > 0;
      offEl.hidden   = discount === 0;
      totalEl.textContent = chosen.length ? rub(total) : '—';
      multEl.textContent  = '×' + mult.toFixed(1).replace('.', ',');

      if (!chosen.length) { timeEl.textContent = '—'; }
      else if (mins < 60) { timeEl.textContent = 'от ' + mins + ' мин'; }
      else { timeEl.textContent = 'от ' + (Math.round(mins / 6) / 10).toLocaleString('ru-RU') + ' ч'; }
    };

    sizeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        sizeBtns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        mult = parseFloat(b.dataset.mult);
        render();
      });
    });
    opts.forEach(function (i) { i.addEventListener('change', render); });
    render();
  })();

  /* ---------- price list filter ---------- */
  (function () {
    var bar = $('#priceFilters');
    if (!bar) return;
    var btns  = $$('button', bar);
    var items = $$('#priceList > *');
    var count = $('#priceCount');

    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var f = b.dataset.filter, shown = 0;
      items.forEach(function (el) {
        var ok = f === 'all' || (el.dataset.type || '').split(' ').indexOf(f) !== -1;
        el.hidden = !ok;
        if (ok) shown++;
      });
      if (count) count.textContent = shown;
    });
  })();

  /* ---------- occupancy chart ---------- */
  (function () {
    var load = $('#load');
    if (!load) return;

    /* 09:00 → 20:00, typical share of bays busy, per weekday.
       Peak in the evening matches the Yandex profile (18:00 — средняя). */
    var data = {
      0: [25, 35, 45, 50, 55, 60, 62, 68, 72, 70, 58, 40], // Пн
      1: [28, 38, 48, 52, 58, 62, 65, 70, 75, 72, 60, 42], // Вт
      2: [28, 40, 50, 55, 60, 64, 66, 72, 76, 73, 61, 43], // Ср
      3: [32, 44, 54, 60, 65, 68, 70, 76, 82, 78, 65, 46], // Чт
      4: [38, 52, 62, 70, 76, 80, 82, 88, 92, 86, 72, 52], // Пт
      5: [48, 66, 80, 88, 92, 90, 86, 82, 78, 70, 58, 40], // Сб
      6: [40, 55, 68, 74, 76, 72, 68, 62, 56, 48, 38, 26]  // Вс
    };
    var hours = ['09','10','11','12','13','14','15','16','17','18','19','20'];

    var chart = $('#loadChart'), axis = $('#loadAxis'), dayBtns = $$('#loadDays button');
    var todayIdx = (new Date().getDay() + 6) % 7;   // JS Sun=0 → shift so Mon=0
    var nowHour  = new Date().getHours();

    axis.innerHTML = hours.map(function (h) { return '<span>' + h + '</span>'; }).join('');

    var draw = function (day) {
      var vals = data[day];
      chart.innerHTML = vals.map(function (v, i) {
        var lvl   = v >= 80 ? 'high' : v >= 55 ? 'mid' : 'low';
        var isNow = (day === todayIdx && parseInt(hours[i], 10) === nowHour) ? '1' : '0';
        var word  = v >= 80 ? 'высокая' : v >= 55 ? 'средняя' : 'низкая';
        return '<div class="load__bar" data-lvl="' + lvl + '" data-now="' + isNow + '">' +
               '<b>' + hours[i] + ':00 — ' + word + ' загруженность</b><i></i></div>';
      }).join('');
      requestAnimationFrame(function () {
        $$('.load__bar i', chart).forEach(function (el, i) { el.style.height = vals[i] + '%'; });
      });
    };

    dayBtns.forEach(function (b, i) {
      b.addEventListener('click', function () {
        dayBtns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        draw(i);
      });
      if (i === todayIdx) b.setAttribute('aria-pressed', 'true');
    });
    draw(todayIdx);
  })();

  /* ---------- phone mask + form validation ---------- */
  (function () {
    var forms = $$('form[data-validate]');
    if (!forms.length) return;

    var maskTel = function (tel) {
      var d = tel.value.replace(/\D/g, '');
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      var out = '+7';
      if (d.length > 1)   out += ' (' + d.slice(1, 4);
      if (d.length >= 5)  out += ') ' + d.slice(4, 7);
      if (d.length >= 8)  out += '-' + d.slice(7, 9);
      if (d.length >= 10) out += '-' + d.slice(9, 11);
      tel.value = out;
    };

    var flag = function (input, bad) {
      input.closest('.field').classList.toggle('is-invalid', bad);
      if (bad) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      return bad;
    };

    forms.forEach(function (form) {
      var tel = form.querySelector('input[type="tel"]');
      if (tel) tel.addEventListener('input', function () { maskTel(tel); });

      $$('input, select, textarea', form).forEach(function (el) {
        var clear = function () { el.closest('.field').classList.remove('is-invalid'); };
        el.addEventListener('input', clear);
        el.addEventListener('change', clear);
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var bad = false;
        $$('[required]', form).forEach(function (el) {
          var invalid = el.type === 'tel'
            ? el.value.replace(/\D/g, '').length !== 11
            : el.value.trim().length < 2;
          bad = flag(el, invalid) || bad;
        });
        if (bad) {
          var first = form.querySelector('.is-invalid input, .is-invalid select, .is-invalid textarea');
          if (first) first.focus();
          return;
        }
        form.classList.add('is-sent');
      });
    });
  })();

})();
