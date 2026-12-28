/* Logo carousel. Without JavaScript it is a plain row you can scroll.
   It moves by itself unless the visitor pauses it, hovers, focuses it,
   drags it, or has asked their system for less motion. */
(function () {
  'use strict';
  [].forEach.call(document.querySelectorAll('[data-carousel]'), function (root) {
    var view = root.querySelector('.carousel-view');
    var list = view.querySelector('ul');
    var ctl = root.querySelector('.carousel-ctl');
    var pause = ctl.querySelector('[data-pause]');
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paused = calm, held = false, seen = false, pos = 0, last = 0, wait = 0;

    [].slice.call(list.children).forEach(function (li) {
      var copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.firstElementChild.alt = '';
      list.appendChild(copy);
    });
    ctl.hidden = false;

    function label() { pause.textContent = paused ? 'Play' : 'Pause'; }
    function wrap() {
      var half = list.scrollWidth / 2;
      if (view.scrollLeft >= half) view.scrollLeft -= half;
      pos = view.scrollLeft;
    }
    function frame(now) {
      var dt = Math.min(now - last, 60);
      last = now;
      if (!paused && !held && now > wait) {
        pos += dt * 0.045;
        if (pos >= list.scrollWidth / 2) pos -= list.scrollWidth / 2;
        view.scrollLeft = pos;
      } else pos = view.scrollLeft;
      if (seen) requestAnimationFrame(frame);
    }
    function step(dir) {
      wrap();
      if (dir < 0 && view.scrollLeft < 10) view.scrollLeft += list.scrollWidth / 2;
      wait = performance.now() + 2500;
      view.scrollBy({ left: dir * list.firstElementChild.offsetWidth * 2, behavior: calm ? 'auto' : 'smooth' });
    }

    pause.addEventListener('click', function () { paused = !paused; held = false; wait = 0; label(); });
    ctl.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
    ctl.querySelector('[data-next]').addEventListener('click', function () { step(1); });
    view.addEventListener('mouseenter', function () { held = true; });
    view.addEventListener('mouseleave', function () { held = false; });
    view.addEventListener('focus', function () { held = true; });
    view.addEventListener('blur', function () { held = false; });
    view.addEventListener('touchstart', function () { held = true; }, { passive: true });
    view.addEventListener('touchend', function () { held = false; wait = performance.now() + 2500; });
    label();

    new IntersectionObserver(function (e) {
      var on = e[0].isIntersecting;
      if (on && !seen) { seen = true; last = performance.now(); requestAnimationFrame(frame); }
      seen = on;
    }).observe(view);
  });
})();

/* Cover images: they fade every seven seconds. Same rules as the carousel. */
(function () {
  'use strict';
  var root = document.querySelector('[data-slides]');
  if (!root) return;
  var pics = [].slice.call(root.querySelectorAll('.ship-hero-slides picture'));
  var ctl = root.querySelector('.ship-hero-ctl');
  var dots = [].slice.call(ctl.querySelectorAll('[data-go]'));
  var hold = ctl.querySelector('[data-hold]');
  var paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var at = 0, timer;

  function show(i) {
    at = i;
    pics.forEach(function (p, n) {
      p.classList.toggle('is-on', n === i);
      if (n === i) p.querySelector('img').loading = 'eager';
    });
    dots.forEach(function (d, n) { d.setAttribute('aria-pressed', String(n === i)); });
  }
  function run() {
    clearInterval(timer);
    if (!paused) timer = setInterval(function () { if (!document.hidden) show((at + 1) % pics.length); }, 7000);
    hold.textContent = paused ? 'Play' : 'Pause';
  }
  dots.forEach(function (d, n) { d.addEventListener('click', function () { show(n); run(); }); });
  hold.addEventListener('click', function () { paused = !paused; run(); });
  ctl.hidden = false;
  run();
})();

/* Film: the copy sits over the poster until the visitor plays it. */
(function () {
  'use strict';
  var root = document.querySelector('[data-film]');
  if (!root) return;
  var video = root.querySelector('video');
  var button = root.querySelector('button');
  video.controls = false;
  video.tabIndex = -1;
  button.hidden = false;
  button.addEventListener('click', function () {
    root.classList.add('is-playing');
    video.controls = true;
    video.tabIndex = 0;
    video.focus({ preventScroll: true });
    video.play();
  });
  video.addEventListener('ended', function () {
    if (document.fullscreenElement) document.exitFullscreen();
    root.classList.remove('is-playing');
    video.controls = false;
    video.tabIndex = -1;
    video.load();
    button.focus({ preventScroll: true });
  });
})();
