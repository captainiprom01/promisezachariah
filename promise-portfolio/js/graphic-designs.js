/* Supplied Graphic-Designs repository gallery. */
(function () {
  'use strict';
  var host = document.getElementById('graphicGallery');
  if (!host) return;
  var files = [
    '0030b81f45e428f13c74c28bc215a840.webp',
    '1084009b1658ba161035b9f71a66a87f.webp',
    '1327122.webp',
    '1359366.webp',
    '1421762.webp',
    '1427012.webp',
    '1437020.webp',
    '1513419.webp',
    '1523290-1.webp',
    '1660320c506c77a3bb130d8a50b4f764.webp',
    '17cb8c3a40f2a6f40c9b7eb382157af8.webp',
    '34e724ca54a653bdbaeee1411bbb470b.webp',
    '4ec155449f237f3b829564524722b290.webp',
    '4ecb6a70-deca-11f1-b945-99d002452870.webp',
    '64ca5e167547fc0f17e7dafc569b82f6.webp',
    '65326d1bbce6c727e9bd946d5381f26e.webp',
    'FB_IMG_1794920030899.webp',
    'IMG-20261107-WA0107.webp',
    'IMG-20261120-WA0006.webp',
    'Untitled---October-13,-2026-at-14.38.13.webp',
    'da14e1d91835bef03ac0733bdc9d17dd.webp',
    'f876d770-bd74-11f1-aa92-01973a18f6ba.webp',
    'file_00000000e57482108f7c7c89148c9134.webp',
    'file_1791065314017.webp',
    'file_1791214026057-1.webp',
    'file_1794949199131.webp',
    'file_1794959147083.webp'
  ];
  files.forEach(function (file, index) {
    var n = String(index + 1).padStart(2, '0');
    var src = 'assets/graphic-designs/' + file;
    var tile = document.createElement('button');
    tile.className = 'graphic-tile';
    tile.type = 'button';
    tile.setAttribute('data-lightbox', 'graphic-designs');
    tile.setAttribute('data-src', src);
    tile.setAttribute('data-title', 'Graphic design work — ' + n);
    tile.innerHTML = '<img src="' + src + '" alt="Graphic design work ' + n + '" loading="lazy" decoding="async"><span>Graphic design work <b>' + n + '</b></span>';
    host.appendChild(tile);
  });
})();
