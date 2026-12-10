/* CLAART — shared behaviour for every page
   Smooth scroll (Lenis) + GSAP ScrollTrigger reveals, header, anchors, WhatsApp links */
(function () {
  'use strict';
  // on phones the animation follows the finger exactly; the smoothing catch-up used on desktop feels like lag on touch
  var SCRUB = function (d) { return window.matchMedia('(max-width: 767px)').matches ? true : d; };

  var CLAART = (window.CLAART = window.CLAART || {});
  var root = document.documentElement;

  // ---- business contact (verified by owner) ----
  CLAART.phone = '+919687700895';
  CLAART.phoneDisplay = '096877 00895';
  CLAART.waNumber = '919687700895';
  CLAART.waLink = function (msg) {
    return 'https://wa.me/' + CLAART.waNumber + (msg ? '?text=' + encodeURIComponent(msg) : '');
  };

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  CLAART.reduced = reduced || !hasGsap;
  root.classList.remove('no-js');
  root.classList.add('js', CLAART.reduced ? 'reduced' : 'motion');

  // ---- WhatsApp + tel links (data attributes so the number lives in one place) ----
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = CLAART.waLink(a.getAttribute('data-wa') || 'Hi CLAART, I would like to know more.');
    a.target = '_blank';
    a.rel = 'noopener';
  });
  document.querySelectorAll('[data-tel]').forEach(function (a) {
    a.href = 'tel:' + CLAART.phone;
    if (!a.textContent.trim()) a.textContent = CLAART.phoneDisplay;
  });
  var yr = document.querySelectorAll('[data-year]');
  yr.forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // ---- header hide / show ----
  var header = document.querySelector('.site-header');
  var lastY = 0;
  function onScrollHeader(y) {
    if (!header) return;
    header.classList.toggle('is-scrolled', y > 40);
    var menuOpen = document.querySelector('.offcanvas.show');
    if (!menuOpen) header.classList.toggle('is-hidden', y > lastY && y > 400);
    lastY = y;
  }

  // ---- smooth scroll ----
  var lenis = null;
  if (!CLAART.reduced && typeof window.Lenis !== 'undefined' && !window.matchMedia('(pointer: coarse)').matches) { // touch screens already scroll natively; Lenis only added work per frame there
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', function (e) {
      window.ScrollTrigger.update();
      onScrollHeader(e.scroll);
    });
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  } else {
    window.addEventListener('scroll', function () { onScrollHeader(window.scrollY); }, { passive: true });
  }
  CLAART.lenis = lenis;

  // stop smooth scroll while menu / modals are open
  document.addEventListener('show.bs.offcanvas', function () { lenis && lenis.stop(); });
  document.addEventListener('hidden.bs.offcanvas', function () { lenis && lenis.start(); });
  document.addEventListener('show.bs.modal', function () { lenis && lenis.stop(); });
  document.addEventListener('hidden.bs.modal', function () { lenis && lenis.start(); });

  // ---- in-page anchors ----
  CLAART.scrollTo = function (target) {
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return false;
    if (lenis) { lenis.start(); lenis.scrollTo(el, { offset: 0, duration: 1.4 }); }
    else el.scrollIntoView({ behavior: CLAART.reduced ? 'auto' : 'smooth' });
    return true;
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href*="#"]');
    if (!a) return;
    var url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash || url.hash === '#') return;
    var el = document.querySelector(url.hash);
    if (!el) return;
    e.preventDefault();
    var oc = a.closest('.offcanvas');
    if (oc && window.bootstrap) {
      var inst = bootstrap.Offcanvas.getInstance(oc);
      oc.addEventListener('hidden.bs.offcanvas', function h() {
        oc.removeEventListener('hidden.bs.offcanvas', h);
        CLAART.scrollTo(el);
      });
      inst && inst.hide();
    } else {
      CLAART.scrollTo(el);
    }
    history.replaceState(null, '', url.hash);
  });

  // after load, honour a hash coming from another page (pins change offsets)
  CLAART.afterReady = function () {
    if (hasGsap) {
      var t = 0, lastScroll = 0;
      window.addEventListener('scroll', function () { lastScroll = Date.now(); }, { passive: true });
      // a refresh re-measures every pin (100-200 ms): never do it while the visitor is scrolling
      var refresh = function () {
        clearTimeout(t);
        t = setTimeout(function () {
          if (Date.now() - lastScroll < 400) return refresh();
          ScrollTrigger.refresh();
        }, 250);
      };
      // lazy images sit in fixed-ratio frames, so their arrival cannot move anything
      document.querySelectorAll('img:not([loading="lazy"])').forEach(function (img) {
        if (!img.complete) img.addEventListener('load', refresh, { once: true });
      });
      window.addEventListener('load', refresh, { once: true });
    }
    if (location.hash && document.querySelector(location.hash)) {
      setTimeout(function () {
        if (lenis) lenis.scrollTo(location.hash, { immediate: true });
        else document.querySelector(location.hash).scrollIntoView();
      }, 60);
    }
  };

  // ---- back to top (works with or without smooth scroll) ----
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-top]')) return;
    if (lenis) { lenis.start(); lenis.scrollTo(0, { duration: 2 }); }
    else window.scrollTo({ top: 0, behavior: CLAART.reduced ? 'auto' : 'smooth' });
  });

  // ---- mobile quick-contact bar: shows after the hero, steps aside for the footer ----
  (function () {
    var bar = document.querySelector('.m-bar');
    if (!bar) return;
    var foot = document.querySelector('.site-footer');
    var footIn = false;
    if (foot && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { footIn = es[0].isIntersecting; tick(); }, { rootMargin: '0px 0px -10% 0px' }).observe(foot);
    }
    function tick() { bar.classList.toggle('is-on', window.scrollY > window.innerHeight * .6 && !footIn); }
    window.addEventListener('scroll', tick, { passive: true });
    tick();
  })();

  // ---- mobile swipe rows: they play by themselves, you can still swipe to take over ----
  CLAART.initSwipe = function () {
    if (CLAART.reduced) return;
    var phone = window.matchMedia('(max-width: 767px)');
    var rows = [['.walk__room', 3200, 'window'], ['.h-track', 3000, 'coverflow'], ['.wseq__stage', 3600, 'fold'], ['.mosaic', 3400, 'polaroid'], ['.next-coll', 3000, 'lift']];
    rows.forEach(function (cfg) {
      var row = document.querySelector(cfg[0]);
      if (!row) return;
      // skip children that are display:none on phones (e.g. the desktop-only intro card)
      var items = Array.prototype.slice.call(row.children).filter(function (el) {
        return !(el.classList.contains('h-intro') || el.classList.contains('swipe-dots'));
      });
      if (items.length < 2) return;
      row.classList.add('swipe-row', 'fx-' + cfg[2]);
      row.style.setProperty('--dur', cfg[1] + 'ms');

      // progress dots
      var dotsWrap = document.createElement('div');
      dotsWrap.className = 'swipe-dots'; dotsWrap.setAttribute('aria-hidden', 'true');
      items.forEach(function () { dotsWrap.appendChild(document.createElement('i')); });
      row.parentNode.insertBefore(dotsWrap, row.nextSibling);
      var dots = dotsWrap.children;

      var cur = 0, timer = null, inView = false, paused = false, resume = 0, raf = 0, applied = false;
      function stepPx() { return items[1].offsetLeft - items[0].offsetLeft; }
      function index() {
        var max = row.scrollWidth - row.clientWidth;
        if (max > 0 && row.scrollLeft >= max - 4) return items.length - 1;
        return Math.max(0, Math.min(items.length - 1, Math.round(row.scrollLeft / (stepPx() || 1))));
      }
      function paint() {
        raf = 0;
        if (!phone.matches || row.scrollWidth <= row.clientWidth + 4) {
          if (applied) { items.forEach(function (el) { el.style.opacity = ''; el.style.removeProperty('--s'); el.style.removeProperty('--a'); }); applied = false; }
          return;
        }
        applied = true;
        var r = row.getBoundingClientRect(), c = r.left + r.width * .45;
        var sgs = items.map(function (el) {
          var b = el.getBoundingClientRect();
          return Math.max(-1, Math.min(1, (b.left + b.width / 2 - c) / r.width));
        });
        items.forEach(function (el, n) {
          var sg = sgs[n], d = Math.abs(sg);
          el.style.opacity = (1 - d * .5).toFixed(3);
          // every slider has its own CSS effect (fx-*), they all read these two numbers: side (-1..1) and distance (0..1)
          el.style.setProperty('--s', sg.toFixed(3));
          el.style.setProperty('--a', d.toFixed(3));
        });
        cur = index();
        for (var i = 0; i < dots.length; i++) {
          dots[i].classList.toggle('is-on', i === cur);
          items[i].classList.toggle('is-cur', i === cur);
        }
      }
      function queue() { if (!raf) raf = requestAnimationFrame(paint); }
      function next() {
        if (!phone.matches) return;
        var i = (index() + 1) % items.length;
        row.scrollTo({ left: i * stepPx(), behavior: 'smooth' });
      }
      function play() { if (!timer && inView && !paused && phone.matches) { timer = setInterval(next, cfg[1]); dotsWrap.classList.add('is-playing'); } }
      function stop() { clearInterval(timer); timer = null; dotsWrap.classList.remove('is-playing'); }
      function hold() { paused = true; stop(); clearTimeout(resume); }
      function release() { clearTimeout(resume); resume = setTimeout(function () { paused = false; play(); }, 5000); }

      row.addEventListener('scroll', queue, { passive: true });
      row.addEventListener('touchstart', hold, { passive: true });
      row.addEventListener('touchend', release, { passive: true });
      row.addEventListener('touchcancel', release, { passive: true });
      row.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') hold(); });
      row.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') release(); });
      window.addEventListener('resize', function () { queue(); if (!phone.matches) stop(); else play(); });
      new IntersectionObserver(function (es) {
        inView = es[0].isIntersecting;
        if (inView) { row.classList.add('is-seen'); play(); } else stop();
      }, { threshold: .35 }).observe(row);
      paint();
    });
  };

  // ---- phone motion: tabbed sections play themselves, lists slide in ----
  /* looping animations (hotspot pulses, sheens, glows) only run while their section is on screen */
  CLAART.initOffscreenPause = function () {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('is-away', !e.isIntersecting); });
    }, { rootMargin: '120px 0px' });
    document.querySelectorAll('main > section, .site-footer, .m-hero').forEach(function (el) { io.observe(el); });
  };

  CLAART.initPhoneMotion = function () {
    if (CLAART.reduced || !('IntersectionObserver' in window) || !window.matchMedia('(max-width: 767px)').matches) return;
    document.documentElement.classList.add('m-motion');
    CLAART.initTouchFx();
    CLAART.initFeel();

    [['.anatomy__grid', '.spot-chips [data-spot]', '.anatomy', 4200], ['.mood-stage', '.mood-btn', '.moods', 3200]].forEach(function (c) {
      var watch = document.querySelector(c[0]), sec = document.querySelector(c[2]);
      var btns = Array.prototype.slice.call(document.querySelectorAll(c[1]));
      if (!watch || !sec || btns.length < 2) return;
      var timer = null, seen = false, hold = 0, paused = false;
      function next() {
        var i = btns.findIndex(function (b) { return b.getAttribute('aria-pressed') === 'true'; });
        btns[(i + 1) % btns.length].click();
      }
      function play() { if (!timer && seen && !paused) { timer = setInterval(next, c[3]); sec.classList.add('is-auto'); } }
      function stop() { clearInterval(timer); timer = null; sec.classList.remove('is-auto'); }
      function userHold() {
        paused = true; stop(); clearTimeout(hold);
        hold = setTimeout(function () { paused = false; play(); }, 8000);
      }
      sec.addEventListener('click', function (e) { if (e.isTrusted) userHold(); });
      sec.addEventListener('claart:hold', userHold);
      new IntersectionObserver(function (es) {
        seen = es[0].isIntersecting;
        if (seen) play(); else stop();
      }, { threshold: .25 }).observe(watch);
    });
    var panel = document.querySelector('.spot-panel');
    if (panel) panel.setAttribute('aria-live', 'off');

    // anatomy: the kitchen drifts as you pass, the points light up one after another, the detail card rises into place
    if (window.gsap && window.ScrollTrigger) {
      var aStage = document.querySelector('.anatomy__stage');
      if (aStage) {
        var aImg = aStage.querySelector('img');
        if (aImg) gsap.fromTo(aImg, { scale: 1.2, yPercent: -5 }, { scale: 1.03, yPercent: 5, ease: 'none',
          scrollTrigger: { trigger: aStage, start: 'top bottom', end: 'bottom top', scrub: SCRUB(.5) } });
        var pts = aStage.querySelectorAll('.hotspot');
        if (pts.length) gsap.from(pts, { scale: 0, opacity: 0, duration: .7, ease: 'back.out(2.4)', stagger: .16,
          scrollTrigger: { trigger: aStage, start: 'top 72%', once: true } });
        var aPanel = document.querySelector('.anatomy .spot-panel');
        if (aPanel) gsap.fromTo(aPanel, { clipPath: 'inset(16% 7% 0% 7%)', y: 36 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, ease: 'none',
          scrollTrigger: { trigger: aPanel, start: 'top 98%', end: 'top 58%', scrub: SCRUB(.5) } });
      }
    }

    // big photos behave like windows you walk up to: they open as they arrive and the picture inside drifts against the page
    if (window.gsap && window.ScrollTrigger) {
      document.querySelectorAll('.materials__img, .craft__pics .fig, .consult__bg, .c-hero__bg').forEach(function (box) {
        var img = box.tagName === 'IMG' ? box : box.querySelector('img');
        if (!img) return;
        var frame = box.tagName === 'IMG' ? box.parentNode : box;
        gsap.fromTo(img, { yPercent: -8, scale: 1.2 }, { yPercent: 8, scale: 1.06, ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: SCRUB(.5) } });
        if (box.classList.contains('materials__img') || box.closest('.craft__pics')) {
          gsap.fromTo(frame, { clipPath: 'inset(12% 7% 12% 7%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top 92%', end: 'top 38%', scrub: SCRUB(.5) } });
        }
      });
    }

    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.values li, .mat-list li, .process__list li, .plan-list li, .mood-btn, .contact-lines li').forEach(function (el) {
      var i = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--d', (i % 4) * 110 + 'ms');
      el.classList.add('m-slide');
      io.observe(el);
    });
  };

  // ---- phone touch + scroll: soft gold feedback that follows the finger ----
  CLAART.initTouchFx = function () {
    var layer = document.createElement('div');
    layer.className = 'tfx'; layer.setAttribute('aria-hidden', 'true');
    var line = document.createElement('div');
    line.className = 'm-progress'; line.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer); document.body.appendChild(line);

    // gold thread at the top shows how far you have walked through the page
    var raf = 0, max = 0;
    function measure() { max = document.documentElement.scrollHeight - window.innerHeight; }
    function progress() {
      raf = 0;
      line.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ')';
    }
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(progress); }, { passive: true });
    window.addEventListener('resize', measure); window.addEventListener('load', function () { measure(); progress(); });
    setTimeout(function () { measure(); progress(); }, 1500);
    measure(); progress();

    function spark(cls, x, y, dx) {
      if (layer.childElementCount > 24) return;
      var s = document.createElement('i');
      s.className = cls;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      if (dx !== undefined) s.style.setProperty('--dx', dx + 'px');
      s.addEventListener('animationend', function () { s.remove(); });
      layer.appendChild(s);
    }

    var x0 = 0, y0 = 0, moved = false, last = 0, held = null, anim = null;
    function release() {
      if (anim) anim.reverse();
      held = anim = null;
    }
    document.addEventListener('touchstart', function (e) {
      var t = e.touches[0];
      x0 = t.clientX; y0 = t.clientY; moved = false;
      release();
      held = e.target.closest && e.target.closest('.btn-c, .link-arrow, .h-card, .walk__frame, .mosaic > a, .g-item, .next-coll a, .values li, .mat-list li, .process__list li, .plan-list li, .mood-btn, .c-act, .chip-opt, .wseq__layer, .f-links a, .m-bar a');
      if (held && held.animate) anim = held.animate([{ scale: 1 }, { scale: .965 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (Math.abs(t.clientX - x0) + Math.abs(t.clientY - y0) > 10) { moved = true; release(); }
      var now = Date.now();
      if (moved && now - last > 70) {
        last = now;
        spark('tfx__dust', t.clientX, t.clientY, Math.round(Math.random() * 36 - 18));
      }
    }, { passive: true });
    document.addEventListener('touchend', function () {
      release();
      if (moved) return;
      spark('tfx__ring', x0, y0);
      for (var i = -1; i <= 1; i++) spark('tfx__dust', x0, y0, i * 24 + Math.round(Math.random() * 10 - 5));
    }, { passive: true });
    document.addEventListener('touchcancel', release, { passive: true });

    // labels draw their line and buttons catch the light as they scroll into view
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-lit'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.eyebrow, main .btn-c, .sec-head').forEach(function (el) { io.observe(el); });
  };

  // ---- phone "feel": light under the finger, 3D panels, words that light up, a tiny haptic tick ----
  CLAART.initFeel = function () {
    // 1) a warm showroom lamp that follows the finger on the big photos
    document.querySelectorAll('.m-hero, .hero, .p-hero, .c-hero, .consult').forEach(function (zone, n) {
      var lamp = document.createElement('span');
      lamp.className = 'lamp'; lamp.setAttribute('aria-hidden', 'true');
      zone.appendChild(lamp);
      var off = 0;
      function move(e) {
        var t = e.touches[0], r = zone.getBoundingClientRect();
        clearTimeout(off);
        lamp.style.setProperty('--x', (t.clientX - r.left) + 'px');
        lamp.style.setProperty('--y', (t.clientY - r.top) + 'px');
        lamp.classList.add('is-on');
      }
      function end() { clearTimeout(off); off = setTimeout(function () { lamp.classList.remove('is-on'); }, 700); }
      zone.addEventListener('touchstart', move, { passive: true });
      zone.addEventListener('touchmove', move, { passive: true });
      zone.addEventListener('touchend', end, { passive: true });
      zone.addEventListener('touchcancel', end, { passive: true });
      // one sweep on arrival, so people discover it
      if (n === 0 && zone.getBoundingClientRect().top < window.innerHeight) {
        setTimeout(function () { lamp.classList.add('is-intro'); }, 1600);
        lamp.addEventListener('animationend', function () { lamp.classList.remove('is-intro'); });
      }
    });

    // 2) panels stand up out of the floor as you scroll to them
    var panels = Array.prototype.slice.call(document.querySelectorAll('.materials__img, .craft__pics .fig, .mood-stage, .map-frame, .f-card, .c-visit'));
    panels.forEach(function (el) { el.classList.add('m-stand'); });
    var raf = 0;
    function stand() {
      raf = 0;
      var h = window.innerHeight, w = [];
      // read every position first, write afterwards: no layout thrashing
      panels.forEach(function (el) {
        var top = el.getBoundingClientRect().top;
        if (top > h * 1.2 || top < -h) return;
        w.push([el, Math.max(0, Math.min(1, (h - top) / (h * .55)))]);   // 0 entering from below, 1 once risen to mid-screen
      });
      w.forEach(function (x) { x[0].style.setProperty('--k', x[1].toFixed(3)); });
    }
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(stand); }, { passive: true });
    stand();

    // 3) paragraphs light up word by word, at the speed of your thumb
    if (window.SplitText && window.ScrollTrigger) {
      document.querySelectorAll('main section .lead-text').forEach(function (el) {
        if (el.closest('.m-hero, .hero, .p-hero, .c-hero, .consult')) return;
        var split = SplitText.create(el, { type: 'words' });
        // plays once as the paragraph arrives (a scrubbed per-word fade restyles dozens of words on every scroll frame)
        gsap.fromTo(split.words, { opacity: .16 }, { opacity: 1, ease: 'power1.out', stagger: .035, duration: .45,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
    }

    // 4) a tiny tick in the hand on every real tap (Android; iPhones do not allow it)
    if (navigator.vibrate) {
      document.addEventListener('click', function (e) {
        if (!e.isTrusted || !e.target.closest) return;
        if (e.target.closest('.btn-c, .m-bar a, .mood-btn, .chip-opt, .hotspot, .spot-bar button, .wseq__steps li, .menu-toggle, .c-act')) navigator.vibrate(9);
      }, true);
    }
  };

  // ---- 3D / luxury effects (motion only) ----
  CLAART.initFx = function (scope) {
    scope = scope || document;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth >= 992;

    // scroll-driven 3D: element tips up from the floor as it enters
    scope.querySelectorAll('[data-3d]').forEach(function (el) {
      gsap.fromTo(el, { rotateX: 16, y: 70, scale: .94, transformPerspective: 1100, transformOrigin: '50% 100%' }, {
        rotateX: 0, y: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 42%', scrub: true }
      });
    });

    // depth layers: elements drift at different speeds
    scope.querySelectorAll('[data-float]').forEach(function (el) {
      var amt = parseFloat(el.getAttribute('data-float')) || 40;
      gsap.fromTo(el, { y: amt }, { y: -amt, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // footer wordmark rises into place and fills with gold under the cursor
    var mark = scope.querySelector('.f-mark');
    if (mark) {
      gsap.fromTo(mark, { yPercent: 30, opacity: .2 }, { yPercent: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: mark, start: 'top bottom', end: 'bottom bottom', scrub: true } });
      var fill = mark.querySelector('span + span');
      if (fine && fill) {
        var pos = { x: -999, y: -999 };
        var paint = function () { fill.style.setProperty('--mx', pos.x + 'px'); fill.style.setProperty('--my', pos.y + 'px'); };
        mark.parentElement.addEventListener('pointermove', function (e) {
          var r = fill.getBoundingClientRect();
          gsap.to(pos, { x: e.clientX - r.left, y: e.clientY - r.top, duration: .4, ease: 'power3.out', overwrite: true, onUpdate: paint });
        });
      }
    }

    if (!fine) return;

    // mouse tilt with a moving highlight
    scope.querySelectorAll('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 8;
      var rx = gsap.quickTo(el, 'rotateX', { duration: .5, ease: 'power3.out' });
      var ry = gsap.quickTo(el, 'rotateY', { duration: .5, ease: 'power3.out' });
      gsap.set(el, { transformPerspective: 900 });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        ry((px - .5) * 2 * max); rx(-(py - .5) * 2 * max);
        el.style.setProperty('--gx', (px * 100) + '%'); el.style.setProperty('--gy', (py * 100) + '%');
        el.classList.add('is-tilting');
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); el.classList.remove('is-tilting'); });
    });

    // warm showroom spotlight that follows the cursor
    if (!document.querySelector('.spotlight')) {
      var sp = document.createElement('div');
      sp.className = 'spotlight'; sp.setAttribute('aria-hidden', 'true');
      document.body.appendChild(sp);
      var mx = gsap.quickTo(sp, 'x', { duration: .6, ease: 'power3.out' });
      var my = gsap.quickTo(sp, 'y', { duration: .6, ease: 'power3.out' });
      window.addEventListener('pointermove', function (e) { sp.classList.add('on'); mx(e.clientX); my(e.clientY); }, { passive: true });
      document.addEventListener('pointerleave', function () { sp.classList.remove('on'); });
    }
  };

  // ---- "alive" layer: gold dust, cursor, magnetic buttons, scroll-reactive marquee (motion only) ----
  CLAART.initAlive = function () {
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth >= 992;
    var mouse = { x: -9999, y: -9999 };
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

    // gold dust drifting through warm light; it parts around the cursor
    var isPhoneDust = window.matchMedia('(max-width: 767px)').matches;
    document.querySelectorAll('canvas.dust').forEach(function (cv) {
      if (isPhoneDust) { cv.style.display = 'none'; return; } // phones: no particle canvases, the glow + CSS motion carry the mood
      var ctx = cv.getContext('2d');
      if (!ctx) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var max = parseInt(cv.getAttribute('data-dust'), 10) || 50;
      var W = 0, H = 0, parts = [], running = false, raf = 0;
      function spawn(anywhere) {
        return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 10, r: .5 + Math.random() * 1.6,
          vx: (Math.random() - .5) * .15, vy: -(.08 + Math.random() * .3), t: Math.random() * 6.28,
          s: .01 + Math.random() * .02, ox: 0, oy: 0 };
      }
      function size() {
        var r = cv.getBoundingClientRect();
        W = r.width; H = r.height;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = Math.min(max, Math.round(W * H / 16000));
        if (!fine) n = Math.round(n * .5);
        parts = [];
        for (var i = 0; i < n; i++) parts.push(spawn(true));
      }
      function frame() {
        ctx.clearRect(0, 0, W, H);
        var r = cv.getBoundingClientRect();
        var mx = mouse.x - r.left, my = mouse.y - r.top;
        ctx.globalCompositeOperation = 'lighter';
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i];
          p.t += p.s;
          p.x += p.vx + Math.sin(p.t) * .12;
          p.y += p.vy;
          var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
          if (d2 < 14400) {
            var d = Math.sqrt(d2) || 1, f = (1 - d / 120) * 1.4;
            p.ox += dx / d * f; p.oy += dy / d * f;
          }
          p.ox *= .94; p.oy *= .94;
          if (p.y < -10 || p.x < -10 || p.x > W + 10) { parts[i] = spawn(false); continue; }
          var a = .25 + .55 * (.5 + .5 * Math.sin(p.t * 2));
          var x = p.x + p.ox, y = p.y + p.oy;
          ctx.fillStyle = 'rgba(232,200,140,' + (a * .16).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(x, y, p.r * 3.4, 0, 6.283); ctx.fill();
          ctx.fillStyle = 'rgba(255,232,190,' + a.toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill();
        }
        raf = requestAnimationFrame(frame);
      }
      size();
      window.addEventListener('resize', size);
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
          else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
        });
      }).observe(cv);
    });

    // marquee speeds up, reverses and leans with your scroll
    var mq = document.querySelector('.marquee__track');
    if (mq) {
      mq.style.animation = 'none';
      var loop = gsap.to(mq, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
      loop.totalTime(38 * 200);
      var skew = gsap.quickTo(mq, 'skewX', { duration: .5, ease: 'power3.out' });
      var settle = 0;
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
        var v = s.getVelocity();
        if (Math.abs(v) < 5) return;
        var dir = v > 0 ? 1 : -1;
        loop.timeScale(dir * (1 + Math.min(Math.abs(v) / 220, 9)));
        gsap.to(loop, { timeScale: dir, duration: 1.4, ease: 'power2.out', overwrite: true });
        skew(Math.max(-10, Math.min(10, -v / 300)));
        clearTimeout(settle);
        settle = setTimeout(function () { skew(0); }, 140);
      } });
    }

    if (!fine) return;

    // custom cursor: gold dot + trailing ring
    var dot = document.createElement('div'); dot.className = 'cursor is-hidden';
    var ring = document.createElement('div'); ring.className = 'cursor-ring is-hidden'; ring.innerHTML = '<span>View</span>';
    [dot, ring].forEach(function (el) { el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); });
    document.documentElement.classList.add('has-cursor');
    var dX = gsap.quickTo(dot, 'x', { duration: .08 }), dY = gsap.quickTo(dot, 'y', { duration: .08 });
    var rX = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3.out' }), rY = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3.out' });
    window.addEventListener('pointermove', function (e) {
      dX(e.clientX); dY(e.clientY); rX(e.clientX); rY(e.clientY);
      dot.classList.remove('is-hidden'); ring.classList.remove('is-hidden');
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { dot.classList.add('is-hidden'); ring.classList.add('is-hidden'); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target;
      var view = t.closest('.h-card, .mosaic a, .next-coll a, .g-item');
      var link = t.closest('a, button, [role="button"], label, select');
      ring.classList.toggle('is-view', !!view);
      ring.classList.toggle('is-link', !view && !!link);
    });
    window.addEventListener('mousedown', function () { gsap.to(ring, { scale: .82, duration: .2 }); });
    window.addEventListener('mouseup', function () { gsap.to(ring, { scale: 1, duration: .4, ease: 'back.out(3)' }); });

    // magnetic buttons
    document.querySelectorAll('.btn-c, .wa-float, .to-top, .icon-btn').forEach(function (el) {
      var x = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3.out' });
      var y = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3.out' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * .3);
        y((e.clientY - r.top - r.height / 2) * .4);
      });
      el.addEventListener('pointerleave', function () { x(0); y(0); });
    });
  };

  // ---- reveals ----
  CLAART.initReveals = function (scope) {
    scope = scope || document;
    if (CLAART.reduced) return;

    scope.querySelectorAll('[data-reveal="lines"]').forEach(function (el) {
      SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'ln',
        autoSplit: true,
        onSplit: function (self) {
          gsap.set(el, { visibility: 'visible' });
          return gsap.from(self.lines, {
            yPercent: 110,
            duration: 1.1,
            stagger: 0.09,
            ease: 'expo.out',
            delay: parseFloat(el.dataset.delay || 0),
            scrollTrigger: el.hasAttribute('data-now') ? null : { trigger: el, start: 'top 88%', toggleActions: 'play none none none' }
          });
        }
      });
    });

    scope.querySelectorAll('[data-reveal="fade"]').forEach(function (el) {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out',
        delay: parseFloat(el.dataset.delay || 0),
        scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' }
      });
    });

    scope.querySelectorAll('[data-reveal="clip"]').forEach(function (el) {
      var img = el.querySelector('img');
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 92%', toggleActions: 'play none none none' } });
      if (window.innerWidth < 768) {
        tl.fromTo(el, { opacity: 0, y: 48, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' });
        if (img) tl.fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.5, ease: 'expo.out' }, 0);
        return;
      }
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', clearProps: 'clipPath' });
      if (img) tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.6, ease: 'expo.out' }, 0);
    });

    var onPhone = window.matchMedia('(max-width: 767px)').matches;
    if (!onPhone) scope.querySelectorAll('[data-parallax]').forEach(function (img) {
      var amt = parseFloat(img.getAttribute('data-parallax')) || 8;
      gsap.fromTo(img, { yPercent: -amt }, {
        yPercent: amt, ease: 'none',
        scrollTrigger: { trigger: img.closest('.fig') || img, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    CLAART.initFx(scope);
    if (scope === document) { CLAART.initAlive(); CLAART.initSwipe(); CLAART.initPhoneMotion(); CLAART.initOffscreenPause(); }
  };

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (typeof window.SplitText !== 'undefined') gsap.registerPlugin(SplitText);
  }

  // pages without a preloader start right away
  if (!document.querySelector('.preloader')) {
    var start = function () {
      CLAART.initReveals();
      if (CLAART.initPage) CLAART.initPage();
      if (hasGsap) ScrollTrigger.refresh();
      CLAART.afterReady();
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  }
})();
