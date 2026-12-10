/* CLAART — home page interactions and scroll story */
(function () {
  'use strict';
  // on phones the animation follows the finger exactly; the smoothing catch-up used on desktop feels like lag on touch
  var SCRUB = function (d) { return window.matchMedia('(max-width: 767px)').matches ? true : d; };
  var CLAART = window.CLAART;
  var reduced = CLAART.reduced;

  /* ------------------------------------------------------------------
     Hotspots (work with or without motion)
     ------------------------------------------------------------------ */
  function initHotspots() {
    var dataEl = document.getElementById('spot-data');
    if (!dataEl) return;
    var spots = JSON.parse(dataEl.textContent);
    var media = document.getElementById('spot-media');
    var title = document.getElementById('spot-title');
    var text = document.getElementById('spot-text');
    var count = document.getElementById('spot-count');
    var btns = document.querySelectorAll('[data-spot]');
    var cur = -1;

    // phones: a spotlight glides across the photo, segments + swipe replace the buttons
    var phone = window.matchMedia('(max-width: 767px)');
    var section = document.querySelector('.anatomy');
    var panel = section.querySelector('.spot-panel');
    var focus = document.createElement('span');
    focus.className = 'spot-focus'; focus.setAttribute('aria-hidden', 'true');
    section.querySelector('.anatomy__stage').appendChild(focus);
    var bar = document.createElement('div');
    bar.className = 'spot-bar';
    spots.forEach(function (s, n) {
      var seg = document.createElement('button');
      seg.type = 'button'; seg.setAttribute('aria-label', s.title);
      seg.addEventListener('click', function () { render(n); });
      bar.appendChild(seg);
    });
    panel.appendChild(bar);
    var sx = 0, sy = 0;
    panel.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    panel.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (!phone.matches || Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
      section.dispatchEvent(new CustomEvent('claart:hold'));
      render(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });

    function render(i, focusPanel) {
      i = (i + spots.length) % spots.length;
      if (i === cur) return;
      cur = i;
      var s = spots[i];
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.spot === i)); });
      var html;
      if (s.img) {
        html = '<img src="assets/img/' + s.img + '-sm.webp" srcset="assets/img/' + s.img + '-sm.webp 800w, assets/img/' + s.img + '.webp 1600w" sizes="(min-width:1200px) 30vw, 100vw" alt="' + s.title + ' — close-up, illustrative" decoding="async">';
      } else {
        // zoomed view of the same kitchen photo, centred on the hotspot
        html = '<div class="zoom" role="img" aria-label="' + s.title + ' — zoomed view, illustrative" style="background-image:url(assets/img/kitchen-elevation.webp);background-position:' + s.x + '% ' + s.y + '%"></div>';
      }
      focus.style.left = s.x + '%'; focus.style.top = s.y + '%';
      // the gold ring travels across the kitchen to the new point (a short squeeze while it moves)
      focus.classList.remove('is-moving'); void focus.offsetWidth; focus.classList.add('is-moving');
      clearTimeout(focus._t); focus._t = setTimeout(function () { focus.classList.remove('is-moving'); }, 900);
      Array.prototype.forEach.call(bar.children, function (seg, n) {
        seg.classList.toggle('is-on', n === i); seg.classList.toggle('is-done', n < i);
      });
      var soft = !reduced && phone.matches && media.firstElementChild;
      var wipe = !reduced && !phone.matches && media.firstElementChild;
      if (wipe) {
        // desktop: the new close-up sweeps in over the old one, which drifts away underneath
        var tagD = media.querySelector(':scope > .fig-tag');
        if (tagD) tagD.remove();
        var old = media.lastElementChild;
        media.insertAdjacentHTML('beforeend', html);
        var neu = media.lastElementChild;
        gsap.killTweensOf(old);
        gsap.to(old, { scale: 1.06, xPercent: -6, duration: .9, ease: 'expo.inOut' });
        gsap.fromTo(neu, { clipPath: 'inset(0 0 0 100%)', scale: 1.14 }, { clipPath: 'inset(0 0 0 0%)', scale: 1, duration: .9, ease: 'expo.inOut',
          onComplete: function () { while (neu.previousElementSibling) media.removeChild(neu.previousElementSibling); } });
      } else if (soft) {
        // cross-fade the new close-up over the old one, then drop the old ones
        var tag = media.querySelector(':scope > .fig-tag');
        if (tag) tag.remove();
        media.insertAdjacentHTML('beforeend', html);
        var fresh = media.lastElementChild;
        gsap.fromTo(fresh, { opacity: 0, scale: 1.18 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out',
          onComplete: function () { while (fresh.previousElementSibling) media.removeChild(fresh.previousElementSibling); } });
        if (!media.querySelector(':scope > .fig-tag')) media.insertAdjacentHTML('beforeend', '');
      } else {
        media.innerHTML = html + '';
      }
      title.textContent = s.title;
      text.textContent = s.text;
      count.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(spots.length).padStart(2, '0');
      if (!reduced) {
        if (!soft && !wipe) gsap.fromTo(media.firstElementChild, { clipPath: 'inset(0 0 0 100%)', scale: 1.08 }, { clipPath: 'inset(0 0 0 0%)', scale: 1, duration: .9, ease: 'expo.out' });
        gsap.fromTo([title, text], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .06, ease: 'power3.out' });
      }
      if (focusPanel) title.focus && title.setAttribute('tabindex', '-1');
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { render(+b.dataset.spot); }); });
    document.getElementById('spot-prev').addEventListener('click', function () { render(cur - 1); });
    document.getElementById('spot-next').addEventListener('click', function () { render(cur + 1); });
    render(0);

    // desktop: the details play by themselves while the section is on screen (phones have their own player);
    // a gold line fills under the active chip; hovering the kitchen or the card pauses, a click holds it for a while
    (function autoplay() {
      if (reduced || !('IntersectionObserver' in window)) return;
      var DUR = 3000, timer = null, seen = false, hover = false, hold = 0, held = false;
      var chipsBox = section.querySelector('.spot-chips'), grid = section.querySelector('.anatomy__grid');
      chipsBox.style.setProperty('--spot-dur', DUR + 'ms');
      function on() { return seen && !hover && !held && !phone.matches; }
      function play() { if (timer && on()) return; stop(); if (!on()) return; chipsBox.classList.add('is-run'); timer = setInterval(function () { render(cur + 1); restartLine(); }, DUR); restartLine(); }
      function stop() { clearInterval(timer); timer = null; chipsBox.classList.remove('is-run'); }
      function restartLine() { chipsBox.classList.remove('is-tick'); void chipsBox.offsetWidth; chipsBox.classList.add('is-tick'); }
      grid.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; stop(); } });
      grid.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hover = false; play(); } });
      section.addEventListener('click', function (e) {
        if (!e.isTrusted || !e.target.closest('[data-spot], #spot-prev, #spot-next')) return;
        held = true; stop(); clearTimeout(hold);
        hold = setTimeout(function () { held = false; play(); }, 9000);
      });
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) play(); else stop(); }, { threshold: .35 }).observe(grid);
      phone.addEventListener && phone.addEventListener('change', function () { if (phone.matches) stop(); else play(); });
    })();

    if (!reduced) {
      ScrollTrigger.create({
        trigger: '.anatomy__stage', start: 'top 75%', once: true,
        onEnter: function () {
          gsap.fromTo('.anatomy__stage .hotspot', { scale: 0, opacity: 0 }, {
            scale: 1, opacity: 1, duration: .7, stagger: .08, ease: 'back.out(2)', clearProps: 'transform,opacity'
          });
        }
      });
    }
  }

  /* ------------------------------------------------------------------
     Colour moods (material selector)
     ------------------------------------------------------------------ */
  function initMoods() {
    var btns = document.querySelectorAll('[data-mood]');
    var imgs = document.querySelectorAll('.mood-stage img');
    if (!btns.length) return;
    var cur = 0, z = 1;

    /* phones: a caption on the photo (name, note, 01/03 and a progress line) replaces the long list */
    var stage = document.querySelector('.mood-stage');
    var phone = window.matchMedia('(max-width: 767px)').matches && stage;
    var cap = null;
    function setCap(i, animate) {
      if (!cap) return;
      var b = btns[i];
      cap.querySelector('.mood-cap__n').textContent = '0' + (i + 1) + ' / 0' + btns.length;
      cap.querySelector('strong').textContent = b.querySelector('strong').textContent;
      cap.querySelector('small').textContent = b.querySelector('small').textContent;
      cap.classList.remove('is-run'); void cap.offsetWidth; cap.classList.add('is-run');
      if (animate && !reduced) {
        gsap.fromTo(cap.querySelectorAll('.mood-cap__n, strong, small'), { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: .7, ease: 'power3.out', stagger: .08, overwrite: true });
      }
    }
    if (phone) {
      cap = document.createElement('div');
      cap.className = 'mood-cap';
      cap.innerHTML = '<span class="mood-cap__n"></span><strong></strong><small></small><i class="mood-cap__bar"></i>';
      stage.insertAdjacentElement('afterend', cap);
      setCap(0, false);
      var sx = 0, sy = 0;
      stage.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        var sec = stage.closest('.moods');
        if (sec) sec.dispatchEvent(new CustomEvent('claart:hold'));
        btns[(cur + (dx < 0 ? 1 : btns.length - 1)) % btns.length].click();
      }, { passive: true });
    }

    /* every colour photo is fetched and decoded up front, so switching never shows an empty frame */
    var ready = Array.prototype.map.call(imgs, function (im) {
      return (im.decode ? im.decode() : Promise.resolve()).catch(function () {});
    });
    var running = [];   // tweens of the transition in progress
    // once a photo has fully arrived, every other photo is switched off
    function settle(keep) {
      imgs.forEach(function (im) { if (im !== keep) { im.classList.remove('is-active'); gsap.set(im, { clearProps: 'opacity,clipPath,scale' }); } });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.mood;
        if (i === cur) return;
        Promise.race([ready[i], new Promise(function (r) { setTimeout(r, 1200); })]).then(function () { go(b, i); });
      });
    });
    function go(b, i) {
      if (i === cur) return;
      setCap(i, true);
      btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      // a tap in the middle of a transition: finish that one instantly, so the photo you are leaving is always fully on screen
      running.forEach(function (t) { t.progress(1); });
      running = [];
      var next = imgs[i];
      z++;
      next.style.zIndex = z;
      if (reduced) { next.classList.add('is-active'); settle(next); cur = i; return; }
      next.classList.add('is-active');
      if (phone) {
        // same kitchen, new colours: a slow cross-dissolve so the cabinets seem to change colour in place
        running.push(gsap.fromTo(next, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: 'power2.inOut', onComplete: function () { settle(next); } }));
      } else {
        running.push(gsap.fromTo(next, { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1.1, ease: 'expo.inOut', onComplete: function () { settle(next); } }));
        running.push(gsap.fromTo(next, { scale: 1.12 }, { scale: 1, duration: 1.4, ease: 'expo.out' }));
      }
      cur = i;
    }
  }

  /* ------------------------------------------------------------------
     Hero intro: the showroom lights switch on, title rises, words rotate
     ------------------------------------------------------------------ */
  function initHeroIntro() {
    if (reduced) return;
    var title = document.querySelector('.hero__title');
    var lights = document.querySelector('.hero__lights');
    if (!title) return;

    gsap.timeline()
      .to(lights, { opacity: .45, duration: .07 })
      .to(lights, { opacity: .82, duration: .09 })
      .to(lights, { opacity: .22, duration: .06 })
      .to(lights, { opacity: .62, duration: .12, delay: .08 })
      .to(lights, { opacity: 0, duration: 1.9, ease: 'power2.out' });

    gsap.set(title, { visibility: 'visible' });
    gsap.fromTo(title.querySelectorAll('.hero__ln > span'), { yPercent: 115 },
      { yPercent: 0, duration: 1.3, stagger: .12, ease: 'expo.out', delay: .4 });

    var rot = title.querySelector('.rot');
    if (!rot) return;
    var words = rot.querySelectorAll('.rot__w');
    var cur = 0;
    rot.style.height = '1.1em';
    gsap.set(words, { visibility: 'visible', position: 'absolute', left: 0, top: 0, yPercent: 110 });
    gsap.set(words[0], { yPercent: 0 });
    var fit = function () { rot.style.width = words[cur].offsetWidth + 'px'; };
    fit();
    window.addEventListener('resize', fit);
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(fit);

    function next() {
      var a = words[cur];
      cur = (cur + 1) % words.length;
      var b = words[cur];
      gsap.to(a, { yPercent: -110, duration: 1, ease: 'expo.inOut' });
      gsap.fromTo(b, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.inOut' });
      gsap.to(rot, { width: b.offsetWidth, duration: 1, ease: 'expo.inOut' });
      gsap.delayedCall(2.8, next);
    }
    gsap.delayedCall(3.4, next);
  }

  /* ------------------------------------------------------------------
     Scroll story (motion only)
     ------------------------------------------------------------------ */
  function initStory(depth) {
    if (reduced) return;
    var mm = gsap.matchMedia();

    // Hero: depth + content drift while it scrolls away
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true,
      onUpdate: function (st) { depth && depth.setScroll(st.progress); } } })
      .to('.hero__content', { yPercent: -30, opacity: 0, ease: 'none' }, 0)
      .to('.hero__media img', { scale: 1.08, ease: 'none' }, 0);

    // Intro: the framed photo opens to full screen while the headline parts around it
    var intro = document.querySelector('.intro');
    if (intro) {
      var introBuild = function (startClip, len) {
        var media = intro.querySelector('.intro__media');
        gsap.timeline({ defaults: { ease: 'none' },
          scrollTrigger: { trigger: '.intro__pin', start: 'top top', end: len, pin: true, scrub: SCRUB(1), anticipatePin: 1 } })
          .fromTo(media, { clipPath: startClip }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1, ease: 'power2.inOut' }, 0)
          .fromTo(media.querySelector('img'), { scale: 1.25 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
          .to('.intro__l1', { yPercent: -160, opacity: 0, duration: .7, ease: 'power2.in' }, .05)
          .to('.intro__l2', { yPercent: 160, opacity: 0, duration: .7, ease: 'power2.in' }, .05)
          .fromTo(media, { '--shade': 0 }, { '--shade': 1, duration: .3 }, .75)
          .fromTo('.intro__over', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out' }, .8)
          .to({}, { duration: .25 });
      };
      mm.add('(min-width: 768px)', function () { introBuild('inset(27% 33% 27% 33% round 4px)', '+=170%'); });
      mm.add('(max-width: 767px)', function () { introBuild('inset(19% 10% 19% 10% round 4px)', '+=105%'); });
    }

    // Showroom walk-through: doors open, then walk down a 3D gallery
    mm.add('(min-width: 768px)', function () {
      var sec = document.querySelector('.walk');
      if (!sec) return;
      sec.classList.add('is-3d');
      var room = sec.querySelector('.walk__room');
      var frames = Array.prototype.slice.call(sec.querySelectorAll('.walk__frame'));
      var z0 = frames.map(function (f) { return parseFloat(f.style.getPropertyValue('--z')); });
      var D = -z0[z0.length - 1] - 260;           // last frame ends ~260px in front of the camera
      var intro = sec.querySelector('.walk__intro');
      var label = sec.querySelector('.walk__label');
      var count = sec.querySelector('.walk__count');
      var barI = sec.querySelector('.walk__bar i');
      var names = ['Entrance', 'Kitchens', 'Wardrobes', 'Bedrooms', 'Bath & Vanities', 'Living'];
      var lastIdx = -1;

      function frameFx(p) {
        var z = D * p;
        frames.forEach(function (f, i) {
          var e = z0[i] + z;                       // effective depth in front of camera
          var o = 1;
          if (e > 150) o = Math.max(0, 1 - (e - 150) / 450);   // passes the viewer
          var fog = Math.min(1, (e + 3400) / 1100);              // emerges from the fog
          f.style.opacity = Math.max(0, Math.min(o, fog)).toFixed(3);
        });
      }
      gsap.set(room, { z: 0 });
      frameFx(0);

      var tl = gsap.timeline({ defaults: { ease: 'none' },
        scrollTrigger: { trigger: sec, start: 'top top', end: '+=420%', pin: '.walk__pin', scrub: SCRUB(1), anticipatePin: 1,
          onUpdate: function (st) {
            var p = Math.max(0, (st.progress - .16) / .84);
            frameFx(p);
            var idx = 0;
            for (var i = 0; i < frames.length; i++) if (z0[i] + D * p > -1500) idx = i + 1;
            idx = Math.min(idx, frames.length);
            if (st.progress < .12) idx = 0;
            if (idx !== lastIdx) {
              lastIdx = idx;
              label.textContent = names[idx];
              count.textContent = String(idx).padStart(2, '0') + ' / ' + String(frames.length).padStart(2, '0');
            }
            barI.style.transform = 'scaleX(' + st.progress + ')';
          } } });
      tl.to(intro, { opacity: 0, scale: 1.08, duration: .09 }, 0)
        .to('.walk__door--l', { xPercent: -102, duration: .16, ease: 'power2.inOut' }, 0)
        .to('.walk__door--r', { xPercent: 102, duration: .16, ease: 'power2.inOut' }, 0)
        .fromTo(room, { z: 0 }, { z: D, duration: .84 }, .16)
        .fromTo('.walk__floor', { backgroundPosition: '0 0, 0 0, 0 0' }, { backgroundPosition: '0 0, 0 ' + (D / 2) + 'px, 0 0', duration: .84 }, .16);

      return function () {
        sec.classList.remove('is-3d');
        gsap.set([room, intro, '.walk__door'], { clearProps: 'all' });
        frames.forEach(function (f) { f.style.opacity = ''; });
      };
    });

    // Collections: pinned horizontal scroll on desktop, native swipe on smaller screens
    mm.add('(min-width: 992px)', function () {
      var sec = document.querySelector('.collections');
      var track = sec.querySelector('.h-track');
      sec.classList.add('is-pinned');
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      var tween = gsap.to(track, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); },
          pin: true, scrub: SCRUB(1), invalidateOnRefresh: true, anticipatePin: 1 }
      });
      gsap.to('.h-progress i', { scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); }, scrub: true } });
      track.querySelectorAll('.h-card img').forEach(function (img) {
        gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none',
          scrollTrigger: { trigger: img.closest('.h-card'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      });
      return function () { sec.classList.remove('is-pinned'); gsap.set(track, { clearProps: 'x' }); };
    });

    // Wardrobe: desktop pins and opens up; phones get a swipe story with tappable steps
    mm.add('(min-width: 768px)', function () {
      var sec = document.querySelector('.wseq');
      var layers = sec.querySelectorAll('.wseq__layer');
      var steps = sec.querySelectorAll('.wseq__steps li');
      gsap.set(layers[1], { clipPath: 'inset(0% 50% 0% 50%)' });
      gsap.set(layers[2], { clipPath: 'inset(100% 0% 0% 0%)' });
      function setStep(n) { steps.forEach(function (s, i) { s.classList.toggle('is-active', i === n); }); }
      var tl = gsap.timeline({ defaults: { ease: 'none' },
        scrollTrigger: { trigger: sec, start: 'top top', end: '+=220%', pin: true, scrub: SCRUB(1),
          onUpdate: function (s) { setStep(s.progress < .36 ? 0 : s.progress < .74 ? 1 : 2); } } });
      tl.to(layers[0].querySelector('img'), { scale: 1.06, duration: .3 })
        .to(layers[1], { clipPath: 'inset(0% 0% 0% 0%)', duration: .35 })
        .fromTo(layers[1].querySelector('img'), { scale: 1.15 }, { scale: 1, duration: .35 }, '<')
        .to({}, { duration: .1 })
        .to(layers[2], { clipPath: 'inset(0% 0% 0% 0%)', duration: .35 })
        .fromTo(layers[2].querySelector('img'), { scale: 1.15 }, { scale: 1, duration: .35 }, '<')
        .to({}, { duration: .12 });
    });
    mm.add('(max-width: 767px)', function () {
      var sec = document.querySelector('.wseq');
      var stage = sec.querySelector('.wseq__stage');
      var layers = Array.prototype.slice.call(sec.querySelectorAll('.wseq__layer'));
      var steps = sec.querySelectorAll('.wseq__steps li');
      var cur = -1;
      function setStep(n) {
        if (n === cur) return; cur = n;
        steps.forEach(function (s, i) { s.classList.toggle('is-active', i === n); });
      }
      function onScroll() {
        var w = layers[0].offsetWidth + 12;
        setStep(Math.max(0, Math.min(layers.length - 1, Math.round(stage.scrollLeft / w))));
      }
      stage.addEventListener('scroll', onScroll, { passive: true });
      steps.forEach(function (li, i) {
        li.addEventListener('click', function () { stage.scrollTo({ left: i * (layers[0].offsetWidth + 12), behavior: 'smooth' }); });
      });
      onScroll();
      // the active photo slowly breathes in
      layers.forEach(function (l) {
        gsap.fromTo(l.querySelector('img'), { scale: 1.12 }, { scale: 1, ease: 'none',
          scrollTrigger: { trigger: l, start: 'top bottom', end: 'bottom 40%', scrub: true } });
      });
      return function () { stage.removeEventListener('scroll', onScroll); };
    });

    // How we work: line fills as you scroll
    gsap.to('.process__line i', { scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: '.process', start: 'top 70%', end: 'bottom 70%', scrub: true } });
  }

  /* ------------------------------------------------------------------
     Phone hero: room tabs + one framed scene that changes by itself
     ------------------------------------------------------------------ */
  function initMobileHero() {
    var root = document.querySelector('.m-hero');
    if (!root || !window.matchMedia('(max-width: 767px)').matches) return;
    var imgs = Array.prototype.slice.call(root.querySelectorAll('.m-hero__img'));
    var ambs = Array.prototype.slice.call(root.querySelectorAll('.m-hero__amb'));
    var dots = Array.prototype.slice.call(root.querySelectorAll('.m-hero__dots i'));
    var stage = root.querySelector('.m-hero__stage');
    var n = imgs.length, cur = 0, z = 1, timer = null, paused = false, inView = true, resume = 0, DUR = 5200, prevT = 0;
    root.style.setProperty('--mh-dur', DUR + 'ms');

    function show(i) {
      if (i === cur) return;
      var old = imgs[cur], nu = imgs[i];
      clearTimeout(prevT);
      imgs.forEach(function (im) { im.classList.remove('is-prev'); });
      old.classList.remove('is-on'); old.classList.add('is-prev');
      z++; nu.style.zIndex = z; nu.classList.add('is-on');
      ambs[cur].classList.remove('is-on'); ambs[i].classList.add('is-on');
      dots[cur].classList.remove('is-on'); dots[i].classList.add('is-on');
      prevT = setTimeout(function () { old.classList.remove('is-prev'); }, 1400);
      cur = i;
    }
    function step(d) { show((cur + d + n) % n); }
    function play() { if (!timer && inView && !paused && !document.hidden) { timer = setInterval(function () { step(1); }, DUR); root.classList.add('is-auto'); } }
    function stop() { clearInterval(timer); timer = null; root.classList.remove('is-auto'); }
    function hold() { paused = true; stop(); clearTimeout(resume); resume = setTimeout(function () { paused = false; play(); }, 8000); }

    var sx = 0, sy = 0;
    stage.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      hold(); step(dx < 0 ? 1 : -1);
    }, { passive: true });
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) play(); else stop(); }, { threshold: .3 }).observe(root);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else play(); });
    play();

    if (!reduced) {
      var content = root.querySelectorAll('.m-hero__title, .m-hero__lead, .m-hero__cta, .m-hero__trio li');
      gsap.from(stage, { scale: 1.12, duration: 1.8, ease: 'expo.out', clearProps: 'transform' });
      gsap.from(content, { y: 30, opacity: 0, duration: .95, ease: 'power3.out', stagger: .08, delay: .35, clearProps: 'transform,opacity' });
      // scroll: the photo drifts and zooms, the words rise and fade as you move on
      var tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: SCRUB(.6) } });
      tl.to(stage, { yPercent: 10, scale: 1.06, ease: 'none' }, 0)
        .to('.m-hero__in', { yPercent: -16, opacity: 0, ease: 'none' }, 0);
    }
  }

  /* ------------------------------------------------------------------
     Boot: preloader -> hero -> everything else
     ------------------------------------------------------------------ */
  function boot() {
    initHotspots();
    initMoods();

    var pre = document.querySelector('.preloader');
    var canvas = document.querySelector('.hero canvas');
    var heroImg = document.querySelector('.hero__media img');
    var isPhone = window.matchMedia('(max-width: 767px)').matches;
    var depthP = (reduced || isPhone) ? Promise.resolve(null)
      : CLAART.initDepth(canvas, heroImg.currentSrc || heroImg.src, 'assets/img/kitchen-hero-depth.webp');
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

    // heavy one-time work (splitting text, building every scroll scene, measuring) — done while the
    // preloader still covers the screen, so nothing stutters once the page is revealed
    function setup(depth) {
      CLAART.initReveals();
      initStory(depth);
      ScrollTrigger.refresh();
    }
    // light work: just the hero's entrance, played as the curtain lifts
    function intro() {
      initHeroIntro();
      initMobileHero();
    }
    function start(depth) { setup(depth); intro(); CLAART.afterReady(); }
    var twoFrames = function () { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); };

    if (reduced) {
      if (pre) pre.remove();
      fonts.then(function () { start(null); });
      return;
    }

    if (CLAART.lenis) CLAART.lenis.stop();
    var prog = { v: 0 };
    var bar = pre.querySelector('.preloader__bar i');
    var num = pre.querySelector('.preloader__count');
    gsap.to(pre.querySelector('.preloader__logo'), { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'expo.inOut' });
    var fill = gsap.to(prog, { v: 85, duration: 1.4, ease: 'power2.out', onUpdate: function () {
      bar.style.transform = 'scaleX(' + prog.v / 100 + ')'; num.textContent = Math.round(prog.v) + '%';
    } });
    // never wait more than 5s for assets
    var timeout = new Promise(function (r) { setTimeout(function () { r(null); }, 5000); });
    Promise.all([Promise.race([depthP, timeout]), fonts, new Promise(function (r) { setTimeout(r, isPhone ? 600 : 1200); })]).then(function (res) {
      var depth = res[0];
      fill.kill();
      gsap.to(prog, { v: 100, duration: .4, ease: 'power2.out', onUpdate: function () {
        bar.style.transform = 'scaleX(' + prog.v / 100 + ')'; num.textContent = Math.round(prog.v) + '%';
      }, onComplete: function () {
        // let the full bar paint, do the heavy setup behind the curtain, let the browser settle, then reveal
        twoFrames().then(function () {
          setup(depth);
          return twoFrames();
        }).then(function () {
          gsap.set('.hero__media', { scale: 1.12 });
          gsap.timeline()
            .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' })
            .to('.hero__media', { scale: 1, duration: 1.8, ease: 'expo.out' }, .1)
            .add(function () { intro(); }, .45)
            .add(function () {
              pre.remove();
              if (CLAART.lenis) CLAART.lenis.start();
              CLAART.afterReady();
            });
        });
      } });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
