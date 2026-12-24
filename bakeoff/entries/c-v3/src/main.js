(function () {
  'use strict';
  var DATA = "__WHEREABOUTS__";
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---- where he is today, by the visitor's calendar ---- */
  var t = $('#tracker'), sum = $('summary', t);
  var d = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; };
  var w = whereabouts(DATA, d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()));
  $('[data-city]').textContent = w.city;
  $('[data-panel]').innerHTML = trackerView(w, DATA.base);
  var clock = function () {
    var z = DATA.zones[w.city], el = $('[data-clock]');
    if (!z || !el) return;
    try { el.textContent = 'It\u2019s ' + new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit' }).format(new Date()) + ' there.'; } catch (e) {}
  };

  /* The tracker is a <details>, so tap, click, Enter and Space already work.
     JS adds a hover and focus preview. A click on a preview keeps it open; the next click closes it. */
  var pinned = false, timer;
  var set = function (open) { clearTimeout(timer); if (open) clock(); t.open = open; if (!open) pinned = false; };
  t.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { clearTimeout(timer); if (!t.open) set(true); } });
  t.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !pinned) timer = setTimeout(function () { set(false); }, 180); });
  sum.addEventListener('focus', function () { if (sum.matches(':focus-visible') && !t.open) set(true); });
  t.addEventListener('focusout', function (e) { if (!t.contains(e.relatedTarget)) set(false); });
  sum.addEventListener('click', function (e) {
    e.preventDefault();
    var byMouse = e.detail > 0 && t.matches(':hover') && matchMedia('(hover:hover)').matches;
    if (!t.open) { set(true); pinned = true; }
    else if (byMouse && !pinned) pinned = true;
    else set(false);
  });
  document.addEventListener('pointerdown', function (e) { if (t.open && !t.contains(e.target)) set(false); });

  /* ---- phone menu ---- */
  var menu = $('.menu');
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('pointerdown', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (t.open) { set(false); }
    if (menu.open) { menu.open = false; $('summary', menu).focus(); }
  });

  /* ---- mark the section being read in the nav ---- */
  if ('IntersectionObserver' in window) {
    var links = {};
    document.querySelectorAll('.links a').forEach(function (a) { links[a.hash.slice(1)] = a; });
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = links[e.target.id];
        if (a) { if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    Object.keys(links).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  /* ---- the table: pick a seat (wide screens only; elsewhere every story is simply printed) ---- */
  var seats = [].slice.call(document.querySelectorAll('[data-seat]')), wide = matchMedia('(min-width:1000px)');
  var sit = function (li) {
    seats.forEach(function (s) { s.classList.toggle('is-on', s === li); var b = $('.seat-btn', s); if (b) b.setAttribute('aria-expanded', String(s === li)); });
  };
  seats.forEach(function (li, i) {
    $('.story', li).id = 'story-' + (i + 1);
    $('.seat', li).insertAdjacentHTML('beforeend', '<svg class="chair" viewBox="0 0 100 74" aria-hidden="true"><rect x="19" y="20" width="62" height="52" rx="10"/><rect x="7" y="26" width="10" height="36" rx="5"/><rect x="83" y="26" width="10" height="36" rx="5"/><path d="M6 22C8 7 26 2 50 2s42 5 44 20c.3 3-3.500 4-5 1.500C84 15 70 13 50 13s-34 2-39 10.500C9.500 26 5.700 25 6 22z"/></svg>');
  });
  var arrange = function () {
    seats.forEach(function (li, i) {
      var h = $('h3', li), name = h.textContent;
      if (wide.matches) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'seat-btn'; b.textContent = name; b.setAttribute('aria-controls', 'story-' + (i + 1));
        b.addEventListener('click', function () { sit(li); });
        h.textContent = ''; h.appendChild(b);
      } else h.textContent = name;
    });
    if (wide.matches) sit(seats.filter(function (s) { return s.classList.contains('is-on') || s.hasAttribute('data-first'); })[0]);
  };
  arrange();
  wide.addEventListener('change', arrange);
})();
