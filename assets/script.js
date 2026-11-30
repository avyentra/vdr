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

// Stat counters: every number on the page (mobile .m-stats and desktop .cnt) counts up from 0
// once it scrolls into view. Text such as "Real-World" is left alone.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = [].slice.call(document.querySelectorAll('.m-stats b, .cnt')).filter(function (el) {
    return /^\d[\d,]*/.test(el.textContent.trim());
  });
  if (!els.length) return;
  function run(el) {
    var raw = el.textContent.trim();
    var m = raw.match(/^([\d,]+)(.*)$/);
    if (!m || reduce) return;
    var target = parseInt(m[1].replace(/,/g, ''), 10);
    var suffix = m[2];
    if (isNaN(target)) return;
    function fmt(n) { return Math.round(n).toLocaleString('en-US') + suffix; }
    var start = null, dur = 1600;
    el.textContent = fmt(0);
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); else el.textContent = raw;
    }
    requestAnimationFrame(step);
  }
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        var el = e.target, wait = 0;
        // wait until the element's own fade-in (style --d, or the mobile hero stagger) has played
        var d = parseFloat(el.style.getPropertyValue('--d')) || 0;
        if (el.classList.contains('anim')) wait = d * (/ms$/.test(el.style.getPropertyValue('--d')) ? 1 : 1000);
        if (el.closest && el.closest('.m-hero')) wait = 900;
        setTimeout(function () { run(el); }, wait);
        io.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  els.forEach(function (el) { io.observe(el); });
})();

// Desktop nav: smooth scroll to a section, accounting for the zoomed page.
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.nav-hit');
    if (!a) return;
    var t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var y = t.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });
})();

// FAQ (desktop): one question open at a time. Opening a question closes the one that was open.
(function () {
  var items = [].slice.call(document.querySelectorAll('.faq-item'));
  items.forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    btn.addEventListener('click', function () {
      var wasOpen = item.classList.contains('is-open');
      items.forEach(function (other) {
        other.classList.remove('is-open');
        other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
})();

// Early-access forms (desktop + mobile): check the fields, then open an email to ceo@avyentra.com.
// A static site cannot send email by itself, so this opens the visitor's mail app with the details filled in.
(function () {
  var TO = 'business@avyentra.com';
  var re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var toastEl = null, toastTimer = null;
  function toast(text, bad) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%) translateY(20px);max-width:min(92vw,520px);padding:14px 22px;border-radius:14px;font:600 16px/22px Figtree,system-ui,sans-serif;color:#0d2e0d;background:#f4f8ec;box-shadow:0 14px 34px rgba(0,0,0,.35);opacity:0;transition:opacity .3s,transform .3s;z-index:9999;pointer-events:none;text-align:center';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.style.color = bad ? '#8a1f14' : '#0d2e0d';
    toastEl.style.borderLeft = bad ? '5px solid #c0392b' : '5px solid #6fcf2a';
    requestAnimationFrame(function () {
      toastEl.style.opacity = '1';
      toastEl.style.transform = 'translateX(-50%) translateY(0)';
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translateX(-50%) translateY(20px)';
    }, 5000);
  }
  function show(el, text, bad) { if (!el) return; el.textContent = text; el.style.color = bad ? '#ffb4a8' : ''; }
  function send(subject, lines) {
    window.location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
  }
  var early = document.querySelector('.early-form');
  if (early) {
    early.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = early.elements.name.value.trim();
      var email = early.elements.email.value.trim();
      var phone = early.elements.phone.value.trim();
      var msg = null;
      if (!name) { toast('Please enter your name.', true); return; }
      if (!re.test(email)) { toast('Please enter a valid email address.', true); return; }
      toast('Thanks ' + name + '! Your email app will open to send this to us.', false);
      send('Early access request from ' + name, ['Name: ' + name, 'Email: ' + email, 'Phone: ' + (phone || '-')]);
    });
  }
  var sub = document.querySelector('.sub-form');
  if (sub) {
    sub.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = sub.elements.email.value.trim();
      var msg = sub.parentElement.querySelector('.sub-msg');
      if (!re.test(v)) { show(msg, 'Please enter a valid email address.', true); return; }
      show(msg, 'Thanks! Your email app will open to confirm.', false);
      send('Newsletter subscribe request', ['Email: ' + v]);
    });
    var sb = sub.querySelector('.sub-btn');
    if (sb) sb.addEventListener('click', function (e) { e.preventDefault(); sub.requestSubmit ? sub.requestSubmit() : sub.dispatchEvent(new Event('submit', { cancelable: true })); });
  }
  var mob = document.querySelector('.m-form');
  if (mob) {
    mob.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = mob.elements.name.value.trim();
      var email = mob.elements.email.value.trim();
      var phone = mob.elements.phone.value.trim();
      var msg = mob.querySelector('.m-msg');
      if (!name) { show(msg, 'Please enter your name.', true); return; }
      if (!re.test(email)) { show(msg, 'Please enter a valid email address.', true); return; }
      show(msg, 'Thanks ' + name + '! Your email app will open to send this to us.', false);
      send('Early access request from ' + name, ['Name: ' + name, 'Email: ' + email, 'Phone: ' + (phone || '-')]);
    });
  }
})();
