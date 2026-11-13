/* Navigation groups — dropdowns on desktop, accordions in the mobile menu,
   plus active-route marking. Kept separate from site.js so the nav can evolve
   without touching the rest of the site shell. */
(function () {
  'use strict';
  var links = document.getElementById('navLinks');
  if (!links) return;

  var groups = Array.prototype.slice.call(links.querySelectorAll('.nav-group'));
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function closeAll(except) {
    groups.forEach(function (g) {
      if (g === except) return;
      g.classList.remove('open');
      var b = g.querySelector('.nav-group-btn');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }

  groups.forEach(function (g) {
    var btn = g.querySelector('.nav-group-btn');
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = !g.classList.contains('open');
      closeAll(g);
      g.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    if (canHover) {
      g.addEventListener('pointerenter', function () {
        if (window.innerWidth > 980) closeAll(g);
      });
    }
  });

  document.addEventListener('click', function (e) {
    if (!links.contains(e.target)) closeAll();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAll();
  });
  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeAll();
  });

  /* ---------- active route ---------- */
  var ALIAS = { '/project': '/projects' };
  var path = location.pathname.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  path = ALIAS[path] || path;

  Array.prototype.forEach.call(links.querySelectorAll('a[href]'), function (a) {
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^https?:/i.test(href)) return;
    var url;
    try { url = new URL(href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    var target = url.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
    if (target === path) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
  });

  groups.forEach(function (g) {
    if (g.querySelector('a.active')) g.classList.add('is-active');
  });
})();
