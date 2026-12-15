/* Case studies index. */
(function () {
  'use strict';
  var list = document.getElementById('caseList');
  var index = document.getElementById('caseIndex');
  if (!list) return;
  var pz = window.PZ || { ready: Promise.resolve({ caseStudies: [] }), settings: { motion: 'full' } };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  Promise.all([pz.ready, fetch('/api/projects').then(function (r) { return r.json(); })])
    .then(function (res) {
      var knowledge = res[0] || {};
      var projects = (res[1] && res[1].projects) || [];
      var cases = knowledge.caseStudies || [];
      if (!cases.length) {
        list.innerHTML = '<div class="empty-state"><b>Case studies unavailable</b>Please try again shortly.</div>';
        return;
      }
      list.innerHTML = '';
      index.innerHTML = '';
      cases.forEach(function (c, i) {
        var project = projects.find(function (p) { return p.id === c.projectId; });
        var card = el('a', 'case-card reveal');
        card.href = '/project?id=' + encodeURIComponent(c.projectId);
        var media = el('div', 'cc-media');
        if (project && project.video) {
          var video = el('video');
          video.src = project.video; video.poster = project.videoPoster || project.image || ''; video.muted = true; video.loop = true; video.autoplay = true; video.playsInline = true; video.preload = 'metadata';
          video.setAttribute('aria-label', project.title + ' motion preview');
          media.appendChild(video);
        } else if (project && project.image) {
          var img = el('img');
          img.src = project.image;
          img.alt = c.title;
          img.loading = 'lazy';
          media.appendChild(img);
        } else {
          media.innerHTML = '<span class="cc-glyph">' + (project ? project.title.slice(0, 1) : 'C') + '</span>';
        }
        var body = el('div', 'cc-body');
        body.appendChild(el('span', 'case-index-num mono', 'Case study ' + String(i + 1).padStart(2, '0')));
        body.appendChild(el('h3', null, c.title));
        body.appendChild(el('p', null, c.summary));
        var stack = el('div', 'tags');
        (c.stack || []).slice(0, 4).forEach(function (s) { stack.appendChild(el('span', 'tag', s)); });
        stack.style.marginTop = '16px';
        body.appendChild(stack);
        var foot = el('div', 'cc-links');
        foot.appendChild(el('span', 'cc-num', project ? project.title : ''));
        foot.appendChild(el('span', 'cc-num', 'Read the case study →'));
        body.appendChild(foot);
        card.appendChild(media); card.appendChild(body);
        list.appendChild(card);

        var jump = el('a');
        jump.href = '#case-' + c.id;
        jump.appendChild(el('span', 'ci-num', '0' + (i + 1)));
        jump.appendChild(el('b', null, c.title.split('—')[0].trim()));
        jump.appendChild(el('span', null, c.summary));
        jump.addEventListener('click', function (e) {
          e.preventDefault();
          var target = list.children[i];
          if (target) target.scrollIntoView({ behavior: pz.settings.motion === 'off' ? 'auto' : 'smooth', block: 'center' });
        });
        index.appendChild(jump);
      });
    })
    .catch(function () {
      list.innerHTML = '<div class="empty-state"><b>Could not load case studies</b>Please try again shortly.</div>';
    });
})();
