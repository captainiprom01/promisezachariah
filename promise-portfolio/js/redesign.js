(function () {
  'use strict';
  var hero = document.querySelector('.wp-hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return;
  var ease = 'cubic-bezier(.2,.8,.2,1)';

  /* headline arrives word by word */
  var h1 = hero.querySelector('h1'), words = h1.textContent.trim().split(/\s+/);
  h1.setAttribute('aria-label', words.join(' '));
  h1.textContent = '';
  words.forEach(function (w, i) {
    var s = document.createElement('span');
    s.className = 'wp-word'; s.setAttribute('aria-hidden', 'true'); s.textContent = w;
    h1.append(s, ' ');
    s.animate([{opacity: 0, transform: 'translateY(.8em) rotate(6deg)'}, {opacity: 1, transform: 'none'}], {duration: 700, delay: i * 90, easing: ease, fill: 'backwards'});
  });

  /* portrait assembles from 12 panes of the untouched photo */
  var fig = hero.querySelector('.wp-portrait'), img = fig.querySelector('img');
  function assemble() {
    var box = document.createElement('div'), done = [];
    box.className = 'wp-panes'; box.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 12; i++) {
      var c = i % 3, r = Math.floor(i / 3), p = img.cloneNode();
      p.alt = '';
      p.style.clipPath = 'inset(' + r * 25 + '% ' + (2 - c) * 33.333 + '% ' + (3 - r) * 25 + '% ' + c * 33.333 + '%)';
      box.append(p);
      done.push(p.animate([{opacity: 0, transform: 'translate(' + (c - 1) * 90 + 'px,' + (r - 1.5) * 70 + 'px)'}, {opacity: 1, transform: 'none'}], {duration: 900, delay: 250 + i * 70, easing: ease, fill: 'both'}).finished);
    }
    img.style.visibility = 'hidden';
    fig.append(box);
    Promise.all(done).then(function () { img.style.visibility = ''; box.remove(); });
  }
  if (img.complete) assemble(); else img.addEventListener('load', assemble, {once: true});

  /* grid lights up and portrait leans toward the pointer */
  hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    hero.style.setProperty('--x', x + 'px');
    hero.style.setProperty('--y', y + 'px');
    if (e.pointerType === 'mouse') fig.style.transform = 'perspective(900px) rotateY(' + (x / r.width - .5) * 10 + 'deg) rotateX(' + (.5 - y / r.height) * 8 + 'deg)';
  });
  hero.addEventListener('pointerleave', function () { fig.style.transform = ''; });
})();
