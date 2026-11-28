(function () {
  // Scale the 1916px page down to fit narrower screens
  var page = document.getElementById('page');
  function fit() {
    var s = Math.min(1, window.innerWidth / 1916);
    page.style.zoom = s;
  }
  fit();
  window.addEventListener('resize', fit);

  // Scroll-linked motion: every section moves up/down with the scroll (parallax),
  // so the whole section shifts as you scroll, in both directions.
  var secs = [].slice.call(document.querySelectorAll('.sec'));
  var SPEED = 0.1;   // how far each section lags behind the scroll
  var LIMIT = 60;    // max shift in px, keeps neighbouring sections close together
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function zoom() { return parseFloat(page.style.zoom) || 1; }

  function update() {
    if (reduce) return;
    var z = zoom();
    var vh = window.innerHeight / z;
    var sy = window.scrollY / z;
    secs.forEach(function (el, i) {
      if (i === 0 || i === secs.length - 1) { el.style.transform = 'none'; return; }
      var top = parseFloat(el.style.top) || 0;
      var entered = sy - (top - vh);            // distance scrolled since this section entered
      var off = Math.max(0, Math.min(entered * SPEED, LIMIT));
      el.style.transform = off > 0 ? 'translate3d(0,' + off.toFixed(1) + 'px,0)' : 'none';
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { fit(); update(); });
  window.addEventListener('load', update);
  update();
})();

// Section entrance: each section gets class "in" the first time it scrolls into view,
// which plays its background fade and the staggered fade-up of its content.
(function () {
  document.documentElement.classList.add('js');
  var secs = [].slice.call(document.querySelectorAll('.sec:not(.hero)'));
  secs.forEach(function (el) {
    [].forEach.call(el.children, function (c, k) {
      if (!c.classList.contains('bg')) c.style.setProperty('--i', k);
    });
  });
  if (!('IntersectionObserver' in window)) {
    secs.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });
  secs.forEach(function (el) { io.observe(el); });
})();

// Testimonials carousel: slides one card at a time, right to left, and loops seamlessly.
(function () {
  var win = document.querySelector('.tc-window');
  if (!win) return;
  var track = win.querySelector('.tc-track');
  var dots = [].slice.call(document.querySelectorAll('.tc-dots span'));
  var N = track.children.length / 2;      // 3 real cards, cloned once for the loop
  var STEP = 415;                          // card width 399 + gap 16
  var idx = 0, timer = null, busy = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setPos(i, animate) {
    track.style.transition = animate ? 'transform .8s cubic-bezier(.4,0,.2,1)' : 'none';
    track.style.transform = 'translate3d(' + (-i * STEP) + 'px,0,0)';
  }
  function paintDots() {
    dots.forEach(function (d, k) { d.classList.toggle('on', k === idx % N); });
  }
  function next() {
    if (busy) return;
    busy = true;
    idx++;
    setPos(idx, true);
    paintDots();
    setTimeout(function () {
      if (idx >= N) { idx = 0; setPos(0, false); }   // jump back to the identical first card
      busy = false;
    }, 820);
  }
  function prev() {
    if (busy) return;
    busy = true;
    if (idx === 0) {
      idx = N;
      setPos(idx, false);                  // sit on the cloned set, then glide back one card
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          idx = N - 1;
          setPos(idx, true);
          paintDots();
          setTimeout(function () { busy = false; }, 820);
        });
      });
    } else {
      idx--;
      setPos(idx, true);
      paintDots();
      setTimeout(function () { busy = false; }, 820);
    }
  }
  function restart() {
    if (reduce) return;
    clearInterval(timer);
    timer = setInterval(next, 3800);
  }

  setPos(0, false);
  paintDots();
  document.querySelector('.tc-next').addEventListener('click', function () { next(); restart(); });
  document.querySelector('.tc-prev').addEventListener('click', function () { prev(); restart(); });
  win.addEventListener('mouseenter', function () { clearInterval(timer); });
  win.addEventListener('mouseleave', restart);
  restart();
})();

// Mobile sections: same scroll-triggered entrance as desktop (adds "in" once visible).
(function () {
  var secs = [].slice.call(document.querySelectorAll('.m-sec:not(.m-hero)'));
  secs.forEach(function (el) {
    [].forEach.call(el.children, function (c, k) {
      if (!c.classList.contains('bg')) c.style.setProperty('--i', Math.min(k, 8));
    });
  });
  if (!('IntersectionObserver' in window)) { secs.forEach(function (el) { el.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  secs.forEach(function (el) { io.observe(el); });
})();
// Stagger the mobile hero's children on load.
(function () {
  var hero = document.querySelector('.m-hero');
  if (!hero) return;
  [].forEach.call(hero.children, function (c, k) { c.style.setProperty('--i', k); });
})();
