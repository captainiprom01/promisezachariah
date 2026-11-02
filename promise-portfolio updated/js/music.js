/* Music player: Mix / Trending / Lo-fi, 30-second Apple Music previews from /api/music, refreshed hourly */
(function () {
  'use strict';
  var API = '/api/music?src=', HOUR = 3600000;
  var SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  var ICON = {
    play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6 6l9 6-9 6zM16 6h2v12h-2z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M18 6l-9 6 9 6zM6 6h2v12H6z"/></svg>'
  };
  var PLAN = ['trending', 'trending', 'trending', 'lofi', 'lofi', 'lofi']; // Mix: ~90s of hits, ~90s of lo-fi, repeat
  var st = { src: 'mix', vol: 35 };
  try {
    var sv = JSON.parse(localStorage.getItem('pz-music') || '{}');
    if (['mix', 'trending', 'lofi'].indexOf(sv.src) > -1) st.src = sv.src;
    if (typeof sv.vol === 'number') st.vol = Math.max(0, Math.min(100, sv.vol));
  } catch (e) { /* storage blocked */ }
  function save() { try { localStorage.setItem('pz-music', JSON.stringify(st)); } catch (e) { /* ignore */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var lists = { trending: [], lofi: [] }, ptr = { trending: 0, lofi: 0 }, hist = [];
  var cur = null, started = false, playing = false, unlocked = false, mixPos = 0, fails = 0, lastLoad = 0, updated = '';
  var audio = new Audio(); audio.preload = 'auto';

  var root = document.createElement('div'); root.className = 'music fresh'; root.id = 'music';
  root.innerHTML =
    '<button class="music-pill" id="muPill" aria-expanded="false" aria-controls="muPanel" aria-label="Open music player"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="music-label">Play music</span></button>' +
    '<div class="music-panel" id="muPanel" role="region" aria-label="Music player" hidden>' +
    '<div class="m-now"><img class="m-art" alt="" width="56" height="56"><div class="m-meta"><span class="m-tag">Ready</span><b class="m-title" aria-live="polite">Tap play to start</b><span class="m-artist"></span></div></div>' +
    '<div class="m-ctl"><button data-a="prev" aria-label="Previous song">' + ICON.prev + '</button><button class="m-play" data-a="play" aria-label="Play">' + ICON.play + '</button><button data-a="next" aria-label="Next song">' + ICON.next + '</button></div>' +
    '<div class="m-src" role="group" aria-label="Music source"><button data-s="mix">Mix</button><button data-s="trending">Trending</button><button data-s="lofi">Lo-fi</button></div>' +
    '<label class="m-vol">Volume<input type="range" min="0" max="100" aria-label="Volume"></label>' +
    '<p class="m-note"><span class="m-msg" hidden></span>30-second previews from Apple Music, refreshed every hour. <span class="m-upd"></span> <a class="m-link" target="_blank" rel="noopener noreferrer" hidden>Open full song ↗</a></p></div>';
  document.body.appendChild(root);
  function q(s) { return root.querySelector(s); }
  var el = { pill: q('#muPill'), panel: q('#muPanel'), art: q('.m-art'), title: q('.m-title'), artist: q('.m-artist'), tag: q('.m-tag'), play: q('.m-play'), msg: q('.m-msg'), link: q('.m-link'), upd: q('.m-upd'), vol: q('input') };
  el.vol.value = st.vol;

  function say(t) { el.msg.hidden = !t; el.msg.textContent = t ? t + ' ' : ''; }
  function ui() {
    root.classList.toggle('playing', playing); root.classList.toggle('started', started);
    if (started) root.classList.remove('fresh');
    el.play.innerHTML = playing ? ICON.pause : ICON.play; el.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    el.pill.setAttribute('aria-label', 'Music player' + (playing ? ' (playing)' : ''));
    Array.prototype.forEach.call(root.querySelectorAll('[data-s]'), function (b) { b.classList.toggle('on', b.dataset.s === st.src); });
    if (cur) {
      el.title.textContent = cur.title; el.artist.textContent = cur.artist; el.tag.textContent = cur._s === 'lofi' ? 'Lo-fi' : 'Trending';
      el.art.src = cur.art; el.link.href = cur.url; el.link.hidden = !cur.url;
    }
    el.upd.textContent = updated ? 'Updated ' + updated + '.' : '';
  }

  function setMeta(t) {
    if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
    navigator.mediaSession.metadata = new window.MediaMetadata({ title: t.title, artist: t.artist, artwork: [{ src: t.art, sizes: '300x300', type: 'image/jpeg' }] });
  }

  function load(name) {
    return fetch(API + name).then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.tracks || !j.tracks.length) throw new Error('empty');
      lists[name] = shuffle(j.tracks.slice()); ptr[name] = 0;
      var d = new Date(j.updated); updated = isNaN(d) ? updated : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return true;
    });
  }
  function loadAll() {
    lastLoad = Date.now();
    return Promise.all([load('trending').catch(function () { return false; }), load('lofi').catch(function () { return false; })]);
  }

  function pick() {
    var name = st.src === 'mix' ? PLAN[mixPos++ % PLAN.length] : st.src, l = lists[name];
    if (!l.length) { var other = name === 'trending' ? 'lofi' : 'trending'; if (st.src !== 'mix' || !lists[other].length) return null; name = other; l = lists[other]; }
    var t = l[ptr[name]++ % l.length]; t._s = name; return t;
  }
  function playTrack(t) {
    cur = t; hist.push(t); if (hist.length > 40) hist.shift();
    audio.src = t.preview; audio.volume = 0; playing = true; setMeta(t); ui();
    var p = audio.play();
    if (p && p.catch) p.catch(function () { playing = false; say('Tap play to start the music.'); ui(); });
  }
  function next() {
    var t = pick();
    if (!t) { audio.pause(); playing = false; say('Music is unavailable right now. Try again in a moment.'); ui(); return; }
    playTrack(t);
  }
  function unlock() { // lets the audio element play later, after the network request finishes
    if (unlocked) return; unlocked = true; audio.src = SILENT;
    var p = audio.play(); if (p && p.catch) p.catch(function () { unlocked = false; });
  }
  function toggle() {
    unlock();
    if (!started) {
      started = true; say(''); el.tag.textContent = 'Loading'; el.title.textContent = 'Finding songs…'; ui();
      loadAll().then(function (r) {
        if (!r[0] && !r[1]) { started = false; el.tag.textContent = 'Ready'; el.title.textContent = 'Tap play to start'; say('Music is unavailable right now. Try again in a moment.'); ui(); return; }
        next();
      });
      return;
    }
    if (playing) { audio.pause(); playing = false; }
    else if (cur) { playing = true; var p = audio.play(); if (p && p.catch) p.catch(function () { playing = false; ui(); }); }
    else next();
    ui();
  }
  function prev() {
    if (audio.currentTime > 3 || hist.length < 2) { audio.currentTime = 0; return; }
    hist.pop(); playTrack(hist.pop());
  }

  audio.addEventListener('ended', next);
  audio.addEventListener('playing', function () { fails = 0; });
  audio.addEventListener('error', function () {
    if (!cur || !playing) return;
    if (++fails < 6) setTimeout(next, 300); else { playing = false; say('Could not play right now.'); ui(); }
  });
  setInterval(function () { // gentle fade in / out around each 30-second clip
    if (!playing || !cur) return;
    var d = audio.duration; if (!isFinite(d) || d <= 0) d = 30;
    var t = audio.currentTime, f = Math.min(1, t / 0.9, Math.max(0, d - t) / 0.9);
    audio.volume = Math.max(0, Math.min(1, st.vol / 100 * f));
  }, 100);
  setInterval(function () { if (started) loadAll(); }, HOUR); // hourly refresh of both lists
  document.addEventListener('visibilitychange', function () { if (!document.hidden && started && Date.now() - lastLoad > HOUR) loadAll(); });

  if ('mediaSession' in navigator) {
    [['play', function () { if (!playing) toggle(); }], ['pause', function () { if (playing) toggle(); }], ['nexttrack', function () { if (started) next(); }], ['previoustrack', prev]].forEach(function (h) {
      try { navigator.mediaSession.setActionHandler(h[0], h[1]); } catch (e) { /* unsupported */ }
    });
  }

  function openPanel(open) { var o = open === undefined ? el.panel.hidden : open; el.panel.hidden = !o; el.pill.setAttribute('aria-expanded', String(o)); }
  el.pill.addEventListener('click', function () { if (!started) { openPanel(true); toggle(); } else openPanel(); });
  root.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-a]'), s = e.target.closest && e.target.closest('[data-s]');
    if (a) { var k = a.dataset.a; if (k === 'play') toggle(); else if (k === 'next') { if (started) next(); else toggle(); } else if (k === 'prev') prev(); }
    if (s) { st.src = s.dataset.s; mixPos = 0; save(); ui(); if (started) next(); }
  });
  el.vol.addEventListener('input', function () { st.vol = +el.vol.value; save(); });
  document.addEventListener('click', function (e) { if (!el.panel.hidden && !root.contains(e.target)) openPanel(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !el.panel.hidden) openPanel(false); });

  window.pzMusic = {
    toggle: function () { openPanel(true); toggle(); },
    next: function () { openPanel(true); if (started) next(); else toggle(); },
    state: function () { return { started: started, playing: playing, src: st.src, track: cur && cur.title, trending: lists.trending.length, lofi: lists.lofi.length }; }
  };
  ui();
})();
