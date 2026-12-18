/* Dedicated Visual Archive collection page. */
(function () {
  'use strict';
  var root = document.getElementById('archiveRoot');
  if (!root) return;

  var COLLECTIONS = [
    { id: 'celebration', title: 'Celebration stories', category: 'Portrait-led graphics', desc: 'Birthday, wedding and anniversary compositions built around people, colour and occasion.', items: [0, 2, 3, 5, 7, 8, 10, 11, 14, 16, 18, 20, 23, 25, 26, 30] },
    { id: 'campaigns', title: 'Campaign & event posters', category: 'Public-facing graphics', desc: 'Bold poster compositions for events, campaigns and moments that need to be seen quickly.', items: [4, 6, 13, 17, 19, 21] },
    { id: 'identity', title: 'Identity & promotion', category: 'Brand communication', desc: 'Identity studies, profile pieces and promotional layouts that give a message a visual system.', items: [1, 9, 12, 15, 22, 24, 27, 28, 29] },
  ];
  var collectionId = new URLSearchParams(location.search).get('collection') || 'celebration';

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function makeTag(text, active, onClick) {
    var tag = el('button', 'archive-meta-tag' + (active ? ' active' : ''), text);
    tag.type = 'button';
    tag.setAttribute('aria-pressed', active ? 'true' : 'false');
    tag.addEventListener('click', onClick);
    return tag;
  }
  function setMeta(p, album) {
    document.title = album.title + ' — The Visual Archive — Promise Captain Zachariah';
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', album.desc + ' Graphic design archive by Promise Captain Zachariah.');
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = new URL('/archive?collection=' + album.id, location.origin).href;
    var ogTitle = document.querySelector('meta[property="og:title"]');
    var ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogTitle) ogTitle.setAttribute('content', album.title + ' — The Visual Archive');
    if (ogDescription) ogDescription.setAttribute('content', album.desc);
  }
  function notFound() {
    root.innerHTML = '<div class="wrap archive-error"><div class="eyebrow">The Visual Archive</div><h1>Collection unavailable.</h1><p>The requested archive collection could not be found.</p><a class="btn btn-primary" href="project?id=graphic-designs">Return to archive index</a></div>';
  }

  Promise.all([
    fetch('/api/projects').then(function (r) { return r.json(); }),
    PZ.ready,
  ]).then(function (res) {
    var project = ((res[0] && res[0].projects) || []).find(function (p) { return p.id === 'graphic-designs'; });
    var album = COLLECTIONS.find(function (x) { return x.id === collectionId; });
    if (!project || !album) return notFound();
    setMeta(project, album);
    render(project, album);
  }).catch(notFound);

  function render(project, album) {
    var all = (project.gallery && project.gallery.collection) || [];
    var items = album.items.map(function (i) { return { item: all[i], index: i }; }).filter(function (x) { return x.item; });
    var rootWrap = el('div', 'archive-page');
    var hero = el('header', 'archive-page-hero');
    var top = el('div', 'wrap');
    var back = el('a', 'back', '← The Visual Archive'); back.href = 'project?id=graphic-designs'; top.appendChild(back);
    var eyebrow = el('div', 'eyebrow', 'Collection / ' + album.category); top.appendChild(eyebrow);
    var title = el('h1', null, album.title); top.appendChild(title);
    var intro = el('p', 'archive-page-intro', album.desc); top.appendChild(intro);
    var stats = el('div', 'archive-page-stats'); stats.innerHTML = '<span><b>' + items.length + '</b> works</span><span><b>03</b> curated collections</span><span><b>∞</b> visual notes</span>'; top.appendChild(stats);
    hero.appendChild(top); rootWrap.appendChild(hero);

    var main = el('main', 'wrap archive-page-main');
    var toolbar = el('div', 'archive-toolbar');
    var toolbarLabel = el('span', 'mono', 'INTERACTIVE INDEX'); toolbar.appendChild(toolbarLabel);
    var tagBar = el('div', 'archive-tag-bar'); toolbar.appendChild(tagBar);
    main.appendChild(toolbar);
    var gallery = el('div', 'archive-gallery archive-page-gallery'); main.appendChild(gallery);
    var footer = el('div', 'archive-page-footer');
    footer.appendChild(el('p', null, 'Each tile is retained as supplied from the public Graphic-Designs repository. The tags describe archive structure, not invented client metadata.'));
    var source = el('a', null, 'View source repository ↗'); source.href = 'https://github.com/captainiprom01/Graphic-Designs'; source.target = '_blank'; source.rel = 'noopener noreferrer'; footer.appendChild(source); main.appendChild(footer);
    rootWrap.appendChild(main);
    root.innerHTML = ''; root.appendChild(rootWrap);

    var currentTag = 'all';
    var tagNames = ['all', 'Graphic design', 'Supplied archive', album.category];
    tagNames.forEach(function (tagName) {
      var label = tagName === 'all' ? 'All works' : tagName;
      var control = makeTag(label, tagName === 'all', function () { currentTag = tagName; update(); });
      tagBar.appendChild(control);
    });

    function itemTags(entry) {
      return ['Graphic design', 'Supplied archive', album.category, 'Index ' + String(entry.index + 1).padStart(2, '0')];
    }
    function matches(entry) { return currentTag === 'all' || itemTags(entry).indexOf(currentTag) > -1; }
    function update() {
      tagBar.querySelectorAll('button').forEach(function (button) {
        var active = (button.textContent === 'All works' ? 'all' : button.textContent) === currentTag;
        button.classList.toggle('active', active); button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      gallery.innerHTML = '';
      items.filter(matches).forEach(function (entry, position) {
        var item = entry.item;
        var tile = el('article', 'archive-item archive-item-rich'); tile.style.setProperty('--archive-index', position);
        var imageButton = el('button', 'archive-artwork'); imageButton.type = 'button'; imageButton.setAttribute('data-lightbox', 'archive-' + album.id); imageButton.setAttribute('data-src', item.src); imageButton.setAttribute('data-title', item.title + ' — ' + item.desc); imageButton.setAttribute('aria-label', 'Open ' + item.title);
        var image = el('img'); image.src = item.src; image.alt = item.title; image.loading = position < 3 ? 'eager' : 'lazy'; image.decoding = 'async';
        image.addEventListener('load', function () { var format = image.naturalWidth >= image.naturalHeight ? 'Landscape format' : 'Portrait format'; imageButton.dataset.format = format; var formatNode = tile.querySelector('.archive-meta-fact'); if (formatNode) formatNode.textContent = format; });
        imageButton.appendChild(image); tile.appendChild(imageButton);
        var info = el('div', 'archive-item-info');
        var line = el('div', 'archive-item-line'); line.appendChild(el('strong', null, item.title)); line.appendChild(el('span', 'mono', 'ARCHIVE ' + String(entry.index + 1).padStart(2, '0'))); info.appendChild(line);
        var tags = el('div', 'archive-item-tags');
        itemTags(entry).slice(0, 3).forEach(function (tag) { tags.appendChild(makeTag(tag, currentTag === tag, function () { currentTag = tag; update(); })); });
        var format = el('span', 'archive-meta-fact', 'Format pending'); format.dataset.format = ''; tags.appendChild(format); info.appendChild(tags);
        tile.appendChild(info); gallery.appendChild(tile);
      });
    }
    update();
  }
})();
