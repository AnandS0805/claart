/* CLAART — product page: gallery lightbox */
(function () {
  'use strict';
  var CLAART = window.CLAART;

  CLAART.initPage = function () {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-lb]'));
    var modalEl = document.getElementById('lightbox');
    if (!items.length || !modalEl || !window.bootstrap) return;
    var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    var img = document.getElementById('lb-img');
    var cap = document.getElementById('lb-cap');
    var cur = 0;

    function show(i) {
      cur = (i + items.length) % items.length;
      var it = items[cur];
      img.src = it.dataset.src;
      img.alt = it.dataset.cap + ' — illustrative visual';
      cap.textContent = it.dataset.cap + '  ·  ' + (cur + 1) + ' / ' + items.length;
    }
    items.forEach(function (it, i) {
      it.addEventListener('click', function () { show(i); modal.show(); });
    });
    document.getElementById('lb-prev').addEventListener('click', function () { show(cur - 1); });
    document.getElementById('lb-next').addEventListener('click', function () { show(cur + 1); });
    modalEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
    var x0 = null;
    modalEl.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    modalEl.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    modalEl.addEventListener('hidden.bs.modal', function () { if (items[cur]) items[cur].focus(); });
  };
})();
