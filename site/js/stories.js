/* CLAART — client stories: featured player, story switcher and walkthrough viewer.
   Videos never download until someone presses play (preload="none"). */
(function () {
  'use strict';
  var CLAART = window.CLAART;

  /* scroll choreography: everything arrives with the scroll, on phones and desktop */
  function motion() {
    if (CLAART.reduced || !window.gsap || !window.ScrollTrigger) return;
    var phone = window.matchMedia('(max-width: 767px)').matches;
    var E = 'power3.out';
    function st(trigger, start) { return { trigger: trigger, start: start || 'top 86%', toggleActions: 'play none none none' }; }

    // featured player rises out of a clipped frame, then the story cards slide in one by one
    var stage = document.querySelector('.s-player');
    if (stage) {
      gsap.from(stage, { clipPath: 'inset(14% 12% 14% 12% round 22px)', scale: 0.9, y: 40, duration: 1.3, ease: E, scrollTrigger: st(stage, 'top 92%') });
      gsap.from(stage.querySelector('.s-video'), { scale: 1.25, duration: 1.8, ease: E, scrollTrigger: st(stage, 'top 92%') });
      gsap.from('.s-seg i', { scaleY: 0, opacity: 0, stagger: 0.12, duration: 0.6, delay: 0.5, ease: E, scrollTrigger: st(stage, 'top 92%') });
      if (!phone) gsap.to(stage, { y: -40, ease: 'none', scrollTrigger: { trigger: '.s-feature', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    }
    gsap.from('.s-item', { x: phone ? 0 : 60, y: phone ? 30 : 0, opacity: 0, stagger: 0.14, duration: 0.9, ease: E, clearProps: 'transform,opacity', scrollTrigger: st('.s-list', 'top 92%') });
    gsap.from('.s-now, .s-lead', { opacity: 0, y: 14, duration: 0.8, delay: 0.3, scrollTrigger: st('.s-list', 'top 95%') });
    gsap.from('.s-trust li', { y: 18, opacity: 0, stagger: 0.1, duration: 0.8, delay: 0.5, ease: E });

    // walkthrough cards: staggered rise + image drifts inside the frame as you scroll
    var cards = gsap.utils.toArray('.reel-li');
    gsap.from(cards, { y: phone ? 0 : 90, x: phone ? 60 : 0, opacity: 0, scale: 0.94, stagger: 0.14, duration: 1.1, ease: E, scrollTrigger: st('.reels', 'top 88%'), onComplete: function () { var r = document.querySelector('.reels'); if (r) r.dispatchEvent(new Event('scroll')); } });
    gsap.utils.toArray('.reel img').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -2.5, scale: 1.05 }, { yPercent: 2.5, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.from('.s-walk__lead', { opacity: 0, y: 16, duration: 0.9, scrollTrigger: st('.s-walk__lead', 'top 92%') });

    gsap.from('.s-insta__cta', { y: 40, opacity: 0, scale: 0.96, duration: 1, ease: E, clearProps: 'transform,opacity', scrollTrigger: st('.s-insta', 'top 75%') });
    var bobs = [], phoneFan = window.matchMedia('(max-width: 767px)').matches;
    function startBobs() {
      // a slow float on the GPU (transform), one card at a time so they never move in step
      if (bobs.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.utils.toArray('.s-insta__fan img').forEach(function (img, i) {
        bobs.push(gsap.to(img, { y: phoneFan ? -9 : -14, duration: 2.6 + i * 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.45, force3D: true }));
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { bobs.forEach(function (t) { t.paused(!es[0].isIntersecting); }); }).observe(document.querySelector('.s-insta'));
      }
    }
    gsap.from('.s-insta__fan img', { y: 80, opacity: 0, stagger: 0.15, duration: 1.1, ease: E, clearProps: 'transform,opacity', scrollTrigger: st('.s-insta', 'top 75%'), onComplete: startBobs });
    gsap.from('.s-insta .lead-text', { y: 18, opacity: 0, duration: 0.9, scrollTrigger: st('.s-insta', 'top 75%') });

    // instagram band: the photo fan leans toward the pointer (desktop with a mouse only)
    if (window.matchMedia('(min-width: 768px) and (hover: hover)').matches) {
      var band = document.querySelector('.s-insta'), fan = band && band.querySelector('.s-insta__fan');
      if (fan) {
        var qx = gsap.quickTo(fan, 'x', { duration: 0.9, ease: 'power3.out' }), qy = gsap.quickTo(fan, 'y', { duration: 0.9, ease: 'power3.out' });
        var qr = gsap.quickTo(fan, 'rotationY', { duration: 0.9, ease: 'power3.out' });
        band.addEventListener('mousemove', function (e) {
          var r = band.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
          qx(nx * -34); qy(ny * -22); qr(nx * 14);
        });
        band.addEventListener('mouseleave', function () { qx(0); qy(0); qr(0); });
      }
    }

    // closing call to action
    gsap.from('.s-cta .lead-text, .s-cta .btn-row > *', { y: 26, opacity: 0, stagger: 0.12, duration: 0.9, ease: E, scrollTrigger: st('.s-cta', 'top 70%') });
    gsap.fromTo('.s-cta', { backgroundPositionY: '0%' }, { backgroundPositionY: '100%', ease: 'none', scrollTrigger: { trigger: '.s-cta', start: 'top bottom', end: 'bottom top', scrub: true } });

    // phones: the swipe row scales the card at the centre, like a coverflow
    var row = document.querySelector('.reels');
    if (row && phone) {
      var busy = false;
      var paint = function () {
        busy = false;
        var rc = row.getBoundingClientRect(), mid = rc.left + rc.width / 2;
        cards.forEach(function (c) {
          var b = c.getBoundingClientRect(), d = Math.min(1, Math.abs(b.left + b.width / 2 - mid) / (rc.width * 0.6));
          c.style.setProperty('scale', (1 - d * 0.09).toFixed(3));
          c.style.setProperty('opacity', (1 - d * 0.35).toFixed(3));
        });
      };
      row.addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(paint); } }, { passive: true });
      paint();
    }
  }

  /* silent looping previews on the cards: they make each thumbnail feel like a live reel.
     Only cards that are on screen (and, on phones, only the one in the middle) are ever playing. */
  function previews() {
    var vids = Array.prototype.slice.call(document.querySelectorAll('.reel__prev'));
    if (!vids.length || CLAART.reduced || !('IntersectionObserver' in window)) return;
    var phone = window.matchMedia('(max-width: 767px)');
    var visible = new Set();
    var modalOpen = function () { return document.body.classList.contains('modal-open'); };
    function go(v, on) {
      var card = v.closest('.reel');
      if (on && !modalOpen()) {
        if (!v.src) { v.src = v.dataset.src; }
        var p = v.play(); if (p && p.then) p.then(function () { v.classList.add('is-on'); card && card.classList.add('is-live'); }).catch(function () {});
      } else { v.pause(); v.classList.remove('is-on'); card && card.classList.remove('is-live'); }
    }
    function pick() {
      var list = vids.filter(function (v) { return visible.has(v); });
      var chosen = list;
      if (phone.matches && list.length) {
        var mid = window.innerWidth / 2, best = null, bd = 1e9;
        list.forEach(function (v) { var r = v.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = v; } });
        chosen = [best];
      }
      vids.forEach(function (v) { go(v, chosen.indexOf(v) > -1); });
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
      pick();
    }, { threshold: 0.6 });
    vids.forEach(function (v) { io.observe(v); });
    var row = document.querySelector('.reels'), t;
    if (row) row.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(pick, 120); }, { passive: true });
    document.addEventListener('shown.bs.modal', pick);
    document.addEventListener('hidden.bs.modal', pick);
  }

  CLAART.initPage = function () {
    motion();
    previews();
    var player = document.querySelector('[data-player]');
    var video = player && player.querySelector('.s-video');
    var playBtn = player && player.querySelector('.s-play');
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-story]'));

    function pauseAll(except) {
      document.querySelectorAll('video').forEach(function (v) { if (v !== except && !v.paused) v.pause(); });
    }

    /* ---- featured player ---- */
    if (video && playBtn) {
      var segs = Array.prototype.slice.call(player.querySelectorAll('.s-seg i'));
      var cur0 = 0;
      var play = function () { pauseAll(video); video.controls = true; var p = video.play(); if (p && p.catch) p.catch(function () {}); };

      function paintSegs(frac) {
        segs.forEach(function (g, n) { g.style.setProperty('--f', n < cur0 ? 1 : n === cur0 ? frac : 0); });
        if (items[cur0]) items[cur0].style.setProperty('--p', (frac * 100).toFixed(1) + '%');
      }
      var prev = player.querySelector('.s-prev');
      function startPrev(it) {
        if (!prev || CLAART.reduced) return;
        prev.classList.remove('is-on');
        prev.poster = it.dataset.poster;
        prev.src = it.dataset.prev;
        var p = prev.play(); if (p && p.then) p.then(function () { prev.classList.add('is-on'); }).catch(function () {});
      }
      if (prev && items[0] && 'IntersectionObserver' in window) {
        var first = true;
        new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            if (e.isIntersecting && video.paused && !player.classList.contains('is-playing')) { if (first || !prev.src) { first = false; startPrev(items[cur0]); } else prev.play().catch(function () {}); }
            else prev.pause();
          });
        }, { threshold: 0.4 }).observe(player);
      }
      var amb = document.querySelector('.s-ambient');
      function setNow(it, n) {
        var q = function (k) { return document.querySelector('[data-now-' + k + ']'); };
        var nn = q('n'), tt = q('t'), tg = q('tag'), du = q('dur');
        if (nn) nn.textContent = '0' + (n + 1);
        if (tt) tt.innerHTML = it.dataset.title;
        if (tg) tg.innerHTML = it.dataset.tag;
        if (du) du.textContent = it.dataset.dur;
        var box = document.querySelector('.s-now');
        if (box) { box.classList.remove('is-in'); void box.offsetWidth; box.classList.add('is-in'); }
        if (amb) { amb.style.opacity = 0; setTimeout(function () { amb.style.backgroundImage = 'url(' + it.dataset.poster + ')'; amb.style.opacity = ''; }, 350); }
      }
      var pv = document.querySelector('[data-prev]'), nx = document.querySelector('[data-next]');
      if (pv) pv.addEventListener('click', function () { select(cur0 - 1, true); });
      if (nx) nx.addEventListener('click', function () { select(cur0 + 1, true); });
      function select(i, autoplay) {
        cur0 = (i + items.length) % items.length;
        var it = items[cur0];
        items.forEach(function (o) { o.classList.toggle('is-on', o === it); o.style.setProperty('--p', '0%'); });
        player.classList.remove('is-playing');
        video.controls = false;
        startPrev(it);
        video.poster = it.dataset.poster;
        video.src = it.dataset.src;
        video.setAttribute('aria-label', it.dataset.title);
        paintSegs(0);
        setNow(it, cur0);
        player.classList.add('is-swap');
        setTimeout(function () { player.classList.remove('is-swap'); }, 450);
        if (autoplay) play();
      }

      playBtn.addEventListener('click', play);
      video.addEventListener('play', function () { player.classList.add('is-playing'); if (prev) { prev.pause(); prev.classList.remove('is-on'); } });
      video.addEventListener('timeupdate', function () { if (video.duration) paintSegs(video.currentTime / video.duration); });
      video.addEventListener('ended', function () { if (cur0 < items.length - 1) select(cur0 + 1, true); else { player.classList.remove('is-playing'); video.controls = false; startPrev(items[cur0]); } });   // roll straight into the next story
      video.addEventListener('click', function () { if (!video.controls) play(); });
      items.forEach(function (it, i) {
        it.addEventListener('click', function () {
          select(i, true);
          // only scroll if the player has drifted out of view
          var r = player.getBoundingClientRect();
          if (r.top < 70 || r.bottom > window.innerHeight) {
            var top = r.top + window.pageYOffset - 90;
            if (CLAART.lenis) CLAART.lenis.scrollTo(top); else window.scrollTo({ top: top, behavior: 'smooth' });
          }
        });
      });

      // swipe the video left / right to change story (phones)
      var sx = 0, sy = 0, tracking = false;
      player.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; tracking = true; }, { passive: true });
      player.addEventListener('touchend', function (e) {
        if (!tracking) return; tracking = false;
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) select(cur0 + (dx < 0 ? 1 : -1), true);
      }, { passive: true });

      // stop playback when the player scrolls out of view
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (!e.isIntersecting && !video.paused) video.pause(); });
        }, { threshold: 0.1 }).observe(player);
      }
      paintSegs(0);
      if (amb && items[0]) amb.style.backgroundImage = 'url(' + items[0].dataset.poster + ')';
    }

    /* ---- walkthrough viewer ---- */
    var reels = Array.prototype.slice.call(document.querySelectorAll('[data-reel]'));
    var modalEl = document.getElementById('vmodal');
    if (!reels.length || !modalEl || !window.bootstrap) return;
    var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    var mv = document.getElementById('vm-video');
    var cap = document.getElementById('vm-cap');
    var cur = 0;

    function show(i) {
      cur = (i + reels.length) % reels.length;
      var r = reels[cur];
      mv.poster = r.querySelector('img').getAttribute('src');
      mv.src = r.dataset.src;
      cap.textContent = r.dataset.title.replace(/&amp;/g, '&') + '  ·  ' + (cur + 1) + ' / ' + reels.length;
      var p = mv.play(); if (p && p.catch) p.catch(function () {});
    }
    reels.forEach(function (r, i) {
      r.addEventListener('click', function () { pauseAll(); modal.show(); show(i); });
    });
    document.getElementById('vm-prev').addEventListener('click', function () { show(cur - 1); });
    document.getElementById('vm-next').addEventListener('click', function () { show(cur + 1); });
    mv.addEventListener('ended', function () { if (cur < reels.length - 1) show(cur + 1); });
    modalEl.addEventListener('hidden.bs.modal', function () { mv.pause(); mv.removeAttribute('src'); mv.load(); });
    var ring = null;
    modalEl.addEventListener('pointermove', function (e) {
      ring = ring || document.querySelector('.cursor-ring');
      if (!ring) return;
      var out = e.target === modalEl || e.target.classList.contains('modal-dialog');
      ring.classList.toggle('is-view', out);
      var sp = ring.querySelector('span'); if (sp) sp.textContent = out ? 'Close' : 'View';
    });
    modalEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  };
})();
